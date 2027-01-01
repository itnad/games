// 스타드래프트 고정 데이터. 이름은 모두 여기 모여 있어 독자 이름으로 바꿀 때 이 파일만 고치면 된다.
// 전장은 가로 40 × 세로 100의 한 줄 전선이다. 아군 본진은 아래(y=100 쪽), 적 본진은 위(y=0 쪽).

export const STW_LANE_WIDTH = 40;
export const STW_LANE_LENGTH = 100;
export const STW_TICK = 0.1;

/** 가스 간헐천: 본진 광물 줄 양 끝에 바짝 둘, 앞마당 광물 줄 왼쪽 끝에 하나. 앞마당 간헐천은 앞마당 기지가 완성돼야 쓴다. */
const GEYSERS = [{ x: 11.2, y: 98.4, base: "main" }, { x: 28.8, y: 98.4, base: "main" }, { x: 11.4, y: 75.6, base: "natural" }];

/**
 * 본진 건물 자리: 넥서스·광물·간헐천을 피한 격자. 일반 건물은 뒤쪽부터, 포톤 캐논은 앞쪽부터 채운다.
 * 저장한 경기의 자리 번호(main-N)가 그대로 맞도록, 격자는 예전 간헐천 자리(5,98)·(35,98)를 피해 만들던 순서 그대로 둔다.
 * 광물 줄 곁으로 옮긴 간헐천과 겹치는 칸은 막아 두고(blocked), 예전 간헐천 자리에 생긴 두 칸은 맨 뒤에 붙인다.
 */
function mainGrid() {
  const slots = [];
  for (const y of [96, 91, 86, 81]) {
    for (const x of [4, 9.2, 14.4, 19.6, 24.8, 30, 35.2]) {
      const nexus = Math.abs(x - 20) < 6.5 && Math.abs(y - 94) < 6.5;
      const minerals = Math.abs(x - 20) < 8 && y > 95;
      const oldGeyser = Math.hypot(x - 5, y - 98) < 4.5 || Math.hypot(x - 35, y - 98) < 4.5;
      if (nexus || minerals || oldGeyser) continue;
      const geyser = GEYSERS.some((point) => point.base === "main" && Math.hypot(x - point.x, y - point.y) < 5);
      slots.push(geyser ? { x, y, blocked: true } : { x, y });
    }
  }
  slots.push({ x: 4, y: 96 }, { x: 35.2, y: 96 });
  return slots;
}

/** 아군 기준 위치. 적은 (40 - x, 100 - y)로 점대칭. */
export const STW_LAYOUT = {
  mainNexus: { x: 20, y: 94 },
  naturalNexus: { x: 20, y: 73 },
  mainMinerals: { x: 20, y: 99.2 },
  naturalMinerals: { x: 20, y: 78.6 },
  geysers: GEYSERS,
  // 본진 건물 자리: 넥서스·광물·간헐천을 피한 격자. 일반 건물은 뒤쪽부터, 포톤 캐논은 앞쪽부터 채운다.
  mainSlots: mainGrid(),
  // 본진 광물 줄 좌우의 방어 건물 전용 자리(일반 건물은 쓰지 않는다). 간헐천과 넥서스 사이, 광물 줄 바로 위.
  // "후방"으로 지은 방어 건물이 이 두 칸부터 쓰고, 다 차면 본진 뒤쪽 줄부터 앞쪽으로 일반 자리를 쓴다.
  guardSlots: [{ x: 13.9, y: 94.5 }, { x: 26.1, y: 94.5 }],
  // 앞마당 건물 자리: 앞마당 기지가 완성되면 쓴다. 처음 6칸 뒤로 앞마당 양옆과 앞쪽 가장자리 10칸을 더했다(가운데 길은 비운다).
  // 본진 20칸이 차면 위쪽(앞마당 쪽)에 빈 땅이 보여도 짓지 못했다. 앞에 붙인 칸의 순서는 저장한 경기의 자리 번호라 바꾸지 않는다.
  naturalSlots: [
    { x: 8, y: 70 }, { x: 32, y: 70 }, { x: 12, y: 66 }, { x: 28, y: 66 }, { x: 5, y: 76 }, { x: 35, y: 76 },
    { x: 2.9, y: 70.8 }, { x: 37.1, y: 70.8 }, { x: 2.9, y: 65.4 }, { x: 37.1, y: 65.4 }, { x: 8.2, y: 60.6 }, { x: 31.8, y: 60.6 },
    { x: 13.6, y: 60.2 }, { x: 26.4, y: 60.2 }, { x: 2.9, y: 59.6 }, { x: 37.1, y: 59.6 },
  ],
};

/**
 * 집결 위치. y는 아군 기준(100이 아군 끝). AI는 이 이름표를 쓰고, 플레이어는 지도를 눌러 STW_RALLY_RANGE 안의 아무 세로 위치나 고른다.
 * 지도 탭은 한 가지: 누른 곳까지 싸우며 가서 그 자리에 머물며 근처 적과 싸운다(적 앞마당 한가운데도 된다).
 * 적 본진 안쪽(아군 기준 y가 STW_ENEMY_BASE_Y 이하)을 누르면 그 기지를 다 부술 때까지 싸운다(공격 병력).
 */
// 뒤쪽 끝은 본진 광물 줄(97)까지: 게릴라 드랍을 막으러 광물 줄로 보내거나, 무기 없는 마법 유닛을 본진 안쪽까지 물릴 수 있다.
export const STW_RALLY_RANGE = { min: 24, max: 97 };
/** 적 본진 앞(아군 본진 앞 77의 맞은편). 이보다 깊은 곳을 누르면 적 본진을 치러 간다. */
export const STW_ENEMY_BASE_Y = 23;
export const STW_RALLY_POINTS = [
  { id: "main", name: "본진 앞", short: "본진", y: 77 },
  { id: "natural", name: "앞마당", short: "앞마당", y: 64 },
  { id: "center", name: "중앙", short: "중앙", y: 50 },
  { id: "forward", name: "적 앞마당 앞", short: "전진", y: 36 },
  { id: "back", name: "본진 안쪽", short: "안쪽", y: 95 },
];

