"use client";

import { useMemo, useState } from "react";
import { MUDFLAT_DAILY_NAME_KEY, normalizeMudflatDailyName } from "./mudflat-daily-challenge.js";
import { getMudflatParticipantIdentity } from "./mudflat-daily-challenge-panel";
import { mudflatExpeditionSkillName, mudflatWeekRangeLabel } from "./mudflat-expedition-ranking.js";

type ExpeditionSkill = { id: string; level: number };
export type MudflatExpeditionRecord = { clearedStages: number; score: number; caught: number; level: number; skills: ExpeditionSkill[]; rescues: number };
/** 쓰러진 원정의 기록. eligible이 false면 등록할 수 없는 이유를 보여 준다. supervised는 AI 감독모드 원정. */
export type MudflatExpeditionOutcome = { record: MudflatExpeditionRecord; eligible: boolean; supervised?: boolean };
type ExpeditionEntry = MudflatExpeditionRecord & { id: number; rank: number; displayName: string; supervised: boolean };
type ExpeditionBoard = { period: string; entries: number; leaderboard: ExpeditionEntry[]; participant: ExpeditionEntry | null; participantSupervised: ExpeditionEntry | null };
type ExpeditionPayload = { week: ExpeditionBoard; allTime: ExpeditionBoard; error?: string };
type SubmitPayload = { improved?: { week: boolean; allTime: boolean }; week?: ExpeditionBoard; allTime?: ExpeditionBoard; error?: string };

// "12위 / 기록 87개". 직접 플레이와 감독모드 기록을 따로 세므로 사람 수가 아니라 기록 수다. 모를 때는 순위만.
export function mudflatExpeditionRankLabel(rank: number, entries?: number) {
  return entries && entries >= rank ? `${rank}위 / 기록 ${entries}개` : `${rank}위`;
}

function recordLine(entry: MudflatExpeditionRecord & { supervised?: boolean }) {
  return `${entry.supervised ? "AI 감독모드 · " : ""}${entry.clearedStages}단계 성공 · 채집 ${entry.caught.toLocaleString()} · Lv.${entry.level}`;
}

function SkillChips({ skills }: { skills: ExpeditionSkill[] }) {
  if (!skills.length) return <p className="ms-expedition-skills is-empty" data-compact-text="true">선택 기술 없이 집게·호미질만 사용</p>;
  return <ul className="ms-expedition-skills" aria-label="세팅한 채집기술" data-compact-text="true">
    {skills.map((skill) => <li key={skill.id}>{mudflatExpeditionSkillName(skill.id)}<b>{skill.level}</b></li>)}
  </ul>;
}

