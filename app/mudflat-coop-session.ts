// 해루질럿 같이 하기(시험판)의 연결과 동기화. 규칙과 통신 형식은 mudflat-coop.js에 있다.
//
// 이 모듈은 게임 런타임을 직접 고치지 않는다. 네트워크로 받은 내용을 모아 두었다가, 게임 루프가 매 프레임
// sync()를 부르면 그때 생물 목록에 반영할 내용을 돌려준다. 그래서 게임 상태는 항상 루프 안에서만 바뀐다.
import {
  MUDFLAT_COOP_FULL_BATCH,
  MUDFLAT_COOP_MAX_FRAME_LENGTH,
  MUDFLAT_COOP_PEER_TIMEOUT_SECONDS,
  MUDFLAT_COOP_RELEVANCE_RADIUS,
  MUDFLAT_COOP_TICK_SECONDS,
  MUDFLAT_COOP_TOMBSTONE_SECONDS,
  clampMudflatCoopStage,
  decodeMudflatCoopFrame,
  mudflatCoopCentroid,
  mudflatCoopHostId,
  mudflatCoopNearestPoint,
  mudflatCoopPlayerColor,
  mudflatCoopReconcileHp,
  mudflatCoopTeamSummary,
  normalizeMudflatCoopName,
} from "./mudflat-coop.js";

export type MudflatCoopStatus = "lobby" | "playing" | "down" | "returned";
export type MudflatCoopConnection = "connecting" | "open" | "reconnecting" | "full" | "closed";
export type MudflatCoopGame = { stage: number; seed: number };
export type MudflatCoopHill = { cycle: number; x: number; y: number };
export type MudflatCoopPeer = {
  id: number; name: string; color: string; status: MudflatCoopStatus;
  x: number; y: number; targetX: number; targetY: number; positioned: boolean;
  facing: number; walking: boolean; stride: number; held: boolean;
  hp: number; maxHp: number; score: number; caught: number; level: number;
  elapsed: number; hill: MudflatCoopHill | null; seenAt: number;
};
export type MudflatCoopSelf = {
  status: "playing" | "down" | "returned";
  x: number; y: number; facing: number; walking: boolean; held: boolean;
  hp: number; maxHp: number; score: number; caught: number; level: number;
  elapsed: number; hill: MudflatCoopHill | null;
};
// 게임의 생물 가운데 이 모듈이 읽고 쓰는 부분. coopOwner가 있으면 다른 사람이 맡은 생물이다.
export type MudflatCoopCreature = {
  id: number; x: number; y: number; hp: number; boss?: boolean;
  coopOwner?: number; coopId?: number; coopX?: number; coopY?: number; coopTaken?: boolean;
};
export type MudflatCoopMember = { id: number; name: string; color: string; self: boolean; status: MudflatCoopStatus | "away"; score: number; caught: number; level: number };
export type MudflatCoopIncomingHit = { id: number; damage: number; from: number };

type RemoteEntry = { owner: number; id: number; data: Record<string, unknown>; x: number; y: number; hp: number; localId: number; fresh: boolean };

const STATUS_CODES: MudflatCoopStatus[] = ["lobby", "playing", "down", "returned"];
// 받은 생물 정보에서 버리는 것: 받는 쪽이 따로 관리하는 값(번호·위치·체력)과, 주인 화면에서만 의미가 있는 넉백·동기화 상태.
function remoteCreatureFields(data: Record<string, unknown>) {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "id" || key === "x" || key === "y" || key === "hp" || key.startsWith("coop") || key.startsWith("knockback")) continue;
    fields[key] = value;
  }
  return fields;
}
const MAX_RECONNECTS = 6;

const finite = (value: unknown, fallback = 0) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
const remoteKey = (owner: number, id: number) => `${owner}:${id}`;

