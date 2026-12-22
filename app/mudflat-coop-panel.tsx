"use client";

import { useEffect, useRef, useState } from "react";
import {
  MUDFLAT_COOP_MAX_PLAYERS,
  MUDFLAT_COOP_MAX_STAGE,
  MUDFLAT_COOP_MIN_STAGE,
  MUDFLAT_COOP_ROOM_CODE_LENGTH,
  createMudflatCoopRoomCode,
  mudflatCoopPlayerColor,
  mudflatCoopStatusLabel,
  mudflatCoopTeamSummary,
  normalizeMudflatCoopName,
  normalizeMudflatCoopRoomCode,
} from "./mudflat-coop.js";
import { MudflatCoopSession, type MudflatCoopGame, type MudflatCoopMember } from "./mudflat-coop-session";
import { MUDFLAT_DAILY_NAME_KEY } from "./mudflat-daily-challenge.js";
import { getMudflatParticipantIdentity } from "./mudflat-daily-challenge-panel";

export type MudflatCoopStart = { session: MudflatCoopSession; game: MudflatCoopGame };
export type MudflatCoopResult = { completed: boolean; stage: number; score: number; caught: number; level: number; elapsed: number };

const STAGES = Array.from({ length: MUDFLAT_COOP_MAX_STAGE - MUDFLAT_COOP_MIN_STAGE + 1 }, (_, index) => MUDFLAT_COOP_MIN_STAGE + index);

function useSessionVersion(session: MudflatCoopSession | null) {
  const [, setVersion] = useState(0);
  useEffect(() => {
    if (!session) return;
    return session.subscribe(() => setVersion((value) => value + 1));
  }, [session]);
}

/** 메인 화면의 "같이 하기" 칸: 방을 만들거나 방 코드로 들어가고, 방장이 원정을 시작한다. */
export function MudflatCoopPanel({ onStart }: { onStart: (start: MudflatCoopStart) => void }) {
  const [name, setName] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [stage, setStage] = useState(2);
  const [session, setSession] = useState<MudflatCoopSession | null>(null);
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState(false);
  const sessionRef = useRef<MudflatCoopSession | null>(null);
  const handedOffRef = useRef(false);
  const createAttemptsRef = useRef(0);
  useSessionVersion(session);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try { setName(getMudflatParticipantIdentity().displayName); } catch { setName("갯벌꾼"); }
      // 초대 링크(?coop=12345)로 들어오면 방 코드를 채우고 칸을 펼쳐 둔다.
      const invited = normalizeMudflatCoopRoomCode(new URLSearchParams(window.location.search).get("coop"));
      if (invited) { setCodeInput(invited); setOpen(true); }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  // 화면을 떠날 때 원정으로 넘기지 않은 연결은 닫는다.
  useEffect(() => () => { if (!handedOffRef.current) sessionRef.current?.close(); }, []);

  function handOff(active: MudflatCoopSession, game: MudflatCoopGame) {
    if (handedOffRef.current) return;
    handedOffRef.current = true;
    active.onStart = null;
    onStart({ session: active, game });
  }
  function leave() { sessionRef.current?.close(); sessionRef.current = null; setSession(null); setStatus(""); }
  function enter(code: string, creating: boolean) {
    const playerName = normalizeMudflatCoopName(name);
    try { window.localStorage.setItem(MUDFLAT_DAILY_NAME_KEY, playerName); } catch { /* 이름 저장 실패는 참가를 막지 않는다. */ }
    sessionRef.current?.close();
    const next = new MudflatCoopSession(code, playerName);
    next.onStart = (game) => handOff(next, game);
    if (creating) {
      // 방을 새로 만들었는데 이미 누가 있으면 다른 사람이 쓰는 코드다. 다른 코드로 다시 만든다.
      const stop = next.subscribe(() => {
        if (next.connection !== "open") return;
        stop();
        if (next.peers.size === 0) return;
        if (createAttemptsRef.current >= 3) { leave(); setStatus("방을 만들지 못했습니다. 다시 시도해 주세요."); return; }
        createAttemptsRef.current += 1;
        enter(createMudflatCoopRoomCode(), true);
      });
    }
    sessionRef.current = next;
    handedOffRef.current = false;
    setSession(next);
    setStatus("");
    next.connect();
  }
  const create = () => { createAttemptsRef.current = 0; enter(createMudflatCoopRoomCode(), true); };
  const join = () => {
    const code = normalizeMudflatCoopRoomCode(codeInput);
    if (!code) { setStatus(`방 코드는 숫자 ${MUDFLAT_COOP_ROOM_CODE_LENGTH}자리입니다.`); return; }
    enter(code, false);
  };

  const startRun = () => {
    if (!session) return;
    const game = session.start(stage);
    if (game) handOff(session, game); else setStatus("원정을 시작하지 못했습니다. 연결을 확인해 주세요.");
  };
  const joinRunning = () => {
    if (!session) return;
    const game = session.joinRunning();
    if (game) handOff(session, game);
  };
  const copyInvite = async () => {
    if (!session) return;
    const link = `${window.location.origin}/haeru?coop=${session.code}`;
    try { await navigator.clipboard.writeText(link); setStatus("초대 링크를 복사했습니다."); }
    catch { setStatus(link); }
  };

  const roster = session ? [{ id: session.selfId, name: session.name, self: true }, ...[...session.peers.values()].map((peer) => ({ id: peer.id, name: peer.name, self: false }))].filter((item) => item.id > 0).sort((a, b) => a.id - b.id) : [];
  const host = session?.isHost() ?? false;
  const connectionNote = !session ? ""
    : session.connection === "connecting" ? "방에 연결하는 중입니다."
      : session.connection === "full" ? `방이 가득 찼습니다(최대 ${MUDFLAT_COOP_MAX_PLAYERS}명).`
        : session.connection === "closed" ? "연결이 끊겼습니다. 다시 들어와 주세요."
          : "";

  return <details className="ms-daily-card ms-coop-card" aria-label="같이 하기 시험판" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>
      <span className="ms-daily-event-label">시험판</span>
      <span className="ms-daily-summary-copy"><b>같이 하기</b><small>{session && session.connection === "open" ? `방 ${session.code} · ${roster.length}명` : `방 코드로 최대 ${MUDFLAT_COOP_MAX_PLAYERS}명이 같은 갯벌에서`}</small></span>
      <i aria-hidden="true">⌄</i>
    </summary>
    <div className="ms-daily-content">
      <p>같은 갯벌에서 서로 보이고, 같은 해산물을 함께 잡습니다. 돌발 물살 대피처와 귀환 베이스캠프는 팀에 하나입니다. 기록은 순위에 남지 않고, 진행 중인 일반 원정 저장은 그대로 유지됩니다.</p>
      {!session || session.connection === "full" || session.connection === "closed" ? <>
        <div className="ms-daily-entry">
          <label><span>이름</span><input value={name} maxLength={12} onChange={(event) => setName(event.target.value)} aria-label="같이 하기 이름" /></label>
          <button type="button" onClick={create}>방 만들기 →</button>
        </div>
        <div className="ms-daily-entry">
          <label><span>방 코드</span><input value={codeInput} inputMode="numeric" maxLength={MUDFLAT_COOP_ROOM_CODE_LENGTH} placeholder="숫자 5자리" onChange={(event) => setCodeInput(event.target.value.replace(/\D/g, ""))} aria-label="같이 하기 방 코드" /></label>
          <button type="button" onClick={join} disabled={!normalizeMudflatCoopRoomCode(codeInput)}>방 들어가기 →</button>
        </div>
      </> : <div className="ms-coop-room">
        <div className="ms-coop-code"><small>방 코드</small><b>{session.code}</b><button type="button" onClick={copyInvite}>초대 링크 복사</button></div>
        <ul className="ms-coop-roster" aria-label="방에 있는 사람">
          {roster.map((item) => <li key={item.id}><i style={{ background: mudflatCoopPlayerColor(item.id) }} aria-hidden="true" /><b>{item.name}</b><small>{[item.id === roster[0]?.id ? "방장" : "", item.self ? "나" : ""].filter(Boolean).join(" · ")}</small></li>)}
        </ul>
        {session.connection === "open" && session.runningGame && !session.game ? <div className="ms-daily-entry">
          <p className="ms-coop-wait">이 방은 {session.runningGame.stage}단계 원정이 진행 중입니다.</p>
          <button type="button" onClick={joinRunning}>지금 합류 →</button>
        </div> : session.connection === "open" && host ? <div className="ms-daily-entry">
          <label><span>단계</span><select value={stage} onChange={(event) => setStage(Number(event.target.value))} aria-label="같이 하기 단계">{STAGES.map((value) => <option key={value} value={value}>{value}단계</option>)}</select></label>
          <button type="button" onClick={startRun} disabled={roster.length < 2}>{roster.length < 2 ? "동료를 기다리는 중" : "원정 시작 →"}</button>
        </div> : session.connection === "open" ? <p className="ms-coop-wait">방장이 원정을 시작하기를 기다리는 중입니다.</p> : null}
        <button type="button" className="ms-coop-leave" onClick={leave}>방 나가기</button>
      </div>}
      {(connectionNote || status) && <p className="ms-daily-status" role="status">{connectionNote || status}</p>}
    </div>
  </details>;
}