export const STW_UNITS = {
  probe: {
    id: "probe", name: "프로브", short: "P", minerals: 50, gas: 0, time: 12, supply: 1, from: "nexus", worker: true,
    hp: 20, shields: 20, armor: 0, size: "small", speed: 3.4, radius: 0.9, sight: 8,
  },
  zealot: {
    id: "zealot", name: "질럿", short: "Z", minerals: 100, gas: 0, time: 18, supply: 2, from: "gateway",
    hp: 100, shields: 60, armor: 1, size: "small", speed: 3, radius: 1.15, sight: 9,
    damage: 8, hits: 2, damageType: "normal", range: 1.2, cooldown: 1.1, weaponStep: 1, role: "melee",
    note: "근접 · 연속 2회 공격 · 드라군에게 강함",
  },
  dragoon: {
    id: "dragoon", name: "드라군", short: "D", minerals: 125, gas: 50, time: 22, supply: 2, from: "gateway", requires: "core",
    hp: 100, shields: 80, armor: 1, size: "large", speed: 2.6, radius: 1.45, sight: 10,
    damage: 20, hits: 1, damageType: "explosive", range: 5.5, cooldown: 1.5, weaponStep: 2, role: "ranged", targets: "both",
    note: "원거리 · 폭발형(소형에게 50%) · 건물과 대형에 강함 · 대공",
  },
  templar: {
    id: "templar", name: "하이템플러", short: "H", minerals: 50, gas: 150, time: 26, supply: 2, from: "gateway", requires: "archives",
    hp: 40, shields: 40, armor: 0, size: "small", speed: 2.2, radius: 1.05, sight: 10, role: "caster",
    energy: 75, maxEnergy: 200, energyRegen: 1.2,
    note: "무기 없음 · 사이오닉 스톰(3초 동안 총 105)으로 뭉친 적을 녹임",
  },
  dark: {
    id: "dark", name: "다크템플러", short: "K", minerals: 125, gas: 100, time: 26, supply: 2, from: "gateway", requires: "archives",
    hp: 80, shields: 40, armor: 1, size: "small", speed: 3, radius: 1.1, sight: 8,
    damage: 40, hits: 1, damageType: "normal", range: 1.2, cooldown: 1.25, weaponStep: 3, role: "melee", cloaked: true,
    note: "은폐 근접 · 탐지기가 없으면 공격받지 않음",
  },
  archon: {
    id: "archon", name: "아콘", short: "A", minerals: 100, gas: 300, time: 0, supply: 4, from: "merge",
    hp: 10, shields: 350, armor: 0, size: "large", speed: 2.8, radius: 1.8, sight: 9,
    damage: 30, hits: 1, damageType: "normal", range: 2.5, cooldown: 1.25, weaponStep: 3, role: "melee", targets: "both",
    splash: { radius: 1.6, factor: 1 },
    note: "하이템플러 2기 합체 · 보호막 350 · 근거리 범위 공격 · 대공",
  },
  observer: {
    id: "observer", name: "옵저버", short: "O", minerals: 25, gas: 75, time: 20, supply: 1, from: "robo",
    hp: 40, shields: 20, armor: 0, size: "small", speed: 3.3, radius: 0.9, sight: 11, role: "support", cloaked: true, detector: 9, flying: true,
    note: "은폐 탐지기 · 공격 병력을 따라다니며 시야 제공",
  },
  scout: {
    id: "scout", name: "스카웃", short: "W", minerals: 275, gas: 125, time: 40, supply: 3, from: "stargate",
    hp: 150, shields: 100, armor: 0, size: "large", speed: 3.6, radius: 1.5, sight: 10, flying: true,
    damage: 8, hits: 1, damageType: "normal", range: 4, cooldown: 1.3, weaponStep: 0, role: "air", targets: "both",
    air: { damage: 14, hits: 2, damageType: "explosive", cooldown: 1.3 },
    note: "공중 전투기 · 지상 8, 공중 14×2 폭발형 · 근접 유닛은 때리지 못함",
  },
  corsair: {
    id: "corsair", name: "커세어", short: "C", minerals: 150, gas: 100, time: 27, supply: 2, from: "stargate",
    hp: 100, shields: 80, armor: 1, size: "medium", speed: 5, radius: 1.2, sight: 10, flying: true,
    damage: 6, hits: 1, damageType: "normal", range: 5, cooldown: 0.35, weaponStep: 0, role: "air", targets: "air",
    splash: { radius: 1.6, factor: 1, air: true },
    note: "빠른 공중 전용 요격기 · 0.35초마다 6, 반경 1.6 공중 범위 · 오버로드·뮤탈리스크 사냥",
  },
  darkArchon: {
    id: "darkArchon", name: "다크 아콘", short: "Y", minerals: 250, gas: 200, time: 0, supply: 4, from: "darkMerge",
    hp: 25, shields: 200, armor: 1, size: "large", speed: 2.6, radius: 1.8, sight: 10, role: "caster",
    energy: 75, maxEnergy: 250, energyRegen: 1.2, spells: ["feedback", "maelstrom"],
    note: "다크템플러 2기 합체 · 무기 없음 · 피드백(적 에너지만큼 피해) · 마엘스트롬(생체 유닛 6초 정지)",
  },
  shuttle: {
    id: "shuttle", name: "셔틀", short: "U", minerals: 200, gas: 0, time: 30, supply: 2, from: "robo",
    hp: 80, shields: 60, armor: 1, size: "large", speed: 4.4, radius: 1.4, sight: 8, flying: true, role: "support", transport: 8,
    note: "수송선 · 병력 탭의 \"본진 침투\"로 지상 병력 인구 8까지 적 본진 뒤에 내려놓음",
  },
  carrier: {
    id: "carrier", name: "캐리어", short: "C", minerals: 350, gas: 250, time: 70, supply: 6, from: "stargate", requires: "beacon",
    hp: 300, shields: 150, armor: 4, size: "large", speed: 2.2, radius: 2.2, sight: 11, flying: true,
    damage: 6, hits: 4, damageType: "normal", range: 9, cooldown: 1, weaponStep: 0, role: "air", targets: "both",
    note: "인터셉터 4기(연구 후 8기)가 6씩 · 사거리 9 · 지상·공중 모두",
  },
  arbiter: {
    id: "arbiter", name: "아비터", short: "B", minerals: 100, gas: 350, time: 80, supply: 4, from: "stargate", requires: "tribunal",
    hp: 200, shields: 150, armor: 1, size: "large", speed: 3, radius: 1.6, sight: 9, flying: true,
    damage: 10, hits: 1, damageType: "explosive", range: 5, cooldown: 2.2, weaponStep: 0, role: "air", targets: "both",
    energy: 75, maxEnergy: 250, energyRegen: 1.2, cloakField: 5, spells: ["stasis"],
    note: "주변 5칸의 아군을 은폐 · 스테이시스 필드(연구 후, 뭉친 적 15초 동결)",
  },
  reaver: {
    id: "reaver", name: "리버", short: "R", minerals: 200, gas: 100, time: 35, supply: 4, from: "robo", requires: "bay",
    hp: 100, shields: 80, armor: 0, size: "large", speed: 1.8, radius: 1.7, sight: 10,
    damage: 100, hits: 1, damageType: "normal", range: 9, cooldown: 3.5, weaponStep: 0, role: "siege",
    splash: { radius: 2.4, factor: 0.5 },
    note: "느림 · 사거리 9 범위 포격(방어 건물 밖에서 칠 수 있음) · 뭉친 적과 건물에 강함",
  },

  // ───── 테란 ─────
  scv: {
    id: "scv", race: "terran", name: "SCV", short: "S", minerals: 50, gas: 0, time: 12, supply: 1, from: "cc", worker: true,
    hp: 60, shields: 0, armor: 0, size: "small", speed: 3.4, radius: 0.9, sight: 8,
  },
  marine: {
    id: "marine", race: "terran", name: "해병", short: "M", minerals: 50, gas: 0, time: 15, supply: 1, from: "barracks",
    hp: 45, shields: 0, armor: 0, size: "small", speed: 2.6, radius: 0.9, sight: 9,
    damage: 6, hits: 1, damageType: "normal", range: 5, cooldown: 0.75, weaponStep: 1, role: "ranged", bio: true, stim: true, kite: true, targets: "both",
    note: "값싼 원거리 보병 · 스팀팩을 쓰면 근접 적에게 물러나며 사격 · 메딕과 함께하면 강함 · 대공",
  },
  firebat: {
    id: "firebat", race: "terran", name: "파이어뱃", short: "F", minerals: 50, gas: 25, time: 16, supply: 1, from: "barracks", requires: "academy",
    hp: 60, shields: 0, armor: 1, size: "small", speed: 2.6, radius: 1, sight: 8,
    damage: 8, hits: 2, damageType: "concussive", range: 1.8, cooldown: 0.95, weaponStep: 1, role: "melee", bio: true, stim: true,
    splash: { radius: 1.6, factor: 1 },
    note: "근접 화염 범위 공격 · 진동형(소형에게 100%, 대형에게 25%)",
  },
  medic: {
    id: "medic", race: "terran", name: "메딕", short: "+", minerals: 50, gas: 25, time: 18, supply: 1, from: "barracks", requires: "academy",
    hp: 60, shields: 0, armor: 1, size: "small", speed: 2.6, radius: 0.95, sight: 9, role: "caster", bio: true,
    heal: 4.5, healRange: 4.5,
    note: "무기 없음 · 근처 보병의 체력을 초당 4.5 치료",
  },
  ghost: {
    id: "ghost", race: "terran", name: "고스트", short: "H", minerals: 25, gas: 75, time: 25, supply: 1, from: "barracks", requires: "science",
    hp: 45, shields: 0, armor: 0, size: "small", speed: 2.6, radius: 0.9, sight: 9,
    damage: 10, hits: 1, damageType: "concussive", range: 7, cooldown: 1.1, weaponStep: 1, role: "ranged", bio: true, targets: "both", cloakResearch: "personnelCloak",
    energy: 75, maxEnergy: 200, energyRegen: 1.2, spells: ["lockdown"],
    note: "사거리 7 진동형 · 은폐 장치 연구 뒤 은폐 · 락다운(연구 후, 기계 유닛 15초 정지)",
  },
  vulture: {
    id: "vulture", race: "terran", name: "벌처", short: "V", minerals: 75, gas: 0, time: 18, supply: 2, from: "factory",
    hp: 80, shields: 0, armor: 0, size: "medium", speed: 4.2, radius: 1.2, sight: 9,
    damage: 20, hits: 1, damageType: "concussive", range: 5, cooldown: 1.4, weaponStep: 0, role: "ranged", kite: true,
    note: "빠른 차량 · 진동형이라 소형 보병과 질럿에 강함 · 물러나며 사격",
  },
  goliath: {
    id: "goliath", race: "terran", name: "골리앗", short: "G", minerals: 100, gas: 50, time: 26, supply: 2, from: "factory", requires: "armory",
    hp: 125, shields: 0, armor: 1, size: "large", speed: 2.9, radius: 1.4, sight: 9,
    damage: 12, hits: 1, damageType: "normal", range: 5, cooldown: 0.95, weaponStep: 0, role: "ranged", targets: "both",
    air: { damage: 10, hits: 2, damageType: "explosive", cooldown: 0.95 },
    note: "보행 병기 · 지상 12, 공중 10×2 폭발형 · 테란의 지상 대공",
  },
  dropship: {
    id: "dropship", race: "terran", name: "드랍십", short: "P", minerals: 100, gas: 100, time: 30, supply: 2, from: "starport",
    hp: 150, shields: 0, armor: 1, size: "large", speed: 3.8, radius: 1.5, sight: 8, flying: true, role: "support", transport: 8,
    note: "수송선 · 병력 탭의 \"본진 침투\"로 지상 병력 인구 8까지 적 본진 뒤에 내려놓음",
  },
  vessel: {
    id: "vessel", race: "terran", name: "사이언스 베슬", short: "E", minerals: 100, gas: 225, time: 50, supply: 2, from: "starport", requires: "science",
    hp: 200, shields: 0, armor: 1, size: "large", speed: 3.3, radius: 1.6, sight: 10, flying: true, role: "caster", detector: 9,
    energy: 75, maxEnergy: 200, energyRegen: 1.2, spells: ["emp", "irradiate", "matrix"],
    note: "탐지기 · 디펜시브 매트릭스(아군 250 흡수) · EMP(연구 후, 보호막·에너지 제거) · 이레디에이트(연구 후, 생체 유닛 지속 피해)",
  },
  valkyrie: {
    id: "valkyrie", race: "terran", name: "발키리", short: "K", minerals: 250, gas: 125, time: 40, supply: 3, from: "starport", requires: "armory",
    hp: 200, shields: 0, armor: 2, size: "large", speed: 4.4, radius: 1.5, sight: 9, flying: true,
    damage: 6, hits: 8, damageType: "normal", range: 6, cooldown: 2.2, weaponStep: 0, role: "air", targets: "air",
    splash: { radius: 1.8, factor: 1, air: true },
    note: "공중 전용 미사일 8발(6씩) · 반경 1.8 공중 범위 · 뭉친 뮤탈리스크에 강함",
  },
  battlecruiser: {
    id: "battlecruiser", race: "terran", name: "배틀크루저", short: "B", minerals: 400, gas: 300, time: 80, supply: 6, from: "starport", requires: "science",
    hp: 550, shields: 0, armor: 3, size: "large", speed: 2, radius: 2.4, sight: 11, flying: true,
    damage: 25, hits: 1, damageType: "normal", range: 8, cooldown: 1, weaponStep: 0, role: "air", targets: "both",
    energy: 75, maxEnergy: 200, energyRegen: 1.2, spells: ["yamato"],
    note: "체력 550 전함 · 사거리 8 · 지상·공중 25 · 야마토 포(연구 후, 260 한 방, 사거리 10)",
  },
  wraith: {
    id: "wraith", race: "terran", name: "레이스", short: "W", minerals: 150, gas: 100, time: 38, supply: 2, from: "starport",
    hp: 120, shields: 0, armor: 0, size: "large", speed: 4.6, radius: 1.3, sight: 10, flying: true,
    damage: 8, hits: 1, damageType: "normal", range: 5, cooldown: 1.25, weaponStep: 0, role: "air", targets: "both", cloakResearch: "wraithCloak",
    air: { damage: 20, hits: 1, damageType: "explosive", cooldown: 0.95 },
    note: "공중 전투기 · 지상 8, 공중 20 폭발형 · 은폐 장치 연구 뒤 은폐",
  },
  tank: {
    id: "tank", race: "terran", name: "시즈 탱크", short: "T", minerals: 150, gas: 100, time: 30, supply: 2, from: "factory", requires: "shop",
    hp: 150, shields: 0, armor: 1, size: "large", speed: 2.2, radius: 1.6, sight: 11,
    damage: 30, hits: 1, damageType: "explosive", range: 7, cooldown: 1.5, weaponStep: 0, role: "siege",
    siege: { damage: 70, range: 12, minRange: 2, cooldown: 3, setup: 2, splash: { radius: 2.2, factor: 0.5 } },
    note: "시즈 모드 연구 후 적이 오면 자동으로 시즈 · 사거리 12 범위 포격",
  },

  // ───── 저그: 모든 유닛과 건물의 체력이 저절로 회복된다 ─────
  drone: {
    id: "drone", race: "zerg", name: "드론", short: "D", minerals: 50, gas: 0, time: 12, supply: 1, from: "hatchery", worker: true,
    hp: 40, shields: 0, armor: 0, size: "small", speed: 3.4, radius: 0.9, sight: 8,
  },
  zergling: {
    id: "zergling", race: "zerg", name: "저글링", short: "L", minerals: 50, gas: 0, time: 16, supply: 0.5, pair: true, from: "hatchery", requires: "pool",
    hp: 35, shields: 0, armor: 0, size: "small", speed: 3.6, radius: 0.85, sight: 8,
    damage: 5, hits: 1, damageType: "normal", range: 1, cooldown: 0.75, weaponStep: 1, weaponGroup: "melee", role: "melee",
    note: "한 번에 2기 · 빠르고 값싼 근접 물량",
  },
  hydra: {
    id: "hydra", race: "zerg", name: "히드라리스크", short: "H", minerals: 75, gas: 25, time: 15, supply: 1, from: "hatchery", requires: "den",
    hp: 80, shields: 0, armor: 0, size: "medium", speed: 2.6, radius: 1.05, sight: 9,
    damage: 12, hits: 1, damageType: "explosive", range: 4.5, cooldown: 0.75, weaponStep: 1, weaponGroup: "missile", role: "ranged", targets: "both",
    note: "원거리 · 폭발형(소형에게 50%) · 저그의 주력",
  },
  lurker: {
    id: "lurker", race: "zerg", name: "럴커", short: "R", minerals: 125, gas: 125, time: 24, supply: 2, from: "hatchery", requires: "den", requiresResearch: "lurkerAspect",
    hp: 125, shields: 0, armor: 1, size: "medium", speed: 2.6, radius: 1.3, sight: 9,
    damage: 20, hits: 1, damageType: "normal", range: 6, cooldown: 1.5, weaponStep: 2, weaponGroup: "missile", role: "siege",
    burrow: { setup: 1, width: 1 },
    note: "적이 오면 자동으로 땅속에 숨어 은폐 · 일직선 가시 범위 공격",
  },
  overlord: {
    id: "overlord", race: "zerg", name: "오버로드", short: "O", minerals: 100, gas: 0, time: 0, supply: 0, supplyProvided: 8, from: "escort",
    hp: 200, shields: 0, armor: 0, size: "large", speed: 2.4, radius: 1.6, sight: 9, role: "support", detector: 8, flying: true,
    note: "병력과 동행하는 떠다니는 탐지기 · 잃으면 인구 상한 −8",
  },
  mutalisk: {
    id: "mutalisk", race: "zerg", name: "뮤탈리스크", short: "M", minerals: 100, gas: 100, time: 27, supply: 2, from: "hatchery", requires: "spire",
    hp: 120, shields: 0, armor: 0, size: "small", speed: 5, radius: 1.2, sight: 9, flying: true,
    damage: 9, hits: 1, damageType: "normal", range: 3, cooldown: 1.1, weaponStep: 0, role: "air", targets: "both",
    bounce: { count: 3, factor: 1 / 3 },
    note: "빠른 공중 유닛 · 지상·공중 9, 옆의 적 둘에게 1/3·1/9씩 튕김",
  },
  scourge: {
    id: "scourge", race: "zerg", name: "스커지", short: "S", minerals: 25, gas: 75, time: 20, supply: 0.5, pair: true, from: "hatchery", requires: "spire",
    hp: 25, shields: 0, armor: 0, size: "small", speed: 5.6, radius: 0.8, sight: 8, flying: true,
    damage: 110, hits: 1, damageType: "normal", range: 1, cooldown: 1, weaponStep: 0, role: "air", targets: "air", suicide: true,
    note: "한 번에 2기 · 공중 유닛에 몸을 던져 110 피해 · 지상은 때리지 못함",
  },
  guardian: {
    id: "guardian", race: "zerg", name: "가디언", short: "G", minerals: 150, gas: 200, time: 40, supply: 2, from: "hatchery", requires: "spire", requiresResearch: "greaterSpire",
    hp: 150, shields: 0, armor: 2, size: "large", speed: 1.8, radius: 1.6, sight: 11, flying: true,
    damage: 20, hits: 1, damageType: "normal", range: 9, cooldown: 2, weaponStep: 0, role: "air", targets: "ground",
    note: "느린 공중 포대 · 사거리 9로 지상만(방어 건물 밖에서 칠 수 있음) · 공중 공격을 못 함",
  },
  devourer: {
    id: "devourer", race: "zerg", name: "디바우러", short: "V", minerals: 250, gas: 150, time: 40, supply: 2, from: "hatchery", requires: "spire", requiresResearch: "greaterSpire",
    hp: 250, shields: 0, armor: 2, size: "large", speed: 3.4, radius: 1.6, sight: 10, flying: true,
    damage: 25, hits: 1, damageType: "explosive", range: 6, cooldown: 3, weaponStep: 0, role: "air", targets: "air", acid: true,
    note: "공중 전용 산성 포자(폭발형 25) · 맞은 적은 방어력 −1씩(최대 9, 20초)",
  },
  queen: {
    id: "queen", race: "zerg", name: "퀸", short: "Q", minerals: 100, gas: 100, time: 30, supply: 2, from: "hatchery", requires: "nest",
    hp: 120, shields: 0, armor: 0, size: "medium", speed: 4, radius: 1.3, sight: 10, flying: true, role: "caster",
    energy: 75, maxEnergy: 200, energyRegen: 1.2, spells: ["broodling", "ensnare"],
    note: "무기 없음 · 인스네어(연구 후, 뭉친 적 이동·공격 느리게) · 브루들링(연구 후, 값 100 이상 지상 유닛 즉사 · 일꾼·리버·아콘 제외)",
  },
  defiler: {
    id: "defiler", race: "zerg", name: "디파일러", short: "F", minerals: 50, gas: 150, time: 30, supply: 2, from: "hatchery", requires: "mound",
    hp: 80, shields: 0, armor: 1, size: "medium", speed: 2.6, radius: 1.1, sight: 10, role: "caster",
    energy: 75, maxEnergy: 200, energyRegen: 1.65, spells: ["darkSwarm", "plague"],
    note: "무기 없음 · 다크 스웜(안의 지상 유닛에 원거리 공격이 안 통함) · 플레이그(연구 후, 체력 1까지 지속 피해)",
  },
  infested: {
    id: "infested", race: "zerg", name: "감염된 테란", short: "I", minerals: 100, gas: 50, time: 20, supply: 1, from: "hatchery", requires: "nest", requiresResearch: "hive",
    hp: 60, shields: 0, armor: 0, size: "small", speed: 4, radius: 0.9, sight: 8,
    damage: 300, hits: 1, damageType: "normal", range: 1, cooldown: 1, weaponStep: 0, role: "melee", suicide: true,
    splash: { radius: 2.2, factor: 1 },
    note: "지상 적에게 달려가 자폭 · 반경 2.2에 300",
  },
  broodling: {
    id: "broodling", race: "zerg", name: "브루들링", short: "b", minerals: 0, gas: 0, time: 0, supply: 0, from: "broodling",
    hp: 30, shields: 0, armor: 0, size: "small", speed: 3.6, radius: 0.8, sight: 7, lifetime: 20,
    damage: 4, hits: 1, damageType: "normal", range: 1, cooldown: 0.8, weaponStep: 0, role: "melee",
    note: "퀸의 브루들링으로 생겨남 · 20초 뒤 사라짐",
  },
  ultra: {
    id: "ultra", race: "zerg", name: "울트라리스크", short: "U", minerals: 200, gas: 200, time: 30, supply: 4, from: "hatchery", requires: "cavern",
    hp: 400, shields: 0, armor: 1, size: "large", speed: 3, radius: 1.9, sight: 9,
    damage: 30, hits: 1, damageType: "normal", range: 1.4, cooldown: 1, weaponStep: 3, weaponGroup: "melee", role: "melee",
    splash: { radius: 1.3, factor: 0.5 },
    note: "체력 400 근접 괴수 · 앞쪽을 휩쓰는 범위 공격 · 키틴질 강화로 방어력 +2",
  },
};

