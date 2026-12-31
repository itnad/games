// 스타드래프트 AI. 플레이어와 같은 stwCommand만 쓴다.
// 성향마다 빌드 순서와 출격 규모가 다르다. 프로토스·테란·저그가 같은 틀을 쓴다.
import { STW_AI_PERSONAS, STW_BUILDINGS, STW_DEFENSE_REACH, STW_DIFFICULTIES, STW_ECONOMY, STW_PRODUCER_UNITS, STW_PRODUCERS, STW_RACES, STW_RESEARCH, STW_SPELLS, STW_UNITS } from "./stardraft-data.js";
import { withKoreanObject } from "../korean-particles.js";
import { STW_SCOUT_COUNTERS } from "./stardraft-counters.js";
import { stwIntelTag, stwLearnSwitch } from "./stardraft-learn.js";
import {
  stwArmy,
  stwBuildCheck,
  stwCommand,
  stwDone,
  stwDropCheck,
  stwFreeSlots,
  stwHas,
  stwIncome,
  stwNexus,
  stwOpponent,
  stwOwnBuildings,
  stwRallyY,
  stwResearchCheck,
  stwResearchDone,
  stwSlots,
  stwSupply,
  stwVisible,
} from "./stardraft-engine.js";

/** 빌드 순서. at: 이 시간(초) 전에는 시도하지 않음. */
const BUILD_ORDERS = {
  rush: [
    { build: "pylon" }, { build: "gateway" }, { build: "gateway" }, { build: "pylon" }, { build: "gateway" },
    { build: "assimilator", at: 170 }, { build: "core" }, { build: "forge", at: 240 }, { research: "weapons1" },
    { build: "expand", at: 330 }, { build: "gateway" }, { research: "range" }, { build: "citadel" }, { research: "charge" },
  ],
  // 앞마당을 일찍 먹는 빌드는 포지를 먼저 올리고 앞마당에 캐논 셋을 세워 첫 공격을 받는다(질럿 몇 기와 함께).
  // 예전에는 확장 비용을 모으며 게이트웨이를 멈춰, 5:00 바이오(해병 9·메딕 5)를 질럿 3기로 맞아 무너졌다.
  // 실험실: 캐논 3 + 질럿 3은 그 공격을 바이오 전멸로 막는다(질럿 6기만으로는 진다).
  dragoon: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "forge" }, { build: "expand" }, { build: "cannon", natural: true }, { build: "cannon", natural: true }, { build: "cannon", natural: true },
    { build: "gateway" }, { research: "range" }, { build: "assimilator" }, { build: "gateway" },
    { research: "weapons1" }, { build: "gateway" }, { build: "citadel" }, { research: "charge" }, { research: "armor1" },
  ],
  templar: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "gateway" }, { build: "assimilator" }, { build: "citadel" }, { build: "archives" }, { research: "storm" },
    { build: "forge" }, { research: "weapons1" }, { build: "expand", at: 300 }, { build: "cannon" }, { build: "gateway" }, { research: "charge" }, { build: "gateway" },
    { build: "stargate", at: 540 }, { build: "tribunal" }, { research: "stasis" },
  ],
  dark: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "assimilator" }, { build: "citadel" }, { build: "archives" }, { build: "gateway" }, { build: "pylon" },
    { build: "forge" }, { build: "expand", at: 330 }, { build: "cannon" }, { build: "gateway" }, { research: "weapons1" }, { research: "charge" },
    { research: "maelstrom", at: 420 },
  ],
  // 로보틱스 퍼실리티가 드라군 사거리 연구(150/150)보다 먼저다(사거리를 먼저 하면 리버가 10분 넘어 나왔다).
  robo: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "assimilator" }, { build: "gateway" }, { build: "robo" }, { research: "range" }, { build: "bay" },
    { build: "expand", at: 260 }, { build: "gateway" }, { build: "forge" }, { build: "cannon" }, { research: "weapons1" }, { research: "scarab" }, { build: "gateway" },
  ],
  // 셔틀 폭탄 드랍 셋(CARRIER_BOMB): 바탕 운영의 빌드에 셔틀을 뽑을 로보틱스를 7분에 더한다(리버는 둘째 로보). 그 전에는 바탕 운영과 똑같이 싸운다.
  reaverdrop: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "assimilator" }, { build: "gateway" }, { build: "robo" }, { research: "range" }, { build: "bay" },
    { build: "expand", at: 260 }, { build: "gateway" }, { build: "forge" }, { build: "cannon" }, { build: "robo", at: 420 }, { research: "weapons1" }, { research: "scarab" }, { build: "gateway" },
  ],
  darkdrop: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "assimilator" }, { build: "citadel" }, { build: "archives" }, { build: "gateway" }, { build: "pylon" },
    { build: "forge" }, { build: "expand", at: 330 }, { build: "cannon" }, { build: "robo", at: 420 }, { build: "gateway" }, { research: "weapons1" }, { research: "charge" },
  ],
  zealotdrop: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "forge" }, { build: "expand" }, { build: "cannon", natural: true }, { build: "cannon", natural: true }, { build: "cannon", natural: true },
    { build: "gateway" }, { research: "range" }, { build: "assimilator" }, { build: "gateway" },
    { build: "robo", at: 420 }, { research: "weapons1" }, { build: "citadel" }, { research: "charge" }, { build: "gateway" }, { research: "armor1" },
  ],
  // 커세어 질럿: 드라군 운영에 스타게이트 하나를 얹어 커세어로 하늘을 잡는다(공중만으로는 어떤 상대도 못 이긴다).
  corsair: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "pylon" },
    { build: "forge" }, { build: "expand" }, { build: "cannon", natural: true }, { build: "cannon", natural: true }, { build: "cannon", natural: true },
    { build: "gateway" }, { build: "stargate" }, { research: "range" }, { build: "assimilator" },
    { build: "gateway" }, { research: "weapons1" }, { build: "gateway" }, { build: "citadel" }, { research: "charge" },
  ],
  // 캐리어 함대: 드라군 운영으로 버티며 스타게이트 둘과 플릿 비컨을 올려 캐리어를 모은다.
  // (앞마당을 스타게이트보다 먼저 먹게 해 봤는데 오히려 승률이 42% → 29%로 떨어져 되돌렸다.)
  carrier: [
    { build: "pylon" }, { build: "gateway" }, { build: "assimilator" }, { build: "core" }, { build: "assimilator" },
    { build: "pylon" }, { build: "forge" }, { build: "expand" }, { build: "cannon", natural: true }, { build: "cannon", natural: true }, { build: "cannon", natural: true },
    { build: "stargate" }, { build: "gateway" }, { build: "beacon" },
    { build: "stargate" }, { research: "carrierCapacity" }, { research: "range" }, { research: "weapons1" },
  ],
  bio: [
    { build: "depot" }, { build: "barracks" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" },
    { build: "academy" }, { build: "barracks" }, { research: "stim" }, { build: "ebay" }, { research: "infWeapons1" },
    { build: "expand", at: 300 }, { research: "u238" }, { build: "comsat" }, { build: "refinery" }, { research: "infArmor1" }, { build: "barracks" },
    { build: "factory", at: 480 }, { build: "starport" }, { build: "science" }, { research: "irradiate" }, { research: "emp" },
    // 고스트는 보병 계열이라 바이오닉 쪽에서 쓴다(예전에는 메카닉 빌드 끝에 붙어 있었다). 락다운은 기계 유닛에만 걸리므로 저그 상대로는 연구하지 않는다.
    { research: "lockdown", vs: ["protoss", "terran"] }, { research: "personnelCloak", vs: ["protoss", "terran"] },
  ],
  mech: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" }, { build: "factory" },
    { build: "refinery" }, { build: "shop" }, { build: "bunker" }, { research: "siege" }, { build: "factory" },
    { build: "expand", at: 280 }, { build: "academy" }, { research: "ion" }, { build: "comsat" }, { build: "ebay" }, { build: "turret" },
    { build: "starport", at: 480 },
  ],
  tankbio: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "barracks" }, { build: "depot" },
    { build: "academy" }, { build: "factory" }, { research: "stim" }, { build: "shop" }, { research: "siege" },
    { build: "expand", at: 300 }, { build: "barracks" }, { build: "ebay" }, { research: "infWeapons1" }, { research: "u238" }, { build: "comsat" }, { build: "refinery" },
    { build: "starport", at: 360 }, { build: "science" }, { research: "irradiate" }, { research: "emp" },
    { research: "lockdown", vs: ["protoss", "terran"] }, { research: "personnelCloak", vs: ["protoss", "terran"] },
  ],
  // 고스트 특수전: 벙커(빌드의 셋 + 6분 30초부터 여섯까지)와 시즈 탱크로 버티며 사이언스 퍼실리티를 올려 락다운·은폐 고스트를 모으고, 해병·메딕과 탱크 몇 기를 붙여 민다.
  ghost: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" }, { build: "bunker" },
    { build: "factory" }, { build: "academy" }, { build: "shop" }, { research: "siege" }, { build: "bunker" },
    { build: "expand", at: 250 }, { build: "refinery" }, { build: "bunker" }, { build: "barracks" }, { build: "starport" }, { build: "science" }, { research: "lockdown" }, { research: "personnelCloak" },
    { build: "ebay" }, { build: "turret" }, { build: "refinery" }, { build: "comsat" }, { build: "barracks" }, { research: "stim" }, { research: "infWeapons1" },
  ],
  // 배틀크루저: 탱크와 벙커로 버티며 스타포트 둘과 사이언스 퍼실리티를 올려 배틀크루저를 모은다.
  bc: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" }, { build: "factory" },
    { build: "refinery" }, { build: "shop" }, { build: "factory" }, { build: "bunker" }, { research: "siege" },
    { build: "expand", at: 280 }, { build: "starport" }, { build: "science" }, { build: "starport" }, { research: "yamato" }, { build: "ebay" }, { build: "turret" }, { build: "academy" }, { build: "comsat" },
  ],
  // 두 번째 가스는 4분 뒤: 일찍 지으면 일꾼 15기 중 6기가 가스에 붙어 질럿 러시를 막을 광물이 모자랐다.
  vulture: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "factory" }, { build: "depot" },
    { build: "factory" }, { build: "refinery", at: 240 }, { build: "shop" }, { research: "siege" }, { research: "ion" },
    { build: "bunker" }, { build: "expand", at: 320 }, { build: "factory" }, { build: "academy" }, { build: "comsat" }, { build: "ebay" }, { build: "turret" },
  ],
  // 드랍십 폭탄 드랍 셋(CARRIER_BOMB): 바탕 운영의 빌드에서 스타포트를 7분으로 당긴다(바이오닉은 팩토리도). 그 전에는 바탕 운영과 똑같이 싸운다.
  biodrop: [
    { build: "depot" }, { build: "barracks" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" },
    { build: "academy" }, { build: "barracks" }, { research: "stim" }, { build: "ebay" }, { research: "infWeapons1" },
    { build: "expand", at: 300 }, { research: "u238" }, { build: "comsat" }, { build: "refinery" }, { build: "factory", at: 420 }, { build: "starport" },
    { research: "infArmor1" }, { build: "barracks" }, { build: "science" }, { research: "irradiate" },
  ],
  tankdrop: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" }, { build: "factory" },
    { build: "refinery" }, { build: "shop" }, { build: "bunker" }, { research: "siege" }, { build: "factory" },
    { build: "expand", at: 280 }, { build: "academy" }, { build: "starport", at: 420 }, { research: "ion" }, { build: "comsat" }, { build: "armory" }, { build: "ebay" }, { build: "turret" },
  ],
  vulturedrop: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "factory" }, { build: "depot" },
    { build: "factory" }, { build: "refinery", at: 240 }, { build: "shop" }, { research: "siege" }, { research: "ion" },
    { build: "bunker" }, { build: "expand", at: 320 }, { build: "starport", at: 420 }, { build: "factory" }, { build: "academy" }, { build: "comsat" }, { build: "ebay" }, { build: "turret" },
  ],
  // 레이스 메카닉: 메카닉 운영에 스타포트 하나를 얹어 레이스를 섞는다. 공중이 많이 보이면 아머리와 골리앗.
  wraith: [
    { build: "depot" }, { build: "barracks" }, { build: "refinery" }, { build: "depot" }, { build: "factory" },
    { build: "refinery" }, { build: "shop" }, { build: "starport" }, { build: "bunker" }, { research: "siege" },
    { build: "expand", at: 280 }, { build: "factory" }, { build: "refinery" }, { build: "armory" }, { research: "wraithCloak" }, { build: "academy" }, { build: "comsat" }, { build: "ebay" }, { build: "turret" },
  ],
  // 뮤탈 저글링: 저글링 물량의 경제 위에 레어·스파이어를 얹어 해처리 절반에서 뮤탈리스크를 띄운다.
  // 레어는 3분 30초, 스파이어는 레어 바로 뒤. 발업은 스파이어 다음이다(예전에는 발업·확장·해처리 뒤에 레어가 4분 50초,
  // 첫 뮤탈이 평균 8분 43초라 그 전에 13판 중 11판을 졌다).
  muta: [
    { build: "pool" }, { build: "overlord" }, { build: "extractor" }, { build: "hatch" }, { build: "overlord" },
    { research: "lair", at: 210 }, { build: "expand", at: 210 }, { build: "extractor" }, { build: "spire" }, { research: "metabolic" },
    { build: "hatch" }, { build: "evo" }, { build: "sunken" }, { research: "zCarapace1" }, { research: "zMelee1" }, { build: "hatch" },
    { build: "nest", at: 480 }, { research: "hive" }, { research: "greaterSpire" },
  ],
  // 빠른 저글링: 첫 찌르기 뒤 4분에 앞마당을 먹는다(예전에는 5분 30초 뒤 단계라 일꾼 14~19기에 묶인 채 56%가 끝까지 확장을 못 했다).
  pool: [
    { build: "pool" }, { build: "overlord" }, { build: "extractor" }, { research: "metabolic" }, { build: "hatch" },
    { build: "overlord" }, { build: "expand", at: 240 }, { build: "hatch" }, { build: "evo", at: 300 }, { research: "zMelee1" },
    { build: "den" }, { research: "zCarapace1" }, { build: "extractor" },
  ],
  // 울트라리스크 동굴은 레어와 덴만 있으면 된다. 레어 바로 뒤에 동굴을 올린다(예전에는 업그레이드 둘 뒤라 13판 중 한 번도 울트라를 못 뽑았다).
  ultra: [
    { build: "overlord" }, { build: "pool" }, { build: "expand", at: 150 }, { build: "extractor" }, { build: "sunken" },
    { build: "overlord" }, { build: "den" }, { build: "extractor" }, { research: "lair", at: 240 }, { build: "sunken" },
    { build: "cavern" }, { build: "evo" }, { research: "zMelee1" }, { research: "chitin" }, { research: "zCarapace1" },
    { research: "metabolic" }, { build: "hatch" }, { research: "zMelee2" },
    { build: "nest", at: 480 }, { research: "hive" }, { build: "mound" }, { research: "plague" },
  ],
  // 저글링 물량: 앞마당을 일찍 먹고 해처리를 늘리며, 저글링만 끝까지 업그레이드한다(공격 2단계·갑피·아드레날린). 덴은 올리지 않는다.
  ling: [
    { build: "pool" }, { build: "overlord" }, { build: "extractor" }, { research: "metabolic" }, { build: "hatch" },
    { build: "overlord" }, { build: "expand", at: 200 }, { build: "hatch" }, { build: "evo", at: 240 }, { research: "zMelee1" },
    { research: "lair", at: 300 }, { research: "ventral" }, { build: "extractor" }, { research: "zCarapace1" }, { research: "zMelee2" }, { research: "adrenal" }, { build: "hatch" },
  ],
  // 럴커 저글링: 성큰 하나로 버티며 덴과 레어를 서둘러 럴커 변태를 연구하고, 땅속 럴커와 저글링으로 조인다(히드라는 대공용으로 조금).
  lurker: [
    { build: "overlord" }, { build: "pool" }, { build: "extractor" }, { build: "hatch" }, { build: "sunken" }, { build: "den" },
    { research: "lair", at: 200 }, { build: "extractor" }, { build: "overlord" }, { research: "lurkerAspect" }, { build: "expand", at: 290 },
    { research: "metabolic" }, { build: "sunken" }, { build: "hatch" }, { build: "evo" }, { research: "zMissile1" }, { build: "extractor" },
    { research: "zCarapace1" }, { research: "zMelee1" },
  ],
  hydra: [
    { build: "overlord" }, { build: "pool" }, { build: "extractor" }, { build: "hatch" }, { build: "sunken" }, { build: "den" },
    { build: "extractor" }, { build: "overlord" }, { research: "spines" }, { build: "hatch" }, { build: "expand", at: 300 },
    { research: "lair", at: 300 }, { research: "lurkerAspect" }, { build: "evo" }, { research: "zMissile1" }, { research: "augments" },
    { build: "cavern", at: 560 }, { research: "chitin" }, { research: "zCarapace1" },
  ],
  // 디파일러 하이브: 히드라·럴커로 버티며 하이브를 올려 디파일러(다크 스웜·플레이그)와 가디언, 퀸을 섞는다.
  // 앞마당은 레어 바로 뒤(4분): 예전에는 하이브 연구 뒤(5분 30초 이후)라 하이브 연구에 자원이 묶여 9분까지 일꾼 22기·가스 6기로
  // 본진 하나에 머물다 디파일러 전에 무너졌다(6판 중 디파일러·가디언이 나온 판 3, 승 0).
  hive: [
    { build: "overlord" }, { build: "pool" }, { build: "extractor" }, { build: "hatch" }, { build: "sunken" }, { build: "den" },
    { build: "extractor" }, { research: "lair", at: 210 }, { build: "expand", at: 240 }, { build: "overlord" }, { build: "nest" }, { research: "spines" },
    { research: "hive" }, { build: "mound" }, { build: "sunken" }, { research: "plague" }, { build: "evo" },
    { build: "spire" }, { research: "ensnare" }, { research: "greaterSpire" }, { research: "zMissile1" }, { research: "zCarapace1" },
  ],
  // 오버로드 폭탄 드랍 셋: 중반까지는 바탕이 되는 운영(히드라 럴커·저글링 물량)과 똑같이 싸우고, 7분쯤부터 복부 주머니와 기낭 갑피를 올려
  // 오버로드 여섯 기 이상에 병력을 가득 태워 적 본진에 한꺼번에 내린다(MASS_BOMB).
  // 드랍 연구를 앞당겼더니(3분 30초 레어 → 복부 주머니 → 기낭 갑피) 7분의 첫 큰 싸움에서 병력이 10기쯤 모자라 드랍을 해 보기도 전에 졌다.
  // 히드라: 럴커 없이 히드라의 사거리·속도를 올리고, 드랍 연구 뒤에는 히드라 위주로 모은다.
  hydradrop: [
    { build: "overlord" }, { build: "pool" }, { build: "extractor" }, { build: "hatch" }, { build: "sunken" }, { build: "den" },
    { build: "extractor" }, { build: "overlord" }, { research: "spines" }, { build: "hatch" }, { build: "expand", at: 300 },
    { research: "lair", at: 300 }, { research: "ventral", at: 360 }, { research: "pneumatized", at: 400 }, { build: "evo" }, { research: "zMissile1" }, { research: "augments" },
    { research: "zCarapace1" }, { build: "hatch" },
  ],
  // 저글링: 저글링 물량과 같은 빌드에 기낭 갑피를 더한다(게릴라 드랍 대신 한꺼번에 태워 보낸다).
  lingdrop: [
    { build: "pool" }, { build: "overlord" }, { build: "extractor" }, { research: "metabolic" }, { build: "hatch" },
    { build: "overlord" }, { build: "expand", at: 200 }, { build: "hatch" }, { build: "evo", at: 240 }, { research: "zMelee1" },
    { research: "lair", at: 300 }, { research: "ventral" }, { build: "extractor" }, { research: "pneumatized" }, { research: "zCarapace1" }, { research: "zMelee2" }, { research: "adrenal" }, { build: "hatch" },
  ],
  // 혼합: 히드라 럴커 운영(저글링 + 히드라 + 히드라 넷에 럴커 하나)에 드랍 연구를 더한다. 내려서 럴커가 박히고 저글링이 받는다.
  mixdrop: [
    { build: "overlord" }, { build: "pool" }, { build: "extractor" }, { build: "hatch" }, { build: "sunken" }, { build: "den" },
    { build: "extractor" }, { build: "overlord" }, { research: "spines" }, { build: "hatch" }, { build: "expand", at: 300 },
    { research: "lair", at: 300 }, { research: "lurkerAspect" }, { research: "ventral", at: 360 }, { research: "pneumatized", at: 400 }, { build: "evo" }, { research: "zMissile1" },
    { research: "augments" }, { research: "zCarapace1" },
  ],
};

/**
 * 프로토스의 저그전 시작: 파일런 → 게이트웨이 → 4분 앞마당 → 포지, 그 뒤 성향의 빌드 순서. 이 단계들은 경계 중에도 짓는다.
 * 빌드 순서는 막힌 단계를 4개까지만 건너뛰는데, 경계 중에는 테크 단계가 "경계라서 막힘"으로 그 4칸을 채워 순서 뒤쪽의
 * 앞마당에 닿지 못했다("6분 뒤에는 경계 중에도 확장" 규칙이 사실상 작동하지 않았다). 그래서 저그가 앞마당을 먹고 일꾼을
 * 38기까지 늘리는 동안 프로토스는 본진 하나에 일꾼 22기로 묶였다.
 * 시작 빌드별 프로토스 : 저그(성향 쌍마다 시드 8개): 없음 107 : 228, 포지→2분 30초 앞마당→캐논 280 : 56,
 * 게이트웨이→4분 앞마당 210 : 126, 게이트웨이→포지→4분 앞마당 180 : 156(채택).
 * 그 뒤 처음 2분의 인구 건물 중복(파일런 둘)을 없애자 게이트웨이가 14초 빨라져 같은 시작이 121 : 47(시드 4개)로 기울었다.
 * 시드 4개로: 포지→5분 앞마당 112 : 56, 포지→6분 앞마당 123 : 45, 포지 없음 71 : 97, 4분 앞마당→포지 87 : 81(채택), 4분 30초 앞마당→포지 113 : 55.
 * 질럿 러시 성향은 이미 저그를 잘 이겨서 쓰지 않는다.
 */
const PVZ_OPENER = [
  { build: "pylon", opener: true }, { build: "gateway", opener: true }, { build: "expand", at: 240, opener: true }, { build: "forge", opener: true },
];

function buildOrder(state, side, persona) {
  // 최상급의 따라 하기 계획: 이긴 사람의 빌드 순서를 그대로 밟는다.
  if (state.sides[side].plan) return state.sides[side].plan.order;
  const versusZerg = state.sides[stwOpponent(side)].race === "zerg";
  if (state.sides[side].race !== "protoss" || !versusZerg || persona === "rush") return BUILD_ORDERS[persona];
  return [...PVZ_OPENER, ...BUILD_ORDERS[persona]];
}

/**
 * 이미 끝낸 빌드 단계의 건물을 잃었는지: 앞마당이 없거나, 이 단계까지 지은 같은 종류(생산·테크 건물)보다 지금 가진 수가 적다.
 * 방어·인구·가스 건물은 따로 챙기므로 세지 않는다.
 */
function lostStep(state, side, order, index, memory) {
  const step = order[index];
  if (!step.build) return false;
  if (step.build === "expand") return !stwNexus(state, side, "natural");
  if (!memory.built.includes(index)) return false;
  const def = STW_BUILDINGS[step.build];
  if (!def || def.defense || def.supply || def.refinery) return false;
  const needed = memory.built.filter((item) => item <= index && order[item].build === step.build).length;
  return stwOwnBuildings(state, side, step.build).length < needed;
}

const WAVES = { rush: [4, 6, 8, 10, 12], dragoon: [8, 12, 16, 20], templar: [10, 14, 18, 22], dark: [3, 6, 10, 14], robo: [10, 14, 18, 22], bio: [8, 12, 16, 22], mech: [8, 12, 16, 20],
  tankbio: [10, 14, 20, 26], vulture: [8, 12, 16, 20], ling: [12, 20, 30, 42, 56], hydra: [14, 18, 24, 30], pool: [6, 10, 14, 20, 26], ultra: [12, 18, 24, 30],
  corsair: [8, 12, 16, 20], wraith: [8, 12, 16, 20], muta: [12, 18, 26, 36], carrier: [8, 12, 16, 20], bc: [8, 12, 16, 20], hive: [14, 18, 24, 30], ghost: [14, 18, 22, 26], lurker: [10, 16, 22, 28],
  hydradrop: [14, 18, 24, 30], lingdrop: [12, 20, 30, 42, 56], mixdrop: [14, 18, 24, 30] };
