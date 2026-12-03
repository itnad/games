import assert from "node:assert/strict";
import test from "node:test";
import {
  MUDFLAT_EXPEDITION_SCORE_PER_STAGE,
  mudflatExpeditionRecord,
  mudflatExpeditionRecordIsBetter,
  mudflatKstWeekStart,
  mudflatWeekRangeLabel,
  normalizeMudflatExpeditionSkills,
  parseMudflatExpeditionSkills,
  validateMudflatExpeditionRecord,
} from "../app/mudflat-expedition-ranking.js";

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

test("the server rejects records that are impossible for the cleared stages", () => {
  const valid = { clearedStages: 3, score: 30000, caught: 400, level: 20, skills: [{ id: "net", level: 2 }] };
  assert.deepEqual(validateMudflatExpeditionRecord(valid), { record: { ...valid, rescues: 0 } });
  assert.match(validateMudflatExpeditionRecord({ ...valid, clearedStages: 0 }).error, /1단계 이상/);
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, score: 3 * MUDFLAT_EXPEDITION_SCORE_PER_STAGE + 1 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, caught: 3 * 600 + 1 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, level: 0 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, score: 1.5 }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, skills: [{ id: "digging", level: 1 }] }));
  assert.ok("error" in validateMudflatExpeditionRecord({ ...valid, rescues: -1 }));
});
