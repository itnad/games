import assert from "node:assert/strict";
import test from "node:test";
import {
  MUDFLAT_EXPEDITION_MAX_VALUE,
  mudflatExpeditionRecord,
  mudflatExpeditionRecordIsBetter,
  mudflatIsFreshExpeditionStart,
  mudflatKstWeekStart,
  mudflatWeekRangeLabel,
  normalizeMudflatExpeditionSkills,
  parseMudflatExpeditionSkills,
  validateMudflatExpeditionRecord,
} from "../app/mudflat-expedition-ranking.js";
import { createMudflatDevBuild, mudflatDevBuildCampaign } from "../app/mudflat-dev-build.js";

test("weekly expedition ranking starts on Monday in KST", () => {
  assert.equal(mudflatKstWeekStart(Date.parse("2026-12-03T03:00:00Z")), "2026-11-30"); // 목요일
  assert.equal(mudflatKstWeekStart(Date.parse("2026-12-06T14:59:00Z")), "2026-11-30"); // KST 일요일 23:59
  assert.equal(mudflatKstWeekStart(Date.parse("2026-12-06T15:00:00Z")), "2026-12-07"); // KST 월요일 0시(UTC로는 일요일)
  assert.equal(mudflatKstWeekStart(Date.parse("2027-01-01T00:00:00Z")), "2026-12-28"); // 해가 바뀌어도 그 주 월요일
  assert.equal(mudflatWeekRangeLabel("2026-11-30"), "11.30 ~ 12.06");
  assert.equal(mudflatWeekRangeLabel("bad"), "");
});

test("expedition records rank by cleared stages, then score, then catches", () => {
  const base = { clearedStages: 5, score: 40000, caught: 500 };
  assert.equal(mudflatExpeditionRecordIsBetter(null, base), true);
  assert.equal(mudflatExpeditionRecordIsBetter(base, { clearedStages: 6, score: 1, caught: 1 }), true, "더 멀리 간 원정이 점수가 낮아도 앞선다");
  assert.equal(mudflatExpeditionRecordIsBetter(base, { clearedStages: 4, score: 99999, caught: 999 }), false);
  assert.equal(mudflatExpeditionRecordIsBetter(base, { ...base, score: 40001 }), true);
  assert.equal(mudflatExpeditionRecordIsBetter(base, { ...base, caught: 501 }), true);
  assert.equal(mudflatExpeditionRecordIsBetter(base, { ...base }), false, "같으면 먼저 남긴 기록 유지");
});

test("the record counts only finished stages and the active selectable skills", () => {
  const record = mudflatExpeditionRecord(
    { stage: 7, totalScore: 51230.6, totalCaught: 742 },
    { level: 38, levels: { tongs: 6, digging: 4, fireball: 6, net: 5, harpoon: 3 }, activeSkills: ["fireball", "net", "tongs", "unknown"] },
  );
  assert.deepEqual(record, { clearedStages: 6, score: 51230, caught: 742, level: 38, skills: [{ id: "fireball", level: 6 }, { id: "net", level: 5 }] });
  assert.equal(mudflatExpeditionRecord({ stage: 1 }, { level: 2, levels: {}, activeSkills: [] }).clearedStages, 0);
});

test("skill sets accept up to six distinct selectable skills within their max level", () => {
  assert.deepEqual(normalizeMudflatExpeditionSkills([{ id: "fireball", level: 6 }]), [{ id: "fireball", level: 6 }]);
  assert.deepEqual(normalizeMudflatExpeditionSkills([]), []);
  assert.equal(normalizeMudflatExpeditionSkills([{ id: "tongs", level: 3 }]), null, "집게·호미질은 고정 기술이라 세팅 목록에 없다");
  assert.equal(normalizeMudflatExpeditionSkills([{ id: "fireball", level: 7 }]), null);
  assert.equal(normalizeMudflatExpeditionSkills([{ id: "fireball", level: 2 }, { id: "fireball", level: 3 }]), null);
  assert.equal(normalizeMudflatExpeditionSkills(["net", "harpoon", "boots", "snack", "rocker", "basket", "fireball"].map((id) => ({ id, level: 1 }))), null);
  assert.equal(normalizeMudflatExpeditionSkills("fireball"), null);
  assert.deepEqual(parseMudflatExpeditionSkills('[{"id":"net","level":2}]'), [{ id: "net", level: 2 }]);
  assert.deepEqual(parseMudflatExpeditionSkills("{broken"), []);
});

