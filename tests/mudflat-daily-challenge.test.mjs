import assert from "node:assert/strict";
import test from "node:test";
import {
  mudflatDailyChallengeForDate,
  MUDFLAT_DAILY_PACE_INTERVAL,
  MUDFLAT_DAILY_PACE_MAX_SAMPLES,
  mudflatDailyDefaultName,
  mudflatDailyPaceDiffLabel,
  mudflatDailyPaceSamplesDue,
  mudflatDailyPaceScoreAt,
  normalizeMudflatDailyPace,
  parseMudflatDailyPace,
  mudflatDailyRecordIsBetter,
  mudflatDailyShareCard,
  mudflatDailyShareSceneCaption,
  mudflatKstDate,
  mudflatPreviousKstDate,
  normalizeMudflatDailyName,
  validMudflatDailyParticipantId,
} from "../app/mudflat-daily-challenge.js";

test("today's mudflat uses a stable KST date, stage and seed", () => {
  assert.equal(mudflatKstDate(Date.parse("2026-11-08T15:30:00Z")), "2026-11-09");
  assert.deepEqual(mudflatDailyChallengeForDate("2026-11-09"), {
    date: "2026-11-09",
    stage: 5,
    seed: 3797903052,
  });
  assert.deepEqual(mudflatDailyChallengeForDate("2026-11-09"), mudflatDailyChallengeForDate("2026-11-09"));
});

test("daily ranking keeps only a better successful return without counting attempts", () => {
  const current = { completed: true, score: 1200, caught: 40, elapsed: 150 };
  assert.equal(mudflatDailyRecordIsBetter(current, { completed: false, score: 0, caught: 60, elapsed: 100 }), false);
  assert.equal(mudflatDailyRecordIsBetter(current, { completed: true, score: 1199, caught: 99, elapsed: 90 }), false);
  assert.equal(mudflatDailyRecordIsBetter(current, { completed: true, score: 1200, caught: 41, elapsed: 160 }), true);
  assert.equal(mudflatDailyRecordIsBetter(current, { completed: true, score: 1200, caught: 40, elapsed: 149 }), true);
  assert.equal(mudflatDailyRecordIsBetter(current, { completed: true, score: 1200, caught: 40, elapsed: 150 }), false);
  assert.equal(mudflatDailyRecordIsBetter({ completed: false, score: 0, caught: 0, elapsed: 20 }, { completed: true, score: 1, caught: 1, elapsed: 200 }), true);
});

test("daily stages rotate only through the comparable regular stages", () => {
  const challenges = Array.from({ length: 31 }, (_, day) => mudflatDailyChallengeForDate(`2026-12-${String(day + 1).padStart(2, "0")}`));
  assert.ok(challenges.every(({ stage, seed }) => stage >= 2 && stage <= 8 && Number.isInteger(seed) && seed > 0));
  assert.ok(new Set(challenges.map(({ stage }) => stage)).size >= 6);
});

test("daily identities and public names are bounded before submission", () => {
  assert.equal(normalizeMudflatDailyName("  갯벌\n 최고   선수  "), "갯벌 최고 선수");
  assert.equal(Array.from(normalizeMudflatDailyName("가나다라마바사아자차카타파하")).length, 12);
  assert.equal(mudflatDailyDefaultName("12345678-abcd-ef00"), "갯벌꾼 EF00");
  assert.equal(validMudflatDailyParticipantId("12345678-abcd-ef00"), true);
  assert.equal(validMudflatDailyParticipantId("short"), false);
});

test("yesterday's mudflat is the previous KST date, across month and year boundaries", () => {
  assert.equal(mudflatPreviousKstDate("2026-12-03"), "2026-12-02");
  assert.equal(mudflatPreviousKstDate("2026-03-01"), "2026-02-28");
  assert.equal(mudflatPreviousKstDate("2028-03-01"), "2028-02-29");
  assert.equal(mudflatPreviousKstDate("2027-01-01"), "2026-12-31");
  assert.equal(mudflatPreviousKstDate(mudflatKstDate(Date.parse("2026-11-08T15:30:00Z"))), "2026-11-08", "KST 자정이 지나면 전날은 UTC 날짜와 같다");
  assert.deepEqual(mudflatDailyChallengeForDate(mudflatPreviousKstDate("2026-11-10")), mudflatDailyChallengeForDate("2026-11-09"));
});