/** 병력 유닛(일꾼 제외). 모든 종족. */
export const STW_ARMY_UNITS = ["zealot", "dragoon", "templar", "dark", "archon", "darkArchon", "observer", "shuttle", "reaver", "scout", "corsair", "carrier", "arbiter",
  "marine", "firebat", "medic", "ghost", "vulture", "tank", "goliath", "wraith", "dropship", "vessel", "valkyrie", "battlecruiser",
  "zergling", "hydra", "lurker", "ultra", "overlord", "mutalisk", "scourge", "guardian", "devourer", "queen", "defiler", "infested", "broodling"];
/** 기계 유닛: 락다운에 걸리고 메딕 치료·브루들링·이레디에이트·마엘스트롬이 안 통한다. */
export const STW_MECHANICAL = ["probe", "dragoon", "observer", "shuttle", "reaver", "scout", "corsair", "carrier", "arbiter",
  "scv", "vulture", "tank", "goliath", "wraith", "dropship", "vessel", "valkyrie", "battlecruiser"];
/** 사이오닉 에너지 존재(아콘·다크 아콘): 기계도 생체도 아니다. */
export const STW_PSIONIC = ["archon", "darkArchon"];
/** 저그 해처리는 본진·앞마당·추가 해처리가 같은 라바 목록을 쓴다. */
const LARVA = ["zergling", "hydra", "lurker", "ultra", "mutalisk", "scourge", "guardian", "devourer", "queen", "defiler", "infested"];
/** 생산 건물별로 고를 수 있는 유닛. */
export const STW_PRODUCER_UNITS = {
  gateway: ["zealot", "dragoon", "templar", "dark"],
  robo: ["observer", "shuttle", "reaver"],
  stargate: ["scout", "corsair", "carrier", "arbiter"],
  barracks: ["marine", "firebat", "medic", "ghost"],
  factory: ["vulture", "tank", "goliath"],
  starport: ["wraith", "dropship", "vessel", "valkyrie", "battlecruiser"],
  hatchery: LARVA,
  hatch: LARVA,
};