const RUSH_WAVES_VS_TERRAN = [8, 10, 12, 14];
/** 시야 판단: 공격 병력 곁에 보이는 적의 힘에 대해 우리 힘이 이 비율 아래면 맞붙기 전에 물러난다. */
const SIGHT_RETREAT = 0.6;
const GATEWAY_CAP = { rush: 6, dragoon: 6, templar: 5, dark: 4, robo: 4, bio: 6, mech: 4, tankbio: 5, vulture: 4, ling: 9, hydra: 3, pool: 3, ultra: 3, corsair: 6, wraith: 4, muta: 7, carrier: 4, bc: 3, hive: 4, ghost: 4, lurker: 4, hydradrop: 4, lingdrop: 7, mixdrop: 4 };
/** 출격 규모 상한. 저글링 물량만 더 크게 모은다(저글링은 인구 0.5). */
const WAVE_CAP = { ling: 80, lingdrop: 80 };
/** 빌드 순서가 끝난 뒤 남는 자원으로 더 짓는 생산 건물. */
const EXTRA_PRODUCER = { lurker: "hatch", ghost: "barracks", bio: "barracks", mech: "factory", tankbio: "barracks", vulture: "factory", ling: "hatch", hydra: "hatch", pool: "hatch", ultra: "hatch", corsair: "gateway", wraith: "factory", muta: "hatch", carrier: "gateway", bc: "factory", hive: "hatch", hydradrop: "hatch", lingdrop: "hatch", mixdrop: "hatch" };
/** 일꾼을 적게 뽑고 일찍 찌르는 성향: 이 시간(초)까지는 일꾼 수를 제한한다. */
const EARLY_WORKER_CAP = { pool: { until: 210, cap: 14 } };
/** 광물이 크게 쌓이면 성향과 상관없이 늘리는 기본 생산 건물. */
const FALLBACK_PRODUCER = { terran: "barracks", zerg: "hatch" };
/** 광물이 쌓일 때 늘리는 기본 생산 건물의 상한. 해처리는 한 번에 한 마리씩만 만들므로 저그는 더 많이 둔다. */
const FALLBACK_CAP = { terran: 5, zerg: 8 };
const LATE_UPGRADES = { protoss: ["weapons2", "shields1", "armor1"], terran: ["infWeapons2", "infArmor1"], zerg: ["zMelee2", "zMissile2", "zCarapace1"] };
/**
 * 수송 작전 성향: 게릴라 드랍은 2분마다 한 분대(계속 견제), 폭탄 드랍은 정면 출격과 동시에.
 * 로보 운영은 셔틀로 질럿·드라군, 레이스 메카닉은 드랍십으로 벌처·해병, 저글링 물량은 오버로드로 저글링, 탱크 바이오는 드랍십 둘로 폭탄 드랍.
 */
const DROP_PLANS = {
  robo: { mission: "raid", target: "alternate" },
  wraith: { mission: "raid", target: "main" },
  ling: { mission: "raid", target: "alternate" },
  tankbio: { mission: "bomb", target: "production", sync: true },
};
/**
 * 오버로드 폭탄 드랍 성향: 띄울 수 있는 오버로드가 min기 이상이고 그 min기째까지 타는 병력((min − 1) × 8칸 초과)이 모이면 한꺼번에 적 본진에 내린다. 수송선 수에는 상한이 없다(띄울 수 있는 오버로드는 태울 병력이 있는 한 모두 쓴다).
 * - 그 전에도 평소처럼 정면 웨이브를 보낸다. 드랍을 기다리며 집에서 버티게 했더니 상대가 마음껏 커져 먼저 밀고 들어왔다(표본 28판에서 히드라 3승·혼합 1승·저글링 0승).
 * - 기낭 갑피(오버로드 속도 +50%)가 끝나야 보낸다. waitSpeedUntil초가 지나면 없어도 보낸다.
 * - 복부 주머니 연구가 끝나면 오버로드를 min + 2기(기지마다 남기는 탐지 당번 2기)까지 인구와 상관없이 더 짓는다.
 * - 보낸 오버로드의 절반 넘게 잃었으면 그 경기에서는 다시 하지 않는다(오버로드를 잃을 때마다 인구 상한이 8씩 준다).
 * - 대공을 피해 돌아가지 않는다: 몇 기 맞더라도 들어가서 내리는 전략이다.
 */
const MASS_BOMB = { min: 6, target: "production", waitSpeedUntil: 660, personas: new Set(["hydradrop", "lingdrop", "mixdrop"]) };
/**
 * 셔틀·드랍십 폭탄 드랍 성향: 쉬는 수송선(carrier)이 min기 이상이고 그 min기째까지 타는 병력((min − 1) × 8칸 초과)이 모이면 riders에 적은 유닛만 태워
 * 적 본진에 내리고, 나머지는 같은 순간 정면으로 보낸다(정면이 맞붙을 때 내린다).
 * - base: 그 밖의 모든 판단(생산 구성·웨이브·연구)은 이 성향을 그대로 따른다.
 * - 수송선은 from초부터 min기까지 뽑는다. 그 시각부터 tech의 건물을 핵심 테크로 쳐 광물을 먼저 모은다.
 * - 수송선 수의 상한은 없다: 필요한 만큼만 뽑고, 있는 수송선은 탈 병력이 있는 한 모두 쓴다.
 * - 보낸 수송선의 절반 넘게 잃으면 그 경기에서는 다시 하지 않는다.
 */
const CARRIER_BOMB = {
  reaverdrop: { base: "robo", carrier: "shuttle", tech: ["robo"], min: 3, from: 420, target: "main", riders: ["reaver", "zealot"] },
  darkdrop: { base: "dark", carrier: "shuttle", tech: ["robo"], min: 3, from: 420, target: "main", riders: ["dark", "zealot"], undetected: true },
  zealotdrop: { base: "dragoon", carrier: "shuttle", tech: ["robo"], min: 3, from: 420, target: "production", riders: ["zealot"] },
  // 해병은 드랍십 한 기에 6기까지만 타고 나머지 두 칸은 메딕·파이어뱃이 탄다(엔진의 섞어 태우기).
  biodrop: { base: "bio", carrier: "dropship", tech: ["factory", "starport"], min: 3, from: 420, target: "production", riders: ["marine", "medic", "firebat"] },
  // 탱크는 여섯이 모였을 때 넷만 태운다(need·limit): 탱크를 다 실어 보냈더니 정면의 시즈 라인이 비어 표본 28판에서 메카닉 22승이 11승이 됐다.
  tankdrop: { base: "mech", carrier: "dropship", tech: ["starport"], min: 3, from: 420, target: "main", riders: ["tank", "goliath", "vulture"], need: { tank: 6 }, limit: { tank: 4 } },
  vulturedrop: { base: "vulture", carrier: "dropship", tech: ["starport"], min: 3, from: 420, target: "main", riders: ["vulture"] },
};
// 다크 아콘 합체: 한 경기에 합치는 횟수와, 합친 뒤에도 남겨 두는 다크템플러 수.
const DARK_MERGE_LIMIT = 2;
const DARK_MERGE_KEEP = 4;
const DEFAULT_PERSONA = { protoss: "dragoon", terran: "bio", zerg: "hydra" };
/**
 * 경계 중에도 짓는 1단계 유닛 해금 건물: 질럿 러시에 드라군·파이어뱃·히드라로 맞서야 한다.
 * 머신 샵도 넣는다: 메카닉은 시즈 탱크가 수비의 중심인데, 질럿 압박으로 경계가 길어지면 샵을 못 지어 가스가 수백씩 쌓인 채
 * 벌처·해병만 뽑았다(질럿 러시 상대로 6분부터 9분 30초까지 샵 없이 가스 470).
 */
const ALERT_TECH = new Set(["core", "academy", "den", "evo", "shop"]);

/**
 * 테크 성향의 핵심 테크 단계: 이 단계가 빌드 순서의 맨 앞에서 자원을 기다리면, 병력이 안전한 동안 생산을 멈춰서라도 그 비용을 모은다.
 * 예전에는 저그가 맨 앞 단계를 아끼지 않고(확장만 아꼈다) 프로토스·테란은 경계 중 테크를 막아, 테크 성향이 본진 일꾼 22기로
 * 8~9분까지 묶인 채 대표 유닛을 못 뽑았다(평원, 다른 종족 상대: 울트라 0/13판, 리버 2/12, 디파일러·가디언 3/13, 캐리어 4/12, 배틀크루저 5/13).
 */
// 캐리어 함대는 가스가 모자라던 때(일꾼당 0.55) 넣었더니 병력이 얇아 평원 승률이 19% → 11%로 떨어져 뺐다가, 가스 0.8에서 다시 넣었다.
/** 대표 유닛이 가스를 많이 먹는 성향: 일꾼이 18기를 넘으면 남은 간헐천에 가스 건물을 더 짓는다. */
const GAS_HUNGRY = new Set(["lurker", "ghost", "templar", "dark", "robo", "carrier", "corsair", "bc", "wraith", "tankbio", "mech", "ultra", "hive", "hydra", "muta", "hydradrop", "mixdrop"]);
/** 성향의 핵심 연구(순서대로): 건물이 서면 다른 지출보다 먼저 한다. */
/** 본 적 병력에서 소형 근접 유닛(질럿·다크템플러·저글링)이 이 비율은 넘어야 파이어뱃을 뽑는다. */
const FIREBAT_MIN_SMALL = 0.2;
const KEY_RESEARCH = { ghost: ["lockdown", "personnelCloak"], lurker: ["lurkerAspect"], templar: ["storm"] };
// 럴커 저글링이 모으는 럴커 수와, 첫 출격 전에 기다리는 럴커 수·기다림의 끝(초).
const LURKER_TARGET = 10;
const LURKER_FIRST_WAVE = 4;
const LURKER_HOLD_UNTIL = 600;
// 고스트 특수전이 갖추는 벙커 수와 늘리기 시작하는 시각(초).
const GHOST_BUNKERS = 6;
const GHOST_BUNKER_FROM = 390;
// 고스트 특수전이 둘째 배럭까지 고스트로 돌리기 전에 지키는 해병 수.
const GHOST_MARINE_FLOOR = 10;
// 고스트 특수전이 출격 전에 서는 자리: 앞마당 집결지에서 이만큼 뒤(앞마당 앞줄 벙커 바로 뒤).
const GHOST_HOLD_BEHIND = 6;
/** 폭탄 드랍 성향이 레어와 드랍 연구의 광물을 생산보다 먼저 모으기 시작하는 시각(초). */
const MASS_BOMB_TECH_FROM = 450;
/**
 * 성향의 핵심 테크 단계(TECH_STEPS). 오버로드 폭탄 드랍 성향은 7분 30초부터 레어·복부 주머니·기낭 갑피를 핵심 테크로 친다.
 * 처음부터 핵심 테크로 두면 7분의 첫 큰 싸움에서 병력이 모자라 졌고(표본 28판에서 히드라 12승 → 4승), 아예 두지 않으면 가스는 600 넘게 남는데
 * 광물을 유닛에 다 써서 레어가 10분에야 끝났다(드랍이 28판 중 6판에서만 나왔다).
 */
function techSteps(state, persona) {
  if (MASS_BOMB.personas.has(persona)) return state.time >= MASS_BOMB_TECH_FROM ? ["lair", "ventral", "pneumatized"] : undefined;
  // 셔틀·드랍십 폭탄 드랍: 바탕 성향의 핵심 테크에, 수송선을 뽑기 시작할 시각부터 그 생산 건물을 더한다(광물을 유닛에 다 써서 로보가 13분에야 섰다).
  const bomb = CARRIER_BOMB[persona];
  if (!bomb) return TECH_STEPS[persona];
  const base = TECH_STEPS[bomb.base];
  return state.time >= bomb.from ? [...(base ?? []), ...bomb.tech] : base;
}
const TECH_STEPS = {
  muta: ["lair", "spire"], ultra: ["lair", "cavern"], hive: ["lair", "nest", "hive", "mound"], lurker: ["den", "lair", "lurkerAspect"],
  bc: ["factory", "starport", "science"], ghost: ["factory", "starport", "science", "lockdown", "personnelCloak"], templar: ["core", "citadel", "archives", "storm"],
  robo: ["core", "robo", "bay"], dark: ["core", "citadel", "archives"], wraith: ["factory", "starport"],
  // 캐리어 함대: 가스 채취량을 올린 뒤에는 가스가 1,000 넘게 쌓이는데 광물을 드라군에 다 써서 스타게이트 8분, 비컨 11분이었다.
  carrier: ["stargate", "beacon"],
};

/**
 * 늦게 정하는 성향: 프로토스·저그의 테크·운영 성향은 처음에 그 종족의 기본 빌드(드라군 운영·히드라 운영)로 시작하고,
 * 수비가 안정되면 그때 자기 전략으로 넘어간다. 처음부터 테크를 올리면 병력이 얇아 첫 압박에 무너졌다.
 * 질럿 러시·다크템플러 기습·빠른 저글링·저글링 물량은 시점이 생명인 전략이라 처음부터 자기 빌드를 따른다(커세어 질럿도).
 * 후반 유닛으로 승부하는 수비형 성향(울트라·캐리어·하이브)도 처음부터 자기 빌드다.
 */
// 커세어 질럿은 스타게이트 하나가 시작 빌드의 일부라(드라군 운영 + 커세어) 미루지 않는다. 미루면 바이오닉 압박 속에 스타게이트도 못 짓고 졌다.
// 울트라 운영·캐리어 함대·디파일러 하이브처럼 후반 유닛으로 승부를 보는 성향은 시작부터 수비형 빌드(빠른 앞마당과 성큰, 드라군과 캐논)라
// 기본 빌드를 따르지 않는다. 따르게 하면 울트라가 빠른 앞마당(3분 16초 → 5분 24초)을 잃어 54% → 29%, 캐리어 44% → 25%로 떨어졌다.
const DELAYED_PERSONAS = new Set(["templar", "robo", "muta", "reaverdrop"]);
/** 기본 빌드에서 자기 전략으로 넘어가는 조건: 4분 30초 뒤, 경계가 아니고, 전투 병력이 이만큼 있고(저글링은 반 기), 병력이 안전할 때. 늦어도 7분 30초에는 넘어간다. */
const COMMIT_ARMY = { protoss: 6, zerg: 10 };
const COMMIT_EARLIEST = 270;
const COMMIT_LATEST = 450;
/** 성향별로 더 일찍 넘어가는 시각. 템플러 테크는 7분 30초에 넘어가면 아카이브가 10분, 첫 하이템플러가 11분이라 그 전에 끝나는 판이 많았다. */
const COMMIT_LATEST_BY = { templar: 360 };

function openingPersona(state, side, memory, race, alert) {
  const record = state.sides[side];
  const chosen = record.persona ?? DEFAULT_PERSONA[race.id];
  if (record.plan || memory.committedAt !== undefined || !DELAYED_PERSONAS.has(chosen) || !COMMIT_ARMY[race.id]) return chosen;
  const opener = DEFAULT_PERSONA[race.id];
  const army = stwArmy(state, side);
  const fighters = [...army.fighters, ...army.attackers].reduce((sum, unit) => sum + (unit.type === "zergling" ? 0.5 : 1), 0);
  const stable = state.time >= COMMIT_EARLIEST && !alert && fighters >= COMMIT_ARMY[race.id] && armySafe(state, side, memory, opener);
  if (!stable && state.time < (COMMIT_LATEST_BY[chosen] ?? COMMIT_LATEST)) return opener;
  // 넘어갈 때는 자기 빌드 순서를 처음부터 다시 보되, 이미 가진 건물·끝낸 연구는 한 것으로 친다(게이트웨이를 또 짓지 않게).
  memory.committedAt = state.time;
  memory.done = [];
  memory.built = [];
  markOwnedSteps(state, side, buildOrder(state, side, chosen), memory);
  return chosen;
}

/** 빌드 순서에서 이미 해 둔 단계를 끝낸 것으로 표시한다: 같은 건물은 순서에 나온 횟수만큼 가졌으면, 연구는 끝났거나 하는 중이면, 확장은 앞마당이 있으면. */
function markOwnedSteps(state, side, order, memory) {
  const record = state.sides[side];
  const seen = {};
  order.forEach((step, index) => {
    let owned = false;
    if (step.build === "expand") owned = Boolean(stwNexus(state, side, "natural"));
    else if (step.build) {
      seen[step.build] = (seen[step.build] ?? 0) + 1;
      owned = stwOwnBuildings(state, side, step.build).length >= seen[step.build];
    } else if (step.research) owned = Boolean(record.research[step.research]);
    if (owned) {
      memory.done.push(index);
      if (step.build) memory.built.push(index);
    }
  });
}

/**
 * 병력이 안전한지: 지금 싸울 수 있는 병력의 힘이 최근 본 가장 큰 적 병력의 80%(최소 질럿 1.5기쯤) 이상.
 * 안전할 때만 생산을 멈추고 테크·확장 자원을 모은다. 병력이 얇은데 생산을 멈추면 첫 웨이브에 무너지고, 그 뒤로는 새 유닛이 나오는 대로 잡힌다.
 */
function armySafe(state, side, memory, persona) {
  const army = stwArmy(state, side);
  const discount = persona !== "ling";
  const own = armyPower(army.fighters, 0, discount) + armyPower(army.attackers, 0, discount);
  return own >= Math.max(seenFoePower(state, side, memory) * 0.8, 70);
}

export function stwAiThink(state, side) {
  const supervised = Boolean(state.supervise) && side === "player";
  if (!supervised) return aiThink(state, side);
  const memory = (state.sides[side].ai ??= { nextThink: 0, step: 0, wave: 0, attacking: false, waveStart: 0 });
  if (state.time < memory.nextThink) return;
  supervisePersona(state, side, memory);
  aiThink(state, side);
  superviseProduction(state, side, memory);
  superviseEconomy(state, side, memory);
}

/** 감독 경기의 지시(내 진영만). 일반 경기·상대 진영은 null. */
function directivesOf(state, side) {
  return state.supervise && side === "player" ? state.sides[side].directives ?? null : null;
}

/** AI 의도 줄: 감독 경기의 내 진영만, 지금 무엇을 하려는지(왜 기다리는지·왜 물러났는지) 한 줄로 남긴다. */
function intent(state, side, text) {
  if (state.supervise && side === "player") state.sides[side].intent = { text, at: state.time };
}

/** 운영 성향별 출격 규모 배율과 시야 판단 철수 기준(우리 < 적 × 이 값이면 물러난다). */
const POSTURE = {
  aggressive: { size: 0.75, sight: 0.45 },
  balanced: { size: 1, sight: SIGHT_RETREAT },
  defensive: { size: 1.3, sight: 0.8 },
};

/**
 * 감독이 전략을 바꿨으면(record.persona가 달라졌으면) 새 빌드 순서를 처음부터 다시 보되, 이미 가진 건물·끝낸 연구는 한 것으로 친다.
 * 출격 차례(wave)는 이어 간다.
 */
function supervisePersona(state, side, memory) {
  const record = state.sides[side];
  if (memory.personaSeen !== undefined && memory.personaSeen !== record.persona) {
    memory.done = [];
    memory.built = [];
    memory.step = 0;
    delete memory.committedAt;
    markOwnedSteps(state, side, buildOrder(state, side, record.persona), memory);
  }
  memory.personaSeen = record.persona;
}

/** 이 유닛을 지금 뽑을 수 있는지(생산 건물·필요 건물·필요 연구가 모두 끝났는지). */
function unitReady(state, side, type) {
  const def = STW_UNITS[type];
  return stwHas(state, side, def.from) && (!def.requires || stwHas(state, side, def.requires)) && (!def.requiresResearch || stwResearchDone(state, side, def.requiresResearch));
}

/** 건물 하나를 갖추기 위한 다음 단계: 이미 있으면 null(짓는 중이면 기다림), 없으면 선행 건물·연구부터. */
function buildingStep(state, side, type) {
  if (stwOwnBuildings(state, side, type).length) return stwHas(state, side, type) ? null : { wait: type };
  const def = STW_BUILDINGS[type];
  const before = (def.requires && buildingStep(state, side, def.requires)) || (def.requiresResearch && researchStep(state, side, def.requiresResearch));
  return before || { build: type };
}

/** 연구 하나를 끝내기 위한 다음 단계(연구하는 건물과 선행 연구·건물부터). */
function researchStep(state, side, id) {
  const status = state.sides[side].research[id];
  if (status === "done") return null;
  if (status) return { wait: id };
  const def = STW_RESEARCH[id];
  const at = buildingStep(state, side, def.at);
  if (at) return at;
  for (const need of def.requires ?? []) {
    const step = STW_RESEARCH[need] ? researchStep(state, side, need) : STW_BUILDINGS[need] ? buildingStep(state, side, need) : null;
    if (step) return step;
  }
  return { research: id };
}

/** 유닛을 뽑을 수 있게 되기까지 다음 단계(생산 건물 → 필요 건물 → 필요 연구). 이미 뽑을 수 있으면 null. */
function techStep(state, side, type) {
  const def = STW_UNITS[type];
  for (const building of [def.from, def.requires]) {
    if (!building || !STW_BUILDINGS[building]) continue;
    const step = buildingStep(state, side, building);
    if (step) return step;
  }
  return def.requiresResearch ? researchStep(state, side, def.requiresResearch) : null;
}

/**
 * 가스가 넘치고 광물이 모자라면 가스 일꾼을 줄인다(가스 건물 하나 몫, 아주 많이 쌓이면 0). 가스가 모자라지면 다시 채운다.
 * 리포트 경기(저그 뮤탈 저글링 대 프로토스): 본진 하나 일꾼 22기에 가스 건물 둘을 꽉 채워 광물은 0~70인데 가스만 700 쌓였다.
 */
function balanceGas(state, side) {
  const record = state.sides[side];
  if (record.gas >= GAS_FLOOD * 2 && record.minerals < GAS_FLOOD_MINERALS) record.gasWorkers = 0;
  else if (record.gas >= GAS_FLOOD && record.minerals < GAS_FLOOD_MINERALS) record.gasWorkers = Math.min(record.gasWorkers ?? Infinity, STW_ECONOMY.probesPerGas);
  else if (record.gas < GAS_REFILL) delete record.gasWorkers;
}
/** 가스가 이만큼 쌓이고 광물이 GAS_FLOOD_MINERALS보다 적으면 가스 일꾼을 줄이고, GAS_REFILL 아래로 내려가면 다시 채운다. */
const GAS_FLOOD = 400;
const GAS_FLOOD_MINERALS = 150;
const GAS_REFILL = 200;

/** 프로토스를 상대로도 앞마당을 서두르는 저그 운영. */
const FAST_NATURAL_VS_PROTOSS = new Set(["hive"]);

/** 주력 구성의 테크 값을 모으느라 생산을 멈추려면 있어야 하는 전투 유닛 인구. */
const MIX_GUARD_SUPPLY = 8;

/** 테크 우선일 때 올리는 공격력·방어력 업그레이드(종족별, 앞에서부터). */
const UPGRADES = {
  protoss: ["weapons1", "armor1", "shields1", "weapons2"],
  terran: ["infWeapons1", "infArmor1", "infWeapons2"],
  zerg: ["zMissile1", "zMelee1", "zCarapace1", "zMissile2", "zMelee2"],
};

/** 생산 건물 라인을 모두 멈춘다(기지가 공격받는 동안은 멈추지 않는다). */
function pauseProduction(state, side) {
  for (const building of state.buildings) {
    if (building.side === side && STW_PRODUCERS.includes(building.type) && building.line) stwCommand(state, side, { type: "line", buildingId: building.id, unit: null });
  }
}

/** 본진·앞마당 16칸 안에 적 전투 유닛이 3기 이상 있는지. */
function basesRaided(state, side) {
  const bases = ["main", "natural"].map((base) => stwNexus(state, side, base)).filter(Boolean);
  return state.units.filter((unit) => unit.side !== side && unit.hp > 0 && STW_UNITS[unit.type].damage && !STW_UNITS[unit.type].worker
    && bases.some((nexus) => Math.hypot(unit.x - nexus.x, unit.y - nexus.y) < 16)).length >= 3;
}

/**
 * 감독의 경제 지시(감독 경기의 내 진영). AI가 생산 라인을 건 뒤에 덮어쓴다.
 * - 확장 서둘러(expandAt): 앞마당을 바로 짓고, 광물이 모자라면 다 모일 때까지 생산을 멈춘다. 앞마당이 서면(짓기 시작하면) 지시를 마친다.
 * - 테크 우선: AI가 다음 건물·연구에 아껴 둔 자원(memory.reserve)이 모자라면 생산을 멈추고, 공격력·방어력 업그레이드를 선행 건물부터 올린다.
 * - 병력 우선: AI가 자원을 모으느라 멈춘 생산 건물을 다시 돌린다(지난번에 건 유닛, 없으면 그 건물에서 뽑을 수 있는 첫 유닛).
 * 기지가 공격받는 동안에는 생산을 멈추지 않는다.
 */
function superviseEconomy(state, side, memory) {
  const record = state.sides[side];
  const directives = record.directives;
  if (!directives) return;
  const raided = basesRaided(state, side);
  memory.lastLines ??= {};
  if (directives.expandAt !== undefined) {
    if (stwNexus(state, side, "natural")) {
      delete directives.expandAt;
      intent(state, side, "앞마당 확장을 시작했습니다");
    } else {
      const result = stwCommand(state, side, { type: "build", building: "expand" });
      if (result.ok) {
        delete directives.expandAt;
        intent(state, side, "앞마당 확장을 시작했습니다");
      } else if (/광물|자원|부족/.test(result.reason ?? "")) {
        if (!raided) pauseProduction(state, side);
        intent(state, side, `앞마당 확장 광물을 모으는 중 · ${Math.floor(record.minerals)}/${STW_BUILDINGS[STW_RACES[record.race].base].minerals}`);
        return;
      } else {
        // 앞마당에 적이 있는 것처럼 잠깐 막힌 경우는 지시를 남겨 두고 이유만 보여 준다.
        intent(state, side, `앞마당을 아직 지을 수 없습니다 · ${result.reason ?? ""}`);
      }
    }
  }
  if (directives.economy === "tech") {
    const step = (UPGRADES[record.race] ?? []).map((id) => researchStep(state, side, id)).find((item) => item && !item.wait);
    if (step?.build) stwCommand(state, side, { type: "build", building: step.build });
    else if (step?.research) stwCommand(state, side, { type: "research", research: step.research });
    const saved = memory.reserve ?? { minerals: 0, gas: 0 };
    if (!raided && (record.minerals < saved.minerals || record.gas < saved.gas)) pauseProduction(state, side);
  } else if (directives.economy === "army") {
    for (const building of state.buildings) {
      if (building.side !== side || !STW_PRODUCERS.includes(building.type) || !stwDone(building)) continue;
      if (building.line) {
        memory.lastLines[building.id] = building.line;
        continue;
      }
      // 주력 구성이 일부러 쉬게 한 건물은 그대로 둔다(구성에 없는 유닛만 뽑을 수 있는 건물).
      if (directives.mix?.length) continue;
      const unit = memory.lastLines[building.id] ?? STW_PRODUCER_UNITS[building.type]?.find((type) => unitReady(state, side, type) && !STW_UNITS[type].transport && !STW_UNITS[type].detector);
      if (unit) stwCommand(state, side, { type: "line", buildingId: building.id, unit });
    }
  }
}

