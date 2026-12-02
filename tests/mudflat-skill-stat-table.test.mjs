import assert from "node:assert/strict";
import test from "node:test";

import {
  MUDFLAT_GENERAL_UPGRADES,
  mudflatBootsMudRelief,
  mudflatBootsSpeedMultiplier,
  mudflatClamGradeChances,
  mudflatClamRewardForRoll,
  mudflatNetThrowStats,
  mudflatPickupRadius,
  mudflatSmashStats,
  mudflatThunderboltStats,
} from "../app/mudflat-survivor-engine.js";
import { MUDFLAT_STAT_TABLE_LEVELS, formatStatNumber, mudflatSkillStatTable } from "../app/mudflat-skill-stat-table.js";

const table = mudflatSkillStatTable();
const skill = (id) => table.find((item) => item.id === id);
const rowOf = (id, label) => skill(id).rows.find((item) => item.label === label);

test("기술 스탯표는 일반 모드 기술 전부를 기본 → 선택 → 해금형 순으로 담는다", () => {
  assert.deepEqual(MUDFLAT_STAT_TABLE_LEVELS, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(new Set(table.map((item) => item.id)), new Set(MUDFLAT_GENERAL_UPGRADES.map((item) => item.id)));
  assert.equal(table.length, MUDFLAT_GENERAL_UPGRADES.length);
  assert.deepEqual(table.slice(0, 2).map((item) => item.kind), ["기본", "기본"]);
  const kinds = table.map((item) => item.kind);
  assert.ok(kinds.lastIndexOf("선택") < kinds.indexOf("해금형"));
  for (const item of table) {
    assert.ok(item.rows.length > 0, `${item.name}에 행이 있다`);
    for (const row of item.rows) assert.equal(row.values.length, 6, `${item.name} · ${row.label}`);
    assert.ok(item.rows.filter((row) => row.cadence).length <= 1, `${item.name}의 주기 행은 하나`);
  }
});

test("주기·재사용 값은 엔진 수치 함수에서 그대로 온다", () => {
  assert.deepEqual(skill("smash").cadence.values, MUDFLAT_STAT_TABLE_LEVELS.map((level) => String(mudflatSmashStats(level).cooldown)));
  assert.deepEqual(skill("thunderbolt").cadence.values, MUDFLAT_STAT_TABLE_LEVELS.map((level) => String(mudflatThunderboltStats(level).interval)));
  assert.deepEqual(skill("net").cadence.values, MUDFLAT_STAT_TABLE_LEVELS.map((level) => formatStatNumber(mudflatNetThrowStats(level).interval)));
  assert.equal(skill("smash").cadence.label, "재사용(초)");
  assert.deepEqual(skill("rock-lift").cadence.values, ["14", "13", "12", "10", "9", "8"]);
  assert.deepEqual(skill("fireball").cadence.values, ["0.8", "0.8", "0.8", "0.8", "0.8", "0.8"], "파이어볼은 레벨과 무관하게 0.8초");
  assert.deepEqual(skill("chain-lightning").cadence.values, ["2.5", "2", "1.6", "1.3", "1.1", "1"]);
  assert.deepEqual(rowOf("guard-basket", "흡입 반경(px)").values, ["360", "450", "540", "640", "760", "화면"]);
  assert.deepEqual(rowOf("frost-wave", "둔화").values, ["40%", "45%", "50%", "55%", "60%", "빙결"]);
  assert.deepEqual(rowOf("smash", "연쇄 50%").values, ["–", "–", "–", "–", "○", "○"]);
  assert.deepEqual(rowOf("harpoon", "피해").values, ["30", "45", "67.5", "101", "152", "228"]);
  assert.deepEqual(rowOf("basket", "흡입 반경(px)").values, ["74", "98", "122", "146", "170", "194"]);
  assert.equal(skill("basket").cadence, null, "주기가 없는 기술은 한눈에 표에서 빠진다");
});

test("표가 쓰는 엔진 도우미는 게임이 쓰던 공식과 같다", () => {
  assert.deepEqual(mudflatNetThrowStats(0), { damage: 0, interval: Infinity });
  assert.deepEqual(mudflatNetThrowStats(1), { damage: 10, interval: 1.5 - .14 });
  assert.equal(mudflatNetThrowStats(6).damage, 30);
  assert.equal(mudflatNetThrowStats(9).interval, .48, "간격은 0.48초 아래로 내려가지 않는다");
  assert.equal(mudflatPickupRadius(0, 0), 50);
  assert.equal(mudflatPickupRadius(3, 2), 50 + 72 + 24);
  assert.equal(mudflatBootsSpeedMultiplier(2), 1.18);
  assert.equal(mudflatBootsMudRelief(3), .33);
  assert.equal(mudflatBootsMudRelief(9), .72);
});

test("호미질 등급 확률은 실제 조개 굴림과 맞는다", () => {
  for (const level of MUDFLAT_STAT_TABLE_LEVELS) {
    const chances = mudflatClamGradeChances(level);
    assert.ok(Math.abs(chances.reduce((sum, grade) => sum + grade.chance, 0) - 1) < 1e-9, `Lv.${level} 합계 100%`);
    const counts = new Map();
    const samples = 20000;
    for (let index = 0; index < samples; index += 1) {
      const reward = mudflatClamRewardForRoll(level, (index + .5) / samples);
      counts.set(reward.id, (counts.get(reward.id) ?? 0) + 1);
    }
    for (const grade of chances) assert.ok(Math.abs((counts.get(grade.id) ?? 0) / samples - grade.chance) < .002, `Lv.${level} ${grade.name}`);
  }
  assert.deepEqual(rowOf("digging", "진주").values, ["0%", "0%", "0%", "0%", "0%", "1%"]);
});