export const STW_BUILDINGS = {
  nexus: { id: "nexus", name: "넥서스", minerals: 400, gas: 0, time: 70, hp: 1000, shields: 1000, armor: 1, size: 8, supply: 10, sight: 11, base: true },
  pylon: { id: "pylon", name: "파일런", minerals: 100, gas: 0, time: 18, hp: 200, shields: 200, armor: 1, size: 3.4, supply: 8, sight: 8, note: "인구 +8" },
  gateway: { id: "gateway", name: "게이트웨이", minerals: 150, gas: 0, time: 30, hp: 500, shields: 500, armor: 1, size: 5, requires: "pylon", sight: 8, note: "전투 유닛 생산 라인 +1" },
  assimilator: { id: "assimilator", name: "어시밀레이터", minerals: 75, gas: 0, time: 20, hp: 450, shields: 450, armor: 1, size: 4.2, sight: 6, refinery: true, note: "가스 채취 · 프로브 3기 배치" },
  core: { unique: true, id: "core", name: "사이버네틱스 코어", minerals: 150, gas: 0, time: 30, hp: 500, shields: 500, armor: 1, size: 4.6, requires: "gateway", sight: 8, note: "드라군 해금 · 사거리 연구" },
  forge: { unique: true, id: "forge", name: "포지", minerals: 150, gas: 0, time: 28, hp: 550, shields: 550, armor: 1, size: 4.6, requires: "pylon", sight: 8, note: "지상 공격·방어 업그레이드 · 포톤 캐논 해금" },
  cannon: {
    id: "cannon", name: "포톤 캐논", minerals: 150, gas: 0, time: 25, hp: 100, shields: 100, armor: 0, size: 3.2, requires: "forge", sight: 11,
    damage: 20, hits: 1, damageType: "normal", range: 7, cooldown: 1.25, detector: 7, defense: true, targets: "both", note: "지상·공중 모두 쏘며 기지 전체를 지키고 은폐를 탐지",
  },
  citadel: { unique: true, id: "citadel", name: "아둔의 성소", minerals: 150, gas: 100, time: 35, hp: 450, shields: 450, armor: 1, size: 4.4, requires: "core", sight: 8, note: "질럿 다리 강화 연구 · 아카이브 해금" },
  archives: { unique: true, id: "archives", name: "템플러 아카이브", minerals: 150, gas: 200, time: 40, hp: 500, shields: 500, armor: 1, size: 4.6, requires: "citadel", sight: 8, note: "하이템플러·다크템플러 해금 · 사이오닉 스톰 연구" },
  robo: { id: "robo", name: "로보틱스 퍼실리티", minerals: 200, gas: 200, time: 40, hp: 500, shields: 500, armor: 1, size: 5, requires: "core", sight: 8, note: "옵저버·리버 생산 라인" },
  bay: { unique: true, id: "bay", name: "로보틱스 지원 베이", minerals: 150, gas: 100, time: 30, hp: 450, shields: 450, armor: 1, size: 4.4, requires: "robo", sight: 8, note: "리버 해금 · 스캐럽 강화 연구" },
  beacon: { unique: true, id: "beacon", name: "플릿 비컨", minerals: 300, gas: 200, time: 50, hp: 500, shields: 500, armor: 1, size: 4.6, requires: "stargate", sight: 8, note: "캐리어 해금 · 인터셉터 8기 연구" },
  tribunal: { unique: true, id: "tribunal", name: "아비터 트리뷰널", minerals: 200, gas: 150, time: 50, hp: 500, shields: 500, armor: 1, size: 4.6, requires: "stargate", sight: 8, note: "아비터 해금 · 스테이시스 필드 연구" },
  stargate: { id: "stargate", name: "스타게이트", minerals: 150, gas: 150, time: 45, hp: 600, shields: 600, armor: 1, size: 5.2, requires: "core", sight: 8, note: "스카웃·커세어 생산 라인" },

  // ───── 테란: 보호막이 없고, 공격받지 않으면 SCV가 수리하듯 체력이 천천히 회복된다 ─────
  cc: { id: "cc", race: "terran", name: "커맨드 센터", minerals: 400, gas: 0, time: 70, hp: 1500, shields: 0, armor: 1, size: 8, supply: 10, sight: 11, base: true },
  depot: { id: "depot", race: "terran", name: "서플라이 디팟", minerals: 100, gas: 0, time: 18, hp: 500, shields: 0, armor: 1, size: 3.6, supply: 8, sight: 8, note: "인구 +8" },
  refinery: { id: "refinery", race: "terran", name: "리파이너리", minerals: 75, gas: 0, time: 20, hp: 750, shields: 0, armor: 1, size: 4.2, sight: 6, refinery: true, note: "가스 채취 · SCV 3기 배치" },
  barracks: { id: "barracks", race: "terran", name: "배럭", minerals: 150, gas: 0, time: 30, hp: 1000, shields: 0, armor: 1, size: 5, requires: "depot", sight: 8, note: "보병 생산 라인 +1" },
  ebay: { unique: true, id: "ebay", race: "terran", name: "엔지니어링 베이", minerals: 125, gas: 0, time: 28, hp: 850, shields: 0, armor: 1, size: 4.6, requires: "depot", sight: 8, note: "보병 공격·방어 업그레이드 · 미사일 터렛 해금" },
  bunker: {
    id: "bunker", race: "terran", name: "벙커", minerals: 100, gas: 0, time: 22, hp: 350, shields: 0, armor: 1, size: 3.6, requires: "barracks", sight: 10,
    damage: 6, hits: 3, damageType: "normal", range: 6, cooldown: 1.1, defense: true, targets: "both", note: "해병 3기가 주둔한 화력으로 기지 전체를 지킴(대공)",
  },
  turret: {
    id: "turret", race: "terran", name: "미사일 터렛", minerals: 75, gas: 0, time: 18, hp: 200, shields: 0, armor: 0, size: 3, requires: "ebay", sight: 11, detector: 7, defense: true,
    damage: 20, hits: 1, damageType: "explosive", range: 7, cooldown: 1, targets: "air", note: "공중 전용 대공(폭발형 20)과 기지 전체의 은폐 탐지 · 지상은 쏘지 않음",
  },
  academy: { unique: true, id: "academy", race: "terran", name: "아카데미", minerals: 150, gas: 0, time: 30, hp: 600, shields: 0, armor: 1, size: 4.6, requires: "barracks", sight: 8, note: "파이어뱃·메딕 해금 · 스팀팩·U-238 연구" },
  comsat: {
    unique: true, id: "comsat", race: "terran", name: "컴샛 스테이션", minerals: 50, gas: 50, time: 20, hp: 500, shields: 0, armor: 1, size: 3.4, requires: "academy", sight: 8,
    energy: 50, maxEnergy: 200, energyRegen: 0.8, note: "은폐 유닛에게 공격받으면 에너지 50으로 자동 스캔",
  },
  factory: { id: "factory", race: "terran", name: "팩토리", minerals: 200, gas: 100, time: 40, hp: 1250, shields: 0, armor: 1, size: 5.2, requires: "barracks", sight: 8, note: "벌처·시즈 탱크 생산 라인" },
  shop: { unique: true, id: "shop", race: "terran", name: "머신 샵", minerals: 50, gas: 50, time: 20, hp: 750, shields: 0, armor: 1, size: 3.6, requires: "factory", sight: 8, note: "시즈 탱크 해금 · 시즈 모드·이온 추진기 연구" },
  armory: { unique: true, id: "armory", race: "terran", name: "아머리", minerals: 100, gas: 50, time: 40, hp: 750, shields: 0, armor: 1, size: 4.4, requires: "factory", sight: 8, note: "골리앗 해금" },
  science: { unique: true, id: "science", race: "terran", name: "사이언스 퍼실리티", minerals: 100, gas: 150, time: 50, hp: 850, shields: 0, armor: 1, size: 4.8, requires: "starport", sight: 8, note: "사이언스 베슬·배틀크루저·고스트 해금 · EMP·이레디에이트·야마토 포·락다운·고스트 은폐 연구" },
  starport: { id: "starport", race: "terran", name: "스타포트", minerals: 150, gas: 100, time: 45, hp: 1300, shields: 0, armor: 1, size: 5.2, requires: "factory", sight: 8, note: "레이스 생산 라인 · 은폐 장치 연구" },

  // ───── 저그: 드론이 건물로 변태한다. 건물도 체력이 저절로 회복된다 ─────
  hatchery: { id: "hatchery", race: "zerg", name: "해처리", minerals: 300, gas: 0, time: 60, hp: 1250, shields: 0, armor: 1, size: 8, supply: 10, sight: 11, base: true },
  hatch: { id: "hatch", race: "zerg", name: "해처리", minerals: 225, gas: 0, time: 40, hp: 1250, shields: 0, armor: 1, size: 6, supply: 2, sight: 9, note: "본진에 해처리 추가 · 생산 라인 +1" },
  overlord: { id: "overlord", race: "zerg", name: "오버로드", minerals: 100, gas: 0, time: 18, hp: 200, shields: 0, armor: 0, size: 3.6, supply: 8, sight: 9, detector: 5, flying: true, note: "인구 +8 · 한 자리에 4기씩 모이는 둥지 · 둥지가 있는 기지의 은폐 탐지 · 공중 공격에 맞음 · 병력 탭에서 동행" },
  extractor: { id: "extractor", race: "zerg", name: "익스트랙터", minerals: 50, gas: 0, time: 20, hp: 750, shields: 0, armor: 1, size: 4.2, sight: 6, refinery: true, note: "가스 채취 · 드론 3기 배치" },
  pool: { unique: true, id: "pool", race: "zerg", name: "스포닝 풀", minerals: 200, gas: 0, time: 40, hp: 750, shields: 0, armor: 1, size: 4.8, sight: 8, note: "저글링·성큰 콜로니 해금 · 대사 촉진 연구" },
  evo: { unique: true, id: "evo", race: "zerg", name: "에볼루션 챔버", minerals: 75, gas: 0, time: 25, hp: 750, shields: 0, armor: 1, size: 4.4, sight: 8, note: "근접·원거리 공격과 갑피 업그레이드 · 스포어 콜로니 해금" },
  sunken: {
    id: "sunken", race: "zerg", name: "성큰 콜로니", minerals: 125, gas: 0, time: 25, hp: 300, shields: 0, armor: 2, size: 3.4, requires: "pool", sight: 10,
    damage: 40, hits: 1, damageType: "explosive", range: 7, cooldown: 2, defense: true, note: "땅속 촉수로 기지 전체를 지킴 · 폭발형 40",
  },
  spore: {
    id: "spore", race: "zerg", name: "스포어 콜로니", minerals: 75, gas: 0, time: 20, hp: 400, shields: 0, armor: 0, size: 3.2, requires: "evo", sight: 10, detector: 7, defense: true,
    damage: 15, hits: 1, damageType: "explosive", range: 7, cooldown: 1.5, targets: "air", note: "공중 전용 대공(폭발형 15)과 기지 전체의 은폐 탐지 · 지상은 쏘지 않음",
  },
  den: { unique: true, id: "den", race: "zerg", name: "히드라리스크 덴", minerals: 100, gas: 50, time: 30, hp: 850, shields: 0, armor: 1, size: 4.4, requires: "pool", sight: 8, note: "히드라리스크 해금 · 사거리·속도 연구 · 럴커 변태" },
  spire: { unique: true, id: "spire", race: "zerg", name: "스파이어", minerals: 200, gas: 150, time: 50, hp: 600, shields: 0, armor: 1, size: 4.4, requires: "pool", requiresResearch: "lair", sight: 8, note: "뮤탈리스크·스커지 해금" },
  nest: { unique: true, id: "nest", race: "zerg", name: "퀸의 둥지", minerals: 150, gas: 100, time: 40, hp: 850, shields: 0, armor: 1, size: 4.4, requires: "pool", requiresResearch: "lair", sight: 8, note: "퀸 해금 · 하이브 변태 가능 · 인스네어·브루들링 연구" },
  mound: { unique: true, id: "mound", race: "zerg", name: "디파일러 마운드", minerals: 100, gas: 100, time: 40, hp: 850, shields: 0, armor: 1, size: 4.2, requires: "pool", requiresResearch: "hive", sight: 8, note: "디파일러 해금 · 플레이그 연구" },
  cavern: { unique: true, id: "cavern", race: "zerg", name: "울트라리스크 동굴", minerals: 150, gas: 200, time: 45, hp: 600, shields: 0, armor: 1, size: 4.8, requires: "den", requiresResearch: "lair", sight: 8, note: "울트라리스크 해금 · 키틴질 강화 연구" },
};


