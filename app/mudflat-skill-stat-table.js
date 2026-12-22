// 개발 도구(/haeru-dev)의 기술 스탯표. 값을 따로 적지 않고 엔진의 기술 수치 함수를 Lv.1~6으로 불러 만든다.
// 수치를 바꾸면 표도 저절로 바뀐다. 단위는 행 이름에 두고 칸에는 짧은 값만 넣어 폰 너비에 맞춘다.
import {
  MUDFLAT_FIXED_GENERAL_SKILL_IDS,
  MUDFLAT_GENERAL_UPGRADES,
  mudflatBootsMudRelief,
  mudflatBootsSpeedMultiplier,
  mudflatCastNetStats,
  mudflatChainLightningStats,
  mudflatClamGradeChances,
  mudflatElectricStats,
  mudflatFireballStats,
  mudflatFlameBurstStats,
  mudflatFrostTrailStats,
  mudflatFrostWaveStats,
  mudflatGuardBasketStats,
  mudflatHarpoonStats,
  mudflatHoeBotStats,
  mudflatNetStats,
  mudflatNetThrowStats,
  mudflatPickupRadius,
  mudflatRockLiftStats,
  mudflatRockTurnerStats,
  mudflatSmashStats,
  mudflatThunderboltStats,
  mudflatTongStats,
} from "./mudflat-survivor-engine.js";

export const MUDFLAT_STAT_TABLE_LEVELS = [1, 2, 3, 4, 5, 6];
// 1200px 이상 반경은 게임 안 문구와 같이 "화면 전체"로 본다.
const SCREEN_WIDE = 1200;

/** 칸이 좁으므로 100 이상은 정수, 10 이상은 소수 한 자리, 그 아래는 두 자리까지(뒤의 0은 뺀다). */
export function formatStatNumber(value) {
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "○" : "–";
  if (!Number.isFinite(value)) return "–";
  const digits = Math.abs(value) >= 100 ? 0 : Math.abs(value) >= 10 ? 1 : 2;
  return String(Math.round(value * 10 ** digits) / 10 ** digits);
}
const percent = (value) => `${Math.round(value * 1000) / 10}%`;
const screen = (value) => value >= SCREEN_WIDE ? "화면" : value;

/**
 * 한 행: 이름(단위 포함), Lv.1~6 값을 만드는 함수, 주기·재사용 행이면 cadence.
 * @typedef {{ label: string, values: string[], cadence?: boolean }} StatRow
 */
function row(label, pick, cadence = false) {
  return { label, values: MUDFLAT_STAT_TABLE_LEVELS.map((level) => formatStatNumber(pick(level))), ...(cadence ? { cadence: true } : {}) };
}

