// 일반 원정 순위: 1단계부터 아무것도 없이 시작한 일반 모드 원정만 같은 기회로 보고 비교한다.
// 기록은 원정이 끝나는 순간(쓰러짐) 사람이 이름을 확정해 등록하고, 주간(KST 월요일 시작)과 역대 순위에 함께 반영한다.
import { MUDFLAT_FIXED_GENERAL_SKILL_IDS, MUDFLAT_GENERAL_UPGRADES } from "./mudflat-survivor-engine.js";

export const MUDFLAT_EXPEDITION_ALL_TIME = "all";
export const MUDFLAT_EXPEDITION_MAX_SKILLS = 6;
export const MUDFLAT_EXPEDITION_MAX_STAGES = 500;
// 한 단계에서 낼 수 있는 점수·채집 수의 넉넉한 상한(수납 한도 500마리 × 최고 생물 점수 + 시간·대왕 박하지 보너스보다 큼).
export const MUDFLAT_EXPEDITION_SCORE_PER_STAGE = 80_000;
export const MUDFLAT_EXPEDITION_CAUGHT_PER_STAGE = 600;
export const MUDFLAT_EXPEDITION_MAX_LEVEL = 999;
export const MUDFLAT_EXPEDITION_MAX_RESCUES = 1_000;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 이번 주 월요일(KST) 날짜. 주간 순위의 기간 키로 쓴다. */
export function mudflatKstWeekStart(now = Date.now()) {
  const kst = new Date(Number(now) + KST_OFFSET_MS);
  const daysSinceMonday = (kst.getUTCDay() + 6) % 7;
  return new Date(kst.getTime() - daysSinceMonday * DAY_MS).toISOString().slice(0, 10);
}

/** "11.30 ~ 12.06" */
export function mudflatWeekRangeLabel(weekStart) {
  const start = Date.parse(`${weekStart}T00:00:00Z`);
  if (!Number.isFinite(start)) return "";
  const label = (time) => new Date(time).toISOString().slice(5, 10).replace("-", ".");
  return `${label(start)} ~ ${label(start + 6 * DAY_MS)}`;
}

const SELECTABLE_SKILLS = new Map(MUDFLAT_GENERAL_UPGRADES
  .filter((skill) => !MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id))
  .map((skill) => [skill.id, skill]));

export function mudflatExpeditionSkillName(id) {
  return SELECTABLE_SKILLS.get(id)?.name ?? id;
}

/**
 * 활성 기술 목록을 [{ id, level }]로 정리한다. 일반 모드 선택 기술이 아니거나, 겹치거나, 레벨이 범위를 벗어나면 null.
 * @param {unknown} value
 */
export function normalizeMudflatExpeditionSkills(value) {
  if (!Array.isArray(value) || value.length > MUDFLAT_EXPEDITION_MAX_SKILLS) return null;
  const seen = new Set();
  const skills = [];
  for (const item of value) {
    const id = item && typeof item === "object" ? item.id : null;
    const level = item && typeof item === "object" ? Number(item.level) : NaN;
    const skill = typeof id === "string" ? SELECTABLE_SKILLS.get(id) : null;
    if (!skill || seen.has(id) || !Number.isInteger(level) || level < 1 || level > skill.max) return null;
    seen.add(id); skills.push({ id, level });
  }
  return skills;
}

/**
 * 쓰러진 순간의 원정에서 등록할 기록을 만든다. 성공 단계·점수·채집 수는 끝까지 마친 단계까지만 센다
 * (쓰러진 단계의 채집물은 팔지 못했으므로). 레벨과 기술은 쓰러진 순간의 값이다.
 * @param {{ stage: number, totalScore?: number, totalCaught?: number }} campaign
 * @param {{ level: number, levels: Record<string, number>, activeSkills: string[] }} runtime
 */
export function mudflatExpeditionRecord(campaign, runtime) {
  return {
    clearedStages: Math.max(0, Math.floor(Number(campaign.stage) || 1) - 1),
    score: Math.max(0, Math.floor(Number(campaign.totalScore) || 0)),
    caught: Math.max(0, Math.floor(Number(campaign.totalCaught) || 0)),
    level: Math.max(1, Math.floor(Number(runtime.level) || 1)),
    skills: (runtime.activeSkills ?? [])
      .filter((id) => SELECTABLE_SKILLS.has(id) && (runtime.levels?.[id] ?? 0) > 0)
      .slice(0, MUDFLAT_EXPEDITION_MAX_SKILLS)
      .map((id) => ({ id, level: Math.min(SELECTABLE_SKILLS.get(id).max, Math.floor(runtime.levels[id])) })),
  };
}