/** 생산 라인이 있는 건물. */
export const STW_PRODUCERS = ["gateway", "robo", "stargate", "barracks", "factory", "starport", "hatchery", "hatch"];

export const STW_RESEARCH = {
  weapons1: { id: "weapons1", name: "지상 공격 1단계", at: "forge", minerals: 100, gas: 100, time: 40, note: "질럿 +1×2, 드라군 +2" },
  armor1: { id: "armor1", name: "지상 방어 1단계", at: "forge", minerals: 100, gas: 100, time: 40, note: "모든 유닛 방어력 +1" },
  weapons2: { id: "weapons2", name: "지상 공격 2단계", at: "forge", minerals: 150, gas: 150, time: 50, requires: ["weapons1", "citadel"], note: "공격력 한 단계 더" },
  shields1: { id: "shields1", name: "보호막 1단계", at: "forge", minerals: 150, gas: 150, time: 45, requires: ["armor1"], note: "보호막 방어력 +1" },
  range: { id: "range", name: "특이점 충전", at: "core", minerals: 150, gas: 150, time: 45, note: "드라군 사거리 5.5 → 7" },
  charge: { id: "charge", name: "다리 강화", at: "citadel", minerals: 150, gas: 150, time: 45, note: "질럿 이동 속도 +50%" },
  storm: { id: "storm", name: "사이오닉 스톰", at: "archives", minerals: 200, gas: 200, time: 55, note: "하이템플러가 뭉친 적에게 스톰을 자동 시전" },
  carrierCapacity: { id: "carrierCapacity", name: "캐리어 수용량", at: "beacon", minerals: 100, gas: 100, time: 50, note: "캐리어 인터셉터 4 → 8기" },
  stasis: { id: "stasis", name: "스테이시스 필드", at: "tribunal", minerals: 150, gas: 150, time: 50, note: "아비터가 뭉친 적을 15초 동결(그동안 서로 공격 못 함)" },
  maelstrom: { id: "maelstrom", name: "마엘스트롬", at: "archives", minerals: 100, gas: 100, time: 45, note: "다크 아콘이 생체 유닛 무리를 6초 정지" },
  scarab: { id: "scarab", name: "스캐럽 강화", at: "bay", minerals: 100, gas: 100, time: 40, note: "리버 피해 100 → 125" },

  // ───── 테란 ─────
  infWeapons1: { id: "infWeapons1", race: "terran", name: "보병 공격 1단계", at: "ebay", minerals: 100, gas: 100, time: 40, note: "해병 +1, 파이어뱃 +1×2" },
  infArmor1: { id: "infArmor1", race: "terran", name: "보병 방어 1단계", at: "ebay", minerals: 100, gas: 100, time: 40, note: "보병 방어력 +1" },
  infWeapons2: { id: "infWeapons2", race: "terran", name: "보병 공격 2단계", at: "ebay", minerals: 175, gas: 175, time: 50, requires: ["infWeapons1", "academy"], note: "보병 공격력 한 단계 더" },
  stim: { id: "stim", race: "terran", name: "스팀팩", at: "academy", minerals: 100, gas: 100, time: 45, note: "교전 시 체력 10을 써서 10초간 공격·이동 속도 +50%" },
  u238: { id: "u238", race: "terran", name: "U-238 탄", at: "academy", minerals: 150, gas: 150, time: 40, note: "해병 사거리 5 → 6" },
  siege: { id: "siege", race: "terran", name: "시즈 모드", at: "shop", minerals: 150, gas: 150, time: 50, note: "적이 오면 탱크가 자동으로 시즈 · 사거리 12 범위 포격" },
  ion: { id: "ion", race: "terran", name: "이온 추진기", at: "shop", minerals: 100, gas: 100, time: 35, note: "벌처 이동 속도 +40%" },
  irradiate: { id: "irradiate", race: "terran", name: "이레디에이트", at: "science", minerals: 200, gas: 200, time: 50, note: "사이언스 베슬이 생체 유닛에 25초 동안 초당 10 피해(주변 생체 유닛도)" },
  emp: { id: "emp", race: "terran", name: "EMP 충격파", at: "science", minerals: 200, gas: 200, time: 50, note: "사이언스 베슬이 반경 3의 보호막과 에너지를 없앰" },
  yamato: { id: "yamato", race: "terran", name: "야마토 포", at: "science", minerals: 100, gas: 100, time: 50, note: "배틀크루저가 체력 100 이상 목표에 260 한 방" },
  lockdown: { id: "lockdown", race: "terran", name: "락다운", at: "science", minerals: 200, gas: 200, time: 50, note: "고스트가 기계 유닛을 15초 정지" },
  personnelCloak: { id: "personnelCloak", race: "terran", name: "고스트 은폐", at: "science", minerals: 100, gas: 100, time: 45, note: "고스트 은폐(연구 시 영구 은폐) · 에너지를 쓰지 않음 · 탐지기가 없으면 공격받지 않음" },
  wraithCloak: { id: "wraithCloak", race: "terran", name: "은폐 장치", at: "starport", minerals: 150, gas: 150, time: 45, note: "레이스 은폐(연구 시 영구 은폐) · 에너지를 쓰지 않음 · 탐지기가 없으면 공격받지 않음" },

  // ───── 저그 ─────
  lair: { id: "lair", race: "zerg", name: "레어 변태", at: "hatchery", minerals: 150, gas: 100, time: 50, requires: ["pool"], note: "본진 해처리가 레어로 · 럴커·울트라리스크·2단계 업그레이드 해금" },
  metabolic: { id: "metabolic", race: "zerg", name: "대사 촉진", at: "pool", minerals: 100, gas: 100, time: 40, note: "저글링 이동 속도 +50%" },
  adrenal: { id: "adrenal", race: "zerg", name: "아드레날린 분비선", at: "pool", minerals: 200, gas: 200, time: 45, requires: ["lair"], note: "저글링 공격 속도 +50%" },
  spines: { id: "spines", race: "zerg", name: "홈 갈퀴", at: "den", minerals: 150, gas: 150, time: 40, note: "히드라리스크 사거리 4.5 → 6" },
  augments: { id: "augments", race: "zerg", name: "근육 강화", at: "den", minerals: 150, gas: 150, time: 40, requires: ["lair"], note: "히드라리스크 이동 속도 +35%" },
  lurkerAspect: { id: "lurkerAspect", race: "zerg", name: "럴커 변태", at: "den", minerals: 200, gas: 200, time: 50, requires: ["lair"], note: "럴커 해금" },
  hive: { id: "hive", race: "zerg", name: "하이브 변태", at: "hatchery", minerals: 200, gas: 150, time: 60, requires: ["lair", "nest"], note: "레어가 하이브로 · 디파일러 마운드·그레이터 스파이어·감염된 테란 해금" },
  ventral: { id: "ventral", race: "zerg", name: "복부 주머니", at: "hatchery", minerals: 200, gas: 200, time: 45, requires: ["lair"], note: "오버로드가 지상 병력을 실어 나름(\"본진 침투\")" },
  greaterSpire: { id: "greaterSpire", race: "zerg", name: "그레이터 스파이어", at: "spire", minerals: 100, gas: 150, time: 60, requires: ["hive"], note: "가디언·디바우러 해금" },
  ensnare: { id: "ensnare", race: "zerg", name: "인스네어", at: "nest", minerals: 100, gas: 100, time: 40, note: "퀸이 뭉친 적을 12초 동안 느리게(은폐도 드러남)" },
  broodling: { id: "broodling", race: "zerg", name: "브루들링", at: "nest", minerals: 100, gas: 100, time: 40, note: "퀸이 지상 유닛(시즈 탱크·하이템플러 포함, 일꾼·리버·아콘 제외)을 즉사시키고 브루들링 2기를 낳음" },
  plague: { id: "plague", race: "zerg", name: "플레이그", at: "mound", minerals: 200, gas: 200, time: 50, note: "디파일러가 뭉친 적에게 20초 동안 초당 15 피해(체력 1까지)" },
  pneumatized: { id: "pneumatized", race: "zerg", name: "기낭 갑피", at: "hatchery", minerals: 150, gas: 150, time: 40, requires: ["lair"], note: "오버로드 이동 속도 +50%(드랍·동행 모두)" },
  chitin: { id: "chitin", race: "zerg", name: "키틴질 강화", at: "cavern", minerals: 150, gas: 150, time: 45, note: "울트라리스크 방어력 +2" },
  zMelee1: { id: "zMelee1", race: "zerg", name: "근접 공격 1단계", at: "evo", minerals: 100, gas: 100, time: 40, note: "저글링 +1, 울트라리스크 +3" },
  zMissile1: { id: "zMissile1", race: "zerg", name: "원거리 공격 1단계", at: "evo", minerals: 100, gas: 100, time: 40, note: "히드라리스크 +1, 럴커 +2" },
  zCarapace1: { id: "zCarapace1", race: "zerg", name: "갑피 1단계", at: "evo", minerals: 150, gas: 150, time: 40, note: "저그 유닛 방어력 +1" },
  zMelee2: { id: "zMelee2", race: "zerg", name: "근접 공격 2단계", at: "evo", minerals: 150, gas: 150, time: 50, requires: ["zMelee1", "lair"], note: "근접 공격력 한 단계 더" },
  zMissile2: { id: "zMissile2", race: "zerg", name: "원거리 공격 2단계", at: "evo", minerals: 150, gas: 150, time: 50, requires: ["zMissile1", "lair"], note: "원거리 공격력 한 단계 더" },
};