const SKILL_ROWS = {
  tongs: () => [
    row("한 바퀴(초)", (level) => 2 * Math.PI / mudflatTongStats(level).rotationSpeed, true),
    row("위력(타격당)", (level) => mudflatTongStats(level).power),
    row("사거리(px)", (level) => mudflatTongStats(level).reach),
  ],
  digging: () => mudflatClamGradeChances(1).map((grade, index) => row(`${grade.name}`, (level) => percent(mudflatClamGradeChances(level)[index].chance))),
  harpoon: () => [
    row("주기(초)", (level) => mudflatHarpoonStats(level, 1).interval, true),
    row("피해", (level) => mudflatHarpoonStats(level, 1).damage),
    row("사거리(px)", (level) => mudflatHarpoonStats(level, 1).range),
  ],
  net: () => [
    row("주기(초)", (level) => mudflatNetThrowStats(level).interval, true),
    row("피해", (level) => mudflatNetThrowStats(level).damage),
    row("사거리(px)", (level) => mudflatNetStats(level).range),
    row("뜰채 폭(px)", (level) => mudflatNetStats(level).width),
  ],
  rocker: () => [
    row("주기(초)", (level) => mudflatRockTurnerStats(level).interval, true),
    row("처리(초)", (level) => mudflatRockTurnerStats(level).processingTime),
    row("재사용(초)", (level) => mudflatRockTurnerStats(level).cooldown),
  ],
  electric: () => [
    row("주기(초)", (level) => mudflatElectricStats(level).interval, true),
    row("피해", (level) => mudflatElectricStats(level).damage),
    row("사거리(px)", (level) => mudflatElectricStats(level).reach),
    row("자기 피해/10초", (level) => mudflatElectricStats(level).selfDamage),
  ],
  "cast-net": () => [
    row("주기(초)", (level) => mudflatCastNetStats(level).interval, true),
    row("피해", (level) => mudflatCastNetStats(level).damage),
    row("반경(px)", (level) => mudflatCastNetStats(level).radius),
    row("구속(초)", (level) => mudflatCastNetStats(level).holdSeconds),
    row("사거리(px)", (level) => mudflatCastNetStats(level).range),
  ],
  "guard-basket": () => [
    row("흡입 주기(초)", (level) => mudflatGuardBasketStats(level).pullInterval, true),
    row("흡입 반경(px)", (level) => screen(mudflatGuardBasketStats(level).pullRadius)),
    row("방어 재충전(초)", (level) => mudflatGuardBasketStats(level).rechargeSeconds),
    row("출혈 정지", (level) => mudflatGuardBasketStats(level).bleedStop),
    row("방어 후 무적(초)", (level) => mudflatGuardBasketStats(level).invulnerableSeconds || "–"),
  ],
  "hoe-bot": () => [
    row("구멍당(초)", (level) => mudflatHoeBotStats(level).digSeconds, true),
    row("탐색(px)", (level) => screen(mudflatHoeBotStats(level).searchRange)),
    row("이동 속도", (level) => percent(mudflatHoeBotStats(level).speedMultiplier)),
    row("로봇 수", (level) => mudflatHoeBotStats(level).bots),
    row("개불 숨구멍", (level) => mudflatHoeBotStats(level).gaebul),
  ],
  "rock-lift": () => [
    row("주기(초)", (level) => mudflatRockLiftStats(level).interval, true),
    row("반경(px)", (level) => screen(mudflatRockLiftStats(level).radius)),
    row("바위 수", (level) => mudflatRockLiftStats(level).rocks),
    row("낙하 피해", (level) => mudflatRockLiftStats(level).damage),
  ],
  smash: () => [
    row("재사용(초)", (level) => mudflatSmashStats(level).cooldown, true),
    row("피해", (level) => mudflatSmashStats(level).damage),
    row("통로 길이(px)", (level) => mudflatSmashStats(level).length),
    row("통로 폭(px)", (level) => mudflatSmashStats(level).width),
    row("넉백(px)", (level) => mudflatSmashStats(level).knockback),
    row("바위 충돌 +피해", (level) => mudflatSmashStats(level).rockBonus),
    row("연쇄 50%", (level) => mudflatSmashStats(level).chain),
  ],
  fireball: () => [
    row("주기(초)", (level) => mudflatFireballStats(level).interval, true),
    row("발 수", (level) => mudflatFireballStats(level).shots),
    row("발 간격(초)", (level) => mudflatFireballStats(level).spacing || "–"),
    row("피해", (level) => mudflatFireballStats(level).damage),
    row("폭발 반경(px)", (level) => mudflatFireballStats(level).splash),
    row("사거리(px)", (level) => mudflatFireballStats(level).range),
    row("불구덩이 지속(초)", (level) => mudflatFireballStats(level).pitSeconds),
    row("불구덩이 틱 피해", (level) => mudflatFireballStats(level).pitDamage),
  ],
  "flame-burst": () => [
    row("주기(초)", (level) => mudflatFlameBurstStats(level).interval, true),
    row("방향 수", (level) => mudflatFlameBurstStats(level).rays),
    row("피해", (level) => mudflatFlameBurstStats(level).damage),
    row("길이(px)", (level) => mudflatFlameBurstStats(level).length),
    row("유지(초)", (level) => mudflatFlameBurstStats(level).holdSeconds),
  ],
  "frost-trail": () => [
    row("주기(초)", (level) => mudflatFrostTrailStats(level).interval, true),
    row("반경(px)", (level) => mudflatFrostTrailStats(level).radius),
    row("수명(초)", (level) => mudflatFrostTrailStats(level).life),
    row("둔화", (level) => percent(mudflatFrostTrailStats(level).slow)),
    row("피해/0.5초", (level) => mudflatFrostTrailStats(level).tickDamage),
  ],
  "frost-wave": () => [
    row("주기(초)", (level) => mudflatFrostWaveStats(level).interval, true),
    row("반경(px)", (level) => mudflatFrostWaveStats(level).radius),
    row("피해", (level) => mudflatFrostWaveStats(level).damage),
    row("둔화", (level) => mudflatFrostWaveStats(level).freeze ? "빙결" : percent(mudflatFrostWaveStats(level).slow)),
    row("둔화·빙결(초)", (level) => mudflatFrostWaveStats(level).slowSeconds),
  ],
  "chain-lightning": () => [
    row("주기(초)", (level) => mudflatChainLightningStats(level).interval, true),
    row("피해", (level) => mudflatChainLightningStats(level).damage),
    row("최대 마리", (level) => mudflatChainLightningStats(level).chain),
    row("번짐 거리(px)", (level) => mudflatChainLightningStats(level).jump),
    row("번질 때 감소", (level) => percent(mudflatChainLightningStats(level).decay)),
  ],
  thunderbolt: () => [
    row("주기(초)", (level) => mudflatThunderboltStats(level).interval, true),
    row("피해", (level) => mudflatThunderboltStats(level).damage),
    row("주변 피해", (level) => percent(mudflatThunderboltStats(level).splashRatio)),
    row("주변 반경(px)", (level) => mudflatThunderboltStats(level).splash),
    row("연타", (level) => mudflatThunderboltStats(level).strikes),
  ],
  boots: () => [
    row("이동 속도", (level) => percent(mudflatBootsSpeedMultiplier(level))),
    row("깊은 펄 완화", (level) => percent(mudflatBootsMudRelief(level))),
  ],
  snack: () => [
    row("최대 체력", (level) => `+${level * 20}%`),
  ],
  basket: () => [
    row("흡입 반경(px)", (level) => mudflatPickupRadius(level, 0)),
  ],
};