/** 공중을 칠 수 있는 유닛인지. */
function hitsAir(type) {
  const def = STW_UNITS[type];
  return Boolean(def?.damage) && (def.targets === "air" || def.targets === "both");
}

/**
 * 감독의 주력 구성(directives.mix)대로 생산 라인을 다시 건다(AI가 성향대로 건 라인 위에 덮어쓴다).
 * - 생산 건물마다, 그 건물에서 뽑을 수 있는 구성 유닛 가운데 목표 비중(주력 3·보조 2·소량 1)보다 가장 모자란 것을 건다. 인구로 센다.
 * - 아직 못 뽑는 구성 유닛은 필요한 건물·연구를 하나씩 올린다(techStep).
 * - 구성 유닛을 뽑지 못하는 생산 건물은 쉰다(자원을 구성 유닛과 테크에 모은다). 구성 유닛이 하나도 준비되지 않았으면 AI의 라인을 그대로 둔다.
 * - AI 보정 허용(correct)이면 위급할 때 AI가 건 탐지·대공 유닛 라인과, 경계 중의 다른 생산 건물 라인은 남긴다.
 */
function superviseProduction(state, side, memory) {
  const record = state.sides[side];
  const directives = record.directives;
  const mix = directives?.mix ?? [];
  if (!mix.length) {
    record.mixStatus = null;
    memory.mixSave = null;
    return;
  }
  const missing = mix.filter((item) => !unitReady(state, side, item.type));
  const waiting = [];
  // 아껴 둘 자원: 아직 못 뽑는 구성 유닛의 다음 테크(건물·연구) 값. 모자라면 구성 유닛 생산을 잠시 멈춘다
  // (캐리어 주력 + 드라군 보조에서 드라군이 광물·가스를 다 써 플릿 비컨을 9분 넘게 못 지었다).
  let saving = null;
  for (const item of missing) {
    const step = techStep(state, side, item.type);
    if (!step) continue;
    const cost = step.build ? STW_BUILDINGS[step.build] : step.research ? STW_RESEARCH[step.research] : null;
    if (cost && !saving && (record.minerals < cost.minerals || record.gas < (cost.gas ?? 0))) saving = { name: cost.name, minerals: cost.minerals, gas: cost.gas ?? 0 };
    if (step.build) {
      stwCommand(state, side, { type: "build", building: step.build });
      waiting.push(`${STW_UNITS[item.type].name}: ${STW_BUILDINGS[step.build].name} 건설`);
    } else if (step.research) {
      stwCommand(state, side, { type: "research", research: step.research });
      waiting.push(`${STW_UNITS[item.type].name}: ${STW_RESEARCH[step.research].name} 연구`);
    } else {
      waiting.push(`${STW_UNITS[item.type].name}: ${STW_BUILDINGS[step.wait]?.name ?? STW_RESEARCH[step.wait]?.name} 기다림`);
    }
  }
  record.mixStatus = waiting.length ? waiting : null;
  // 가스를 쓰는 구성 유닛이 있으면 가스 건물을 빈 간헐천마다 짓는다(AI 성향의 빌드가 가스 건물 하나로 버티는 경우).
  const refinery = STW_RACES[record.race].refinery;
  // 가스가 실제로 모자랄 때만(구성 유닛 하나 값에 못 미칠 때) 짓는다. 처음부터 지으면 일꾼이 가스로 빠져 첫 생산 건물이 늦었다
  // (드라군 주력이 1분 20초에 가스 건물 둘을 지어 게이트웨이가 3분 10초로 밀리고 가스만 1,100 넘게 쌓였다: 16판 14승 → 4승).
  const gasCost = Math.max(0, ...mix.map((item) => STW_UNITS[item.type].gas));
  if (gasCost > 0 && record.gas < gasCost && state.time >= 240 && refinery && record.minerals >= STW_BUILDINGS[refinery].minerals + 50 && stwBuildCheck(state, side, refinery).ok) {
    stwCommand(state, side, { type: "build", building: refinery });
  }
  if (saving) record.mixStatus = [...(record.mixStatus ?? []), `${saving.name} 자원을 모으는 중`];
  // 테크는 한 번만 사면 되므로 구성 유닛 생산보다 먼저다: 모을 동안은 구성 유닛 생산을 모두 쉰다(히드라 주력이 광물을 다 써 럴커 변태를 5분 넘게 못 했다).
  // 테크 값을 모으는 동안은 생산을 모두 멈추고(AI가 건 라인까지) 빌드 순서의 다른 지출도 기다리게 한다. 기지가 공격받으면 멈추지 않는다.
  // AI 라인을 그대로 두면 탱크 주력에서 배럭이 해병·메딕·파이어뱃을 계속 뽑아 팩토리·머신 샵을 10분 동안 못 지었다.
  // 다만 지킬 병력(전투 유닛 인구 MIX_GUARD_SUPPLY 이상)이 없으면 멈추지 않는다: 처음부터 멈추면 탱크 주력이 5분까지 한 기도 없었다.
  const guardSupply = state.units.filter((unit) => unit.side === side && unit.hp > 0 && STW_UNITS[unit.type].damage && !STW_UNITS[unit.type].worker).reduce((sum, unit) => sum + (STW_UNITS[unit.type].supply || 0.5), 0);
  if (saving && guardSupply >= MIX_GUARD_SUPPLY && !basesRaided(state, side)) {
    pauseProduction(state, side);
    memory.mixSave = { minerals: saving.minerals, gas: saving.gas };
    return;
  }
  const available = mix.filter((item) => unitReady(state, side, item.type));
  if (!available.length) {
    memory.mixSave = null;
    return;
  }
  const supplyOf = (type) => STW_UNITS[type].supply || 0.5;
  const share = {};
  for (const item of mix) share[item.type] = 0;
  for (const unit of state.units) if (unit.side === side && unit.hp > 0 && share[unit.type] !== undefined) share[unit.type] += supplyOf(unit.type);
  const totalWeight = mix.reduce((sum, item) => sum + item.weight, 0);
  const deficit = (item) => share[item.type] / (item.weight / totalWeight);
  // 가장 모자란 구성 유닛을 지금 살 수 없으면, 그보다 비중이 낮은 구성 유닛은 잠시 쉰다(싼 유닛이 자원을 먼저 가져가
  // 캐리어 주력이 플릿 비컨을 갖추고도 한 기도 못 나왔다).
  const neediest = available.reduce((best, item) => (deficit(item) < deficit(best) ? item : best), available[0]);
  const unitCost = STW_UNITS[neediest.type];
  // 가스가 모자라서 못 사는 것이면 광물로 다른 유닛을 뽑아도 늦어지지 않으므로 쉬지 않는다(드라군 주력 + 질럿 보조에서
  // 가스를 기다리는 동안 질럿까지 멈춰 저글링·히드라 러시에 5~6분에 무너졌다: 16판 14승 → 4승).
  const short = record.minerals < unitCost.minerals && record.gas >= unitCost.gas;
  // 목표 비중을 넉넉히 넘긴 구성 유닛도 쉰다(배럭 셋이 해병만 뽑아 탱크 주력 구성이 해병 47 : 탱크 4가 되었다).
  const counted = Object.values(share).reduce((sum, value) => sum + value, 0);
  const over = (item) => counted >= 10 && deficit(item) > Math.max(1, deficit(neediest)) * 1.5;
  const paused = (item) => item !== neediest && ((short && item.weight < neediest.weight) || over(item));
  memory.mixSave = short && neediest.weight >= Math.max(...available.map((item) => item.weight)) ? { minerals: unitCost.minerals, gas: unitCost.gas } : null;
  // 광물이 남는데 가장 모자란 구성 유닛의 생산 건물이 적으면 하나 더 짓는다(셋까지, 해처리는 AI의 확장 규칙에 맡긴다).
  const producer = STW_UNITS[neediest.type].from;
  if (record.minerals >= 400 && producer !== "hatchery" && stwOwnBuildings(state, side, producer).length < 3 && stwBuildCheck(state, side, producer).ok) {
    stwCommand(state, side, { type: "build", building: producer });
  }
  // AI 보정: 적 공중이 많은데 구성에 대공이 없거나, 숨은 적을 봤는데 탐지 유닛이 없으면 AI가 건 그 유닛 라인은 남긴다.
  const correct = directives.correct !== false;
  const airEmergency = correct && airThreat(state, side) > 0.3 && !mix.some((item) => hitsAir(item.type));
  const hasDetector = state.units.some((unit) => unit.side === side && STW_UNITS[unit.type].detector && unit.type !== "overlord");
  const cloakEmergency = correct && record.sawCloakAt !== undefined && state.time - record.sawCloakAt < 150 && record.race !== "zerg" && !hasDetector;
  // 기지가 공격받는 동안(적 전투 유닛 3기 이상이 본진·앞마당 16칸 안)에는 구성에 없는 유닛을 뽑는 생산 건물도 AI 라인대로 돌린다.
  const bases = ["main", "natural"].map((base) => stwNexus(state, side, base)).filter(Boolean);
  const raided = correct && state.units.filter((unit) => unit.side !== side && unit.hp > 0 && STW_UNITS[unit.type].damage && !STW_UNITS[unit.type].worker
    && bases.some((nexus) => Math.hypot(unit.x - nexus.x, unit.y - nexus.y) < 16)).length >= 3;
  let kept = null;
  const producers = state.buildings.filter((building) => building.side === side && STW_PRODUCERS.includes(building.type) && stwDone(building)).sort((a, b) => a.id - b.id);
  for (const building of producers) {
    const aiLine = building.line;
    if (aiLine && ((airEmergency && hitsAir(aiLine)) || (cloakEmergency && STW_UNITS[aiLine].detector))) {
      kept = aiLine;
      continue;
    }
    const options = available.filter((item) => STW_PRODUCER_UNITS[building.type]?.includes(item.type) && !paused(item));
    if (!options.length) {
      if (raided && aiLine) continue;
      if (aiLine) stwCommand(state, side, { type: "line", buildingId: building.id, unit: null });
      continue;
    }
    const pick = options.reduce((best, item) => (deficit(item) < deficit(best) ? item : best), options[0]);
    share[pick.type] += supplyOf(pick.type);
    if (building.line !== pick.type) stwCommand(state, side, { type: "line", buildingId: building.id, unit: pick.type });
  }
  if (kept && state.time - (memory.correctNoteAt ?? -999) > 30) {
    memory.correctNoteAt = state.time;
    const reason = airEmergency && hitsAir(kept) ? "적 공중이 많은데 구성에 대공이 없어" : "숨은 적을 봤는데 탐지 유닛이 없어";
    state.log.push({ id: state.nextId++, time: state.time, side, text: `AI 보정: ${reason} ${withKoreanObject(STW_UNITS[kept].name)} 섞습니다.`, tone: "warn" });
    if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
  }
}