export class MudflatCoopSession {
  readonly code: string;
  readonly name: string;
  selfId = 0;
  connection: MudflatCoopConnection = "connecting";
  readonly peers = new Map<number, MudflatCoopPeer>();
  /** 내가 지금 하고 있는 원정. 대기실에서는 null. */
  game: MudflatCoopGame | null = null;
  /** 대기실에 있는 동안 다른 사람들이 이미 하고 있는 원정(늦게 들어온 경우). */
  runningGame: MudflatCoopGame | null = null;
  /** 방장이 시작을 눌렀을 때(대기실에서만 불린다). */
  onStart: ((game: MudflatCoopGame) => void) | null = null;

  private socket: WebSocket | null = null;
  private readonly listeners = new Set<() => void>();
  private readonly remote = new Map<string, RemoteEntry>();
  private readonly tombstones = new Map<string, number>();
  private readonly published = new Set<number>();
  private readonly resend = new Set<number>();
  private readonly outgoingHits = new Map<string, number>();
  private incomingHits: MudflatCoopIncomingHit[] = [];
  private readonly needFrom = new Set<number>();
  private lastNeedAt = 0;
  private tickClock = 0;
  private finalTimer: ReturnType<typeof setInterval> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private retries = 0;
  private closedByUser = false;

  constructor(code: string, name: string) {
    this.code = code;
    this.name = normalizeMudflatCoopName(name);
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private emit() { for (const listener of this.listeners) listener(); }

  connect() {
    if (this.closedByUser) return;
    const scheme = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${scheme}://${window.location.host}/api/haeru-coop/ws?room=${this.code}&name=${encodeURIComponent(this.name)}`);
    this.socket = socket;
    socket.onmessage = (event) => { if (this.socket === socket) this.receive(event.data); };
    socket.onclose = () => { if (this.socket === socket) this.dropped(); };
    socket.onerror = () => { /* close가 뒤따른다. */ };
  }

  private dropped() {
    this.socket = null;
    if (this.closedByUser || this.connection === "full") return;
    this.peers.clear(); this.remote.clear(); this.published.clear(); this.resend.clear(); this.outgoingHits.clear(); this.needFrom.clear();
    // 원정 중에 끊기면 내 원정은 계속 돌고, 연결만 다시 시도한다. 대기실에서는 다시 들어오게 한다.
    if (this.game && this.retries < MAX_RECONNECTS) {
      this.retries += 1;
      this.connection = "reconnecting";
      this.retryTimer = setTimeout(() => { this.retryTimer = null; this.connect(); }, 1500);
    } else this.connection = "closed";
    this.emit();
  }

  close() {
    this.closedByUser = true;
    if (this.finalTimer) clearInterval(this.finalTimer);
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.finalTimer = null; this.retryTimer = null;
    const socket = this.socket;
    this.socket = null;
    try { socket?.close(1000, "left"); } catch { /* 이미 닫혔다. */ }
    this.connection = "closed";
    this.listeners.clear();
  }

  private send(message: Record<string, unknown>) {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) return false;
    const text = JSON.stringify(message);
    if (text.length > MUDFLAT_COOP_MAX_FRAME_LENGTH) return false;
    try { socket.send(text); return true; } catch { return false; }
  }

  isHost() {
    return this.selfId > 0 && mudflatCoopHostId([this.selfId, ...this.peers.keys()]) === this.selfId;
  }

  /** 방장이 원정을 시작한다. 같은 방의 모두에게 단계와 시드를 알린다. */
  start(stage: number) {
    if (!this.isHost() || this.game) return null;
    const game = { stage: clampMudflatCoopStage(stage), seed: 1 + Math.floor(Math.random() * 0x7ffffffe) };
    if (!this.send({ t: "start", stage: game.stage, seed: game.seed })) return null;
    this.game = game;
    return game;
  }

  /** 이미 진행 중인 원정에 늦게 합류한다. */
  joinRunning() {
    if (this.game || !this.runningGame) return null;
    this.game = { ...this.runningGame };
    return this.game;
  }