export function MudflatExpeditionRankingPanel() {
  const [payload, setPayload] = useState<ExpeditionPayload | null>(null);
  const [status, setStatus] = useState("");
  const [tab, setTab] = useState<"week" | "allTime">("week");
  const [requested, setRequested] = useState(false);

  // 펼칠 때 처음 한 번만 불러온다(메인 화면을 열 때마다 요청하지 않도록).
  const load = () => {
    if (requested) return;
    setRequested(true);
    setStatus("원정 순위를 불러오는 중입니다.");
    let participantId = "";
    try { participantId = getMudflatParticipantIdentity().participantId; } catch { /* 저장 공간이 없으면 내 기록 없이 본다 */ }
    fetch(`/api/haeru-expedition?participantId=${encodeURIComponent(participantId)}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as ExpeditionPayload;
        if (!response.ok) throw new Error(data.error || "원정 순위를 불러오지 못했습니다.");
        setPayload(data); setStatus("");
      })
      .catch((error) => { setStatus(error instanceof Error ? error.message : "원정 순위를 불러오지 못했습니다."); setRequested(false); });
  };

  const board = payload?.[tab];
  return <details className="ms-daily-card ms-expedition-card" aria-label="일반 원정 순위" onToggle={(event) => { if (event.currentTarget.open) load(); }}>
    <summary>
      <span className="ms-daily-event-label">원정 순위</span>
      <span className="ms-daily-summary-copy"><b>일반 원정 순위</b><small>1단계부터 시작한 일반 원정 · 주간·역대</small></span>
      {payload?.week.participant && <strong>{payload.week.participant.rank}위</strong>}
      <i aria-hidden="true">⌄</i>
    </summary>
    <div className="ms-daily-content">
      <p>아무것도 없이 1단계부터 출발한 일반 모드 원정을 성공 단계 → 점수 → 채집 수 순으로 비교합니다. 원정이 끝나면 이름을 정해 등록할 수 있습니다. AI 감독모드 기록은 따로 표시됩니다.</p>
      <div className="ms-expedition-tabs" role="group" aria-label="순위 기간">
        <button type="button" aria-pressed={tab === "week"} onClick={() => setTab("week")}>이번 주{payload ? <small>{mudflatWeekRangeLabel(payload.week.period)}</small> : null}</button>
        <button type="button" aria-pressed={tab === "allTime"} onClick={() => setTab("allTime")}>역대</button>
      </div>
      {board && [board.participant, board.participantSupervised].map((own) => own && <div key={own.supervised ? "supervised" : "direct"} className={`ms-daily-own is-clear ms-expedition-own${own.supervised ? " is-supervised" : ""}`}>
        <span>{mudflatExpeditionRankLabel(own.rank, board.entries)}</span>
        <b>{own.score.toLocaleString()}점</b>
        <small>{own.supervised ? "내 AI 감독모드 기록" : "내 기록"} · {recordLine({ ...own, supervised: false })}</small>
      </div>)}
      {status && <p className="ms-daily-status" role="status">{status}</p>}
      {board && (board.leaderboard.length ? <ol className="ms-expedition-list">{board.leaderboard.map((entry) => <li key={entry.id} className={entry.rank <= 3 ? `rank-${entry.rank}` : undefined}>
        <em>{entry.rank}</em>
        <span><b>{entry.displayName}</b><small className={entry.supervised ? "is-supervised" : undefined}>{recordLine(entry)}</small></span>
        <strong>{entry.score.toLocaleString()}</strong>
        <SkillChips skills={entry.skills} />
      </li>)}</ol> : <p className="ms-expedition-empty">{tab === "week" ? "이번 주에 등록된 원정 기록이 아직 없습니다." : "등록된 원정 기록이 아직 없습니다."}</p>)}
    </div>
  </details>;
}

export function MudflatExpeditionRecordPanel({ outcome }: { outcome: MudflatExpeditionOutcome }) {
  const { record, eligible } = outcome;
  const supervised = outcome.supervised === true;
  const [displayName, setDisplayName] = useState(() => {
    try { return getMudflatParticipantIdentity().displayName; } catch { return ""; }
  });
  const [submitting, setSubmitting] = useState(false);
  const [registeredName, setRegisteredName] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitPayload | null>(null);
  const [status, setStatus] = useState("");
  const normalizedName = useMemo(() => normalizeMudflatDailyName(displayName), [displayName]);
  const canRegister = eligible && record.clearedStages > 0;

  const register = async () => {
    if (!canRegister || !normalizedName || submitting) return;
    setSubmitting(true); setStatus("");
    try {
      const { participantId } = getMudflatParticipantIdentity();
      window.localStorage.setItem(MUDFLAT_DAILY_NAME_KEY, normalizedName);
      const response = await fetch("/api/haeru-expedition", {
        method: "POST",
        keepalive: true,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ participantId, displayName: normalizedName, ...record, supervised }),
      });
      const data = await response.json() as SubmitPayload;
      const slot = supervised ? "participantSupervised" : "participant";
      if (!response.ok || !data.week?.[slot] || !data.allTime?.[slot]) throw new Error(data.error || "기록을 등록하지 못했습니다.");
      setResult(data); setRegisteredName(normalizedName);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "기록을 등록하지 못했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const weekRank = supervised ? result?.week?.participantSupervised : result?.week?.participant;
  const allTimeRank = supervised ? result?.allTime?.participantSupervised : result?.allTime?.participant;
  return <section className="ms-expedition-record" aria-label="원정 기록 등록">
    <header><small>{supervised ? "SUPERVISED RECORD" : "EXPEDITION RECORD"}</small><b>{supervised ? "감독모드 원정 기록" : "이번 원정 기록"}</b></header>
    <div className="ms-expedition-record-grid">
      <span><small>성공 단계</small><b>{record.clearedStages}</b></span>
      <span><small>점수</small><b>{record.score.toLocaleString()}</b></span>
      <span><small>채집</small><b>{record.caught.toLocaleString()}</b></span>
      <span><small>레벨</small><b>{record.level}</b></span>
    </div>
    <SkillChips skills={record.skills} />
    {supervised && eligible && record.clearedStages > 0 && <p className="ms-expedition-note">순위에 남길지 선택하세요. 등록하면 ‘AI 감독모드’ 표시와 함께 내 직접 플레이 기록과 따로 올라갑니다. 등록하지 않으면 아무것도 남지 않습니다.</p>}
    {!eligible ? <p className="ms-expedition-note">{supervised
      ? "맞춤 빌더로 기술·장비·코인·단계를 바꾼 감독모드 원정은 순위에 등록되지 않습니다. ‘AI 감독모드 · 1단계부터’처럼 아무것도 없는 1단계에서 시작한 원정만 등록할 수 있습니다."
      : "단계 선택이나 비밀 진입으로 시작한 원정은 순위에 등록되지 않습니다. 1단계부터 시작한 일반 원정만 등록할 수 있습니다."}</p>
      : record.clearedStages === 0 ? <p className="ms-expedition-note">1단계를 성공해야 순위에 등록할 수 있습니다.</p>
      : <>
        <div className="ms-daily-entry ms-expedition-entry">
          <label><span>기록 이름</span><input value={displayName} maxLength={12} onChange={(event) => setDisplayName(event.target.value)} aria-label="원정 순위 기록 이름" /></label>
          <button type="button" onClick={register} disabled={!normalizedName || submitting || registeredName === normalizedName}>
            {submitting ? "등록 중" : registeredName === null ? (supervised ? "감독 기록 등록" : "순위 등록") : registeredName === normalizedName ? "등록 완료" : "이름 바꿔 등록"}
          </button>
        </div>
        {weekRank && allTimeRank && <p className="ms-expedition-result" role="status">
          이번 주 {mudflatExpeditionRankLabel(weekRank.rank, result?.week?.entries)} · 역대 {mudflatExpeditionRankLabel(allTimeRank.rank, result?.allTime?.entries)}
          {!result?.improved?.week && <small>이번 주에 더 좋은 기록이 있어 그 기록이 유지됩니다.</small>}
          {result?.improved?.week && !result?.improved?.allTime && <small>역대 기록은 이전 원정이 더 좋아 그대로 유지됩니다.</small>}
        </p>}
        {status && <p className="ms-expedition-note" role="status">{status}</p>}
      </>}
    {record.rescues > 0 && <p className="ms-expedition-rescues">이번 원정 구조 재도전 {record.rescues}회</p>}
  </section>;
}
