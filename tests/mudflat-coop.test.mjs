import assert from "node:assert/strict";
import test from "node:test";
import {
  MUDFLAT_COOP_HOLD_RELEASE_SECONDS,
  MUDFLAT_COOP_MAX_PLAYERS,
  MUDFLAT_COOP_MAX_STAGE,
  MUDFLAT_COOP_MIN_STAGE,
  clampMudflatCoopStage,
  createMudflatCoopRoomCode,
  decodeMudflatCoopFrame,
  encodeMudflatCoopFrame,
  mudflatCoopCentroid,
  mudflatCoopCreatureLoad,
  mudflatCoopHoldAllowed,
  mudflatCoopHoldSecondsLeft,
  mudflatCoopHostId,
  mudflatCoopNearestPoint,
  mudflatCoopPlayerColor,
  mudflatCoopReconcileHp,
  mudflatCoopSeed,
  mudflatCoopStatusLabel,
  mudflatCoopTeamSummary,
  nextMudflatCoopSeat,
  normalizeMudflatCoopName,
  normalizeMudflatCoopRoomCode,
} from "../app/mudflat-coop.js";

test("room codes are five digits that are easy to type on a phone", () => {
  assert.equal(createMudflatCoopRoomCode(() => 0), "10000");
  assert.equal(createMudflatCoopRoomCode(() => .999999999), "99999");
  assert.equal(createMudflatCoopRoomCode(() => 1), "99999");
  for (let index = 0; index < 50; index += 1) assert.match(createMudflatCoopRoomCode(), /^[1-9]\d{4}$/);
  assert.equal(normalizeMudflatCoopRoomCode(" 12 345 "), "12345");
  assert.equal(normalizeMudflatCoopRoomCode("12-345"), "12345");
  for (const bad of ["", "1234", "123456", "01234", "abcde", null, undefined]) assert.equal(normalizeMudflatCoopRoomCode(bad), null, String(bad));
});

test("names shown to teammates are bounded and cannot break the relay frame", () => {
  assert.equal(normalizeMudflatCoopName("  갯벌   꾼 "), "갯벌 꾼");
  assert.equal(normalizeMudflatCoopName("가|나\n다"), "가 나 다");
  assert.equal(Array.from(normalizeMudflatCoopName("가".repeat(40))).length, 12);
  for (const empty of ["", "   ", null, undefined, "|"]) assert.equal(normalizeMudflatCoopName(empty), "갯벌꾼");
});

test("the relay frame carries the sender seat and rejects anything that is not an object", () => {
  const frame = encodeMudflatCoopFrame(3, JSON.stringify({ t: "s", p: [1, 2] }));
  assert.equal(frame, '3|{"t":"s","p":[1,2]}');
  assert.deepEqual(decodeMudflatCoopFrame(frame), { from: 3, payload: { t: "s", p: [1, 2] } });
  // 내용 안의 "|"는 보낸 사람 구분에 쓰이지 않는다.
  assert.deepEqual(decodeMudflatCoopFrame('0|{"t":"join","name":"a|b"}'), { from: 0, payload: { t: "join", name: "a|b" } });
  for (const bad of [null, 5, "", "{}", "|{}", "x|{}", "1|", "1|[1,2]", "1|null", "1|not json", "1000|{}", "-1|{}", "1.5|{}"]) {
    assert.equal(decodeMudflatCoopFrame(bad), null, String(bad));
  }
});

test("seats fill from one, and the lowest remaining seat is the host", () => {
  assert.equal(nextMudflatCoopSeat([]), 1);
  assert.equal(nextMudflatCoopSeat([1, 2]), 3);
  assert.equal(nextMudflatCoopSeat([1, 3, 4]), 2);
  assert.equal(nextMudflatCoopSeat([1, 2, 3, 4]), 0);
  assert.equal(MUDFLAT_COOP_MAX_PLAYERS, 4);
  assert.equal(mudflatCoopHostId([3, 2, 4]), 2);
  assert.equal(mudflatCoopHostId([4]), 4);
  assert.equal(mudflatCoopHostId([]), 0);
  assert.equal(mudflatCoopHostId([0, -1, 2.5, 3]), 3);
});

