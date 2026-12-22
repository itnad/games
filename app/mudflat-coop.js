// 해루질럿 같이 하기(시험판)의 규칙과 통신 형식. 브라우저와 Worker(방 중계)가 함께 쓴다.
//
// 구조: 서버는 게임을 계산하지 않고 같은 방의 메시지를 그대로 전달만 한다. 생물은 "처음 만든 사람"이
// 맡아서 움직이고(주인), 다른 사람은 그 위치·체력을 받아 자기 화면에 섞어 그린다. 남의 생물을 때리면
// 피해량만 주인에게 보내고, 주인이 체력을 깎는다. 그래서 방장 한 사람에게 기대지 않는다.

export const MUDFLAT_COOP_MAX_PLAYERS = 4;
export const MUDFLAT_COOP_ROOM_CODE_LENGTH = 5;
// 상태를 보내는 간격(초). 약 8회/초. 받는 쪽은 그 사이를 부드럽게 잇는다.
export const MUDFLAT_COOP_TICK_SECONDS = .12;
// 이 거리 안에 동료가 있는 생물만 보낸다. 멀리 떨어져 있으면 서로의 생물을 주고받지 않는다.
export const MUDFLAT_COOP_RELEVANCE_RADIUS = 1500;
// 한 번에 처음 알리는 생물 수(전체 정보를 싣는다). 나머지는 다음 틱으로 미룬다.
export const MUDFLAT_COOP_FULL_BATCH = 30;
// 방 중계가 받는 메시지 한 개의 최대 길이(문자 수).
export const MUDFLAT_COOP_MAX_FRAME_LENGTH = 64_000;
// 이 시간(초) 동안 소식이 없는 동료는 자리를 비운 것으로 본다(생물이 쫓지 않고, 생물을 보내지 않는다).
export const MUDFLAT_COOP_PEER_TIMEOUT_SECONDS = 6;
// 내가 잡은 남의 생물이 주인 쪽 목록에 잠깐 더 남아 있어도 다시 만들지 않는 시간(초).
export const MUDFLAT_COOP_TOMBSTONE_SECONDS = 3;
export const MUDFLAT_COOP_MIN_STAGE = 1;
// 9단계부터는 환경이 판마다 무작위로 조합되어 사람마다 달라질 수 있으므로, 이름이 정해진 8단계까지만 연다.
export const MUDFLAT_COOP_MAX_STAGE = 8;
export const MUDFLAT_COOP_NAME_LENGTH = 12;

const PLAYER_COLORS = ["#ffd46e", "#7fd8ff", "#ff9fb8", "#a8e890"];

/** 방 코드: 숫자 5자리(10000~99999). 폰에서 치기 쉽게 숫자만 쓴다. */
export function createMudflatCoopRoomCode(random = Math.random) {
  const roll = Math.max(0, Math.min(.999999, Number(random()) || 0));
  return String(10_000 + Math.floor(roll * 90_000));
}

/** 입력한 방 코드에서 숫자만 남겨 5자리면 돌려주고, 아니면 null. */
export function normalizeMudflatCoopRoomCode(value) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length === MUDFLAT_COOP_ROOM_CODE_LENGTH && digits[0] !== "0" ? digits : null;
}

/** 방 안에서 보이는 이름. 줄바꿈·제어 문자를 지우고 12자로 자른다. 비면 "갯벌꾼". */
export function normalizeMudflatCoopName(value) {
  const cleaned = String(value ?? "").replace(/[\u0000-\u001f\u007f|]/g, " ").replace(/\s+/g, " ").trim();
  return Array.from(cleaned).slice(0, MUDFLAT_COOP_NAME_LENGTH).join("") || "갯벌꾼";
}

export function clampMudflatCoopStage(value) {
  const stage = Math.floor(Number(value) || 0);
  return Math.max(MUDFLAT_COOP_MIN_STAGE, Math.min(MUDFLAT_COOP_MAX_STAGE, stage || MUDFLAT_COOP_MIN_STAGE));
}

/** 방 중계가 보내는 한 줄: "보낸 사람 번호|내용". 0번은 방 자체의 알림(입장·퇴장)이다. */
export function encodeMudflatCoopFrame(from, payload) {
  return `${Math.max(0, Math.floor(Number(from) || 0))}|${payload}`;
}

export function decodeMudflatCoopFrame(raw) {
  if (typeof raw !== "string") return null;
  const cut = raw.indexOf("|");
  if (cut <= 0 || cut > 3) return null;
  const from = Number(raw.slice(0, cut));
  if (!Number.isInteger(from) || from < 0 || from > 99) return null;
  try {
    const payload = JSON.parse(raw.slice(cut + 1));
    return payload && typeof payload === "object" && !Array.isArray(payload) ? { from, payload } : null;
  } catch { return null; }
}