function aiThink(state, side) {
  const record = state.sides[side];
  const settings = STW_DIFFICULTIES[state.difficulty];
  record.ai ??= { nextThink: 0, step: 0, wave: 0, attacking: false, waveStart: 0 };
  const memory = record.ai;
  if (state.time < memory.nextThink) return;
  memory.nextThink = state.time + settings.thinkEvery;
  const race = STW_RACES[record.race ?? "protoss"];
  // 감독 경기의 내 진영은 AI가 스스로 전략을 바꾸지 않는다(전략은 감독이 정한다).
  const supervised = Boolean(state.supervise) && side === "player";
  if (!supervised) switchStrategy(state, side, memory);

  // 0. 정찰과 위협 판단: 일꾼 1기를 두 번 정찰 보내고, 이른 러시 조짐이나 침입을 보면 경계 태세로 들어간다.
  // 2분에 첫 정찰(상대 두 번째 생산 건물이 설 무렵 도착), 3분 30초에 두 번째 정찰.
  if (!memory.scouted && state.time >= 120 && record.probes >= 7 && stwCommand(state, side, { type: "scout" }).ok) memory.scouted = true;
  if (memory.scouted && !memory.scouted2 && state.time >= 210 && record.probes >= 8 && stwCommand(state, side, { type: "scout" }).ok) memory.scouted2 = true;
  if (settings.master && !supervised) readOpponent(state, side, record, memory);
  // 정찰 대응 모드: 정찰은 평소의 두 번(2분·3분 30초)만 보내고, 그 뒤로는 병력이 본 것으로 읽는다.
  // 5분 30초·7분 30초·9분 30초에 일꾼을 더 보내 봤더니 읽는 판 수는 그대로인데, 전략을 갈아타지 않은 판의 승률이
  // 같은 시드의 전략 고정 경기보다 51% → 44%로 떨어졌다(일꾼 3기 값). 빼면 52% → 52%로 같다.
  const reactive = Boolean(state.scoutReact?.includes(side));
  const alert = assessThreat(state, side, memory);
  const visibleFoes = trackFoe(state, side, memory);
  if (reactive && !supervised) reactToScout(state, side, record, memory, visibleFoes);
  // 지금 따르는 성향: 프로토스·저그의 테크 성향은 수비가 안정될 때까지 기본 빌드(드라군·히드라 운영)로 시작한다.
  // chosen: 고른 성향 그대로(빌드 순서·테크 단계·폭탄 드랍 규칙). persona: 그 밖의 판단에 쓰는 성향(셔틀 폭탄 드랍은 바탕 성향을 따른다).
  const chosen = openingPersona(state, side, memory, race, alert);
  const shuttleBomb = CARRIER_BOMB[chosen] ?? null;
  const persona = shuttleBomb?.base ?? chosen;
  // 하이템플러 운영: 아카이브를 짓기 시작했는데 스톰 연구를 아직 시작하지 못한 동안(다른 연구와 템플러 생산을 미룬다).
  const stormPending = persona === "templar" && stwOwnBuildings(state, side, "archives").length > 0 && !record.research.storm;
  // 리포트용 기록: 경계 상태로 보낸 시간과 처음 경계에 들어간 시각(판단에는 쓰지 않는다).
  if (alert) {
    memory.alertSeconds = Math.round(((memory.alertSeconds ?? 0) + settings.thinkEvery) * 10) / 10;
    memory.alertFirst ??= state.time;
  }
  const scoutingNow = state.units.filter((unit) => unit.side === side && unit.group === "scout").length;

  // 다음 건물·연구에 필요한 자원만 아껴 둔다(모자란 쪽만). 생산 건물이 유닛을 멈추고 기다리는 것은
  // 확장·인구·경계 중 방어 건물처럼 늦으면 크게 손해인 것(hard)뿐이고, 연구·테크 건물은 남는 자원으로만 한다.
  // expand: 확장이 30초 넘게 자원 부족으로 막혀 있으면 첫 생산 건물만 남기고 모두 멈춰 확장부터 한다(경계가 길어지면 경제가 영영 멈추던 문제).
  // safe: 병력이 안전한 동안만 생산 건물을 멈춰 가며 자원을 모은다(armySafe). 생산 라인 규칙이 함께 본다.
  const safe = armySafe(state, side, memory, persona);
  const reserve = { minerals: 0, gas: 0, hard: 0, expand: false, safe, macro: false, macroPressured: false };
  const save = (minerals, gas, hard = false) => {
    if (record.minerals < minerals) {
      reserve.minerals = Math.max(reserve.minerals, minerals);
      if (hard) reserve.hard = Math.max(reserve.hard, minerals);
    }
    if (record.gas < gas) reserve.gas = Math.max(reserve.gas, gas);
  };
  // 감독의 확장 서둘러: 앞마당을 먼저 짓고, 광물이 모자라면 다른 지출(건물·생산)보다 앞서 모은다(일꾼은 계속 뽑는다).
  // 저그는 테란을 상대로 처음부터 앞마당을 서두른다(빌드 순서와 상관없이, 5분 전까지): 앞마당 광물이 모일 때까지 다른 건물·연구를 미룬다.
  // 바이오닉이 저그를 이기던 큰 원인은 늦은 확장이었다. 히드라 운영은 빌드 순서의 확장(5분)이 경계 규칙(6분 전 확장 금지)에 막혀
  // 앞마당이 6분 50초에 서고 드론이 8분까지 22기(해처리 하나의 상한)에 묶였다. 2분 6초에 앞마당을 지으면 5분에 드론 35기다.
  // 저그 여덟 운영 × 테란 넷 × 4판(어려움): 10승 → 60승(히드라 1 → 9, 럴커 0 → 13, 뮤탈 4 → 11, 울트라 2 → 9, 하이브 0 → 5,
  // 빠른 저글링 1 → 5, 혼합 폭탄 드랍 0 → 6, 저글링 물량 2 → 2).
  balanceGas(state, side);
  // 프로토스를 상대로는 두 표본(저그 운영 × 프로토스 넷 × 4판, 그리고 28판 표본의 프로토스 14판)에서 모두 나아진 운영만:
  // 하이브 0 → 5, 1 → 7. 럴커(0 → 3, 0 → 5)는 이기는 판은 늘지만 레어가 6분, 첫 럴커가 9분으로 밀려 "레어·럴커를 서두른다"는
  // 성향이 사라지므로 넣지 않는다. 뮤탈(3 → 5, 2 → 1)과 저글링 폭탄 드랍(7 → 12, 8 → 6)은 엇갈렸고,
  // 히드라 9 → 5, 울트라 10 → 3, 혼합 폭탄 드랍 8 → 3, 빠른 저글링 3 → 0, 히드라 폭탄 드랍 8 → 5는 질럿 러시에 무너져 빌드 순서대로 둔다.
  const foeRace = state.sides[stwOpponent(side)].race;
  const fastNatural = race.id === "zerg" && (foeRace === "terran" || (foeRace === "protoss" && FAST_NATURAL_VS_PROTOSS.has(persona))) && state.time < 300;
  const expandOrder = ((supervised && record.directives?.expandAt !== undefined) || fastNatural) && !stwNexus(state, side, "natural");
  // 주력 구성: 가장 모자란 구성 유닛을 광물이 모자라 못 사면 그 값을 먼저 모은다(빌드 순서의 건물·연구도 기다린다).
  // 캐리어 주력이 플릿 비컨을 갖추고도 광물이 파일런·캐논으로 나가 3분 넘게 한 기도 못 나왔다.
  if (supervised && memory.mixSave) save(memory.mixSave.minerals, memory.mixSave.gas, true);
  if (expandOrder) {
    const result = stwCommand(state, side, { type: "build", building: "expand" });
    if (!result.ok && /광물/.test(result.reason ?? "")) {
      save(STW_BUILDINGS[race.base].minerals, 0, true);
      reserve.expand = true;
    }
  }
  // 저그 운영 전환: 저글링 공격이 방어 건물(캐논·벙커·성큰)을 낀 수비에 막히면 4분 동안 앞마당 확장과 드론을 서두른다(macroUntil).
  // 수비적인 상대(앞마당 캐논 빌드)에게 저글링을 거듭 던지는 대신 경제를 따라가 큰 병력으로 친다. 기지가 하나면 드론 상한이 22라 확장이 먼저다.
  // 압박: 우리 진영에 적 전투 병력 3기 이상이 보이거나 건물이 맞은 지 90초 안.
  if (incomingWave(state, side) || state.buildings.some((building) => building.side === side && state.time - building.lastHit < 10)) memory.pressuredAt = state.time;
  const pressured = memory.pressuredAt !== undefined && state.time - memory.pressuredAt < 90;
  const macro = race.id === "zerg" && memory.macroUntil !== undefined && state.time < memory.macroUntil;
  reserve.macro = macro;
  // 운영 전환 중 역공을 받으면(앞마당 캐논 빌드의 질럿이 저그 앞마당으로 밀고 오는 경우) 성큰으로 버티며 히드라로 받는다.
  // 저글링은 질럿에게 손해라, 확장 자금을 모으다 질럿에 앞마당을 눌려 저글링 물량이 16판 모두 졌다.
  reserve.macroPressured = macro && pressured;
  // 순서: 성큰 셋이 먼저(질럿은 체력이 많아 저글링으로는 손해) → 덴 → 덴을 짓는 동안·뒤로 성큰을 여섯까지.
  if (reserve.macroPressured) {
    let waiting = ensureDefense(state, side, race, 3);
    if (!waiting && !stwOwnBuildings(state, side, "den").length && stwHas(state, side, "pool")) {
      const result = stwCommand(state, side, { type: "build", building: "den" });
      if (!result.ok && /부족/.test(result.reason ?? "")) waiting = STW_BUILDINGS.den;
    }
    if (!waiting) waiting = ensureDefense(state, side, race, 6);
    if (waiting) save(waiting.minerals, waiting.gas, true);
  }
  if (macro && !stwNexus(state, side, "natural")) {
    const result = stwCommand(state, side, { type: "build", building: "expand" });
    if (!result.ok && /광물/.test(result.reason ?? "")) {
      save(STW_BUILDINGS[race.base].minerals, 0, true);
      reserve.expand = true;
    }
  }
  // 경계 중에는 방어 건물이 가장 먼저다: 못 지으면 그 비용을 아껴 둔다(병력이 3기 미만일 때만 생산이 이를 무시한다).
  // 순서: 방어 건물 하나(프로토스는 포지부터) → 생산 건물 셋 → 방어 건물 둘(저그는 셋).
  // 앞마당 캐논 빌드(빌드 순서에 앞마당 캐논 단계가 있는 프로토스 성향): 경계 중에도 포지 → 앞마당 → 캐논 셋으로 받는다.
  // 경계의 기본 대응(본진 캐논 하나 + 게이트웨이 셋, 확장은 6분 뒤)을 그대로 쓰면 바이오(배럭 셋)를 볼 때마다 확장이 7분으로 밀렸다.
  const ffe = race.id === "protoss" && buildOrder(state, side, chosen).some((step) => step.natural);
  // 실제로 압박을 받으면(우리 진영에 적 전투 병력 3기 이상, 또는 건물이 맞음) 예전 경계 대응(본진 캐논 + 게이트웨이 셋)으로 돌아간다.
  // 2분 40초부터 질럿을 밀어 오는 상대에게 앞마당·캐논 셋을 고집하면 7분 전에 무너졌다.
  const ffeOpening = ffe && alert && !pressured && state.time < 420 && stwOwnBuildings(state, side, "cannon").length < 3;
  if (alert && !ffeOpening) {
    const producersNow = race.producers.reduce((sum, type) => sum + stwOwnBuildings(state, side, type).length, 0);
    const alertProducer = alertProducerFor(state, side, race, persona);
    let waiting = ensureDefense(state, side, race, 1);
    if (!waiting && producersNow < 3) {
      const result = stwCommand(state, side, { type: "build", building: alertProducer });
      if (!result.ok && /부족/.test(result.reason ?? "")) waiting = STW_BUILDINGS[alertProducer];
    }
    // 캐논은 포지까지 450이라 하나로 그치고, 벙커 둘, 성큰 셋.
    if (!waiting && producersNow >= 3) waiting = ensureDefense(state, side, race, race.id === "protoss" ? 1 : race.id === "terran" ? 2 : 3);
    if (waiting) save(waiting.minerals, waiting.gas, true);
  }
  // 0. 대표 유닛 몫: 성향의 대표 유닛(하이템플러·리버·탱크·캐리어·배틀크루저·울트라·럴커·디파일러·가디언)을 만들 수 있으면
  // 연구·다른 가스 유닛보다 먼저 그 가스를 늘 남겨 둔다. 예전에는 가스가 모자랄 때만 아껴, 가스가 차는 대로 연구가 먼저 가져가
  // 울트라 동굴을 7분 30초에 올리고도 15분까지 울트라가 0기, 팩토리를 4분에 올린 탱크 바이오가 10분까지 탱크 1기였다.
  const signature = signatureUnit(state, side, persona);
  if (signature) {
    save(STW_UNITS[signature].minerals, 0);
    reserve.gas = Math.max(reserve.gas, STW_UNITS[signature].gas);
    reserve.signature = signature;
  }
  // 대표 유닛 자신은 제 몫을 아낀 가스까지 써도 된다.
  const gasReserveFor = (unit) => (unit && unit === reserve.signature ? Math.max(0, reserve.gas - STW_UNITS[unit].gas) : reserve.gas);
  reserve.gasFor = gasReserveFor;
  // 0-0. 가스가 400 넘게 쌓였는데 성향의 핵심 테크 건물(TECH_STEPS 중 건물)이 아직 없으면, 적이 밀고 오는 중이 아닌 한
  // 광물을 그 건물에 먼저 쓴다(생산을 멈춰서라도). 가스를 올린 뒤 캐리어 함대가 가스 1,000을 쌓아 두고 광물을 드라군에 다 써
  // 스타게이트 8분, 비컨 11분이었다(테란·저그 상대 캐리어 0기).
  const techBuildings = (techSteps(state, chosen) ?? []).filter((id) => STW_BUILDINGS[id]);
  // 앞마당이 서기 전(7분 전)에는 하지 않는다: 확장보다 테크 건물을 먼저 사면 로보 운영이 저글링 상대로 7분까지 본진 하나에 묶였다.
  // 럴커 저글링은 덴(100/50)이 전부라 성큰 둘이 서 있으면 가스 100부터, 압박을 받는 중에도 올린다. 질럿 러시에 저글링만 88기를 뽑으며
  // 덴 7분 20초, 레어 9분이었다(가스 750이 쌓였다).
  const lurkerTech = persona === "lurker" && stwOwnBuildings(state, side, "sunken").length >= 2;
  if (techBuildings.length && (lurkerTech ? record.gas >= 100 : record.gas >= 400 && !incomingWave(state, side) && (stwNexus(state, side, "natural") || state.time > 420))) {
    const nextTech = techBuildings.find((id) => !stwOwnBuildings(state, side, id).length);
    if (nextTech) {
      const check = stwBuildCheck(state, side, nextTech);
      if (check.ok) stwCommand(state, side, { type: "build", building: nextTech });
      else if (/광물/.test(check.reason ?? "")) save(STW_BUILDINGS[nextTech].minerals, 0, true);
    }
  }
  // 0-0-1. 핵심 연구(KEY_RESEARCH): 연구할 건물이 섰는데 아직 안 했으면, 적이 밀고 오는 중이 아닌 한 그 비용을 반드시 아낀다.
  // 고스트 특수전이 사이언스 퍼실리티를 7분에 올리고도 해병에 광물을 다 써 11분까지 락다운(200/200)을 시작하지 못했다.
  // 럴커 저글링의 레어 변태는 덴이 선 뒤부터 핵심 연구로 친다(그 전에는 빌드 순서의 3분 20초를 따른다).
  const keyResearch = persona === "lurker" && stwHas(state, side, "den") ? ["lair", ...KEY_RESEARCH.lurker] : KEY_RESEARCH[persona] ?? [];
  for (const id of keyResearch) {
    if (record.research[id]) continue;
    const check = stwResearchCheck(state, side, id);
    if (check.ok) stwCommand(state, side, { type: "research", research: id });
    else if (/부족/.test(check.reason ?? "") && (lurkerTech || !incomingWave(state, side))) save(STW_RESEARCH[id].minerals, STW_RESEARCH[id].gas, true);
    break;
  }
  // 0-1. 테크 성향은 일꾼이 18기를 넘으면 남은 간헐천에 가스 건물을 더 짓는다(본진 둘 + 앞마당 하나). 가스 일꾼 3~6기로는
  // 대표 유닛과 연구를 함께 댈 수 없었다.
  if (GAS_HUNGRY.has(persona) && state.time > 300 && record.probes >= 18 && !alert && record.minerals - reserve.minerals >= STW_BUILDINGS[race.refinery].minerals) {
    if (stwBuildCheck(state, side, race.refinery).ok) stwCommand(state, side, { type: "build", building: race.refinery });
  }

  // 1. 프로브
  const bases = ["main", "natural"].filter((base) => {
    const nexus = stwNexus(state, side, base);
    return nexus && stwDone(nexus);
  }).length;
  const gasBuildings = stwOwnBuildings(state, side, race.refinery).length;
  const early = EARLY_WORKER_CAP[persona];
  // 이른 러시 경계 중(5분 전)에는 일꾼을 더 뽑지 않고 그 돈을 방어와 병력에 쓴다.
  const probeTarget = alert && state.time < 300 ? Math.min(record.probes, 44) : Math.min(early && state.time < early.until ? early.cap : 44, bases * 16 + gasBuildings * 3);
  const queued = stwOwnBuildings(state, side, race.base).reduce((sum, nexus) => sum + nexus.queue.length, 0);
  if (record.probes + queued + scoutingNow < probeTarget && queued < 2 * bases) stwCommand(state, side, { type: "probe" });
  // 저글링 물량은 해처리마다 저글링이 50씩 쉬지 않고 광물을 먹어 드론 차례가 오지 않는다. 일꾼이 모자라면 드론 두 마리 값을 먼저 챙긴다.
  if ((persona === "ling" || persona === "lingdrop" || persona === "muta") && record.probes + queued < probeTarget) save(STW_UNITS[race.worker].minerals * 2, 0, true);

  // 1-1. 테란은 아머리가 없는 동안 건물 자리 하나를 비워 둔다(1기지 본진 20칸은 8~9분에 서플라이 디팟·생산 건물로 다 찬다).
  // 자리가 없으면 캐리어·배틀크루저가 나온 뒤 아머리를 못 지어 골리앗 없이 졌다. 인구 건물·생산 건물·빌드 순서의 건물이 마지막 칸을 쓰지 않는다.
  const keepSlot = race.id === "terran" && !stwOwnBuildings(state, side, "armory").length && stwFreeSlots(state, side) <= 1;

  // 2. 인구
  const supply = stwSupply(state, side);
  const gateways = race.producers.reduce((sum, type) => sum + stwOwnBuildings(state, side, type).length, 0);
  const pylonsBuilding = stwOwnBuildings(state, side, race.supply).filter((building) => !stwDone(building)).length;
  if (!keepSlot && supply.cap < 100 && supply.used + 3 + gateways * 2 >= supply.cap && pylonsBuilding < (supply.used > 40 ? 2 : 1)) {
    const result = stwCommand(state, side, { type: "build", building: race.supply });
    if (!result.ok && /광물/.test(result.reason ?? "")) save(STW_BUILDINGS[race.supply].minerals, 0, true);
  } else if (MASS_BOMB.personas.has(persona) && !memory.bombOff && stwResearchDone(state, side, "ventral") && !pylonsBuilding
    && stwOwnBuildings(state, side, "overlord").length + state.units.filter((unit) => unit.side === side && unit.type === "overlord").length < MASS_BOMB.min + 2) {
    // 폭탄 드랍에 쓸 오버로드: 인구가 남아도 여섯 기(+ 탐지 당번 둘)까지 한 기씩 더 짓는다.
    stwCommand(state, side, { type: "build", building: "overlord" });
  }

  // 3. 빌드 순서: 막힌 단계가 있으면 그 자원만 아껴 두고, 남는 자원으로 할 수 있는 다음 단계(최대 4개 앞)를 먼저 한다.
  const order = buildOrder(state, side, chosen);
  memory.done ??= [];
  memory.built ??= [];
  let blocked = 0;
  for (let index = 0; index < order.length && blocked < 4; index += 1) {
    const step = order[index];
    if (memory.done.includes(index)) {
      // 부서진 앞마당·생산·테크 건물은 그 단계를 되살려 다시 짓는다(한 번 끝난 단계는 다시 보지 않아, 짓던 앞마당이 부서지면
      // 끝까지 본진 하나에 일꾼 22기로 묶였다).
      if (!lostStep(state, side, order, index, memory)) continue;
      memory.done = memory.done.filter((item) => item !== index);
      memory.built = memory.built.filter((item) => item !== index);
    }
    // 상대 종족을 가리는 단계(락다운·고스트 은폐는 기계 유닛이 없는 저그 상대로 하지 않는다)는 끝난 것으로 넘긴다.
    if (step.vs && !step.vs.includes(state.sides[stwOpponent(side)].race)) {
      memory.done.push(index);
      continue;
    }
    if (step.at && state.time < step.at * STW_DIFFICULTIES[state.difficulty].waveScale) {
      blocked += 1;
      continue;
    }
    // 앞마당 캐논 단계는 앞마당 넥서스를 놓은 뒤에 짓는다(먼저 지으면 본진 앞에 서서 앞마당을 지키지 못한다).
    if (step.natural && !stwNexus(state, side, "natural")) {
      blocked += 1;
      continue;
    }
    // 경계 중에는 확장·상위 테크를 미루고 인구·생산 건물·방어 건물과 그에 필요한 가스만 짓는다.
    // 5분이 지나면 1단계 유닛 해금 건물(코어·아카데미·덴·에볼루션 챔버)을, 방어 건물 비용을 기다리는 중이 아니면 연구도 허용한다
    // (경계가 길어지면 업그레이드까지 10분씩 밀린다).
    // 6분이 지나면 확장도 허용한다(견제로 경계가 끝없이 이어지면 경제가 영영 멈춘다). 확장 비용은 바로 아끼므로 노는 생산 건물이 멈춰 돈이 모인다.
    // 가스가 150 넘게 쌓였으면 1단계 해금 건물(코어 등)은 5분 전에도 짓는다. 가스를 쓸 유닛이 없으면 쌓이기만 한다.
    const gasIdle = record.gas >= 150;
    const techStep = Boolean(techSteps(state, chosen)?.includes(step.build ?? step.research));
    // 테크 성향의 핵심 테크는 병력이 안전하면 경계 중에도 올린다(경계가 길면 대표 유닛이 영영 늦었다).
    const allowedInAlert = step.opener || (techStep && safe) || (ffeOpening && (step.build === "forge" || step.build === "expand")) || (step.research ? state.time >= 300 && !reserve.hard : step.build === "expand" ? state.time >= 360 : step.build === race.supply || race.producers.includes(step.build) || STW_BUILDINGS[step.build]?.defense || (ALERT_TECH.has(step.build) && (state.time >= 300 || gasIdle)) || (step.build === race.refinery && !stwOwnBuildings(state, side, race.refinery).length));
    if (alert && !allowedInAlert) {
      blocked += 1;
      continue;
    }
    // 감독의 확장 서둘러: 앞마당 광물이 모일 때까지 빌드 순서의 다른 건물·연구는 미룬다(인구 건물은 막히면 짓는다: 아래 인구 규칙).
    if (expandOrder && step.build !== "expand" && reserve.expand) {
      blocked += 1;
      continue;
    }
    // 인구 건물 단계는, 처음 2분 동안 이미 짓는 인구 건물이 있으면 그것으로 친다. 인구 규칙과 빌드 순서가 같은 생각에서
    // 파일런을 둘 지어 광물 100을 버렸다(이른 질럿 압박 리포트에서는 이 100이 5분 30초 패배와 버팀을 갈랐다).
    if (state.time < 120 && step.build === race.supply && stwOwnBuildings(state, side, race.supply).some((building) => !stwDone(building))) {
      memory.done.push(index);
      continue;
    }
    // 둘째 가스 건물은 일꾼이 18기는 돼야 짓는다. 13기에 둘째 가스를 지어 6기가 가스에 붙자, 광물이 모자라 코어도 질럿도 못 뽑고
    // 가스만 626 쌓인 채 질럿 압박에 5분 30초에 졌다.
    // 가스를 많이 쓰는 테크 성향(캐리어·배틀크루저·템플러·다크·로보·레이스)은 16기에 짓는다.
    if (step.build === race.refinery && race.id !== "zerg" && stwOwnBuildings(state, side, race.refinery).length >= 1 && record.probes < (techSteps(state, persona) ? 16 : 18)) {
      blocked += 1;
      continue;
    }
    if (keepSlot && step.build && step.build !== "expand" && step.build !== "armory" && !STW_BUILDINGS[step.build]?.refinery && !STW_BUILDINGS[step.build]?.defense) {
      blocked += 1;
      continue;
    }
    // 하이템플러 운영은 아카이브를 짓기 시작한 뒤로는 스톰 연구를 시작할 때까지 다른 연구를 미룬다.
    // 예전에는 아카이브가 서기 직전에 발업과 지상 공격 1단계를 먼저 연구해, 아카이브가 섰을 때 가스가 88뿐이었다.
    if (step.research && step.research !== "storm" && stormPending) {
      blocked += 1;
      continue;
    }
    const check = step.build ? stwBuildCheck(state, side, step.build) : stwResearchCheck(state, side, step.research);
    // 본진 간헐천이 다 찼고 앞마당 간헐천은 앞마당을 기다리는 가스 단계는, 막힌 단계로 세지도 끝내지도 않고 앞마당이 서면 짓는다.
    if (/앞마당 기지가 서면/.test(check.reason ?? "")) continue;
    const cost = step.build ? STW_BUILDINGS[step.build === "expand" ? race.base : step.build] : STW_RESEARCH[step.research];
    const fitsReserve = record.minerals - reserve.minerals >= cost.minerals && record.gas - reserve.gas >= cost.gas;
    if (check.ok && ((blocked === 0 && !signature) || fitsReserve)) {
      stwCommand(state, side, step.build ? { type: "build", building: step.build } : { type: "research", research: step.research });
      memory.done.push(index);
      if (step.build) memory.built.push(index);
      continue;
    }
    // 앞마당에 적이 얼쩡거려 확장을 못 하면 대기 병력을 앞마당으로 옮겨 치운다(그냥 두면 영영 확장을 못 한다).
    if (step.build === "expand") memory.clearNatural = /앞마당에 적/.test(check.reason ?? "");
    // 경계가 아닌데 확장이 앞 단계들 뒤에서 45초 넘게 광물 부족으로 밀리면 맨 앞 단계처럼 그 비용을 아낀다. 맨 앞 단계만 아끼면
    // 앞의 연구·테크가 가스나 선행 건물을 기다리는 동안 광물이 병력으로 다 나간다. 경계 중에는 아끼지 않는다: 질럿 압박을 받는
    // 메카닉이 7분 30초에 앞마당을 먹자 병력이 모자라 8판을 모두 졌다(아끼지 않으면 8판 모두 이긴다).
    if (step.build === "expand" && blocked > 0 && !alert && /광물/.test(check.reason ?? "")) {
      memory.expandWaitSince ??= state.time;
      if (state.time - memory.expandWaitSince > 45) save(cost.minerals, 0, true);
    } else if (step.build === "expand") memory.expandWaitSince = undefined;
    // "다른 연구 중"은 건물이 비면 다시 시도해야 하므로 건너뛴 것으로 치지 않는다.
    if (/이미|완료|자리|찼습니다|^연구 중$/.test(check.reason ?? "")) {
      memory.done.push(index);
      continue;
    }
    // 맨 앞 단계가 자원 부족으로 막히면 그 비용을 아껴 둔다. 확장은 바로, 나머지는 15초 넘게 기다려도 안 모이면 생산을 멈추고 모은다
    // (생산 건물이 많으면 남는 자원이 영영 생기지 않아 빌드가 멈춰 버리기 때문).
    if (blocked === 0 && /부족/.test(check.reason ?? "")) {
      if (memory.headStep !== index) {
        memory.headStep = index;
        memory.headSince = state.time;
      }
      // 프로토스·테란은 바로 아낀다(놀고 있는 생산 건물만 멈추므로 손해가 작다). 저그는 확장만 바로 아끼고,
      // 저글링 물량은 15초 넘게 막힌 단계도 아낀다(해처리를 멈추지 않으면 연구 자금이 영영 안 모인다. 다른 저그 성향은 이 규칙으로 러시 방어가 약해져 쓰지 않는다).
      // 경계 중에는 방어 건물·인구 건물이 아니면 생산을 멈춰 가며 모으지 않는다(팩토리를 기다리느라 배럭이 놀다가 러시에 무너지던 문제).
      // 테크 성향의 핵심 테크 단계도 병력이 안전하면 반드시 아낀다(저그도).
      const strict = step.build === "expand" || race.id !== "zerg" || ((persona === "ling" || persona === "lingdrop") && state.time - memory.headSince > 15) || (techStep && safe);
      // 가스가 놀고 있으면 그 가스를 쓰게 하는 해금 건물(코어 등)도 반드시 산다(경계 중 질럿에 광물을 다 써 코어가 11분에야 섰다).
      const unlocksGas = gasIdle && ALERT_TECH.has(step.build);
      save(cost.minerals, cost.gas, (strict && (!alert || step.build === race.supply || Boolean(STW_BUILDINGS[step.build]?.defense) || (techStep && safe) || (ffeOpening && step.build === "expand"))) || unlocksGas);
      if (step.build === "expand" && state.time - memory.headSince > 30) reserve.expand = true;
    }
    blocked += 1;
  }
  memory.step = memory.done.length;
  // 리포트용: 이번 생각에서 아껴 둔 자원(판단에는 다시 쓰지 않는다).
  memory.reserve = { minerals: reserve.minerals, gas: reserve.gas, hard: reserve.hard, expand: reserve.expand };
  const extra = EXTRA_PRODUCER[persona] ?? race.mainProducer;
  // 광물이 남으면 생산 건물을 더 짓는다. 빌드 순서가 끝나기 전이라도 크게 남으면 짓는다.
  // 저그는 해처리 하나가 한 번에 한 마리씩만 만들므로 광물이 쌓이면 일찍 해처리를 늘린다.
  const floating = record.minerals > (memory.step >= order.length || race.id === "zerg" ? 300 : 600);
  if (keepSlot) {
    // 마지막 자리는 아머리 몫이다.
  } else if (floating && stwOwnBuildings(state, side, extra).length < GATEWAY_CAP[persona]) stwCommand(state, side, { type: "build", building: extra });
  else if (FALLBACK_PRODUCER[race.id] && record.minerals > 700 && stwOwnBuildings(state, side, FALLBACK_PRODUCER[race.id]).length < FALLBACK_CAP[race.id]) stwCommand(state, side, { type: "build", building: FALLBACK_PRODUCER[race.id] });
  if (memory.step >= order.length && !stormPending) {
    for (const research of LATE_UPGRADES[race.id]) {
      if (STW_RESEARCH[research] && stwResearchCheck(state, side, research).ok && record.gas > 200) stwCommand(state, side, { type: "research", research });
    }
  }

  // 3-0. 경계 중 방어 건물까지 갖춘 뒤 광물이 남으면 생산 건물을 넷까지 늘린다.
  const alertProducer = alertProducerFor(state, side, race, persona);
  if (alert && race.producers.reduce((sum, type) => sum + stwOwnBuildings(state, side, type).length, 0) < 4 && record.minerals - reserve.minerals >= STW_BUILDINGS[alertProducer].minerals + 100) stwCommand(state, side, { type: "build", building: alertProducer });

  // 3-1. 은폐 유닛에 당했으면 탐지기를 갖춘다: 로보가 있으면 옵저버, 없으면 포지와 포톤 캐논.
  const units = state.units.filter((unit) => unit.side === side);
  // 은폐 유닛에 한 번 당했으면 그 상대는 은폐를 쓰는 것이다: 150초가 지나도 잊지 않는다(프로토스). 잊으면 옵저버를 잃은 뒤 다시 뽑지 않는다.
  if (race.id === "protoss" && record.sawCloakAt !== undefined) memory.expectCloak = true;
  const needDetection = (record.sawCloakAt !== undefined && state.time - record.sawCloakAt < 150) || (memory.expectCloak && state.time > 300);
  if (needDetection && race.id === "protoss") {
    const hasRobo = stwOwnBuildings(state, side, "robo").length > 0;
    const cannons = stwOwnBuildings(state, side, "cannon").length;
    if (!hasRobo && cannons < 2) {
      if (!stwOwnBuildings(state, side, "forge").length) stwCommand(state, side, { type: "build", building: "forge" });
      else stwCommand(state, side, { type: "build", building: "cannon" });
    } else if (!hasRobo && stwHas(state, side, "core")) {
      // 캐논은 기지만 지킨다. 로보틱스가 없는 성향(드라군 운영 등)도 캐논 둘 다음에는 로보틱스를 올려 옵저버를 뽑는다.
      // 예전에는 "로보가 있으면 옵저버, 없으면 캐논"이라 로보가 없는 성향은 끝내 옵저버 없이 출격했다
      // (리포트 경기: 드라군 운영이 20분 동안 10번 나가 병력 137기 중 91기를 다크템플러에 잃었다).
      if (!stwCommand(state, side, { type: "build", building: "robo" }).ok) save(STW_BUILDINGS.robo.minerals, STW_BUILDINGS.robo.gas, true);
    }
  }
  if (needDetection && race.id === "terran") {
    // 테란: 엔지니어링 베이와 미사일 터렛 2개, 아카데미가 있으면 컴샛 스테이션.
    if (!stwOwnBuildings(state, side, "ebay").length) stwCommand(state, side, { type: "build", building: "ebay" });
    else if (stwOwnBuildings(state, side, "turret").length < 2) stwCommand(state, side, { type: "build", building: "turret" });
    if (stwHas(state, side, "academy") && !stwOwnBuildings(state, side, "comsat").length) stwCommand(state, side, { type: "build", building: "comsat" });
  }
  if (needDetection && race.id === "zerg") {
    // 저그: 에볼루션 챔버와 스포어 콜로니 2개.
    if (!stwOwnBuildings(state, side, "evo").length) stwCommand(state, side, { type: "build", building: "evo" });
    else if (stwOwnBuildings(state, side, "spore").length < 2) stwCommand(state, side, { type: "build", building: "spore" });
  }

  // 3-1-0. 공중에 당했거나 적 병력의 1/4 넘게 공중이면 대공 건물을 둘 갖춘다(캐논·터렛·스포어). 터렛·스포어는 탐지도 겸한다.
  const needAA = (record.sawAirAt !== undefined && state.time - record.sawAirAt < 150) || airThreat(state, side) > 0.25;
  if (needAA && race.id === "protoss" && stwOwnBuildings(state, side, "cannon").length < 2) {
    if (!stwOwnBuildings(state, side, "forge").length) stwCommand(state, side, { type: "build", building: "forge" });
    else stwCommand(state, side, { type: "build", building: "cannon" });
  }
  if (needAA && race.id === "terran" && stwOwnBuildings(state, side, "turret").length < 2) {
    if (!stwOwnBuildings(state, side, "ebay").length) stwCommand(state, side, { type: "build", building: "ebay" });
    else stwCommand(state, side, { type: "build", building: "turret" });
  }
  if (needAA && race.id === "zerg" && stwOwnBuildings(state, side, "spore").length < 2) {
    if (!stwOwnBuildings(state, side, "evo").length) stwCommand(state, side, { type: "build", building: "evo" });
    else stwCommand(state, side, { type: "build", building: "spore" });
  }

  // 3-1-0-1. 상대 수송선을 봤거나 드랍을 맞았으면 본진에 지상을 쏘는 방어 건물 하나(캐논·벙커·성큰). 배치 규칙이 본진에 먼저 세운다.
  if (record.sawTransportAt !== undefined && stwNexus(state, side, "natural") && state.time > 300) {
    const guard = race.id === "protoss" ? "cannon" : race.id === "terran" ? "bunker" : "sunken";
    if (!state.buildings.some((building) => building.side === side && building.type === guard && building.base === "main")) ensureDefense(state, side, race, stwOwnBuildings(state, side, guard).length + 1);
  }

  // 3-1-1. 저그·프로토스 상대: 저글링 물량이나 이른 질럿에 대비해 테란은 2분 30초에 벙커 하나를 미리 세운다(본진 앞줄 가운데 길목).
  // 프로토스 상대는 예전에 경계(건물이 맞음)에 들어간 뒤에야 벙커를 지어, 3분에 들어온 질럿 둘에 짓던 벙커가 부서지고
  // 해병이 하나씩 잡혀 5분에 무너졌다(사람이 같은 질럿 견제로 테란 AI 6성향 60판 중 42판 승).
  const versusZerg = state.sides[stwOpponent(side)].race === "zerg";
  const versusProtoss = state.sides[stwOpponent(side)].race === "protoss";
  if ((versusZerg || versusProtoss) && race.id === "terran" && stwHas(state, side, "barracks") && state.time > 150 && !baseIntruders(state, side).length) {
    // 벙커는 기지 전체를 지키므로 하나면 된다.
    if (!stwOwnBuildings(state, side, "bunker").length) stwCommand(state, side, { type: "build", building: "bunker" });
  }

  // 3-1-1-1. 고스트 특수전: 9~12분에 들어오는 큰 공격(드라군 14 + 질럿 12, 탱크 11 + 해병)을 받으려면 벙커 셋으로는 모자라다.
  // 같은 수비 병력(해병 16·메딕 4·탱크 6·고스트 6)으로 벙커 3~4개는 6판 모두 졌고 5개부터 6판 모두 막았다. 여유를 두어 여섯까지 늘린다.
  // 앞마당이 선 뒤 6분 30초부터 45초마다 하나씩(광물 100) 올려 9분 전에 다 선다.
  if (persona === "ghost" && stwNexus(state, side, "natural") && state.time >= GHOST_BUNKER_FROM) {
    const want = Math.min(GHOST_BUNKERS, 4 + Math.floor((state.time - GHOST_BUNKER_FROM) / 45));
    const waiting = ensureDefense(state, side, race, want);
    if (waiting) save(waiting.minerals, waiting.gas, true);
  }

  // 3-1-2. 프로토스 대 저그: 앞마당이 서면 캐논을 하나 더 세운다(저글링 물량 대비).
  if (versusZerg && race.id === "protoss" && stwHas(state, side, "forge") && stwNexus(state, side, "natural") && stwOwnBuildings(state, side, "cannon").length < 2 && record.minerals > 300) {
    stwCommand(state, side, { type: "build", building: "cannon" });
  }

  // 3-2. 하이템플러가 넷 이상 쌓이면 에너지가 적은 둘을 아콘으로 합친다.
  // 스톰 연구가 끝났으면 스톰을 써서 에너지가 바닥난(40 미만) 템플러만 합친다. 합치기는 에너지가 적은 둘부터라, 예전에는 갓 나온
  // 템플러(그때 시작 에너지 50, 스톰은 75)가 스톰을 써 보기도 전에 합쳐져 템플러를 7~17기 뽑은 6판에서 스톰이 2번뿐이었다.
  const templarsNow = units.filter((unit) => unit.type === "templar");
  const spentTemplars = templarsNow.filter((unit) => unit.energy < 40).length;
  if (race.id === "protoss" && templarsNow.length >= 4 && (!stwResearchDone(state, side, "storm") || spentTemplars >= 2)) stwCommand(state, side, { type: "merge" });
  // 다크템플러 기습: 마엘스트롬 연구 뒤 다크템플러가 여섯 이상이면 둘을 다크 아콘으로. 한 경기에 두 번까지만 합친다.
  // 예전에는 넷 이상이면 합치고 다크 아콘이 죽을 때마다 다시 합쳐, 한 경기에 다크템플러 30기 중 17기를 다크 아콘 8기로 썼다.
  // 그 다크 아콘들이 묶어 잡은 적은 값 700이고, 다크템플러는 한 기가 평균 값 442를 잡고 있었다(마엘스트롬은 기계인 드라군에 안 통한다).
  if (persona === "dark" && stwResearchDone(state, side, "maelstrom") && (memory.darkMerges ?? 0) < DARK_MERGE_LIMIT && units.filter((unit) => unit.type === "dark").length >= DARK_MERGE_KEEP + 2 && units.filter((unit) => unit.type === "darkArchon").length < 2) {
    if (stwCommand(state, side, { type: "darkMerge" }).ok) memory.darkMerges = (memory.darkMerges ?? 0) + 1;
  }

  // 3-3-9. 테란이 공중에 밀리면 아머리를 먼저 세운다(골리앗·발키리 해금). 모자라면 그 비용을 아껴 둔다.
  // 예전에는 팩토리 라인을 정할 때 돈이 있으면 짓는 정도라, 캐리어가 나온 뒤에도 아머리 없이 벌처·탱크만 뽑다 졌다.
  if (race.id === "terran" && terranAirHeavy(state, side) && stwHas(state, side, "factory") && !stwOwnBuildings(state, side, "armory").length) {
    const result = stwCommand(state, side, { type: "build", building: "armory" });
    if (!result.ok && /부족/.test(result.reason ?? "")) save(STW_BUILDINGS.armory.minerals, STW_BUILDINGS.armory.gas, true);
  }

  // 3-4. 테란 생산 라인: 배럭(해병·메딕·파이어뱃), 팩토리(벌처·시즈 탱크).
  if (race.id === "terran") {
    terranLines(state, side, persona, units, reserve, shuttleBomb && !memory.bombOff ? shuttleBomb : null);
    manageArmy(state, side, persona, memory, settings, { alert, shuttleBomb });
    return;
  }
  if (race.id === "zerg") {
    // 이른 질럿 압박: 성큰을 3개까지 세운다.
    const mix = foeMix(state, side);
    memory.extraSunkens ??= 0;
    if (mix && mix.zealot > 0.5 && state.time < 480 && memory.extraSunkens < 3 && stwHas(state, side, "pool") && stwOwnBuildings(state, side, "sunken").length < 3) {
      if (stwCommand(state, side, { type: "build", building: "sunken" }).ok) memory.extraSunkens += 1;
    }
    zergLines(state, side, persona, units, reserve);
    // 오버로드 동행: 은폐 유닛에 당하면 오버로드가 둘 이상일 때 하나를 병력에 붙인다. 하나뿐이면 끈다.
    const overlordBuildings = stwOwnBuildings(state, side, "overlord", { doneOnly: true }).length;
    const escorting = units.some((unit) => unit.type === "overlord" && unit.escort);
    if (needDetection && !record.escort && overlordBuildings >= 2) stwCommand(state, side, { type: "escort", on: true });
    else if (record.escort && !escorting && overlordBuildings < 2) stwCommand(state, side, { type: "escort", on: false });
    if (record.escort && record.gas > 300 && stwResearchCheck(state, side, "pneumatized").ok) stwCommand(state, side, { type: "research", research: "pneumatized" });
    // 동행 오버로드가 없는 동안 은폐 유닛에 당하면 스포어가 있는 기지에서 기다린다.
    manageArmy(state, side, persona, memory, settings, { holdHome: needDetection && !escorting && units.filter((unit) => !STW_UNITS[unit.type].worker).length < 30, alert });
    return;
  }

  // 3-3. 로보틱스 라인: 옵저버 1~2기를 유지하고, 지원 베이가 있으면 리버.
  const observers = units.filter((unit) => unit.type === "observer").length;
  for (const robo of stwOwnBuildings(state, side, "robo", { doneOnly: true })) {
    let unit = null;
    if (observers < (needDetection || persona === "robo" ? 1 : 0) + (persona === "robo" && state.time > 480 ? 1 : 0)) unit = "observer";
    // 로보 운영은 8분 뒤 셔틀 하나로 본진 침투를 노린다.
    // 로보 운영은 5분 뒤 셔틀 하나로 게릴라 드랍을 다닌다(지원 베이가 있으면 첫 리버 다음).
    else if (persona === "robo" && state.time > 300 && !units.some((item) => item.type === "shuttle") && (units.some((item) => item.type === "reaver") || !stwHas(state, side, "bay"))) unit = "shuttle";
    else if (persona === "robo" && stwHas(state, side, "bay")) unit = "reaver";
    // 셔틀 폭탄 드랍: 7분부터 셔틀을 min기까지 뽑는다. 리버 폭탄 드랍은 리버가 둘 있은 뒤부터, 로보가 둘이면 둘째 로보에서.
    if (shuttleBomb?.carrier === "shuttle" && !memory.bombOff && unit !== "observer" && state.time >= shuttleBomb.from) {
      const robos = stwOwnBuildings(state, side, "robo", { doneOnly: true });
      const shuttles = units.filter((item) => item.type === "shuttle").length + robos.filter((item) => item.current?.unit === "shuttle").length;
      const mine = robos.length < 2 || robo === robos.at(-1);
      if (shuttles < shuttleBomb.min && mine && (chosen !== "reaverdrop" || units.filter((item) => item.type === "reaver").length >= 2)) unit = "shuttle";
    }
    // 리버는 로보 운영의 핵심이라 연구용 가스보다 먼저 만든다.
    if (robo.line !== unit) stwCommand(state, side, { type: "line", buildingId: robo.id, unit });
  }

  // 3-3-1. 스타게이트 라인: 커세어 질럿은 커세어 6기까지, 그 뒤 가스가 남으면 스카웃. 다른 성향은 적 공중이 많을 때만 커세어.
  const corsairs = units.filter((unit) => unit.type === "corsair").length;
  const foeAirHeavy = airThreat(state, side) > 0.3 || (record.sawAirAt !== undefined && state.time - record.sawAirAt < 150);
  for (const stargate of stwOwnBuildings(state, side, "stargate", { doneOnly: true })) {
    let unit = null;
    // 상대가 대공 위주(절반 넘게 공중을 쏨)면 커세어는 4기에서 그치고 가스를 드라군에 쓴다.
    const foeAntiAir = antiAirShare(foeMix(state, side)) > 0.5;
    if (persona === "corsair") unit = corsairs < (foeAirHeavy ? 10 : foeAntiAir ? 4 : 6) ? "corsair" : record.gas > 500 && !foeAntiAir ? "scout" : null;
    else if (persona === "carrier") unit = stwHas(state, side, "beacon") ? "carrier" : foeAirHeavy && corsairs < 4 ? "corsair" : null;
    else if (stwHas(state, side, "tribunal") && units.filter((item) => item.type === "arbiter").length < 1) unit = "arbiter";
    else if (foeAirHeavy && corsairs < 6) unit = "corsair";
    // 커세어·캐리어는 그 성향의 핵심이라 연구용 가스보다 먼저 만든다.
    const core = persona === "corsair" || persona === "carrier";
    if (unit && !core && record.gas < STW_UNITS[unit].gas + gasReserveFor(unit) && record.minerals < 400) unit = null;
    // 확장·방어 비용을 모으는 중에 놀고 있으면 멈춘다. 커세어·캐리어 성향도 반드시 사야 할 비용(hard)은 지킨다:
    // 예전에는 핵심 유닛이라 빼 줬더니, 캐논에 녹는 커세어를 계속 다시 뽑느라 확장 400을 9분 넘게 못 모았다.
    if (unit && safe && ((reserve.hard && record.minerals - STW_UNITS[unit].minerals < reserve.hard && !stargate.current) || (!core && reserve.expand))) unit = null;
    if (stargate.line !== unit) stwCommand(state, side, { type: "line", buildingId: stargate.id, unit });
  }

  // 4. 생산 라인(프로토스 게이트웨이): 테크를 모을 때는 셋 중 둘까지만 잠시 멈춘다.
  const gatewayList = stwOwnBuildings(state, side, "gateway").sort((a, b) => a.id - b.id);
  const counter = protossCounter(state, side);
  const armyNow = stwArmy(state, side);
  const thin = armyNow.fighters.length + armyNow.attackers.length < 3;
  // 이른 수비 병력: 3:30~7:00에는 시각에 맞는 최소 병력(3:30 3기 → 7:00 8기)이 모이기 전까지 확장·건물 자금 때문에 게이트웨이를 멈추지 않는다.
  // 적 병력을 못 봤으면 armySafe가 "안전"으로 보아, 앞마당 자금을 모으며 질럿 3기로 5:00 바이오를 맞아 무너졌다.
  // 완성된 캐논은 하나에 2기로 친다(캐논 셋 + 질럿 몇 기로 앞마당을 지키고 확장 자금을 모은다).
  const cannonsReady = stwOwnBuildings(state, side, "cannon", { doneOnly: true }).length;
  const earlyGuard = state.time >= 210 && state.time < 420 && armyNow.fighters.length + armyNow.attackers.length + cannonsReady * 2 < 3 + Math.floor((state.time - 210) / 40);
  gatewayList.forEach((gateway, index) => {
    let unit = "zealot";
    // 저그 상대로는 저글링에 강한 질럿을 더 섞는다.
    if (persona === "dragoon" && stwHas(state, side, "core")) unit = index % (versusZerg ? 3 : 4) === (versusZerg ? 2 : 3) ? "zealot" : "dragoon";
    // 질럿 폭탄 드랍: 7분부터는 게이트웨이 절반에서 질럿을 뽑아 태울 병력을 모은다.
    if (chosen === "zealotdrop" && stwHas(state, side, "core") && state.time >= shuttleBomb.from) unit = index % 2 ? "dragoon" : "zealot";
    if (persona === "templar") {
      // 스톰 연구를 시작하기 전에는 템플러를 뽑지 않는다(가스 150씩 들어 스톰 값 200/200을 끝내 못 모았고, 스톰 없는 템플러는 쓸모가 없다).
      if (stwHas(state, side, "archives") && record.research.storm) unit = index % 3 === 0 ? "templar" : "zealot";
      else if (stwHas(state, side, "core")) unit = index % 2 ? "dragoon" : "zealot";
    }
    if (persona === "rush" && stwHas(state, side, "core") && state.time > 360) unit = index % 2 ? "dragoon" : "zealot";
    if (persona === "dark") {
      if (stwHas(state, side, "archives")) unit = index % 2 === 0 ? "dark" : stwHas(state, side, "core") ? "dragoon" : "zealot";
      else if (stwHas(state, side, "core")) unit = index % 2 ? "dragoon" : "zealot";
    }
    if (persona === "robo" && stwHas(state, side, "core")) unit = index % (versusZerg ? 2 : 3) === (versusZerg ? 1 : 2) ? "zealot" : "dragoon";
    // 커세어 질럿: 드라군 운영처럼 뽑되 셋 중 하나는 질럿(가스는 커세어와 나눈다).
    if ((persona === "corsair" || persona === "carrier") && stwHas(state, side, "core")) unit = index % 3 === 2 ? "zealot" : "dragoon";
    // 상대 병력 구성에 맞춘 대응(다크템플러·하이템플러 라인은 건드리지 않는다).
    if (counter && stwHas(state, side, "core") && (unit === "zealot" || unit === "dragoon")) {
      unit = shareOf(index, gatewayList.length, counter.zealotShare) ? "zealot" : "dragoon";
      if (counter.storm && stwHas(state, side, "archives") && (persona !== "templar" || record.research.storm) && index % 4 === 3) unit = "templar";
    }
    // 가스가 남고 광물이 모자라면 가스를 많이 쓰는 유닛으로.
    // 스톰 연구를 기다리는 동안에는 드라군(광물 125)으로 바꾸지 않는다: 광물이 더 모자라 연구 값(광물 200)을 못 모았다.
    // 가스가 스톰 값(200)을 내고도 남을 만큼(350 이상) 쌓였을 때만 광물이 적게 드는 템플러(50/150)로 바꾼다.
    if (unit === "zealot" && record.gas > 300 && record.minerals < 150 && stwHas(state, side, "core")) {
      if (stormPending) unit = stwHas(state, side, "archives") && record.gas >= 350 ? "templar" : "zealot";
      else unit = stwHas(state, side, "archives") && persona !== "dark" ? "templar" : "dragoon";
    }
    // 가스를 아끼는 중이면 가스 유닛 대신 질럿. 광물이 250 넘을 때만 바꾸면, 드라군·커세어가 가스를 계속 먹어
    // 사거리 연구(가스 100)가 13분 동안 한 번도 안 끝나고 그 뒤의 확장까지 막혔다. 30초 넘게 막힌 단계면 광물과 상관없이 바꾼다.
    const gasStarved = reserve.gas > 0 && memory.headSince !== undefined && state.time - memory.headSince > 30;
    if (STW_UNITS[unit].gas && record.gas < STW_UNITS[unit].gas + gasReserveFor(unit) && (record.minerals > 250 || gasStarved)) unit = "zealot";
    const def = STW_UNITS[unit];
    const starving = reserve.hard && record.minerals - def.minerals < reserve.hard;
    // 게이트웨이 셋 중 하나는 아끼는 중에도 계속 소환한다.
    const keepRunning = index < Math.floor(gatewayList.length / 3);
    // 광물을 기다리며 놀고 있는 게이트웨이만 멈춘다(만드는 중이면 그것까지는 끝낸다).
    // 확장을 기다릴 때 커세어 질럿은 스타게이트만 남기고 게이트웨이를 모두 멈춘다. 스타게이트가 광물을 기다리면 첫 게이트웨이만 돌린다.
    const stargateWaiting = persona === "corsair" && stwOwnBuildings(state, side, "stargate", { doneOnly: true }).some((stargate) => stargate.line && !stargate.current);
    // 병력이 안전하지 않으면 멈추지 않는다(생산을 멈춘 채 첫 웨이브를 맞으면 무너진다).
    const desired = !earlyGuard && ((starving && !thin && safe && !keepRunning && !gateway.current) || (reserve.expand && safe && index > 0) || (stargateWaiting && safe && index > 1)) ? null : unit;
    if (gateway.line !== desired) stwCommand(state, side, { type: "line", gatewayId: gateway.id, unit: desired });
  });

  // 5. 병력
  // 은폐 유닛을 쓰는 상대에게는 옵저버가 나올 때까지 출격하지 않고 캐논 곁에서 받는다(저그의 동행 오버로드 규칙과 같다. 병력이 30기를 넘으면 그냥 나간다).
  const blind = needDetection && observers === 0 && units.filter((unit) => !STW_UNITS[unit.type].worker).length < 30;
  manageArmy(state, side, persona, memory, settings, { alert, shuttleBomb, holdHome: blind });
}