test("stages stay inside the named stages so everyone gets the same environment", () => {
  assert.equal(MUDFLAT_COOP_MIN_STAGE, 1);
  assert.equal(MUDFLAT_COOP_MAX_STAGE, 8);
  assert.equal(clampMudflatCoopStage(0), 1);
  assert.equal(clampMudflatCoopStage(3.9), 3);
  assert.equal(clampMudflatCoopStage(99), 8);
  assert.equal(clampMudflatCoopStage("abc"), 1);
});

test("each player gets a different seed and colour from the same room", () => {
  const seeds = [1, 2, 3, 4].map((id) => mudflatCoopSeed(123456, id));
  assert.equal(new Set(seeds).size, 4);
  for (const seed of seeds) assert.ok(Number.isInteger(seed) && seed > 0 && seed <= 0xffffffff);
  assert.equal(mudflatCoopSeed(123456, 2), mudflatCoopSeed(123456, 2));
  assert.equal(new Set([1, 2, 3, 4].map(mudflatCoopPlayerColor)).size, 4);
  assert.equal(mudflatCoopPlayerColor(5), mudflatCoopPlayerColor(1));
});

test("creatures chase the nearest player and the shelter sits in the middle of the team", () => {
  const self = { x: 0, y: 0 };
  const mate = { x: 300, y: 0 };
  assert.equal(mudflatCoopNearestPoint({ x: 100, y: 0 }, [self, mate]), self);
  assert.equal(mudflatCoopNearestPoint({ x: 220, y: 0 }, [self, mate]), mate);
  assert.equal(mudflatCoopNearestPoint({ x: 0, y: 0 }, []), null);
  assert.deepEqual(mudflatCoopCentroid([self, mate, { x: 0, y: 300 }]), { x: 100, y: 100 });
  assert.deepEqual(mudflatCoopCentroid([]), { x: 0, y: 0 });
});

test("health of a teammate's creature only ever goes down", () => {
  // 내가 방금 깎은 값이 주인의 옛 값보다 낮으면 내 값을, 동료가 더 깎았으면 주인 값을 쓴다.
  assert.equal(mudflatCoopReconcileHp(90, 100), 90);
  assert.equal(mudflatCoopReconcileHp(90, 60), 60);
  assert.equal(mudflatCoopReconcileHp(0, 40), 0);
});

test("two players each keep a full share of creatures, larger teams share two shares", () => {
  assert.equal(mudflatCoopCreatureLoad(100, 1), 100);
  assert.equal(mudflatCoopCreatureLoad(100, 2), 100);
  assert.equal(mudflatCoopCreatureLoad(100, 3), 150);
  assert.equal(mudflatCoopCreatureLoad(100, 4), 200);
  assert.equal(mudflatCoopCreatureLoad(-5, 2), 0);
});

test("the team summary adds scores and counts who returned", () => {
  const summary = mudflatCoopTeamSummary([
    { status: "returned", score: 900, caught: 30 },
    { status: "down", score: 120.9, caught: 4 },
    { status: "playing", score: 300, caught: 9 },
    { status: "away", score: 50, caught: 1 },
  ]);
  assert.deepEqual(summary, { players: 4, playing: 2, returned: 1, down: 1, score: 1370, caught: 44 });
  assert.equal(mudflatCoopStatusLabel("returned"), "귀환");
  assert.equal(mudflatCoopStatusLabel("down"), "쓰러짐");
  assert.equal(mudflatCoopStatusLabel("away"), "연결 끊김");
  assert.equal(mudflatCoopStatusLabel("playing"), "원정 중");
  assert.equal(mudflatCoopStatusLabel("held"), "멈춤");
});

test("pause protection ends ten seconds before the tide so nobody can sit out the return", () => {
  assert.equal(MUDFLAT_COOP_HOLD_RELEASE_SECONDS, 10);
  assert.equal(mudflatCoopHoldAllowed(0, 240), true);
  assert.equal(mudflatCoopHoldAllowed(229.9, 240), true);
  assert.equal(mudflatCoopHoldAllowed(230, 240), false);
  assert.equal(mudflatCoopHoldAllowed(400, 240), false);
  assert.equal(mudflatCoopHoldSecondsLeft(0, 240), 230);
  assert.equal(mudflatCoopHoldSecondsLeft(226.2, 240), 4);
  assert.equal(mudflatCoopHoldSecondsLeft(230, 240), 0);
  assert.equal(mudflatCoopHoldSecondsLeft(300, 240), 0);
});