test("the server checks only the format of a record and never rejects large hauls", () => {
  const valid = { clearedStages: 3, score: 30000, caught: 400, level: 20, skills: [{ id: "net", level: 2 }] };
  assert.deepEqual(validateMudflatExpeditionRecord(valid), { record: { ...valid, rescues: 0, supervised: false } });
  assert.equal(validateMudflatExpeditionRecord({ ...valid, supervised: true }).record.supervised, true);
  assert.equal(validateMudflatExpeditionRecord({ ...valid, supervised: "yes" }).record.supervised, false);
  assert.match(validateMudflatExpeditionRecord({ ...valid, clearedStages: 0 }).error, /1단계 이상/);
  // 조과통을 끝까지 강화하면 한 단계에 3,800마리까지 담는다. 예전 상한(단계당 600마리·80,000점)은 이런 정상 기록을 거절했다.
  const bigHaul = { ...valid, score: 3 * 400_000, caught: 3 * 3800, level: 1200, rescues: 1500 };
  assert.deepEqual(validateMudflatExpeditionRecord(bigHaul), { record: { ...bigHaul, supervised: false } });
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, score: MUDFLAT_EXPEDITION_MAX_VALUE + 1 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, caught: -1 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, caught: "많이" }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, level: 0 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, score: 1.5 }));
  assert.match(validateMudflatExpeditionRecord({ ...valid, score: 1.5 }).error, /올바른 숫자가 아닙니다/);
  assert.match(validateMudflatExpeditionRecord({ ...valid, skills: [{ id: "digging", level: 1 }] }).error, /채집기술 목록/);
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, rescues: -1 }));
});

// createCampaign("beginner", "normal", 1)과 같은 값(모델은 TypeScript라 테스트에서 그대로 적는다).
const FRESH_NORMAL = {
  version: 1, mode: "normal", characterId: "beginner", stage: 1, coins: 0, hp: 100, maxHp: 100, baseMaxHp: 100,
  level: 1, xp: 0, nextXp: 10, levels: { tongs: 1, harpoon: 0, net: 0, boots: 0, basket: 0, snack: 0, rocker: 0, digging: 1 }, activeSkills: [],
  equipment: { headlamp: 0, cooler: 0, vest: 0, gloves: 0, waders: 0 }, inventory: {}, lastHaul: {}, lastSaleValue: 0, totalScore: 0,
  lastBossCaught: false, gemsCollected: 0, digsCompleted: 0, lateRockFlips: 0,
  hitByCrab: false, hitByShrimp: false, hitByRock: false, hitByTide: false, hitByMosquito: false, hitByPufferfish: false,
};

test("supervisor runs count only from an untouched stage-1 start", () => {
  assert.equal(mudflatIsFreshExpeditionStart({ ...FRESH_NORMAL }, FRESH_NORMAL), true, "AI 감독모드 · 1단계부터 프리셋");
  const defaultBuild = createMudflatDevBuild("normal");
  assert.equal(mudflatIsFreshExpeditionStart(mudflatDevBuildCampaign(defaultBuild, FRESH_NORMAL), FRESH_NORMAL), false, "빌더 기본값은 코인 1000");
  const freshBuild = { ...defaultBuild, coins: 0 };
  assert.equal(mudflatIsFreshExpeditionStart(mudflatDevBuildCampaign(freshBuild, FRESH_NORMAL), FRESH_NORMAL), true, "빌더도 코인 0·기본 상태면 같은 기회");
  const changed = [
    { ...freshBuild, stage: 2 },
    { ...freshBuild, level: 3 },
    { ...freshBuild, levels: { ...freshBuild.levels, fireball: 1 } },
    { ...freshBuild, levels: { ...freshBuild.levels, tongs: 2 } },
    { ...freshBuild, equipment: { ...freshBuild.equipment, headlamp: 1 } },
    { ...freshBuild, mosquitoRepellent: true },
    { ...freshBuild, hpPercent: 50 },
    { ...freshBuild, gemsCollected: 10 },
    { ...freshBuild, hitByCrab: true },
  ];
  for (const build of changed) assert.equal(mudflatIsFreshExpeditionStart(mudflatDevBuildCampaign(build, FRESH_NORMAL), FRESH_NORMAL), false, JSON.stringify(build).slice(0, 80));
  assert.equal(mudflatIsFreshExpeditionStart({ ...FRESH_NORMAL, mode: "kids" }, FRESH_NORMAL), false);
  assert.equal(mudflatIsFreshExpeditionStart(null, FRESH_NORMAL), false);
});