/** 생산 건물 n개 중 비율 share만큼을 뒤쪽 번호부터 고른다(앞쪽은 주력 유닛). */
function shareOf(index, n, share) {
  return index >= n - Math.round(n * share);
}

const MIX_TYPES = ["zealot", "dragoon", "dark", "archon", "darkArchon", "reaver", "templar", "scout", "corsair", "carrier", "arbiter", "marine", "firebat", "medic", "ghost", "vulture", "tank", "goliath", "wraith",
  "valkyrie", "battlecruiser", "zergling", "hydra", "lurker", "ultra", "mutalisk", "scourge", "guardian", "devourer", "queen", "defiler", "infested"];
const AIR_TYPES = ["scout", "corsair", "carrier", "arbiter", "wraith", "valkyrie", "battlecruiser", "mutalisk", "scourge", "guardian", "devourer"];
const ANTI_AIR_TYPES = ["marine", "ghost", "dragoon", "hydra", "goliath", "archon", "scout", "corsair", "carrier", "arbiter", "wraith", "valkyrie", "battlecruiser", "mutalisk", "scourge", "devourer"];
/** 본 적 병력 중 공중 전투 유닛의 비율. */
function airShare(mix) {
  return mix ? AIR_TYPES.reduce((sum, type) => sum + (mix[type] ?? 0), 0) : 0;
}
/** 본 적 병력 중 공중을 쏠 수 있는 유닛의 비율. 이게 높으면 공중 유닛을 더 띄워 봐야 손해다. */
function antiAirShare(mix) {
  return mix ? ANTI_AIR_TYPES.reduce((sum, type) => sum + (mix[type] ?? 0), 0) : 0;
}

/**
 * 보이는 적 지상 병력 구성(비율). 4기 이상 보였을 때 갱신하고, 그 전에는 마지막으로 본 구성을 쓴다.
 * 같이 공중 전투 유닛의 값(광물 + 가스) 비율도 남긴다(memory.foeAirValue): 캐리어 넷은 질럿 열일곱 사이에서 수로는 19%지만 값으로는 절반이 넘는다.
 */
function foeMix(state, side) {
  const foe = stwOpponent(side);
  const seen = state.units.filter((unit) => unit.side === foe && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && stwVisible(state, side, unit.x, unit.y));
  const memory = state.sides[side].ai;
  if (seen.length >= 4) {
    memory.foeMix = Object.fromEntries(MIX_TYPES.map((type) => [type, seen.filter((unit) => unit.type === type).length / seen.length]));
    const value = (unit) => STW_UNITS[unit.type].minerals + STW_UNITS[unit.type].gas;
    const total = seen.reduce((sum, unit) => sum + value(unit), 0);
    memory.foeAirValue = total ? seen.filter((unit) => AIR_TYPES.includes(unit.type)).reduce((sum, unit) => sum + value(unit), 0) / total : 0;
  }
  return memory.foeMix ?? null;
}

/** 적 공중 위협: 본 적 병력 중 공중의 비율(수와 값 중 큰 쪽). 최상급이 정찰로 공중 테크를 봤으면 5분 뒤부터 0.35로 본다. */
function airThreat(state, side) {
  const memory = state.sides[side].ai;
  const expected = memory?.expectAir && state.time > 300 ? 0.35 : 0;
  return Math.max(airShare(foeMix(state, side)), memory?.foeAirValue ?? 0, expected);
}

/**
 * 최상급: 정찰 정보로 상대 전략 꼬리표를 짐작하고(stwIntelTag), 지난 경기에서 그 전략에 확실히 더 잘 싸운 선택이 있으면
 * 5분 전에 한 번 갈아탄다(stwLearnSwitch). 꼬리표마다 미리 대비한다.
 * - 러시: 7분까지 경계 상태로(방어 건물·생산 건물 먼저)
 * - 공중: 5분 뒤부터 공중 위협이 있다고 보고 대공을 갖춘다
 * - 은폐: 5분 뒤부터 탐지기를 갖춘다
 */
function readOpponent(state, side, record, memory) {
  const intel = record.intel;
  if (!intel || intel.time === memory.readIntelAt) return;
  memory.readIntelAt = intel.time;
  const tag = stwIntelTag(intel, state.time);
  memory.readTag = tag;
  if (tag === "rush") memory.alertUntil = Math.max(memory.alertUntil ?? 0, 420);
  if (tag === "air") memory.expectAir = true;
  if (tag === "cloak") memory.expectCloak = true;
  if (memory.readSwitch || state.time >= 300) return;
  const foeRace = state.sides[stwOpponent(side)].race;
  const current = record.plan ? `plan:${record.plan.id}` : record.persona;
  const pick = stwLearnSwitch(state.learned, record.race, foeRace, tag, current, state.map);
  if (!pick) return;
  memory.readSwitch = { from: current, to: pick.key, tag, at: state.time };
  record.persona = pick.persona;
  if (pick.plan) record.plan = JSON.parse(JSON.stringify(pick.plan));
  else delete record.plan;
  memory.done = [];
  memory.built = [];
}

/** 테란이 대공을 갖춰야 하는지: 공중 위협이 30%를 넘거나 최근 2분 30초 안에 공중 유닛에게 맞았다. */
function terranAirHeavy(state, side) {
  const record = state.sides[side];
  return airThreat(state, side) > 0.3 || (record.sawAirAt !== undefined && state.time - record.sawAirAt < 150);
}

/**
 * 프로토스 대응: 적 구성을 보고 질럿 비율과 스톰 필요 여부를 정한다.
 * 소형 보병·저글링·히드라가 많으면 질럿과 스톰, 벌처·탱크처럼 진동형·폭발형 차량이 많으면 드라군.
 */
function protossCounter(state, side) {
  const mix = foeMix(state, side);
  if (!mix) return null;
  const swarm = mix.zergling + mix.hydra;
  const bio = mix.marine + mix.firebat + mix.medic;
  const vehicles = mix.vulture + mix.tank;
  // 공중이 많으면 드라군 위주(질럿은 공중을 못 때린다).
  if (airThreat(state, side) > 0.3) return { zealotShare: 0.15, storm: false };
  if (vehicles > 0.5) return { zealotShare: 0.15, storm: false };
  if (bio > 0.6) return { zealotShare: 0.55, storm: true };
  if (swarm > 0.6) return { zealotShare: 0.3, storm: mix.hydra > 0.4 };
  if (mix.ultra + mix.lurker > 0.25) return { zealotShare: 0.2, storm: false };
  return null;
}

function terranLines(state, side, persona, units, reserve, carrierBomb = null) {
  const record = state.sides[side];
  const gasReserveFor = reserve.gasFor ?? (() => reserve.gas);
  const count = (type) => units.filter((unit) => unit.type === type).length;
  const marines = count("marine");
  const medics = count("medic");
  const academy = stwHas(state, side, "academy");
  const shop = stwHas(state, side, "shop");
  const versusZerg = state.sides[stwOpponent(side)].race === "zerg";
  const bioLike = persona === "bio" || persona === "tankbio" || persona === "ghost";
  const ghosts = count("ghost");
  const science = stwHas(state, side, "science");
  // 고스트를 뽑을 상대: 기계 유닛이 병력의 30% 넘게 보이거나, 아직 못 봤으면 프로토스(드라군·리버·캐리어)일 때. 고스트 특수전은 늘 뽑는다.
  const foeMix0 = foeMix(state, side);
  const mechShare = foeMix0 ? MIX_TYPES.reduce((sum, type) => sum + (STW_UNITS[type]?.mech ? foeMix0[type] ?? 0 : 0), 0) : null;
  const mechFoe = state.sides[stwOpponent(side)].race !== "zerg" && (mechShare === null ? state.sides[stwOpponent(side)].race === "protoss" : mechShare > 0.3);
  // 상대 구성 대응: 소형 근접(질럿·저글링)이 많으면 파이어뱃·벌처, 대형(드라군·리버)·히드라가 많으면 시즈 탱크.
  const mix = foeMix(state, side);
  const meleeHeavy = mix && mix.zealot + mix.dark + mix.zergling + mix.ultra > 0.5;
  const armoredHeavy = mix && mix.dragoon + mix.reaver + mix.hydra + mix.lurker > 0.45;
  const airHeavy = terranAirHeavy(state, side);
  // 적 병력 값의 절반 넘게 공중(캐리어·배틀크루저 함대)이면 팩토리를 모두 골리앗으로, 메카닉 배럭도 쉬지 않고 해병을 뽑는다.
  const airDominant = airThreat(state, side) > 0.5;
  const armory = stwHas(state, side, "armory");
  stwOwnBuildings(state, side, "barracks").sort((a, b) => a.id - b.id).forEach((barracks, index) => {
    let unit = "marine";
    // 저그 상대로는 저글링에 강한 파이어뱃을 더 섞는다. 공중이 많으면 파이어뱃 대신 해병.
    // 파이어뱃의 화염은 소형(질럿·저글링·해병)에만 제대로 들어간다. 본 적 병력에 소형 근접 유닛이 거의 없으면(FIREBAT_MIN_SMALL 미만) 뽑지 않는다:
    // 드라군 9 상대로 해병 12·메딕 4·파이어뱃 4는 6판 모두 지고, 같은 값의 해병 18·메딕 4는 6판 모두 이겼다. 아직 못 봤으면 저그·프로토스 상대로만 뽑는다.
    const firebatWorthIt = mix ? mix.zealot + mix.dark + mix.zergling > FIREBAT_MIN_SMALL : state.sides[stwOpponent(side)].race !== "terran";
    if (academy && bioLike) unit = medics * 4 < marines ? "medic" : !airHeavy && firebatWorthIt && index % (versusZerg || meleeHeavy ? 3 : 4) === (versusZerg || meleeHeavy ? 2 : 3) ? "firebat" : "marine";
    // 메카닉 성향은 배럭을 광물이 남을 때만 돌린다.
    if ((persona === "mech" || persona === "vulture" || persona === "wraith" || persona === "bc") && units.length > 10 && record.minerals < 300 && !airDominant) unit = null;
    // 바이오닉·탱크 바이오: 락다운을 연구했고 상대에 기계 유닛이 많으면 배럭 하나는 고스트(넷까지). 드라군·리버·캐리어·탱크를 묶는다.
    if (index === 0 && persona !== "ghost" && mechFoe && stwResearchDone(state, side, "lockdown") && ghosts < 4) unit = "ghost";
    // 고스트 특수전: 사이언스 퍼실리티가 서면 배럭 하나는 고스트(여섯까지), 해병이 열을 넘으면 둘째 배럭도 고스트. 나머지는 해병·메딕.
    // 배럭 둘을 모두 고스트로 돌리자 8분 30초~9분 30초에 해병이 3기로 줄어, 벙커 여섯·탱크 여섯으로도 드라군 12 + 질럿 10을 못 막았다.
    if (persona === "ghost" && science && index < (marines >= GHOST_MARINE_FLOOR ? 2 : 1) && ghosts < 6) unit = "ghost";
    if (unit && STW_UNITS[unit].gas && record.gas < STW_UNITS[unit].gas + gasReserveFor(unit)) unit = "marine";
    const starving = unit && reserve.hard && record.minerals - STW_UNITS[unit].minerals < reserve.hard && units.length >= 3 && reserve.safe;
    // 광물을 기다리며 놀고 있는 배럭만 멈춘다(만드는 중이면 그것까지는 끝낸다). 병력이 안전하지 않으면 멈추지 않는다.
    const desired = (starving && !barracks.current) || (reserve.expand && reserve.safe && index > 0) ? null : unit;
    if (barracks.line !== desired) stwCommand(state, side, { type: "line", buildingId: barracks.id, unit: desired });
  });
  stwOwnBuildings(state, side, "factory").sort((a, b) => a.id - b.id).forEach((factory, index) => {
    let unit = null;
    if (persona === "mech" || persona === "wraith" || persona === "bc") unit = shop && (index % 2 === 0 || count("vulture") >= (versusZerg ? 8 : 4)) ? "tank" : "vulture";
    // 벌처 러시: 벌처 위주, 시즈 모드가 끝나면 팩토리 셋 중 하나는 탱크.
    // 벌처 러시: 머신 샵이 서면 팩토리 둘 중 하나는 탱크(완벽한 카이팅이 사라진 뒤 벌처만으로는 못 민다).
    else if (persona === "vulture") unit = shop && index % 2 === 1 ? "tank" : "vulture";
    // 고스트 특수전: 시즈 탱크는 여섯까지만(가스는 고스트에), 머신 샵 전에는 벌처로 버틴다.
    else if (persona === "ghost") unit = shop ? (count("tank") < 6 ? "tank" : null) : count("vulture") < 4 ? "vulture" : null;
    else if (shop) unit = meleeHeavy && index % 2 === 1 ? "vulture" : "tank";
    else if (meleeHeavy) unit = "vulture";
    // 대형 상대로는 벌처 대신 탱크를 늘린다.
    if (armoredHeavy && shop && unit === "vulture" && index % 2 === 0) unit = "tank";
    // 공중이 많으면 팩토리 절반은 골리앗(아머리가 없으면 먼저 짓는다).
    if (airHeavy) {
      if (!armory) {
        if (!stwOwnBuildings(state, side, "armory").length) stwCommand(state, side, { type: "build", building: "armory" });
      } else if (airDominant || index % 2 === 0 || unit === null) unit = "goliath";
    }
    // 가스가 모자라 탱크를 못 뽑으면 벌처(레이스 메카닉도: 예전에는 팩토리가 가스를 기다리며 경기당 몇 분씩 놀았다).
    if (unit === "tank" && record.gas < STW_UNITS.tank.gas + gasReserveFor("tank")) unit = persona === "mech" || persona === "vulture" || persona === "bc" || persona === "wraith" ? "vulture" : null;
    if (unit === "goliath" && record.gas < STW_UNITS.goliath.gas + gasReserveFor("goliath")) unit = "vulture";
    if (reserve.expand && reserve.safe && index > 0) unit = null;
    if (factory.line !== unit) stwCommand(state, side, { type: "line", buildingId: factory.id, unit });
  });
  // 스타포트: 레이스 메카닉은 레이스를 계속, 다른 성향은 가스가 남을 때만.
  const wraiths = count("wraith");
  stwOwnBuildings(state, side, "starport", { doneOnly: true }).sort((a, b) => a.id - b.id).forEach((starport, index) => {
    // 상대가 대공 위주면 레이스는 3기에서 그치고 가스를 탱크에 쓴다.
    let unit = (persona === "wraith" && wraiths < (antiAirShare(mix) > 0.5 ? 3 : 6)) || (record.gas > 400 && wraiths < 4) ? "wraith" : null;
    // 배틀크루저: 사이언스 퍼실리티가 서면 배틀크루저만.
    if (persona === "bc") unit = science ? "battlecruiser" : null;
    // 고스트 특수전은 스타포트를 사이언스 퍼실리티의 선행 건물로만 쓴다(가스는 고스트에).
    else if (persona === "ghost") unit = null;
    // 바이오닉·탱크 바이오는 사이언스 베슬 둘(이레디에이트·EMP·탐지).
    else if ((persona === "bio" || persona === "tankbio") && science && count("vessel") < 2) unit = "vessel";
    // 레이스 메카닉은 8분 뒤 드랍십 하나로 본진 침투를 노린다.
    else if (persona === "wraith" && state.time > 360 && !count("dropship") && index === 0) unit = "dropship";
    // 탱크 바이오는 7분 뒤 폭탄 드랍용 드랍십 둘(베슬보다 먼저).
    if (persona === "tankbio" && state.time > 420 && count("dropship") < 2) unit = "dropship";
    // 드랍십 폭탄 드랍: 7분부터 드랍십을 min기까지 뽑는다(베슬·레이스보다 먼저).
    if (carrierBomb && state.time >= carrierBomb.from && count("dropship") + (starport.current?.unit === "dropship" ? 1 : 0) < carrierBomb.min) unit = "dropship";
    // 적 공중이 많으면 아머리가 있을 때 발키리를 섞는다.
    if (airHeavy && stwHas(state, side, "armory") && count("valkyrie") < 4 && (index === 1 || unit === null)) unit = "valkyrie";
    // 레이스·배틀크루저는 그 성향의 핵심이라 연구용 가스보다 먼저 만든다.
    const core = persona === "wraith" || persona === "bc" || (carrierBomb && unit === "dropship");
    if (unit && !core && record.gas < STW_UNITS[unit].gas + gasReserveFor(unit) && record.minerals < 400) unit = null;
    if (unit && !core && reserve.safe && ((reserve.hard && record.minerals - STW_UNITS[unit].minerals < reserve.hard && !starport.current) || reserve.expand)) unit = null;
    if (starport.line !== unit) stwCommand(state, side, { type: "line", buildingId: starport.id, unit });
  });
}

