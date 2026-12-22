// 스타드래프트 엔진 상태의 TypeScript 표면 타입.
export type StwSide = "player" | "enemy";
export type StwDifficulty = "beginner" | "easy" | "normal" | "hard" | "master" | "pro";
export type StwRaceId = "protoss" | "terran" | "zerg";
export type StwArmyType = "zealot" | "dragoon" | "templar" | "dark" | "archon" | "darkArchon" | "observer" | "shuttle" | "reaver" | "scout" | "corsair" | "carrier" | "arbiter"
  | "marine" | "firebat" | "medic" | "ghost" | "vulture" | "tank" | "goliath" | "wraith" | "dropship" | "vessel" | "valkyrie" | "battlecruiser"
  | "zergling" | "hydra" | "lurker" | "ultra" | "overlord" | "mutalisk" | "scourge" | "guardian" | "devourer" | "queen" | "defiler" | "infested" | "broodling";
export type StwUnitType = StwArmyType | "probe" | "scv" | "drone";
export type StwBuildingType = "nexus" | "pylon" | "gateway" | "assimilator" | "core" | "forge" | "cannon" | "citadel" | "archives" | "robo" | "bay" | "stargate" | "beacon" | "tribunal"
  | "cc" | "depot" | "refinery" | "barracks" | "ebay" | "bunker" | "turret" | "academy" | "comsat" | "factory" | "shop" | "armory" | "starport" | "science"
  | "hatchery" | "hatch" | "overlord" | "extractor" | "pool" | "evo" | "sunken" | "spore" | "den" | "spire" | "nest" | "mound" | "cavern";
export type StwProducerType = "gateway" | "robo" | "stargate" | "barracks" | "factory" | "starport" | "hatchery" | "hatch";
export type StwBuildChoice = Exclude<StwBuildingType, "nexus"> | "expand";
export type StwResearchId = "weapons1" | "armor1" | "weapons2" | "shields1" | "range" | "charge" | "storm" | "scarab" | "carrierCapacity" | "stasis" | "maelstrom"
  | "irradiate" | "emp" | "yamato" | "lockdown" | "personnelCloak" | "hive" | "ventral" | "greaterSpire" | "ensnare" | "broodling" | "plague"
  | "infWeapons1" | "infArmor1" | "infWeapons2" | "stim" | "u238" | "siege" | "ion" | "wraithCloak"
  | "lair" | "metabolic" | "adrenal" | "spines" | "augments" | "lurkerAspect" | "pneumatized" | "chitin" | "zMelee1" | "zMissile1" | "zCarapace1" | "zMelee2" | "zMissile2";
export type StwRallyId = "main" | "natural" | "center" | "forward";
export type StwCheck = { ok: boolean; reason?: string };

export type StwFocus = "fight" | "buildings";