const SKILL_NOTES = {
  tongs: "장갑 위력 배율이 곱해진다. 같은 생물은 0.1초에 한 번 맞는다.",
  digging: "조개 구멍에서 나오는 등급 확률. 호미봇이 판 구멍에도 같은 확률이 적용된다.",
  harpoon: "사거리는 뜰채 Lv.1 기준(뜰채 사거리 × (작살 Lv + 1)).",
  net: "피해에 장갑 위력 배율이 곱해진다.",
  electric: "체력 50 초과일 때만 작동. 10초마다 자기 피해.",
  "guard-basket": "물살·운석·접촉·해파리 독 첫 틱 피해를 1회 막는다.",
  "hoe-bot": "조개 등급은 호미질 레벨을 따른다.",
  "rock-lift": "바위 밑 발견물은 돌뒤집개 레벨을 따른다.",
  smash: "48px 안에 해산물이 들어오면 자동 발동.",
  "frost-wave": "Lv.6은 둔화 대신 빙결(이동 0).",
  "chain-lightning": "맞은 해산물은 0.2초 감전.",
  thunderbolt: "화면 안 체력이 가장 높은 해산물을 노린다. 0.2초 감전.",
  snack: "기본 최대 체력 대비 증가량. 배울 때 현재 체력을 전부 회복한다.",
  boots: "깊은 펄 완화는 장화와 장화형 장비 중 높은 레벨을 쓴다(최대 72%).",
  basket: "아이스박스 Lv당 +12px 더해진다(표는 아이스박스 없음 기준).",
};

/**
 * 기술 스탯표. 일반 모드 기술 순서(MUDFLAT_GENERAL_UPGRADES)대로, 기본 → 선택 → 해금형으로 묶는다.
 * @returns {{ id: string, icon: string, name: string, kind: "기본" | "선택" | "해금형", rows: StatRow[], cadence: StatRow | null, note: string }[]}
 */
export function mudflatSkillStatTable() {
  const kindOf = (skill) => MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id) ? "기본" : skill.advanced ? "해금형" : "선택";
  const order = { 기본: 0, 선택: 1, 해금형: 2 };
  return MUDFLAT_GENERAL_UPGRADES
    .map((skill, index) => ({ skill, index, kind: kindOf(skill) }))
    .sort((left, right) => order[left.kind] - order[right.kind] || left.index - right.index)
    .map(({ skill, kind }) => {
      const rows = SKILL_ROWS[skill.id]?.() ?? [];
      return { id: skill.id, icon: skill.icon, name: skill.name, kind, rows, cadence: rows.find((item) => item.cadence) ?? null, note: SKILL_NOTES[skill.id] ?? "" };
    });
}