test("the daily share card shows a rank only for a saved, improved, completed record", () => {
  const base = { date: "2026-12-03", stage: 4, seed: 1, completed: true, score: 48250, caught: 161, elapsed: 312, remainingHp: 37, bossCaught: true, submission: "saved", rank: 12, finishers: 87, recordImproved: true };
  const card = mudflatDailyShareCard(base, { stageName: "어두운 갯벌", host: "games.example.com" });
  assert.equal(card.dateLine, "2026.12.03 · 4단계 어두운 갯벌");
  assert.equal(card.title, "오늘의 갯벌 귀환 성공");
  assert.equal(card.scoreText, "48,250");
  assert.equal(card.scoreUnit, "점");
  assert.equal(card.rankText, "12위 / 87명");
  assert.equal(card.badge, "대왕 박하지 포획");
  assert.deepEqual(card.stats, [{ label: "채집", value: "161마리" }, { label: "원정 시간", value: "5:12" }, { label: "남은 체력", value: "37" }]);
  assert.equal(card.link, "games.example.com/haeru");
  assert.equal(card.fileName, "haerujilot-daily-2026-12-03.png");
  // 공유 이미지 위쪽 게임 장면의 설명.
  assert.equal(mudflatDailyShareSceneCaption("defeat"), "쓰러진 순간");
  assert.equal(mudflatDailyShareSceneCaption("peak"), "가장 북적였던 순간");
  assert.equal(mudflatDailyShareSceneCaption("last"), "마지막 장면");
  // 이번 판이 오늘 최고 기록이 아니면, 등록 중·실패면 그 순위는 이번 판의 순위가 아니므로 싣지 않는다.
  assert.equal(mudflatDailyShareCard({ ...base, recordImproved: false }).rankText, null);
  assert.equal(mudflatDailyShareCard({ ...base, submission: "submitting" }).rankText, null);
  assert.equal(mudflatDailyShareCard({ ...base, submission: "failed" }).rankText, null);
  assert.equal(mudflatDailyShareCard({ ...base, finishers: undefined }).rankText, "12위");
  const failed = mudflatDailyShareCard({ ...base, completed: false, score: 0, caught: 23, elapsed: 198, remainingHp: 0, bossCaught: false, rank: null });
  assert.equal(failed.title, "오늘의 갯벌 도전 종료");
  assert.equal(failed.scoreText, "귀환 실패");
  assert.equal(failed.scoreUnit, "");
  assert.equal(failed.rankText, null);
  assert.equal(failed.badge, null);
  assert.equal(failed.stats[1].value, "3:18");
  assert.equal(mudflatDailyShareCard(base).dateLine, "2026.12.03 · 4단계");
});

test("the score pace compares both players at the same moment, not at the same place", () => {
  assert.equal(MUDFLAT_DAILY_PACE_INTERVAL, 10);
  // 표본은 10초 경계마다 하나씩이다.
  assert.equal(mudflatDailyPaceSamplesDue(0), 0);
  assert.equal(mudflatDailyPaceSamplesDue(9.99), 0);
  assert.equal(mudflatDailyPaceSamplesDue(10), 1);
  assert.equal(mudflatDailyPaceSamplesDue(262), 26);
  assert.equal(mudflatDailyPaceSamplesDue(999_999), MUDFLAT_DAILY_PACE_MAX_SAMPLES);
  assert.equal(mudflatDailyPaceSamplesDue(Number.NaN), 0);

  const samples = [60, 150, 260];
  // 첫 표본 전은 0점에서 시작해 직선으로 잇는다.
  assert.equal(mudflatDailyPaceScoreAt(samples, 0, 900), 0);
  assert.equal(mudflatDailyPaceScoreAt(samples, 5, 900), 30);
  assert.equal(mudflatDailyPaceScoreAt(samples, 10, 900), 60);
  assert.equal(mudflatDailyPaceScoreAt(samples, 15, 900), 105);
  assert.equal(mudflatDailyPaceScoreAt(samples, 29.9, 900), 259);
  // 상대의 원정이 끝난 뒤로는 최종 점수(귀환 가산점 포함)로 고정한다.
  assert.equal(mudflatDailyPaceScoreAt(samples, 30, 900), 900);
  assert.equal(mudflatDailyPaceScoreAt(samples, 500, 900), 900);
  assert.equal(mudflatDailyPaceScoreAt([], 20, 900), 900);
  assert.equal(mudflatDailyPaceScoreAt(samples, -5, 900), 0);

  assert.equal(mudflatDailyPaceDiffLabel(0), "±0");
  assert.equal(mudflatDailyPaceDiffLabel(1234), "+1,234");
  assert.equal(mudflatDailyPaceDiffLabel(-260), "−260");
});

test("a malformed pace is dropped instead of being stored or trusted", () => {
  assert.deepEqual(normalizeMudflatDailyPace([0, 40, 98]), [0, 40, 98]);
  for (const bad of [null, undefined, "[]", {}, [], [1, -5], [1, 2.5], [1, "3"], [1, Number.NaN], [1e12]]) {
    assert.equal(normalizeMudflatDailyPace(bad), null, JSON.stringify(bad));
  }
  assert.equal(normalizeMudflatDailyPace(Array(MUDFLAT_DAILY_PACE_MAX_SAMPLES).fill(1)).length, MUDFLAT_DAILY_PACE_MAX_SAMPLES);
  assert.equal(normalizeMudflatDailyPace(Array(MUDFLAT_DAILY_PACE_MAX_SAMPLES + 1).fill(1)), null);

  assert.deepEqual(parseMudflatDailyPace("[60,150]"), [60, 150]);
  for (const bad of [null, "", "{", "null", "[]", "[1,-2]", "{\"a\":1}"]) assert.equal(parseMudflatDailyPace(bad), null, String(bad));
});