export type StwUnit = {
  id: number;
  kind: "unit";
  side: StwSide;
  type: StwUnitType;
  /** 따로 둔 부대(유닛 종류). 그 부대의 자리에 선다. */
  squad?: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  radius: number;
  heading: number;
  energy: number;
  /** walk: 침투 중(교전 없이 가장자리를 따라 걷는다). */
  group: "rally" | "attack" | "scout" | "drop" | "cargo" | "board" | "walk";
  /** 따로 옮기는 부대: 길을 막는 아군이 비켜 준다. */
  passing?: boolean;
  targetId: number | null;
  /** 마지막으로 맞은 경기 시각(초). */
  lastHit: number;
  sieged?: boolean;
  siegeUntil?: number;
  healTargetId?: number | null;
  /** 테란 기계 유닛: 커맨드 센터 곁에 머문 시간(초)과 이번 틱에 SCV가 고치는 중인지. */
  repairWait?: number;
  repairing?: boolean;
  stimAt?: number;
  burrowed?: boolean;
  burrowUntil?: number;
  /** 숨은 럴커가 사거리 밖의 가장 가까운 적 유닛을 지켜본 기록(1초마다 거리를 재서 다가오는지 판단). */
  burrowWatch?: { d: number; at: number; closing: boolean };
  /** 범위 마법이 노리는, 사거리 조금 밖의 자리(그 자리가 사거리에 들 때까지 걸어간다). */
  castWalk?: { x: number; y: number; range: number; at: number };
  /** 마법을 쓸 수 있는데 사거리 안에서 아무것도 못 쓰기 시작한 때, 쓸 대상이 없어 뒤로 물러나 있는 끝 시각. */
  castIdleSince?: number;
  castHoldUntil?: number;
  /** 다친 유닛의 회피가 끝나는 시각(회피 중일 때만), 다시 회피할 수 있게 되는 시각. */
  fleeUntil?: number;
  fleeRestUntil?: number;
  /** 이 유닛에게 달려든 적 스커지 수와 세기 시작한 시각, 포기하는 수(계속 격추되면 스커지가 이 목표를 잠시 포기한다). */
  scourgeTried?: { count: number; at: number; limit: number };
  /** 퀸이 더 비싼 브루들링 대상을 기다리기 시작한 때. */
  broodWait?: number;
  stunUntil?: number;
  stasisUntil?: number;
  ensnareUntil?: number;
  plagueUntil?: number;
  irradiateUntil?: number;
  matrix?: { hp: number; until: number };
  acid?: { stacks: number; until: number };
  cargo?: number[];
  bornAt?: number;
  escort?: boolean;
  /** 동행 오버로드 가운데 집결지에서 대기하는 것(2기째부터). 공격 병력을 따라가지 않고 드랍에 먼저 쓰인다. */
  standby?: boolean;
  op?: number;
  raid?: number;
  bomb?: StwDropTarget;
  scoutPhase?: "out" | "back" | null;
  /** 떠 있는 오버로드의 둥지 자리(main-N, natural-N)와 그 안의 칸. 떠 있어도 자리를 잡아 둔다. */
  nest?: string;
  perch?: number;
  /** 출발 전 탑승: 타러 가는 수송선 id. */
  boardTo?: number;
  /** 수송선: 태우기로 정했지만 아직 타지 않은 병력 id. */
  boarding?: number[];
  /** 폭탄 드랍으로 함께 날아가는 동안 맞추는 속도(가장 느린 수송선). */
  groupSpeed?: number;
  /** 되돌리기로 돌아오는 정찰(자원 정찰 보고를 하지 않는다). */
  scoutRecalled?: boolean;
  scoutMode?: "resources";
  scoutPath?: { x: number; y: number }[];
  hitBy?: number;
  hitAt?: number;
  threatScanAt?: number;
  approach?: { id: number; x: number; y: number; at: number };
  blocked?: { id: number; until: number };
};

export type StwBuilding = {
  id: number;
  kind: "building";
  side: StwSide;
  type: StwBuildingType;
  x: number;
  y: number;
  /** 건물 자리 키(main-N, natural-N, geyser-N). 오버로드는 한 자리(둥지)에 여럿이 모인다. */
  slot?: string;
  /** 오버로드: 둥지 안의 칸(0~3). */
  perch?: number;
  base: "main" | "natural";
  radius: number;
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  progress: number;
  queue: { unit: "probe" | "scv" | "drone"; remaining: number }[];
  line: StwArmyType | null;
  current: { unit: StwArmyType; remaining: number; total: number } | null;
  research: { id: StwResearchId; remaining: number } | null;
  blocked: string | null;
  targetId: number | null;
  /** 마지막으로 맞은 경기 시각(초). */
  lastHit: number;
};

export type StwEffect = { kind: "slash" | "plasma" | "photon" | "shock" | "scarab" | "warp" | "death" | "collapse" | "bullet" | "flame" | "grenade" | "tankshot" | "shell" | "stim" | "scan" | "bite" | "spine" | "spines" | "tentacle" | "laser" | "neutron" | "glaive" | "flak" | "sporeShot" | "burst"
    | "interceptor" | "yamato" | "spell"; side: StwSide; x1: number; y1: number; x2: number; y2: number; ttl: number; max: number; radius?: number; attackerId?: number; targetId?: number; spell?: string;
    /** 캐리어 공격: 날아가는 인터셉터 수(4, 수용량 연구 뒤 8). */
    count?: number };
export type StwScan = { id: number; side: StwSide; x: number; y: number; radius: number; ttl: number };
export type StwStorm = { id: number; side: StwSide; x: number; y: number; ttl: number };
/** 땅에 남는 마법 구역(다크 스웜). */
export type StwZone = { id: number; kind: "swarm"; side: StwSide; x: number; y: number; radius: number; ttl: number; max: number };
export type StwIntel = { race?: StwRaceId; time: number; buildings: Partial<Record<StwBuildingType, number>>; units: Record<StwArmyType, number>; research: { id: StwResearchId; status: string }[]; probes: number };
export type StwSeen = { id: number; type: StwBuildingType; x: number; y: number; base: string; radius: number; at: number };
/** 방어 건물을 지을 쪽: 전방(앞마당, 없으면 본진 앞줄), 후방(본진 광물 줄 좌우 전용 자리 → 본진 뒤쪽부터). */
export type StwDefenseSpot = "front" | "rear";