// 종족 표시가 없는 항목은 모두 프로토스다.
for (const table of [STW_UNITS, STW_BUILDINGS, STW_RESEARCH]) {
  for (const entry of Object.values(table)) entry.race ??= "protoss";
}
for (const id of STW_MECHANICAL) STW_UNITS[id].mech = true;
for (const id of STW_PSIONIC) STW_UNITS[id].psionic = true;

/** 종족별 기본 구성. */
export const STW_RACES = {
  protoss: {
    id: "protoss", name: "프로토스", worker: "probe", base: "nexus", supply: "pylon", refinery: "assimilator", buildVerb: "소환", trainVerb: "소환",
    mainProducer: "gateway", producers: ["gateway", "robo", "stargate"], startLines: { gateway: "zealot" },
    builds: ["pylon", "gateway", "assimilator", "core", "forge", "cannon", "citadel", "archives", "robo", "bay", "stargate", "beacon", "tribunal", "expand"],
    weapons: ["weapons1", "weapons2"], armor: ["armor1"], shields: ["shields1"],
    note: "보호막이 저절로 회복되는 정예 병력과 사이오닉 기술",
  },
  terran: {
    id: "terran", name: "테란", worker: "scv", base: "cc", supply: "depot", refinery: "refinery", buildVerb: "건설", trainVerb: "생산",
    mainProducer: "barracks", producers: ["barracks", "factory", "starport"], startLines: { barracks: "marine" },
    builds: ["depot", "barracks", "refinery", "ebay", "bunker", "turret", "academy", "comsat", "factory", "shop", "armory", "starport", "science", "expand"],
    weapons: ["infWeapons1", "infWeapons2"], armor: ["infArmor1"], shields: [],
    note: "값싼 보병과 메딕, 시즈 탱크의 포격 · 건물이 스스로 수리되고 기계 유닛은 커맨드 센터 곁에서 SCV가 고침",
  },
  zerg: {
    id: "zerg", name: "저그", worker: "drone", base: "hatchery", supply: "overlord", refinery: "extractor", buildVerb: "변태", trainVerb: "변태",
    mainProducer: "hatchery", producers: ["hatchery", "hatch"], startLines: { hatchery: "zergling", hatch: "zergling" },
    builds: ["overlord", "pool", "extractor", "hatch", "evo", "sunken", "spore", "den", "spire", "nest", "mound", "cavern", "expand"],
    weapons: [], weaponGroups: { melee: ["zMelee1", "zMelee2"], missile: ["zMissile1", "zMissile2"] }, armor: ["zCarapace1"], shields: [],
    note: "해처리마다 쏟아지는 값싼 물량 · 몸이 저절로 회복되고 럴커는 땅속에 숨음",
  },
};

/** 소환 중인 건물을 취소하면 돌려받는 비율. 프로브·유닛·연구 취소는 전액 환불. */
export const STW_CANCEL_REFUND = 0.75;

/**
 * 지역 방어: 방어 건물은 자기 사거리 안의 적뿐 아니라, 같은 기지의 어떤 건물이든 이 거리 안에서 노릴 수 있는 적을 모두 쏜다.
 * 8칸: 사거리 7(캐논·성큰과 같은 드라군 특이점 충전)과 배틀크루저(8)까지 덮고, 원작처럼 사거리 9(가디언·리버·캐리어)와
 * 시즈 모드 탱크(12)는 밖에서 때릴 수 있다(구역은 유닛 몸집의 절반을 빼고 재므로 사거리 9 유닛은 약 8.2~8.4칸에 선다).
 * 예전에는 드라군을 8로 늘려 놓아 8.5칸으로 덮었고, 그 때문에 가디언·리버도 벙커 사거리 밖에서 맞았다.
 * 7.5칸으로 줄이면 캐논 수비가 약해져 프로토스 대 바이오가 18판 12승에서 6승으로 떨어졌다(8칸은 11승).
 */
export const STW_DEFENSE_REACH = 8;

/**
 * 테란 기계 유닛 수리: 완성된 커맨드 센터 가장자리에서 reach칸 안에 delay초 넘게 머문 기계 유닛을 SCV가 고친다.
 * 채취하는 SCV는 그대로 일하고(겉모습만 SCV가 붙는다), 생산 시간 동안 체력을 모두 채우며,
 * 채운 체력 비율만큼 유닛 값(광물·가스)의 costRatio를 쓴다. 자원이 모자라면 멈춘다.
 * 6칸: "본진 앞" 집결지(커맨드 센터에서 약 4칸)는 들어오고, 앞마당 집결지 앞쪽 끝은 빠진다.
 */
export const STW_REPAIR = { reach: 6, delay: 3, costRatio: 1 / 3 };

export const STW_STORM = { energy: 75, radius: 6.4, duration: 3, dps: 35, castRange: 9, minTargets: 3 };

/**
 * 자동 시전 마법. 연구(research)가 있으면 끝난 뒤에만 쓴다. 모든 마법은 시전 사거리 range 안에서, 범위 마법은 radius 안에 minTargets 이상 뭉쳤을 때만 쓴다.
 * 시전한 유닛은 1초 동안 다른 마법을 쓰지 않는다.
 */
export const STW_SPELLS = {
  feedback: { name: "피드백", energy: 50, range: 10 },
  maelstrom: { name: "마엘스트롬", energy: 100, range: 9, radius: 5, duration: 6, minTargets: 3, research: "maelstrom" },
  stasis: { name: "스테이시스 필드", energy: 100, range: 9, radius: 5, duration: 15, minTargets: 3, research: "stasis" },
  lockdown: { name: "락다운", energy: 100, range: 8, duration: 15, research: "lockdown" },
  matrix: { name: "디펜시브 매트릭스", energy: 100, range: 9, absorb: 250, duration: 30 },
  emp: { name: "EMP", energy: 100, range: 9, radius: 3, minTargets: 3, research: "emp" },
  irradiate: { name: "이레디에이트", energy: 75, range: 9, radius: 1.5, dps: 10, duration: 25, research: "irradiate" },
  yamato: { name: "야마토 포", energy: 150, range: 10, damage: 260, research: "yamato" },
  ensnare: { name: "인스네어", energy: 75, range: 9, radius: 5, duration: 12, minTargets: 3, research: "ensnare" },
  broodling: { name: "브루들링", energy: 150, range: 9, research: "broodling" },
  darkSwarm: { name: "다크 스웜", energy: 100, range: 9, radius: 3, duration: 15 },
  plague: { name: "플레이그", energy: 150, range: 9, radius: 2.5, dps: 15, duration: 20, minTargets: 3, research: "plague" },
};