  private peer(id: number, name?: string) {
    let peer = this.peers.get(id);
    if (!peer) {
      peer = {
        id, name: normalizeMudflatCoopName(name), color: mudflatCoopPlayerColor(id), status: "lobby",
        x: 0, y: 0, targetX: 0, targetY: 0, positioned: false, facing: 0, walking: false, stride: 0, held: false,
        hp: 0, maxHp: 0, score: 0, caught: 0, level: 1, elapsed: 0, hill: null, seenAt: performance.now(),
      };
      this.peers.set(id, peer);
    } else if (name !== undefined) peer.name = normalizeMudflatCoopName(name);
    return peer;
  }

  private forget(id: number) {
    this.peers.delete(id);
    for (const [key, entry] of this.remote) if (entry.owner === id) this.remote.delete(key);
    this.needFrom.delete(id);
  }

  private receive(raw: unknown) {
    const frame = decodeMudflatCoopFrame(raw);
    if (!frame) return;
    const { from, payload } = frame;
    if (from === 0) { this.control(payload); return; }
    if (from === this.selfId) return;
    if (payload.t === "start") {
      const game = { stage: clampMudflatCoopStage(payload.stage), seed: Math.max(1, Math.floor(finite(payload.seed, 1))) };
      this.runningGame = game;
      if (!this.game) { this.game = game; this.onStart?.(game); }
      this.emit();
      return;
    }
    if (payload.t === "s") this.state(from, payload);
  }

  private control(payload: Record<string, unknown>) {
    if (payload.t === "full") { this.connection = "full"; this.emit(); return; }
    if (payload.t === "hello") {
      this.selfId = Math.floor(finite(payload.id));
      this.connection = "open"; this.retries = 0;
      this.peers.clear(); this.remote.clear(); this.published.clear(); this.resend.clear();
      if (Array.isArray(payload.peers)) for (const item of payload.peers as Array<{ id?: unknown; name?: unknown }>) {
        const id = Math.floor(finite(item?.id));
        if (id > 0 && id !== this.selfId) this.peer(id, typeof item?.name === "string" ? item.name : undefined);
      }
    } else if (payload.t === "join") {
      const id = Math.floor(finite(payload.id));
      if (id > 0 && id !== this.selfId) { this.forget(id); this.peer(id, typeof payload.name === "string" ? payload.name : undefined); }
    } else if (payload.t === "leave") this.forget(Math.floor(finite(payload.id)));
    this.emit();
  }