export type StwStats = { minerals: number; gas: number; produced: number; lost: number; kills: number; buildingsLost: number; buildingsDestroyed: number; storms: number; overkill: number; workersLost?: number; workersKilled?: number; valueLost?: number; supplyPeak?: number; spells?: number; repaired?: number; repairCost?: number };
export type StwDropMission = "raid" | "bomb";
export type StwDropTarget = "main" | "natural" | "tech" | "alternate" | "production";
export type StwDropPlan = { mission: StwDropMission; target: StwDropTarget; repeat: boolean; sync: boolean };
/** 진행 중인 수송 작전. */
/** 작전: 게릴라 드랍(raid)·폭탄 드랍(bomb)·걸어서 침투(walk). */
export type StwOp = { id: number; side: StwSide; kind: StwDropMission | "walk"; target: StwDropTarget; base: "main" | "natural"; transports: number[]; riders: number[]; phase: "load" | "out" | "fight" | "pickup" | "home" | "gather" | "in"; since: number; sync: boolean; repeat: boolean; value: number };

export type StwSideState = {
  id: StwSide;
  minerals: number;
  gas: number;
  probes: number;
  bases: { main: { minerals: number }; natural: { minerals: number } };
  research: Partial<Record<StwResearchId, "running" | "done">>;
  /** 집결지: 이름표(AI) 또는 아군 기준 세로 위치(플레이어가 지도를 눌러 고름). */
  rally: StwRallyId | number;
  autoWave: number;
  /** 후퇴 명령으로 자동 출격이 잠시 멈췄는지(출격·전진·자동 출격 재선택으로 풀린다). */
  autoWaveHold?: boolean;
  intel: StwIntel | null;
  seen: Record<string, StwSeen>;
  race: StwRaceId;
  escort: boolean;
  /** 동행 수: 2 또는 "all"(전체). 없으면 켜짐 = 1기. */
  escortMode?: 2 | "all";
  /** 유닛 종류별로 따로 둔 부대: { 종류: { y } }. */
  squads?: Partial<Record<string, { y: number; guard?: boolean; spots?: { x: number; y: number }[] }>>;
  /** 공격 목표: 교전 우선(기본) 또는 건물 우선. */
  focus?: StwFocus;
  /** 감독 지시(감독 경기의 내 진영만). */
  directives?: StwDirectives;
  /** AI 의도 줄: 지금 무엇을 하려는지(감독 경기의 내 진영만). */
  intent?: { text: string; at: number };
  /** 감독 지시 기록. */
  directiveLog?: StwDirectiveNote[];
  /** 주력 구성 가운데 아직 못 뽑는 유닛의 테크 진행(감독 경기). */
  mixStatus?: string[] | null;
  persona: "rush" | "dragoon" | "templar" | "dark" | "robo" | "bio" | "mech" | "tankbio" | "vulture" | "ling" | "hydra" | "pool" | "ultra" | null;
  /** 최상급 AI가 밟는 따라 하기 계획(stardraft-learn.js의 stwLearnPlan). */
  plan?: { id: string; race: StwRaceId; base: string; tag: string; order: unknown[]; waves: number[] };
  sawCloakAt?: number;
  sawAirAt?: number;
  sawTransportAt?: number;
  droppedAt?: number;
  dropPlan?: StwDropPlan;
  raidRelaunchAt?: number;
  /** 실험실: 인구 건물 없이 더하는 인구 상한. */
  bonusSupply?: number;
  stats: StwStats;
  /** AI의 기억(전략 전환 기록 등). 플레이어 쪽은 null. */
  ai?: {
    switched?: { from: string; to: string; at: number };
    /** 정찰 대응 모드: 정찰로 읽은 상대 전략들(바뀔 때마다 하나씩). */
    reads?: { persona: string; at: number }[];
    /** 정찰 대응 모드: 맞대응으로 갈아탄 기록(read = 그때 읽은 상대 전략). */
    reacts?: { from: string; to: string; read: string; at: number }[];
  } | null;
};