export const STW_ECONOMY = {
  startMinerals: 50,
  startProbes: 4,
  mineralRate: 0.95,
  fullSaturation: 16,
  maxSaturation: 24,
  overflowRate: 0.45,
  // 가스 건물 하나(일꾼 3기) 분당 144. 0.55(분당 99)는 원작 비율의 절반쯤이라 2기지 가스:광물이 1:6(원작 약 1:3.5~4)이었고, 테크 성향이 연구와 대표 유닛을 함께 대지 못했다.
  gasPerProbe: 0.8,
  probesPerGas: 3,
  minMineralProbes: 4,
  mainMinerals: 12000,
  naturalMinerals: 9000,
  lowMinerals: 1500,
  supplyLimit: 100,
  probeQueueLimit: 5,
  shieldRegen: 2,
  shieldRegenDelay: 7,
  zergRegen: 0.6,
  /** 광물 줄이나 기지 건물 가까이에 적 전투 유닛이 있으면 일꾼이 대피해 그 기지 채취가 이 비율로 떨어진다. */
  evacuation: 0.4,
  /** 광물 줄 구역 반경(광물 중심에서). */
  mineralZone: 7,
};

/**
 * 맵. 위치·집결 눈금·착륙 지점·정찰 경로처럼 전장 모양에 달린 값을 한 묶음으로 둔다. 좌표는 모두 아군 기준(적은 점대칭).
 * - plain(평원): 처음부터 있던 탁 트인 전장. 위의 STW_LAYOUT·STW_RALLY_* 값 그대로다.
 * - canyon(협곡): 한가운데가 절벽으로 좁아진다. 지상 유닛은 좁은 길로만 지나고, 공중 유닛은 절벽 위로 넘는다.
 * - gold(황금 앞마당): 앞마당이 앞으로 나와 지키기 어렵지만, 광물이 많고 빨리 캔다.
 * corridor: y가 from~to인 구간은 가로 inset~(40 - inset)만 지상 유닛이 설 수 있고, 그 밖 taper칸에 걸쳐 다시 넓어진다.
 */
const PLAIN_MAP = {
  id: "plain",
  name: "평원",
  note: "탁 트인 기본 전장",
  layout: STW_LAYOUT,
  rallyRange: STW_RALLY_RANGE,
  enemyBaseY: STW_ENEMY_BASE_Y,
  rallyPoints: STW_RALLY_POINTS,
  /** 적 기지의 착륙 후보(적 기준 좌표). 앞 둘은 본진 광물 줄 양옆. */
  landMain: [{ x: 11, y: 96.5 }, { x: 29, y: 96.5 }, { x: 4.5, y: 93 }, { x: 35.5, y: 93 }, { x: 4.5, y: 84 }, { x: 35.5, y: 84 }],
  landNatural: [{ x: 8, y: 80 }, { x: 32, y: 80 }],
  /** 자원 정찰 경로(적 기준 좌표): 왼쪽 가장자리 → 왼쪽 가스 → 광물 줄 → 오른쪽 가스 → 오른쪽 가장자리. */
  scoutPath: [{ x: 2, y: 58 }, { x: 2, y: 88 }, { x: 9, y: 97.5 }, { x: 31, y: 97.5 }, { x: 38, y: 88 }, { x: 38, y: 58 }],
  /** 폭탄 드랍 수송선이 모이는 세로 위치(적 기준). */
  dropGatherY: 66,
  naturalMinerals: STW_ECONOMY.naturalMinerals,
  /** 앞마당 광물 채취 속도 배율. */
  naturalRate: 1,
  corridor: null,
};

/** 협곡: 평원의 앞쪽 가장자리 칸은 절벽에 걸리므로, 협곡 어귀와 앞마당 옆 빈 땅으로 옮긴다. */
const CANYON_SLOTS = STW_LAYOUT.naturalSlots.slice(0, 10).concat([
  { x: 9, y: 62.4 }, { x: 31, y: 62.4 }, { x: 14.2, y: 61.6 }, { x: 25.8, y: 61.6 }, { x: 7.4, y: 66 }, { x: 32.6, y: 66 },
]);

/** 황금 앞마당: 앞마당 기지와 광물·간헐천이 5칸 앞으로 나온다. 앞쪽 가장자리 칸 대신 본진과 앞마당 사이 빈 땅에 자리를 둔다. */
const GOLD_SHIFT = 5;
const GOLD_SLOTS = STW_LAYOUT.naturalSlots.slice(0, 10).map((slot) => ({ x: slot.x, y: slot.y - GOLD_SHIFT })).concat([
  { x: 2.9, y: 76.4 }, { x: 37.1, y: 76.4 }, { x: 8.2, y: 77 }, { x: 31.8, y: 77 }, { x: 13.6, y: 77.4 }, { x: 26.4, y: 77.4 },
]);

export const STW_MAPS = {
  plain: PLAIN_MAP,
  canyon: {
    ...PLAIN_MAP,
    id: "canyon",
    name: "협곡",
    note: "가운데가 좁은 길 · 지상군은 줄지어 지나고 공중은 넘어간다",
    layout: { ...STW_LAYOUT, naturalSlots: CANYON_SLOTS },
    scoutPath: [{ x: 2, y: 66 }, { x: 2, y: 88 }, { x: 9, y: 97.5 }, { x: 31, y: 97.5 }, { x: 38, y: 88 }, { x: 38, y: 66 }],
    corridor: { from: 42, to: 58, taper: 4, inset: 12 },
  },
  gold: {
    ...PLAIN_MAP,
    id: "gold",
    name: "황금 앞마당",
    note: "앞마당이 앞으로 나와 있다 · 광물이 많고 40% 빨리 캔다",
    layout: {
      ...STW_LAYOUT,
      naturalNexus: { x: 20, y: STW_LAYOUT.naturalNexus.y - GOLD_SHIFT },
      naturalMinerals: { x: 20, y: STW_LAYOUT.naturalMinerals.y - GOLD_SHIFT },
      geysers: GEYSERS.map((point) => (point.base === "natural" ? { ...point, y: point.y - GOLD_SHIFT } : point)),
      naturalSlots: GOLD_SLOTS,
    },
    rallyRange: { min: 24, max: 97 },
    rallyPoints: [
      { id: "main", name: "본진 앞", short: "본진", y: 77 },
      { id: "natural", name: "앞마당", short: "앞마당", y: 60 },
      { id: "center", name: "중앙", short: "중앙", y: 50 },
      { id: "forward", name: "적 앞마당 앞", short: "전진", y: 40 },
      { id: "back", name: "본진 안쪽", short: "안쪽", y: 95 },
    ],
    landNatural: [{ x: 8, y: 75 }, { x: 32, y: 75 }],
    scoutPath: [{ x: 2, y: 54 }, { x: 2, y: 88 }, { x: 9, y: 97.5 }, { x: 31, y: 97.5 }, { x: 38, y: 88 }, { x: 38, y: 54 }],
    dropGatherY: 61,
    naturalMinerals: 12000,
    naturalRate: 1.4,
  },
};

/** 고를 수 있는 맵 순서. */
export const STW_MAP_IDS = ["plain", "canyon", "gold"];

/** 맵 묶음. 모르는 이름(옛 저장 경기 포함)은 평원이다. */
export function stwMapData(id) {
  return STW_MAPS[id] ?? STW_MAPS.plain;
}

/** 그 세로 위치에서 지상 유닛이 설 수 있는 가로 범위 [왼쪽, 오른쪽]. 협곡의 좁은 길 말고는 전장 전체다. */
export function stwGroundSpan(map, y) {
  const corridor = map.corridor;
  if (!corridor) return [1, STW_LANE_WIDTH - 1];
  const out = y < corridor.from ? corridor.from - y : y > corridor.to ? y - corridor.to : 0;
  if (out >= corridor.taper) return [1, STW_LANE_WIDTH - 1];
  const inset = Math.max(1, corridor.inset * (1 - out / corridor.taper));
  return [inset, STW_LANE_WIDTH - inset];
}

/** 일꾼 체력(보호막 포함). 게릴라 드랍에 내린 병력이 광물 줄에서 이만큼 피해를 쌓을 때마다 일꾼 1기가 죽는다. */
export const STW_WORKER_HP = { probe: 40, scv: 60, drone: 40 };

/**
 * 오버로드 둥지: 오버로드는 건물 자리 하나에 capacity기씩 모인다(파일런·디팟처럼 한 자리에 하나가 아니다).
 * - capacity: 한 자리의 정원(2×2). 한 둥지가 수송 32칸으로 폭탄 드랍 한 조다
 * - naturalWatch: 앞마당 기지가 완성되면 앞마당 둥지에 두는 탐지 당번 수. 복부 주머니 연구 뒤에는 한 둥지(capacity)를 채운다
 */
export const STW_NEST = { capacity: 4, naturalWatch: 1 };

/**
 * 수송 작전 수치.
 * - capacity: 수송선 한 기의 칸 수(원작처럼 소형 1, 중형 2, 대형 4칸)
 * - raidDwell: 게릴라 드랍이 내려서 버티는 최대 시간(초)
 * - retreatRatio: 다가오는 적 전투 병력 값이 내린 병력 값의 이 비율을 넘으면 회수
 * - hpRatio: 내린 병력의 남은 체력이 이 비율 아래면 회수
 * - pickupTimeout: 회수를 시작한 뒤 이 시간이 지나면 못 탄 유닛을 두고 떠난다
 * - gatherTimeout: 폭탄 드랍 수송선이 집결점에 모이기를 기다리는 최대 시간
 * - syncTimeout: "정면 출격과 동시에"일 때 정면이 맞붙기를 기다리는 최대 시간(출발부터)
 * - relaunchDelay: 계속 견제일 때 돌아와서 다시 나가기까지
 * - bailHp: 병력을 태우고 날아가는 수송선(오버로드·셔틀·드랍십)의 체력(셔틀은 보호막 포함)이 이 비율 아래로 떨어지면 그 자리에 병력을 내리고 돌아간다(격추되면 탄 병력도 함께 잃는다)
 */
