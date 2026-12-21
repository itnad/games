const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const FIRST_DAILY_STAGE = 2;
const DAILY_STAGE_COUNT = 7;

export const MUDFLAT_DAILY_PARTICIPANT_KEY = "paperoid-mudflat-daily-participant-v1";
export const MUDFLAT_DAILY_NAME_KEY = "paperoid-mudflat-daily-name-v1";

function hashText(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

export function mudflatKstDate(now = Date.now()) {
  return new Date(Number(now) + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function mudflatDailyChallengeForDate(date = mudflatKstDate()) {
  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : mudflatKstDate();
  const stageHash = hashText(`haeru-stage:${normalizedDate}`);
  const stage = FIRST_DAILY_STAGE + stageHash % DAILY_STAGE_COUNT;
  const seed = hashText(`haeru-seed:${normalizedDate}:${stage}`);
  return { date: normalizedDate, stage, seed };
}

// 바로 전 KST 날짜("어제의 갯벌"). 날짜 문자열만 다루므로 기기 시간대와 무관하다.
export function mudflatPreviousKstDate(date = mudflatKstDate()) {
  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : mudflatKstDate();
  return new Date(Date.parse(`${normalizedDate}T00:00:00Z`) - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function normalizeMudflatDailyName(value) {
  if (typeof value !== "string") return "";
  return Array.from(value.replace(/[\u0000-\u001f\u007f]/g, "").trim().replace(/\s+/g, " ")).slice(0, 12).join("");
}

export function mudflatDailyDefaultName(participantId) {
  const suffix = String(participantId ?? "").replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase() || "0000";
  return `갯벌꾼 ${suffix}`;
}

export function validMudflatDailyParticipantId(value) {
  return typeof value === "string" && /^[a-z0-9-]{16,64}$/i.test(value);
}

export function mudflatDailyRecordIsBetter(current, candidate) {
  if (!candidate?.completed) return false;
  if (!current?.completed) return true;
  if (candidate.score !== current.score) return candidate.score > current.score;
  if (candidate.caught !== current.caught) return candidate.caught > current.caught;
  return candidate.elapsed < current.elapsed;
}

function formatDailyElapsed(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}

/**
 * 공유 이미지 위쪽에 넣는 게임 장면의 설명. defeat: 쓰러진 판의 마지막 화면, peak: 귀환한 판에서 화면에 생물이
 * 가장 많았던 순간, last: 그 밖의 마지막 화면(도중에 나갔거나, 이어하기로 돌아와 붐빈 순간을 잡지 못한 판).
 * @param {"defeat" | "peak" | "last"} kind
 */
export function mudflatDailyShareSceneCaption(kind) {
  if (kind === "defeat") return "쓰러진 순간";
  if (kind === "peak") return "가장 북적였던 순간";
  return "마지막 장면";
}

/**
 * 결과 공유 이미지 카드에 들어갈 문구. 그림은 mudflat-daily-share-card.ts가 그리고, 여기서는 글자만 정한다.
 * 순위는 이번 원정이 오늘 최고 기록으로 저장됐을 때만 싣는다(이번 점수와 다른 기록의 순위를 섞지 않음).
 * @param {{ date: string, stage: number, completed: boolean, score: number, caught: number, elapsed: number, remainingHp: number, bossCaught: boolean, submission?: string, recordImproved?: boolean, rank?: number | null, finishers?: number }} result
 * @param {{ stageName?: string, host?: string }} [options]
 */
export function mudflatDailyShareCard(result, options = {}) {
  const showRank = result.completed && result.submission === "saved" && result.recordImproved === true && Number(result.rank) > 0;
  const finishers = Number(result.finishers) || 0;
  const rankText = showRank ? (finishers >= Number(result.rank) ? `${result.rank}위 / ${finishers}명` : `${result.rank}위`) : null;
  return {
    eyebrow: "HAERUJILOT · DAILY MUDFLAT",
    dateLine: `${String(result.date).replaceAll("-", ".")} · ${result.stage}단계${options.stageName ? ` ${options.stageName}` : ""}`,
    title: result.completed ? "오늘의 갯벌 귀환 성공" : "오늘의 갯벌 도전 종료",
    scoreText: result.completed ? Number(result.score || 0).toLocaleString("ko-KR") : "귀환 실패",
    scoreUnit: result.completed ? "점" : "",
    rankText,
    badge: result.bossCaught ? "대왕 박하지 포획" : null,
    stats: [
      { label: "채집", value: `${Math.max(0, Math.floor(Number(result.caught) || 0))}마리` },
      { label: "원정 시간", value: formatDailyElapsed(result.elapsed) },
      { label: "남은 체력", value: String(Math.max(0, Math.floor(Number(result.remainingHp) || 0))) },
    ],
    footer: "같은 갯벌에 도전해 보세요",
    link: `${options.host || "paperoid"}/haeru`,
    fileName: `haerujilot-daily-${result.date}.png`,
  };
}