export type StwLogEntry = { id: number; time: number; side: StwSide; text: string; tone: "info" | "good" | "warn" | "danger" | "order" };

/** 경기 기록 한 점(10초마다): 양쪽 인구, 병력 가치(광물 + 가스, 일꾼 제외), 일꾼 수. */
export type StwHistoryPoint = { t: number } & Record<StwSide, { supply: number; army: number; workers: number; minerals?: number; gas?: number; mix?: Partial<Record<StwUnitType, number>> }>;
/** 재현 정보: 경기를 만든 설정(또는 실험실 설정)과 사람이 내린 명령 [틱, 진영, 명령]. */
export type StwReplayInfo = { setup?: Record<string, unknown>; scenario?: Record<string, unknown>; commands: [number, StwSide, StwCommand][] };

/** 맵 이름: 평원, 협곡, 황금 앞마당. */
export type StwMapId = "plain" | "canyon" | "gold";

type StwSpot = { x: number; y: number };

/** 맵 묶음(stardraft-data.js의 STW_MAPS). 좌표는 아군 기준. */
export type StwMapData = {
  id: StwMapId;
  name: string;
  note: string;
  layout: {
    mainNexus: StwSpot;
    naturalNexus: StwSpot;
    mainMinerals: StwSpot;
    naturalMinerals: StwSpot;
    geysers: (StwSpot & { base: "main" | "natural" })[];
    mainSlots: (StwSpot & { blocked?: boolean })[];
    guardSlots: StwSpot[];
    naturalSlots: StwSpot[];
  };
  rallyRange: { min: number; max: number };
  enemyBaseY: number;
  rallyPoints: { id: string; name: string; short: string; y: number }[];
  naturalMinerals: number;
  naturalRate: number;
  /** 협곡의 좁은 길: y가 from~to인 구간은 가로 inset~(40 - inset)만 지상 유닛이 선다. */
  corridor: { from: number; to: number; taper: number; inset: number } | null;
};

export type StwState = {
  /** 맵 이름(없으면 평원). */
  map?: StwMapId;
  time: number;
  history?: StwHistoryPoint[];
  replay?: StwReplayInfo;
  /** 양쪽이 성공한 명령 [시각, 진영, 명령]: 리포트의 빌드 순서. */
  chronicle?: [number, StwSide, StwCommand & { at?: string }][];
  /** 실험실에서 세운 경기(저장·전적 제외). */
  lab?: { placement: "clash" | "home"; control: { player: "manual" | "ai"; enemy: "fight" | "ai" } };
  /** AI 대 AI 관전 경기(양쪽 AI 운영, 사람은 조작하지 않고 전장 전체를 본다). */
  /** AI가 맡은 진영. */
  aiSides: ("player" | "enemy")[];
  spectate?: boolean;
  /** 감독 경기: 내 진영도 AI가 운영하고, 사람은 전략·주력 구성·운영 성향과 개략적인 지시만 내린다. */
  supervise?: boolean;
  /** 오늘의 대전 경기(그 날짜와 내 종족). 화면 전용 표시: 이어하기 저장·전적·최근 경기에 넣지 않고, 이기면 순위표에 올린다. */
  daily?: { date: string; race: StwRaceId };
  /** 다시 보기로 재생 중인 지난 경기(화면 전용 표시. 엔진 규칙에는 쓰지 않는다). sameBuild: 기록할 때와 같은 게임 판인지. */
  replayView?: { result: "won" | "lost" | "draw"; at: number; sameBuild: boolean };
  /** 정찰 대응 모드인 진영: 이 진영의 AI는 정찰로 상대 전략을 읽고 맞대응 전략으로 갈아탄다. */
  scoutReact?: ("player" | "enemy")[];
  hiddenEnemyRace?: boolean;
  difficulty: StwDifficulty;
  status: "playing" | "over";
  winner: StwSide | "draw" | null;
  sides: Record<StwSide, StwSideState>;
  units: StwUnit[];
  buildings: StwBuilding[];
  storms: StwStorm[];
  zones?: StwZone[];
  ops?: StwOp[];
  scans?: StwScan[];
  stalemate?: number;
  /** 마지막으로 무엇이든 피해를 입은 시각(자원이 바닥난 뒤 싸움이 멈췄는지 판단). */
  lastDamageAt?: number;
  /** 마지막으로 어느 한쪽이라도 광물 수입이 있거나 무언가 만들던 시각(양쪽 다 멈춘 뒤로 얼마나 지났는지 잰다). */
  idleSince?: number;
  /** 최종 결전(자원이 바닥나고 90초 동안 싸움이 없을 때 남은 병력이 모두 적진으로 감, 지휘 불가)이 시작된 때. */
  finalBattle?: { at: number };
  effects: StwEffect[];
  log: StwLogEntry[];
};