/**
 * 개발 도구 감독모드 원정이 "아무것도 없는 1단계"에서 시작했는지. 맞춤 빌더로 기술·장비·코인·레벨·해금 집계를
 * 바꿨거나 2단계 이상에서 시작했으면 false. base는 createCampaign(..., "normal", 1)의 결과다.
 */
export function mudflatIsFreshExpeditionStart(campaign, base) {
  if (!campaign || !base || campaign.mode !== "normal" || campaign.stage !== 1) return false;
  if (campaign.coins !== base.coins || campaign.level !== base.level || (campaign.xp ?? 0) !== (base.xp ?? 0)) return false;
  const levelKeys = new Set([...Object.keys(campaign.levels ?? {}), ...Object.keys(base.levels ?? {})]);
  for (const key of levelKeys) if ((campaign.levels?.[key] ?? 0) !== (base.levels?.[key] ?? 0)) return false;
  if ((campaign.activeSkills ?? []).length > 0) return false;
  if (Object.values(campaign.equipment ?? {}).some((level) => Number(level) > 0)) return false;
  if (campaign.maxHp !== base.maxHp || campaign.hp !== campaign.maxHp) return false;
  if ((campaign.gemsCollected ?? 0) > 0 || (campaign.digsCompleted ?? 0) > 0 || (campaign.lateRockFlips ?? 0) > 0) return false;
  return !["hitByCrab", "hitByShrimp", "hitByRock", "hitByTide", "hitByMosquito", "hitByPufferfish"].some((key) => campaign[key] === true);
}

/** 순위 정렬: 성공 단계 → 점수 → 채집 수. 같으면 먼저 남긴 기록이 앞선다. */
export function mudflatExpeditionRecordIsBetter(current, candidate) {
  if (!current) return true;
  if (candidate.clearedStages !== current.clearedStages) return candidate.clearedStages > current.clearedStages;
  if (candidate.score !== current.score) return candidate.score > current.score;
  return candidate.caught > current.caught;
}

function integerInRange(value, minimum, maximum) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= minimum && numeric <= maximum ? numeric : null;
}

/**
 * 서버가 받는 기록 검증. 성공 단계에 비해 점수·채집 수가 지나치게 크면 거절한다.
 * supervised는 AI 감독모드 원정 기록(등록마다 새 참가자 ID로 올라가며, 순위에서는 직접 플레이와 똑같이 보인다).
 * @returns {{ record: { clearedStages: number, score: number, caught: number, level: number, skills: { id: string, level: number }[], rescues: number, supervised: boolean } } | { error: string }}
 */
export function validateMudflatExpeditionRecord(payload) {
  const clearedStages = integerInRange(payload?.clearedStages, 1, MUDFLAT_EXPEDITION_MAX_STAGES);
  if (clearedStages === null) return { error: "1단계 이상 성공한 원정만 등록할 수 있습니다." };
  const score = integerInRange(payload.score, 0, clearedStages * MUDFLAT_EXPEDITION_SCORE_PER_STAGE);
  const caught = integerInRange(payload.caught, 0, clearedStages * MUDFLAT_EXPEDITION_CAUGHT_PER_STAGE);
  const level = integerInRange(payload.level, 1, MUDFLAT_EXPEDITION_MAX_LEVEL);
  const rescues = integerInRange(payload.rescues ?? 0, 0, MUDFLAT_EXPEDITION_MAX_RESCUES);
  const skills = normalizeMudflatExpeditionSkills(payload.skills);
  if (score === null || caught === null || level === null || rescues === null || skills === null) return { error: "기록 수치가 허용 범위를 벗어났습니다." };
  return { record: { clearedStages, score, caught, level, skills, rescues, supervised: payload.supervised === true } };
}

/** 저장된 기술 JSON을 다시 읽는다. 깨진 값은 빈 목록. */
export function parseMudflatExpeditionSkills(text) {
  try { return normalizeMudflatExpeditionSkills(JSON.parse(String(text))) ?? []; } catch { return []; }
}