/** 빈 자리 중 가장 작은 번호(1부터). 자리가 없으면 0. */
export function nextMudflatCoopSeat(usedIds, maxPlayers = MUDFLAT_COOP_MAX_PLAYERS) {
  const used = new Set(usedIds);
  for (let id = 1; id <= maxPlayers; id += 1) if (!used.has(id)) return id;
  return 0;
}

/** 방장: 남아 있는 사람 중 번호가 가장 작은 사람. 방장이 나가면 다음 사람이 이어받는다. */
export function mudflatCoopHostId(ids) {
  let host = 0;
  for (const id of ids) if (Number.isInteger(id) && id > 0 && (host === 0 || id < host)) host = id;
  return host;
}

export function mudflatCoopPlayerColor(id) {
  return PLAYER_COLORS[(Math.max(1, Math.floor(Number(id) || 1)) - 1) % PLAYER_COLORS.length];
}

/** 각자 자기 생물을 따로 만들므로, 같은 방이어도 사람마다 무작위 순서가 달라야 한다. */
export function mudflatCoopSeed(seed, id) {
  const mixed = ((Math.floor(Number(seed) || 1) >>> 0) ^ Math.imul(Math.max(1, Math.floor(Number(id) || 1)), 0x9e3779b1)) >>> 0;
  return mixed || 1;
}

/** 생물이 쫓을 대상: 가장 가까운 사람. points가 비면 null. */
export function mudflatCoopNearestPoint(origin, points) {
  let nearest = null;
  let best = Infinity;
  for (const point of points) {
    const distance = Math.hypot(point.x - origin.x, point.y - origin.y);
    if (distance < best) { best = distance; nearest = point; }
  }
  return nearest;
}

/** 돌발 물살 대피처를 놓을 기준점: 원정 중인 사람들의 한가운데. */
export function mudflatCoopCentroid(points) {
  if (!points.length) return { x: 0, y: 0 };
  let x = 0; let y = 0;
  for (const point of points) { x += point.x; y += point.y; }
  return { x: x / points.length, y: y / points.length };
}

/** 남의 생물 체력: 내가 깎아 둔 값과 주인이 알려 준 값 중 낮은 쪽. 체력은 줄기만 하므로 낮은 쪽이 더 최신이다. */
export function mudflatCoopReconcileHp(localHp, ownerHp) {
  return Math.min(Number(localHp) || 0, Number(ownerHp) || 0);
}

/**
 * 생물 수 상한과 비교할 값. 각자 자기 주변에 생물을 만들므로 전체 생물 수는 사람 수만큼 늘어난다.
 * 2명까지는 1인분씩 그대로, 3명부터는 전체가 2인분을 넘지 않게 내 몫을 줄인다(폰 부담).
 */
export function mudflatCoopCreatureLoad(ownedCount, players) {
  return Math.max(0, ownedCount) * Math.max(1, Math.max(1, Math.floor(Number(players) || 1)) / 2);
}

/** 팀 요약: 전체 인원, 상태별 인원, 점수·채집 수 합계. */
export function mudflatCoopTeamSummary(members) {
  const summary = { players: 0, playing: 0, returned: 0, down: 0, score: 0, caught: 0 };
  for (const member of members) {
    summary.players += 1;
    if (member.status === "returned") summary.returned += 1;
    else if (member.status === "down") summary.down += 1;
    else summary.playing += 1;
    summary.score += Math.max(0, Math.floor(Number(member.score) || 0));
    summary.caught += Math.max(0, Math.floor(Number(member.caught) || 0));
  }
  return summary;
}

export function mudflatCoopStatusLabel(status) {
  return status === "returned" ? "귀환" : status === "down" ? "쓰러짐" : status === "away" ? "연결 끊김" : status === "held" ? "멈춤" : "원정 중";
}

/** 멈춤 보호(기술 선택·일시정지 중 무피해)는 밀물이 시작되기 이만큼 전에 끝난다. 귀환 안내가 뜨는 때와 같다. */
export const MUDFLAT_COOP_HOLD_RELEASE_SECONDS = 10;

/** 지금 멈춰 있어도 되는가. 팀의 시계는 멈추지 않으므로, 귀환할 시간이 되면 멈춤을 풀어 베이스캠프로 갈 수 있게 한다. */
export function mudflatCoopHoldAllowed(elapsed, runSeconds) {
  return (Number(elapsed) || 0) < runSeconds - MUDFLAT_COOP_HOLD_RELEASE_SECONDS;
}

/** 멈춤이 풀리기까지 남은 초(올림). 이미 풀렸으면 0. */
export function mudflatCoopHoldSecondsLeft(elapsed, runSeconds) {
  return Math.max(0, Math.ceil(runSeconds - MUDFLAT_COOP_HOLD_RELEASE_SECONDS - (Number(elapsed) || 0)));
}