/** 지금 아껴 둘 상위 유닛(저그 울트라리스크·럴커). */
function signatureUnit(state, side, persona) {
  const record = state.sides[side];
  const units = state.units.filter((unit) => unit.side === side);
  const count = (type) => units.filter((unit) => unit.type === type).length;
  const army = units.filter((unit) => !STW_UNITS[unit.type].worker).length;
  // 캐리어 함대·배틀크루저: 함선을 만들 수 있게 되면 가스를 먼저 그쪽에 모은다(드라군·탱크 대신 질럿·벌처).
  if (persona === "carrier" && stwHas(state, side, "beacon") && count("carrier") < 8) return "carrier";
  if (persona === "bc" && stwHas(state, side, "science") && count("battlecruiser") < 8) return "battlecruiser";
  if (persona === "ghost" && stwHas(state, side, "shop") && count("tank") < 4) return "tank";
  if (persona === "ghost" && stwHas(state, side, "science") && count("ghost") < 6) return "ghost";
  // 템플러 테크: 아카이브가 서고 스톰을 연구했거나 연구 중이면 하이템플러(아콘은 둘로 친다) 여섯까지.
  if (persona === "templar" && stwHas(state, side, "archives") && record.research.storm && count("templar") + count("archon") * 2 < 6) return "templar";
  // 로보 운영: 지원 베이가 서면 리버 넷까지.
  if (persona === "robo" && stwHas(state, side, "bay") && count("reaver") < 4) return "reaver";
  // 탱크 바이오·메카닉: 머신 샵이 서면 시즈 탱크(탱크 바이오 넷, 메카닉 여섯)까지.
  if ((persona === "tankbio" || persona === "mech") && stwHas(state, side, "shop") && count("tank") < (persona === "mech" ? 6 : 4)) return "tank";
  if (record.race !== "zerg") return null;
  // 디파일러 하이브: 디파일러 둘, 그 뒤 가디언.
  if (stwHas(state, side, "mound") && count("defiler") < 2) return "defiler";
  if ((persona === "muta" || persona === "hive") && stwResearchDone(state, side, "greaterSpire") && count("guardian") < 6) return "guardian";
  if (stwHas(state, side, "cavern") && count("ultra") * (persona === "ultra" ? 4 : 6) < army) return "ultra";
  if (persona === "lurker") return record.research.lurkerAspect === "done" && count("lurker") < LURKER_TARGET ? "lurker" : null;
  if (record.research.lurkerAspect === "done" && count("lurker") * 3 < count("hydra")) return "lurker";
  return null;
}

/** 성향별 저글링 비율(나머지는 히드라). 덴이 없으면 모두 저글링. */
function baseLingShare(state, side, persona) {
  const versusTerran = state.sides[stwOpponent(side)].race === "terran";
  if (persona === "ling" || persona === "lingdrop") return 1;
  if (persona === "pool") return state.time > 480 ? 0.75 : 1;
  // 히드라 폭탄 드랍: 드랍 연구 전에는 히드라 럴커 운영과 같고, 그 뒤에는 히드라 위주로 모은다(오버로드 한 기에 히드라 넷).
  if (persona === "hydradrop" && stwResearchDone(state, side, "ventral")) return 0.15;
  if (persona === "hydra" || persona === "hive" || persona === "hydradrop" || persona === "mixdrop") return versusTerran ? 0.5 : 0.33;
  // 럴커 저글링: 저글링이 몸으로 받고 럴커가 잡는다. 테란 상대로는 파이어뱃·메딕에 저글링이 녹아 히드라를 더 섞는다
  // (저글링 75%로는 7분의 해병 11·메딕 4·파이어뱃 4에 저글링 34기가 모두 죽었다).
  if (persona === "lurker") return versusTerran ? 0.34 : 0.75;
  return 0.5;
}

function zergLines(state, side, persona, units, reserve) {
  const record = state.sides[side];
  const count = (type) => units.filter((unit) => unit.type === type).length;
  const hydras = count("hydra");
  const army = units.filter((unit) => !STW_UNITS[unit.type].worker).length;
  const den = stwHas(state, side, "den");
  const lurkers = record.research.lurkerAspect === "done";
  const cavern = stwHas(state, side, "cavern");
  const spire = stwHas(state, side, "spire");
  const greater = stwResearchDone(state, side, "greaterSpire");
  const mix = foeMix(state, side);
  const foeAir = state.units.filter((unit) => unit.side === stwOpponent(side) && STW_UNITS[unit.type].flying && STW_UNITS[unit.type].role !== "support").length;
  const airHeavy = airThreat(state, side) > 0.3 || (record.sawAirAt !== undefined && state.time - record.sawAirAt < 150);
  let lingShare = baseLingShare(state, side, persona);
  let lurkerEvery = 4;
  // 공중이 많으면 저글링을 줄이고 히드라(없으면 스커지)로 대공한다.
  if (airHeavy && den) lingShare = Math.min(lingShare, 0.3);
  // 운영 전환 중 역공을 받으면 히드라로 받는다(저글링은 질럿에게 손해).
  if (reserve.macroPressured && den) lingShare = Math.min(lingShare, 0.2);
  if (mix && !airHeavy) {
    // 상대 구성 대응: 질럿에는 히드라·럴커, 드라군에는 저글링, 차량에는 히드라, 보병에는 럴커.
    if (mix.zealot + mix.dark + mix.archon > 0.5) {
      lingShare = Math.min(lingShare, 0.25);
      lurkerEvery = 2.5;
    } else if (mix.dragoon + mix.reaver > 0.4) lingShare = Math.max(lingShare, 0.6);
    else if (mix.vulture + mix.tank > 0.5) lingShare = Math.min(lingShare, 0.2);
    else if (mix.marine + mix.medic + mix.firebat > 0.5) lurkerEvery = 2.5;
  }
  const hatcheries = state.buildings.filter((building) => building.side === side && (building.type === "hatchery" || building.type === "hatch")).sort((a, b) => a.id - b.id);
  hatcheries.forEach((hatchery, index) => {
    let unit = den && !shareOf(index, hatcheries.length, lingShare) ? "hydra" : "zergling";
    // 럴커 저글링: 럴커 변태가 끝나면 해처리 둘 중 하나는 럴커(LURKER_TARGET기까지). 다른 성향은 히드라 몇 기마다 럴커 하나.
    if (persona === "lurker") {
      if (lurkers && count("lurker") < LURKER_TARGET && index % 2 === 0) unit = "lurker";
    } else if (lurkers && count("lurker") * lurkerEvery < hydras) unit = "lurker";
    else if (cavern && count("ultra") * (persona === "ultra" ? 4 : 6) < army) unit = "ultra";
    // 뮤탈 저글링: 스파이어가 서면 해처리 절반은 뮤탈리스크. 적 공중이 보이면 그 수만큼 스커지(2기씩)를 둔다.
    if (spire && persona === "muta" && index % 2 === 0) unit = "mutalisk";
    if (spire && foeAir > 0 && count("scourge") < foeAir * 1.5 && index % 2 === 1) unit = "scourge";
    // 하이브 테크: 그레이터 스파이어 뒤 뮤탈 저글링·디파일러 하이브는 해처리 셋 중 하나에서 가디언, 적 공중이 많으면 디바우러.
    if (greater && (persona === "muta" || persona === "hive") && index % 3 === 0) unit = "guardian";
    if (greater && airHeavy && count("devourer") < 4 && index % 3 === 1) unit = "devourer";
    // 디파일러 마운드가 서면 디파일러 둘, 디파일러 하이브는 퀸의 둥지에서 퀸 하나.
    if (stwHas(state, side, "mound") && count("defiler") < 2 && index === 1) unit = "defiler";
    if (persona === "hive" && stwHas(state, side, "nest") && stwResearchDone(state, side, "ensnare") && count("queen") < 1 && index === 2) unit = "queen";
    // 히드라는 주력이라 초반(6분 전)에는 연구용 가스를 절반만 아끼고 만든다. 그 뒤에는 상위 테크를 위해 다 아낀다. 상위 유닛은 연구보다 먼저 만든다.
    const gasFor = (type) => STW_UNITS[type].gas + (["lurker", "ultra", "mutalisk", "scourge", "guardian", "devourer", "defiler", "queen"].includes(type) ? 0 : type === "hydra" && state.time < 360 ? reserve.gas / 2 : reserve.gas);
    // 가스가 모자란 상위 유닛 대신에는 저글링(가스 0)을 뽑아 가스를 모은다. 럴커만 히드라로 바꾼다.
    // 예전에는 울트라리스크 대신 히드라(가스 25)를 뽑아 가스가 200에 영영 닿지 않았다(동굴이 7분 42초에 서고도 울트라 0기).
    if (STW_UNITS[unit].gas && record.gas < gasFor(unit)) unit = unit === "lurker" && den ? "hydra" : "zergling";
    if (unit === "zergling" && (airHeavy || mix?.wraith > 0.2) && !den && spire && record.gas >= 75) unit = "scourge";
    if (STW_UNITS[unit].gas && record.gas < gasFor(unit)) unit = "zergling";
    const starving = reserve.hard && record.minerals - STW_UNITS[unit].minerals < reserve.hard && army >= 4 && reserve.safe;
    // 본진 해처리는 아끼는 중에도 계속 변태시킨다. 저글링 물량은 나머지를 지금 만드는 것까지만 끝내고 멈춘다
    // (저글링은 50이라 해처리가 노는 때가 없어, 노는 해처리만 멈추는 규칙으로는 앞마당·연구 자금이 영영 안 모인다). 다른 성향은 노는 해처리만 멈춘다.
    // 뮤탈 저글링도 예전에는 저글링 물량처럼 멈췄는데, 레어·스파이어를 모으는 5분 30초부터 해처리를 세워 둔 채 병력이 0이 되어 졌다.
    // 운영 전환 중에는 본진 해처리도 확장 자금을 모으는 동안 멈춘다(전투 유닛 6기는 남긴다). 해처리가 하나면 저글링이 광물을 다 먹어 확장이 안 된다.
    const macroSave = reserve.macro && !reserve.macroPressured && reserve.hard && record.minerals - STW_UNITS[unit].minerals < reserve.hard && army >= 6;
    const desired = macroSave || (index > 0 && ((reserve.expand && reserve.safe) || (starving && (persona === "ling" || persona === "lingdrop" || !hatchery.current)))) ? null : unit;
    if (hatchery.line !== desired) stwCommand(state, side, { type: "line", buildingId: hatchery.id, unit: desired });
  });
}

/**
 * 전략 전환. 제대로 모은 물량이 8분 뒤에 두 번(12분 뒤에는 한 번) 막혔으면 그 성향만으로는 안 되는 상대다.
 * 저글링 물량·뮤탈 저글링·커세어 질럿·레이스 메카닉이 SWITCH_TO 표를 따라 갈아탄다. 빌드 순서는 새 성향의 것을 처음부터 따르되
 * 이미 지은 건물·끝난 연구는 건너뛴다. 저글링은 덴·동굴이 설 때까지 계속 나온다.
 */
/* ───────── 정찰 대응 모드 ───────── */

/** 맞대응 전략으로 갈아타는 조건: 대진표 승률이 지금 전략보다 이만큼(%p) 넘게 높아야 한다. */
const SCOUT_REACT_MARGIN = 15;
/** 갈아타기는 이 시각(초)까지, 최대 이 횟수, 앞선 갈아타기에서 이만큼(초) 지난 뒤에만. */
const SCOUT_REACT_UNTIL = 540;
const SCOUT_REACT_MAX = 2;
const SCOUT_REACT_GAP = 150;

/**
 * 정찰로 본 것에서 상대 전략을 읽는다. 아직 가를 수 없으면 null.
 * evidence: { race, time, seenAt, buildings: {종류: 수}, units: {종류: 수}, research: [id], probes, fresh }.
 * 건물은 짓는 중인 것도 센다. 같은 테크를 거치는 전략(예: 스타게이트 하나는 커세어, 둘이나 플릿 비컨은 캐리어)은 본 데까지로 읽고,
 * 더 보이면 고쳐 읽는다.
 * fresh: 건물 수·일꾼 수가 방금(45초 안) 본진을 본 값인지. "없다·적다"로 가르는 규칙(코어가 없다, 배럭이 하나뿐이다)은 방금 본 값일 때만 쓴다.
 * 오래된 정찰에 새로 본 건물 몇 채를 얹은 값으로 "배럭이 하나뿐"이라 읽으면, 바이오닉의 늦은 스타포트를 레이스 메카닉으로 잘못 읽는다.
 */
export function stwReadPersona(evidence) {
  if (!evidence) return null;
  const b = (type) => evidence.buildings?.[type] ?? 0;
  const u = (type) => evidence.units?.[type] ?? 0;
  const researched = new Set(evidence.research ?? []);
  const r = (id) => researched.has(id);
  const time = evidence.time ?? 0;
  // seenAt: 본진을 본(건물 수·일꾼 수를 센) 시각. 일꾼 수로 가르는 규칙은 이 시각으로 본다.
  const seenAt = evidence.seenAt ?? time;
  const fresh = evidence.fresh !== false;
  if (evidence.race === "protoss") {
    if (b("beacon") || u("carrier") || b("stargate") >= 2) return "carrier";
    if (r("storm") || u("templar") || u("archon")) return "templar";
    if (b("archives") || u("dark") || u("darkArchon") || r("maelstrom")) return "dark";
    if (b("robo") || b("bay") || u("reaver")) return "robo";
    if (b("stargate") || u("corsair") || u("scout")) return "corsair";
    if (fresh && !b("core") && (b("gateway") >= 3 || (b("gateway") >= 2 && !b("assimilator") && time < 200))) return "rush";
    if (b("core") && time >= 420) return "dragoon";
    return null;
  }
  if (evidence.race === "terran") {
    const factories = b("factory");
    const barracks = b("barracks");
    if (u("battlecruiser") || r("yamato") || b("starport") >= 2 || (fresh && b("starport") && b("science") && factories >= 2 && barracks <= 1)) return "bc";
    if (u("wraith") >= 2 || r("wraithCloak") || (fresh && b("starport") && time < 450 && factories <= 1 && barracks <= 1)) return "wraith";
    if (u("ghost") >= 2 || (fresh && b("bunker") >= 2 && b("academy") && factories >= 1 && barracks <= 1 && time < 480)) return "ghost";
    if (factories >= 1 && barracks >= 2) return b("shop") || u("tank") ? "tankbio" : "bio";
    if (fresh && factories >= 2 && (!b("shop") || b("refinery") <= 1)) return "vulture";
    if (factories >= 1 && u("vulture") >= 5 && !u("tank")) return "vulture";
    if (factories >= 1 && (b("shop") || time >= 240)) return "mech";
    if (barracks >= 2 && (b("academy") || time >= 200)) return "bio";
    return null;
  }
  if (b("mound") || u("defiler") || u("guardian") || (b("nest") && time < 450)) return "hive";
  if (b("spire") || u("mutalisk") || u("scourge")) return "muta";
  if (b("cavern") || u("ultralisk")) return "ultra";
  if (u("lurker") || (r("lurkerAspect") && time < 330)) return "lurker";
  if (b("den")) return "hydra";
  // 덴이 없는 저그(본진을 본 시각 기준): 3분 20초~4분 30초에 일꾼이 15기 이하면 빠른 저글링(다른 전략은 18기 이상),
  // 4분 10초 전에 해처리가 둘이면 앞마당부터 먹는 울트라 운영, 4분 30초가 지나도 덴이 없으면 저글링 물량.
  // 첫 정찰(2분 20초쯤)에는 모든 전략이 일꾼 14기라 가를 수 없다.
  if (fresh && b("pool") && seenAt >= 200 && seenAt < 270 && (evidence.probes ?? 99) <= 15) return "pool";
  if (fresh && seenAt >= 200 && seenAt < 250 && b("hatchery") >= 2) return "ultra";
  if (fresh && b("pool") && seenAt >= 270) return "ling";
  return null;
}

/** 다른 전략들의 바탕이 되는 기본 운영. 더 뚜렷한 전략으로 이미 읽었으면 이것으로 되돌려 읽지 않는다(질럿 러시도 5분이 지나면 코어를 올린다). */
const GENERIC_READS = new Set(["dragoon", "mech", "bio", "hydra", "ling"]);
/** 시작 빌드가 전부인 전략: 이 시각(초)이 지나면 그 전략으로 갈아타지 않는다(7분에 "질럿 러시"로 바꿔도 러시가 아니다). */
const OPENING_ONLY = { rush: 210, pool: 180, vulture: 270, dark: 330 };

/**
 * 읽은 상대 전략에 맞설 내 전략: 대진표에서 승률이 가장 높은 것. 지금 전략보다 뚜렷이(SCOUT_REACT_MARGIN) 낫지 않으면 null.
 * time을 주면 그 시각에 갈아탈 수 있는 전략만 본다(시작 빌드가 전부인 전략은 늦으면 뺀다).
 */
export function stwScoutCounter(race, foeRace, read, current, time = 0) {
  const row = STW_SCOUT_COUNTERS[race]?.[read];
  if (!row) return null;
  let best = null;
  for (const [persona, rate] of Object.entries(row)) {
    if (STW_AI_PERSONAS[persona]?.avoid?.includes(foeRace) || STW_AI_PERSONAS[persona]?.rareVs?.includes(foeRace)) continue;
    if (persona !== current && OPENING_ONLY[persona] !== undefined && time > OPENING_ONLY[persona]) continue;
    if (!best || rate > row[best]) best = persona;
  }
  if (!best || best === current || row[best] < (row[current] ?? 50) + SCOUT_REACT_MARGIN) return null;
  return best;
}

/**
 * 정찰 대응: 정찰 정보(본진을 본 순간의 건물·유닛·연구), 기억해 둔 적 건물, 지금까지 본 적 유닛으로 상대 전략을 읽고,
 * 대진표에서 그 전략에 승률이 뚜렷이 높은 전략으로 갈아탄다. 읽은 것(reads)과 갈아탄 것(reacts)은 관전 화면이 보여 준다.
 */
function reactToScout(state, side, record, memory, visibleFoes) {
  memory.sawUnits ??= {};
  const now = {};
  for (const unit of visibleFoes) now[unit.type] = (now[unit.type] ?? 0) + 1;
  for (const [type, count] of Object.entries(now)) memory.sawUnits[type] = Math.max(memory.sawUnits[type] ?? 0, count);
  const intel = record.intel;
  if (intel && intel.time !== memory.reactIntelAt) {
    memory.reactIntelAt = intel.time;
    // 최상급의 읽기와 같은 대비: 러시 조짐이면 경계, 공중·은폐 테크를 봤으면 대공·탐지를 준비한다.
    const tag = stwIntelTag(intel, state.time);
    if (tag === "rush") memory.alertUntil = Math.max(memory.alertUntil ?? 0, 420);
    if (tag === "air") memory.expectAir = true;
    if (tag === "cloak") memory.expectCloak = true;
  }
  const foe = stwOpponent(side);
  const foeRace = state.sides[foe].race;
  const buildings = { ...(intel?.buildings ?? {}) };
  const remembered = {};
  for (const item of Object.values(record.seen ?? {})) remembered[item.type] = (remembered[item.type] ?? 0) + 1;
  for (const [type, count] of Object.entries(remembered)) buildings[type] = Math.max(buildings[type] ?? 0, count);
  const units = { ...memory.sawUnits };
  for (const [type, count] of Object.entries(intel?.units ?? {})) units[type] = Math.max(units[type] ?? 0, count);
  const fresh = Boolean(intel) && state.time - intel.time <= 45;
  const seenNow = stwReadPersona({ race: foeRace, time: state.time, buildings, units, research: (intel?.research ?? []).map((item) => item.id), probes: intel?.probes, fresh, seenAt: intel?.time });
  memory.reads ??= [];
  const before = memory.reads.at(-1)?.persona;
  // 기본 운영으로는 이미 읽어 둔 더 뚜렷한 전략을 덮지 않는다.
  const read = seenNow && !(before && GENERIC_READS.has(seenNow) && !GENERIC_READS.has(before)) ? seenNow : before;
  if (!read) return;
  if (before !== read) memory.reads.push({ persona: read, at: state.time });
  memory.reacts ??= [];
  const last = memory.reacts.at(-1);
  if (record.plan || state.time > SCOUT_REACT_UNTIL || memory.reacts.length >= SCOUT_REACT_MAX || (last && state.time - last.at < SCOUT_REACT_GAP)) return;
  const from = record.persona;
  const to = stwScoutCounter(record.race, foeRace, read, from, state.time);
  if (!to) return;
  memory.reacts.push({ from, to, read, at: state.time });
  record.persona = to;
  // 새 빌드 순서를 처음부터 다시 보되, 이미 가진 건물·끝낸 연구는 한 것으로 친다.
  memory.done = [];
  memory.built = [];
  markOwnedSteps(state, side, buildOrder(state, side, to), memory);
}