export type StwCommand =
  | { type: "probe" }
  | { type: "worker" }
  | { type: "build"; building: StwBuildChoice; spot?: StwDefenseSpot }
  | { type: "research"; research: StwResearchId }
  | { type: "line"; buildingId: number; unit: StwArmyType | null }
  | { type: "lineAll"; unit: StwArmyType | null; producer?: StwProducerType }
  | { type: "merge" }
  | { type: "directive"; kind: "persona"; persona: string }
  | { type: "directive"; kind: "mix"; mix: StwMixItem[] }
  | { type: "directive"; kind: "posture"; value: StwPosture }
  | { type: "directive"; kind: "attack" }
  | { type: "directive"; kind: "hold"; seconds?: number }
  | { type: "directive"; kind: "correct"; value: boolean }
  | { type: "directive"; kind: "economy"; value: "tech" | "balanced" | "army" }
  | { type: "directive"; kind: "expand" }
  | { type: "directive"; kind: "rally"; value: "main" | "natural" | "forward" }
  | { type: "directive"; kind: "target"; value: "fight" | "buildings" }
  | { type: "directive"; kind: "scout"; target: "main" | "resources" }
  | { type: "darkMerge" }
  | { type: "drop"; mission?: StwDropMission; target?: StwDropTarget; repeat?: boolean; sync?: boolean }
  | { type: "dropPlan"; mission?: StwDropMission; target?: StwDropTarget; repeat?: boolean; sync?: boolean }
  | { type: "rally"; point: StwRallyId }
  | { type: "move"; y: number; merge?: boolean }
  | { type: "attack" }
  | { type: "retreat" }
  | { type: "recall"; point: StwRallyId }
  | { type: "focus"; mode: StwFocus }
  | { type: "autoWave"; size: number }
  | { type: "escort"; on?: boolean; mode?: 0 | 1 | 2 | "all" }
  | { type: "scout"; target?: "main" | "resources" }
  | { type: "scoutRecall"; target?: "main" | "resources"; all?: boolean }
  | { type: "cancelBuild"; buildingId: number }
  | { type: "cancelProbe" }
  | { type: "cancelResearch"; research: StwResearchId }
  | { type: "cancelUnit"; buildingId: number }
  | { type: "dropRecall"; opId?: number }
  | { type: "infiltrate"; units: string[]; base: "main" | "natural" }
  | { type: "squadMove"; units: string[]; y: number; count?: number; guard?: boolean; post?: "home" }
  | { type: "squadRelease"; units?: string[] }
  | { type: "guardRelease"; post?: string }
  /** 실험실 전용: 최종 결전을 바로 연다. */
  | { type: "finalBattle" };

export type StwView = { width: number; height: number; scale: number; zoom: number; cx: number; cy: number; ox: number; oy: number };
export type StwUi = { clock: number; timeScale: number; rally: StwRallyId | number; selected?: string[] };

/** 감독 경기의 운영 성향. */
export type StwPosture = "aggressive" | "balanced" | "defensive";
/** 주력 구성 한 줄: 유닛과 비중(3 주력 · 2 보조 · 1 소량). */
export type StwMixItem = { type: string; weight: 1 | 2 | 3 };
/** 감독 지시. personaAt: 마지막으로 전략을 바꾼 시각, attackAt: 총공격 지시 시각, holdUntil: 수비를 마칠 시각. */
export type StwDirectives = {
  posture: StwPosture; mix: StwMixItem[]; correct: boolean; personaAt?: number; personaFrom?: string | null; attackAt?: number; holdUntil?: number;
  /** 경제 우선순위, 확장 서둘러 지시 시각, 집결 위치, 공격 목표. */
  economy?: "tech" | "balanced" | "army"; expandAt?: number; rally?: "main" | "natural" | "forward"; target?: "fight" | "buildings";
};
/** 지시 기록 한 줄: 시각·지시·그때 양쪽 병력 가치(일꾼 제외). */
export type StwDirectiveNote = { t: number; text: string; own: number; foe: number };