  private state(from: number, payload: Record<string, unknown>) {
    const peer = this.peer(from);
    const previousStatus = peer.status;
    const p = Array.isArray(payload.p) ? payload.p as unknown[] : null;
    if (p) {
      peer.targetX = finite(p[0]); peer.targetY = finite(p[1]);
      if (!peer.positioned) { peer.x = peer.targetX; peer.y = peer.targetY; peer.positioned = true; }
      peer.facing = finite(p[2]); peer.walking = p[3] === 1;
      peer.hp = finite(p[4]); peer.maxHp = finite(p[5]); peer.score = finite(p[6]); peer.caught = finite(p[7]); peer.level = finite(p[8], 1);
      peer.status = STATUS_CODES[Math.floor(finite(p[9], 1))] ?? "playing";
      peer.held = p[10] === 1;
    }
    peer.elapsed = finite(payload.e, peer.elapsed);
    peer.seenAt = performance.now();
    const z = Array.isArray(payload.z) ? payload.z as unknown[] : null;
    peer.hill = z ? { cycle: Math.floor(finite(z[0], -1)), x: finite(z[1]), y: finite(z[2]) } : null;
    const g = Array.isArray(payload.g) ? payload.g as unknown[] : null;
    if (g && !this.runningGame) { this.runningGame = { stage: clampMudflatCoopStage(g[0]), seed: Math.max(1, Math.floor(finite(g[1], 1))) }; this.emit(); }

    if (Array.isArray(payload.f)) for (const item of payload.f as unknown[]) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const data = item as Record<string, unknown>;
      const id = Math.floor(finite(data.id, -1));
      if (id < 0 || typeof data.type !== "string" || !Number.isFinite(data.x) || !Number.isFinite(data.y) || !Number.isFinite(data.hp)) continue;
      const key = remoteKey(from, id);
      if (this.tombstones.has(key)) continue;
      const existing = this.remote.get(key);
      if (existing) { existing.data = data; existing.fresh = true; }
      else this.remote.set(key, { owner: from, id, data, x: finite(data.x), y: finite(data.y), hp: finite(data.hp), localId: 0, fresh: false });
    }
    if (Array.isArray(payload.u)) {
      const u = payload.u as unknown[];
      const listed = new Set<string>();
      for (let index = 0; index + 3 < u.length; index += 4) {
        const key = remoteKey(from, Math.floor(finite(u[index], -1)));
        listed.add(key);
        const entry = this.remote.get(key);
        if (entry) { entry.x = finite(u[index + 1], entry.x); entry.y = finite(u[index + 2], entry.y); entry.hp = finite(u[index + 3], entry.hp); }
        else if (!this.tombstones.has(key)) this.needFrom.add(from);
      }
      for (const [key, entry] of this.remote) if (entry.owner === from && !listed.has(key)) this.remote.delete(key);
    }
    if (Array.isArray(payload.h)) {
      const h = payload.h as unknown[];
      for (let index = 0; index + 2 < h.length; index += 3) {
        if (Math.floor(finite(h[index])) !== this.selfId) continue;
        const damage = finite(h[index + 2]);
        if (damage > 0) this.incomingHits.push({ id: Math.floor(finite(h[index + 1], -1)), damage, from });
      }
    }
    if (Array.isArray(payload.n) && (payload.n as unknown[]).includes(this.selfId)) for (const id of this.published) this.resend.add(id);
    if (peer.status !== previousStatus) this.emit();
  }

  private fresh(peer: MudflatCoopPeer, now = performance.now()) {
    return now - peer.seenAt <= MUDFLAT_COOP_PEER_TIMEOUT_SECONDS * 1000;
  }

  /** 지금 갯벌에 있는 동료(원정 중이고 최근에 소식이 온 사람). */
  activePeers() {
    const now = performance.now();
    const active: MudflatCoopPeer[] = [];
    for (const peer of this.peers.values()) if (peer.status === "playing" && peer.positioned && this.fresh(peer, now)) active.push(peer);
    return active;
  }

  /** 생물이 쫓을 사람: 나와 동료 중 가장 가까운 쪽. */
  nearestPlayer<T extends { x: number; y: number }>(origin: { x: number; y: number }, self: T): T | MudflatCoopPeer {
    const peers = this.activePeers();
    if (!peers.length) return self;
    return mudflatCoopNearestPoint(origin, [self, ...peers]) ?? self;
  }

  /** 돌발 물살 대피처·대장 생물처럼 팀에 하나만 있어야 하는 것을 정하는 사람: 원정 중인 사람 중 번호가 가장 작은 사람. */
  isAuthority() {
    return mudflatCoopHostId([this.selfId, ...this.activePeers().map((peer) => peer.id)]) === this.selfId;
  }

  hillOrigin(self: { x: number; y: number }) {
    return mudflatCoopCentroid([self, ...this.activePeers()]);
  }

  /** 내가 정하는 사람이 아닐 때 따라야 할 대피처. 정하는 사람의 소식이 아직 없으면 null. */
  authorityHill() {
    const peers = this.activePeers();
    const authority = mudflatCoopHostId([this.selfId, ...peers.map((peer) => peer.id)]);
    if (authority === this.selfId) return null;
    return peers.find((peer) => peer.id === authority)?.hill ?? null;
  }

  /** 동료들의 원정 시계 중 가장 앞선 값. 화면을 내렸다 돌아온 사람이 따라잡는 데 쓴다. */
  latestElapsed() {
    let latest = 0;
    for (const peer of this.activePeers()) latest = Math.max(latest, peer.elapsed);
    return latest;
  }

  playerCount() { return 1 + this.activePeers().length; }

  /** 동료의 화면 위치를 받은 위치 쪽으로 부드럽게 옮긴다. */
  advance(dt: number) {
    const blend = Math.min(1, dt * 12);
    for (const peer of this.peers.values()) {
      if (!peer.positioned) continue;
      const dx = peer.targetX - peer.x; const dy = peer.targetY - peer.y;
      if (Math.hypot(dx, dy) > 600) { peer.x = peer.targetX; peer.y = peer.targetY; }
      else { peer.x += dx * blend; peer.y += dy * blend; }
      if (peer.walking) peer.stride += dt;
    }
  }

  /** 남의 생물을 때렸다. 피해량을 모아 두었다가 다음 틱에 주인에게 보낸다. */
  hit(creature: MudflatCoopCreature, damage: number) {
    if (creature.coopOwner === undefined || creature.coopId === undefined || !(damage > 0)) return;
    const key = remoteKey(creature.coopOwner, creature.coopId);
    this.outgoingHits.set(key, (this.outgoingHits.get(key) ?? 0) + damage);
  }

  /** 남의 생물을 내가 잡았다. 주인이 목록에서 뺄 때까지 다시 만들지 않는다. */
  taken(creature: MudflatCoopCreature) {
    if (creature.coopOwner === undefined || creature.coopId === undefined) return;
    const key = remoteKey(creature.coopOwner, creature.coopId);
    this.remote.delete(key);
    this.tombstones.set(key, performance.now() + MUDFLAT_COOP_TOMBSTONE_SECONDS * 1000);
  }

  /**
   * 게임 루프가 프레임마다 부른다. 받은 내용을 생물 목록에 반영해 새 목록을 돌려주고,
   * 내 생물이 동료에게 맞은 피해를 함께 돌려준다(게임이 체력을 깎는다).
   */
  sync<T extends MudflatCoopCreature>(creatures: T[], allocateId: () => number) {
    const now = performance.now();
    for (const [key, until] of this.tombstones) if (until <= now) this.tombstones.delete(key);
    let bossSeen = false;
    const next: T[] = [];
    const attached = new Set<string>();
    for (const creature of creatures) {
      if (creature.coopOwner === undefined || creature.coopId === undefined) { next.push(creature); continue; }
      const key = remoteKey(creature.coopOwner, creature.coopId);
      const entry = this.remote.get(key);
      if (!entry || entry.localId !== creature.id) continue;
      if (entry.fresh) {
        entry.fresh = false;
        Object.assign(creature, remoteCreatureFields(entry.data));
      }
      creature.coopX = entry.x; creature.coopY = entry.y;
      creature.hp = mudflatCoopReconcileHp(creature.hp, entry.hp);
      if (creature.boss) bossSeen = true;
      attached.add(key);
      next.push(creature);
    }
    for (const [key, entry] of this.remote) {
      if (attached.has(key) || entry.hp <= 0) continue;
      const created = { ...remoteCreatureFields(entry.data), id: allocateId(), x: entry.x, y: entry.y, hp: entry.hp, coopOwner: entry.owner, coopId: entry.id, coopX: entry.x, coopY: entry.y } as unknown as T;
      entry.localId = created.id; entry.fresh = false;
      if (created.boss) bossSeen = true;
      next.push(created);
    }
    const hits = this.incomingHits;
    this.incomingHits = [];
    return { creatures: next, hits, bossSeen };
  }

  private payload(self: MudflatCoopSelf) {
    const message: Record<string, unknown> = {
      t: "s",
      p: [Math.round(self.x), Math.round(self.y), Math.round(self.facing * 100) / 100, self.walking ? 1 : 0, Math.round(self.hp), Math.round(self.maxHp), Math.floor(self.score), Math.floor(self.caught), Math.floor(self.level), STATUS_CODES.indexOf(self.status), self.held ? 1 : 0],
      e: Math.round(self.elapsed * 100) / 100,
    };
    if (this.game) message.g = [this.game.stage, this.game.seed];
    if (self.hill) message.z = [self.hill.cycle, Math.round(self.hill.x), Math.round(self.hill.y)];
    return message;
  }

  /** 게임 루프가 프레임마다 부른다. 정해진 간격으로 내 상태와 내가 맡은 생물을 보낸다. */
  publish<T extends MudflatCoopCreature>(dt: number, self: MudflatCoopSelf, creatures: T[]) {
    this.tickClock += dt;
    if (this.tickClock < MUDFLAT_COOP_TICK_SECONDS) return;
    this.tickClock = 0;
    const message = this.payload(self);
    const peers = this.activePeers();
    const full: Array<Record<string, unknown>> = [];
    const updates: number[] = [];
    const stillPublished = new Set<number>();
    let batch = 0;
    if (peers.length) for (const creature of creatures) {
      if (creature.coopOwner !== undefined || creature.hp <= 0 || creature.coopTaken) continue;
      let near = false;
      for (const peer of peers) if (Math.hypot(peer.targetX - creature.x, peer.targetY - creature.y) <= MUDFLAT_COOP_RELEVANCE_RADIUS) { near = true; break; }
      if (!near) continue;
      const known = this.published.has(creature.id);
      // 처음 알리는 생물, 다시 보내 달라고 요청받은 생물, 기술 상태가 계속 바뀌는 대장 생물은 전체 정보를 싣는다.
      if (!known || this.resend.has(creature.id) || creature.boss) {
        if (!creature.boss) {
          if (batch >= MUDFLAT_COOP_FULL_BATCH) { if (!known) continue; }
          else { batch += 1; this.resend.delete(creature.id); full.push({ ...creature }); }
        } else full.push({ ...creature });
      }
      stillPublished.add(creature.id);
      updates.push(creature.id, Math.round(creature.x), Math.round(creature.y), Math.round(creature.hp * 10) / 10);
    }
    this.published.clear();
    for (const id of stillPublished) this.published.add(id);
    for (const id of this.resend) if (!stillPublished.has(id)) this.resend.delete(id);
    if (full.length) message.f = full;
    message.u = updates;
    if (this.outgoingHits.size) {
      const hits: number[] = [];
      for (const [key, damage] of this.outgoingHits) {
        const [owner, id] = key.split(":").map(Number);
        hits.push(owner, id, Math.round(damage * 100) / 100);
      }
      message.h = hits;
    }
    const now = performance.now();
    if (this.needFrom.size && now - this.lastNeedAt > 1000) { message.n = [...this.needFrom]; this.needFrom.clear(); this.lastNeedAt = now; }
    if (this.send(message)) this.outgoingHits.clear();
  }

  /** 내 원정이 끝났다(쓰러짐·귀환). 내 생물을 거두고, 결과 화면에 머무는 동안 최종 상태를 계속 알린다. */
  finish(self: MudflatCoopSelf) {
    this.published.clear(); this.resend.clear(); this.outgoingHits.clear();
    const message = () => ({ ...this.payload(self), u: [] });
    this.send(message());
    if (this.finalTimer) clearInterval(this.finalTimer);
    this.finalTimer = setInterval(() => { this.send(message()); }, 1000);
  }

  /** 팀 구성원(나 포함). 대기실에만 있는 사람은 뺀다. */
  members(self: Pick<MudflatCoopSelf, "status" | "score" | "caught" | "level">): MudflatCoopMember[] {
    const now = performance.now();
    const members: MudflatCoopMember[] = [{ id: this.selfId, name: this.name, color: mudflatCoopPlayerColor(this.selfId), self: true, status: self.status, score: self.score, caught: self.caught, level: self.level }];
    for (const peer of this.peers.values()) {
      if (peer.status === "lobby") continue;
      members.push({ id: peer.id, name: peer.name, color: peer.color, self: false, status: peer.status === "playing" && !this.fresh(peer, now) ? "away" : peer.status, score: peer.score, caught: peer.caught, level: peer.level });
    }
    return members.sort((a, b) => a.id - b.id);
  }

  team(self: Pick<MudflatCoopSelf, "status" | "score" | "caught" | "level">) {
    return mudflatCoopTeamSummary(this.members(self));
  }
}