function switchStrategy(state, side, memory) {
  const record = state.sides[side];
  const from = record.persona;
  if (!SWITCH_TO[from] || memory.switched) return;
  const failed = memory.bigFails ?? 0;
  // 저글링 물량이 5분 넘게 질럿·다크템플러 러시에 눌려 있으면(경계 중, 보이는 적 절반 이상이 그 둘) 큰 물량이 막히기를 기다리지 않고 바로 갈아탄다.
  // 저글링은 질럿에게 손해를 보는 유닛이라 집에서 성큰을 끼고 막아도 웨이브마다 20기씩 녹는다.
  const mix = foeMix(state, side) ?? {};
  const pressured = from === "ling" && state.time >= 300 && (memory.alertUntil ?? 0) > state.time && (mix.zealot ?? 0) + (mix.dark ?? 0) >= 0.5;
  if (pressured) {
    memory.switched = { from, to: SWITCH_TO[from](mix), at: state.time };
    memory.done = [];
    memory.built = [];
    record.persona = memory.switched.to;
    delete record.plan;
    return;
  }
  // 공중 성향은 스타게이트·스타포트·스파이어가 서고 주력이 나와 본 뒤(11분)에야 갈아탄다. 그 전의 실패는 테크를 올리는 중의 일이다.
  const since = SWITCH_AFTER[from] ?? 480;
  // 빠른 저글링은 한 번 막히면 바로 갈아탄다.
  if (state.time < since || failed < (from === "pool" || state.time >= since + 240 ? 1 : 2)) return;
  const next = SWITCH_TO[from](foeMix(state, side) ?? {});
  memory.switched = { from, to: next, at: state.time };
  memory.done = [];
  memory.built = [];
  memory.wave = Math.max(0, memory.wave - 2);
  record.persona = next;
  delete record.plan;
}

/** 전략 전환 표: 큰 물량이 거듭 막힌 성향이 상대 구성을 보고 갈아타는 곳. 공중 성향은 대공이 두꺼운 상대에게 지상 운영으로 돌아선다. */
const SWITCH_TO = {
  // 빠른 저글링: 첫 웨이브가 막히면 바로 운영으로 넘어간다(그대로 두면 일꾼 14기에 묶여 7분 안에 40%를 졌다).
  pool: (mix) => ((mix.zealot ?? 0) + (mix.dark ?? 0) + (mix.marine ?? 0) + (mix.medic ?? 0) + (mix.firebat ?? 0) + (mix.vulture ?? 0) + (mix.tank ?? 0) > 0.5 ? "hydra" : "ling"),
  ling: (mix) => ((mix.vulture ?? 0) + (mix.tank ?? 0) + (mix.firebat ?? 0) > 0.4 ? "ultra" : "hydra"),
  muta: (mix) => ((mix.vulture ?? 0) + (mix.tank ?? 0) + (mix.goliath ?? 0) > 0.4 ? "ultra" : "hydra"),
  corsair: (mix) => ((mix.marine ?? 0) + (mix.medic ?? 0) + (mix.zergling ?? 0) + (mix.hydra ?? 0) > 0.5 ? "templar" : "dragoon"),
  wraith: (mix) => ((mix.dragoon ?? 0) + (mix.hydra ?? 0) + (mix.goliath ?? 0) > 0.4 ? "mech" : "tankbio"),
};
/** 전략 전환 판단에 세는 "제대로 모은 물량"의 크기와, 전환을 생각하기 시작하는 시각(초). */
/** 경계 중 앞마당이 없을 때 병력이 모이는 자리(아군 기준). */
const HOLD_BACK_Y = 84;
/** 출격 규모를 셀 때 저글링을 반 기로 치는 성향(저글링이 주력이 아닌 저그 운영). */
const HALF_LING = new Set(["hydra", "hive", "ultra", "muta", "lurker", "hydradrop", "mixdrop"]);
const BIG_WAVE = { pool: 6, ling: 24, muta: 14, corsair: 12, wraith: 12 };
const SWITCH_AFTER = { pool: 0, ling: 480, muta: 660, corsair: 660, wraith: 660 };

/**
 * 위협 판단. 다음 중 하나면 경계 상태(memory.alertUntil)로 들어간다.
 * - 정찰 정보에서 적 생산 건물이 3개 이상인데 6분 전(이른 러시 조짐) → 7분까지
 * - 적 전투 유닛 3기 이상이 자기 진영 절반 안에 보임 → 45초
 * - 자기 건물이 최근 10초 안에 맞음 → 45초
 */
function assessThreat(state, side, memory) {
  // 경계 태세는 초반 러시 방어용이다. 10분이 지나면 평소 규칙(위협 시 후퇴, 출격 규모)만 쓴다.
  if (state.time >= 600) return false;
  const record = state.sides[side];
  const foe = stwOpponent(side);
  const foeRace = STW_RACES[state.sides[foe].race ?? "protoss"];
  let until = memory.alertUntil ?? 0;
  if (record.intel && state.time - record.intel.time < 120 && state.time < 360) {
    const producers = foeRace.producers.reduce((sum, type) => sum + (record.intel.buildings[type] ?? 0), 0) + (foeRace.id === "zerg" ? (record.intel.buildings.hatchery ?? 0) - 1 : 0);
    const gasBuildings = record.intel.buildings[foeRace.refinery] ?? 0;
    // 생산 건물 3개 이상, 또는 가스 없이 생산 건물 2개(테크를 버린 물량 러시) → 8분까지 경계.
    if (producers >= 3 || (producers >= 2 && gasBuildings === 0)) until = Math.max(until, 480);
  }
  const ownHalf = (y) => (side === "player" ? y > 50 : y < 50);
  const intruders = state.units.filter((unit) => unit.side === foe && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && ownHalf(unit.y) && stwVisible(state, side, unit.x, unit.y)).length;
  if (intruders >= 3) until = Math.max(until, state.time + 45);
  if (state.buildings.some((building) => building.side === side && state.time - building.lastHit < 10)) until = Math.max(until, state.time + 45);
  memory.alertUntil = until;
  return state.time < until;
}

/**
 * 적 전투 병력 짐작: 최근 90초 동안 한 번에 본 가장 많은 수와, 정찰 때 센 병력에 그 뒤 생산 건물이 뽑았을 만큼(20초에 하나)을 더한 값 중 큰 쪽.
 * 보이는 적만 세면 적 본진에 모여 있는 러시 병력을 모른 채 출격해 길에서 맞붙는다.
 * power는 우리 병력의 평균 방어력(ownArmor)을 뺀 화력으로, armor는 적 한 기의 평균 방어력이다(우리 전투력을 셀 때 쓴다).
 */
/**
 * 지금 보이는 적 전투 병력을 기억한다: 최근 90초 동안 한 번에 본 가장 많은 수(peakFoe)와 그 구성(foeTypes).
 * 생각할 때마다 부른다. 예전에는 경계 중에만 갱신해서, 경계가 아닐 때의 출격 판단이 오래된(또는 빈) 기억을 썼다.
 */
function trackFoe(state, side, memory) {
  const foe = stwOpponent(side);
  const visible = state.units.filter((unit) => unit.side === foe && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && stwVisible(state, side, unit.x, unit.y));
  if (visible.length >= (memory.peakFoe ?? 0) || state.time - (memory.peakFoeAt ?? 0) > 90) {
    memory.peakFoe = visible.length;
    memory.peakFoeAt = state.time;
    if (visible.length) memory.peakTypes = visible.map((unit) => unit.type);
  }
  return visible;
}

function foeArmyEstimate(state, side, memory, ownArmor = 0) {
  const record = state.sides[side];
  const foe = stwOpponent(side);
  const foeRace = STW_RACES[state.sides[foe].race ?? "protoss"];
  const visible = trackFoe(state, side, memory);
  // 적 병력 구성: 지금 보이는 적, 없으면 정찰 때 본 적, 그것도 없으면 마지막으로 본 구성이나 그 종족의 기본 유닛.
  const intel = record.intel && state.time - record.intel.time < 180 ? record.intel : null;
  const mix = visible.length ? visible.map((unit) => unit.type) : Object.entries(intel?.units ?? {}).flatMap(([type, count]) => (STW_UNITS[type] && STW_UNITS[type].role !== "support" ? Array(count).fill(type) : []));
  if (mix.length) memory.foeTypes = mix;
  const types = memory.foeTypes ?? [FIRST_UNIT[foeRace.id]];
  const each = types.reduce((sum, type) => sum + unitPower(type, ownArmor), 0) / types.length;
  const armor = types.reduce((sum, type) => sum + STW_UNITS[type].armor, 0) / types.length;
  // 정찰 뒤 생산 건물이 뽑았을 만큼을 더하고, 그 뒤 우리가 잡은 적만큼 뺀다. 오래된 정찰이라도 버리지 않는다(버리면 웨이브 하나만 보고 적 본진의 병력을 잊는다).
  let count = memory.peakFoe;
  const scouted = record.intel;
  if (scouted) {
    if (memory.intelAt !== scouted.time) {
      memory.intelAt = scouted.time;
      memory.killsAtIntel = record.stats.kills;
    }
    const fighters = Object.entries(scouted.units ?? {}).reduce((sum, [type, n]) => sum + (STW_UNITS[type] && STW_UNITS[type].role !== "support" ? n : 0), 0);
    const producers = foeRace.producers.reduce((sum, type) => sum + (scouted.buildings[type] ?? 0), 0);
    const killed = record.stats.kills - memory.killsAtIntel;
    count = Math.max(count, fighters + (producers * (state.time - scouted.time)) / 20 - killed);
  }
  return { count, power: count * each, armor };
}

/** 적 전투 병력 3기 이상이 우리 진영 절반 안에 보이는지(들어오는 웨이브). */
function incomingWave(state, side) {
  const foe = stwOpponent(side);
  const ownHalf = (y) => (side === "player" ? y > 50 : y < 50);
  return state.units.filter((unit) => unit.side === foe && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && ownHalf(unit.y) && stwVisible(state, side, unit.x, unit.y)).length >= 3;
}

/** 종족의 첫 전투 유닛(적 병력 구성을 모를 때 쓴다). */
const FIRST_UNIT = { protoss: "zealot", terran: "marine", zerg: "zergling" };

/**
 * 한 기의 전투력: √(초당 피해 × 체력·보호막). 란체스터 제곱 법칙에서 병력의 힘은 (Σ√(화력×체력))²이므로 합으로 비교할 수 있다.
 * 화력은 상대 방어력(targetArmor)을 뺀 값이다. 저글링(공격력 5)은 방어력 1인 질럿에게 20% 덜 들어간다.
 * 해병(√(8×45) ≈ 19)은 질럿(√(14.5×160) ≈ 48)의 약 0.4다. 무기 없는 유닛(메딕 등)은 화력 2로 친다.
 */
function unitPower(type, targetArmor = 0, own = false) {
  const def = STW_UNITS[type];
  const dps = def.damage ? (Math.max(0.5, def.damage - targetArmor) * (def.hits ?? 1)) / def.cooldown : 2;
  return Math.sqrt(Math.max(2, dps) * (def.hp + def.shields)) * (own ? MELEE_DISCOUNT[type] ?? 1 : 1);
}

/**
 * 우리 병력으로 쳐들어갈 때 공식보다 약한 근접 유닛의 보정. 저글링은 몸이 작고 체력이 낮아 사거리 유닛에게 다가가는 동안 많이 녹는다.
 * 실측: 저글링 16기는 해병 7기에게 지고 24기는 이긴다(공식대로면 16기가 해병 13기 몫이라, 저그 AI가 4분에 저글링 16기를 해병에 던져 잃었다).
 * 상대 저글링을 셀 때는 쓰지 않는다: 막는 쪽의 저글링은 그대로 세다(프로토스가 저글링을 얕보고 질럿 7기로 저글링 21기에 들이받았다).
 */
const MELEE_DISCOUNT = { zergling: 0.55 };

/** 우리 병력의 전투력(discount면 쳐들어갈 때의 보정을 넣는다). */
function armyPower(units, targetArmor = 0, discount = true) {
  return units.reduce((sum, unit) => sum + unitPower(unit.type, targetArmor, discount), 0);
}

/**
 * 본 적 방어 건물의 힘: 한 개마다 √(초당 피해 × 체력·보호막) × 1.5. 방어 건물은 사거리가 길고 병력이 그 뒤에서 함께 싸우므로 유닛보다 무겁게 친다.
 * 포톤 캐논은 약 85(질럿 1.8기 몫)다.
 */
function defensePower(state, side) {
  return Object.values(state.sides[side].seen ?? {}).reduce((sum, item) => {
    const def = STW_BUILDINGS[item.type];
    if (!def?.damage || !def.defense) return sum;
    const dps = (def.damage * (def.hits ?? 1)) / (def.cooldown ?? 1);
    return sum + Math.sqrt(dps * (def.hp + def.shields)) * 1.5;
  }, 0);
}

/**
 * 출격한 병력 곁(12칸)에서 지금 보이는 양쪽 힘: 우리 공격 병력과 적 전투 유닛·완성된 방어 건물.
 * 남은 체력·보호막 비율의 제곱근을 곱한다(힘은 √(화력×체력)). 방어 건물은 기지 전체를 지키므로 1.5배로 친다(defensePower와 같다).
 */
function sightBalance(state, side, attackers) {
  const foe = stwOpponent(side);
  const near = (x, y) => attackers.some((unit) => Math.hypot(unit.x - x, unit.y - y) < 12);
  const health = (item) => Math.sqrt(Math.max(0.05, (item.hp + (item.shields ?? 0)) / Math.max(1, (item.maxHp ?? item.hp) + (item.maxShields ?? 0))));
  const foes = state.units.filter((unit) => unit.side === foe && unit.hp > 0 && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && near(unit.x, unit.y) && stwVisible(state, side, unit.x, unit.y));
  const towers = state.buildings.filter((building) => building.side === foe && STW_BUILDINGS[building.type].damage && STW_BUILDINGS[building.type].defense && stwDone(building) && near(building.x, building.y) && stwVisible(state, side, building.x, building.y));
  const ownArmor = attackers.reduce((sum, unit) => sum + STW_UNITS[unit.type].armor, 0) / attackers.length;
  const foeArmor = foes.length ? foes.reduce((sum, unit) => sum + STW_UNITS[unit.type].armor, 0) / foes.length : 0;
  // 저글링 보정(쳐들어갈 때 0.55배)은 쓰지 않는다: 맞붙기 직전이라 다가가며 녹는 거리가 짧다. 넣으면 저그가 이길 싸움에서도 물러났다.
  const own = attackers.reduce((sum, unit) => sum + unitPower(unit.type, foeArmor) * health(unit), 0);
  const foePower = foes.reduce((sum, unit) => sum + unitPower(unit.type, ownArmor) * health(unit), 0)
    + towers.reduce((sum, building) => {
      const def = STW_BUILDINGS[building.type];
      return sum + Math.sqrt(((def.damage * (def.hits ?? 1)) / (def.cooldown ?? 1)) * (def.hp + def.shields)) * 1.5 * health(building);
    }, 0);
  return { own, foe: foePower };
}

/** 최근 90초 안에 한 번에 본 가장 많은 적 전투 병력의 힘(정찰로 짐작한 생산량은 더하지 않는다). */
function seenFoePower(state, side, memory) {
  const types = memory.peakTypes ?? memory.foeTypes ?? [];
  if (!types.length || !memory.peakFoe) return 0;
  const each = types.reduce((sum, type) => sum + unitPower(type), 0) / types.length;
  return memory.peakFoe * each;
}

/**
 * 경계 중에 늘리는 생산 건물: 성향의 추가 생산 건물(메카닉의 팩토리 등)이 가스를 먹는데 가스가 모자라면 광물만 드는 기본 생산 건물(배럭·게이트웨이).
 * 가스가 모자라 팩토리를 못 짓는 동안 광물이 500 넘게 쌓인 채 러시를 맞던 문제. 가스가 있으면 그대로 짓는다(벌처는 질럿에 강하다).
 */
function alertProducerFor(state, side, race, persona) {
  const extra = EXTRA_PRODUCER[persona] ?? race.mainProducer;
  return STW_BUILDINGS[extra].gas > state.sides[side].gas ? race.mainProducer : extra;
}

/** 기지 안(어떤 아군 건물이든 지역 방어 거리 안)에 보이는 적 전투 유닛. 공중 유닛·일꾼·지원 유닛은 뺀다. */
function baseIntruders(state, side) {
  const foe = stwOpponent(side);
  const own = state.buildings.filter((building) => building.side === side && building.hp > 0);
  return state.units.filter((unit) => {
    const def = STW_UNITS[unit.type];
    if (unit.side !== foe || unit.hp <= 0 || !def.damage || def.worker || def.flying || def.role === "support" || unit.group === "cargo") return false;
    if (!stwVisible(state, side, unit.x, unit.y)) return false;
    return own.some((building) => Math.hypot(building.x - unit.x, building.y - unit.y) - building.radius <= STW_DEFENSE_REACH);
  });
}

/** 우리 완성된 방어 건물의 힘(defensePower와 같은 셈: √(초당 피해 × 체력·보호막) × 1.5, 남은 체력 반영). */
function ownDefensePower(state, side) {
  return state.buildings.reduce((sum, building) => {
    const def = STW_BUILDINGS[building.type];
    if (building.side !== side || !def.damage || !def.defense || !stwDone(building) || building.hp <= 0) return sum;
    const health = Math.sqrt((building.hp + building.shields) / Math.max(1, building.maxHp + building.maxShields));
    return sum + Math.sqrt(((def.damage * (def.hits ?? 1)) / (def.cooldown ?? 1)) * (def.hp + def.shields)) * 1.5 * health;
  }, 0);
}

/** 모아서 칠 때 필요한 힘(들어온 적의 배수), 모으는 최대 시간(초), 서둘러 나갈 건물 체력 비율. */
const MUSTER_RATIO = 1.2;
const MUSTER_MAX = 25;
const MUSTER_URGENT = 0.35;

/**
 * 기지 안 수비: 들어온 적보다 힘(방어 건물 포함)이 밀리면 새 병력을 적에게서 먼 쪽(본진 앞줄 78 또는 광물 줄 곁 96)에 모은다.
 * 들어온 적의 1.2배가 되거나, 25초가 지나거나, 기지·생산 건물 체력이 35% 아래로 떨어지면 적이 있는 높이로 함께 나간다.
 * 한 번 나가면 적이 기지에서 사라질 때까지 계속 싸운다. 적이 없으면 null(평소 규칙).
 * 예전에는 새 해병이 하나씩 나가 질럿 둘에게 차례로 잡혀, 3분부터 5분까지 해병 약 15기를 뽑고도 질럿 둘만 잡고 무너졌다.
 */
function musterAtHome(state, side, memory) {
  const intruders = baseIntruders(state, side);
  if (!intruders.length) {
    memory.musterSince = undefined;
    memory.musterGo = undefined;
    return null;
  }
  const ownY = (y) => (side === "player" ? y : 100 - y);
  const foeY = ownY(intruders.reduce((sum, unit) => sum + unit.y, 0) / intruders.length);
  const clampY = (y) => Math.max(34, Math.min(97, Math.round(y)));
  if (memory.musterGo) return { y: clampY(foeY) };
  // 완성된 방어 건물(벙커·캐논·성큰)이 있으면 모으지 않는다: 병력이 방어 건물을 두고 물러나면 방어 건물만 홀로 맞는다.
  // 평소 경계 규칙대로 방어 건물 뒤에서 함께 받는다(4게이트 질럿 러시를 벙커 둘과 해병으로 7분까지 막던 대응).
  if (ownDefensePower(state, side) > 0) {
    memory.musterSince = undefined;
    return null;
  }
  const fighters = stwArmy(state, side).fighters;
  const foeArmor = intruders.reduce((sum, unit) => sum + STW_UNITS[unit.type].armor, 0) / intruders.length;
  const ownArmor = fighters.length ? fighters.reduce((sum, unit) => sum + STW_UNITS[unit.type].armor, 0) / fighters.length : 0;
  const own = armyPower(fighters, foeArmor) + ownDefensePower(state, side);
  const foePower = armyPower(intruders, ownArmor);
  memory.musterSince ??= state.time;
  const race = STW_RACES[state.sides[side].race ?? "protoss"];
  const urgent = state.buildings.some((building) => building.side === side && stwDone(building) && (STW_BUILDINGS[building.type].base || race.producers.includes(building.type))
    && building.hp + building.shields < MUSTER_URGENT * (building.maxHp + building.maxShields));
  if (own >= foePower * MUSTER_RATIO || urgent || state.time - memory.musterSince > MUSTER_MAX) {
    // 처음부터 넉넉하면 모으지 않고 바로 싸운다(평소 규칙). 모으던 중이면 함께 나간다.
    if (memory.musterSince === state.time) {
      memory.musterSince = undefined;
      return null;
    }
    memory.musterGo = true;
    return { y: clampY(foeY) };
  }
  return { y: Math.abs(foeY - 78) >= Math.abs(foeY - 96) ? 78 : 96 };
}

/** 은폐 유닛을 내릴 기지: 본 적 건물 가운데 탐지 건물이 없는 기지(본진 먼저, 앞마당은 건물을 본 적이 있을 때만). 없으면 null. */
function undetectedBase(record) {
  const seen = Object.values(record.seen ?? {});
  const watched = (base) => seen.some((item) => item.base === base && STW_BUILDINGS[item.type]?.detector);
  if (!watched("main")) return "main";
  return seen.some((item) => item.base === "natural") && !watched("natural") ? "natural" : null;
}

/** 방어 건물을 count개까지 갖춘다. 프로토스는 포지, 저그는 스포닝 풀, 테란은 배럭이 먼저 있어야 한다. */
function ensureDefense(state, side, race, count) {
  // 적이 이미 기지 안에 있으면 방어 건물을 새로 짓지 않는다: 짓는 중인 건물은 체력이 낮아 금방 부서진다.
  // 그 돈으로 병력을 뽑아 모았다가 함께 친다(musterAtHome). 예전에는 질럿 둘이 들어온 뒤 벙커를 두 번 지었다가 둘 다 잃었다.
  if (baseIntruders(state, side).length) return null;
  const defense = race.id === "protoss" ? "cannon" : race.id === "terran" ? "bunker" : "sunken";
  const prerequisite = STW_BUILDINGS[defense].requires;
  if (prerequisite && !stwHas(state, side, prerequisite)) {
    if (stwOwnBuildings(state, side, prerequisite).length) return null;
    const result = stwCommand(state, side, { type: "build", building: prerequisite });
    return result.ok ? null : STW_BUILDINGS[prerequisite];
  }
  if (stwOwnBuildings(state, side, defense).length >= count) return null;
  const result = stwCommand(state, side, { type: "build", building: defense });
  // 난이도의 방어 건물 한도에 걸리면 기다리지 않는다(비용을 아껴 두면 생산만 멈춘다).
  return result.ok || /한도/.test(result.reason ?? "") ? null : STW_BUILDINGS[defense];
}