function memberRow(member: MudflatCoopMember) {
  return <li key={member.id} className={member.self ? "is-self" : undefined}>
    <i style={{ background: member.color }} aria-hidden="true" />
    <b>{member.name}{member.self ? " (나)" : ""}</b>
    <small>{mudflatCoopStatusLabel(member.status)} · Lv.{member.level}</small>
    <em>{member.score.toLocaleString()}점</em>
  </li>;
}

/** 내 원정이 끝난 뒤의 결과 화면. 동료가 아직 원정 중이면 팀 기록이 계속 갱신된다. */
export function MudflatCoopResultPanel({ session, result, onBack }: { session: MudflatCoopSession; result: MudflatCoopResult; onBack: () => void }) {
  const [, setTick] = useState(0);
  useSessionVersion(session);
  // 동료의 점수는 상태 메시지로만 오므로 1초마다 다시 그린다.
  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const self = { status: result.completed ? "returned" as const : "down" as const, score: result.score, caught: result.caught, level: result.level };
  const members = session.members(self);
  const team = mudflatCoopTeamSummary(members);
  const waiting = members.some((member) => member.status === "playing");
  return <main className="ms-shell ms-daily-result">
    <section className={`ms-daily-result-card${result.completed ? " is-clear" : " is-failed"}`}>
      <small>같이 하기 시험판 · STAGE {result.stage}</small>
      <h1>{result.completed ? "베이스캠프 귀환" : "원정 종료"}</h1>
      <p>{result.completed ? "밀물 전에 베이스캠프로 돌아왔습니다." : "귀환에는 실패했지만 잡은 만큼은 팀 기록에 남았습니다."}{waiting ? " 동료가 아직 원정 중입니다." : ""}</p>
      <div className="ms-daily-result-score"><span>팀 {team.players}명 · 귀환 {team.returned}명</span><b>{team.score.toLocaleString()}<em>점</em></b></div>
      <ul className="ms-coop-members" aria-label="팀 기록">{members.map(memberRow)}</ul>
      <div className="ms-daily-result-actions"><button type="button" onClick={onBack}>해루질럿 메인</button></div>
    </section>
  </main>;
}