export const STW_TRANSPORT = { capacity: 8, raidDwell: 25, retreatRatio: 0.7, hpRatio: 0.5, pickupTimeout: 8, gatherTimeout: 60, syncTimeout: 45, relaunchDelay: 6, bailHp: 0.3 };
/** 크기 규칙에서 벗어나는 탑승 칸(질럿·다크템플러 2, 울트라리스크 8). 나머지는 소형 1, 중형 2, 대형 4. */
export const STW_SLOTS = { zealot: 2, dark: 2, templar: 2, goliath: 2, vulture: 2, hydra: 2, ultra: 8 };
/** 게릴라 드랍에 태우는 빠르고 싼 유닛(앞이 먼저). */
export const STW_RAID_UNITS = { protoss: ["zealot", "dark", "archon", "dragoon"], terran: ["vulture", "marine", "medic", "firebat", "ghost"], zerg: ["zergling", "hydra"] };

export const STW_SIZE_MULTIPLIER = {
  normal: { small: 1, medium: 1, large: 1 },
  explosive: { small: 0.5, medium: 0.75, large: 1 },
  concussive: { small: 1, medium: 0.5, large: 0.25 },
};

export const STW_DIFFICULTIES = {
  // production: 일꾼을 뺀 유닛 생산 속도 배율(1 = 사람과 같음). 수입·생산 핸디캡은 사람과 싸우는 AI에게만 붙는다.
  // 초심자: 앞마당을 먹지 않고(noExpand) 방어 건물은 3개까지만(maxDefenses) 짓는다.
  beginner: { id: "beginner", name: "초심자", note: "적 유닛 생산 속도 −50% · 방어 건물 최대 3개", income: 1, production: 0.5, thinkEvery: 1.5, waveScale: 1.25, noExpand: true, maxDefenses: 3 },
  easy: { id: "easy", name: "쉬움", note: "적 수입 −25% · 유닛 생산 속도 −25% · 공격이 느림", income: 0.75, production: 0.75, thinkEvery: 1.5, waveScale: 1.25 },
  normal: { id: "normal", name: "보통", note: "같은 수입 · 유닛 생산 속도 −20%", income: 1, production: 0.8, thinkEvery: 1, waveScale: 1 },
  hard: { id: "hard", name: "어려움", note: "같은 수입·생산 속도 · 빠르고 집요한 공격", income: 1, production: 1, thinkEvery: 0.6, waveScale: 0.85 },
  // 최상급: 수입은 사람과 같고, 지난 경기들로 전략을 고르고 정찰로 상대 전략을 읽어 맞받는다(stardraft-learn.js).
  master: { id: "master", name: "최상급", note: "같은 수입 · 정찰로 전략을 읽고 맞받는다", income: 1, production: 1, thinkEvery: 0.5, waveScale: 0.85, master: true },
  // 프로급: 최상급의 판단에 적 수입 +15%.
  pro: { id: "pro", name: "프로급", note: "적 수입 +15% · 최상급의 판단에 자원 우위까지", income: 1.15, production: 1, thinkEvery: 0.5, waveScale: 0.85, master: true },
};

export const STW_AI_PERSONAS = {
  rush: { id: "rush", name: "질럿 러시", note: "게이트웨이를 빨리 늘려 질럿으로 몰아친다" },
  dragoon: { id: "dragoon", name: "드라군 운영", note: "앞마당을 먹고 사거리 드라군으로 민다" },
  templar: { id: "templar", name: "템플러 테크", note: "질럿으로 버티며 스톰을 준비한다" },
  dark: { id: "dark", name: "다크템플러 기습", note: "빠르게 아카이브를 올려 보이지 않는 칼날로 찌른다" },
  robo: { id: "robo", name: "로보 운영", note: "드라군과 리버, 옵저버로 천천히 밀어붙인다" },
  carrier: { id: "carrier", name: "캐리어 함대", note: "드라군으로 버티며 스타게이트와 플릿 비컨을 올려 캐리어로 민다" },
  corsair: { id: "corsair", name: "커세어 질럿", note: "스타게이트 커세어로 하늘을 잡고 질럿·드라군과 함께 민다" },
  reaverdrop: { id: "reaverdrop", name: "리버 폭탄 드랍", note: "로보 운영으로 버티며 리버와 질럿을 셔틀 세 기 이상에 태워 적 본진에 내리고, 드라군은 같은 순간 정면으로 민다" },
  darkdrop: { id: "darkdrop", name: "다크템플러 폭탄 드랍", note: "다크템플러를 모아 셔틀 세 기 이상으로 적 본진에 한꺼번에 내린다 · 본진에 탐지가 없으면 그대로 끝난다", avoid: ["zerg"] },
  zealotdrop: { id: "zealotdrop", name: "질럿 폭탄 드랍", note: "발업 질럿을 셔틀 세 기 이상으로 적 본진에 내리고, 드라군은 같은 순간 정면으로 민다" },
  bio: { id: "bio", race: "terran", name: "바이오닉 러시", note: "해병과 메딕, 스팀팩으로 빠르게 몰아친다" },
  mech: { id: "mech", race: "terran", name: "메카닉 운영", note: "벌처로 버티며 시즈 탱크 포격선을 민다" },
  tankbio: { id: "tankbio", race: "terran", name: "탱크 바이오", note: "해병·메딕 뒤에 시즈 탱크를 받쳐 앞마당과 함께 민다" },
  vulture: { id: "vulture", race: "terran", name: "벌처 러시", note: "팩토리 둘에서 빠른 벌처를 쏟아내 일찍 흔든다" },
  // avoid: 이 종족 상대로는 무작위로 고르지 않는다(고스트의 락다운은 기계 유닛에만 걸려 저그 상대로는 쓸 데가 없다).
  ghost: { id: "ghost", race: "terran", name: "고스트 특수전", note: "벙커와 시즈 탱크로 버티며 은폐·락다운 고스트 부대를 모아 해병·메딕·시즈 탱크와 함께 민다", avoid: ["zerg"] },
  bc: { id: "bc", race: "terran", name: "배틀크루저", note: "탱크로 버티며 사이언스 퍼실리티를 올려 배틀크루저와 야마토 포로 민다" },
  biodrop: { id: "biodrop", race: "terran", name: "바이오닉 폭탄 드랍", note: "바이오닉으로 밀다가 스팀팩 해병과 메딕을 드랍십 세 기 이상에 태워 적 본진에 내리고, 나머지는 같은 순간 정면으로 민다" },
  tankdrop: { id: "tankdrop", race: "terran", name: "탱크 폭탄 드랍", note: "메카닉으로 버티며 시즈 탱크와 골리앗을 드랍십 세 기 이상으로 적 본진에 내려 안에서 포격한다" },
  vulturedrop: { id: "vulturedrop", race: "terran", name: "벌처 폭탄 드랍", note: "벌처 떼를 드랍십 세 기 이상으로 적 광물 줄에 내려 일꾼을 쓸어 낸다" },
  wraith: { id: "wraith", race: "terran", name: "레이스 메카닉", note: "스타포트 레이스와 골리앗·벌처로 하늘과 땅을 같이 민다" },
  ling: { id: "ling", race: "zerg", name: "저글링 물량", note: "해처리를 늘리고 저글링을 끝까지 업그레이드해 쉬지 않고 밀어붙인다 · 계속 막히면 다른 길을 찾는다" },
  lurker: { id: "lurker", race: "zerg", name: "럴커 저글링", note: "성큰으로 버티며 레어와 럴커 변태를 서둘러, 땅속 럴커와 저글링으로 조인다 · 공중에는 히드라" },
  hydra: { id: "hydra", race: "zerg", name: "히드라 럴커", note: "히드라로 버티며 럴커와 울트라리스크까지 올린다" },
  pool: { id: "pool", race: "zerg", name: "빠른 저글링", note: "스포닝 풀부터 올리고 드론을 아껴 이른 저글링으로 찌른다" },
  ultra: { id: "ultra", race: "zerg", name: "울트라 운영", note: "앞마당을 빨리 먹고 성큰으로 버티며 울트라리스크와 저글링으로 민다" },
  hive: { id: "hive", race: "zerg", name: "디파일러 하이브", note: "히드라로 버티며 하이브를 올려 디파일러의 다크 스웜·플레이그와 가디언으로 민다" },
  // rareVs: 무작위로 고르거나(일반 경기·최상급 학습) 정찰을 보고 갈아탈 때 이 종족 상대로는 고르지 않는다. avoid와 달리 오늘의 대전 조건은
  // 바꾸지 않는다(날짜로 정해진 조건이 배포 중간에 바뀌지 않도록). 사람이 직접 고르면 그대로 쓴다.
  // 뮤탈 저글링 대 프로토스: 레어·스파이어를 서두르든(스파이어 6분 14초) 뮤탈이 모일 때까지 출격을 미루든 16판 0~2승이었다.
  // 가스를 레어·스파이어·뮤탈에 쓰는 동안 8분 드라군·질럿 공격을 막을 지상 병력이 모자랐다(히드라 운영은 14판 9~10승).
  muta: { id: "muta", race: "zerg", name: "뮤탈 저글링", note: "레어와 스파이어를 서둘러 뮤탈리스크와 저글링으로 몰아친다", rareVs: ["protoss"] },
  hydradrop: { id: "hydradrop", race: "zerg", name: "히드라 폭탄 드랍", note: "히드라를 모으며 버티다 오버로드 여섯 기 이상에 가득 태워 적 본진에 한꺼번에 내린다" },
  lingdrop: { id: "lingdrop", race: "zerg", name: "저글링 폭탄 드랍", note: "발업과 공격·갑피를 올린 저글링 떼를 오버로드 여섯 기 이상에 태워 적 본진에 쏟아붓는다" },
  mixdrop: { id: "mixdrop", race: "zerg", name: "혼합 폭탄 드랍", note: "저글링·히드라·럴커를 섞어 오버로드 여섯 기 이상에 태워 적 본진에 한꺼번에 내린다" },
};
for (const persona of Object.values(STW_AI_PERSONAS)) persona.race ??= "protoss";