function manageArmy(state, side, persona, memory, settings, { holdHome = false, alert = false, shuttleBomb = null } = {}) {
  const record = state.sides[side];
  // 감독 지시(감독 경기의 내 진영만): 운영 성향·총공격·후퇴 수비·주력 구성.
  const directives = directivesOf(state, side);
  const posture = POSTURE[directives?.posture] ?? POSTURE.balanced;
  const mixed = Boolean(directives?.mix?.length);
  // 공격 목표: 건물 우선이면 맞아도 건물부터 깬다(일반 경기의 "건물 강제공격"과 같은 설정). 지시가 없으면 손대지 않는다.
  if (directives?.target) {
    const focus = directives.target === "buildings" ? "buildings" : "fight";
    if ((record.focus ?? "fight") !== focus) stwCommand(state, side, { type: "focus", mode: focus });
  }
  // 기지에 들어온 적에게 지금 힘이 밀리면 하나씩 맞서지 않고 모았다가 함께 친다.
  const muster = musterAtHome(state, side, memory);
  if (muster) {
    if (record.rally !== muster.y) stwCommand(state, side, { type: "move", y: muster.y });
    return;
  }
  // 경계 중이고 앞마당이 없으면 방어 건물 뒤(본진 안쪽, 아군 기준 84)에 모여 싸운다. 방어 건물은 앞줄 가운데(적이 들어오는 길목)에 서므로,
  // 들어온 근접 유닛은 가장 가까운 위협인 방어 건물부터 치고, 병력은 그 뒤에서 쏜다. 앞에 나가 서 있으면 해병·드라군이 질럿에게 먼저 잡힌다.
  const natural = stwNexus(state, side, "natural");
  // 감독의 집결 위치: 본진·앞마당·중앙 전진(앞마당 집결지보다 적진 쪽으로 12칸). 앞마당이 없으면 앞마당 대신 본진.
  if (directives?.rally) {
    const point = directives.rally === "natural" && !natural ? "main" : directives.rally;
    if (point === "forward") {
      const y = stwRallyY(side, "natural", state) + (side === "player" ? -12 : 12);
      if (record.rally !== y) stwCommand(state, side, { type: "move", y });
    } else if (record.rally !== point) stwCommand(state, side, { type: "rally", point });
  } else if (alert && !natural) {
    // 본진 안쪽(방어 건물 뒤, 아군 기준 84). 이동 범위의 뒤쪽 끝(광물 줄 97)까지 물러나면 방어 건물이 놀고 일꾼 곁에서 싸운다.
    const back = HOLD_BACK_Y;
    if (record.rally !== back) stwCommand(state, side, { type: "move", y: back });
  } else {
    const desiredRally = natural || (memory.clearNatural && stwArmy(state, side).fighters.length >= 4) ? "natural" : "main";
    // 고스트 특수전: 출격 전에는 앞마당 벙커 줄 뒤에 선다. 앞마당 집결지(64)는 앞줄 벙커(66)보다 앞이라, 사거리 7 드라군이
    // 벙커 사거리(6) 밖에서 해병만 골라 잡았다(8분 15초에 해병 12기 중 9기를 잃고 드라군 5기를 잡음).
    const behind = persona === "ghost" && natural && stwDone(natural) && !memory.attacking && !stwArmy(state, side).attack.length
      && state.buildings.filter((building) => building.side === side && building.type === "bunker" && building.base === "natural").length >= 2
      ? stwRallyY("player", "natural", state) + GHOST_HOLD_BEHIND : null;
    if (behind !== null) {
      if (record.rally !== behind) stwCommand(state, side, { type: "move", y: behind });
    } else if (record.rally !== desiredRally) stwCommand(state, side, { type: "rally", point: desiredRally });
  }
  const army = stwArmy(state, side);
  const foe = stwOpponent(side);

  // 게릴라 드랍: 쉬는 수송선이 있고 대기 병력이 6기 이상이면 1분 30초마다 한 분대를 광물 줄로(정면 웨이브와 따로).
  // 셔틀 폭탄 드랍 성향은 바탕 성향의 게릴라 드랍을 하지 않는다(셔틀을 모아 한꺼번에 쓴다).
  const dropPlan = shuttleBomb ? null : DROP_PLANS[persona];
  if (dropPlan?.mission === "raid" && army.fighters.length >= 6 && state.time - (memory.lastDrop ?? -999) > 90 && stwDropCheck(state, side, "raid").ok) {
    if (stwCommand(state, side, { type: "drop", ...dropPlan }).ok) memory.lastDrop = state.time;
  }

  // 본진·앞마당이 공격받으면 공격 병력을 불러들인다.
  const own = ["main", "natural"].map((base) => stwNexus(state, side, base)).filter(Boolean);
  const threat = state.units.filter((unit) => unit.side === foe && !STW_UNITS[unit.type].worker && STW_UNITS[unit.type].role !== "support" && own.some((nexus) => Math.hypot(unit.x - nexus.x, unit.y - nexus.y) < 16)).length;
  if (threat >= 3 && army.attack.length && army.attack.length < threat * 1.5) {
    stwCommand(state, side, { type: "retreat" });
    memory.attacking = false;
    if (directives) delete directives.attackAt;
    memory.directedWave = false;
    intent(state, side, `기지에 적 ${threat}기가 들어와 병력을 불러들입니다`);
    return;
  }

  // 총공격: 광물이 바닥나 더 모을 수 없거나 인구가 거의 찼으면 기다릴 이유가 없다.
  const supply = stwSupply(state, side);
  // 인구가 찼어도(92 이상), 아는 적(방어 건물 + 본 병력)의 1.1배에 못 미치고 광물이 400 넘게 남았으면 총공격하지 않는다.
  // 예전에는 인구만 차면 불리한 줄 알면서도 나갔다(리포트 경기 14:00·15:27: 우리 944·1,035 대 기준 1,108, 광물 1,300~1,700 보유).
  // 표본 28판씩: 다크템플러 기습 17 → 19승, 드라군·히드라·바이오닉은 그대로, 경기 시간 +10초쯤.
  const weakAtCap = record.minerals >= 400 && armyPower(army.fighters) < (defensePower(state, side) + seenFoePower(state, side, memory)) * 1.1;
  const allIn = (stwIncome(state, side).minerals < 60 && record.minerals < 100) || (supply.used >= 92 && !weakAtCap);
  // 은폐 근접 유닛(다크템플러)은 적 탐지 건물을 알고 있는 동안 출격에서 빼고 집결지에 남긴다. 탐지 구역으로 들어가면 드러나 체력 낮은
  // 근접 유닛일 뿐인데(리포트 경기: 죽은 11기가 모두 적 기지에서, 그중 7기가 드러난 채), 집결지에서는 보이지 않는 채로 들어오는 적을 받아낸다
  // (그 경기에서 잡은 92기 중 76기가 우리 쪽 절반). 기억한 탐지 건물이 모두 사라지면(본대가 깼으면) 다시 함께 나가고, 총공격에는 모두 나간다.
  const cloakedHold = allIn || !Object.values(record.seen ?? {}).some((item) => STW_BUILDINGS[item.type]?.detector && STW_BUILDINGS[item.type]?.defense)
    ? []
    : [...new Set(army.fighters.filter((unit) => STW_UNITS[unit.type].cloaked && !STW_UNITS[unit.type].flying).map((unit) => unit.type))];
  // 남길 유닛은 출격 규모와 전투력 계산에서도 뺀다(나가지 않을 병력을 세면 모자란 병력으로 나간다).
  if (cloakedHold.length) army.fighters = army.fighters.filter((unit) => !cloakedHold.includes(unit.type));

  // 셔틀·드랍십 폭탄 드랍(CARRIER_BOMB): 쉬는 수송선이 세 기 이상이고 태울 유닛(riders)이 셋째 셔틀까지 타는 양이면 그 유닛만 태워 적 본진에 내리고,
  // 나머지(드라군 등)는 같은 순간 정면으로 보낸다. 셔틀 수에는 상한을 두지 않는다(있는 셔틀은 탈 병력이 있는 한 모두 쓴다).
  if (shuttleBomb && !memory.bombOff) {
    const shuttles = state.units.filter((unit) => unit.side === side && unit.type === shuttleBomb.carrier).length;
    const bombing = (state.ops ?? []).some((op) => op.side === side && op.kind === "bomb" && !op.done);
    // 지난 드랍의 결과: 보낸 수송선의 절반 넘게 잃었으면 이 경기에서는 다시 하지 않는다.
    if (memory.bombSent && !bombing) {
      if (memory.bombCarriers - shuttles > memory.bombSent / 2) memory.bombOff = true;
      memory.bombSent = 0;
    }
    const check = !bombing && !memory.bombOff && threat < 3 ? stwDropCheck(state, side, "bomb") : null;
    // 태울 수 있는 칸: 종류별 상한(limit)까지만 센다. need에 적은 종류는 대기 병력에 그 수만큼 있어야 보낸다.
    const waiting = {};
    for (const unit of check?.ok ? check.passengers : []) waiting[unit.type] = (waiting[unit.type] ?? 0) + 1;
    const seats = shuttleBomb.riders.reduce((sum, type) => sum + Math.min(waiting[type] ?? 0, shuttleBomb.limit?.[type] ?? Infinity) * stwSlots(type), 0);
    const enough = Object.entries(shuttleBomb.need ?? {}).every(([type, count]) => (waiting[type] ?? 0) >= count);
    // 은폐 유닛 드랍(undetected): 지금까지 본 적 건물 가운데 탐지 건물이 없는 기지에만 내린다(본진 먼저, 본진에 있으면 건물을 본 앞마당).
    // 두 기지 모두 탐지 건물을 봤으면 보내지 않는다. 옵저버·오버로드 같은 움직이는 탐지와 아직 못 본 건물은 알 수 없다.
    const dropBase = shuttleBomb.undetected ? undetectedBase(record) : "main";
    if (check?.ok && dropBase && enough && check.carriers.length >= shuttleBomb.min && seats > (shuttleBomb.min - 1) * 8) {
      if (stwCommand(state, side, { type: "drop", mission: "bomb", target: shuttleBomb.target, base: dropBase, sync: true, riders: shuttleBomb.riders, riderLimit: shuttleBomb.limit }).ok) {
        memory.bombs = (memory.bombs ?? 0) + 1;
        memory.bombSent = state.units.filter((unit) => unit.side === side && unit.type === shuttleBomb.carrier && unit.op !== undefined).length;
        memory.bombCarriers = shuttles;
        // 못 탄 병력은 드랍 명령이 정면으로 내보냈다(정면이 맞붙는 순간 셔틀이 들어간다).
        const front = stwArmy(state, side).attackers.length;
        if (front) {
          memory.attacking = true;
          memory.waveStart = front;
        }
        return;
      }
    }
  }

  // 오버로드 폭탄 드랍(MASS_BOMB): 띄울 오버로드가 여섯 기 이상이고 그만큼을 채울 병력이 모이면 정면 웨이브와 상관없이 바로 보낸다.
  const massBomb = MASS_BOMB.personas.has(persona) && !memory.bombOff;
  if (massBomb) {
    const overlords = stwOwnBuildings(state, side, "overlord").length + state.units.filter((unit) => unit.side === side && unit.type === "overlord").length;
    const bombing = (state.ops ?? []).some((op) => op.side === side && op.kind === "bomb" && !op.done);
    // 지난 드랍의 결과: 보낸 오버로드의 절반 넘게 잃었으면 이 경기에서는 다시 하지 않는다.
    if (memory.bombSent && !bombing) {
      if (memory.bombOverlords - overlords > memory.bombSent / 2) memory.bombOff = true;
      memory.bombSent = 0;
    }
    const ready = stwResearchDone(state, side, "ventral") && (stwResearchDone(state, side, "pneumatized") || state.time > MASS_BOMB.waitSpeedUntil);
    const check = ready && !bombing && !memory.bombOff && threat < 3 ? stwDropCheck(state, side, "bomb") : null;
    // 여섯 기째까지 타게 되는 병력(5기를 채우고 한 칸 이상)이 모이면 보낸다.
    if (check?.ok && check.carriers.length >= MASS_BOMB.min && check.passengers.reduce((sum, unit) => sum + stwSlots(unit.type), 0) > (MASS_BOMB.min - 1) * 8) {
      if (stwCommand(state, side, { type: "drop", mission: "bomb", target: MASS_BOMB.target, sync: false }).ok) {
        memory.bombs = (memory.bombs ?? 0) + 1;
        memory.bombSent = state.units.filter((unit) => unit.side === side && unit.type === "overlord" && unit.op !== undefined).length;
        memory.bombOverlords = overlords;
        // 다 태우고 남은 병력이 있으면 같은 순간 정면으로 보내 시선을 끈다.
        const rest = stwArmy(state, side);
        if (rest.fighters.length >= 8 && stwCommand(state, side, { type: "attack" }).ok) {
          memory.attacking = true;
          memory.waveStart = stwArmy(state, side).attackers.length;
        }
        return;
      }
    }
  }

  // 감독 지시: 후퇴·수비 동안은 병력을 불러들이고 나가지 않는다.
  if (directives?.holdUntil !== undefined) {
    if (state.time < directives.holdUntil) {
      if (army.attack.length) stwCommand(state, side, { type: "retreat" });
      memory.attacking = false;
      memory.directedWave = false;
      intent(state, side, `감독 지시로 수비 중 · ${Math.ceil(directives.holdUntil - state.time)}초 남음`);
      return;
    }
    delete directives.holdUntil;
  }
  // 감독 지시: 총공격. 출격 조건을 보지 않고 지금 나가고, 그 공격이 끝날 때까지 시야 판단으로 돌아서지 않는다.
  if (directives?.attackAt !== undefined && !memory.directedWave) {
    if (!army.fighters.length && !army.attackers.length) {
      delete directives.attackAt;
      intent(state, side, "총공격할 병력이 없습니다");
      return;
    }
    if (army.fighters.length) stwCommand(state, side, { type: "attack" });
    memory.attacking = true;
    memory.directedWave = true;
    memory.waveStart = stwArmy(state, side).attackers.length;
    intent(state, side, `감독 지시로 총공격 · ${memory.waveStart}기`);
    return;
  }
  if (memory.attacking) {
    // 시야 판단: 공격 병력 곁(12칸)에 보이는 적 전투 병력과 방어 건물의 힘이 우리 공격 병력보다 크게 앞서면(우리 < 적 × 0.6)
    // 맞붙기 전이라도 물러난다. 짐작이 아니라 눈앞의 실제 적으로 따진다. 예전에는 싸워서 병력의 65%를 잃은 뒤에야 물러났다
    // (4:04에 저글링 11기가 질럿 8기에 들어가 전멸). 물러난 뒤 45초 동안은 그때 본 적보다 1.25배 넘게 강해져야 다시 나간다.
    // 운영 성향이 철수 기준을 바꾸고(공격적 0.45 · 균형 0.6 · 수비적 0.8), 감독의 총공격은 돌아서지 않는다.
    const sight = !allIn && !memory.directedWave && army.attackers.length ? sightBalance(state, side, army.attackers) : null;
    if (sight && sight.foe > 0 && sight.own < sight.foe * posture.sight) {
      stwCommand(state, side, { type: "retreat" });
      memory.attacking = false;
      memory.abortedAt = state.time;
      memory.abortFoe = sight.foe;
      memory.aborts = (memory.aborts ?? 0) + 1;
      intent(state, side, `눈앞의 적이 더 강해 물러납니다 · 우리 힘이 적의 ${(sight.own / sight.foe).toFixed(1)}배`);
      return;
    }
    // 지원 유닛은 세지 않는다. 싸우는 유닛이 출격 때의 35% 아래로 줄면 후퇴.
    if (!army.attackers.length || (!allIn && army.attackers.length < Math.max(1, memory.waveStart * 0.35))) {
      if (army.attack.length) stwCommand(state, side, { type: "retreat" });
      memory.attacking = false;
      memory.wave += 1;
      intent(state, side, army.attackers.length ? `출격 병력을 많이 잃어 물러납니다 · ${army.attackers.length}/${memory.waveStart}기 남음` : "출격 병력이 모두 쓰러졌습니다");
      if (memory.directedWave && directives) delete directives.attackAt;
      memory.directedWave = false;
      // 저글링 위주 공격이 방어 건물을 낀 수비에 막혔으면 운영으로 돌아선다(9분 전, 한 경기에 한 번).
      const defensesSeen = Object.values(record.seen).some((item) => STW_BUILDINGS[item.type]?.damage);
      if (record.race === "zerg" && state.time < 540 && memory.macroUntil === undefined && (memory.waveLings ?? 0) >= 0.5 && defensesSeen) {
        memory.macroUntil = state.time + 240;
        memory.macroFrom = state.time;
      }
      // 제대로 모은 물량(성향별 기준 이상)이 막힌 횟수. 전략 전환은 이것으로 판단한다.
      if (memory.waveStart >= (BIG_WAVE[persona] ?? 16)) memory.bigFails = (memory.bigFails ?? 0) + 1;
    }
    if (allIn && army.fighters.length >= 4 && army.attackers.length) stwCommand(state, side, { type: "attack" });
    // 저글링 물량은 끊임없이 밀어붙인다: 싸우는 동안 새로 나온 저글링이 12기 모이면 바로 뒤따라 보낸다.
    else if (persona === "ling" && army.fighters.length >= 12 && army.attackers.length) stwCommand(state, side, { type: "attack" });
    if (memory.attacking) intent(state, side, `${memory.directedWave ? "감독 지시로 " : ""}공격 중 · ${army.attackers.length}기`);
    return;
  }
  if (holdHome && !allIn) {
    if (army.attack.length) stwCommand(state, side, { type: "retreat" });
    memory.attacking = false;
    intent(state, side, "탐지 수단이 없어 집에서 기다립니다");
    return;
  }
  // 질럿 러시는 테란 상대로 첫 공격을 8기가 모였을 때 한꺼번에 보낸다. 4기씩 나눠 3분에 벙커로 들어가 셋을 잃고,
  // 그 뒤 벙커 둘과 해병이 쌓여 7분 공격도 막혔다(실험실: 질럿 8기는 해병 12 + 벙커 2, 5:00 바이오 해병 9 + 메딕 5를 이긴다).
  const versusTerran = state.sides[stwOpponent(side)].race === "terran";
  const waves = record.plan?.waves ?? (persona === "rush" && versusTerran ? RUSH_WAVES_VS_TERRAN : WAVES[persona]);
  // 목록이 끝난 뒤에는 실패할 때마다 출격 규모를 4기씩 키운다(최대 40기).
  const listed = waves[Math.min(memory.wave, waves.length - 1)] + Math.max(0, memory.wave - waves.length + 1) * 4;
  // 적 방어 건물(캐논·벙커·성큰)을 본 만큼 더 모아서 간다(하나당 4기, 최대 12기). 방어 건물은 기지 전체를 지키므로 소수로 찔러 봐야 손해다.
  const defenses = Object.values(record.seen).filter((memoryItem) => STW_BUILDINGS[memoryItem.type]?.damage).length;
  let size = allIn ? 1 : Math.round(Math.min(WAVE_CAP[persona] ?? 40, listed + Math.min(12, defenses * 4)) * settings.waveScale * posture.size);
  // 경계 중에는 짐작한 적 병력보다 전투력이 넉넉히(1.5배) 앞설 때까지 집에서 버틴다(보이지 않는 적 본진의 병력까지 센다).
  // 수로만 세면 해병 16기가 질럿 8기를 이길 줄 알고 나갔다가 열린 곳에서 녹는다.
  // 적 전투 병력이 우리 진영 절반에 보이면(웨이브가 들어오는 중) 나가지 않고 방어 건물 곁에서 먼저 받아친다. 길 한가운데서 맞붙으면 방어 건물이 놀고, 저글링처럼 열린 곳에서 약한 병력은 녹는다.
  const ownArmor = army.fighters.length ? army.fighters.reduce((sum, unit) => sum + STW_UNITS[unit.type].armor, 0) / army.fighters.length : 0;
  const estimate = alert && !allIn ? foeArmyEstimate(state, side, memory, ownArmor) : null;
  const outgunned = estimate !== null && (armyPower(army.fighters, estimate.armor) < estimate.power * 1.5 || incomingWave(state, side));
  // 방어 건물 앞에서는 수가 아니라 힘을 본다: 본 적 방어 건물(캐논·벙커·성큰)의 힘과 최근 본 적 병력의 힘을 더한 것보다
  // 우리 전투력이 커야 나간다. 출격 규모만 보고 캐논 7~8개가 선 앞마당에 들이받아 두 번에 걸쳐 병력을 다 잃었다(사람의 캐논 수비 + 캐리어).
  // 방어 건물을 못 봤어도 같은 규칙으로 본다: 최근 본 적 병력보다 힘이 모자라면 나가지 않는다. 예전에는 방어 건물을 봐야만 따져서,
  // 저그가 4분에 저글링 16기를 해병·메딕에 던져 잃고 무너지는 일이 잦았다(바이오닉이 저그를 100% 이겼다).
  // 저그는 8분 전에 본 병력만으로 판단하지 않는다(정찰 뒤 생산 건물이 더 뽑았다). 경계 때 쓰는 짐작(정찰 + 그 뒤 생산량)과 견줘 큰 쪽을 쓴다.
  // 저글링을 해병·벙커에 던져 잃던 문제(빠른 저글링 승률 8% → 27%, 히드라 50% → 65%). 프로토스·테란에도 쓰면 이른 압박을 못 해
  // 프로토스 성향 평균이 52%에서 44%로 떨어져 저그만 쓴다(평원, 성향마다 다른 종족 상대 24~26판).
  const foeSeen = Math.max(seenFoePower(state, side, memory), !estimate && record.race === "zerg" && persona !== "ling" && state.time < 480 ? foeArmyEstimate(state, side, memory).power : 0);
  // 저글링 물량은 쉬지 않고 밀어붙이는 성향이라 예전 규칙(본 방어 건물이 있을 때만, 보정 없이)을 그대로 쓴다.
  // 새 규칙을 쓰면 너무 망설여 승률이 50%에서 29%(협곡·황금 앞마당 13%)로 떨어졌다.
  const fortified = persona === "ling"
    ? !allIn && !estimate && defensePower(state, side) > 0 && armyPower(army.fighters, 0, false) < (defensePower(state, side) + seenFoePower(state, side, memory)) * 1.1
    : !allIn && !estimate && armyPower(army.fighters) < (defensePower(state, side) + foeSeen) * 1.1;
  // 기지에 적이 3기 이상 들어와 있으면 나가지 않고 집에서 받아친다. 총공격 조건(광물 바닥)과 기지 방어(후퇴)가 번갈아 걸려
  // 2초마다 공격·후퇴를 오가며 병력이 길에서 녹던 문제.
  // 히드라·하이브·울트라·뮤탈 운영은 저글링을 반 기로 센다(인구 0.5). 그대로 세면 "14기"가 저글링 14기라 4분에 저글링만으로 나갔다.
  const fighterCount = HALF_LING.has(persona) ? army.fighters.reduce((sum, unit) => sum + (unit.type === "zergling" ? 0.5 : 1), 0) : army.fighters.length;
  const lingsIntoBio = !allIn && lingsVersusBio(state, side, memory, army.fighters);
  // 운영 전환 중에는 드론 30기와 앞마당이 갖춰질 때까지 나가지 않는다(그 사이 막힌 수비에 다시 던지지 않는다).
  // 시야 판단으로 물러난 뒤 45초 동안은 그때 본 적보다 1.25배 넘게 강해져야 다시 나간다(물러났다 바로 다시 들어가는 왕복을 막는다).
  const abortHold = !allIn && memory.abortedAt !== undefined && state.time - memory.abortedAt < 45 && armyPower(army.fighters) < (memory.abortFoe ?? 0) * 1.25;
  const macroHold = !allIn && memory.macroUntil !== undefined && state.time < memory.macroUntil && (record.probes < 30 || !stwNexus(state, side, "natural"));
  // 고스트 특수전: 락다운을 쓸 수 있는(에너지 100 이상) 고스트가 넷 모일 때까지 방어 건물 곁에서 기다린다. 14분이 지나면 그냥 나간다.
  const ghostHold = persona === "ghost" && !mixed && !allIn && state.time < 840
    && (!stwResearchDone(state, side, "lockdown") || army.fighters.filter((unit) => unit.type === "ghost" && unit.energy >= STW_SPELLS.lockdown.energy).length < 4);
  // 럴커 저글링: 럴커가 넷 모일 때까지 나가지 않는다(저글링만으로 먼저 나가 녹지 않게). 10분이 지나면 그냥 나간다.
  const lurkerHold = persona === "lurker" && !mixed && !allIn && state.time < LURKER_HOLD_UNTIL && army.fighters.filter((unit) => unit.type === "lurker").length < LURKER_FIRST_WAVE;
  if (fighterCount >= size && !outgunned && !fortified && !lingsIntoBio && !macroHold && !abortHold && !ghostHold && !lurkerHold && threat < 3) {
    const value = (type) => STW_UNITS[type].minerals + STW_UNITS[type].gas;
    const total = army.fighters.reduce((sum, unit) => sum + value(unit.type), 0);
    memory.waveLings = total ? army.fighters.reduce((sum, unit) => sum + (unit.type === "zergling" ? value(unit.type) : 0), 0) / total : 0;
    // 폭탄 드랍 성향은 쉬는 수송선이 둘 이상이면 출격과 동시에 폭탄 드랍(남은 병력은 정면으로).
    if (dropPlan?.mission === "bomb" && stwDropCheck(state, side, "bomb").ok) stwCommand(state, side, { type: "drop", ...dropPlan });
    else stwCommand(state, side, cloakedHold.length ? { type: "attack", hold: cloakedHold } : { type: "attack" });
    keepHomeGuard(state, side, record);
    memory.attacking = true;
    memory.waveStart = stwArmy(state, side).attackers.length;
    intent(state, side, `출격 · ${memory.waveStart}기`);
  } else if (state.supervise && side === "player") {
    const have = Math.round(fighterCount);
    intent(state, side, threat >= 3 ? `기지에 들어온 적 ${threat}기를 받아칩니다`
      : outgunned ? "들어오는 적이 더 강해 집에서 버팁니다"
        : fortified ? `적 방어선과 병력이 더 강해 병력을 모읍니다 · ${have}기`
          : lingsIntoBio ? "저글링으로는 바이오닉을 이기기 어려워 더 모읍니다"
            : macroHold ? "운영으로 돌아서는 중이라 일꾼과 앞마당을 먼저 갖춥니다"
              : abortHold ? "물러난 뒤라 그때 본 적보다 강해질 때까지 기다립니다"
                : ghostHold ? "락다운을 쓸 고스트 넷을 기다립니다"
                  : lurkerHold ? "럴커 넷을 기다립니다"
                    : `병력을 모으는 중 · ${have}/${size}기`);
  }
}

/**
 * 저그가 저글링 위주로 해병·메딕(바이오)에 들이받는지: 우리 병력 값이 짐작한 적 병력 값의 2배(파이어뱃이 있으면 2.5배)에 못 미치면 나가지 않는다.
 * 실험실(시드 3판): 해병 9·메딕 5(825)는 저글링 30기(1.8배)부터 이기고 24기(1.5배)까지는 전패. 파이어뱃 1기가 섞이면 발업 저글링 36기(2.1배)가 필요하다.
 * 5:00에 저글링 22·히드라 3(1.7배)으로 스팀팩 바이오에 들어가 30초 만에 저글링 5기만 남던 문제. 적 병력을 못 봤으면 정찰 + 그 뒤 생산량으로 짐작한다.
 */
function lingsVersusBio(state, side, memory, fighters) {
  if (state.sides[side].race !== "zerg" || !fighters.length) return false;
  const value = (type) => STW_UNITS[type].minerals + STW_UNITS[type].gas;
  const ownValue = fighters.reduce((sum, unit) => sum + value(unit.type), 0);
  const lingValue = fighters.reduce((sum, unit) => sum + (unit.type === "zergling" ? value(unit.type) : 0), 0);
  if (lingValue < ownValue * 0.5) return false;
  const estimate = foeArmyEstimate(state, side, memory);
  const types = memory.foeTypes ?? [];
  if (!types.length) return false;
  const bio = types.filter((type) => type === "marine" || type === "medic" || type === "firebat").length;
  if (bio < types.length * 0.5) return false;
  const foeValue = estimate.count * (types.reduce((sum, type) => sum + value(type), 0) / types.length);
  return ownValue < foeValue * (types.includes("firebat") ? 2.5 : 2);
}

/** 상대에게 수송선이 있으면(최근 5분 안에 봤거나 드랍을 맞았으면) 출격할 때 대기 병력 4기를 집에 남긴다. AI만 쓴다. */
function keepHomeGuard(state, side, record) {
  if (record.sawTransportAt === undefined || state.time - record.sawTransportAt > 300) return;
  const attackers = stwArmy(state, side).attackers;
  if (attackers.length < 8) return;
  // 원거리·대공 유닛을 먼저 남긴다(수송선과 내린 병력을 함께 막도록).
  const guards = [...attackers].sort((a, b) => Number(STW_UNITS[b.type].targets === "both") - Number(STW_UNITS[a.type].targets === "both") || STW_UNITS[a.type].minerals - STW_UNITS[b.type].minerals).slice(0, 4);
  for (const unit of guards) unit.group = "rally";
}
