import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import "./mudflat-cast-net.test.mjs";
import "./mudflat-run-save.test.mjs";
import "./stardraft-engine.test.mjs";
import { installGameRefreshGuard } from "../app/game-refresh.js";
import { GAME_OBJECTIVES } from "../app/game-objectives.js";
import { advanceLumiMotion, clearLumiAtlasMatte, createLumiMotion, lumiPose, lumiTongPose } from "../app/mudflat-lumi-animation.js";
import { EXPERIENCE_RISE_SECONDS, createExperiencePickup, advanceExperiencePickup } from "../app/mudflat-experience.js";
import { distributeRemainingGemsAcrossCards } from "../app/incan-gold-gems.js";
import {
  applyChessMove,
  chessGameStatus,
  chessLegalMoves,
  chooseChessAiMove,
  createChessState,
} from "../app/chess-engine.js";
import { chooseAiHeld, describeAiHeld, shouldAiStop } from "../app/dice-ai.js";
import { scoreDice } from "../app/dice-scoring.js";
import { PARKING_LEVELS, parkingMinimumMoves } from "../app/parking-levels.js";
import {
  TETRIS_HEIGHT,
  TETRIS_TYPES,
  TETRIS_WIDTH,
  canPlaceTetrisPiece,
  clearTetrisLines,
  createTetrisBoard,
  lockTetrisPiece,
  shuffleTetrisBag,
  tetrisDropDelay,
  tetrisLineScore,
  tetrisShape,
} from "../app/tetris-engine.js";
import {
  BATTLESHIP_SEA_SIZE,
  BATTLESHIP_SHIP_LENGTHS,
  applyCheckerMove,
  battleshipRemainingShips,
  checkerMoves,
  createBattleshipFleet,
} from "../app/classic-rules-engine.js";
import {
  createRaceHorses,
  wcAvailableHorseIds,
  wcMoveHorse,
  wcSettleRace,
  wcSettleRaceMulti,
} from "../app/winners-circle-engine.js";
import {
  QWIXX_ROWS,
  qwixxApplyMark,
  qwixxCanMark,
  qwixxCrossScore,
  qwixxPlayerScore,
} from "../app/qwixx-engine.js";
import {
  CONFRONTATION_CARDS,
  confrontationMoveTargets,
  confrontationResolveCombat,
  confrontationWinner,
  createConfrontationPieces,
} from "../app/confrontation-engine.js";
import {
  LOVE_LETTER_CARD_COUNTS,
  loveLetterBuildDeck,
  loveLetterFavorTarget,
  loveLetterMustPlay,
  loveLetterRoundWinners,
  loveLetterSpyBonus,
  loveLetterValidTargets,
} from "../app/love-letter-engine.js";
import {
  MINIVILLE_ESTABLISHMENTS,
  minivilleApplyTrade,
  minivilleApplyTvStation,
  minivilleBuildLandmark,
  minivilleBuyEstablishment,
  minivilleCreateMarket,
  minivilleCreatePlayer,
  minivilleResolveBaseIncome,
  minivilleWinner,
} from "../app/miniville-engine.js";
import {
  PICK_PICNIC_YARDS,
  pickPicnicCreateDeck,
  pickPicnicCreateGame,
  pickPicnicDuel,
  pickPicnicGrainScore,
  pickPicnicHandSize,
  pickPicnicHumanConflicts,
  pickPicnicPlayerScore,
  pickPicnicResolveRound,
} from "../app/pick-picnic-engine.js";
import {
  hasKoreanFinalConsonant,
  withKoreanAnd,
  withKoreanDirection,
  withKoreanObject,
  withKoreanSubject,
  withKoreanTopic,
} from "../app/korean-particles.js";
import {
  PAPER_DUNGEON_CLASSES,
  PAPER_DUNGEON_ENEMIES,
  choosePaperDungeonReward,
  createPaperDungeonRun,
  isPaperDungeonSave,
  resolvePaperDungeonAction,
} from "../app/paper-dungeon-engine.js";
import {
  TEN_SECONDS_TARGET_MS,
  formatTenSeconds,
  judgeTenSeconds,
  summarizeTenSeconds,
} from "../app/ten-seconds-engine.js";
import {
  MUDFLAT_CLAM_GRADES,
  MUDFLAT_CREATURES,
  MUDFLAT_FIXED_GENERAL_SKILL_IDS,
  MUDFLAT_GAEBUL,
  MUDFLAT_GENERAL_UPGRADES,
  MUDFLAT_JOYSTICK_RADIUS,
  MUDFLAT_RECOVERY_FOODS,
  MUDFLAT_REGULAR_STAGES,
  MUDFLAT_RETURN_GUIDE_SECONDS,
  MUDFLAT_RUN_SECONDS,
  MUDFLAT_SEAFOOD_MARKET,
  MUDFLAT_SHOP_EQUIPMENT,
  MUDFLAT_TIDE_DAMAGE_RATIO_PER_SECOND,
  MUDFLAT_TIDE_MESSAGE_INTERVAL,
  MUDFLAT_TIDE_FILL_SECONDS,
  MUDFLAT_UPGRADES,
  MUDFLAT_TIDE_SPEED_MULTIPLIER,
  MUDFLAT_PEARL,
  MUDFLAT_PEARL_TEST_TAP_COUNT,
  MUDFLAT_PEARL_TEST_TAP_WINDOW_MS,
  mudflatAutoSellInventory,
  mudflatAdvancedSkillUnlocks,
  mudflatCanLearnSkill,
  mudflatGuardBasketStats,
  mudflatHoeBotStats,
  MUDFLAT_HOE_BOT_UNLOCK_DIGS,
  mudflatRockLiftStats,
  mudflatSmashStats,
  mudflatFireballStats,
  mudflatFirePitCanHit,
  mudflatFlameBurstStats,
  mudflatFrostTrailStats,
  mudflatFrostWaveStats,
  mudflatSlowMultiplier,
  mudflatApplySlow,
  MUDFLAT_FROST_TRAIL_UNLOCK_SKILLS,
  MUDFLAT_FROST_WAVE_UNLOCK_SKILLS,
  MUDFLAT_FROST_WAVE_UNLOCK_LEVEL,
  MUDFLAT_HIT_LABELS,
  mudflatChainLightningStats,
  mudflatThunderboltStats,
  mudflatChainLightningPath,
  mudflatThunderboltTarget,
  mudflatShockMultiplier,
  MUDFLAT_CHAIN_LIGHTNING_UNLOCK_SKILLS,
  MUDFLAT_THUNDERBOLT_UNLOCK_SKILLS,
  MUDFLAT_THUNDERBOLT_UNLOCK_LEVEL,
  MUDFLAT_SHOCK_SECONDS,
  mudflatBossHpMultiplier,
  mudflatBossSkills,
  mudflatBossSkillStats,
  mudflatBossNextSkill,
  MUDFLAT_BOSS_ATTACK_STAGE,
  MUDFLAT_BOSS_HP_DOUBLING_STAGE,
  MUDFLAT_BOSS_HP_DOUBLING_CAP_STAGE,
  MUDFLAT_BOSS_SKILL_IDS,
  MUDFLAT_BOSS_SKILL_LABELS,
  MUDFLAT_BOSS_SPAWN_SECONDS,
  MUDFLAT_BOSS_EARLY_SPAWN_SECONDS,
  mudflatStepToward,
  mudflatPickDigHole,
  MUDFLAT_DIG_RADIUS,
  mudflatSkillCharge,
  mudflatNewUnlocks,
  mudflatHitFamily,
  MUDFLAT_FIREBALL_UNLOCK_SKILLS,
  MUDFLAT_FLAME_BURST_UNLOCK_SKILLS,
  MUDFLAT_FLAME_BURST_UNLOCK_LEVEL,
  MUDFLAT_SMASH_KNOCKBACK_SECONDS,
  MUDFLAT_SMASH_CHAIN_RATIO,
  MUDFLAT_SMASH_UNLOCK_SKILLS,
  MUDFLAT_SMASH_UNLOCK_LEVEL,
  MUDFLAT_ROCK_LIFT_SECONDS,
  MUDFLAT_ROCK_LIFT_FALL_SECONDS,
  MUDFLAT_ROCK_LIFT_UNLOCK_STAGE,
  MUDFLAT_ROCK_LIFT_UNLOCK_FLIPS,
  mudflatSkillUnlocked,
  mudflatSkillUnlockProgress,
  mudflatSkillUnlockChecklist,
  MUDFLAT_GUARD_BASKET_UNLOCK_GEMS,
  mudflatNormalizeActiveSkills,
  mudflatActiveLevels,
  mudflatTrainingButtonState,
  mudflatBleedDamage,
  mudflatBossPulse,
  mudflatEmptySeafoodHazard,
  mudflatClamRewardForRoll,
  mudflatEquipmentPrice,
  mudflatEquipmentDescription,
  mudflatEquipmentStats,
  mudflatCatchCapacity,
  mudflatCastNetStats,
  mudflatCreatureForTime,
  mudflatFinalScore,
  mudflatElectricStats,
  mudflatHarpoonStats,
  mudflatHeadlampEncounterLimit,
  mudflatHeadlampDiscoveryRange,
  mudflatJoystickVector,
  mudflatNetStats,
  mudflatOpeningCreatureSpeedMultiplier,
  mudflatOpeningWaveCount,
  mudflatPufferEventInterval,
  mudflatCrabRushCrabsPerRow,
  mudflatCrabRushRows,
  mudflatCrabRushInterval,
  mudflatMudZombieCount,
  mudflatJellyfishInterval,
  mudflatJellyfishPoisonDamage,
  mudflatSeafoodSwarmCount,
  mudflatSeafoodSwarmInterval,
  mudflatPearlTestTapProgress,
  mudflatMosquitoAppears,
  mudflatMosquitoChance,
  mudflatMosquitoRunEnabled,
  mudflatMarketImageScale,
  mudflatPufferBleedOnContact,
  mudflatPufferBleedStep,
  mudflatMudPackBleed,
  MUDFLAT_BLEED_START_MESSAGE,
  MUDFLAT_BOSS_BLEED_START_MESSAGE,
  MUDFLAT_MUD_PACK_MESSAGE,
  mudflatPufferMovementForAge,
  mudflatShellMovementSpeed,
  mudflatRockCreatureForRoll,
  mudflatRockTurnerStats,
  mudflatStageProfile,
  mudflatStageEmptySeafoodHazard,
  mudflatInWaterChannel,
  mudflatWaterChannelLanes,
  mudflatWaterChannelCenterX,
  mudflatWaterChannelHalfWidth,
  mudflatEndlessObjectiveProgress,
  mudflatEndlessObjectiveResult,
  mudflatSeafoodSaleValue,
  mudflatSettleCatch,
  mudflatSpawnInterval,
  mudflatStageSpawnInterval,
  mudflatStageStats,
  mudflatStageCreatureHpScale,
  MUDFLAT_STAGE_CREATURE_HP_SCALING,
  MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER,
  MUDFLAT_NORMAL_BOSS_HP_MULTIPLIER,
  mudflatTideStats,
  mudflatStageTideState,
  mudflatCampObstacleAllowed,
  mudflatReturnCampPosition,
  mudflatTongStats,
  mudflatTerrainSpeedMultiplier,
  mudflatTrainingPrice,
  mudflatUpgradeChoices,
} from "../app/mudflat-survivor-engine.js";

import {
  EPIC_DUELS_MAPS,
  EPIC_DUELS_TEAMS,
  epicCreateDeck,
  epicCreateMatch,
  epicLineOfSight,
  epicMovementRoll,
  epicReachableCells,
  epicResolveCombat,
} from "../app/epic-duels-engine.js";
import {
  SD_SPACE_BASES,
  sdCaptureResult,
  sdCreateBattleDeck,
  sdCreateSpaceGame,
  sdDuelResult,
  sdFortressCannonCells,
  sdFortressCreateGame,
  sdFortressReachable,
  sdFortressResolveBattle,
} from "../app/sd-gundam-deluxe-engine.js";

import {
  SY_EDGES,
  SY_MAX_ROUNDS,
  SY_NODES,
  SY_REVEAL_MOVES,
  syAdvanceCandidates,
  syChooseMrXMove,
  syCreateInitialState,
  syLegalMoves,
} from "../app/scotland-yard-engine.js";
import {
  WC_CROSSINGS,
  WC_LOCATIONS,
  WC_NIGHTS,
  WC_STREET_LINKS,
  wcAdjacentLocations,
  wcAdvanceCandidates,
  wcAlleyMoves,
  wcChooseJackMove,
  wcCreateGame,
  wcCreateNightSetup,
  wcJackNormalMoves,
  wcPoliceMoves,
} from "../app/whitechapel-engine.js";
import {
  SW_AI_STRATEGIES,
  swBuildAgeDeck,
  swCanBuildCard,
  swChooseAiSelection,
  swCreateGame,
  swAssignAiStrategies,
  swFinalRanking,
  swPaymentForCost,
  swResolveSelections,
  swWinningEntries,
  swScorePlayer,
} from "../app/seven-wonders-engine.js";
import {
  cuChooseAiAction,
  cuCreateGame,
  cuMoveCamel,
  cuRanking,
  cuRollPyramid,
} from "../app/camel-up-engine.js";
import {
  tichuBuildDeck,
  tichuBomb,
  tichuChooseAiAction,
  tichuClassify,
  tichuCompleteGrand,
  tichuCreateGame,
  tichuDeclare,
  tichuGiveDragonTrick,
  tichuNextRound,
  tichuPass,
  tichuPlay,
  tichuResolvePassing,
} from "../app/tichu-engine.js";
import {
  CFE_DEALS,
  CFE_GROWTH_TRACK,
  CFE_INNER_TRACK,
  cfeBorrow,
  cfeChooseAiAction,
  cfeCreateGame,
  cfeFinancials,
  cfeMigrateSavedGame,
  cfeRepayLiability,
  cfeResolvePending,
  cfeRoll,
} from "../app/cashflow-escape-engine.js";
import {
  baccaratCreateGame,
  baccaratNextRound,
  baccaratPayout,
  baccaratPlayRound,
  baccaratPoint,
  baccaratResolveHands,
  baccaratShouldBankerDraw,
} from "../app/baccarat-engine.js";

async function readMudflatSourceBundle() {
  const files = [
    "../app/mudflat-survivor-game.tsx",
    "../app/mudflat-survivor-model.ts",
    "../app/mudflat-survivor-types.ts",
    "../app/mudflat-terrain.ts",
    "../app/mudflat-canvas-utils.ts",
    "../app/mudflat-seafood-guide.tsx",
    "../app/mudflat-daily-challenge-panel.tsx",
    "../app/mudflat-daily-challenge.js",
  ];
  return (await Promise.all(files.map((file) => readFile(new URL(file, import.meta.url), "utf8")))).join("\n");
}

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(new URL(path, "http://localhost/"), {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("provides a direct-only mudflat developer tool route with local QA presets", async () => {
  const [route, tools, model, game, supervisor, styles] = await Promise.all([
    readFile(new URL("../app/haeru-dev/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/mudflat-dev-tools.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/mudflat-survivor-model.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/mudflat-supervisor.js", import.meta.url), "utf8"),
    readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8"),
  ]);
  assert.match(route, /robots: \{ index: false, follow: false \}/);
  assert.match(route, /<MudflatDevTools \/>/);
  assert.match(model, /MUDFLAT_DEV_LAUNCH_KEY = "paperoid-mudflat-dev-launch-v1"/);
  assert.match(tools, /HAERUJILOT INTERNAL DEV/);
  assert.match(tools, /DEV_PRESETS[\s\S]*?4단계 어두운 갯벌 · 랜턴 Lv\.1/);
  assert.match(tools, /window\.sessionStorage\.setItem\(MUDFLAT_DEV_LAUNCH_KEY/);
  assert.match(tools, /formatVersion: 1/);
  assert.match(tools, /parseRestorePayload/);
  assert.match(tools, /현재 해루질럿 저장값을 붙여 넣은 데이터로 교체할까요/);
  assert.match(tools, /붙여 넣은 저장값 복원/);
  assert.match(tools, /preset\.supervisor \? createMudflatSeed\(\) : 20261102 \+ preset\.stage \* 101/);
  assert.match(tools, /AI 감독모드 · 1단계부터/);
  assert.match(tools, /무작위 시드 관전 시작/);
  assert.match(tools, /입력 시드로 재현/);
  assert.match(tools, /seed < 1 \|\| seed > 0xffffffff/);
  // AI 감독모드 시작 영역은 프리셋 목록 안이 아니라 페이지 맨 위(소개 바로 아래, 안내문·저장 상태보다 먼저)에 있다.
  const supervisorSection = tools.indexOf('className="mudflat-dev-supervisor"');
  assert.ok(supervisorSection > tools.indexOf('className="mudflat-dev-hero"'));
  assert.ok(supervisorSection < tools.indexOf('className="mudflat-dev-warning"'));
  assert.ok(supervisorSection < tools.indexOf('className="mudflat-dev-grid"'));
  assert.match(tools, /testPresets = DEV_PRESETS\.filter\(\(preset\) => !preset\.supervisor\)/);
  // 빙결 프리셋은 3단계에서 두 빙결 기술 Lv.6과 바위·돌발 물살 피격 경험을 함께 채운다. 빌더에는 두 피격 체크박스가 있다.
  assert.match(tools, /id: "frost",[\s\S]*?stage: 3,[\s\S]*?"frost-trail": 6, "frost-wave": 6[\s\S]*?hitByRock: true,\n\s+hitByTide: true,/);
  assert.match(tools, /updateBuild\(\{ hitByRock: event\.target\.checked \}\)/);
  assert.match(tools, /updateBuild\(\{ hitByTide: event\.target\.checked \}\)/);
  // 번개 프리셋은 2단계 물골에서 두 번개 기술 Lv.6과 모기떼·복어 피격 경험을 함께 채운다.
  assert.match(tools, /id: "lightning",[\s\S]*?stage: 2,[\s\S]*?"chain-lightning": 6, thunderbolt: 6[\s\S]*?hitByMosquito: true,\n\s+hitByPufferfish: true,/);
  assert.match(tools, /updateBuild\(\{ hitByMosquito: event\.target\.checked \}\)/);
  assert.match(tools, /updateBuild\(\{ hitByPufferfish: event\.target\.checked \}\)/);
  // 감독 관전 추천 프리셋 세 개: 광역(6단계)·보스(8단계, 8초 등장)·지형(3단계). 레벨 20·경험치 0, 선택 기술 6개 이하.
  assert.match(tools, /id: "supervise-aoe",[\s\S]*?stage: 6,[\s\S]*?level: 20,[\s\S]*?nextXp: 1431,[\s\S]*?fireball: 6, "flame-burst": 6, "chain-lightning": 6, smash: 6, "frost-trail": 6/);
  assert.match(tools, /id: "supervise-boss",[\s\S]*?stage: 8,[\s\S]*?thunderbolt: 6, "frost-wave": 6, "guard-basket": 6, electric: 3, "hoe-bot": 3[\s\S]*?bossEarly: true,/);
  assert.match(tools, /id: "supervise-terrain",[\s\S]*?stage: 3,[\s\S]*?"rock-lift": 6, smash: 6, "hoe-bot": 6, "guard-basket": 3/);
  for (const match of tools.matchAll(/id: "supervise-[a-z]+",[\s\S]*?levels: (\{[^}]*\})/g)) {
    const selectable = Object.keys(JSON.parse(match[1].replace(/(\w[\w-]*|"[\w-]+"):/g, (_, key) => `"${key.replace(/"/g, "")}":`))).filter((id) => !["tongs", "digging"].includes(id));
    assert.ok(selectable.length <= 6, `${match[0].slice(0, 30)} 선택 기술은 6개 이하여야 전부 활성된다`);
  }
  // 대왕 박하지 프리셋은 8단계에서 8초 뒤 등장시키고, 빌더에도 같은 선택이 있어 프리셋·빌더 모두 launch에 bossEarly를 싣는다.
  assert.match(tools, /id: "boss-skills",[\s\S]*?stage: 8,[\s\S]*?bossEarly: true,/);
  assert.match(tools, /updateBuild\(\{ bossEarly: event\.target\.checked \}\)/);
  assert.match(tools, /bossEarly: Boolean\(preset\.bossEarly\),/);
  assert.match(tools, /bossEarly: build\.bossEarly,/);
  // 감독모드 관전: 빌더와 모든 일반 모드 프리셋에 "감독모드로 관전" 버튼이 있고, 같은 세팅을 supervisor: true로 띄운다(체크박스 대신 버튼).
  assert.match(tools, /const startBuild = \(supervisor = false\) => \{\n\s+if \(buildErrors\.length > 0 \|\| \(supervisor && build\.mode !== "normal"\)\) return;/);
  assert.match(tools, /onClick=\{\(\) => startBuild\(true\)\} disabled=\{buildErrors\.length > 0 \|\| build\.mode !== "normal"\}[^>]*>감독모드로 관전<\/button>/);
  assert.match(tools, /onClick=\{\(\) => startPreset\(\{ \.\.\.preset, supervisor: true \}, createMudflatSeed\(\)\)\}[^>]*>감독모드로 관전<\/button>/);
  assert.doesNotMatch(tools, /updateBuild\(\{ supervisor: event\.target\.checked \}\)/);
  assert.match(tools, /tutorial: build\.stage === 1 && build\.tutorial && !supervisor,/);
  // 맞춤 원정 빌더: 프리셋 목록 바로 위에 있고, 순수 모듈의 검증·변환을 그대로 쓴다.
  const builderSection = tools.indexOf('className="mudflat-dev-builder"');
  assert.ok(builderSection > tools.indexOf('className="mudflat-dev-grid"'));
  assert.ok(builderSection < tools.indexOf('className="mudflat-dev-presets"'));
  assert.match(tools, /맞춤 원정 빌더/);
  assert.match(tools, /const buildErrors = validateMudflatDevBuild\(build\);/);
  assert.match(tools, /mudflatDevBuildCampaign\(build, createCampaign\(build\.characterId, build\.mode, build\.stage\)\)/);
  assert.match(tools, /seed: mudflatDevBuildSeed\(build, createMudflatSeed\)/);
  assert.match(tools, /label: `맞춤 원정 · \$\{campaign\.stage\}단계\$\{supervisor \? " · 감독모드" : ""\}`/);
  assert.match(tools, /tutorial: build\.stage === 1 && build\.tutorial && !supervisor,\s*supervisor,/);
  assert.match(tools, /onClick=\{\(\) => startBuild\(false\)\} disabled=\{buildErrors\.length > 0\}/);
  assert.match(tools, /onClick=\{saveBuildOnly\} disabled=\{buildErrors\.length > 0\}/);
  assert.match(tools, /해금 조건 자동 충족/);
  assert.match(model, /MOSQUITO_REPELLENT_KEY = "mosquitoRepellent"/);
  assert.match(styles, /\.mudflat-dev-builder\{/);
  assert.match(styles, /\.mudflat-dev-skill-row\{/);
  assert.match(styles, /\.mudflat-dev-supervisor\{/);
  assert.match(tools, /supervisor: Boolean\(preset\.supervisor\)/);
  assert.match(tools, /if \(!preset\.supervisor\) \{[\s\S]*?window\.localStorage\.removeItem\(MUDFLAT_ACTIVE_RUN_KEY\);[\s\S]*?\}/);
  assert.match(tools, /window\.location\.assign\("\/haeru"\)/);
  assert.match(game, /JSON\.parse\(window\.sessionStorage\.getItem\(MUDFLAT_DEV_LAUNCH_KEY\)/);
  assert.match(game, /setScreen\(launch\.run \? "running" : "setup"\)/);
  assert.match(game, /makeRuntime\(nextCampaign, launch\.seed\)/);
  assert.match(game, /windowWidth: window\.innerWidth/);
  assert.match(game, /logViewport\.canvasWidth = width/);
  assert.match(game, /decideMudflatSupervisorMove/);
  assert.match(game, /maintenance-ready/);
  assert.match(game, /maintenance-purchase/);
  assert.match(game, /감독이 직접 정비 항목을 구매하고 출정을 선택해 주세요/);
  assert.match(game, /감독이 출정 선택/);
  assert.doesNotMatch(game, /disabled=\{supervisorActive \|\|/);
  assert.doesNotMatch(game, /planMudflatSupervisorMaintenance/);
  assert.match(game, /\[supervisorSessionActive, setSupervisorActive\] = useState\(false\)/);
  assert.match(game, /const supervisorActive = screen === "defeat" && supervisorSessionActive/);
  assert.match(game, /supervisorSessionActive && <button[^>]+onClick=\{copySupervisorLog\}>\{supervisorLogCopyStatus \|\| "AI 리포트용 로그 복사"\}/);
  assert.doesNotMatch(game, /ms-supervisor-transition/);
  assert.match(game, /emptySeafoodRisk: runtime\.emptySeafoodSeconds/);
  assert.match(game, /retreatDirection: \{ x: -decisionState\.lastTravelX, y: -decisionState\.lastTravelY \}/);
  assert.doesNotMatch(game, /ms-supervisor-entry/);
  assert.doesNotMatch(game, /const beginSupervisor = \(\) =>/);
  assert.match(supervisor, /baseCampGuideShown/);
  assert.match(supervisor, /fallingRocks/);
  assert.doesNotMatch(styles, /\.ms-supervisor-status/);
  assert.doesNotMatch(styles, /\.ms-supervisor-transition/);
  assert.match(styles, /\.mudflat-dev-shell/);
});

test("implements legal chess movement, special moves, and game-ending checks", () => {
  const coordinates = (square) => ({ x: square.charCodeAt(0) - 97, y: 8 - Number(square[1]) });
  const play = (state, from, to, promotion = "q") => {
    const start = coordinates(from);
    const end = coordinates(to);
    const move = chessLegalMoves(state).find((candidate) =>
      candidate.from.x === start.x && candidate.from.y === start.y
      && candidate.to.x === end.x && candidate.to.y === end.y,
    );
    assert.ok(move, `${from}→${to}는 합법적인 수여야 합니다.`);
    return applyChessMove(state, move, promotion);
  };

  const initial = createChessState();
  assert.equal(initial.board.flat().filter(Boolean).length, 32);
  assert.equal(chessLegalMoves(initial).length, 20);

  let mate = play(initial, "f2", "f3");
  mate = play(mate, "e7", "e5");
  mate = play(mate, "g2", "g4");
  mate = play(mate, "d8", "h4");
  assert.deepEqual(chessGameStatus(mate), { phase: "checkmate", check: true, winner: "b" });

  let enPassant = play(createChessState(), "e2", "e4");
  enPassant = play(enPassant, "a7", "a6");
  enPassant = play(enPassant, "e4", "e5");
  enPassant = play(enPassant, "d7", "d5");
  const epMove = chessLegalMoves(enPassant).find((move) => move.enPassant);
  assert.ok(epMove, "앙파상 수가 생성되어야 합니다.");
  enPassant = applyChessMove(enPassant, epMove);
  assert.equal(enPassant.board[3][3], null);
  assert.equal(enPassant.board[2][3]?.type, "p");

  const castling = createChessState();
  castling.board = Array.from({ length: 8 }, () => Array(8).fill(null));
  castling.board[7][4] = { color: "w", type: "k", moved: false };
  castling.board[7][7] = { color: "w", type: "r", moved: false };
  castling.board[0][4] = { color: "b", type: "k", moved: false };
  assert.ok(chessLegalMoves(castling).some((move) => move.castle === "king"));

  const promotion = createChessState();
  promotion.board = Array.from({ length: 8 }, () => Array(8).fill(null));
  promotion.board[7][4] = { color: "w", type: "k", moved: false };
  promotion.board[0][4] = { color: "b", type: "k", moved: false };
  promotion.board[1][0] = { color: "w", type: "p", moved: true };
  const promoted = play(promotion, "a7", "a8", "n");
  assert.equal(promoted.board[0][0]?.type, "n");

  const afterE4 = play(createChessState(), "e2", "e4");
  const aiMove = chooseChessAiMove(afterE4, () => 0);
  assert.ok(aiMove);
  assert.ok(chessLegalMoves(afterE4).some((move) =>
    move.from.x === aiMove.from.x && move.from.y === aiMove.from.y
    && move.to.x === aiMove.to.x && move.to.y === aiMove.to.y,
  ));
});

test("hides unverified games by default and reveals them from the footer phrase", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const hiddenIds = [
    "mancala",
    "gonu",
    "nine-mens-morris",
    "diamond",
    "seven-wonders",
    "tichu",
    "cashflow-escape",
    "confrontation",
    "clocktowers",
    "pick-picnic",
    "epic-duels",
    "sd-gundam-deluxe",
    "scotland-yard",
    "whitechapel",
    "miniville",
    "camel-up",
    "winners-circle",
    "paper-dungeon",
    "tetris",
    "stardraft",
    "baksal",
  ];

  for (const id of hiddenIds) {
    assert.match(pageSource, new RegExp(`DEFAULT_HIDDEN_GAME_IDS[\\s\\S]*?"${id}"`));
  }
  assert.match(pageSource, /className="footer-game-visibility-toggle"[\s\S]*?>\s*즐거운\s*<\/button>/);
  assert.match(pageSource, /className="footer-mudflat-shortcut"[\s\S]*?onClick=\{\(\) => launchGame\("mudflat-survivor"\)\}[\s\S]*?>\s*한\s*<\/button>/);
  assert.match(pageSource, /showAllGames \? GAMES : GAMES\.filter/);
  assert.match(pageSource, /paperoid-show-all-games/);
});

test("uses the game guide as a normal topbar action instead of a duplicate exit action", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const janggiSource = await readFile(new URL("../app/janggi-game.tsx", import.meta.url), "utf8");
  const simpleChromeSource = await readFile(new URL("../app/simple-game-chrome.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(pageSource, /<GameObjectiveGuide gameId=\{gameId\} \/>/);
  assert.doesNotMatch(janggiSource, /GameObjectiveGuide/);
  assert.match(styles, /\.game-objective-trigger\s*\{[\s\S]*?position:\s*absolute;/);
  assert.match(styles, /\.game-readability-scope \.exit-button\s*\{\s*display:\s*none;/);
  assert.match(styles, /\.game-readability-scope \.game-topbar\s*\{[\s\S]*?grid-template-columns:\s*48px minmax\(0, 1fr\) 128px;/);
  assert.match(styles, /\.game-title-lockup strong\s*\{[\s\S]*?text-overflow:\s*ellipsis;[\s\S]*?white-space:\s*nowrap;/);
  assert.match(simpleChromeSource, /<strong title=\{title\}>\{title\}<\/strong>/);
});

test("folds the mudflat departure panel and keeps its guide out of the active HUD", async () => {
  const [source, styles, page, guide] = await Promise.all([
    readMudflatSourceBundle(),
    readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/game-objective-guide.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(source, /\[departureCollapsed, setDepartureCollapsed\] = useState\(true\)/);
  assert.match(source, /screen !== "camp"\) \{[\s\S]*?requestAnimationFrame\(\(\) => setDepartureCollapsed\(true\)\)/);
  assert.match(source, /aria-expanded=\{!departureCollapsed\} aria-controls="ms-departure-details"/);
  assert.match(source, /setDepartureCollapsed\(\(collapsed\) => !collapsed\)/);
  assert.match(source, /departureCollapsed \? "▲" : "▼"/);
  assert.match(source, /id="ms-departure-details" className="ms-departure-details" hidden=\{departureCollapsed\}/);
  const panel = source.slice(source.indexOf('aria-label="다음 갯벌 출정 패널"'), source.indexOf('if (screen === "defeat")'));
  assert.match(panel, /<b>\{campaign.stage\}단계 · \{nextStageProfile.name\}<\/b>/);
  assert.match(panel, /className="ms-departure-status"/);
  assert.match(panel, /현재 체력/);
  assert.match(panel, /현재 경험치/);
  assert.match(panel, /!departureCollapsed && <button[^>]+ms-clear-save/);
  assert.match(panel, /onClick=\{startNextStage\}>\{departureCollapsed \? "출정" : "다음 갯벌 출정"\}/);
  assert.match(source, /new ResizeObserver\(updateSpace\)/);
  assert.match(styles, /\.ms-departure-details\[hidden\]\{display:none\}/);
  assert.match(styles, /\.ms-departure\.is-collapsed \.ms-primary\{[^}]*min-height:40px/);
  assert.match(styles, /@media\(max-width:720px\)[^{]*\{\.ms-departure\.is-collapsed/);
  assert.match(styles, /@media\(max-width:720px\)[^{]*\{\.ms-departure:not\(\.is-collapsed\)\{padding:20px 12px 10px\}/);
  assert.match(styles, /\.ms-departure:not\(\.is-collapsed\) \.ms-departure-toggle\{right:12px;top:12px;width:40px;min-height:34px\}/);
  assert.match(styles, /\.ms-departure:not\(\.is-collapsed\) \.ms-departure-copy\{padding-right:52px!important\}/);
  assert.match(page, /const INLINE_GUIDE_GAMES = new Set<GameId>\(\["mudflat-survivor", "stardraft"\]\)/);
  assert.match(page, /!INLINE_GUIDE_GAMES\.has\(gameId\) && <GameObjectiveGuide gameId=\{gameId\}/);
  assert.match(source, /const pauseLayer = screen === "paused" \?[\s\S]*?<GameObjectiveGuide gameId="mudflat-survivor" inline \/>/);
  assert.match(source, /className="ms-pause-dashboard" aria-label="현재 원정 정보"/);
  assert.match(source, /STAGE INFO/);
  assert.match(source, /const pauseTimePercent = hud\.elapsed >= MUDFLAT_RUN_SECONDS \? 100/);
  assert.match(source, /const pauseHpPercent = Math\.max\(0, Math\.min\(100, hud\.hp/);
  assert.match(source, /const pauseXpPercent = Math\.max\(0, Math\.min\(100, hud\.xp/);
  assert.match(source, /const pauseCatchPercent = Math\.max\(0, Math\.min\(100, hud\.caught/);
  assert.match(source, /className="ms-pause-meters"/);
  assert.match(source, /aria-label="일시정지 남은 시간"[\s\S]*?pauseTimePercent/);
  assert.match(source, /aria-label="일시정지 체력"[\s\S]*?pauseHpPercent/);
  assert.match(source, /aria-label="일시정지 경험치"[\s\S]*?pauseXpPercent/);
  assert.match(source, /aria-label="일시정지 채집량"[\s\S]*?pauseCatchPercent/);
  assert.match(source, /className="ms-pause-stat-chips"/);
  assert.match(source, /<small>접촉 피해<\/small><b>\+\{activeStageStats\.contactDamageBonus\}<\/b>/);
  assert.match(source, /<h3>채집기술<\/h3>/);
  assert.match(styles, /\.ms-layer\.pause>section\.ms-pause-panel\{width:min\(800px,100%\);text-align:left\}/);
  assert.match(styles, /\.ms-pause-meters\{/);
  assert.match(styles, /\.ms-pause-meter>i>span\{/);
  assert.match(styles, /\.ms-pause-stat-chips\{/);
  assert.match(styles, /\.ms-pause-skills>div\{/);
  const activeGame = source.slice(source.indexOf('return <main className={`ms-shell ms-game'));
  assert.doesNotMatch(activeGame, /GameObjectiveGuide/);
  assert.match(activeGame, /\{pauseLayer\}/);
  assert.match(guide, /modal && createPortal\(modal, document.body\)/);
});

test("shows an in-game mudflat seafood guide with collapsible market-backed entries", async () => {
  const [source, styles] = await Promise.all([
    readMudflatSourceBundle(),
    readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8"),
  ]);
  assert.match(source, /function MudflatSeafoodGuide\(\{ activeStage, onClose \}/);
  assert.match(source, /const MUDFLAT_SEAFOOD_GUIDE: SeafoodGuideEntry\[\] = \(MUDFLAT_SEAFOOD_MARKET as SeafoodMarketItem\[\]\)\.map/);
  assert.match(source, /aria-label="해산물 도감 열기"/);
  assert.match(source, /className="ms-seafood-guide-link"/);
  assert.match(source, /className="ms-pause-guide-button"[\s\S]*해산물 도감 보기/);
  assert.match(source, /전체 해산물 목록을 먼저 훑어보고/);
  assert.match(source, /className="ms-seafood-list" role="list" aria-label="해산물 요약 목록"/);
  assert.match(source, /<details key=\{entry\.type\} className=\{`ms-seafood-card\$\{entry\.focus \? " is-focus" : ""\}`\} role="listitem">/);
  assert.match(source, /<summary>[\s\S]*className="ms-seafood-summary"[\s\S]*자세히/);
  assert.match(source, /className="ms-seafood-detail"[\s\S]*<small>체력<\/small>[\s\S]*<small>경험치·점수<\/small>[\s\S]*<small>등장·채집<\/small>/);
  assert.match(source, /if \(type === MUDFLAT_GAEBUL\.id\) return "5단계 깊은 펄"/);
  assert.match(source, /if \(type === MUDFLAT_PEARL\.id\) return "호미질 희귀 보상"/);
  assert.match(styles, /\.ms-layer\.ms-seafood-guide\{z-index:80/);
  assert.match(styles, /\.ms-layer\.ms-seafood-guide>section\{[\s\S]*?grid-template-rows:auto auto auto auto minmax\(0,1fr\)/);
  assert.match(styles, /\.ms-seafood-list\{min-height:0;overflow:auto;[\s\S]*?grid-template-columns:1fr;[\s\S]*?gap:8px/);
  assert.match(styles, /\.ms-layer\.ms-seafood-guide \.ms-seafood-list\{min-height:0;margin-top:0;[\s\S]*?display:block;[\s\S]*?overflow-y:auto/);
  assert.match(styles, /\.ms-layer\.ms-seafood-guide \.ms-seafood-card\{display:block;min-height:64px;margin:0 0 8px/);
  assert.match(styles, /\.ms-layer\.ms-seafood-guide \.ms-seafood-card>summary\{min-height:64px;box-sizing:border-box/);
  assert.match(styles, /\.ms-seafood-card summary\{[\s\S]*?grid-template-columns:minmax\(170px,1\.35fr\) minmax\(150px,1fr\) auto 72px/);
  assert.match(styles, /\.ms-seafood-detail\{[\s\S]*?grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.ms-seafood-thumb\{width:42px;height:42px/);
  assert.match(styles, /\.ms-seafood-thumb\.is-small-shrimp\{filter:sepia\(\.24\) saturate\(\.55\)/);
  assert.match(styles, /\.ms-shell\{overflow-x:clip\}/);
  assert.match(styles, /\.ms-setup \.ms-mode-picker\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important\}/);
});

test("provides a complete objective and victory guide for every game", async () => {
  const expectedGameIds = [
    "gomoku",
    "memory",
    "reversi",
    "mancala",
    "battleship",
    "dice",
    "checkers",
    "chess",
    "janggi",
    "winners-circle",
    "nine-mens-morris",
    "gonu",
    "domino",
    "backgammon",
    "chinese-checkers",
    "diamond",
    "incan-gold",
    "qwixx",
    "confrontation",
    "love-letter",
    "miniville",
    "pick-picnic",
    "epic-duels",
    "sd-gundam-deluxe",
    "scotland-yard",
    "whitechapel",
    "seven-wonders",
    "camel-up",
    "tichu",
    "cashflow-escape",
    "baccarat",
    "clocktowers",
    "pocket-stack",
    "color-chain",
    "number-drop",
    "dot-survivor",
    "untangle",
    "parking-escape",
    "paper-dungeon",
    "ten-seconds",
    "mudflat-survivor",
    "tetris",
    "stardraft",
    "baksal",
  ];

  assert.deepEqual(Object.keys(GAME_OBJECTIVES).sort(), expectedGameIds.sort());
  for (const [gameId, guide] of Object.entries(GAME_OBJECTIVES)) {
    for (const field of ["title", "summary", "objective", "victory", "finish"]) {
      assert.equal(
        typeof guide[field],
        "string",
        `${gameId}의 ${field} 항목이 문자열이어야 합니다.`,
      );
      assert.ok(
        guide[field].trim().length > 0,
        `${gameId}의 ${field} 항목이 비어 있습니다.`,
      );
    }
  }

  const guideSource = await readFile(
    new URL("../app/game-objective-guide.tsx", import.meta.url),
    "utf8",
  );
  assert.match(guideSource, /게임 목표/);
  assert.match(guideSource, /승리 조건/);
  assert.match(guideSource, /게임 종료 시점/);
  assert.match(guideSource, /game-objective-steps/);
  assert.match(guideSource, /modal && createPortal\(modal, document\.body\)/);
  assert.match(guideSource, /className="game-objective-scroll"/);
  assert.match(guideSource, /classList\.add\("paperoid-guide-open"\)/);
  assert.match(guideSource, /classList\.remove\("paperoid-guide-open"\)/);
  const globalStyles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(globalStyles, /\.game-objective-scroll\s*\{[\s\S]*?align-items:\s*safe center;[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;[\s\S]*?touch-action:\s*pan-y;/);
  assert.match(globalStyles, /html\.paperoid-guide-open,[\s\S]*?overflow:\s*hidden;/);
  assert.match(globalStyles, /\.game-objective-summary\s*\{[\s\S]*?font-size:\s*16px;[\s\S]*?line-height:\s*1\.72;/);
  assert.match(globalStyles, /\.game-objective-cards p\s*\{[\s\S]*?font-size:\s*15px;[\s\S]*?line-height:\s*1\.72;/);
  assert.match(globalStyles, /@media \(max-width: 640px\)[\s\S]*?\.game-objective-cards p\s*\{\s*font-size:\s*16px;/);
  const ruleStyles = await Promise.all([
    "camel-up.css",
    "cashflow-escape.css",
    "sd-gundam-deluxe.css",
    "seven-wonders.css",
    "tichu.css",
    "scotland-yard.css",
    "whitechapel.css",
  ].map((file) => readFile(new URL(`../app/${file}`, import.meta.url), "utf8")));
  for (const stylesheet of ruleStyles) {
    assert.match(stylesheet, /Rules remain readable on narrow phones/);
    assert.match(stylesheet, /font-size:\s*16px/);
    assert.match(stylesheet, /font-size:\s*14px/);
    assert.match(stylesheet, /line-height:\s*1\.7/);
  }
  assert.deepEqual(GAME_OBJECTIVES["mudflat-survivor"].steps.map((step) => step.title), ["이동", "채집과 위험", "베이스캠프 복귀"]);
  assert.match(GAME_OBJECTIVES["mudflat-survivor"].summary, /4분 동안 채집/);
  assert.match(GAME_OBJECTIVES["mudflat-survivor"].victory, /베이스캠프에 도착해야 성공/);

  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.equal(
    [...pageSource.matchAll(/<GuidedGame gameId=\{activeGame\}>/g)].length,
    expectedGameIds.length,
  );
});

test("uses independently centered Paperoid character images in the memory game", async () => {
  const memorySource = await readFile(new URL("../app/memory-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  const characterIds = [
    "moon-jelly",
    "teapot-snail",
    "lantern-owl",
    "coral-cat",
    "paper-dragon",
    "star-moth",
    "mushroom-diver",
    "cloud-whale",
  ];

  for (const id of characterIds) {
    const image = await readFile(new URL(`../public/memory-characters/${id}.png`, import.meta.url));
    assert.equal(image.subarray(1, 4).toString(), "PNG");
    assert.ok(image.length > 100_000);
  }
  assert.match(memorySource, /\["moon-jelly", "달빛 해파리"\]/);
  assert.match(memorySource, /\["cloud-whale", "구름 아기고래"\]/);
  assert.match(memorySource, /memoryCharacterLabel\(card\.symbol\)/);
  assert.match(memorySource, /return `\/memory-characters\/\$\{id\}\.png`/);
  assert.match(memorySource, /<img\s+className="memory-character"/);
  assert.match(styles, /\.memory-character \{[\s\S]*object-fit: contain;[\s\S]*object-position: center;/);
  assert.doesNotMatch(styles, /memory-character-atlas\.png|--memory-atlas-/);
});

test("loads every playable game through an independent lazy module", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const lazyGames = [...pageSource.matchAll(/^const \w+Game = lazy\(\(\) => import\(/gm)];

  assert.equal(lazyGames.length, 43);
  assert.match(pageSource, /lazy\(\(\) => import\("\.\/mudflat-survivor-game"\)/);
  assert.match(pageSource, /lazy\(\(\) => import\("\.\/gomoku-game"\)/);
  assert.match(pageSource, /lazy\(\(\) => import\("\.\/memory-game"\)/);
  assert.match(pageSource, /lazy\(\(\) => import\("\.\/stardraft\/stardraft-game"\)/);
  assert.match(pageSource, /<Suspense fallback=\{<GameLoadingScreen gameId=\{gameId\} \/>\}>/);
  assert.doesNotMatch(pageSource, /from "\.\/mudflat-survivor-game"/);
  assert.doesNotMatch(pageSource, /from "\.\/more-games"/);
});

test("applies the shared readable typography contract to every current and future game", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const layoutSource = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/game-readability.css", import.meta.url), "utf8");
  const guide = await readFile(new URL("../docs/game-ui-readability.md", import.meta.url), "utf8");

  assert.match(pageSource, /className="game-readability-scope"/);
  assert.match(pageSource, /data-game-id=\{gameId\}/);
  assert.match(layoutSource, /game-readability\.css/);
  assert.match(styles, /--game-font-body:\s*clamp\(15px/);
  assert.match(styles, /--game-font-control:\s*clamp\(15px/);
  assert.match(styles, /--game-font-meta:\s*clamp\(13px/);
  assert.match(styles, /--game-font-compact:\s*12px/);
  assert.match(guide, /12px.*미만의 보이는 텍스트를 새로 추가하지 않는다/);
});

test("server-renders the paperoid game library", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html lang="ko">/i);
  assert.match(html, /<title>paperoid — AI 보드게임 아지트<\/title>/i);
  assert.match(html, /paperoid/);
  const popularRecommendationTitles = ["해루질럿", "스타드래프트", "잉카의 다이아몬드", "오목", "장기", "러브레터", "큐윅스", "주사위 대결 Yahtzee"];
  let popularRecommendationCursor = -1;
  for (const title of popularRecommendationTitles) {
    const titleIndex = html.indexOf(`<h3>${title}</h3>`, popularRecommendationCursor + 1);
    assert.ok(titleIndex > popularRecommendationCursor, `${title} 인기 추천 순서`);
    popularRecommendationCursor = titleIndex;
  }
  for (const title of [
    "체스",
    "장기",
    "도미노",
    "백개먼",
    "차이니즈 체커",
    "잉카의 다이아몬드",
    "큐윅스",
    "러브레터",
    "바카라",
    "포켓 스택",
    "컬러 체인",
    "넘버 드롭",
    "도트 서바이버",
    "줄 풀기",
    "주차 탈출",
    "종이 던전",
    "10.00",
    "해루질럿",
  ]) {
    assert.match(pageSource, new RegExp(`title: "${title.replace(".", "\\.")}"`));
  }
  for (const hiddenTitle of [
    "만칼라",
    "고누",
    "나인 멘스 모리스",
    "다이아몬드 게임",
    "위너스 서클",
    "빛과 그림자의 대결",
    "미니빌",
    "픽 피크닉",
    "스타워즈 에픽 듀얼",
    "SD 건담 디럭스",
    "스코틀랜드 야드",
    "화이트채플",
    "7대 문명",
    "카멜 업",
    "티츄",
    "현금흐름 탈출",
    "테트리스",
  ]) {
    assert.doesNotMatch(html, new RegExp(hiddenTitle));
  }
  assert.match(html, /모든 게임 표시/);
  assert.match(html, /게임 찾기/);
  assert.match(html, /다른 게임 둘러보기/);
  assert.match(html, /더 많은 게임 보기/);
  assert.doesNotMatch(html, /전체 게임 보기/);
  assert.match(pageSource, /recentGames\.length > 0 && \(/);
  assert.match(pageSource, /title="이어서 하기"/);
  assert.match(pageSource, /title="인기 추천"/);
  assert.doesNotMatch(pageSource, /title="빠른 시작"/);
  assert.match(html, /사용자 의견/);
  assert.match(html, /개선안 또는 추가되면 좋을 게임을 남겨주세요/);
  assert.match(html, /의견 남기기/);
  assert.doesNotMatch(html, /게임 추천 게시판/);
  assert.doesNotMatch(html, /id="game-suggestion"/i);
  assert.match(pageSource, /id="game-suggestion"/i);
  assert.match(pageSource, /maxLength=\{50\}/i);
  assert.doesNotMatch(html, /예: 카탄, 루미큐브, 스플렌더/);
  assert.doesNotMatch(pageSource, /suggestionDate|<time dateTime=\{suggestion\.createdAt\}/);
  assert.doesNotMatch(html, /codex-preview|SkeletonPreview|react-loading-skeleton/);
});

test("separates traditional classics from the strategy category", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const classicGames = [
    "gomoku",
    "reversi",
    "mancala",
    "checkers",
    "chess",
    "janggi",
    "nine-mens-morris",
    "gonu",
    "domino",
    "chinese-checkers",
    "diamond",
  ];

  assert.match(pageSource, /type Category = [^;]*"고전게임"/);
  assert.match(pageSource, /const CATEGORIES:[\s\S]*?"고전게임"/);
  assert.match(pageSource, /type Category = [^;]*"카드"/);
  assert.match(pageSource, /id: "baccarat",[\s\S]*?category: "카드"/);
  assert.doesNotMatch(pageSource, /category: "카드게임"/);
  assert.match(pageSource, /id: "love-letter",[\s\S]*?category: "전략"/);
  for (const id of classicGames) {
    assert.match(pageSource, new RegExp(`id: "${id}",[\\s\\S]*?category: "고전게임"`));
  }
  assert.match(pageSource, /CATEGORIES\.map\(\(item\) => \([\s\S]*?onClick=\{\(\) => setHomeCategory\(item\)\}/);
  assert.match(pageSource, /onClick=\{\(\) => openFinder\(homeCategory\)\}/);
});

test("publishes Mudflat Maniac in a front-loaded mobile category", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const categoryOrder = '["전체", "모바일", "전략", "고전게임", "주사위", "터치류"';
  const hiddenSet = pageSource.match(/const DEFAULT_HIDDEN_GAME_IDS[\s\S]*?\]\);/)?.[0] ?? "";

  assert.match(pageSource, /type Category = [^;]*"모바일"/);
  assert.ok(pageSource.includes(`const CATEGORIES: Category[] = ${categoryOrder}`));
  assert.match(pageSource, /id: "mudflat-survivor",[\s\S]*?category: "모바일"/);
  assert.doesNotMatch(hiddenSet, /"mudflat-survivor"/);
});

test("keeps StarDraft in its own app/stardraft folder as a public mobile game at /stardraft", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const layoutSource = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const viteConfig = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  const hiddenSet = pageSource.match(/const DEFAULT_HIDDEN_GAME_IDS[\s\S]*?\]\);/)?.[0] ?? "";
  const folder = (await readdir(new URL("../app/stardraft/", import.meta.url))).sort();

  assert.deepEqual(folder, [
    "stardraft-ai.js",
    "stardraft-camera.js",
    "stardraft-counters.js",
    "stardraft-daily-panel.tsx",
    "stardraft-daily.js",
    "stardraft-data.js",
    "stardraft-engine.js",
    "stardraft-game.tsx",
    "stardraft-history.js",
    "stardraft-lab.tsx",
    "stardraft-learn.js",
    "stardraft-pixi.ts",
    "stardraft-replay.js",
    "stardraft-report.js",
    "stardraft-sprites.ts",
    "stardraft-storage.js",
    "stardraft-theme.tsx",
    "stardraft-tips.js",
    "stardraft-types.ts",
    "stardraft-watch.tsx",
    "stardraft.css",
  ]);
  assert.equal((await readdir(new URL("../app/", import.meta.url))).some((file) => /^(stardraft|frontline)/.test(file) && file !== "stardraft"), false);
  assert.match(pageSource, /const StardraftGame = lazy\(\(\) => import\("\.\/stardraft\/stardraft-game"\)/);
  assert.match(layoutSource, /import "\.\/stardraft\/stardraft\.css";/);
  // 게임 설명은 떠 있는 버튼 대신 메뉴 위쪽 줄과 일시정지 창 안에 둔다. 배속 버튼은 없앴다.
  const stardraftSource = await readFile(new URL("../app/stardraft/stardraft-game.tsx", import.meta.url), "utf8");
  assert.equal(stardraftSource.match(/<GameObjectiveGuide gameId="stardraft" inline \/>/g)?.length, 2);
  assert.doesNotMatch(stardraftSource, /게임 속도 전환/);
  assert.match(stardraftSource, /<h1>간단한 조작\. 명작의 즐거움\.<\/h1>/);
  // 전투 화면 안에서 새 경기를 열 때(오늘의 대전 "다시 도전") 그래픽 엔진이 남아 있으면 "전장을 준비하고 있습니다" 안내막을 다시 띄우지 않는다.
  // 엔진을 만드는 effect는 화면이 바뀔 때만 돌아서, 띄우면 안내막이 지도를 가린 채 경기가 흘렀다. 경기 시계도 안내막이 걷힌 뒤에만 돈다.
  assert.match(stardraftSource, /if \(!pixiRef\.current\) setRenderer\("loading"\);/);
  assert.equal(stardraftSource.match(/setRenderer\("loading"\)/g)?.length, 3, "안내막을 다시 띄우는 곳은 엔진이 없을 때·엔진 정리·다시 불러오기 셋뿐이다");
  assert.match(stardraftSource, /pixiRef\.current && rendererRef\.current === "ready" && !pausedRef\.current/);
  // 지도를 준비하는 동안 조작 잠금(inert)은 안내막과 같은 상태에서 렌더 중에 바로 셈한다(타이머·ref 없이): 안내막이 걷히는 렌더에서 함께 풀린다.
  assert.match(stardraftSource, /const locked = renderer === "loading";/);
  assert.equal(stardraftSource.match(/inert=\{locked \|\| undefined\}/g)?.length, 3, "지도 아래 줄(생산 대기열·정찰 버튼)·조작 패널(건물 강제공격 포함)·감독 패널을 잠근다");
  assert.doesNotMatch(stardraftSource, /className="stw-speed"[^>]*inert/, "일시정지는 로딩 중에도 쓸 수 있다");
  const loadingLockCss = await readFile(new URL("../app/stardraft/stardraft.css", import.meta.url), "utf8");
  assert.match(loadingLockCss, /\.stw-play-shell \[inert\] \{ pointer-events:none; opacity:\.72; \}/);
  assert.doesNotMatch(stardraftSource, /전략은 당신이|전투는 병력이/);
  assert.match(pageSource, /id: "stardraft",[\s\S]*?title: "스타드래프트",[\s\S]*?category: "모바일"/);
  assert.doesNotMatch(pageSource, /frontline/i);
  // 2026-11 공개: 홈 목록에 보인다.
  assert.doesNotMatch(hiddenSet, /"stardraft"/);
  // 내부 ID·폴더·주소·저장 키가 모두 stardraft다. 예전 이름(starswar)은 주소·즐겨찾기·저장 데이터 어디에서도 이어 주지 않는다.
  assert.doesNotMatch(pageSource, /starswar/i);
  for (const file of folder) {
    const text = await readFile(new URL(`../app/stardraft/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /starswar/i, `${file}에 예전 이름이 남아 있지 않다`);
  }
  // 내부 ID가 곧 주소라 따로 바꿔 주는 줄이 없다(/stardraft).
  assert.doesNotMatch(pageSource, /if \(gameId === "stardraft"\)/);
  assert.match(pageSource, /return gameId \? `\/\$\{gameId\}` : "\/";/);

  const pixiSource = await readFile(new URL("../app/stardraft/stardraft-pixi.ts", import.meta.url), "utf8");
  assert.match(pixiSource, /import\("pixi\.js"\)/, "PixiJS는 브라우저에서만 동적으로 불러온다");
  assert.match(pixiSource, /pixi\.js\/unsafe-eval/);
  assert.match(viteConfig, /consumer === "server"/, "서버 번들에서는 PixiJS를 뺀다");

  const gameSource = await readFile(new URL("../app/stardraft/stardraft-game.tsx", import.meta.url), "utf8");
  for (const label of ["경제·건설", "생산", "연구", "병력", "출격", "후퇴", "집결지", "자동 출격", "정찰", "모든 \\{mainName\\}", "내 종족", "상대 종족", "무작위", "전투 시작"]) assert.match(gameSource, new RegExp(label));
  assert.match(gameSource, /data-game-menu="true"/);
  assert.match(gameSource, /preloadStwPixiRenderer\(\)\.catch/);
  assert.match(gameSource, /iconTimer = window\.setTimeout[\s\S]*?pixi\.exportIcons\(\)[\s\S]*?, 50\)/);
  assert.match(gameSource, /지도가 표시될 때까지 전투 시간은 흐르지 않습니다\./);
  assert.match(gameSource, /지도 다시 불러오기/);
  // 메인 화면은 늘 종족 둘 다 무작위·평원·보통으로 시작하고(선택을 저장하지 않는다), 고른 난이도 카드는 어떤 테마에서도 강조색으로 채워 "✓ 선택"을 붙인다.
  assert.match(gameSource, /MENU_DEFAULTS = \{ races: \{ player: "random", enemy: "random" \}[^\n]*map: "plain"[^\n]*difficulty: "normal"/);
  assert.doesNotMatch(gameSource, /paperoid-stardraft-(difficulty|race|map)"/);
  assert.match(gameSource, /DIFFICULTY_IDS: StwDifficulty\[\] = \["beginner", "easy", "normal", "hard"/);
  // 전적 옆 경기 기록 초기화: 한 번 더 눌러야 전적과 최단 승리를 지운다.
  assert.match(gameSource, /경기 기록 초기화/);
  // 펼친 상태 줄은 기록 전체가 아니라 지금 챙길 것과 최근 경고만 짧게 보인다. 출격 버튼은 없다(지도 탭이 적 본진·적 건물을 누를 때만 공격).
  assert.match(gameSource, /function statusAdvice\(game: StwState\)/);
  // 경비: 보낼 수(전체·1·2·4기), 본진 경비 바로가기, 경비 해제.
  assert.match(gameSource, /const SQUAD_COUNTS = \[0, 1, 2, 4\] as const/);
  assert.match(gameSource, /type: "squadMove", units: selected, y: 96, guard: true, post: "home"/);
  assert.match(gameSource, /type: "guardRelease", post: post\.key/);
  // 전투 화면 배치(2027-01): 맨 위는 ← · 시간과 두 글자 종족 제목 · 일시정지. 생산 대기열은 지도 아래 줄(넘치면 "+n"), 자원·인구·일꾼은 탭 아래 고정 줄.
  // 부대 지휘는 병력 탭에 늘 펼쳐 두고(병력 탭을 떠나면 고른 부대가 풀린다), 건물 강제공격도 병력 탭의 공격 목표에 있다. 바꿔도 고른 부대는 풀리지 않는다.
  assert.match(gameSource, /const RACE_SHORT: Record<StwRaceId, string> = \{ protoss: "프토", terran: "테란", zerg: "저그" \}/);
  assert.match(gameSource, /<strong>\{stwClock\(game\.time\)\}<\/strong><span className="stw-brand">/);
  assert.match(gameSource, /stw-top-note[^\n]*\n\s*\}\)\(\)\}\n\s*\{\/\* 일시정지: 맨 위 오른쪽\.[^\n]*\n\s*<div className="stw-speed">/);
  assert.match(gameSource, /<div className="stw-status" inert=\{locked \|\| undefined\}>\s*<div className="stw-status-row">\s*<QueueStrip /);
  assert.match(gameSource, /const shown = overflow \? items\.slice\(0, fit - 1\) : items;/);
  assert.match(gameSource, /<nav className="stw-tabs">[\s\S]*?<\/nav>\s*<EconLine game=\{game\} \/>/);
  assert.match(gameSource, /<ArmyTab game=\{game\} issue=\{issue\} squad=\{squadPanel\} \/>/);
  assert.match(gameSource, /if \(item\.id !== "army" && selected\.length\) setSelected\(\[\]\)/);
  assert.match(gameSource, /\[\["fight", "교전 우선"\], \["buildings", "건물 강제공격"\]\]/);
  assert.doesNotMatch(gameSource, /squadOpen|statusOpen|className="stw-focus"/);
  // 소식·챙길 것은 지도를 가리지 않게 맨 위 일시정지 옆 두 줄 글씨로 보이고, 좁은 폰에서도 수입 숫자를 숨기지 않는다.
  assert.match(gameSource, /className=\{`stw-top-note tone-/);
  assert.doesNotMatch(gameSource, /stw-map-advice/);
  assert.match(loadingLockCss, /\.stw-top-note \{[^}]*-webkit-line-clamp:2/);
  assert.doesNotMatch(loadingLockCss, /\.stw-res em \{ display:none; \}/);
  assert.match(gameSource, /"dropRecall", "focus"\]/);
  assert.doesNotMatch(gameSource, /playerLog\.slice\(-6\)/);
  assert.doesNotMatch(gameSource, /className="stw-attack"|이 부대 출격/);
  assert.match(gameSource, /const empty: BattleRecord = \{ wins: 0, losses: 0, best: \{\} \};\s*writeRecord\(empty\)/);
  assert.match(gameSource, /onClick=\{\(\) => pickDifficulty\(id\)\}/);
  const stardraftCss = await readFile(new URL("../app/stardraft/stardraft.css", import.meta.url), "utf8");
  const activeRule = stardraftCss.lastIndexOf(".stw-shell .stw-difficulty button.active {");
  assert.ok(activeRule > stardraftCss.lastIndexOf('[data-theme="swiss"]') && activeRule > stardraftCss.lastIndexOf('[data-theme="board"]'), "선택 표시 규칙이 테마 규칙 뒤에 온다");
  assert.match(stardraftCss.slice(activeRule), /background:var\(--stw-gold\) !important/);
  assert.match(stardraftCss, /\.stw-difficulty button\.active::after \{ content:"✓ 선택"/);
  assert.match(pixiSource, /let stwPixiModulePromise: Promise<PixiModule> \| null = null/);
  assert.match(pixiSource, /return loadStwPixiModule\(\)/);
  const brief = await readFile(new URL("../docs/stardraft-design.md", import.meta.url), "utf8");
  assert.match(brief, /app\/stardraft\//);
});

test("detects published site updates and refreshes only through safe user actions", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const versionRoute = await readFile(new URL("../app/api/version/route.ts", import.meta.url), "utf8");
  const viteConfig = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(viteConfig, /VITE_PAPEROID_BUILD_ID/);
  assert.match(viteConfig, /execFileSync\("git", \["rev-parse", "--short=12", "HEAD"\]/);
  assert.match(viteConfig, /catch \{ return "development"; \}/);
  assert.match(versionRoute, /Cache-Control[\s\S]*?no-store/);
  assert.match(pageSource, /UPDATE_CHECK_INTERVAL_MS = 5 \* 60 \* 1000/);
  assert.match(pageSource, /fetch\(`\/api\/version\?t=\$\{Date\.now\(\)\}`[\s\S]*?cache: "no-store"/);
  assert.match(pageSource, /window\.addEventListener\("pageshow", checkNow\)/);
  assert.match(pageSource, /window\.addEventListener\("focus", checkNow\)/);
  assert.match(pageSource, /window\.addEventListener\("online", checkNow\)/);
  assert.match(pageSource, /document\.addEventListener\("visibilitychange", checkWhenVisible\)/);
  assert.match(pageSource, /if \(updateAvailable\) \{\s*applyUpdate\(id\);\s*return;/);
  assert.match(pageSource, /const exitGame = \(\) => \{\s*if \(updateAvailable\) \{\s*applyUpdate\(null\);/);
  assert.match(pageSource, /onExit=\{exitGame\}/);
  assert.match(pageSource, /PENDING_GAME_AFTER_UPDATE_KEY/);
  assert.match(pageSource, /const activeGameRef = useRef<GameId \| null>\(null\)/);
  assert.match(pageSource, /const \[activeGameForUpdate, setActiveGameForUpdate\] = useState<GameId \| null>\(null\)/);
  assert.match(pageSource, /setActiveGameForUpdate\(game\)/);
  assert.match(pageSource, /const gameToRestore = pendingGame === undefined \? activeGameRef\.current : pendingGame/);
  assert.match(pageSource, /onActiveGameChange\(activeGame\)/);
  assert.match(pageSource, /placement=\{activeGameForUpdate \? "game" : "home"\}/);
  assert.match(pageSource, /placement\?: "home" \| "game"/);
  assert.match(pageSource, /const shouldCollapse = isCollapsed/);
  assert.match(pageSource, /app-update-notice \$\{isGamePlacement \? "is-game" : ""\} \$\{shouldCollapse \? "is-collapsed" : ""\}/);
  assert.match(pageSource, /새 버전이 준비되었습니다/);
  assert.match(pageSource, /게임 나가기나 새 게임 시작 시 자동으로 반영됩니다\./);
  assert.match(pageSource, /const \[isUpdating, setIsUpdating\] = useState\(false\)/);
  assert.match(pageSource, /const \[isCollapsed, setIsCollapsed\] = useState\(false\)/);
  assert.match(pageSource, /window\.setTimeout\(\(\) => setIsCollapsed\(true\), 2000\)/);
  assert.match(pageSource, /setIsUpdating\(true\)[\s\S]*?requestAnimationFrame\(\(\) => window\.requestAnimationFrame\(onUpdate\)\)/);
  assert.match(pageSource, /disabled=\{isUpdating\} aria-busy=\{isUpdating\}/);
  assert.match(pageSource, /app-update-spinner/);
  assert.match(pageSource, /app-update-refresh-icon/);
  assert.match(pageSource, /app-update-refresh-icon[\s\S]*?<svg viewBox="0 0 24 24" focusable="false">[\s\S]*?<path[\s\S]*?<path/);
  assert.match(pageSource, /isUpdating \? "새로고침 중" : "새로고침"/);
  assert.doesNotMatch(pageSource, /지금 업데이트/);
  assert.match(styles, /\.app-update-notice\s*\{[\s\S]*?position:\s*fixed;[\s\S]*?z-index:\s*10000;/);
  assert.match(styles, /\.app-update-notice\.is-collapsed\s*\{[\s\S]*?width:\s*56px;[\s\S]*?min-height:\s*56px;/);
  assert.match(styles, /\.app-update-notice\.is-collapsed button\s*\{[\s\S]*?display:\s*grid;[\s\S]*?place-items:\s*center;[\s\S]*?gap:\s*0;/);
  assert.match(styles, /\.app-update-notice\.is-collapsed \.app-update-label\s*\{[^}]*display:\s*none;/);
  assert.match(styles, /\.app-update-notice\.is-collapsed > span\s*\{[^}]*display:\s*none;/);
  assert.match(styles, /\.app-update-notice\.is-game\s*\{[\s\S]*?width:\s*min\(440px,[\s\S]*?top:\s*max\(96px,[\s\S]*?bottom:\s*auto;[\s\S]*?background:\s*rgba\(35,\s*29,\s*48,\s*\.96\);/);
  assert.match(styles, /\.app-update-notice\.is-game > span\s*\{[^}]*display:\s*grid;/);
  assert.match(styles, /\.app-update-notice\.is-game\.is-collapsed\s*\{[\s\S]*?width:\s*56px;[\s\S]*?max-width:\s*56px;[\s\S]*?background:\s*transparent;/);
  assert.match(styles, /\.app-update-notice\.is-game\.is-collapsed > span\s*\{[^}]*display:\s*none;/);
  assert.match(styles, /\.app-update-notice\.is-game\.is-collapsed button\s*\{[\s\S]*?width:\s*56px;[\s\S]*?display:\s*grid;[\s\S]*?place-items:\s*center;/);
  assert.match(styles, /\.app-update-notice\.is-game\.is-collapsed \.app-update-label\s*\{[^}]*display:\s*none;/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.app-update-notice\.is-game\s*\{[\s\S]*?top:\s*max\(154px,[\s\S]*?bottom:\s*auto;/);
  assert.match(styles, /\.app-update-refresh-icon svg\s*\{[\s\S]*?width:\s*22px;[\s\S]*?height:\s*22px;[\s\S]*?stroke:\s*currentColor;/);
  assert.doesNotMatch(styles, /\.app-update-notice\.is-collapsed \.app-update-refresh-icon\s*\{\s*translate:/);
  assert.match(styles, /transition:\s*width \.5s/);
  assert.match(styles, /\.app-update-spinner\s*\{[\s\S]*?border-radius:\s*50%;[\s\S]*?animation:\s*app-update-spin/);
  assert.match(styles, /@keyframes app-update-spin/);
});

test("keeps the home introduction compact on mobile", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(pageSource, /지금, <em>한 판<\/em> 즐겨볼까요/);
  assert.match(pageSource, /className=\"hero-mudflat-shortcut\"[\s\S]*?onClick=\{\(\) => launchGame\(\"mudflat-survivor\"\)\}[\s\S]*?>\s*\?\s*<\/button>/);
  assert.match(styles, /\.hero-mudflat-shortcut \{[\s\S]*?font: inherit/);
  assert.match(styles, /\.hub-hero \{[\s\S]*?min-height: 132px/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.hub-hero \{[\s\S]*?min-height: 104px/);
  assert.match(pageSource, /className="home-explore-panel"/);
  assert.match(pageSource, /className="game-shelf-track home-category-preview-grid"/);
  assert.match(pageSource, /className="more-games-link"/);
  assert.match(pageSource, /const \[expanded, setExpanded\] = useState\(false\)/);
});

test("opens the game finder with visible categories and without summoning the keyboard", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.doesNotMatch(pageSource, /<input\s+[\s\S]*?autoFocus[\s\S]*?type="search"/);
  assert.match(pageSource, /className="finder-game-thumb"[\s\S]*?<GameArtwork game=\{game\} \/>/);
  assert.doesNotMatch(pageSource, /finder-game-thumb"[^>]*>\{game\.title\.slice/);
  assert.match(styles, /\.finder-category-row\s*\{[\s\S]*?flex:\s*0 0 auto;/);
  assert.match(styles, /\.finder-game-list\s*\{[\s\S]*?flex:\s*1 1 auto;[\s\S]*?overflow-y:\s*auto;/);
  assert.match(styles, /\.finder-game-thumb \.card-art\s*\{[\s\S]*?transform:\s*translate\(-50%, -50%\) scale\(\.24\);/);
});

test("registers six responsive casual games with touch, keyboard, and saved records", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const source = await readFile(new URL("../app/casual-games.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/casual-games.css", import.meta.url), "utf8");

  for (const id of ["pocket-stack", "color-chain", "number-drop", "dot-survivor", "untangle", "parking-escape"]) {
    assert.match(pageSource, new RegExp(`activeGame === "${id}"`));
    assert.match(pageSource, new RegExp(`id: "${id}"`));
  }
  assert.match(pageSource, /category: "터치류"/);
  assert.match(pageSource, /type Category = [^;]*"퍼즐"/);
  assert.match(pageSource, /id: "parking-escape",[\s\S]*?category: "퍼즐"/);
  assert.doesNotMatch(pageSource, /category: "캐주얼"/);
  assert.match(source, /window\.localStorage/);
  assert.match(source, /onPointerDown/);
  assert.match(source, /ArrowLeft/);
  assert.match(styles, /@media \(max-width: 700px\)/);
  assert.match(styles, /touch-action: none/);
  assert.match(styles, /\.parking-board\s*\{[\s\S]*?width:\s*calc\(100% - 48px\)/);
  assert.match(styles, /\.parking-exit\s*\{[\s\S]*?width:\s*48px/);
  assert.match(source, /className="cg-brand">paperoid<\/span>/);
  assert.doesNotMatch(source, /paperoid · CASUAL/);
  assert.match(styles, /\.cg-topbar\s*\{[\s\S]*?color:\s*#17202b/);
  assert.match(styles, /\.cg-topbar > button:first-child\s*\{[\s\S]*?background:\s*#fff/);
});

test("provides 50 ordered and valid Parking Escape levels", () => {
  assert.equal(PARKING_LEVELS.length, 50);
  assert.equal(PARKING_LEVELS.filter((level) => level.difficulty === "초급").length, 5);
  assert.equal(PARKING_LEVELS.filter((level) => level.difficulty === "중급").length, 20);
  assert.equal(PARKING_LEVELS.filter((level) => level.difficulty === "고급").length, 25);
  const minimumByDifficulty = { 초급: 5, 중급: 10, 고급: 15 };

  for (const [index, level] of PARKING_LEVELS.entries()) {
    assert.equal(level.number, index + 1);
    assert.ok(level.minMoves >= minimumByDifficulty[level.difficulty]);
    assert.equal(parkingMinimumMoves(level.cars), level.minMoves, `level ${level.number} minimum-move label must match its actual shortest solution`);
    assert.equal(level.cars[0].id, "T");
    assert.equal(level.cars[0].axis, "h");
    assert.equal(level.cars[0].y, 2);
    const occupied = new Set();
    for (const car of level.cars) {
      for (let step = 0; step < car.len; step += 1) {
        const x = car.x + (car.axis === "h" ? step : 0);
        const y = car.y + (car.axis === "v" ? step : 0);
        assert.ok(x >= 0 && x < 6 && y >= 0 && y < 6, `level ${level.number} has an out-of-bounds car`);
        assert.ok(!occupied.has(`${x},${y}`), `level ${level.number} has overlapping cars`);
        occupied.add(`${x},${y}`);
      }
    }
  }

  assert.ok(PARKING_LEVELS[0].minMoves < PARKING_LEVELS[24].minMoves);
  assert.ok(PARKING_LEVELS[24].minMoves <= PARKING_LEVELS[25].minMoves);
  assert.ok(PARKING_LEVELS[25].minMoves < PARKING_LEVELS[49].minMoves);
});

test("runs a private touch-friendly Tetris with seven-bag scoring and speed levels", async () => {
  assert.equal(TETRIS_WIDTH, 10);
  assert.equal(TETRIS_HEIGHT, 20);
  assert.equal(new Set(TETRIS_TYPES).size, 7);
  assert.equal(new Set(shuffleTetrisBag(() => 0.42)).size, 7);
  assert.ok(TETRIS_TYPES.every((type) => tetrisShape(type, 0).length === 4));
  assert.equal(tetrisLineScore(4, 2), 1600);
  assert.ok(tetrisDropDelay(8) < tetrisDropDelay(1));

  const board = createTetrisBoard();
  const piece = { type: "O", x: 4, y: 18, rotation: 0 };
  assert.equal(canPlaceTetrisPiece(board, piece), true);
  const locked = lockTetrisPiece(board, piece);
  assert.equal(locked[18][4], "O");
  const fullBoard = locked.map((row, index) => index === 19 ? Array(10).fill("I") : row);
  assert.equal(clearTetrisLines(fullBoard).cleared, 1);

  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const source = await readFile(new URL("../app/tetris-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/tetris.css", import.meta.url), "utf8");
  assert.match(pageSource, /id: "tetris",[\s\S]*?category: "터치류"/);
  assert.match(pageSource, /DEFAULT_HIDDEN_GAME_IDS[\s\S]*?"tetris"/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /onClick=\{rotate\}/);
  assert.match(source, /paperoid-tetris-best/);
  assert.match(styles, /touch-action:manipulation/);
});

test("moves Dot Survivor with relative drag instead of tap teleportation", async () => {
  const source = await readFile(new URL("../app/casual-games.tsx", import.meta.url), "utf8");

  assert.match(source, /originX: event\.clientX, originY: event\.clientY/);
  assert.match(source, /event\.clientX - dragRef\.current\.originX/);
  assert.match(source, /pointerInputRef\.current = \{ x: 0, y: 0 \}/);
  assert.match(source, /onPointerUp=\{pointerEnd\}/);
  assert.match(source, /onPointerCancel=\{pointerEnd\}/);
  assert.match(source, /onLostPointerCapture=\{pointerEnd\}/);
  assert.doesNotMatch(source, /onPointerDown=\{move\} onPointerMove=\{move\}/);
  assert.match(source, /한 번의 터치로 순간이동하지 않습니다/);
});

test("runs Paper Dungeon from class selection through the tenth-floor boss", async () => {
  assert.equal(PAPER_DUNGEON_CLASSES.length, 3);
  assert.equal(PAPER_DUNGEON_ENEMIES.length, 10);
  assert.equal(PAPER_DUNGEON_ENEMIES[4].boss, true);
  assert.equal(PAPER_DUNGEON_ENEMIES[9].boss, true);

  let run = createPaperDungeonRun("scribe", "모모");
  assert.equal(run.phase, "battle");
  assert.equal(run.floor, 1);
  assert.equal(run.player.name, "모모");
  assert.match(run.logs[0], /모모가/);
  assert.equal(isPaperDungeonSave(run), true);
  run.player.attack = 500;

  for (let floor = 1; floor <= 10; floor += 1) {
    run = resolvePaperDungeonAction(run, "attack", () => 0.5);
    if (floor < 10) {
      assert.equal(run.phase, "reward");
      assert.equal(run.rewards.length, 3);
      run = choosePaperDungeonReward(run, "essence");
      run.player.attack = 500;
      assert.equal(run.floor, floor + 1);
      assert.equal(run.phase, "battle");
    }
  }
  assert.equal(run.phase, "victory");
  assert.equal(run.floor, 10);
  assert.equal(run.defeated, 10);

  const source = await readFile(new URL("../app/paper-dungeon-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/paper-dungeon.css", import.meta.url), "utf8");
  assert.match(source, /paperoid-paper-dungeon-save-v1/);
  assert.match(source, /Arrow|keydown|KeyboardEvent/);
  assert.match(source, /자동 저장된 원정/);
  assert.match(styles, /@media \(max-width: 700px\)/);
});

test("judges 10.00 with millisecond precision and supports a five-round challenge", async () => {
  assert.equal(TEN_SECONDS_TARGET_MS, 10_000);
  assert.deepEqual(judgeTenSeconds(10_000), {
    elapsed: 10_000,
    difference: 0,
    absoluteError: 0,
    score: 10_000,
    rating: "완벽",
  });
  assert.equal(judgeTenSeconds(10_049).rating, "전설");
  assert.equal(judgeTenSeconds(9_900).rating, "달인");
  assert.equal(judgeTenSeconds(10_700).rating, "다시 도전");
  assert.equal(formatTenSeconds(83, true), "+0.083초");
  assert.equal(formatTenSeconds(-127, true), "−0.127초");

  const summary = summarizeTenSeconds([9_950, 10_020, 10_100, 9_990, 10_040]);
  assert.equal(summary.rounds, 5);
  assert.equal(summary.averageError, 44);
  assert.equal(summary.bestError, 10);

  const source = await readFile(new URL("../app/ten-seconds-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/ten-seconds.css", import.meta.url), "utf8");
  assert.match(source, /performance\.now\(\)/);
  assert.match(source, /visibilitychange/);
  assert.match(source, /event\.code !== "Space"/);
  assert.match(source, /paperoid-ten-seconds-records-v1/);
  assert.match(styles, /touch-action: manipulation/);
  assert.match(styles, /@media \(max-width:700px\)/);
});

test("uses an invisible relative-drag joystick for Mudflat Survivor", async () => {
  assert.equal(MUDFLAT_RUN_SECONDS, 240);
  assert.equal(MUDFLAT_RETURN_GUIDE_SECONDS, 10);
  assert.equal(MUDFLAT_TIDE_SPEED_MULTIPLIER, .2);
  assert.equal(MUDFLAT_TIDE_DAMAGE_RATIO_PER_SECOND, .05);
  assert.equal(MUDFLAT_TIDE_MESSAGE_INTERVAL, 15);
  assert.deepEqual(mudflatTideStats(229, 100), { guideVisible: false, active: false, speedMultiplier: 1, damagePerSecond: 0 });
  assert.deepEqual(mudflatTideStats(230, 100), { guideVisible: true, active: false, speedMultiplier: 1, damagePerSecond: 0 });
  assert.deepEqual(mudflatTideStats(240, 100), { guideVisible: true, active: true, speedMultiplier: .2, damagePerSecond: 5 });
  assert.equal(MUDFLAT_JOYSTICK_RADIUS, 72);
  assert.ok(MUDFLAT_CREATURES.length >= 6);
  assert.equal(MUDFLAT_CREATURES.at(-1).boss, true);

  assert.deepEqual(mudflatJoystickVector(2, 2), { x: 0, y: 0, strength: 0 });
  const horizontal = mudflatJoystickVector(72, 0);
  assert.equal(horizontal.x, 1);
  assert.equal(horizontal.y, 0);
  assert.equal(horizontal.strength, 1);
  const diagonal = mudflatJoystickVector(100, 100);
  assert.ok(Math.abs(diagonal.x - Math.SQRT1_2) < 0.0001);
  assert.ok(Math.abs(diagonal.y - Math.SQRT1_2) < 0.0001);
  assert.equal(diagonal.strength, 1);

  assert.equal(mudflatCreatureForTime(0, 0.99).id, "small-crab");
  assert.notEqual(mudflatCreatureForTime(130, 0.99).id, "small-crab");
  assert.equal(mudflatCreatureForTime(80, 0.989).id, "shrimp");
  assert.equal(mudflatCreatureForTime(80, 0.99).id, "large-shrimp");
  assert.equal(mudflatCreatureForTime(80, 0.99, { headlamp: true }).id, "whelk");
  assert.equal(mudflatCreatureForTime(80, 0.834, { headlamp: true }).id, "fist-whelk");
  assert.equal(mudflatCreatureForTime(80, 0.851, { headlamp: true }).id, "whelk");
  assert.equal(mudflatCreatureForTime(100, 0.99, { headlamp: true }).id, "golbaengi");
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(mudflatHeadlampDiscoveryRange), [0, 155, 185, 215, 245, 275, 305]);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(mudflatHeadlampEncounterLimit), [0, 1, 2, 2, 3, 3, 4]);
  assert.equal(mudflatEquipmentDescription("headlamp", 1), "반경 155 안에서 소라와 골뱅이를 밝힙니다.");
  assert.equal(mudflatEquipmentDescription("headlamp", 6), "반경 305 안에서 소라와 골뱅이를 밝힙니다.");
  const whelk = MUDFLAT_CREATURES.find((creature) => creature.id === "whelk");
  const golbaengi = MUDFLAT_CREATURES.find((creature) => creature.id === "golbaengi");
  assert.equal(whelk.speed, 155 * .05);
  assert.equal(whelk.movement, "flee");
  assert.equal(golbaengi.speed, 155 * .05);
  assert.equal(golbaengi.movement, "chase");
  assert.equal(golbaengi.sprite, "/mudflat-creatures/golbaengi-v2.png");
  assert.equal(MUDFLAT_CREATURES.find((creature) => creature.id === "fist-whelk").speed, 155 * .05);
  assert.equal(mudflatShellMovementSpeed(155), 7.75);
  assert.equal(mudflatShellMovementSpeed(200), 10);
  assert.ok(mudflatSpawnInterval(200) < mudflatSpawnInterval(0));
  assert.ok(mudflatSpawnInterval(0, "normal") < mudflatSpawnInterval(0, "kids"));
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map((stage) => mudflatOpeningWaveCount(stage)), [0, 0, 8, 10, 12, 14, 16, 18]);
  assert.equal(mudflatOpeningWaveCount(8, "kids"), 0);
  assert.equal(mudflatStageSpawnInterval(3, "normal", .47), .42);
  assert.equal(mudflatStageSpawnInterval(5, "normal", .52), .37);
  assert.ok(Math.abs(mudflatStageSpawnInterval(8, "normal", .3) - .295) < 1e-9);
  assert.equal(mudflatStageSpawnInterval(3, "kids", .6), .6);
  assert.equal(mudflatOpeningCreatureSpeedMultiplier(3, 0, "small-crab"), 1.1);
  assert.equal(mudflatOpeningCreatureSpeedMultiplier(8, 0, "shrimp"), 1.22);
  assert.equal(mudflatOpeningCreatureSpeedMultiplier(8, 30, "shrimp"), 1.11);
  assert.equal(mudflatOpeningCreatureSpeedMultiplier(8, 60, "shrimp"), 1);
  assert.equal(mudflatOpeningCreatureSpeedMultiplier(8, 0, "pufferfish"), 1);
  assert.equal(mudflatPufferEventInterval(2, .5), Infinity);
  assert.ok(mudflatPufferEventInterval(3, 0) >= 25);
  assert.deepEqual([3, 4, 5, 6, 7, 10].map(mudflatCrabRushRows), [0, 2, 3, 4, 5, 5]);
  assert.deepEqual([26, 70, 110, 150, 190].map((elapsed) => mudflatCrabRushCrabsPerRow(4, elapsed)), [8, 11, 14, 17, 20]);
  assert.equal(mudflatCrabRushCrabsPerRow(5, 26), 10);
  assert.equal(mudflatCrabRushCrabsPerRow(8, 26), 16);
  assert.equal(mudflatCrabRushCrabsPerRow(3, 240), 0);
  assert.equal(mudflatCrabRushInterval(3, .5), Infinity);
  assert.ok(mudflatCrabRushInterval(8, .5) > 30);
  assert.deepEqual([5, 6, 7, 8, 10].map(mudflatMudZombieCount), [0, 20, 30, 40, 40]);
  assert.equal(mudflatJellyfishInterval(7), Infinity);
  assert.equal(mudflatJellyfishInterval(8), 30);
  assert.equal(mudflatJellyfishPoisonDamage(), 4);
  assert.deepEqual([0, .19, .2, .79, .8, .999999].map((roll) => mudflatSeafoodSwarmCount(6, roll)), [8, 8, 9, 11, 12, 12]);
  assert.equal(mudflatSeafoodSwarmCount(5, .5), 0);
  assert.equal(mudflatSeafoodSwarmCount(7, .999999), 13);
  assert.equal(mudflatSeafoodSwarmCount(10, .999999), 16);
  assert.equal(mudflatSeafoodSwarmInterval(5, .5, .5), Infinity);
  assert.ok(mudflatSeafoodSwarmInterval(6, 0, 0) < mudflatSeafoodSwarmInterval(6, 0, .5));
  assert.ok(mudflatSeafoodSwarmInterval(6, 0, .5) < mudflatSeafoodSwarmInterval(6, 0, .9));
  assert.ok(mudflatSeafoodSwarmInterval(6, 0, 0, true) >= 9);
  assert.equal(mudflatUpgradeChoices(2, {}).length, 3);
  assert.deepEqual(MUDFLAT_GENERAL_UPGRADES.map((upgrade) => upgrade.name), ["쓸어담기", "집게 숙련도", "작살던지기", "갯벌 장화", "든든한 간식", "돌뒤집개", "뜰채", "호미질", "전기 스파크", "그물 투척", "소쿠리의 달인", "호미봇", "건곤대나이", "뻘권", "파이어볼", "화염 방사", "서리 발자국", "빙결 파동", "번개 체인", "낙뢰"]);
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "basket").description, "경험치와 보상을 끌어당기는 범위가 넓어집니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "rocker").description, "돌 밑에 숨어있는 해산물을 더 빨리 더 잘 찾아낼 수 있습니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "snack").description, "최대 체력이 기본 대비 20% 상승하며 현재 체력을 전부 회복합니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "tongs").description, "집게 회전 속도와 위력이 상승합니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "net").description, "화면 안의 가까운 해산물에게 자동으로 뜰채를 던집니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "electric").description, "체력이 충분할 때 집게 범위의 해산물에게 주기적으로 전기 피해를 줍니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "cast-net").description, "해산물이 모인 빈 갯벌에 그물을 펼쳐 잠시 붙잡고 피해를 줍니다.");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "boots").description, "깊은 펄에서 발 빠짐이 줄고, 이동속도가 빨라집니다.");
  assert.equal(MUDFLAT_UPGRADES.find((upgrade) => upgrade.id === "boots").description, "진흙 저항이 줄고 이동속도가 빨라집니다.");
  const generalChoices = mudflatUpgradeChoices(2, {}, "normal");
  assert.equal(generalChoices.length, 3);
  assert.ok(generalChoices.every((choice) => ["basket", "tongs", "harpoon", "boots", "snack", "rocker", "net", "digging"].includes(choice.id)));
  assert.equal(new Set(generalChoices.map((choice) => choice.id)).size, 3);
  assert.ok(generalChoices.every((choice) => !["electric", "cast-net"].includes(choice.id)));
  assert.deepEqual(mudflatAdvancedSkillUnlocks({ tongs: 5 }), { masteryCount: 1, gemsCollected: 0, digsCompleted: 0, lateRockFlips: 0, skillCount: 0, level3Count: 1, selectableLevel2Count: 0, selectableLevel3Count: 0, hitByCrab: false, hitByShrimp: false, hitByRock: false, hitByTide: false, hitByMosquito: false, hitByPufferfish: false, electric: true, castNet: false, guardBasket: false, hoeBot: false, rockLift: false, smash: false, fireball: false, flameBurst: false, frostTrail: false, frostWave: false, chainLightning: false, thunderbolt: false });
  assert.deepEqual(mudflatAdvancedSkillUnlocks({ tongs: 5, digging: 5 }), { masteryCount: 2, gemsCollected: 0, digsCompleted: 0, lateRockFlips: 0, skillCount: 0, level3Count: 2, selectableLevel2Count: 0, selectableLevel3Count: 0, hitByCrab: false, hitByShrimp: false, hitByRock: false, hitByTide: false, hitByMosquito: false, hitByPufferfish: false, electric: true, castNet: true, guardBasket: false, hoeBot: false, rockLift: false, smash: false, fireball: false, flameBurst: false, frostTrail: false, frostWave: false, chainLightning: false, thunderbolt: false });
  // 화염 계열: 파이어볼은 선택 기술 6개(Lv.1 이상, 기본 기술 제외) + 게에게 피해를 받은 경험,
  // 화염 방사는 선택 기술 5개(Lv.2 이상) + 새우에게 피해를 받은 경험으로 열린다. 마스터리 집계 제외.
  const fireball = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "fireball");
  const flameBurst = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "flame-burst");
  assert.equal(fireball.name, "파이어볼");
  assert.equal(flameBurst.name, "화염 방사");
  assert.equal(MUDFLAT_FIREBALL_UNLOCK_SKILLS, 6);
  assert.equal(MUDFLAT_FLAME_BURST_UNLOCK_SKILLS, 5);
  assert.equal(MUDFLAT_FLAME_BURST_UNLOCK_LEVEL, 2);
  assert.deepEqual([fireball.requiredSelectableSkills, fireball.requiredSelectableLevel, fireball.requiredHitFamily], [6, 1, "crab"]);
  assert.deepEqual([flameBurst.requiredSelectableSkills, flameBurst.requiredSelectableLevel, flameBurst.requiredHitFamily], [5, 2, "shrimp"]);
  assert.equal(mudflatAdvancedSkillUnlocks({ fireball: 6, "flame-burst": 6 }).masteryCount, 0);
  const sixSelectable = { tongs: 6, digging: 6, harpoon: 1, net: 1, rocker: 1, boots: 1, basket: 1, snack: 1 };
  assert.equal(mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: false }).fireball, false, "게 피격 경험이 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...sixSelectable, snack: 0 }, { hitByCrab: true }).fireball, false, "선택 기술 5개면 잠김 (기본 기술은 세지 않음)");
  assert.equal(mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: true }).fireball, true);
  const fiveLevel2 = { tongs: 1, digging: 1, harpoon: 2, net: 2, rocker: 2, boots: 2, basket: 2, snack: 1 };
  assert.equal(mudflatAdvancedSkillUnlocks(fiveLevel2, { hitByShrimp: true }).flameBurst, true);
  assert.equal(mudflatAdvancedSkillUnlocks(fiveLevel2, { hitByShrimp: false }).flameBurst, false);
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fiveLevel2, basket: 1 }, { hitByShrimp: true }).flameBurst, false, "Lv.2 이상이 4개면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fiveLevel2, basket: 1, digging: 6 }, { hitByShrimp: true }).flameBurst, false, "기본 기술 레벨은 세지 않음");
  assert.equal(mudflatAdvancedSkillUnlocks(fiveLevel2, { hitByShrimp: true }).selectableLevel2Count, 5);
  assert.equal(mudflatSkillUnlocked(fireball, mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: true })), true);
  assert.equal(mudflatSkillUnlocked(flameBurst, mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: true, hitByShrimp: true })), false);
  assert.deepEqual(mudflatSkillUnlockProgress(fireball, { harpoon: 1, net: 1 }, { hitByCrab: false }), { unlocked: false, current: 2, target: 6, label: "Lv.1 이상 선택 기술 2 / 6 · 게에게 피격 ×" });
  assert.deepEqual(mudflatSkillUnlockProgress(flameBurst, fiveLevel2, { hitByShrimp: true }), { unlocked: true, current: 5, target: 5, label: "Lv.2 이상 선택 기술 5 / 5 · 새우에게 피격 ○" });
  // 정비 화면 잠긴 카드 앞면은 짧은 요약과 진행 막대(ratio), 뒤집은 뒷면은 조건을 한 줄씩(충족 여부 포함) 보여 준다.
  assert.deepEqual(mudflatSkillUnlockChecklist(fireball, { harpoon: 1, net: 1, rocker: 1, boots: 1 }, { hitByCrab: true }), { unlocked: false, summary: "조건 1 / 2", ratio: (4 / 6 + 1) / 2, conditions: [{ label: "Lv.1+ 선택 기술 4 / 6", done: false }, { label: "게에게 피격", done: true }] });
  assert.deepEqual(mudflatSkillUnlockChecklist(flameBurst, fiveLevel2, { hitByShrimp: true }), { unlocked: true, summary: "조건 2 / 2", ratio: 1, conditions: [{ label: "Lv.2+ 선택 기술 5 / 5", done: true }, { label: "새우에게 피격", done: true }] });
  assert.equal(mudflatHitFamily({ family: "crab", type: "small-crab" }), "crab");
  assert.equal(mudflatHitFamily({ family: "crab", type: "king-crab" }), "crab");
  assert.equal(mudflatHitFamily({ family: "seafood", type: "shrimp" }), "shrimp");
  assert.equal(mudflatHitFamily({ family: "seafood", type: "large-shrimp" }), "shrimp");
  assert.equal(mudflatHitFamily({ family: "seafood", type: "pufferfish" }), "pufferfish");
  assert.equal(mudflatHitFamily({ family: "seafood", type: "whelk" }), null);
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: false }), mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: true })), true);
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(sixSelectable, { hitByCrab: true }), mudflatAdvancedSkillUnlocks({ ...sixSelectable, harpoon: 2 }, { hitByCrab: true })), false);
  const fireOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "hoe-bot": 6, "rock-lift": 6, smash: 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  const fireStats = { gemsCollected: 100, digsCompleted: 20, hitByCrab: true, hitByShrimp: true };
  assert.deepEqual(mudflatUpgradeChoices(4, fireOnlyLeft, "normal", Math.random, fireStats).map((choice) => choice.id).sort(), ["fireball", "flame-burst"]);
  assert.deepEqual(mudflatUpgradeChoices(4, fireOnlyLeft, "normal", Math.random, { ...fireStats, hitByShrimp: false }).map((choice) => choice.id), ["fireball"]);
  assert.deepEqual(mudflatUpgradeChoices(4, fireOnlyLeft, "normal", Math.random, { ...fireStats, hitByCrab: false, hitByShrimp: false }), []);
  // 파이어볼 수치: 0.8초 주기(레벨 무관), 발수 1~6, 간격 0·0.4·0.2·0.1·0.1·0.1초, 피해 10~60, 속도 240·사거리 300(고정)·명중 반경 40·흔들림 14px.
  assert.deepEqual(mudflatFireballStats(0), { interval: Infinity, shots: 0, spacing: 0, damage: 0, speed: 0, range: 0, splash: 0, wobble: 0, wobblePeriod: 1, sectorHalfAngle: 0, pitSeconds: 0, pitTickSeconds: .5, pitRadius: 0, pitDamage: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFireballStats(level).shots), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFireballStats(level).spacing), [0, .4, .2, .1, .1, .1]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFireballStats(level).damage), [10, 20, 30, 40, 50, 60]);
  assert.deepEqual(mudflatFireballStats(3), { interval: .8, shots: 3, spacing: .2, damage: 30, speed: 240, range: 300, splash: 40, wobble: 14, wobblePeriod: .35, sectorHalfAngle: Math.PI / 4, pitSeconds: 1, pitTickSeconds: .5, pitRadius: 40, pitDamage: 10 });
  // 불구덩이: 터진 자리와 사거리가 다한 자리에 1초 남아 0.5초마다 명중 피해의 1/3. 겹쳐도 한 해산물은 0.5초에 한 번만 맞는다.
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFireballStats(level).pitDamage), [3.3, 6.7, 10, 13.3, 16.7, 20]);
  assert.ok([1, 2, 3, 4, 5, 6].every((level) => mudflatFireballStats(level).range === 300), "사거리는 레벨·화면 크기와 무관하다");
  assert.equal(mudflatFirePitCanHit(undefined, 10), true);
  assert.equal(mudflatFirePitCanHit(10, 10.2), false);
  assert.equal(mudflatFirePitCanHit(10, 10.5), true);
  assert.equal(mudflatFirePitCanHit(10, 10.4995), true);
  // 대왕 박하지의 파이어볼은 사거리 260을 그대로 쓰고 불구덩이를 남기지 않는다.
  assert.equal(mudflatBossSkillStats(8).fireball.range, 260);
  {
    const fireSource = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
    assert.match(fireSource, /if \(ball\.age >= ball\.life\) \{ leaveFirePit\(ball\); exploded\.push\(ball\); continue; \}/);
    assert.match(fireSource, /if \(hit\) \{\s*leaveFirePit\(ball\);/);
    assert.match(fireSource, /while \(runtime\.firePits\.length > FIRE_PIT_LIMIT\) runtime\.firePits\.shift\(\);/);
    assert.match(fireSource, /if \(!mudflatFirePitCanHit\(firePitHitAt\.get\(creature\.id\), runtime\.elapsed, pitTick\)\) continue;\s*firePitHitAt\.set\(creature\.id, runtime\.elapsed\);\s*damageCreature\(creature, pit\.damage, \.1\);/);
    assert.match(fireSource, /life: cast\.range \/ fire\.speed, damage: cast\.damage/);
    assert.doesNotMatch(fireSource, /bossFireballs[^\n]*leaveFirePit/);
  }
  assert.ok([1, 2, 3, 4, 5, 6].every((level) => { const stats = mudflatFireballStats(level); return (stats.shots - 1) * stats.spacing < stats.interval; }), "한 묶음은 다음 주기 전에 다 쏜다");
  // 화염 방사 수치: 5초 주기, 4·5·6·7·8·8방향, 피해 100(Lv.6 150), 길이 340·폭 68, 0.7초 뻗고 1초 유지, 발동 확인 반경 340.
  assert.deepEqual(mudflatFlameBurstStats(0), { interval: Infinity, rays: 0, damage: 0, length: 0, width: 0, sweepSeconds: 0, holdSeconds: 0, checkRadius: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFlameBurstStats(level).rays), [4, 5, 6, 7, 8, 8]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFlameBurstStats(level).damage), [100, 100, 100, 100, 100, 150]);
  assert.deepEqual(mudflatFlameBurstStats(1), { interval: 5, rays: 4, damage: 100, length: 340, width: 68, sweepSeconds: .7, holdSeconds: 1, checkRadius: 340 });
  // 빙결 계열: 서리 발자국은 선택 기술 5개(Lv.1 이상, 기본 기술 제외) + 바위에 피해를 받은 경험,
  // 빙결 파동은 선택 기술 4개(Lv.3 이상) + 돌발 물살에 피해를 받은 경험으로 열린다. 마스터리 집계 제외.
  assert.equal(MUDFLAT_FROST_TRAIL_UNLOCK_SKILLS, 5);
  assert.equal(MUDFLAT_FROST_WAVE_UNLOCK_SKILLS, 4);
  assert.equal(MUDFLAT_FROST_WAVE_UNLOCK_LEVEL, 3);
  assert.deepEqual(MUDFLAT_HIT_LABELS, { crab: "게에게 피격", shrimp: "새우에게 피격", rock: "바위에 피격", tide: "돌발 물살에 피격", mosquito: "모기떼에게 피격", pufferfish: "복어에게 피격" });
  const frostTrail = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "frost-trail");
  const frostWave = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "frost-wave");
  assert.equal(frostTrail.name, "서리 발자국");
  assert.equal(frostWave.name, "빙결 파동");
  assert.deepEqual([frostTrail.advanced, frostTrail.requiredSelectableSkills, frostTrail.requiredSelectableLevel, frostTrail.requiredHitFamily], [true, 5, 1, "rock"]);
  assert.deepEqual([frostWave.advanced, frostWave.requiredSelectableSkills, frostWave.requiredSelectableLevel, frostWave.requiredHitFamily], [true, 4, 3, "tide"]);
  assert.equal(mudflatAdvancedSkillUnlocks({ "frost-trail": 6, "frost-wave": 6 }).masteryCount, 0);
  const fiveSelectable = { harpoon: 1, net: 1, rocker: 1, electric: 1, smash: 1 };
  assert.equal(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: true }).frostTrail, true);
  assert.equal(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: false }).frostTrail, false, "바위 피격 경험이 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fiveSelectable, smash: 0, tongs: 6, digging: 6 }, { hitByRock: true }).frostTrail, false, "기본 기술은 집계에서 빠진다");
  const fourLevel3 = { harpoon: 3, net: 3, rocker: 3, electric: 3 };
  assert.equal(mudflatAdvancedSkillUnlocks(fourLevel3, { hitByTide: true }).frostWave, true);
  assert.equal(mudflatAdvancedSkillUnlocks(fourLevel3, { hitByTide: false }).frostWave, false, "돌발 물살 피격 경험이 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fourLevel3, electric: 2, smash: 2 }, { hitByTide: true }).frostWave, false, "Lv.3 이상이 3개면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fourLevel3, electric: 2, tongs: 6 }, { hitByTide: true }).frostWave, false, "기본 기술 Lv.3은 집계에서 빠진다");
  assert.equal(mudflatAdvancedSkillUnlocks(fourLevel3, {}).selectableLevel3Count, 4);
  assert.equal(mudflatSkillUnlocked(frostTrail, mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: true })), true);
  assert.equal(mudflatSkillUnlocked(frostWave, mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: true, hitByTide: true })), false);
  assert.deepEqual(mudflatSkillUnlockProgress(frostTrail, { harpoon: 1, net: 1, tongs: 6 }, { hitByRock: false }), { unlocked: false, current: 2, target: 5, label: "Lv.1 이상 선택 기술 2 / 5 · 바위에 피격 ×" });
  assert.deepEqual(mudflatSkillUnlockProgress(frostWave, fourLevel3, { hitByTide: true }), { unlocked: true, current: 4, target: 4, label: "Lv.3 이상 선택 기술 4 / 4 · 돌발 물살에 피격 ○" });
  assert.deepEqual(mudflatSkillUnlockProgress(frostWave, { harpoon: 3, net: 2 }, { hitByTide: false }), { unlocked: false, current: 1, target: 4, label: "Lv.3 이상 선택 기술 1 / 4 · 돌발 물살에 피격 ×" });
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(fourLevel3, { hitByTide: false }), mudflatAdvancedSkillUnlocks(fourLevel3, { hitByTide: true })), true);
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: false }), mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByRock: true })), true);
  const frostOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "hoe-bot": 6, "rock-lift": 6, smash: 6, fireball: 6, "flame-burst": 6, "chain-lightning": 6, thunderbolt: 6 };
  const frostStats = { gemsCollected: 100, digsCompleted: 20, hitByCrab: true, hitByShrimp: true, hitByRock: true, hitByTide: true };
  assert.deepEqual(mudflatUpgradeChoices(4, frostOnlyLeft, "normal", Math.random, frostStats).map((choice) => choice.id).sort(), ["frost-trail", "frost-wave"]);
  assert.deepEqual(mudflatUpgradeChoices(4, frostOnlyLeft, "normal", Math.random, { ...frostStats, hitByTide: false }).map((choice) => choice.id), ["frost-trail"]);
  assert.deepEqual(mudflatUpgradeChoices(4, frostOnlyLeft, "normal", Math.random, { ...frostStats, hitByRock: false, hitByTide: false }), []);
  // 서리 발자국 수치: 0.9초마다 서리 바닥(최대 12개), 반경 34~56, 수명 2.5~5초, 둔화 30~55%, 0.5초마다 3~10 피해, 벗어난 뒤 둔화 1초 유지.
  assert.deepEqual(mudflatFrostTrailStats(0), { interval: Infinity, radius: 0, life: 0, slow: 0, tickDamage: 0, tickSeconds: .5, lingerSeconds: 1, maxPatches: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostTrailStats(level).radius), [34, 38, 42, 46, 50, 56]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostTrailStats(level).life), [2.5, 3, 3.5, 4, 4.5, 5]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostTrailStats(level).slow), [.3, .35, .4, .45, .5, .55]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostTrailStats(level).tickDamage), [3, 4, 5, 6, 8, 10]);
  assert.deepEqual(mudflatFrostTrailStats(1), { interval: .9, radius: 34, life: 2.5, slow: .3, tickDamage: 3, tickSeconds: .5, lingerSeconds: 1, maxPatches: 12 });
  // 빙결 파동 수치: 6·6·6·5·5·5초 주기, 반경 150~200, 피해 30~80, 둔화 40~60%·2.0~2.8초, Lv.6은 1.2초 빙결, 발동 확인 반경 170.
  assert.deepEqual(mudflatFrostWaveStats(0), { interval: Infinity, radius: 0, damage: 0, slow: 0, slowSeconds: 0, freeze: false, sweepSeconds: .4, checkRadius: 0 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).interval), [6, 6, 6, 5, 5, 5]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).radius), [150, 160, 170, 180, 190, 200]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).damage), [30, 40, 50, 60, 70, 80]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).slow), [.4, .45, .5, .55, .6, 1]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).slowSeconds), [2, 2.2, 2.4, 2.6, 2.8, 1.2]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatFrostWaveStats(level).freeze), [false, false, false, false, false, true]);
  assert.deepEqual(mudflatFrostWaveStats(6), { interval: 5, radius: 200, damage: 80, slow: 1, slowSeconds: 1.2, freeze: true, sweepSeconds: .4, checkRadius: 170 });
  // 둔화 상태: 만료 전까지 속도에 (1 - 배율)을 곱하고, 새 둔화는 더 강한 배율·더 긴 시간으로 덮어쓰며 쌓이지 않는다. 빙결(1)은 속도 0.
  const chilled = { slowUntil: 12, slowFactor: .4 };
  assert.equal(mudflatSlowMultiplier(chilled, 10), .6);
  assert.equal(mudflatSlowMultiplier(chilled, 12), 1);
  assert.equal(mudflatSlowMultiplier({}, 0), 1);
  assert.equal(mudflatSlowMultiplier(null, 0), 1);
  assert.equal(mudflatSlowMultiplier({ slowUntil: 5, slowFactor: 1 }, 4), 0);
  mudflatApplySlow(chilled, .3, 1, 10);
  assert.deepEqual(chilled, { slowUntil: 12, slowFactor: .4 }, "약하고 짧은 둔화는 기존 값을 낮추지 않는다");
  mudflatApplySlow(chilled, .55, 1, 10);
  assert.deepEqual(chilled, { slowUntil: 12, slowFactor: .55 }, "더 강한 배율은 바로 적용된다");
  mudflatApplySlow(chilled, .3, 5, 10);
  assert.deepEqual(chilled, { slowUntil: 15, slowFactor: .55 }, "더 긴 시간은 만료를 늘린다");
  const expired = { slowUntil: 3, slowFactor: .6 };
  mudflatApplySlow(expired, .3, 2, 10);
  assert.deepEqual(expired, { slowUntil: 12, slowFactor: .3 }, "만료된 둔화는 새 값으로 시작한다");
  // 번개 계열: 번개 체인은 선택 기술 5개(Lv.1 이상, 기본 기술 제외) + 모기떼에게 피해를 받은 경험,
  // 낙뢰는 선택 기술 4개(Lv.2 이상) + 복어에게 피해를 받은 경험으로 열린다. 마스터리 집계 제외.
  assert.equal(MUDFLAT_CHAIN_LIGHTNING_UNLOCK_SKILLS, 5);
  assert.equal(MUDFLAT_THUNDERBOLT_UNLOCK_SKILLS, 4);
  assert.equal(MUDFLAT_THUNDERBOLT_UNLOCK_LEVEL, 2);
  const chainLightning = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "chain-lightning");
  const thunderbolt = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "thunderbolt");
  assert.equal(chainLightning.name, "번개 체인");
  assert.equal(thunderbolt.name, "낙뢰");
  assert.deepEqual([chainLightning.advanced, chainLightning.requiredSelectableSkills, chainLightning.requiredSelectableLevel, chainLightning.requiredHitFamily], [true, 5, 1, "mosquito"]);
  assert.deepEqual([thunderbolt.advanced, thunderbolt.requiredSelectableSkills, thunderbolt.requiredSelectableLevel, thunderbolt.requiredHitFamily], [true, 4, 2, "pufferfish"]);
  assert.equal(mudflatAdvancedSkillUnlocks({ "chain-lightning": 6, thunderbolt: 6 }).masteryCount, 0);
  assert.equal(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByMosquito: true }).chainLightning, true);
  assert.equal(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByMosquito: false }).chainLightning, false, "모기떼 피격 경험이 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fiveSelectable, smash: 0, tongs: 6 }, { hitByMosquito: true }).chainLightning, false, "기본 기술은 집계에서 빠진다");
  const fourLevel2 = { harpoon: 2, net: 2, rocker: 2, electric: 2 };
  assert.equal(mudflatAdvancedSkillUnlocks(fourLevel2, { hitByPufferfish: true }).thunderbolt, true);
  assert.equal(mudflatAdvancedSkillUnlocks(fourLevel2, { hitByPufferfish: false }).thunderbolt, false, "복어 피격 경험이 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({ ...fourLevel2, electric: 1, smash: 1 }, { hitByPufferfish: true }).thunderbolt, false, "Lv.2 이상이 3개면 잠김");
  assert.equal(mudflatSkillUnlocked(thunderbolt, mudflatAdvancedSkillUnlocks(fourLevel2, { hitByPufferfish: true })), true);
  assert.equal(mudflatSkillUnlocked(chainLightning, mudflatAdvancedSkillUnlocks(fourLevel2, { hitByMosquito: true, hitByPufferfish: true })), false);
  assert.deepEqual(mudflatSkillUnlockProgress(chainLightning, { harpoon: 1, net: 1, digging: 6 }, { hitByMosquito: true }), { unlocked: false, current: 2, target: 5, label: "Lv.1 이상 선택 기술 2 / 5 · 모기떼에게 피격 ○" });
  assert.deepEqual(mudflatSkillUnlockProgress(thunderbolt, { harpoon: 2, net: 1 }, { hitByPufferfish: false }), { unlocked: false, current: 1, target: 4, label: "Lv.2 이상 선택 기술 1 / 4 · 복어에게 피격 ×" });
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByMosquito: false }), mudflatAdvancedSkillUnlocks(fiveSelectable, { hitByMosquito: true })), true);
  assert.equal(mudflatNewUnlocks(mudflatAdvancedSkillUnlocks(fourLevel2, { hitByPufferfish: false }), mudflatAdvancedSkillUnlocks(fourLevel2, { hitByPufferfish: true })), true);
  const lightningOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "hoe-bot": 6, "rock-lift": 6, smash: 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6 };
  const lightningStats = { gemsCollected: 100, digsCompleted: 20, hitByCrab: true, hitByShrimp: true, hitByRock: true, hitByTide: true, hitByMosquito: true, hitByPufferfish: true };
  assert.deepEqual(mudflatUpgradeChoices(4, lightningOnlyLeft, "normal", Math.random, lightningStats).map((choice) => choice.id).sort(), ["chain-lightning", "thunderbolt"]);
  assert.deepEqual(mudflatUpgradeChoices(4, lightningOnlyLeft, "normal", Math.random, { ...lightningStats, hitByPufferfish: false }).map((choice) => choice.id), ["chain-lightning"]);
  assert.deepEqual(mudflatUpgradeChoices(4, lightningOnlyLeft, "normal", Math.random, { ...lightningStats, hitByMosquito: false, hitByPufferfish: false }), []);
  // 번개 체인 수치: 4·3.5·3·3·2.5·2.5초 주기, 피해 40~90, 최대 2~8마리, 번짐 90~130px, 번질 때 감소 20·20·15·15·10·5%, 발동 확인 반경 220.
  assert.deepEqual(mudflatChainLightningStats(0), { interval: Infinity, damage: 0, chain: 0, jump: 0, decay: 0, checkRadius: 0, flashSeconds: .25 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatChainLightningStats(level).interval), [2.5, 2, 1.6, 1.3, 1.1, 1]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatChainLightningStats(level).damage), [40, 50, 60, 70, 80, 90]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatChainLightningStats(level).chain), [2, 3, 4, 5, 6, 8]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatChainLightningStats(level).jump), [90, 95, 100, 110, 120, 130]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatChainLightningStats(level).decay), [.2, .2, .15, .15, .1, .05]);
  assert.deepEqual(mudflatChainLightningStats(6), { interval: 1, damage: 90, chain: 8, jump: 130, decay: .05, checkRadius: 220, flashSeconds: .25 });
  // 낙뢰 수치: 8·7·7·6·6·5초 주기, 피해 100~200, 주변 반경 50px 50·50·50·60·60·60%, Lv.5 2연타·Lv.6 3연타(0.1초 간격), 예고 0.4초.
  assert.deepEqual(mudflatThunderboltStats(0), { interval: Infinity, damage: 0, splash: 0, splashRatio: 0, strikes: 0, strikeGap: .1, warnSeconds: .4, boltSeconds: .3 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatThunderboltStats(level).interval), [8, 7, 7, 6, 6, 5]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatThunderboltStats(level).damage), [100, 120, 140, 160, 180, 200]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatThunderboltStats(level).splashRatio), [.5, .5, .5, .6, .6, .6]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatThunderboltStats(level).strikes), [1, 1, 1, 1, 2, 3]);
  assert.deepEqual(mudflatThunderboltStats(5), { interval: 6, damage: 180, splash: 50, splashRatio: .6, strikes: 2, strikeGap: .1, warnSeconds: .4, boltSeconds: .3 });
  // 감전 0.2초(이동 0, 둔화와 별개), 체인 경로는 가장 가까운 순서로 한 생물당 한 번, 낙뢰 대상은 대왕 박하지 우선·체력 최대. 물골 추가 피해는 없다.
  assert.equal(MUDFLAT_SHOCK_SECONDS, .2);
  assert.equal(mudflatShockMultiplier({ shockUntil: 10.2 }, 10), 0);
  assert.equal(mudflatShockMultiplier({ shockUntil: 10.2 }, 10.2), 1);
  assert.equal(mudflatShockMultiplier({}, 0), 1);
  const herd = [
    { id: 1, x: 60, y: 0, hp: 5, size: 10 }, { id: 2, x: 150, y: 0, hp: 5, size: 10 }, { id: 3, x: 200, y: 110, hp: 5, size: 10 },
    { id: 4, x: 120, y: 80, hp: 5, size: 10 }, { id: 5, x: 30, y: 0, hp: 0, size: 10 }, { id: 6, x: 600, y: 0, hp: 5, size: 10 },
  ];
  assert.deepEqual(mudflatChainLightningPath(herd, { x: 0, y: 0 }, { checkRadius: 220, chain: 8, jump: 100 }).map((creature) => creature.id), [1, 2, 4, 3], "죽은 생물은 건너뛰고 가장 가까운 순서로 번진다");
  assert.deepEqual(mudflatChainLightningPath(herd, { x: 0, y: 0 }, { checkRadius: 220, chain: 2, jump: 100 }).map((creature) => creature.id), [1, 2], "최대 마리 수에서 멈춘다");
  assert.deepEqual(mudflatChainLightningPath(herd, { x: 0, y: 0 }, { checkRadius: 220, chain: 8, jump: 50 }).map((creature) => creature.id), [1], "번짐 거리 밖이면 멈춘다");
  assert.deepEqual(mudflatChainLightningPath(herd, { x: 0, y: 0 }, { checkRadius: 40, chain: 8, jump: 100 }), [], "확인 반경 안에 생물이 없으면 발동하지 않는다");
  assert.deepEqual(mudflatChainLightningPath([], { x: 0, y: 0 }, { checkRadius: 220, chain: 8, jump: 100 }), []);
  assert.equal(mudflatThunderboltTarget([{ id: 1, hp: 30 }, { id: 2, hp: 118 }, { id: 3, hp: 0 }]).id, 2);
  assert.equal(mudflatThunderboltTarget([{ id: 1, hp: 30 }, { id: 2, hp: 118 }, { id: 3, hp: 20, boss: true }]).id, 3, "대왕 박하지가 보이면 항상 우선");
  assert.equal(mudflatThunderboltTarget([{ id: 3, hp: 0 }]), null);
  assert.equal(mudflatThunderboltTarget([]), null);
  // HUD 충전 표시: 남은 대기 시간을 0~1 채움으로 바꾸고, 0.5초 안(대상 없어 재시도 중)이면 준비로 본다. 주기가 없으면 항상 준비.
  assert.deepEqual(mudflatSkillCharge(4, 4), { fill: 0, ready: false });
  assert.deepEqual(mudflatSkillCharge(2, 4), { fill: .5, ready: false });
  assert.deepEqual(mudflatSkillCharge(.4, 4), { fill: .9, ready: true });
  assert.deepEqual(mudflatSkillCharge(0, 4), { fill: 1, ready: true });
  assert.deepEqual(mudflatSkillCharge(-1, 4), { fill: 1, ready: true });
  assert.deepEqual(mudflatSkillCharge(3, Infinity), { fill: 1, ready: true });
  assert.deepEqual(mudflatSkillCharge(10, 35, 0), { fill: 1 - 10 / 35, ready: false });
  // 호미봇 걸음: 멈춤 거리 안이면 바로 도착, 한 걸음으로 들어올 수 있으면 딱 그 거리에 세우고 도착, 아니면 최대 걸음만큼 이동.
  // 14.0000001px처럼 부동소수점으로 "도착 직전"에 머무는 상태가 생기지 않아야 한다(감독 로그에서 로봇이 구멍 앞에 서서 파지 않던 원인).
  const bot = { x: 0, y: 0, facing: 1 };
  assert.equal(mudflatStepToward(bot, { x: 100, y: 0 }, 14, 50), false);
  // 호미질 대상 고르기: 반경(48px) 안에서 가장 가까운 구멍을 고르되, 파던 구멍이 반경 안에 있으면 그 구멍을 계속 판다.
  {
    assert.equal(MUDFLAT_DIG_RADIUS, 48);
    const holes = [{ id: 1, x: 30, y: 0 }, { id: 2, x: -20, y: 0 }, { id: 3, x: 200, y: 0 }];
    const at = { x: 0, y: 0 };
    assert.equal(mudflatPickDigHole(holes, at).id, 2, "파던 구멍이 없으면 가장 가까운 구멍");
    assert.equal(mudflatPickDigHole(holes, at, 1).id, 1, "파던 구멍이 반경 안이면 더 가까운 구멍이 있어도 계속 판다");
    assert.equal(mudflatPickDigHole(holes, at, 3).id, 2, "파던 구멍이 반경 밖이면 가장 가까운 구멍으로 바꾼다");
    assert.equal(mudflatPickDigHole(holes, at, 99).id, 2, "파던 구멍이 사라졌으면 가장 가까운 구멍");
    assert.equal(mudflatPickDigHole(holes, { x: 78, y: 0 }).id, 1, "정확히 48px는 반경 안");
    assert.equal(mudflatPickDigHole(holes, { x: 78.5, y: 0 }), null, "48px를 넘으면 파지 않는다");
    assert.equal(mudflatPickDigHole([], at), null);
    // 구멍 두 개 사이를 오가도 대상이 바뀌지 않는다(예전에는 바뀔 때마다 진행이 0으로 돌아갔다).
    let current = 0; const picked = [];
    for (const x of [-4, 6, 9, 6, 12, 4]) { const hole = mudflatPickDigHole(holes, { x, y: 0 }, current); current = hole.id; picked.push(current); }
    assert.deepEqual(picked, [2, 2, 2, 2, 2, 2]);
  }
  // 바람은 의도된 난이도라 호미질 중에도 똑같이 민다(호미질 여부로 바람을 끄는 조건이 없어야 한다).
  {
    for (const [stage, wind] of [[6, 32], [7, 18], [8, 30]]) assert.equal(mudflatStageProfile(stage).wind, wind);
    const gameSource = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
    assert.match(gameSource, /if \(stageProfile\.wind > 0\) \{\s*const windAngle = Math\.sin\(runtime\.elapsed \/ 8 \+ runtime\.stage\) \* \.7 \+ runtime\.stage \* \.31;\s*runtime\.player\.x \+= Math\.cos\(windAngle\) \* stageProfile\.wind \* dt;\s*runtime\.player\.y \+= Math\.sin\(windAngle\) \* stageProfile\.wind \* dt;\s*\}/);
    assert.doesNotMatch(gameSource, /mudflatWindPush/);
    assert.match(gameSource, /!inBaseCamp && supervisorCanDig \? mudflatPickDigHole\(runtime\.clamHoles, runtime\.player, playerDigHoleId\) as ClamHole \| null : null;/);
    assert.match(gameSource, /playerDigHoleId = activeClamHole\?\.id \?\? 0;/);
    assert.doesNotMatch(gameSource, /distance < activeClamDistance/);
    // 돌뒤집개도 하단 기술 칩에 재사용 대기를 표시한다(뒤집은 뒤의 cooldown, 대상이 없어 다시 확인하는 0.12초는 준비 상태).
    assert.match(gameSource, /\["rocker", \(runtime\) => \(\{ clock: runtime\.rockTurnClock, interval: mudflatRockTurnerStats\(runtime\.levels\.rocker \?\? 1\)\.cooldown, ready: \.12 \}\)\],/);
    assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatRockTurnerStats(level).cooldown), [2, 1.7, 1.4, 1.1, .8, .5]);
    assert.deepEqual(mudflatSkillCharge(2, 2, .12), { fill: 0, ready: false });
    assert.deepEqual(mudflatSkillCharge(.1, 2, .12), { fill: .95, ready: true });
    assert.deepEqual(mudflatSkillCharge(0, 2, .12), { fill: 1, ready: true });
  }
  assert.deepEqual([bot.x, bot.y], [50, 0]);
  assert.equal(mudflatStepToward(bot, { x: 100, y: 0 }, 14, 50), true, "남은 거리 36이 걸음 50 안이면 이번 걸음으로 도착");
  assert.equal(Math.round(Math.hypot(100 - bot.x, bot.y) * 1e6) / 1e6, 14);
  assert.equal(mudflatStepToward(bot, { x: 100, y: 0 }, 14, 50), true, "멈춤 거리에 서 있으면 계속 도착");
  const stuck = { x: 100 - 14.0000001, y: 0, facing: 1 };
  assert.equal(mudflatStepToward(stuck, { x: 100, y: 0 }, 14, 3), true, "오차 범위 안이면 도착으로 본다");
  const left = { x: 10, y: 0, facing: 1 };
  assert.equal(mudflatStepToward(left, { x: -200, y: 0 }, 14, 40), false);
  assert.deepEqual([left.x, left.facing], [-30, -1]);
  assert.equal(mudflatStepToward({ x: 0, y: 0, facing: 1 }, { x: 5, y: 0 }, 14, 0), true, "이미 안쪽이면 걸음 0이어도 도착");
  // 대왕 박하지 강화: 5단계부터 체력이 단계마다 2배(9단계 이후 32배 고정), 3단계부터 공격 기술.
  // 돌진 3·5·7, 점프 공격 4·6·8, 파이어볼 5·7·8, 집게발 투척 6·8, 돌진 복어 소환 7·8, 9단계부터 전부.
  assert.equal(MUDFLAT_BOSS_ATTACK_STAGE, 3);
  assert.equal(MUDFLAT_BOSS_HP_DOUBLING_STAGE, 5);
  assert.equal(MUDFLAT_BOSS_HP_DOUBLING_CAP_STAGE, 9);
  assert.deepEqual([MUDFLAT_BOSS_SPAWN_SECONDS, MUDFLAT_BOSS_EARLY_SPAWN_SECONDS], [200, 8]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15].map((stage) => mudflatBossHpMultiplier(stage)), [1, 1, 1, 1, 2, 4, 8, 16, 32, 32, 32]);
  assert.deepEqual(MUDFLAT_BOSS_SKILL_IDS, ["charge", "jump", "fireball", "claw", "summon"]);
  assert.deepEqual(MUDFLAT_BOSS_SKILL_LABELS, { charge: "돌진", jump: "점프 공격", fireball: "파이어볼", claw: "집게발 투척", summon: "돌진 복어 소환" });
  assert.deepEqual([1, 2].map((stage) => mudflatBossSkills(stage)), [[], []]);
  assert.deepEqual(mudflatBossSkills(3), ["charge"]);
  assert.deepEqual(mudflatBossSkills(4), ["jump"]);
  assert.deepEqual(mudflatBossSkills(5), ["charge", "fireball"]);
  assert.deepEqual(mudflatBossSkills(6), ["jump", "claw"]);
  assert.deepEqual(mudflatBossSkills(7), ["charge", "fireball", "summon"]);
  assert.deepEqual(mudflatBossSkills(8), ["jump", "fireball", "claw", "summon"]);
  assert.deepEqual(mudflatBossSkills(9), ["charge", "jump", "fireball", "claw", "summon"]);
  assert.deepEqual(mudflatBossSkills(14), ["charge", "jump", "fireball", "claw", "summon"]);
  const bossStats = mudflatBossSkillStats(8);
  assert.deepEqual([bossStats.cooldown, bossStats.firstDelay, bossStats.engageRange], [4, 2, 460]);
  assert.deepEqual(bossStats.charge, { windup: .6, duration: .55, speed: 420 });
  assert.deepEqual(bossStats.jump, { windup: .4, air: .7, radius: 80, height: 90, damage: 30 });
  assert.deepEqual(bossStats.fireball, { windup: .5, level: 5, range: 260, damage: 16, spread: Math.PI / 18 });
  assert.deepEqual(bossStats.claw, { windup: .4, speed: 320, range: 300, radius: 18, damage: 50 });
  assert.deepEqual(bossStats.summon, { windup: .8, count: 4, distance: 70 });
  assert.deepEqual([mudflatBossSkillStats(3).jump.damage, mudflatBossSkillStats(3).fireball.damage, mudflatBossSkillStats(3).claw.damage], [20, 11, 25]);
  // 다음 기술은 직전 기술을 빼고 고르고, 하나뿐이면 같은 기술을 되풀이한다.
  assert.equal(mudflatBossNextSkill(["charge"], "charge", .7), "charge");
  assert.equal(mudflatBossNextSkill(["charge", "fireball"], "charge", .99), "fireball");
  assert.equal(mudflatBossNextSkill(["charge", "fireball"], "fireball", .99), "charge");
  assert.equal(mudflatBossNextSkill(["jump", "fireball", "claw", "summon"], "jump", 0), "fireball");
  assert.equal(mudflatBossNextSkill(["jump", "fireball", "claw", "summon"], "jump", .99), "summon");
  assert.equal(mudflatBossNextSkill(["jump", "bogus"], undefined, .99), "jump", "모르는 기술은 거른다");
  assert.equal(mudflatBossNextSkill([], undefined, .5), null);
  // 뻘권: 기본 기술을 포함한 채집기술 중 Lv.3 이상이 4개면 열린다. 마스터리 집계에는 들어가지 않는다.
  assert.equal(MUDFLAT_SMASH_UNLOCK_SKILLS, 4);
  assert.equal(MUDFLAT_SMASH_UNLOCK_LEVEL, 3);
  const smash = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "smash");
  assert.equal(smash.name, "뻘권");
  assert.equal(smash.advanced, true);
  assert.equal(smash.requiredLevel3Skills, 4);
  assert.equal(mudflatAdvancedSkillUnlocks({ smash: 6 }).masteryCount, 0);
  assert.equal(mudflatAdvancedSkillUnlocks({ tongs: 3, digging: 3, harpoon: 3, net: 2 }).smash, false);
  assert.equal(mudflatAdvancedSkillUnlocks({ tongs: 3, digging: 3, harpoon: 3, net: 3 }).smash, true);
  assert.equal(mudflatAdvancedSkillUnlocks({ tongs: 1, digging: 1, harpoon: 6, electric: 3, "guard-basket": 3, "hoe-bot": 3 }).smash, true);
  assert.deepEqual(mudflatSkillUnlockProgress(smash, { tongs: 3, digging: 4 }, {}), { unlocked: false, current: 2, target: 4, label: "Lv.3 이상 기술 2 / 4" });
  const smashOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "hoe-bot": 6, "rock-lift": 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  assert.deepEqual(mudflatUpgradeChoices(4, smashOnlyLeft, "normal", Math.random, { gemsCollected: 100, digsCompleted: 20 }).map((choice) => choice.id), ["smash"]);
  assert.ok(!mudflatUpgradeChoices(4, { tongs: 2, digging: 2, harpoon: 2, net: 2, rocker: 2 }, "normal", Math.random, {}).some((choice) => choice.id === "smash"));
  // 레벨 수치: 재사용 12→4, 피해 10→50, 통로·넉백·바위 추가 피해 증가, Lv.5부터 연쇄. 넉백 0.7초(연출과 함께 2배로 늘림), 연쇄 50%.
  assert.equal(MUDFLAT_SMASH_KNOCKBACK_SECONDS, .7);
  assert.equal(MUDFLAT_SMASH_CHAIN_RATIO, .5);
  assert.deepEqual(mudflatSmashStats(0), { cooldown: Infinity, length: 0, width: 0, damage: 0, knockback: 0, rockBonus: 0, chain: false, triggerRange: 0, triggerHalfWidth: 0 });
  assert.deepEqual(mudflatSmashStats(1), { cooldown: 12, length: 120, width: 70, damage: 10, knockback: 120, rockBonus: 10, chain: false, triggerRange: 48, triggerHalfWidth: 40 });
  assert.deepEqual(mudflatSmashStats(4), { cooldown: 6, length: 165, width: 94, damage: 30, knockback: 210, rockBonus: 20, chain: false, triggerRange: 48, triggerHalfWidth: 40 });
  assert.deepEqual(mudflatSmashStats(5), { cooldown: 5, length: 180, width: 102, damage: 40, knockback: 240, rockBonus: 25, chain: true, triggerRange: 48, triggerHalfWidth: 40 });
  assert.deepEqual(mudflatSmashStats(6), { cooldown: 4, length: 200, width: 110, damage: 50, knockback: 270, rockBonus: 30, chain: true, triggerRange: 48, triggerHalfWidth: 40 });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatSmashStats(level).cooldown), [12, 10, 8, 6, 5, 4]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatSmashStats(level).damage), [10, 15, 20, 30, 40, 50]);
  // 건곤대나이: 5단계 이후 원정에서 돌뒤집개로 바위를 3번 뒤집으면 열린다(캠페인 누적 lateRockFlips). 기술 수와는 무관하고,
  // 마스터리 집계에는 들어가지 않는다.
  assert.deepEqual([MUDFLAT_ROCK_LIFT_UNLOCK_STAGE, MUDFLAT_ROCK_LIFT_UNLOCK_FLIPS], [5, 3]);
  const rockLift = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "rock-lift");
  assert.equal(rockLift.name, "건곤대나이");
  assert.equal(rockLift.advanced, true);
  assert.deepEqual([rockLift.requiredStage, rockLift.requiredRockFlips, rockLift.requiredSkills], [5, 3, undefined]);
  assert.equal(mudflatAdvancedSkillUnlocks({ "rock-lift": 6 }).masteryCount, 0);
  assert.equal(mudflatAdvancedSkillUnlocks({ harpoon: 1, net: 1, rocker: 1, boots: 1, basket: 1, electric: 1 }).rockLift, false, "선택 기술이 많아도 돌 뒤집기 집계가 없으면 잠김");
  assert.equal(mudflatAdvancedSkillUnlocks({}, { lateRockFlips: 2 }).rockLift, false);
  assert.equal(mudflatAdvancedSkillUnlocks({}, { lateRockFlips: 3 }).rockLift, true);
  assert.equal(mudflatAdvancedSkillUnlocks({}, { lateRockFlips: 3 }).lateRockFlips, 3);
  assert.equal(mudflatSkillUnlocked(rockLift, mudflatAdvancedSkillUnlocks({ rocker: 1 }, { lateRockFlips: 4 })), true);
  assert.deepEqual(mudflatSkillUnlockProgress(rockLift, { harpoon: 1, net: 2 }, { lateRockFlips: 1 }), { unlocked: false, current: 1, target: 3, label: "5단계 이후 돌 뒤집기 1 / 3" });
  assert.deepEqual(mudflatSkillUnlockProgress(rockLift, {}, { lateRockFlips: 9 }), { unlocked: true, current: 3, target: 3, label: "5단계 이후 돌 뒤집기 3 / 3" });
  assert.deepEqual(mudflatSkillUnlockChecklist(rockLift, {}, { lateRockFlips: 1 }), { unlocked: false, summary: "1 / 3", ratio: 1 / 3, conditions: [{ label: "5단계+ 돌 뒤집기 1 / 3", done: false }] });
  assert.deepEqual(mudflatSkillUnlockChecklist(smash, { tongs: 3, digging: 4 }, {}), { unlocked: false, summary: "2 / 4", ratio: .5, conditions: [{ label: "Lv.3+ 기술 2 / 4", done: false }] });
  assert.deepEqual(mudflatSkillUnlockChecklist({ id: "tongs" }, {}, {}), { unlocked: true, summary: "", ratio: 1, conditions: [] }, "일반 기술은 조건이 없다");
  const fiveSkillsMaxed = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "hoe-bot": 6, smash: 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  assert.deepEqual(mudflatUpgradeChoices(4, fiveSkillsMaxed, "normal", Math.random, { lateRockFlips: 3 }).map((choice) => choice.id), ["rock-lift"]);
  assert.deepEqual(mudflatUpgradeChoices(4, fiveSkillsMaxed, "normal", Math.random, { lateRockFlips: 2 }), []);
  // 돌 뒤집기 집계가 없으면 건곤대나이는 아직 후보가 아니다(마스터리로 열리는 전기·그물은 후보).
  const fourSkillPool = mudflatUpgradeChoices(4, { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6 }, "normal", Math.random, { gemsCollected: 0, digsCompleted: 0 }).map((choice) => choice.id);
  assert.ok(!fourSkillPool.includes("rock-lift"));
  assert.ok(fourSkillPool.every((id) => ["basket", "snack", "electric", "cast-net", "smash", "fireball"].includes(id)));
  // 레벨 수치: 주기·반경·바위 수·낙하 피해. Lv.6은 바위 7개. 체공 0.9초, 낙하 0.15초.
  assert.equal(MUDFLAT_ROCK_LIFT_SECONDS, .9);
  assert.equal(MUDFLAT_ROCK_LIFT_FALL_SECONDS, .15);
  assert.deepEqual(mudflatRockLiftStats(0), { interval: Infinity, radius: 0, rocks: 0, damage: 0, impactPadding: 0 });
  assert.deepEqual(mudflatRockLiftStats(1), { interval: 14, radius: 220, rocks: 2, damage: 12, impactPadding: 18 });
  assert.deepEqual(mudflatRockLiftStats(3), { interval: 12, radius: 300, rocks: 4, damage: 20, impactPadding: 22 });
  assert.deepEqual(mudflatRockLiftStats(6), { interval: 8, radius: 1200, rocks: 7, damage: 40, impactPadding: 28 });
  for (let level = 2; level <= 6; level += 1) {
    assert.ok(mudflatRockLiftStats(level).interval <= mudflatRockLiftStats(level - 1).interval);
    assert.ok(mudflatRockLiftStats(level).radius > mudflatRockLiftStats(level - 1).radius);
    assert.ok(mudflatRockLiftStats(level).rocks > mudflatRockLiftStats(level - 1).rocks);
    assert.ok(mudflatRockLiftStats(level).damage > mudflatRockLiftStats(level - 1).damage);
  }
  // 호미봇: 호미질 레벨이 아니라 직접 끝낸 호미질 100회로 열린다. 마스터리 집계에는 들어가지 않는다.
  assert.equal(MUDFLAT_HOE_BOT_UNLOCK_DIGS, 100);
  const hoeBot = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "hoe-bot");
  assert.equal(hoeBot.name, "호미봇");
  assert.equal(hoeBot.advanced, true);
  assert.equal(hoeBot.requiredDigs, 100);
  assert.equal(mudflatAdvancedSkillUnlocks({ "hoe-bot": 6 }).masteryCount, 0);
  assert.equal(mudflatAdvancedSkillUnlocks({ digging: 6 }, { digsCompleted: 99 }).hoeBot, false);
  assert.equal(mudflatAdvancedSkillUnlocks({ digging: 1 }, { digsCompleted: 100 }).hoeBot, true);
  assert.equal(mudflatSkillUnlocked(hoeBot, mudflatAdvancedSkillUnlocks({ digging: 1 }, { digsCompleted: 100 })), true);
  assert.equal(mudflatSkillUnlocked(hoeBot, mudflatAdvancedSkillUnlocks({ digging: 6 }, { gemsCollected: 500 })), false);
  assert.deepEqual(mudflatSkillUnlockProgress(hoeBot, {}, { digsCompleted: 7 }), { unlocked: false, current: 7, target: 100, label: "호미질 7 / 100" });
  const hoeBotOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "guard-basket": 6, "rock-lift": 6, smash: 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  assert.deepEqual(mudflatUpgradeChoices(4, hoeBotOnlyLeft, "normal", Math.random, { gemsCollected: 500, digsCompleted: 100 }).map((choice) => choice.id), ["hoe-bot"]);
  assert.deepEqual(mudflatUpgradeChoices(4, hoeBotOnlyLeft, "normal", Math.random, { gemsCollected: 500, digsCompleted: 99 }), []);
  // 레벨 수치: 작업 시간·탐색 범위·이동 속도가 단조롭게 좋아지고, Lv.4 개불, Lv.6 로봇 2대.
  assert.deepEqual(mudflatHoeBotStats(0), { digSeconds: Infinity, searchRange: 0, speedMultiplier: 0, bots: 0, gaebul: false });
  assert.deepEqual(mudflatHoeBotStats(1), { digSeconds: 4, searchRange: 260, speedMultiplier: .9, bots: 1, gaebul: false });
  assert.deepEqual(mudflatHoeBotStats(4), { digSeconds: 2.6, searchRange: 440, speedMultiplier: 1.2, bots: 1, gaebul: true });
  assert.deepEqual(mudflatHoeBotStats(6), { digSeconds: 1.8, searchRange: 1200, speedMultiplier: 1.4, bots: 2, gaebul: true });
  for (let level = 2; level <= 6; level += 1) {
    assert.ok(mudflatHoeBotStats(level).digSeconds < mudflatHoeBotStats(level - 1).digSeconds);
    assert.ok(mudflatHoeBotStats(level).searchRange >= mudflatHoeBotStats(level - 1).searchRange);
    assert.ok(mudflatHoeBotStats(level).speedMultiplier > mudflatHoeBotStats(level - 1).speedMultiplier);
  }
  assert.ok([1, 2, 3, 4].every((level) => mudflatHoeBotStats(level).digSeconds > 2), "Lv.4까지는 사람의 호미질(2초)보다 느리다");
  // 소쿠리의 달인: 캠페인 누적 경험치 보석 500개로 열리고, 마스터리 집계에는 들어가지 않는다.
  assert.equal(MUDFLAT_GUARD_BASKET_UNLOCK_GEMS, 500);
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "guard-basket").requiredGems, 500);
  const guardBasket = MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "guard-basket");
  assert.equal(guardBasket.name, "소쿠리의 달인");
  assert.equal(guardBasket.description, "소쿠리를 휘둘러 화면의 경험치 보석을 쓸어 담고, 충전된 소쿠리가 물살·운석·접촉 피해를 한 번 막아 줍니다.");
  assert.equal(guardBasket.advanced, true);
  assert.equal(mudflatAdvancedSkillUnlocks({ "guard-basket": 6, tongs: 5 }).masteryCount, 1);
  assert.equal(mudflatAdvancedSkillUnlocks({}, { gemsCollected: 499 }).guardBasket, false);
  assert.equal(mudflatAdvancedSkillUnlocks({}, { gemsCollected: 500 }).guardBasket, true);
  assert.equal(mudflatSkillUnlocked(guardBasket, mudflatAdvancedSkillUnlocks({}, { gemsCollected: 500 })), true);
  assert.equal(mudflatSkillUnlocked(guardBasket, mudflatAdvancedSkillUnlocks({ tongs: 6, digging: 6 }, { gemsCollected: 0 })), false);
  assert.deepEqual(mudflatSkillUnlockProgress(guardBasket, {}, { gemsCollected: 37 }), { unlocked: false, current: 37, target: 500, label: "경험치 보석 37 / 500" });
  assert.deepEqual(mudflatSkillUnlockProgress(guardBasket, {}, { gemsCollected: 250 }).label, "경험치 보석 250 / 500");
  assert.deepEqual(mudflatSkillUnlockProgress(guardBasket, {}, { gemsCollected: 900 }).label, "경험치 보석 500 / 500");
  assert.deepEqual(mudflatSkillUnlockProgress(MUDFLAT_GENERAL_UPGRADES.find((upgrade) => upgrade.id === "cast-net"), { tongs: 5 }, {}), { unlocked: false, current: 1, target: 2, label: "숙련 Lv.5 기술 1 / 2" });
  assert.ok(mudflatUpgradeChoices(2, {}, "normal", () => .5, { gemsCollected: 0 }).every((choice) => choice.id !== "guard-basket"));
  const guardOnlyLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, "cast-net": 6, "rock-lift": 6, smash: 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  assert.deepEqual(mudflatUpgradeChoices(4, guardOnlyLeft, "normal", Math.random, { gemsCollected: 500 }).map((choice) => choice.id), ["guard-basket"]);
  assert.deepEqual(mudflatUpgradeChoices(4, guardOnlyLeft, "normal", Math.random, { gemsCollected: 499 }), []);
  // 레벨 수치: 흡입 주기·반경, 재충전, Lv.3 출혈 정지, Lv.5 0.8초 무적, Lv.6 1초 무적. 비축은 항상 1회다.
  assert.deepEqual(mudflatGuardBasketStats(0), { pullInterval: Infinity, pullRadius: 0, rechargeSeconds: Infinity, charges: 0, bleedStop: false, invulnerableSeconds: 0 });
  assert.deepEqual(mudflatGuardBasketStats(1), { pullInterval: 10, pullRadius: 360, rechargeSeconds: 60, charges: 1, bleedStop: false, invulnerableSeconds: 0 });
  assert.deepEqual(mudflatGuardBasketStats(3), { pullInterval: 9, pullRadius: 540, rechargeSeconds: 50, charges: 1, bleedStop: true, invulnerableSeconds: 0 });
  assert.deepEqual(mudflatGuardBasketStats(5), { pullInterval: 8, pullRadius: 760, rechargeSeconds: 40, charges: 1, bleedStop: true, invulnerableSeconds: .8 });
  assert.deepEqual(mudflatGuardBasketStats(6), { pullInterval: 7, pullRadius: 1200, rechargeSeconds: 35, charges: 1, bleedStop: true, invulnerableSeconds: 1 });
  assert.ok([1, 2, 3, 4, 5, 6].every((level) => mudflatGuardBasketStats(level).charges === 1));
  for (let level = 2; level <= 6; level += 1) {
    assert.ok(mudflatGuardBasketStats(level).pullInterval <= mudflatGuardBasketStats(level - 1).pullInterval);
    assert.ok(mudflatGuardBasketStats(level).pullRadius > mudflatGuardBasketStats(level - 1).pullRadius);
    assert.ok(mudflatGuardBasketStats(level).rechargeSeconds < mudflatGuardBasketStats(level - 1).rechargeSeconds);
  }
  assert.deepEqual(MUDFLAT_FIXED_GENERAL_SKILL_IDS, ["tongs", "digging"]);
  const sixChoiceLoadout = { tongs: 5, digging: 5, harpoon: 1, net: 1, rocker: 1, boots: 1, basket: 1, snack: 1 };
  // 기술 인벤토리: 활성 목록이 없으면 익힌 선택 기술을 순서대로 여섯 개까지 활성으로 본다(예전 저장과 동일).
  assert.deepEqual(mudflatNormalizeActiveSkills(sixChoiceLoadout, undefined, "normal"), ["basket", "harpoon", "boots", "snack", "rocker", "net"]);
  assert.deepEqual(mudflatNormalizeActiveSkills(sixChoiceLoadout, ["net", "net", "electric", "tongs", 7, "harpoon"], "normal"), ["net", "harpoon"]);
  assert.deepEqual(mudflatNormalizeActiveSkills({ hoe: 2, net: 1 }, ["net"], "kids"), []);
  const sevenSkillInventory = { ...sixChoiceLoadout, electric: 3 };
  const activeSix = ["harpoon", "net", "rocker", "boots", "basket", "snack"];
  assert.deepEqual(mudflatNormalizeActiveSkills(sevenSkillInventory, [...activeSix, "electric"], "normal"), activeSix);
  // 원정에서는 기본 기술 + 활성 기술만 작동하고, 보관 기술은 인벤토리에서 레벨을 유지한다.
  assert.deepEqual(mudflatActiveLevels(sevenSkillInventory, activeSix, "normal"), sixChoiceLoadout);
  assert.deepEqual(mudflatActiveLevels(sevenSkillInventory, ["electric"], "normal"), { tongs: 5, digging: 5, electric: 3 });
  assert.deepEqual(mudflatActiveLevels({ hoe: 2, net: 1 }, [], "kids"), { hoe: 2, net: 1 });
  // 활성 6개가 가득 차면 새 기술과 보관 기술은 교체 없이는 넣을 수 없다. 기본 기술과 활성 기술은 항상 가능하다.
  assert.equal(mudflatCanLearnSkill(sixChoiceLoadout, "electric", "normal"), false);
  assert.equal(mudflatCanLearnSkill(sixChoiceLoadout, "cast-net", "normal"), false);
  assert.equal(mudflatCanLearnSkill(sixChoiceLoadout, "harpoon", "normal"), true);
  assert.equal(mudflatCanLearnSkill(sixChoiceLoadout, "tongs", "normal"), true);
  assert.equal(mudflatCanLearnSkill(sevenSkillInventory, "electric", "normal", activeSix), false);
  assert.equal(mudflatCanLearnSkill(sevenSkillInventory, "electric", "normal", activeSix.slice(1)), true);
  assert.equal(mudflatCanLearnSkill(sevenSkillInventory, "snack", "normal", ["electric"]), true);
  assert.equal(mudflatCanLearnSkill({ hoe: 1 }, "net", "kids"), true);
  // 고급 기술 해금 조건은 인벤토리 기준이라 보관 중인 기술의 마스터리도 센다.
  assert.equal(mudflatAdvancedSkillUnlocks({ tongs: 5, digging: 5, harpoon: 5 }).masteryCount, 3);
  // 정비 화면 기술 훈련 버튼: 활성 5개면 새 기술이 바로 활성으로 들어간다.
  const fiveChoiceLoadout = { tongs: 5, digging: 5, harpoon: 1, net: 1, rocker: 1, boots: 1, basket: 1 };
  const richCoins = 1_000_000;
  assert.equal(mudflatTrainingButtonState(fiveChoiceLoadout, "snack", "normal", richCoins).disabled, false);
  assert.equal(mudflatTrainingButtonState(fiveChoiceLoadout, "snack", "normal", richCoins).needsSlot, false);
  assert.equal(mudflatTrainingButtonState(fiveChoiceLoadout, "electric", "normal", richCoins).disabled, false);
  assert.equal(mudflatTrainingButtonState(fiveChoiceLoadout, "snack", "normal", richCoins).label, `${mudflatTrainingPrice(0)}코인 · Lv.0 → 1`);
  // 활성 6개가 가득 차도 새 기술을 살 수 있되, 누르면 넣을 자리를 먼저 묻는다고 미리 표시한다.
  for (const id of ["electric", "cast-net"]) {
    const full = mudflatTrainingButtonState(sixChoiceLoadout, id, "normal", richCoins);
    assert.equal(full.disabled, false);
    assert.equal(full.needsSlot, true);
    assert.equal(full.benched, false);
    assert.equal(full.label, `${mudflatTrainingPrice(0)}코인 · Lv.0 → 1 · 자리 선택`);
  }
  // 이미 익힌 기술과 기본 기술(집게·호미질)은 6개가 가득 차도 계속 레벨업할 수 있다.
  for (const id of ["harpoon", "net", "rocker", "boots", "basket", "snack", "tongs", "digging"]) {
    const owned = mudflatTrainingButtonState(sixChoiceLoadout, id, "normal", richCoins);
    assert.equal(owned.disabled, false, id);
    assert.equal(owned.needsSlot, false, id);
    assert.equal(owned.benched, false, id);
    assert.equal(owned.label, `${mudflatTrainingPrice(sixChoiceLoadout[id])}코인 · Lv.${sixChoiceLoadout[id]} → ${sixChoiceLoadout[id] + 1}`);
  }
  // 보관 중(비활성)인 기술도 레벨업할 수 있고, 자리를 묻지 않는 대신 버튼에 `보관 중`을 보여 준다.
  const benched = mudflatTrainingButtonState(sevenSkillInventory, "electric", "normal", richCoins, activeSix);
  assert.equal(benched.disabled, false);
  assert.equal(benched.needsSlot, false);
  assert.equal(benched.benched, true);
  assert.equal(benched.label, `${mudflatTrainingPrice(3)}코인 · Lv.3 → 4 · 보관 중`);
  // 활성 기술과 기본 기술에는 `보관 중`이 붙지 않는다.
  assert.equal(mudflatTrainingButtonState(sevenSkillInventory, activeSix[0], "normal", richCoins, activeSix).benched, false);
  assert.equal(mudflatTrainingButtonState(sevenSkillInventory, "tongs", "normal", richCoins, activeSix).benched, false);
  // 코인 부족과 최고 레벨은 기존처럼 비활성화된다.
  const poor = mudflatTrainingButtonState(fiveChoiceLoadout, "snack", "normal", mudflatTrainingPrice(0) - 1);
  assert.equal(poor.disabled, true);
  assert.equal(poor.needsSlot, false);
  assert.equal(poor.affordable, false);
  assert.equal(poor.label, `${mudflatTrainingPrice(0)}코인 · Lv.0 → 1`);
  const maxed = mudflatTrainingButtonState({ ...sixChoiceLoadout, harpoon: 6 }, "harpoon", "normal", richCoins);
  assert.equal(maxed.disabled, true);
  assert.equal(maxed.label, "최고 레벨");
  // 어린이 모드는 활성 슬롯 제한이 없다.
  assert.equal(mudflatTrainingButtonState({ hoe: 1, net: 1, salt: 1, boots: 1, basket: 1, stamina: 1 }, "harpoon", "kids", richCoins).needsSlot, false);
  // 레벨업 선택지는 활성이 가득 차도 미습득·보관 기술을 낸다. 고르면 교체 선택 화면으로 이어진다.
  const cappedChoices = mudflatUpgradeChoices(4, sixChoiceLoadout, "normal", () => .5);
  assert.equal(cappedChoices.length, 3);
  assert.ok(cappedChoices.every((choice) => MUDFLAT_GENERAL_UPGRADES.some((skill) => skill.id === choice.id)));
  // 뻘권(Lv.3 기술 4개)은 후보에 든다. 건곤대나이는 기술 수와 무관하게 5단계 이후 돌 뒤집기 3회가 있어야 하고,
  // 보석·호미질 조건 기술도 아직 잠겨 있다.
  const onlyAdvancedLeft = { tongs: 6, digging: 6, harpoon: 6, net: 6, rocker: 6, boots: 6, basket: 6, snack: 6, electric: 6, fireball: 6, "flame-burst": 6, "frost-trail": 6, "frost-wave": 6, "chain-lightning": 6, thunderbolt: 6 };
  assert.deepEqual(mudflatUpgradeChoices(4, onlyAdvancedLeft, "normal").map((choice) => choice.id), ["cast-net", "smash"]);
  assert.deepEqual(mudflatUpgradeChoices(4, onlyAdvancedLeft, "normal", Math.random, { lateRockFlips: 3 }).map((choice) => choice.id), ["cast-net", "rock-lift", "smash"]);
  assert.equal(mudflatTongStats(2).rotationSpeed, mudflatTongStats(1).rotationSpeed * 1.5);
  assert.equal(mudflatTongStats(2).power, mudflatTongStats(1).power * 1.5);
  assert.equal(mudflatElectricStats(1).reach, mudflatTongStats(1).reach);
  assert.equal(mudflatElectricStats(6).reach, mudflatTongStats(1).reach);
  assert.equal(mudflatElectricStats(7).reach, mudflatTongStats(1).reach + 12);
  assert.equal(mudflatNetStats(1).range, mudflatTongStats(1).reach);
  assert.equal(mudflatNetStats(2).range, mudflatTongStats(1).reach * 1.2);
  assert.equal(mudflatNetStats(3).range, mudflatTongStats(1).reach * 1.4);
  assert.equal(mudflatNetStats(4).range, mudflatTongStats(1).reach * 1.6);
  assert.equal(mudflatNetStats(5).range, mudflatTongStats(1).reach * 1.8);
  assert.equal(mudflatNetStats(6).range, mudflatTongStats(1).reach * 2);
  assert.equal(mudflatNetStats(6).radius, mudflatNetStats(1).radius * 2);
  assert.equal(mudflatNetStats(6).headDepth, mudflatNetStats(1).headDepth * 2);
  assert.ok(mudflatNetStats(1).radius < mudflatNetStats(1).range);
  assert.equal(mudflatHarpoonStats(1, 1).range, mudflatNetStats(1).range * 2);
  assert.equal(mudflatHarpoonStats(2, 2).range, mudflatNetStats(2).range * 3);
  assert.equal(mudflatHarpoonStats(3, 3).range, mudflatNetStats(3).range * 4);
  assert.equal(mudflatHarpoonStats(4, 4).range, mudflatNetStats(4).range * 5);
  assert.equal(mudflatHarpoonStats(1, 1).damage, 30);
  assert.equal(mudflatHarpoonStats(2, 2).damage, 45);
  assert.equal(mudflatHarpoonStats(1, 1).speed, 760 * 0.4);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatRockTurnerStats(level).processingTime), [1, .8, .6, .4, .2, .2]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatRockTurnerStats(level).cooldown), [2, 1.7, 1.4, 1.1, .8, .5]);
  assert.equal(mudflatRockTurnerStats(2).activationsPerSecond, 1 / 2.5);
  assert.equal(mudflatRockCreatureForRoll(0).type, "shrimp");
  assert.equal(mudflatRockCreatureForRoll(.1899, 1).type, "shrimp");
  assert.equal(mudflatRockCreatureForRoll(.1901, 1).type, "large-shrimp");
  assert.equal(mudflatRockCreatureForRoll(.1999, 1).type, "large-shrimp");
  assert.equal(mudflatRockCreatureForRoll(.2001, 1).type, "small-crab");
  assert.equal(mudflatRockCreatureForRoll(.5001, 1).type, "crab");
  assert.equal(mudflatRockCreatureForRoll(.6001, 1).type, "blue-crab");
  assert.equal(mudflatRockCreatureForRoll(.7001, 1).type, "octopus");
  assert.equal(mudflatRockCreatureForRoll(.8001, 1).type, "pufferfish");
  assert.equal(mudflatRockCreatureForRoll(.8501, 1), null);
  assert.equal(mudflatRockCreatureForRoll(.0949, 6).type, "shrimp");
  assert.equal(mudflatRockCreatureForRoll(.0951, 6).type, "large-shrimp");
  assert.equal(mudflatRockCreatureForRoll(.0999, 6).type, "large-shrimp");
  assert.equal(mudflatRockCreatureForRoll(.1001, 6).type, "small-crab");
  assert.equal(mudflatRockCreatureForRoll(.3001, 6).type, "crab");
  assert.equal(mudflatRockCreatureForRoll(.4001, 6).type, "blue-crab");
  assert.equal(mudflatRockCreatureForRoll(.5001, 6).type, "octopus");
  assert.equal(mudflatRockCreatureForRoll(.7001, 6).type, "pufferfish");
  assert.equal(mudflatRockCreatureForRoll(.8501, 6), null);
  assert.deepEqual(mudflatPufferBleedOnContact(), { seconds: 50, tickClock: 1 });
  assert.deepEqual(mudflatPufferBleedOnContact(12, .4), { seconds: 50, tickClock: .4 });
  assert.deepEqual(mudflatPufferBleedOnContact(0, 1, 1), { seconds: 25, tickClock: 1 });
  assert.deepEqual(mudflatPufferBleedOnContact(0, 1, 6), { seconds: 12.5, tickClock: 1 });
  assert.equal(mudflatBleedDamage(100), 1);
  assert.equal(mudflatBleedDamage(925), 9.25);
  assert.deepEqual(mudflatPufferBleedStep(50, 1, 1), { seconds: 49, tickClock: 1, ticks: 1 });
  assert.deepEqual(mudflatPufferBleedStep(50, 1, 50), { seconds: 0, tickClock: 1, ticks: 50 });
  // 진흙 지혈: 출혈 중에 직접 호미질을 끝내면 출혈이 멈추고, 출혈이 없으면 아무 일도 없다.
  assert.deepEqual(mudflatMudPackBleed(37.5, .3), { seconds: 0, tickClock: 1, stopped: true });
  assert.deepEqual(mudflatMudPackBleed(0, .3), { seconds: 0, tickClock: .3, stopped: false });
  assert.deepEqual(mudflatMudPackBleed(), { seconds: 0, tickClock: 1, stopped: false });
  assert.equal(MUDFLAT_BLEED_START_MESSAGE, "앗 따가워, 피가 난다! 호미질로 진흙을 발라야겠어.");
  assert.equal(MUDFLAT_BOSS_BLEED_START_MESSAGE, "집게에 베여 피가 난다! 호미질로 진흙을 발라야겠어.");
  assert.equal(MUDFLAT_MUD_PACK_MESSAGE, "갯벌 진흙을 발랐더니 피가 멎었다!");
  assert.deepEqual(MUDFLAT_CLAM_GRADES.map((grade) => grade.name), ["작은조개", "바지락", "동죽", "백합", "피조개", "맛조개"]);
  assert.deepEqual(MUDFLAT_CLAM_GRADES.map((grade) => grade.visualSize), [32, 39, 46, 53, 62, 56]);
  assert.equal(MUDFLAT_CLAM_GRADES.find((grade) => grade.id === "razor-clam").vertical, true);
  assert.equal(MUDFLAT_CLAM_GRADES.find((grade) => grade.id === "razor-clam").visualSize, 56);
  assert.equal(mudflatClamRewardForRoll(1, 0).id, "small-clam");
  assert.equal(mudflatClamRewardForRoll(1, 0.5999).id, "small-clam");
  assert.equal(mudflatClamRewardForRoll(1, 0.6).id, "clam");
  assert.equal(mudflatClamRewardForRoll(1, 0.9).id, "dongjuk");
  assert.equal(mudflatClamRewardForRoll(6, 0.009).id, "pearl");
  assert.equal(mudflatClamRewardForRoll(6, 0.01).id, "clam");
  assert.equal(mudflatClamRewardForRoll(6, 0.999).id, "razor-clam");
  assert.equal(MUDFLAT_PEARL.price, 10000);
  assert.equal(MUDFLAT_PEARL_TEST_TAP_COUNT, 5);
  assert.equal(MUDFLAT_PEARL_TEST_TAP_WINDOW_MS, 850);
  let pearlTap = mudflatPearlTestTapProgress(0, 0, 1000);
  assert.deepEqual(pearlTap, { count: 1, lastTapAt: 1000, triggered: false });
  pearlTap = mudflatPearlTestTapProgress(pearlTap.count, pearlTap.lastTapAt, 1800);
  assert.equal(pearlTap.count, 2);
  pearlTap = mudflatPearlTestTapProgress(pearlTap.count, pearlTap.lastTapAt, 1900);
  pearlTap = mudflatPearlTestTapProgress(pearlTap.count, pearlTap.lastTapAt, 2000);
  pearlTap = mudflatPearlTestTapProgress(pearlTap.count, pearlTap.lastTapAt, 2100);
  assert.deepEqual(pearlTap, { count: 0, lastTapAt: 2100, triggered: true });
  assert.deepEqual(mudflatPearlTestTapProgress(3, 1000, 1900), { count: 1, lastTapAt: 1900, triggered: false });
  assert.deepEqual(MUDFLAT_GAEBUL, { id: "gaebul", name: "개불", xp: 11, score: 88, price: 24 });
  assert.deepEqual(mudflatEmptySeafoodHazard(9.99), { damagePerSecond: 0, message: "" });
  assert.deepEqual(mudflatEmptySeafoodHazard(10), { damagePerSecond: 1, message: "너무 깊게 들어온 것 같다." });
  assert.deepEqual(mudflatEmptySeafoodHazard(30), { damagePerSecond: 10, message: "너무 춥다. 되돌아가야해" });
  assert.equal(MUDFLAT_SEAFOOD_MARKET.find((item) => item.type === "razor-clam").image, "/mudflat-creatures/razor-clam.svg");
  const smallShrimp = MUDFLAT_CREATURES.find((creature) => creature.id === "shrimp");
  const largeShrimp = MUDFLAT_CREATURES.find((creature) => creature.id === "large-shrimp");
  assert.equal(smallShrimp.name, "작은 새우");
  assert.equal(smallShrimp.sprite, "/mudflat-creatures/shrimp.png");
  assert.equal(smallShrimp.size, 14 * .8);
  assert.equal(MUDFLAT_SEAFOOD_MARKET.find((item) => item.type === "shrimp").image, "/mudflat-creatures/shrimp.png");
  assert.equal(largeShrimp.name, "새우");
  assert.equal(largeShrimp.sprite, "/mudflat-creatures/shrimp.png");
  assert.equal(largeShrimp.hp, 5 * 1.5);
  assert.equal(largeShrimp.size, 14 * 1.2);
  assert.equal(largeShrimp.xp, 5);
  assert.equal(largeShrimp.spawnVariant, true);
  assert.deepEqual(mudflatBossPulse(0, 0), { wave: .5, scaleX: 1.02, scaleY: 1.02, color: "rgb(38,34,84)" });
  const swollenBoss = mudflatBossPulse(0, Math.PI / 2);
  assert.equal(swollenBoss.scaleX, 1.08);
  assert.ok(Math.abs(swollenBoss.scaleY - .96) < 1e-9);
  assert.equal(swollenBoss.color, "rgb(18,43,77)");
  assert.deepEqual(
    Object.fromEntries(MUDFLAT_SEAFOOD_MARKET.map((item) => [item.type, item.price])),
    {
      "small-crab": 2, crab: 3, "shore-crab": 4, "fiddler-crab": 5, "blue-crab": 7, "purple-crab": 9,
      shrimp: 1, "large-shrimp": 8, whelk: 2, "fist-whelk": 8, octopus: 20, golbaengi: 6, flounder: 50, pufferfish: 15,
      "small-clam": 0, clam: 1, dongjuk: 2, "hard-clam": 3, "ark-shell": 10, "razor-clam": 12,
      pearl: 10000, gaebul: 24, "king-crab": 100,
    },
  );
  const crabTypes = ["small-crab", "crab", "shore-crab", "fiddler-crab", "blue-crab", "purple-crab", "king-crab"];
  assert.ok(crabTypes.every((type) => MUDFLAT_CREATURES.find((creature) => creature.id === type)?.sprite?.endsWith(".svg")));
  assert.ok(crabTypes.every((type) => MUDFLAT_SEAFOOD_MARKET.find((item) => item.type === type)?.image === MUDFLAT_CREATURES.find((creature) => creature.id === type)?.sprite));
  assert.ok(mudflatMarketImageScale("small-crab") < mudflatMarketImageScale("crab"));
  assert.ok(mudflatMarketImageScale("crab") < mudflatMarketImageScale("blue-crab"));
  assert.ok(mudflatMarketImageScale("blue-crab") < mudflatMarketImageScale("king-crab"));
  assert.equal(mudflatMarketImageScale("king-crab"), 1);
  assert.ok(mudflatMarketImageScale("small-crab") > .4);
  assert.ok(mudflatMarketImageScale("whelk") < mudflatMarketImageScale("fist-whelk"));
  assert.ok(mudflatMarketImageScale("small-clam") < mudflatMarketImageScale("clam"));
  assert.ok(mudflatMarketImageScale("clam") < mudflatMarketImageScale("dongjuk"));
  assert.ok(mudflatMarketImageScale("dongjuk") < mudflatMarketImageScale("hard-clam"));
  assert.ok(mudflatMarketImageScale("hard-clam") < mudflatMarketImageScale("ark-shell"));
  assert.ok(mudflatMarketImageScale("razor-clam") < mudflatMarketImageScale("ark-shell"));
  assert.equal(mudflatMarketImageScale("shrimp"), .82);
  assert.equal(mudflatMarketImageScale("large-shrimp"), 1);
  assert.equal(MUDFLAT_SEAFOOD_MARKET.find((item) => item.type === "pearl").unit, "개");
  assert.equal(MUDFLAT_SEAFOOD_MARKET.find((item) => item.type === "gaebul").image, "/mudflat-creatures/gaebul.svg");
  assert.equal(MUDFLAT_CREATURES.find((item) => item.id === "whelk").size, 9);
  assert.equal(MUDFLAT_CREATURES.find((item) => item.id === "fist-whelk").size, 18);
  assert.equal(MUDFLAT_CREATURES.find((item) => item.id === "whelk").visualScale, 1.2);
  assert.equal(MUDFLAT_CREATURES.find((item) => item.id === "fist-whelk").visualScale, .8);
  assert.equal(MUDFLAT_CREATURES.find((item) => item.id === "golbaengi").visualScale, .8);
  const pufferfish = MUDFLAT_CREATURES.find((item) => item.id === "pufferfish");
  assert.equal(pufferfish.hp, 118);
  assert.equal(pufferfish.speed, 155 * .7);
  assert.equal(pufferfish.size, 22 * .8);
  assert.equal(pufferfish.movement, "oval");
  assert.equal(pufferfish.spawnVariant, true);
  assert.equal(mudflatPufferMovementForAge(0), "wander");
  assert.equal(mudflatPufferMovementForAge(7.999), "wander");
  assert.equal(mudflatPufferMovementForAge(8), "oval");
  assert.ok((await readFile(new URL("../public/mudflat-creatures/pufferfish.png", import.meta.url))).byteLength > 10_000);
  assert.ok((await readFile(new URL("../public/mudflat-creatures/golbaengi-v2.png", import.meta.url))).byteLength > 10_000);
  const lumiWalkSprites = await Promise.all(["side", "front", "back"].map((direction) => readFile(new URL(`../public/mudflat-illustrations/lumi-${direction}-tongs-walk-transparent.png`, import.meta.url))));
  assert.ok(lumiWalkSprites.every((sprite) => sprite[25] === 6), "Every directional Lumi walk sheet must retain PNG alpha transparency");
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.length, 5);
  assert.deepEqual(MUDFLAT_SHOP_EQUIPMENT.map((item) => item.name), ["조과통 업그레이드", "헤드랜턴", "작업 조끼", "장갑 업그레이드", "장화 밑창 업그레이드"]);
  assert.ok(MUDFLAT_SHOP_EQUIPMENT.every((item) => item.max === 6));
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.find((item) => item.id === "headlamp").description, "소라·골뱅이 발견 범위와 어두운 갯벌 시야가 넓어집니다.");
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.find((item) => item.id === "cooler").description, "한 번에 담을 수 있는 채집 한도를 늘립니다.");
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.find((item) => item.id === "vest").description, "최대 체력이 늘고 복어 접촉 출혈 시간이 줄어듭니다.");
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.find((item) => item.id === "gloves").description, "집게·호미질·뜰채·작살·전기·그물 피해가 상승합니다.");
  assert.equal(MUDFLAT_SHOP_EQUIPMENT.find((item) => item.id === "waders").description, "물골·깊은 펄 이동 페널티가 줄고 최대 체력이 늘어납니다.");
  assert.equal(mudflatEquipmentPrice("headlamp", 0), 1000);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(mudflatCatchCapacity), [500, 800, 1200, 1700, 2300, 3000, 3800]);
  assert.equal(mudflatEquipmentDescription("cooler", 6), "3,800마리까지 채집 가능합니다.");
  assert.equal(mudflatEquipmentDescription("vest", 6), "기본 최대 체력보다 800 높아지고 출혈 시간이 75% 감소합니다.");
  assert.equal(mudflatEquipmentDescription("gloves", 6), "모든 채집 도구의 위력이 기본 수치보다 21% 증가합니다.");
  assert.equal(mudflatEquipmentDescription("waders", 6), "지형 이동 페널티가 75% 감소하고 기본 최대 체력보다 20% 상승합니다.");
  assert.deepEqual(mudflatEquipmentStats({ cooler: 0, vest: 0, gloves: 0, waders: 0 }, 100, 0), { catchCapacity: 500, maxHp: 100, vestHpBonus: 0, bleedDurationReduction: 0, toolPowerMultiplier: 1, terrainPenaltyReduction: 0 });
  assert.equal(mudflatEquipmentStats({ vest: 6, gloves: 6, waders: 6 }, 100, 1).maxHp, 940);
  assert.equal(mudflatEquipmentStats({ vest: 1, waders: 1 }, 100, 0).maxHp, 135, "work vest and boot sole bonuses must add independently from base HP");
  assert.equal(mudflatEquipmentStats({ vest: 6, gloves: 6, waders: 6 }, 100, 1).toolPowerMultiplier, 1.21);
  assert.equal(mudflatTerrainSpeedMultiplier(.5, 1), .65);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatElectricStats(level).interval), [1, .8, .6, .4, .2, .1]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((level) => mudflatCastNetStats(level).interval), [3.2, 3, 2.8, 2.6, 2.4, 2.2]);
  assert.equal(MUDFLAT_RECOVERY_FOODS.length, 3);
  assert.equal(mudflatSeafoodSaleValue("clam", 10, 0), 10);
  assert.equal(mudflatSeafoodSaleValue("clam", 10, 2), 10);
  const settledCatch = mudflatSettleCatch({ crab: 2 }, { clam: 3, octopus: 1 }, 4, 0);
  assert.deepEqual(settledCatch.inventory, { crab: 2, clam: 3, octopus: 1 });
  assert.equal(settledCatch.catchCount, 4);
  assert.equal(settledCatch.value, 23);
  const recoveredCatch = mudflatSettleCatch({}, { clam: 1 }, 3, 0);
  assert.deepEqual(recoveredCatch.inventory, { clam: 3 });
  assert.equal(recoveredCatch.recoveredCount, 2);
  assert.equal(recoveredCatch.value, 3);
  const autoSale = mudflatAutoSellInventory({ clam: 3, octopus: 1, unknown: 99 }, 0);
  assert.deepEqual(autoSale.haul, { clam: 3, octopus: 1 });
  assert.equal(autoSale.count, 4);
  assert.equal(autoSale.value, 23);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((level) => mudflatEquipmentPrice("gloves", level)), [1000, 2000, 3000, 4000, 5000, 6000]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(mudflatTrainingPrice), [1000, 2000, 3000, 4000, 5000, 6000]);
  // 단계별 해산물 체력 증가는 임시 미적용(스위치 false): 일반 해산물 배율은 항상 1이고, 공식은 그대로 남아 보스가 계속 쓴다.
  assert.equal(MUDFLAT_STAGE_CREATURE_HP_SCALING, false);
  // 일반 모드 해산물 체력 배율도 임시로 키즈와 같은 1배(예전 1.15). 대왕 박하지는 1.15배 유지.
  assert.deepEqual([MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER, MUDFLAT_NORMAL_BOSS_HP_MULTIPLIER], [1, 1.15]);
  assert.deepEqual([1, 3, 5, 8, 9].map((stage) => mudflatStageStats(stage).creatureHpMultiplier), [1, 1, 1, 1, 1]);
  assert.deepEqual([1, 2, 3, 8, 9].map((stage) => Math.round(mudflatStageCreatureHpScale(stage) * 100) / 100), [1, 1.16, 1.32, 2.36, 2.52]);
  assert.deepEqual([3, 8].map((stage) => mudflatStageStats(stage).bossHpMultiplier), [mudflatStageCreatureHpScale(3), mudflatStageCreatureHpScale(8)]);
  assert.ok(mudflatStageStats(3).spawnIntervalMultiplier < mudflatStageStats(2).spawnIntervalMultiplier);
  assert.equal(MUDFLAT_REGULAR_STAGES.length, 8);
  assert.deepEqual(MUDFLAT_REGULAR_STAGES.map((stage) => stage.name), ["초입 갯벌", "차오르는 물골", "바위 갯벌", "어두운 갯벌", "깊은 펄", "거센 갯벌", "대조기 갯벌", "마지막 물때"]);
  assert.ok(mudflatStageProfile(5).modifiers.includes("개불 숨구멍"));
  assert.equal(mudflatStageProfile(4).darkness, .78);
  assert.equal(mudflatStageProfile(8).finalBoss, true);
  assert.equal(mudflatStageProfile(9).name, "끝없는 물때");
  assert.ok(mudflatStageProfile(9).modifiers.length >= 3);
  assert.deepEqual(mudflatStageProfile(11), mudflatStageProfile(11), "endless combinations must remain deterministic after reload");
  assert.ok(mudflatStageEmptySeafoodHazard(20, 5).damagePerSecond > mudflatStageEmptySeafoodHazard(20, 1).damagePerSecond);
  assert.equal(typeof mudflatInWaterChannel(0, 0, 2), "boolean");
  assert.equal(mudflatEndlessObjectiveResult({ objective: { id: "rocks", label: "돌 3개", target: 3, bonus: 50 } }, { rocksFlipped: 3 }).bonus, 50);
  // 보조 목표 진행률: HUD 카운터와 정산이 같은 판정을 공유한다.
  assert.equal(mudflatEndlessObjectiveProgress(mudflatStageProfile(3), { caught: 999 }), null);
  const rocksGoal = { objective: { id: "rocks", label: "돌 9개 뒤집기", target: 9, bonus: 50 } };
  assert.deepEqual(mudflatEndlessObjectiveProgress(rocksGoal, { rocksFlipped: 4 }), { id: "rocks", label: "돌 9개 뒤집기", current: 4, target: 9, ratio: 4 / 9, complete: false, text: "돌 4 / 9" });
  assert.equal(mudflatEndlessObjectiveProgress(rocksGoal, { rocksFlipped: 12 }).text, "돌 9 / 9");
  assert.equal(mudflatEndlessObjectiveProgress(rocksGoal, { rocksFlipped: 12 }).ratio, 1);
  const catchGoal = { objective: { id: "catch", label: "해산물 120마리 채집", target: 120, bonus: 50 } };
  assert.equal(mudflatEndlessObjectiveProgress(catchGoal, { caught: 45 }).text, "채집 45 / 120");
  assert.equal(mudflatEndlessObjectiveProgress(catchGoal, { caught: 45 }).complete, false);
  assert.equal(mudflatEndlessObjectiveResult(catchGoal, { caught: 120 }).bonus, 50);
  const healthGoal = { objective: { id: "health", label: "체력 50% 이상으로 귀환", target: .5, bonus: 50 } };
  const healthProgress = mudflatEndlessObjectiveProgress(healthGoal, { hp: 36, maxHp: 100 });
  assert.equal(healthProgress.text, "체력 36% / 50%");
  assert.equal(healthProgress.complete, false);
  assert.equal(healthProgress.ratio, .72);
  assert.equal(mudflatEndlessObjectiveProgress(healthGoal, { hp: 72, maxHp: 100 }).complete, true);
  assert.equal(mudflatEndlessObjectiveResult(healthGoal, { hp: 72, maxHp: 100 }).bonus, 50);
  for (const stage of [9, 10, 11, 12]) {
    const progress = mudflatEndlessObjectiveProgress(mudflatStageProfile(stage), { caught: 0, rocksFlipped: 0, hp: 100, maxHp: 100 });
    assert.equal(progress.label, mudflatStageProfile(stage).objective.label);
    assert.ok(progress.text.length <= 18, "HUD 카운터 문구는 한 줄에 들어가야 한다");
  }
  assert.ok(mudflatFinalScore({ catchScore: 1000, caught: 50, elapsed: 240, bossCaught: true }) > 4000);

  const source = await readMudflatSourceBundle();
  const engineSource = await readFile(new URL("../app/mudflat-survivor-engine.js", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");
  const defeatPng = await readFile(new URL("../public/mudflat-illustrations/defeat-gatherer.png", import.meta.url));
  const defeatWebp = await readFile(new URL("../public/mudflat-illustrations/defeat-gatherer.webp", import.meta.url));
  assert.match(source, /event\.clientX - joystick\.originX/);
  assert.match(source, /const \[mode, setMode\] = useState<GameMode>\("normal"\)/);
  assert.match(source, /const defaultCharacterId = \(mode: GameMode\) => mode === "normal" \? "beginner" : "digger";/);
  assert.match(source, /const \[characterId, setCharacterId\] = useState\(defaultCharacterId\("normal"\)\)/);
  assert.doesNotMatch(source, /localStorage\.(?:getItem|setItem)\(LAST_MODE_KEY/);
  assert.match(source, /setMode\("normal"\); setCharacterId\("beginner"\)/);
  assert.match(source, /setMode\("kids"\); setCharacterId\(\(current\) => CHARACTERS\.some/);
  assert.match(source, /const reset = \(\) => \{[\s\S]*?setMode\("normal"\); setCharacterId\(defaultCharacterId\("normal"\)\); setHud\(\{ \.\.\.emptyHud, mode: "normal" \}\)/);
  assert.match(source, /const LUMI_HOLD_MS = 3_000;/);
  assert.match(source, /setCharacterId\(LUMI_CHARACTER\.id\)/);
  assert.match(source, /onPointerDown=\{isLumi \? startLumiPointerHold : undefined\}/);
  assert.doesNotMatch(source, /3초 길게 눌러 선택|초 더 누르기|lumiHoldProgress/);
  assert.match(source, /<em>\{isLumi \? "준비중" : item\.startLabel\}<\/em>/);
  assert.match(source, /event\.clientY - joystick\.originY/);
  assert.match(source, /onPointerCancel=\{pointerEnd\}/);
  assert.match(source, /onLostPointerCapture=\{pointerEnd\}/);
  assert.match(source, /const resetMovementInput = useCallback/);
  assert.match(source, /joystickRef\.current = \{ pointerId: -1, originX: 0, originY: 0, x: 0, y: 0 \}/);
  assert.match(source, /keysRef\.current\.clear\(\)/);
  assert.match(source, /const resume = \(\) => \{ const runtime = runtimeRef\.current; if \(!runtime\) return; resetMovementInput\(\); runtime\.paused = false/);
  assert.match(source, /window\.localStorage\.removeItem\(CAMPAIGN_KEY\);/);
  assert.match(source, /setSavedCampaign\(null\);/);
  assert.match(source, /EXPEDITION ENDED/);
  assert.match(source, /const MUDFLAT_DEFEAT_ART_SRC = "\/mudflat-illustrations\/defeat-gatherer\.webp"/);
  assert.match(source, /image\.src = MUDFLAT_DEFEAT_ART_SRC/);
  assert.match(source, /requestIdleCallback\(preloadDefeatArt/);
  assert.match(source, /className="ms-defeat-art" src=\{MUDFLAT_DEFEAT_ART_SRC\} width=\{MUDFLAT_DEFEAT_ART_WIDTH\} height=\{MUDFLAT_DEFEAT_ART_HEIGHT\} decoding="async"/);
  assert.ok(defeatWebp.length < defeatPng.length / 4, "defeat art WebP should be much lighter while the PNG original remains available");
  assert.match(source, /onClick=\{reset\}>메인 화면으로/);
  assert.match(source, /onRetry=\{retryFromCheckpoint\} onSecretRetry=\{retryFromCheckpoint\}/);
  assert.match(source, /hud\.stage === 9 \? "끝없는 물때 구조 재도전" : `\$\{hud\.stage\}단계 구조 재도전`/);
  assert.doesNotMatch(source, /onClick=\{\(\) => setScreen\("camp"\)\}>정비소에서 재도전/);
  assert.doesNotMatch(source, /virtual-joystick|joystick-knob|joystick-base/);
  assert.match(source, /totalScore: number;\s*lastBossCaught: boolean/);
  assert.match(source, /lastBossCaught: runtime\.bossCaught/);
  assert.match(source, /단계에서 잡은 \$\{settlement\.catchCount\}마리를 판매해서 \$\{autoSale\.value\}코인을 얻었습니다/);
  assert.match(source, /<small>대왕 박하지<\/small><b>\{campaign\.lastBossCaught \? "포획" : "미포획"\}<\/b>/);
  assert.match(source, /className="ms-camp-skill-levels" aria-label="채집기술 레벨"/);
  assert.match(source, /<h3>채집기술<\/h3>/);
  assert.match(source, /GENERAL_SKILL_LABELS\[skill\.id\] \?\? skill\.name/);
  assert.match(source, /`선택 기술 \$\{normalSkills\.length\} \/ 6 · 집게와 호미질은 기본 기술입니다\.`/);
  assert.match(source, /className="ms-skill-slots">기본 기술 이외에 6개의 채집 기술을 활성화할 수 있습니다\. 가득 차면 하나를 보관하고 바꿉니다\./);
  assert.match(styles, /\.ms-camp-skill-levels button\.is-inactive\{/);
  assert.match(styles, /\.ms-camp-skill-levels :is\(span,button\)\.is-tagged\{padding-top:27px\}/);
  assert.doesNotMatch(source, /선택하는 동안 갯벌의 시간은 멈춥니다/);
  assert.match(styles, /\.ms-camp-skill-levels\{/);
  assert.match(styles, /\.ms-camp-skill-levels span\.is-empty/);
  assert.match(styles, /\.ms-layer button:not\(:disabled\)\{-webkit-tap-highlight-color:transparent;touch-action:manipulation/);
  assert.match(styles, /\.ms-defeat-art\{display:block;width:min\(310px,76vw\);height:auto;aspect-ratio:980\/404;object-fit:contain;margin:0 auto 16px;/);
  assert.match(styles, /\.ms-result\.defeat \.ms-result-grid\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(styles, /@media\(max-width:600px\)[^{]*\{[\s\S]*?\.ms-result\.defeat \.ms-result-grid\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.ms-layer section>div button:not\(:disabled\):active\{transform:translateY\(1px\) scale\(\.982\)/);
  assert.match(styles, /\.ms-layer\.pause \.ms-primary:not\(:disabled\):active/);
  assert.match(source, /function drawMudflat\(/);
  assert.match(source, /function traceMudflatSurfacePatch\(/);
  assert.match(source, /function drawMudflatWetPatch\(/);
  assert.match(source, /function drawMudflatStickyStreak\(/);
  assert.match(source, /function drawMudflatMicroDetails\(/);
  assert.match(source, /drawMudflatMicroDetails\(context, screenX, screenY, worldX, worldY, hash\)/);
  assert.match(source, /rgba\(134,157,143,\$\{\.2 \+ tide \* \.1\}\)/);
  assert.doesNotMatch(source, /rgba\(111,174,170,\$\{\.27 \+ tide \* \.12\}\)/);
  assert.doesNotMatch(source, /context\.ellipse\(0, 0, 67 \+ hash \* 28, 25 \+ hash \* 17/);
  assert.match(source, /function drawCreatureSprite\(/);
  assert.match(source, /const DIRECTIONAL_SEAFOOD_TYPES = new Set\(\["pufferfish", "whelk", "fist-whelk", "golbaengi", "shrimp", "large-shrimp"\]\)/);
  assert.match(source, /function creatureSpriteHorizontalScale\(creature: Creature\)/);
  assert.match(source, /const artworkFacesRight = creature\.type !== "large-shrimp" && creature\.type !== "shrimp"/);
  assert.match(source, /const smallShrimpTone = creature\.type === "shrimp" \? "sepia\(\.24\) saturate\(\.55\) hue-rotate\(336deg\) brightness\(1\.14\) contrast\(\.92\)" : "none"/);
  assert.match(source, /context\.scale\(creatureSpriteHorizontalScale\(creature\), 1\)/);
  assert.match(source, /const previousX = creature\.x/);
  assert.match(source, /creature\.facing = creature\.x > previousX \? 1 : -1/);
  assert.match(source, /const sprite = creature\.sprite && !creature\.boss \? sprites\.get\(creature\.type\) : undefined/);
  assert.match(source, /mudflatBossPulse\(elapsed, creature\.phase\)/);
  assert.match(source, /let spawnPoint = \{ x: runtime\.player\.x \+ Math\.cos\(angle\) \* distance, y: runtime\.player\.y \+ Math\.sin\(angle\) \* distance \};/);
  assert.match(source, /isInsideBaseCamp\(spawnPoint, runtime\.baseCamp, runtime\.stage, template\.size \+ 12\)/);
  assert.match(source, /id: sequenceRef\.current\+\+, type: template\.id, x: spawnPoint\.x/);
  assert.match(source, /const revealRockCreature = \(rock: Rock, finding:[\s\S]*?id: sequenceRef\.current\+\+,\s*type: template\.id,/);
  assert.match(source, /function drawGatherer\(/);
  assert.match(source, /function drawExperiencePickup\(context: CanvasRenderingContext2D, pickup: Pickup, elapsed: number\)/);
  assert.match(source, /if \(pickup\.xp <= 5\)/);
  assert.match(source, /pickup\.xp === 1\) drawDot\(0, 0\)/);
  assert.match(source, /pickup\.xp === 2\) \{ drawDot\(0, -4\); drawDot\(0, 4\); \}/);
  assert.match(source, /pickup\.xp === 3\) \{ drawDot\(0, -5\); drawDot\(-4, 3\); drawDot\(4, 3\); \}/);
  assert.match(source, /pickup\.xp === 4\) \{ drawDot\(-4, -4\); drawDot\(4, -4\); drawDot\(-4, 4\); drawDot\(4, 4\); \}/);
  assert.match(source, /else \{ drawDot\(0, 0, 5\.25\); \}/);
  assert.match(source, /else if \(pickup\.xp <= 10\)/);
  assert.match(source, /else if \(pickup\.xp <= 20\)/);
  assert.match(source, /else if \(pickup\.xp <= 30\)/);
  assert.match(source, /const glint = \.45 \+ \.55/);
  assert.match(source, /function drawRotatingTongs\(/);
  assert.match(source, /function drawHarpoonSprite\(/);
  assert.match(source, /function drawRockHookBar\(/);
  assert.match(source, /function drawRock\(context:[\s\S]*?const shake =[\s\S]*?const liftProgress =/);
  assert.match(source, /context\.fillText\(`돌뒤집기 \$\{Math\.ceil\(progress \* 100\)\}%`/);
  assert.match(source, /const ACTION_PROGRESS_RING_RADIUS = 18/);
  assert.ok((source.match(/context\.arc\(0, 0, ACTION_PROGRESS_RING_RADIUS/g) ?? []).length >= 4);
  assert.match(source, /rockId: target\.id[\s\S]*?life: stats\.processingTime, maxLife: stats\.processingTime/);
  assert.match(source, /runtime\.rockFlipEffect && runtime\.rockFlipEffect\.life <= 0[\s\S]*?mudflatRockCreatureForRoll\(runtimeRandom\(runtime\), runtime\.levels\.rocker \?\? 1\)/);
  assert.match(source, /const stillInRange = target &&[\s\S]*?runtime\.rockFlipEffect = null;[\s\S]*?runtime\.rockTurnClock = mudflatRockTurnerStats\(runtime\.levels\.rocker \?\? 1\)\.cooldown/);
  assert.match(source, /if \(runtime\.rockFlipEffect && runtime\.rockFlipEffect\.life <= 0\)[\s\S]*?runtime\.rockFlipEffect = null;\s*runtime\.rockTurnClock = mudflatRockTurnerStats\(runtime\.levels\.rocker \?\? 1\)\.cooldown;/);
  assert.doesNotMatch(source, /text: "빈 돌"/);
  assert.match(source, /mudflatPufferMovementForAge\(creature\.age\)/);
  assert.match(source, /\["whelk", "fist-whelk", "golbaengi"\]\.includes\(creature\.type\) \? mudflatShellMovementSpeed\(speed\)/);
  assert.match(source, /creature\.age \+= dt/);
  assert.match(source, /activeMovement === "oval"/);
  assert.match(source, /const retreatSpeed = travelSpeed \* \.62/);
  assert.match(source, /const orbitSpeed = travelSpeed \* \.34/);
  assert.match(source, /creature\.type === "pufferfish"/);
  assert.match(source, /speed: finding\.type === "pufferfish" \? template\.speed/);
  assert.match(source, /mudflatPufferBleedOnContact/);
  assert.match(source, /mudflatPufferBleedStep/);
  assert.match(source, /creature\.type === "pufferfish" \|\| creature\.type === "king-crab"/);
  assert.match(source, /damagePlayer\(mudflatBleedDamage\(runtime\.player\.maxHp\)/);
  assert.match(source, /mudflatCatchCapacity\(runtime\.equipment\.cooler \?\? 0\)/);
  assert.match(source, /const CATCH_FULL_MESSAGE = "더 담을 수가 없어\. 다음에는 큰 통을 가져와야겠다\."/);
  assert.match(source, /runtime\.catchFullNoticeClock = 15/);
  assert.match(source, /A full container prevents selling the catch, not learning from it\./);
  assert.match(source, /mudflatElectricStats\(electricLevel\)/);
  assert.match(source, /const tide = mudflatTideStats\(runtime\.elapsed, runtime\.player\.maxHp\);/);
  assert.match(source, /const deepMudSlow = deepMud\.strength > 0 \?/);
  assert.match(source, /const stuckSlow = runtime\.deepMudLock > 0 \?/);
  assert.match(source, /const speed = \(tide\.active \? runtime\.player\.speed \* tide\.speedMultiplier : regularSpeed\) \* deepMudSlow \* stuckSlow;/);
  assert.match(source, /damagePlayer\(tide\.damagePerSecond, "#73d4ea", "밀물 귀환 실패", false\);/);
  assert.match(source, /TIDE_RETURN_MESSAGE = "물이 가득찼어\. 빨리 복귀해야해!"/);
  assert.match(source, /runtime\.tideMessageClock \+= MUDFLAT_TIDE_MESSAGE_INTERVAL;/);
  assert.match(source, /const BASE_CAMP_STAGE_ONE_WIDTH_MULTIPLIER = 5;/);
  assert.match(source, /function baseCampDimensions\(stage: number\)/);
  assert.match(source, /function keepCreatureOutsideBaseCamp\(creature: Creature, baseCamp: Point, stage: number\)/);
  assert.match(source, /const inBaseCamp = runtime\.baseCampGuideShown && isInsideBaseCamp\(runtime\.player, runtime\.baseCamp, runtime\.stage\);/);
  assert.match(source, /keepCreatureOutsideBaseCamp\(creature, runtime\.baseCamp, runtime\.stage\);/);
  assert.match(source, /if \(tutorialActiveAtFrame \|\| inBaseCamp \|\| hasVisibleSeafood\)/);
  assert.match(source, /if \(tide\.active && inBaseCamp\) \{ completeStage\(runtime\); return; \}/);
  assert.match(source, /drawBaseCampDirectionGuide\(context, width, height, runtime\.player, runtime\.baseCamp, returnTide\.active\)/);
  assert.match(source, /const radius = Math\.max\(98, Math\.min\(152, Math\.min\(width, height\) \* \.26\)\)/);
  assert.match(source, /context\.fillText\(`\$\{tideActive \? "귀환 방향" : "캠프 방향"\} · \$\{Math\.round\(distance \/ 10\)\}m`/);
  assert.equal(MUDFLAT_TIDE_FILL_SECONDS, 1);
  assert.match(source, /const returnTideFill = returnTide\.active \? returnTideFillProgress\(runtime\.elapsed\) : 0;/);
  assert.match(source, /const waterFill = returnTide\.active \? returnTideFill : stageTide\.fill;/);
  assert.match(source, /const waterHeight = height \* waterFill;/);
  assert.match(source, /context\.rect\(0, waterTop, width, waterHeight\); context\.clip\(\);/);
  assert.match(source, /context\.globalAlpha = waterFill/);
  assert.match(source, /const tideCycle = stageTide\.impactCycle;/);
  assert.doesNotMatch(source, /tidePhase \/ 7|runtime\.tideFlash = \.7/);
  assert.doesNotMatch(source, /else if \(runtime\.elapsed >= MUDFLAT_RUN_SECONDS\) completeStage\(runtime\)/);
  assert.match(source, /const reach = electric\.reach;/);
  assert.match(source, /const reach = mudflatElectricStats\(runtime\.levels\.electric \?\? 0\)\.reach;/);
  assert.match(source, /runtime\.player\.hp > 50/);
  assert.match(source, /runtime\.selfShockClock = electric\.selfInterval/);
  assert.match(source, /selfShockNotified: false/);
  assert.match(source, /악 찌릿찌릿해, 전기를 계속 쓸 수는 없겠네\./);
  assert.match(source, /악 찌릿찌릿해!/);
  assert.match(source, /hasSelfShockMessage \? 1 : 3, hasSelfShockMessage \? \.7 : 1/);
  assert.match(source, /runtime\.playerMessageOpacity/);
  assert.match(source, /체력이 부족해서 지금은 전기 스파크를 못 쓰겠어\./);
  assert.match(source, /runtime\.electricStopNotified = false/);
  assert.match(source, /context\.globalCompositeOperation = "lighter"/);
  assert.match(source, /const cloud = context\.createRadialGradient/);
  assert.match(source, /for \(let bolt = 0; bolt < 10; bolt \+= 1\)/);
  assert.match(source, /mudflatCastNetStats\(castNetLevel\)/);
  assert.match(source, /const creatureRevealStrength = \(creature: Creature\) =>/);
  assert.match(source, /const isCreatureRevealed = \(creature: Creature\)/);
  assert.match(source, /mudflatHeadlampEncounterLimit\(headlampLevel\)/);
  assert.match(source, /runtime\.headlampSpawnClock = Math\.max\(runtime\.headlampSpawnClock, 4\.8\)/);
  assert.match(source, /const headlampRetentionDistance = Math\.max\(Math\.hypot\(width, height\) \* 1\.15/);
  assert.match(source, /findCastNetTarget\(\{/);
  assert.match(source, /createCastNet\(sequenceRef.current\+\+, runtime.player, target, castNet, toolPower\)/);
  assert.match(source, /drawCastNetThrow\(context, screenPoint\(\{ x: castNet\.originX, y: castNet\.originY \}\), screenPoint\(castNet\), castNet\)/);
  assert.doesNotMatch(source, /mudflatCastNetTarget/);
  assert.match(source, /신기술을 알게되었다\./);
  assert.match(source, /runtime\.bleedSeconds = 0; runtime\.bleedTickClock = 1/);
  assert.match(source, /hasVisibleSeafood[\s\S]*?runtime\.emptySeafoodSeconds = 0[\s\S]*?runtime\.emptySeafoodDamageClock = 0/);
  assert.match(source, /runtime\.player\.hp = Math\.max\(0, runtime\.player\.hp - emptyHazard\.damagePerSecond\)/);
  assert.match(source, /const emptyHazard = mudflatStageEmptySeafoodHazard\(runtime\.emptySeafoodSeconds, runtime\.stage\)/);
  assert.match(source, /stageProfile\.waterChannels && mudflatInWaterChannel/);
  assert.match(source, /incomingTideSlow/);
  assert.match(source, /const channels = mudflatWaterChannelLanes\(player\.x - width \/ 2, player\.x \+ width \/ 2, profile\.stage\)/);
  assert.match(source, /const worldX = mudflatWaterChannelCenterX\(worldY, profile\.stage, channel\)/);
  assert.match(source, /function drawWaterChannelArrows\(/);
  assert.match(source, /stageProfile\.waterChannels && tideSurge > 0/);
  assert.match(source, /lastHillCycle: number; safeZoneTransition: number/);
  assert.match(source, /if \(afterTide && hillCycle > runtime\.lastHillCycle && \(!coop \|\| coop\.isAuthority\(\)\)\)/);
  assert.match(source, /runtime\.safeZone = nextHillPosition\(/);
  assert.match(source, /function drawHillDirectionGuide\(/);
  assert.match(source, /돌발 물살 접근 · \$\{Math\.max\(1, Math\.ceil\(warning\)\)\}초/);
  assert.doesNotMatch(source, /runtime\.safeZone\.x \+= \(targetX - runtime\.safeZone\.x\)/);
  assert.doesNotMatch(source, /elapsed \* 36 \+ channel/);
  assert.match(source, /stageProfile\.fallingRocks/);
  assert.match(source, /function mudflatStageHazardNotes\(profile: StageProfile\)/);
  assert.match(source, /const MOSQUITO_REPELLENT_KEY = "mosquitoRepellent"/);
  assert.match(source, /const MOSQUITO_REPELLENT_PRICE = 100/);
  assert.match(source, /const MOSQUITO_DAMAGE = 6/);
  assert.match(source, /const MOSQUITO_LOW_HP_THRESHOLD = 10/);
  assert.match(source, /모기떼 · 판 진입 \$\{chance\}% · 발생 시점마다 \$\{chance\}% · 피해 \$\{MOSQUITO_DAMAGE\}, 체력 \$\{MOSQUITO_LOW_HP_THRESHOLD\} 미만은 피해 없음/);
  assert.match(source, /showPlayerMessage\("해충기피제 덕분에 모기떼를 피했다\.", 2\.2\)/);
  assert.match(source, /runtime\.player\.hp < MOSQUITO_LOW_HP_THRESHOLD/);
  assert.match(source, /showPlayerMessage\("모기떼가 성가시게 구네\.", 2\.2\)/);
  assert.match(source, /damagePlayer\(MOSQUITO_DAMAGE, "#d69d68", "모기떼 피해", false\)/);
  assert.match(source, /showPlayerMessage\("모기떼에 물렸다!", 2\.2\)/);
  assert.match(source, /mosquitoClock: 10/);
  assert.match(source, /mosquitoRunEnabled: mudflatMosquitoRunEnabled\(campaign\.stage, mosquitoRoll\)/);
  assert.match(source, /if \(!tutorialActiveAtFrame && runtime\.mosquitoRunEnabled\)/);
  assert.match(source, /mudflatMosquitoAppears\(runtime\.stage, runtime\.mosquitoRunEnabled, runtimeRandom\(runtime\)\)/);
  assert.doesNotMatch(source, /stageProfile\.mosquitoes/);
  assert.doesNotMatch(source, /nextProfile\.mosquitoes/);
  assert.doesNotMatch(source, /mosquitoRepellentAvailable/);
  assert.match(source, /function withoutMosquitoRepellent\(equipment: CountMap\)/);
  assert.match(source, /equipment: withoutMosquitoRepellent\(runtime\.equipment\)/);
  assert.match(source, /mosquitoRepellent: \(runtime\.equipment\[MOSQUITO_REPELLENT_KEY\] \?\? 0\) > 0/);
  assert.match(source, /const buyMosquitoRepellent = \(\) =>/);
  assert.match(source, /해충기피제 구매 완료 · 다음 갯벌에서 모기떼 피해를 1회 대비합니다\./);
  assert.match(source, /<b>해충기피제<\/b>/);
  assert.match(source, /언제 나타날지 모를 모기떼에 대비합니다\. 다음 갯벌 1회 동안 피해를 막습니다\./);
  assert.match(source, /<small>해충기피제<\/small><b>\{hud\.mosquitoRepellent \? "사용 중" : "없음"\}<\/b>/);
  assert.doesNotMatch(source, /거센 파도 · 16~24초마다 체력 피해/);
  assert.doesNotMatch(source, /거센 파도가 체력을 깎았다!/);
  assert.match(engineSource, /거센 바람 사이로/);
  assert.match(engineSource, /잦은 돌발 물살을 피해/);
  assert.match(engineSource, /name: "거센 돌풍"/);
  assert.match(source, /function mudflatHiddenRockStage\(stage: number\)/);
  assert.match(source, /return stage === 3 \|\| stage === 4/);
  assert.match(source, /hiddenRockClock: mudflatHiddenRockStage\(campaign\.stage\) \? \.5 : 0/);
  assert.match(source, /runtime\.mode === "normal" && mudflatHiddenRockStage\(runtime\.stage\)/);
  assert.match(source, /if \(runtime\.elapsed < \.08 && runtime\.rocks\.length === 0\) for \(let index = 0; index < 12; index \+= 1\) spawnRock\(width, height\)/);
  assert.match(source, /if \(runtime\.rockSpawnClock <= 0 && runtime\.rocks\.length < stageStats\.rockLimit\)/);
  assert.doesNotMatch(source, /!mudflatHiddenRockStage\(runtime\.stage\) && runtime\.(?:elapsed|rockSpawnClock)/);
  assert.match(source, /stageProfile\.safeZone/);
  assert.match(engineSource, /밝은 언덕배기로 피하세요/);
  assert.match(source, /돌발 물살에 휩쓸렸다! 밝은 언덕배기로!/);
  assert.match(source, /언덕배기에서 돌발 물살을 피했다\./);
  assert.match(source, /언덕배기 · 돌발 물살 대피처/);
  assert.match(engineSource, /name: "거센 돌발 물살"/);
  assert.doesNotMatch(engineSource, /주기적 밀물|빠른 밀물|급한 밀물/);
  assert.match(source, /return `밀물 /);
  assert.match(source, /밀물 속 귀환/);
  assert.match(source, /rgba\(239,241,242,\.97\)/);
  assert.doesNotMatch(source, /모래톱/);
  assert.match(source, /stageProfile\.darkness/);
  assert.match(source, /mudflatHeadlampDiscoveryRange\(runtime\.equipment\.headlamp \?\? 0\)/);
  assert.match(source, /const lightMargin = template\.requiresHeadlamp \? headlampRange \+ 96 : 0/);
  assert.match(source, /const DARK_STAGE_VISIBLE_DIAMETER_RATIO = 2 \/ 3/);
  assert.match(source, /const DARK_STAGE_HIDDEN_COLOR = "#03080f"/);
  assert.match(source, /const HEADLAMP_MIN_CONE_HALF_ANGLE = Math\.PI \/ 18/);
  assert.match(source, /const HEADLAMP_MAX_CONE_HALF_ANGLE = Math\.PI \/ 4/);
  assert.match(source, /const HEADLAMP_MAX_VISUAL_RANGE = 155/);
  assert.match(source, /function mudflatHeadlampVisualRange\(level: number\)/);
  assert.match(source, /function mudflatHeadlampConeHalfAngle\(level: number\)/);
  assert.match(source, /function mudflatHeadlampConeAlpha\(level: number, inner: boolean\)/);
  assert.match(source, /function drawMudflatDarkness\(/);
  assert.match(source, /height \* DARK_STAGE_VISIBLE_DIAMETER_RATIO \/ 2/);
  assert.match(source, /document\.createElement\("canvas"\)/);
  assert.match(source, /overlayContext\.globalCompositeOperation = "destination-out"/);
  assert.match(source, /overlayContext\.fillStyle = DARK_STAGE_HIDDEN_COLOR/);
  assert.match(source, /context\.drawImage\(overlay, 0, 0, width, height\)/);
  assert.match(source, /fillSightCone\(halfAngle, mudflatHeadlampConeAlpha\(headlampLevel, false\), visualRange\)/);
  assert.match(source, /fillSightCone\(halfAngle \* \.72, mudflatHeadlampConeAlpha\(headlampLevel, true\), visualRange\)/);
  assert.match(source, /drawMudflatDarkness\(context, width, height, stageProfile\.darkness, mudflatHeadlampDiscoveryRange\(runtime\.equipment\.headlamp \?\? 0\), runtime\.player\.facing, runtime\.equipment\.headlamp \?\? 0\)/);
  assert.doesNotMatch(source, /fillSightCone\(HEADLAMP_CONE_HALF_ANGLE, \.48\)/);
  assert.doesNotMatch(source, /const radius = headlamp \? 215 : 112/);
  assert.doesNotMatch(source, /해산물 무리가 몰려옵니다/);
  assert.match(source, /정규 원정을 완주해 끝없는 물때가 열렸습니다/);
  assert.match(source, /context\.fillText\(emptyHazard\.message, width \/ 2, height \/ 2 - 69\)/);
  assert.match(source, /drawRockHookBar\(context, \{ x: width \/ 2, y: height \/ 2 \}, point, runtime\.rockFlipEffect\)/);
  assert.doesNotMatch(source, /rockFlipEffect\.originX|rockFlipEffect\.originY/);
  assert.match(source, /function drawDipNetSlam\(/);
  assert.match(source, /runtime\.netSlams\.push/);
  assert.match(source, /progress >= \.54/);
  assert.match(source, /function isInsideDipNetArea\(/);
  assert.match(source, /isInsideDipNetArea\(creature, netSlam\)/);
  assert.match(source, /const gripLength = 24/);
  assert.match(source, /const DAMAGE_TEXT_COLOR = "#ffd29a"/);
  assert.match(source, /const damageCreature = \(creature: Creature, damage: number, hitFlash = \.12\)/);
  assert.match(source, /text: damageText/);
  assert.match(source, /color: DAMAGE_TEXT_COLOR/);
  assert.match(source, /const playerDamage = baseDamage \+ stageStats\.contactDamageBonus/);
  assert.match(source, /kind: "playerDamage"/);
  assert.match(source, /const PLAYER_DAMAGE_TEXT_COLOR = "#ff695f"/);
  assert.match(source, /function isInsideDipNetArea\(/);
  assert.match(source, /const rerollUpgradeChoices/);
  assert.match(source, /최대 체력 20%/);
  assert.match(styles, /\.ms-layer \.ms-reroll\{width:fit-content;max-width:100%;min-height:62px/);
  assert.match(styles, /content:"채집기술 새로고침"/);
  assert.match(styles, /content:"- 최대 체력의 20% 사용"/);
  assert.match(source, /GENERAL_SKILL_ORDER/);
  assert.match(source, /MUDFLAT_FIXED_GENERAL_SKILL_IDS/);
  assert.match(source, /선택 기술 \$\{normalSkills\.length\} \/ 6/);
  assert.match(source, /className="ms-base-tools"/);
  assert.match(source, /basket: "담기"/);
  assert.match(source, /<b>채집 \{hud\.caught\}<\/b><span>\(최대 \{hud\.catchCapacity\}\)<\/span>/);
  assert.doesNotMatch(source, /<small>한 바구니<\/small>/);
  assert.match(styles, /\.ms-base-tools\{position:absolute;z-index:4;left:14px;top:auto;bottom:10px/);
  assert.match(styles, /\.ms-caught\{z-index:4;right:14px;top:auto;bottom:10px/);
  assert.match(source, /className="ms-skill-detail"/);
  // 보조 목표는 별도 카드로 게임 화면을 가리지 않고 HUD 카드 안의 세 번째 줄로 표시한다.
  assert.doesNotMatch(source, /className="ms-stage-objective"/);
  assert.doesNotMatch(styles, /\.ms-stage-objective/);
  assert.match(source, /mudflatEndlessObjectiveProgress\(activeStageProfile, \{ caught: hud\.caught, rocksFlipped: hud\.rocksFlipped, hp: hud\.hp, maxHp: hud\.maxHp \}\)/);
  assert.match(source, /<\/div>\{activeObjectiveProgress && <div className="goal" data-complete=\{activeObjectiveProgress\.complete \|\| undefined\} role="status"[^\n]*?<span>목표<\/span><i><b style=\{\{ width: `\$\{Math\.round\(activeObjectiveProgress\.ratio \* 100\)\}%` \}\} \/><\/i><em>\{activeObjectiveProgress\.text\}<\/em><\/div>\}<\/div>/);
  assert.match(source, /rocksFlipped: runtime\.rocksFlipped,\n/);
  assert.match(styles, /\.ms-hud-bars \.goal i b\{background:linear-gradient\(90deg,#d99a2b,#f6cf6a\)/);
  assert.match(styles, /\.ms-hud-bars \.goal\[data-complete\] i b\{/);
  assert.match(source, /onClick=\{\(\) => setSelectedSkillId\(skill\.id\)\}/);
  assert.match(styles, /\.ms-skill-detail\{position:fixed/);
  assert.doesNotMatch(source, /damageCreature\([^\n]+#[0-9a-fA-F]{6}/);
  assert.doesNotMatch(source, /text: `\+\$\{item\.score\}`/);
  assert.match(source, /runtime\.harpoons/);
  assert.match(source, /hitIds: new Set<number>\(\)/);
  assert.doesNotMatch(source, /function drawRockSkewer\(/);
  assert.match(source, /activeMovement === "wander"/);
  assert.match(source, /activeMovement === "flee"/);
  assert.doesNotMatch(source, /stats\.xpChance/);
  assert.match(source, /CATCH SUMMARY/);
  assert.match(source, /ms-camp-auto-sale/);
  assert.match(source, /className="ms-departure-status" aria-label="현재 원정 상태"/);
  assert.match(source, /new ResizeObserver\(updateSpace\)/);
  assert.match(source, /--ms-departure-space/);
  // 소쿠리의 달인: 보석 집계, 흡입, 방어 경로. 모기떼·전기 자기 피해·밀물·출혈은 막지 않는다.
  assert.match(source, /gemsCollected: Math\.max\(0, Math\.floor\(campaign\.gemsCollected \?\? 0\)\), digsCompleted: Math\.max\(0, Math\.floor\(campaign\.digsCompleted \?\? 0\)\), lateRockFlips: Math\.max\(0, Math\.floor\(campaign\.lateRockFlips \?\? 0\)\), hitByCrab: campaign\.hitByCrab === true, hitByShrimp: campaign\.hitByShrimp === true, hitByRock: campaign\.hitByRock === true, hitByTide: campaign\.hitByTide === true, hitByMosquito: campaign\.hitByMosquito === true, hitByPufferfish: campaign\.hitByPufferfish === true, rockLiftClock: 3, rockLiftEffect: 0, smashClock: 0, smashEffect: 0, smashAngle: 0, smashCastId: 0, fireballClock: 0, fireballQueue: 0, fireballSpacingClock: 0, flameBurstClock: 0, frostTrailClock: 0, frostTickClock: 0, frostWaveClock: 0, chainLightningClock: 0, thunderboltClock: 0, guardBasketPullClock: 0, guardBasketCharges: 1/);
  assert.match(source, /lastBossCaught: runtime\.bossCaught, gemsCollected: runtime\.gemsCollected,/);
  assert.match(source, /if \(gained > 0\) \{\s*runtime\.gemsCollected \+= 1;/);
  assert.match(source, /runtime\.gemsCollected === MUDFLAT_GUARD_BASKET_UNLOCK_GEMS\) runtime\.discoveryMessageLife = 3/);
  assert.match(source, /startExperiencePull\(pickup, runtime\.player\)\) pulled \+= 1/);
  assert.match(source, /const tryGuardBasketBlock = \(reason: string\) => \{/);
  assert.match(source, /runtime\.playerMessage = "소쿠리로 막아냈다!";/);
  assert.match(source, /if \(blockable && tryGuardBasketBlock\(reason\)\) return false;/);
  assert.match(source, /"모기떼 피해", false\)/);
  assert.match(source, /"전기 스파크 자기 피해", false\)/);
  assert.match(source, /"밀물 귀환 실패", false\)/);
  assert.match(source, /"복어 출혈", false\)/);
  assert.match(source, /damagePlayer\(FALLING_ROCK_DAMAGE, "#d69d68", "운석 충돌"\)/);
  assert.match(source, /damagePlayer\(10 \+ runtime\.stage, "#79c7df", "돌발 물살"\)/);
  assert.match(source, /const contactBlocked = tryGuardBasketBlock\(contactReason\);/);
  assert.match(source, /drawGuardBasketRing\(context, width \/ 2, height \/ 2, runtime\.guardBasketCharges, guard\.charges/);
  assert.match(source, /appendSupervisorEvent\("guard-blocked", `\$\{reason\} · 소쿠리 방어`, runtime\)/);
  assert.match(source, /unlockedNormalUpgrades\(campaign\.levels, campaign\)/);
  assert.match(source, /mudflatSkillUnlockProgress\(skill, campaign\.levels, campaign\)/);
  assert.match(source, /mudflatUpgradeChoices\(runtime\.level, runtime\.skillInventory, runtime\.mode, Math\.random, runtime\)/);
  assert.equal((source.match(/mudflatUpgradeChoices\(runtime\.level, runtime\.skillInventory, runtime\.mode, Math\.random, runtime\)/g) ?? []).length, 2, "레벨업과 새로고침 둘 다 런타임의 모든 해금 집계를 넘긴다");
  assert.match(styles, /\.ms-camp-skill-levels button\.is-locked\{/);
  // 뻘권: 48px 안 가장 가까운 해산물 쪽으로 통로 타격, 생물마다 플레이어에서 멀어지는 방향으로 넉백, 몸은 제자리(걸음·몸통 변환 없음),
  // 넉백 중 자기 이동·접촉 생략, 바위 충돌 추가 피해, Lv.5+ 연쇄 50%, 대왕 박하지 넉백 절반, 그물에 잡힌 생물 제외. 진동·흔들림 없음.
  assert.match(source, /if \(gap <= smash\.triggerRange && gap < nearestDistance\) \{ nearest = creature; nearestDistance = gap; \}/);
  assert.match(source, /const angle = Math\.atan2\(nearest\.y - runtime\.player\.y, nearest\.x - runtime\.player\.x\);/);
  assert.doesNotMatch(source, /const stepX = runtime\.player\.x \+ dirX \* 24/);
  assert.doesNotMatch(source, /smashBodyOffset/);
  assert.match(source, /if \(\(creature\.knockbackLife \?\? 0\) > 0\) \{ advanceKnockback\(creature, dt\);[^\n]*continue; \}/);
  assert.match(source, /castNetMovementMultiplier\(creature, runtime\.castNets\) === 0\) continue;\s*const local = localPoint\(creature\);/);
  assert.match(source, /const scale = creature\.boss \? \.5 : 1;\s*creature\.knockbackX = awayX \* smash\.knockback \* scale; creature\.knockbackY = awayY \* smash\.knockback \* scale;/);
  assert.match(source, /const awayX = awayDistance > \.001 \? \(creature\.x - runtime\.player\.x\) \/ awayDistance : dirX;/);
  assert.match(source, /const chainDamage = \(creature\.knockbackDamage \?\? 0\) \* MUDFLAT_SMASH_CHAIN_RATIO;/);
  assert.match(source, /if \(creature\.knockbackChain && creature\.knockbackLife > 0\) \{/);
  assert.match(source, /runtime\.smashEffect = SMASH_EFFECT_SECONDS; runtime\.smashAngle = angle; runtime\.smashClock = smash\.cooldown;/);
  // 내지르기는 0.2초에 끝나고(준비 0.08 + 내지르기 0.12), 팔을 뻗은 채 0.6초 머문 뒤 0.3초에 거둔다(총 1.1초).
  assert.match(source, /const SMASH_EFFECT_SECONDS = 1\.1;\s*const SMASH_PREP_END = \.08;\s*const SMASH_STRIKE_END = \.2;\s*const SMASH_IMPACT_END = \.8;/);
  // 피해는 맞는 순간이 아니라 밀려난 뒤(넉백 종료 또는 바위 충돌)에 한 번에 준다. 맞는 순간에는 섬광과 미뤄 둔 피해만 기록한다.
  // 밀림은 주먹이 다 뻗는 0.4초 뒤에 시작하고(그때 섬광), 그동안 생물은 평소대로 움직인다. 통로 전체 속도선 대신 생물마다 바람 자국을 그린다.
  assert.match(source, /creature\.knockbackDelay = SMASH_STRIKE_END;\s*creature\.knockbackPendingDamage = smash\.damage;/);
  assert.match(source, /if \(\(creature\.knockbackDelay \?\? 0\) > 0\) \{[\s\S]*?creature\.knockbackDelay = Math\.max\(0, \(creature\.knockbackDelay \?\? 0\) - dt\);\s*if \(creature\.knockbackDelay <= 0\) \{ delete creature\.knockbackDelay; creature\.hitFlash = Math\.max\(creature\.hitFlash, \.2\); \}\s*\} else if \(\(creature\.knockbackLife \?\? 0\) > 0\) \{ advanceKnockback\(creature, dt\);/);
  assert.match(source, /function drawKnockbackWind\(/);
  assert.match(source, /drawKnockbackWind\(context, point\.x, point\.y, creature\.size, creature\.knockbackX \?\? 0, creature\.knockbackY \?\? 0, creature\.knockbackLife \?\? 0, actionTime \+ creature\.id\)/);
  assert.doesNotMatch(source, /const head = originX \+ length \* Math\.min\(1, impact \* 1\.1\);/);
  // HUD 기술 칩 충전: 주기 2초 이상 기술(작살·투망·건곤대나이·뻘권·화염 방사·빙결 파동·번개 체인·낙뢰)과 소쿠리의 달인이 대상이고,
  // 칩은 --ms-charge로 차오르며 준비되면 is-ready로 한 번 번쩍인다. 뻘권은 주먹 불씨도 그린다.
  for (const id of ["harpoon", "cast-net", "rock-lift", "smash", "flame-burst", "frost-wave", "chain-lightning", "thunderbolt"]) assert.match(source, new RegExp(`\\["${id}", \\(runtime\\) => \\(\\{ clock: runtime\\.`), `${id} 충전 표시`);
  // 소쿠리의 달인 칩은 경험치 보석 흡입 주기를, 캐릭터 둘레의 보호막은 방어 재충전(남은 초 포함)을 보여 준다.
  assert.match(source, /charges\["guard-basket"\] = mudflatSkillCharge\(guard\.pullInterval - runtime\.guardBasketPullClock, guard\.pullInterval, \.5\);/);
  assert.doesNotMatch(source, /charges\["guard-basket"\][^\n]*rechargeSeconds/);
  assert.match(source, /actionTime, runtime\.guardBasketCharges < guard\.charges \? guard\.rechargeSeconds - runtime\.guardBasketRechargeClock : 0, runtime\.guardBasketInvulnerable\);/);
  assert.match(source, /const blink = remainingSeconds <= 3 \? \.62 \+ Math\.sin\(time \* 14\) \* \.38 : 1;/);
  assert.match(source, /const label = String\(Math\.ceil\(remainingSeconds\)\);/);
  assert.match(source, /bossCaught: runtime\.bossCaught, charges: skillCharges\(runtime\),/);
  assert.match(source, /className=\{charge \? \(charge\.ready \? "is-charging is-ready" : "is-charging"\) : undefined\} style=\{charge \? \{ "--ms-charge": charge\.fill \} as CSSProperties : undefined\}/);
  assert.match(source, /function drawSmashEmber\(/);
  assert.match(source, /drawSmashEmber\(context, width \/ 2, height \/ 2, runtime\.player\.facing, smashCharge\.fill, smashCharge\.ready, actionTime, characterId === "lumi"\);/);
  assert.match(styles, /\.ms-tools>button\.is-charging::after\{content:"";position:absolute;inset:0;z-index:0;transform-origin:bottom;transform:scaleY\(var\(--ms-charge,0\)\)/);
  assert.match(styles, /@keyframes ms-tool-ready\{/);
  assert.doesNotMatch(source, /drawSmashEmber[\s\S]{0,200}navigator\.vibrate/);
  // 사망 연출: 체력 0이면 바로 끝내지 않고 deathClock을 시작해 2초 동안 세상을 1/4 속도로 돌리며 첫 1초 동안 쓰러진다.
  // 그동안 입력과 추가 피해는 막히고, 2초가 지나면 루프에서 endRun으로 종료 화면에 간다.
  assert.match(source, /const DEATH_SEQUENCE_SECONDS = 2;\s*const DEATH_FALL_SECONDS = 1;\s*const DEATH_SLOW_MOTION = \.25;/);
  assert.match(source, /if \(runtime\.player\.hp <= 0 && runtime\.deathClock === undefined\) \{ runtime\.deathClock = 0; resetMovementInput\(\); \}/);
  assert.doesNotMatch(source, /if \(runtime\.player\.hp <= 0\) endRun\(runtime\);/);
  assert.match(source, /if \(runtime\.deathClock >= DEATH_SEQUENCE_SECONDS\) \{ endRun\(runtime\);/);
  assert.match(source, /update\(runtime\.deathClock !== undefined \? dt \* DEATH_SLOW_MOTION : dt, size\.width, size\.height\);/);
  assert.match(source, /if \(!safeDamage \|\| runtime\.deathClock !== undefined\) return false;/);
  assert.equal((source.match(/if \(runtime\.deathClock !== undefined\) \{ inputX = 0; inputY = 0; \}/g) ?? []).length, 2, "사람 입력과 감독 AI 입력 모두 사망 중에는 0");
  assert.match(source, /function deathFallPose\(/);
  assert.match(source, /if \(fall\) \{ context\.translate\(width \/ 2, height \/ 2 \+ fall\.sink\); context\.rotate\(fall\.rotate\); context\.translate\(-width \/ 2, -height \/ 2\); \}/);
  assert.doesNotMatch(source, /deathFallPose[\s\S]{0,300}navigator\.vibrate/);
  assert.doesNotMatch(source, /damageCreature\(creature, smash\.damage, \.2\);/);
  assert.match(source, /damageCreature\(creature, \(creature\.knockbackPendingDamage \?\? 0\) \+ \(creature\.knockbackRockBonus \?\? 0\), \.18\);/);
  assert.match(source, /if \(\(creature\.knockbackPendingDamage \?\? 0\) > 0\) damageCreature\(creature, creature\.knockbackPendingDamage \?\? 0, \.2\);/);
  assert.match(source, /other\.knockbackPendingDamage = chainDamage;/);
  assert.doesNotMatch(source, /damageCreature\(other, chainDamage, \.16\);/);
  assert.match(source, /function smashPhases\(/);
  assert.match(source, /appendSupervisorEvent\("smash", `뻘권 Lv\.\$\{smashLevel\} · \$\{hits\}마리`, runtime\)/);
  assert.match(source, /function drawSmashCast\(/);
  // 불주먹: 주먹 발광·불꽃 혀·불꼬리와 주황 화염 충격파. 예전 하늘색 충격파는 없다.
  assert.match(source, /blast\.addColorStop\(0, "rgba\(255,244,170,\.9\)"\)/);
  assert.match(source, /glow\.addColorStop\(0, "rgba\(255,240,160,\.9\)"\)/);
  assert.doesNotMatch(source, /context\.fillStyle = "#dff2ff";/);
  assert.match(source, /rock\.impact = \.3;/);
  assert.match(source, /const impactShake = rock\.impact !== undefined && rock\.impact > 0/);
  assert.doesNotMatch(source, /smash[\s\S]{0,200}navigator\.vibrate/);
  assert.match(source, /if \(mudflatNewUnlocks\(beforeUnlocks, afterUnlocks\)\) runtime\.discoveryMessageLife = 3;/);
  assert.match(source, /const discovered = mudflatNewUnlocks\(beforeUnlocks, afterUnlocks\);/);
  // 건곤대나이: 떠 있는 바위는 돌뒤집개·충돌 대상이 아니고, 착지 때 피해·발견 굴림(돌뒤집개 레벨)·바위 소멸. 진동·화면 흔들림·HUD 고리는 넣지 않는다.
  assert.match(source, /rock\.lift === undefined && Math\.hypot\(rock\.x - runtime\.player\.x, rock\.y - runtime\.player\.y\) <= tong\.reach \+ rock\.radius/);
  assert.match(source, /runtime\.rocks\.find\(\(rock\) => rock\.lift === undefined && Math\.hypot\(rock\.x - runtime\.player\.x, rock\.y - runtime\.player\.y\) < rock\.radius \+ 16\)/);
  assert.match(source, /if \(rockLiftLevel > 0 && !inBaseCamp && !tutorialActiveAtFrame && runtime\.elapsed < MUDFLAT_RUN_SECONDS\) \{/);
  assert.match(source, /\.slice\(0, lift\.rocks\);/);
  assert.match(source, /damageCreature\(creature, lift\.damage, \.16\)/);
  assert.match(source, /damagePlayer\(10 \+ stageStats\.contactDamageBonus, "#d69d68", "건곤대나이 바위 낙하"\)/);
  assert.match(source, /const finding = mudflatRockCreatureForRoll\(runtimeRandom\(runtime\), Math\.max\(1, runtime\.levels\.rocker \?\? 0\)\);\s*runtime\.rocksFlipped \+= 1;/);
  assert.match(source, /if \(landed\.length > 0\) runtime\.rocks = runtime\.rocks\.filter\(\(rock\) => !landed\.includes\(rock\)\);/);
  assert.match(source, /appendSupervisorEvent\("rock-lift-cast"/);
  assert.match(source, /appendSupervisorEvent\("rock-lift-landed"/);
  assert.match(source, /drawRock\(context, rock, effect, rockLiftHeight\(rock\)\)/);
  assert.match(source, /function drawRockLiftCast\(/);
  assert.doesNotMatch(source, /rockLift[\s\S]{0,200}navigator\.vibrate/);
  // 파이어볼·화염 방사: 화면 안 생물이 있을 때만 발사, 방향 재추첨, 흔들림 비행, 첫 명중 + 근처 피해, 첫 줄기는 바라보는 방향, 겹치는 줄기도 한 번만.
  assert.match(source, /if \(revealedCreatures\.some\(\(creature\) => creature\.hp > 0 && onScreen\(creature\)\)\) \{/);
  assert.match(source, /if \(!sectorHasTarget\(angle\)\) angle = runtimeRandom\(runtime\) \* Math\.PI \* 2;/);
  assert.match(source, /ball\.x \+= ball\.vx \* dt \+ perpX \* \(wobble - previousWobble\)/);
  assert.match(source, /Math\.hypot\(creature\.x - ball\.x, creature\.y - ball\.y\) <= ball\.splash \+ creature\.size\) damageCreature\(creature, ball\.damage, \.16\)/);
  // 불줄기는 캐릭터를 따라다니며(위치·바라보는 방향 + offset) 1초 동안 유지되고, 뻗은 길이 안에 들어온 해산물은 발동(castId)당 한 번씩 맞는다.
  assert.match(source, /const offset = index \* Math\.PI \* 2 \/ flame\.rays;/);
  assert.match(source, /ray\.x = runtime\.player\.x; ray\.y = runtime\.player\.y;\s*if \(ray\.offset !== undefined\) ray\.angle = runtime\.player\.facing \+ ray\.offset;/);
  assert.match(source, /if \(creature\.hp <= 0 \|\| creature\.flameCastId === ray\.castId \|\| !isCreatureRevealed\(creature\)\) continue;/);
  assert.match(source, /const reach = ray\.length \* Math\.min\(1, ray\.age \/ flame\.sweepSeconds\);/);
  assert.match(source, /runtime\.flameRays = runtime\.flameRays\.filter\(\(ray\) => ray\.age < flame\.holdSeconds\);/);
  assert.doesNotMatch(source, /burned\.has\(creature\.id\)/);
  // 피격 경험은 막히지 않은 접촉 피해에서만 기록하고, 조건이 완성되는 순간 발견 문구를 띄운다.
  assert.match(source, /if \(!contactBlocked\) markHitExperience\(touchingRock \? "rock" : mudflatHitFamily\(touchingCreature\)\);/);
  assert.match(source, /const markHitExperience = \(kind: "crab" \| "shrimp" \| "rock" \| "tide" \| "mosquito" \| "pufferfish" \| null\) => \{\n\s+if \(!kind \|\| runtime\.mode !== "normal"\) return;/);
  assert.match(source, /hitByCrab: runtime\.hitByCrab, hitByShrimp: runtime\.hitByShrimp, hitByRock: runtime\.hitByRock, hitByTide: runtime\.hitByTide, hitByMosquito: runtime\.hitByMosquito, hitByPufferfish: runtime\.hitByPufferfish,/);
  // 돌발 물살 피격 경험은 실제로 체력이 깎인 뒤에만 기록한다(소쿠리로 막으면 기록하지 않음). damagePlayer는 적용 여부를 돌려준다.
  assert.match(source, /if \(damagePlayer\(10 \+ runtime\.stage, "#79c7df", "돌발 물살"\)\) markHitExperience\("tide"\);/);
  assert.match(source, /if \(blockable && tryGuardBasketBlock\(reason\)\) return false;/);
  assert.match(source, /kind: "playerDamage" \}\);\n\s+return true;\n\s+\};/);
  assert.match(source, /<= flame\.checkRadius \+ creature\.size\)\) \{/);
  assert.match(source, /appendSupervisorEvent\("fireball-volley"/);
  assert.match(source, /appendSupervisorEvent\("flame-burst"/);
  assert.match(source, /function drawFireball\(/);
  // 마법 효과 연출: 빛 번짐 그림은 색마다 한 번만 만들고, 모양 흔들림은 결정적 잡음으로만 만든다(난수·shadowBlur 없음).
  {
    const fxStart = source.indexOf("const FX_GLOW_SPRITES = new Map");
    const fxEnd = source.indexOf("function drawFrostPatch(");
    assert.ok(fxStart > 0 && fxEnd > fxStart);
    const fx = source.slice(fxStart, fxEnd);
    assert.match(fx, /let sprite = FX_GLOW_SPRITES\.get\(rgb\);\s*if \(!sprite\) \{/);
    assert.match(fx, /FX_GLOW_SPRITES\.set\(rgb, sprite\);/);
    assert.match(fx, /function fxNoise\(seed: number\)/);
    assert.match(fx, /function drawFirePit\([^)]*seed = 0\)/);
    assert.match(fx, /function drawFireball\([^)]*hostile = false\)/);
    assert.match(fx, /function drawFlameRay\([^)]*time = 0, variant = 0\)/);
    assert.match(fx, /context\.globalCompositeOperation = "lighter"/);
    assert.doesNotMatch(fx, /Math\.random|runtimeRandom|shadowBlur/);
    assert.equal((fx.match(/createRadialGradient/g) ?? []).length, 1, "그라데이션은 빛 번짐 그림을 만들 때 한 번만 쓴다");
    const boltStart = source.indexOf("function boltPoints(");
    const boltEnd = source.indexOf("function drawShockMark(");
    assert.ok(boltStart > 0 && boltEnd > boltStart);
    const bolt = source.slice(boltStart, boltEnd);
    assert.match(bolt, /function strokeBoltBranches\(/);
    assert.match(bolt, /const frame = Math\.floor\(age \/ \.045\);/);
    // 낙뢰: 예고 중 선행 방전이 charge만큼 내려오고, 떨어질 때 땅을 타는 방전과 불똥이 보인다. 지속 시간은 그대로 0.3초.
    assert.match(bolt, /const leader = boltPoints\(skyX, skyY, skyX \+ \(x - skyX\) \* charge, skyY \+ \(y - skyY\) \* charge, leaderSeed, 18\);/);
    assert.match(bolt, /if \(sinceStrike >= 0 && sinceStrike < \.3\) \{/);
    assert.match(bolt, /context\.setLineDash\(\[6, 5\]\);/);
    assert.doesNotMatch(bolt, /Math\.random|runtimeRandom|shadowBlur|createRadialGradient/);
    assert.match(source, /drawFirePit\(context, point\.x, point\.y, pit\.radius, pit\.age, pit\.life, actionTime, pit\.id\);/);
    assert.match(source, /drawFireball\(context, point\.x, point\.y, Math\.atan2\(ball\.vy, ball\.vx\), ball\.age, actionTime, true\);/);
  }
  assert.match(source, /function drawFlameRay\(/);
  assert.doesNotMatch(source, /fireball[\s\S]{0,200}navigator\.vibrate/);
  // 서리 발자국·빙결 파동: 둔화 배율은 이동 속도에만 곱하고, 서리 바닥은 캠프 밖 일반 모드에서만 남기며(최대 12개·같은 자리면 갱신),
  // 빙결 파동은 반경 170px 안에 생물이 있을 때만 발동해 대왕 박하지는 둔화 절반·빙결 시간 절반을 받는다. 진동·화면 흔들림 없음.
  assert.match(source, /\* castNetMovementMultiplier\(creature, runtime\.castNets\) \* mudflatSlowMultiplier\(creature, runtime\.elapsed\) \* mudflatShockMultiplier\(creature, runtime\.elapsed\);/);
  assert.match(source, /if \(runtime\.mode === "normal" && frostTrailLevel > 0 && runtime\.frostTrailClock <= 0\) \{/);
  assert.match(source, /while \(runtime\.frostPatches\.length > trail\.maxPatches\) runtime\.frostPatches\.shift\(\);/);
  assert.match(source, /<= wave\.checkRadius \+ creature\.size\)\) \{/);
  assert.match(source, /const bossScale = creature\.boss \? \.5 : 1;\n\s+if \(wave\.freeze\) mudflatApplySlow\(creature, 1, wave\.slowSeconds \* bossScale, runtime\.elapsed\);\n\s+else mudflatApplySlow\(creature, wave\.slow \* bossScale, wave\.slowSeconds, runtime\.elapsed\);/);
  assert.match(source, /mudflatApplySlow\(creature, creature\.boss \? trail\.slow \/ 2 : trail\.slow, trail\.tickSeconds \+ trail\.lingerSeconds, runtime\.elapsed\);/);
  assert.match(source, /appendSupervisorEvent\("frost-wave"/);
  assert.match(source, /function drawFrostPatch\(/);
  assert.match(source, /function drawFrostWave\(/);
  assert.match(source, /function drawFrostMark\(/);
  assert.match(source, /function drawFrostCast\(/);
  assert.doesNotMatch(source, /frostWave[\s\S]{0,200}navigator\.vibrate/);
  // 번개 체인·낙뢰: 감전 배율은 이동 속도에만 곱하고, 체인은 반경 220px 경로가 있을 때만 발동해 번질수록 피해가 줄고,
  // 낙뢰는 화면 안 체력 최대 대상 발밑 예고 뒤 떨어지고 살아 있는 대상을 따라가며 0.1초 간격 연타. 대왕 박하지는 감전되지 않는다.
  // 모기떼·복어 출혈 피해는 실제로 적용됐을 때만 피격 경험으로 기록한다. 진동·화면 흔들림 없음.
  assert.match(source, /\* mudflatSlowMultiplier\(creature, runtime\.elapsed\) \* mudflatShockMultiplier\(creature, runtime\.elapsed\);/);
  assert.match(source, /const path = mudflatChainLightningPath\(revealedCreatures, runtime\.player, chain\) as Creature\[\];/);
  assert.match(source, /damageCreature\(creature, chain\.damage \* Math\.pow\(1 - chain\.decay, index\), \.18\);\n\s+if \(!creature\.boss\) creature\.shockUntil = runtime\.elapsed \+ MUDFLAT_SHOCK_SECONDS;/);
  assert.doesNotMatch(source, /mudflatLightningDamage|inWater\b/);
  assert.match(source, /const target = mudflatThunderboltTarget\(revealedCreatures\.filter\(onScreenCreature\)\) as Creature \| null;/);
  assert.match(source, /if \(target\) \{ bolt\.x = target\.x; bolt\.y = target\.y; \}/);
  assert.match(source, /damageCreature\(creature, isTarget \? bolt\.damage : bolt\.damage \* bolt\.splashRatio, \.2\);/);
  assert.match(source, /bolt\.struck \+= 1; bolt\.lastStrikeAt = bolt\.age; bolt\.nextStrikeAt = bolt\.age \+ \.1;/);
  assert.match(source, /if \(damagePlayer\(MOSQUITO_DAMAGE, "#d69d68", "모기떼 피해", false\)\) markHitExperience\("mosquito"\);/);
  assert.match(source, /if \(damagePlayer\(mudflatBleedDamage\(runtime\.player\.maxHp\), "#ff695f", "복어 출혈", false\)\) markHitExperience\("pufferfish"\);/);
  assert.match(source, /appendSupervisorEvent\("chain-lightning"/);
  assert.match(source, /appendSupervisorEvent\("thunderbolt"/);
  assert.match(source, /function drawLightningArc\(/);
  assert.match(source, /function drawThunderbolt\(/);
  assert.match(source, /function drawShockMark\(/);
  assert.match(source, /function drawLightningCast\(/);
  assert.doesNotMatch(source, /thunderbolt[\s\S]{0,200}navigator\.vibrate/);
  assert.doesNotMatch(source, /lightningArcs[\s\S]{0,200}Math\.random/);
  // 대왕 박하지: 체력 배율은 강화 1.7배 × 단계 배율, 기술은 일반 모드에서만, 기술 중에는 기술이 이동을 맡고 공중에서는 접촉이 없다.
  // 기술 선택·파이어볼 흩뿌림은 저장 난수, 플레이어 피해는 damagePlayer(소쿠리로 막을 수 있음), 베이스캠프 안의 플레이어는 맞지 않는다. 등장 시각은 bossSpawnAt.
  assert.match(source, /const bossScale = forcedBoss \? \(stageProfile\.finalBoss \? 1\.7 : 1\) \* mudflatBossHpMultiplier\(runtime\.stage\) : 1;/);
  assert.match(source, /const bossSkillIds = runtime\.mode === "normal" \? mudflatBossSkills\(runtime\.stage\) : \[\];/);
  assert.match(source, /const next = mudflatBossNextSkill\(bossSkillIds, creature\.bossSkillPrev, runtimeRandom\(runtime\)\);/);
  assert.match(source, /const bossActing = advanceBossSkill\(creature, dt\);\n\s+if \(bossActing\) \{/);
  assert.match(source, /&& !bossAirborne\(creature\) && selfDistance < creature\.size \+ 17\) \{/);
  assert.match(source, /damagePlayer\(jump\.damage, "#b58cff", "대왕 박하지 착지"\)/);
  assert.match(source, /damagePlayer\(ball\.damage, "#ff9a3c", "대왕 박하지 파이어볼"\)/);
  assert.match(source, /damagePlayer\(claw\.damage, "#b58cff", "대왕 박하지 집게발"\)/);
  assert.match(source, /eventCreatureFromTemplate\(template, point, "puffer-rush", \{ movement: "chase", speed: template\.speed \* \(1\.08 \+ runtime\.stage \* \.025\), movementAngle: angle \}\)/);
  assert.match(source, /if \(!runtime\.bossSpawned && runtime\.elapsed >= runtime\.bossSpawnAt && \(!coop \|\| coop\.isAuthority\(\)\)\) \{/);
  assert.match(source, /if \(launch\.bossEarly\) runtime\.bossSpawnAt = MUDFLAT_BOSS_EARLY_SPAWN_SECONDS;/);
  assert.match(source, /appendSupervisorEvent\("boss-skill"/);
  // 호미봇 걸음은 mudflatStepToward로 도착을 판정하고, 12초 넘게 이동 중이면 구멍을 놓는다.
  assert.match(source, /const moveBotToward = \(unit: HoeBot, targetX: number, targetY: number, stopDistance: number\) => mudflatStepToward\(unit, \{ x: targetX, y: targetY \}, stopDistance, botSpeed \* dt\);/);
  assert.match(source, /else if \(unit\.digClock > 12\) \{ unit\.phase = "follow"; unit\.targetHoleId = 0; unit\.digClock = 0; \}/);
  assert.match(source, /function drawBossTelegraph\(/);
  assert.match(source, /function drawBossClaw\(/);
  assert.doesNotMatch(source, /advanceBossSkill[\s\S]{0,3000}Math\.random/);
  // 호미봇: 플레이어 호미질만 해금 집계, 로봇은 공유 진행도로 파고 보상은 호미질 레벨 기준, 감독 AI와 플레이어 애니메이션은 로봇 구멍을 무시한다.
  assert.match(source, /runtime\.digsCompleted \+= 1;\s*if \(runtime\.mode === "normal" && runtime\.digsCompleted === MUDFLAT_HOE_BOT_UNLOCK_DIGS\) runtime\.discoveryMessageLife = 3;/);
  // 건곤대나이 해금 집계: 돌뒤집개로 바위를 뒤집은 곳에서만, 5단계 이후 일반 원정이면 lateRockFlips를 올리고 3번째에 발견 문구.
  // 건곤대나이가 떨어뜨린 바위(rocksFlipped만 오름)는 세지 않는다.
  assert.match(source, /runtime\.rocksFlipped \+= 1;\s*\/\/[^\n]*\n\s*if \(runtime\.mode === "normal" && runtime\.stage >= MUDFLAT_ROCK_LIFT_UNLOCK_STAGE\) \{\s*runtime\.lateRockFlips \+= 1;\s*if \(runtime\.lateRockFlips === MUDFLAT_ROCK_LIFT_UNLOCK_FLIPS\) runtime\.discoveryMessageLife = 3;/);
  assert.equal((source.match(/runtime\.lateRockFlips \+= 1;/g) ?? []).length, 1);
  assert.match(source, /lateRockFlips: Math\.max\(0, Math\.floor\(campaign\.lateRockFlips \?\? 0\)\)/);
  assert.match(source, /digsCompleted: runtime\.digsCompleted, lateRockFlips: runtime\.lateRockFlips, hitByCrab: runtime\.hitByCrab,/);
  // 레벨업 선택지는 런타임의 모든 해금 집계(보석·호미질·돌 뒤집기·피격 경험)를 넘긴다. 예전에는 보석·호미질만 넘겨 피격 해금 기술이 원정 중 선택지에 나오지 않았다.
  assert.equal((source.match(/mudflatUpgradeChoices\(runtime\.level, runtime\.skillInventory, runtime\.mode, Math\.random, runtime\)/g) ?? []).length, 2);
  assert.match(source, /const botHoleIds = new Set\(runtime\.hoeBots\.filter\(\(unit\) => unit\.phase === "dig"\)\.map\(\(unit\) => unit\.targetHoleId\)\);/);
  assert.match(source, /if \(hole !== activeClamHole && !botHoleIds\.has\(hole\.id\)\) hole\.progress = 0;/);
  assert.match(source, /targetHole\.progress \+= dt \* digSeconds \/ bot\.digSeconds;/);
  assert.match(source, /const diggingLevel = runtime\.levels\.digging \?\? 1;\s*const reward = targetHole\.kind === "gaebul" \? MUDFLAT_GAEBUL : \(mudflatClamRewardForRoll\(diggingLevel, runtimeRandom\(runtime\)\)/);
  assert.match(source, /appendSupervisorEvent\("hoe-bot-harvested"/);
  assert.match(source, /const botsResting = inBaseCamp \|\| runtime\.elapsed >= MUDFLAT_RUN_SECONDS \|\| tutorialActiveAtFrame;/);
  assert.match(source, /clamHoles: runtime\.clamHoles\.filter\(\(hole\) => !runtime\.hoeBots\.some\(\(unit\) => unit\.targetHoleId === hole\.id\)\),/);
  assert.match(source, /const diggingHole = playerDigHoleId \? runtime\.clamHoles\.find\(\(hole\) => hole\.id === playerDigHoleId && hole\.progress > 0 && Math\.hypot\(hole\.x - runtime\.player\.x, hole\.y - runtime\.player\.y\) <= MUDFLAT_DIG_RADIUS\) : undefined;/);
  assert.match(source, /drawHoeBot\(context, point\.x, point\.y, unit\.phase, unit\.digClock, actionTime, unit\.facing\)/);
  assert.match(source, /digsCompleted: runtime\.digsCompleted,/);
  // 기술 인벤토리: 원정은 skillInventory/activeSkills를 들고 다니고 levels에는 활성 기술만 남긴다.
  assert.match(source, /levels: activeLevels, skillInventory, activeSkills,/);
  assert.match(source, /levels: \{ \.\.\.runtime\.skillInventory \}, activeSkills: \[\.\.\.runtime\.activeSkills\]/);
  assert.match(source, /mudflatUpgradeChoices\(runtime\.level, runtime\.skillInventory, runtime\.mode, Math\.random/);
  assert.match(source, /activeSkills: mudflatNormalizeActiveSkills\(value\.levels, value\.activeSkills, value\.mode\)/);
  // 활성 6개가 가득 차면 새 기술 선택은 교체 선택 화면으로 이어지고, 사람이 보관할 기술을 고른다.
  assert.doesNotMatch(source, /mudflatCanLearnSkill\(current\.levels, id, current\.mode\)/);
  assert.match(source, /if \(!mudflatCanLearnSkill\(runtime\.skillInventory, id, runtime\.mode, runtime\.activeSkills\)\) \{ setSwapIncomingId\(id\); return; \}/);
  assert.match(source, /className="ms-skill-swap" aria-label="활성 기술 교체"/);
  assert.match(source, /\{withKoreanObject\(swapIncoming\.name\)\} 넣을 자리를 고르세요/);
  assert.match(source, /onClick=\{\(\) => chooseSwap\(skill\.id\)\}/);
  assert.match(source, /className="ms-swap-cancel" onClick=\{cancelSwap\}/);
  // 정비 화면: 인벤토리의 모든 기술을 훈련할 수 있고, 활성·보관은 토글로 바꾼다.
  assert.match(source, /const toggleActiveSkill = \(id: string\) => \{/);
  assert.match(source, /aria-pressed=\{isActive\}[^\n]*?onClick=\{\(\) => toggleActiveSkill\(skill\.id\)\}/);
  assert.match(source, /활성 \{campaign\.activeSkills\.length\} \/ \{MUDFLAT_SELECTABLE_SKILL_LIMIT\}/);
  assert.match(source, /mudflatTrainingButtonState\(campaign\.levels, skill\.id, campaign\.mode, campaign\.coins, campaign\.activeSkills\)/);
  assert.match(source, /disabled=\{training\.disabled\} data-needs-slot=\{training\.needsSlot \|\| undefined\} data-benched=\{training\.benched \|\| undefined\} onClick=\{\(\) => trainSkill\(skill\.id\)\}/);
  // 활성 6개가 가득 찬 채 새 기술을 사면 코인을 쓰기 전에 넣을 자리를 묻는다(예전에는 코인만 빠지고 보관으로 들어갔다).
  assert.match(source, /const trainSkill = \(id: string, placement\?: \{ releaseId\?: string; store\?: boolean \}\) => \{/);
  assert.match(source, /else if \(level > 0 \|\| placement\?\.store\) stored = true;\s*else if \(placement\?\.releaseId && activeSkills\.includes\(placement\.releaseId\)\) \{\s*releasedName = [^\n]*\n\s*activeSkills = \[\.\.\.activeSkills\.filter\(\(item\) => item !== placement\.releaseId\), id\];\s*\} else \{ setCampSwapIncomingId\(id\); return; \}/);
  const trainSource = source.slice(source.indexOf("const trainSkill = "), source.indexOf("const startNextStage = "));
  assert.ok(trainSource.indexOf("setCampSwapIncomingId(id); return;") < trainSource.indexOf("coins: current.coins - price"), "자리를 묻는 동안에는 코인을 빼지 않는다");
  assert.match(source, /campSwapIncoming && <div className="ms-layer overlay-layer"><section className="ms-skill-swap overlay-panel" role="dialog" aria-modal="true" aria-label="활성 기술 교체">/);
  assert.match(source, /\{withKoreanObject\(campSwapIncoming\.name\)\} 넣을 자리를 고르세요/);
  assert.match(source, /아직 코인을 쓰지 않았습니다\. 자리를 고르면 \{campSwapPrice\.toLocaleString\(\)\}코인으로 익히고/);
  assert.match(source, /onClick=\{\(\) => trainSkill\(campSwapIncoming\.id, \{ releaseId: skill\.id \}\)\}/);
  assert.match(source, /className="ms-swap-store" onClick=\{\(\) => trainSkill\(campSwapIncoming\.id, \{ store: true \}\)\}>활성 기술은 그대로 두고 보관함에 익혀 두기</);
  assert.match(source, /className="ms-swap-cancel" onClick=\{\(\) => setCampSwapIncomingId\(null\)\}>구매 취소</);
  assert.match(styles, /\.ms-swap-store\{[^}]*min-height:52px/);
  assert.match(source, /<em>\{training\.label\}<\/em>/);
  assert.match(source, /className="ms-departure-coins"[\s\S]*?\{campaign\.coins\.toLocaleString\(\)\}C/);
  assert.match(source, /aria-label="현재 체력"[\s\S]*?campHpPercent/);
  assert.match(source, /aria-label="현재 경험치"[\s\S]*?campXpPercent/);
  assert.match(source, /event\.target instanceof Element \? event\.target\.closest\("\.ms-shell button:not\(:disabled\)"\)/);
  assert.match(source, /button\.classList\.add\("ms-touch-confirmed"\)/);
  assert.match(styles, /\.ms-shell button\.ms-touch-confirmed\{animation:ms-button-confirm \.26s ease-out\}/);
  assert.match(source, /className="ms-market-table" role="table"/);
  assert.match(source, /<small>\{count\.toLocaleString\(\)\}×\{item\.price\}C<\/small>/);
  assert.match(source, /<span>전체 판매 가격<\/span>/);
  assert.doesNotMatch(source, /자동 판매 합계/);
  assert.match(styles, /\.ms-market-table\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)[^}]*overflow:hidden/);
  assert.doesNotMatch(source, /코인 자동 입금/);
  assert.doesNotMatch(source, /자동 정산했습니다|정산 복구| · 대왕 박하지/);
  assert.doesNotMatch(source, /1개 판매|바구니 모두 판매/);
  assert.match(source, /EQUIPMENT SHOP/);
  assert.match(source, /RECOVERY FOOD/);
  assert.match(source, /SKILL TRAINING/);
  assert.match(source, /paperoid-mudflat-survivor-campaign-v1/);
  assert.match(source, /runtime\.basket\[item\.type\]/);
  assert.match(source, /runtime\.rocks/);
  assert.match(source, /기본 스킨/);
  assert.match(source, /어린이 모드/);
  assert.match(source, /일반 모드/);
  assert.match(source, /GENERAL_CHARACTER = \{[^\n]+hp: 100 \}/);
  assert.match(source, /ms-mode-picker[\s\S]*?<b>일반 모드<\/b>[\s\S]*?<b>어린이 모드<\/b>/);
  assert.match(source, /className="ms-hero-crab" src="\/mudflat-creatures\/crab\.png" alt="" aria-hidden="true" draggable=\{false\} onClick=\{tapHeroCrab\}/);
  // 게 그림 4연속 터치(1.5초 창)로 개발 도구 진입. 순수 도우미가 창 밖 터치를 버리고 4번째에서 발동한다.
  assert.match(source, /const result = registerDevEntryTap\(devEntryTapsRef\.current, Date\.now\(\)\);[\s\S]*?if \(result\.triggered\) window\.location\.assign\("\/haeru-dev"\);/);
  const { registerDevEntryTap, MUDFLAT_DEV_TAP_COUNT, MUDFLAT_DEV_TAP_WINDOW_MS } = await import("../app/mudflat-secret-entry.js");
  assert.deepEqual([MUDFLAT_DEV_TAP_COUNT, MUDFLAT_DEV_TAP_WINDOW_MS], [4, 1500]);
  let taps = [];
  for (const at of [1000, 1300, 1600]) { const step = registerDevEntryTap(taps, at); assert.equal(step.triggered, false); taps = step.taps; }
  assert.deepEqual(taps, [1000, 1300, 1600]);
  assert.deepEqual(registerDevEntryTap(taps, 1900), { taps: [], triggered: true }, "1.5초 안의 4번째 터치에서 발동");
  assert.deepEqual(registerDevEntryTap([1000, 1300, 1600], 2600), { taps: [1300, 1600, 2600], triggered: false }, "창 밖으로 밀린 첫 터치는 버린다");
  assert.deepEqual(registerDevEntryTap([1000, 1300, 1600], 5000), { taps: [5000], triggered: false }, "한참 뒤 터치는 처음부터 다시 센다");
  assert.deepEqual(registerDevEntryTap(undefined, 10), { taps: [10], triggered: false });
  assert.match(styles, /\.ms-hero-crab\{position:absolute/);
  // 정비 화면 잠긴 기술 카드는 다른 카드와 같은 높이를 지킨다. 앞면에는 짧은 요약(N / M, 조건 N / 2)과 진행 막대만 두고,
  // 누르면 카드가 그 자리에서 뒤집혀(한 번에 한 장, 다시 누르면 접힘) 뒷면에 조건을 한 줄씩 ✓/• 표시와 함께 채운다.
  assert.match(source, /const checklist = mudflatSkillUnlockChecklist\(skill, campaign\.levels, campaign\);/);
  assert.match(source, /aria-expanded=\{flipped\}/);
  assert.match(source, /onClick=\{\(\) => setFlippedLockedSkill\(\(current\) => current === skill\.id \? null : skill\.id\)\}/);
  assert.match(source, /"--ms-lock-progress": `\$\{Math\.round\(checklist\.ratio \* 100\)\}%`/);
  assert.match(source, /<small className="ms-lock-summary">\{checklist\.summary\.replace\(/);
  assert.match(source, /<span className="ms-lock-back" aria-hidden="true"><b>\{label\} 해금 조건<\/b>\{checklist\.conditions\.map\(/);
  assert.match(styles, /\.ms-camp-skill-levels button\.is-locked\{[^}]*transform-style:preserve-3d;transition:transform \.42s ease/);
  assert.match(styles, /\.ms-camp-skill-levels button\.is-locked\.is-flipped\{transform:perspective\(600px\) rotateY\(180deg\)\}/);
  assert.match(styles, /\.ms-camp-skill-levels button\.is-locked>\*\{backface-visibility:hidden\}/);
  assert.match(styles, /\.ms-camp-skill-levels \.ms-lock-back\{position:absolute;inset:-1px;[^}]*transform:rotateY\(180deg\);backface-visibility:hidden\}/);
  assert.match(styles, /\.ms-camp-skill-levels \.ms-lock-bar\{[^}]*background:linear-gradient\(90deg,#2f897e var\(--ms-lock-progress,0%\),#e7d8c4 0\)\}/);
  assert.doesNotMatch(styles, /button\.is-locked\{[^}]*opacity/, "반투명은 3D 뒤집기를 평면으로 눌러 뒷면이 비친다");
  // 기술 카드는 문구 길이(기본·활성·잠김 꼬리표, 잠김 진행 문구 두 줄)와 상관없이 모두 같은 높이다: 모든 줄을 가장 높은 줄에
  // 맞추고(grid-auto-rows:1fr), 꼬리표 자리를 모든 카드에 비워 두어 아이콘과 이름이 같은 높이에 놓인다. 일시정지 화면도 같다.
  assert.match(styles, /\.ms-camp-skill-levels>div\{display:grid;[^}]*grid-auto-rows:1fr;/);
  assert.match(styles, /\.ms-camp-skill-levels :is\(span,button\)\{min-width:0;padding:27px 9px 8px;[^}]*align-content:start;/);
  assert.match(styles, /\.ms-pause-skills>div\{display:grid;[^}]*grid-auto-rows:1fr;/);
  assert.match(styles, /\.ms-pause-skills span\{min-width:0;padding:27px 8px 7px;[^}]*align-content:start;/);
  // 기술 스탯표(/haeru-dev)와 게임이 같은 공식을 쓰도록 뜰채·쓸어담기·장화 수치는 엔진 도우미로만 계산한다.
  assert.match(source, /damage: mudflatNetThrowStats\(netLevel\)\.damage \* toolPower,/);
  assert.match(source, /runtime\.netClock = mudflatNetThrowStats\(netLevel\)\.interval;/);
  assert.equal((source.match(/mudflatPickupRadius\(runtime\.levels\.basket \?\? 0, runtime\.equipment\.cooler \?\? 0\)/g) ?? []).length, 2);
  assert.equal((source.match(/mudflatBootsSpeedMultiplier\(runtime\.levels\.boots \?\? 0\)/g) ?? []).length, 2);
  assert.match(source, /const mudRelief = mudflatBootsMudRelief\(mudBootLevel\);/);
  assert.doesNotMatch(source, /6 \+ netLevel \* 4|1\.5 - netLevel \* \.14|levels\.basket \?\? 0\) \* 24|levels\.boots \?\? 0\) \* \.09/);
  const devToolsSource = await readFile(new URL("../app/mudflat-dev-tools.tsx", import.meta.url), "utf8");
  assert.match(devToolsSource, /const SKILL_STAT_TABLE = mudflatSkillStatTable\(\);/);
  assert.match(devToolsSource, /<section className="mudflat-dev-stats" aria-label="기술 스탯표">/);
  assert.match(styles, /\.mudflat-dev-stat-scroll\{max-width:100%;overflow-x:auto;/);
  // 보관한 기술은 레벨을 잃지 않는다. 화면도 활성 레벨(hud.levels)이 아니라 인벤토리 레벨(hud.inventoryLevels)로 보여 줘야
  // 레벨업 선택지가 "Lv.0 → Lv.1"로 떠 초기화된 것처럼 보이지 않는다. 일시정지 화면에도 보관 기술이 `보관` 꼬리표로 남는다.
  assert.match(source, /levels: \{ \.\.\.runtime\.levels \}, inventoryLevels: \{ \.\.\.runtime\.skillInventory \},/);
  assert.match(source, /const owned = hud\.inventoryLevels\[item\.id\] \?\? 0; const stored = hud\.mode === "normal" && owned > 0 && !\(item\.id in hud\.levels\);/);
  assert.match(source, /<em>Lv\.\{owned\} → Lv\.\{owned \+ 1\}<\/em>/);
  assert.doesNotMatch(source, /Lv\.\{hud\.levels\[item\.id\] \?\? 0\} → /);
  assert.match(source, /\{stored && <strong className="ms-choice-stored">보관 중 · 레벨 이어서 활성화<\/strong>\}/);
  assert.match(source, /const level = hud\.inventoryLevels\[skill\.id\] \?\? hud\.levels\[skill\.id\] \?\? 0;\s*const isBasic[^\n]*\n\s*const isStored = hud\.mode === "normal" && !isBasic && !\(skill\.id in hud\.levels\);/);
  assert.match(source, /\{isStored && <small className="ms-skill-kind">보관<\/small>\}/);
  assert.match(styles, /\.ms-pause-skills span\.is-stored\{border-style:dashed;/);
  // 감독 로그의 "이동 명령 중 정체"는 2초 창 대부분을 실제로 움직이라는 명령으로 보냈을 때만 남긴다(호미질을 마치고 막 출발한 순간은 제외).
  assert.match(source, /displacement < 10 && supervisorMotionIdle < \.5/);
  assert.match(source, /supervisorMotionClock \+= 2;\n\s*supervisorMotionIdle = 0;/);
  assert.match(source, /\{condition\.label\.replace\(\/ \\\/ \/g, "\\u00a0\/\\u00a0"\)\}/);
  // 4연속 터치가 닿도록 게 그림은 포인터 이벤트를 받되, 커서·탭 하이라이트·선택·더블탭 확대로 숨은 진입을 드러내지 않는다.
  assert.match(styles, /\.ms-hero-crab\{[^}]*pointer-events:auto;cursor:default;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;touch-action:manipulation\}/);
  assert.doesNotMatch(styles, /\.ms-hero-crab\{[^}]*pointer-events:none/);
  assert.doesNotMatch(source, /화면 아무 곳이나 누른 뒤 가고 싶은 방향으로 드래그하세요/);
  assert.match(source, /className="ms-setup-details ms-saved-expedition"/);
  assert.match(source, /className="ms-setup-details ms-route-select-details"/);
  assert.match(source, /<b>원정 경로·단계 선택<\/b>/);
  assert.match(source, /className="ms-stage-route-list"/);
  assert.match(source, /const routeStageProfiles = \[\.\.\.MUDFLAT_REGULAR_STAGES\.map/);
  assert.match(source, /className="ms-stage-route-preview" aria-live="polite"/);
  assert.match(source, /선택한 갯벌 요약/);
  assert.match(source, /selectedRouteStats\.creatureHpMultiplier\.toFixed\(2\)/);
  assert.match(source, /const scale = \(forcedBoss \? bossScale \* stageStats\.bossHpMultiplier : \(1 \+ runtime\.elapsed \/ 420\) \* stageStats\.creatureHpMultiplier\) \* difficulty;/);
  assert.match(source, /const difficulty = runtime\.mode === "normal" \? \(forcedBoss \? MUDFLAT_NORMAL_BOSS_HP_MULTIPLIER : MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER\) : 1;/);
  assert.match(source, /const hpScale = \(runtime\.mode === "normal" \? MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER : 1\) \* stageStats\.creatureHpMultiplier;/);
  assert.doesNotMatch(source, /runtime\.mode === "normal" \? 1\.15 : 1/);
  assert.match(source, /disabled=\{!unlocked\}/);
  assert.doesNotMatch(source, /ms-reentry-details|ms-roadmap-details/);
  assert.match(styles, /\.ms-setup-details\{margin-top:10px/);
  assert.match(styles, /\.ms-stage-route-list\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.ms-stage-route-preview\{margin-top:10px/);
  assert.match(styles, /\.ms-stage-route-stats\{margin-top:10px;display:grid/);
  assert.match(styles, /\.ms-setup \.ms-character-select>\.ms-primary\{margin:18px auto 0/);
  assert.match(source, /const FIRST_MOVE_GUIDE_TARGET_RADIUS = 38/);
  assert.match(source, /const TUTORIAL_HAND_CURSOR_SRC = "\/mudflat-ui\/windows-hand-cursor\.svg"/);
  assert.match(source, /function getTutorialHandCursorImage\(\)/);
  assert.match(source, /function drawCursorHandIcon\(/);
  assert.match(source, /const size = 74/);
  assert.match(source, /context\.drawImage\(cursor, -size \* \.74, -size \* \.08, size, size\)/);
  const cursorSvg = await readFile(new URL("../public/mudflat-ui/windows-hand-cursor.svg", import.meta.url), "utf8");
  assert.match(cursorSvg, /aria-label="Windows hand cursor"/);
  assert.match(cursorSvg, /viewBox="0 0 32 32"/);
  assert.match(cursorSvg, /transform="rotate\(180 16 16\)"/);
  assert.match(cursorSvg, /fill:#FFFFFE;stroke:#000001/);
  assert.match(source, /function drawGuideDragHand\(/);
  assert.match(source, /function drawGuideDottedTipArrow\(/);
  assert.match(source, /function drawFirstMoveGuide\(/);
  assert.match(source, /tutorialElapsed: 0, firstMoveGuide/);
  assert.match(source, /const shouldAutoStartTutorial = \(stage: number, secretEntry: boolean, tutorialEntry: boolean\) => \(/);
  assert.match(source, /mode === "kids" \|\| \(mode === "normal" && stage === 1 && \(tutorialEntry \|\| \(!secretEntry && highestUnlockedStage <= 1\)\)\)/);
  assert.match(source, /runtime\.firstMoveGuide = shouldAutoStartTutorial\(entryStage, secretEntry, tutorialEntry\) \? createFirstMoveGuide\(\) : null/);
  assert.match(source, /const beginWithTutorial = \(\) => beginAtStage\(1, false, true\)/);
  assert.match(source, /className="ms-tutorial-start"[\s\S]*튜토리얼부터/);
  assert.match(source, /runtime\.mode === "kids"[\s\S]*?drawGuideMarker\(context, target, 31, "채집 효과로"/);
  assert.match(source, /title: "채집 효과가 닿도록 연습용 게 가까이 가세요"/);
  assert.match(source, /runtime\.mode === "kids" \? "좋아요\. 이번엔 채집 효과가 닿도록 게 가까이 가봐요\."/);
  assert.match(source, /runtime\.mode === "normal" \|\| tutorialActiveAtFrame \? runtime\.rocks\.find/);
  assert.match(source, /hud\.tutorialActive && <button type="button" className="ms-tutorial-skip" onClick=\{skipFirstMoveGuide\}>튜토리얼 건너뛰기<\/button>/);
  assert.match(source, /const showTutorialDamageAndReset = \(message: string, safePoint: Point\) => \{/);
  assert.match(source, /damagePlayer\(1, "#ff7868", "피해 누적", false\);[\s\S]*?runtime\.player\.hp = runtime\.player\.maxHp/);
  assert.match(source, /해산물에 몸이 닿으면 피해를 입을 수 있어요/);
  assert.match(source, /돌이나 장애물에 부딪히면 피해를 입을 수 있어요/);
  assert.match(styles, /\.ms-tutorial-start\{/);
  assert.match(styles, /\.ms-tutorial-skip\{/);
  assert.match(styles, /\.ms-tutorial-skip\{[^}]*bottom:54px;[^}]*color:#4d3824;[^}]*background:linear-gradient\(135deg,#fff8df,#f2d99f\)/);
  assert.match(source, /직접 해보는 첫 움직임/);
  assert.match(source, /시간 미차감/);
  assert.match(source, /빈 곳을 누른 채 이동 방향으로 밀어보세요/);
  assert.match(source, /캐릭터를 직접 누를 필요가 없습니다/);
  assert.match(source, /집게 끝으로 연습용 게를 건드리세요/);
  assert.match(source, /drawGuideDottedTipArrow\(context, tip, target, actionTime\)/);
  assert.doesNotMatch(source, /context\.arc\(tip\.x, tip\.y, 17/);
  assert.match(source, /구멍 위에 머물러 호미질하세요/);
  assert.match(source, /호미질 레벨이 높을수록 좋은 결과 확률이 올라갑니다/);
  assert.match(source, /돌을 피해 안전 지점까지 이동하세요/);
  assert.match(source, /if \(tutorialActiveAtFrame\) runtime\.tutorialElapsed \+= dt;\s*else \{\s*runtime\.elapsed \+= dt/);
  assert.match(source, /showPlayerMessage\("일단 저 구멍들을 파봐야겠다\.", 3\)/);
  assert.match(source, /setFirstMoveGuideStep\(guide, "done"\)[\s\S]*?runtime\.spawnClock = 0/);
  assert.match(source, /const cycleSeconds = 2\.25/);
  assert.match(source, /const current = \{ x: from\.x \+ \(to\.x - from\.x\) \* dragProgress, y: from\.y \+ \(to\.y - from\.y\) \* dragProgress \}/);
  assert.match(source, /drawCursorHandIcon\(context, current, angle, alpha\)/);
  assert.match(source, /const handFrom = \{/);
  assert.match(source, /x: handFrom\.x \+ directionX \/ directionLength \* 72/);
  assert.match(source, /drawGuideMarker\(context, handFrom, 29, "빈 곳 어디서든"/);
  assert.match(source, /if \(!inputActive\) \{[\s\S]*?drawGuideDragHand\(context, handFrom, handTo, actionTime\)/);
  assert.match(source, /drawFirstMoveGuide\(context, width, height, runtime, screenPoint, actionTime, joystickRef\.current\.pointerId >= 0\)/);
  assert.doesNotMatch(source, /fillText\("손"/);
  const characterLayer = source.slice(source.indexOf("const lumiTongReach"), source.indexOf("if (runtime.stage === GAEBUL_STAGE"));
  assert.ok(characterLayer.indexOf("drawGatherer") < characterLayer.indexOf("for (const reveal of runtime.clamReveals)"), "clam reveal rewards draw above the gatherer");
  // 복어에 닿으면 출혈과 멈추는 방법을 알리고, 직접 호미질을 끝내면 진흙 지혈로 출혈이 멈춘다.
  assert.doesNotMatch(source, /앗 따가워, 몸이 이상해\./);
  assert.match(source, /if \(pufferTouching && !runtime\.pufferTouching\) \{\s*showPlayerMessage\(MUDFLAT_BLEED_START_MESSAGE, 3\.6\);/);
  assert.match(source, /if \(!wasBleeding && !pufferTouching\) showPlayerMessage\(MUDFLAT_BOSS_BLEED_START_MESSAGE, 3\.6\);/);
  assert.match(source, /runtime\.digsCompleted \+= 1;[\s\S]{0,360}const mudPack = mudflatMudPackBleed\(runtime\.bleedSeconds, runtime\.bleedTickClock\);\s*if \(mudPack\.stopped\) \{\s*runtime\.bleedSeconds = mudPack\.seconds; runtime\.bleedTickClock = mudPack\.tickClock;[\s\S]{0,260}text: "진흙 지혈"[\s\S]{0,120}showPlayerMessage\(MUDFLAT_MUD_PACK_MESSAGE, 2\.6\)/);
  // 호미봇 쪽 채집 코드는 지혈을 부르지 않는다(직접 호미질만 인정).
  assert.equal(source.match(/mudflatMudPackBleed\(/g)?.length, 1);
  // 새 기술 알림은 채집꾼 말풍선과 함께 뜰 때 그 위로 올라가 서로 가리지 않는다.
  assert.match(source, /const bubbleTop = playerBubbleTop === null \? height \/ 2 - 124 : Math\.max\(18, playerBubbleTop - 50\);/);
  assert.match(source, /아 깜짝이야, 여기 돌이 있었네!/);
  assert.match(source, /HIGHEST_STAGE_KEY/);
  assert.match(source, /스테이지 진입 시점의 장비·기술·경험치로 복구됩니다/);
  assert.match(source, /\{Math\.floor\(hud\.hp\)\} \/ \{Math\.floor\(hud\.maxHp\)\}/);
  assert.match(source, /createRadialGradient[\s\S]*?rgba\(3,8,15,0\)/);
  assert.match(source, /const bubbleTop = Math\.max\(18, height \/ 2 - 116/);
  assert.match(styles, /\.ms-touch-hint\{display:none\}/);
  assert.match(source, /function MudflatTopbar/);
  assert.match(source, /className="game-topbar ms-topbar"/);
  assert.match(source, /<h1><span>갯벌에서<\/span>\{" "\}<span>힘이 다했습니다<\/span><\/h1>/);
  assert.match(source, /<span>갯벌에는 여러가지 위험이 도사리고 있습니다\.<\/span><br \/><span>절대로 자만하지 말고 안전한 해루질 하세요\.<\/span>/);
  assert.match(styles, /\.ms-result h1\{word-break:keep-all;text-wrap:balance\}/);
  assert.match(await readFile(new URL("../app/globals.css", import.meta.url), "utf8"), /\.game-title-lockup strong \{[\s\S]*?color: #211d21;/);
  assert.doesNotMatch(source, /paperoid · MUDFLAT ACTION/);
  assert.match(source, /creature\.family === "crab"/);
  // 홈 카드 썸네일은 실제 경기 화면(채집꾼과 게 떼)이다(2026-11 사용자 요청).
  assert.match(await readFile(new URL("../app/page.tsx", import.meta.url), "utf8"), /mudflat-illustrations\/haeru-card\.jpg/);
  assert.doesNotMatch(engineSource, /mudflat-creatures\/small-shrimp\.svg/);
  assert.match(engineSource, /mudflat-creatures\/shrimp\.png/);
  assert.match(engineSource, /mudflat-creatures\/whelk\.png/);
  assert.match(engineSource, /mudflat-creatures\/golbaengi-v2\.png/);
  assert.match(engineSource, /mudflat-creatures\/octopus\.png/);
  assert.match(engineSource, /mudflat-creatures\/flounder\.png/);
  assert.match(engineSource, /requiresHeadlamp: true/);
  assert.match(source, /function drawClamHole\(/);
  assert.match(source, /function drawClamDigging\(/);
  // 호미질 시간 상수는 감독 AI와 함께 쓰도록 mudflat-supervisor.js로 옮겨졌다(값은 그대로 3.1초). 게임은 그 값을 가져다 쓴다.
  assert.match(await readFile(new URL("../app/mudflat-supervisor.js", import.meta.url), "utf8"), /export const GAEBUL_DIG_SECONDS = 3\.1;/);
  assert.match(source, /import \{[^}]*\bGAEBUL_DIG_SECONDS,[^}]*\} from "\.\/mudflat-supervisor\.js";/);
  assert.match(source, /kind === "gaebul" \? GAEBUL_DIG_SECONDS : CLAM_DIG_SECONDS/);
  assert.match(source, /kind === "gaebul" \? MUDFLAT_GAEBUL/);
  assert.match(source, /두 개의 숨구멍을 깊게 파는 중/);
  assert.match(source, /function deepMudStrengthAtPoint\(/);
  assert.match(source, /function drawDeepMudPatches\(/);
  assert.match(source, /const DEEP_MUD_TILE = 250/);
  assert.match(source, /if \(hash < \.32\) return null/);
  assert.match(source, /function deepMudBoundaryScale\(/);
  assert.match(source, /function traceDeepMudBlobPath\(/);
  assert.match(source, /context\.bezierCurveTo\(startX - patch\.radiusX \* \.06/);
  assert.match(source, /deepMudGauge >= 1[\s\S]*?발이 깊게 빠졌다!/);
  assert.match(source, /mudBootLevel = Math\.max\(runtime\.levels\.boots/);
  assert.match(source, /runtime\.mudPrints\.push\(/);
  assert.match(source, /mudflatClamRewardForRoll/);
  assert.match(source, /openingWaveRemaining: mudflatOpeningWaveCount\(campaign\.stage, campaign\.mode\)/);
  assert.match(source, /spawnCreature\(width, height, false, true\)/);
  assert.match(source, /mudflatStageSpawnInterval\(runtime\.stage, runtime\.mode, regularInterval\)/);
  assert.match(source, /mudflatOpeningCreatureSpeedMultiplier\(runtime\.stage, runtime\.elapsed, template\.id, runtime\.mode\)/);
  assert.match(source, /const spawnPufferEvent =/);
  assert.match(source, /const spawnCrabRush =/);
  assert.match(source, /const crabsPerRow = mudflatCrabRushCrabsPerRow\(runtime\.stage, runtime\.elapsed\)/);
  assert.match(source, /for \(let row = 0; row < rows; row \+= 1\)[\s\S]*?for \(let column = 0; column < crabsPerRow; column \+= 1\)/);
  assert.match(source, /const spawnMudZombieEvent =/);
  assert.match(source, /const spawnJellyfish =/);
  assert.match(source, /const spawnSeafoodSwarm =/);
  assert.match(source, /spawnSeafoodSwarm\(width, height\)/);
  assert.match(source, /if \(runtime\.stage >= 6\)/);
  assert.match(source, /mudflatSeafoodSwarmInterval\(runtime\.stage, runtimeRandom\(runtime\), runtimeRandom\(runtime\)\)/);
  assert.match(source, /eventKind: "jellyfish", uncollectible: true/);
  assert.match(source, /creature\.eventKind === "crab-line"/);
  assert.match(source, /runtime\.jellyPoisonSeconds = Math\.max\(runtime\.jellyPoisonSeconds, 4\)/);
  assert.match(source, /creature\.hp = creature\.maxHp/);
  assert.match(source, /runtime\.jellyfishClock \+= mudflatJellyfishInterval\(runtime\.stage\)/);
  assert.doesNotMatch(source, /showPlayerMessage\([^\n]*(복어 무리|게 무리|좀비|해파리)/);
  assert.match(source, /function applyClamHarvestReward\(/);
  assert.ok((source.match(/applyClamHarvestReward\(/g) ?? []).length >= 3, "normal digging and five-tap QA use the shared pearl reward path");
  assert.match(source, /mudflatPearlTestTapProgress\(tapState\.count, tapState\.lastTapAt, event\.timeStamp\)/);
  assert.match(source, /반짝이는 진주를 찾아냈다! 정말 귀한 보물이야\./);
  assert.match(source, /귀한 보물을 발견했습니다!/);
  assert.match(source, /pearl-reveal/);
  assert.match(styles, /\.ms-pearl-celebration\{/);
  assert.match(styles, /@keyframes ms-pearl-card/);
  assert.match(source, /const clamSize = clamGrade\?\.visualSize \?\? 42/);
  assert.match(source, /context\.rotate\(Math\.PI \/ 2\)/);
  assert.match(source, /isVertical \? " is-vertical" : ""/);
  assert.match(source, /equipment\.headlamp/);
  assert.match(source, /function drawGatherer\([^)]*hasHeadlamp: boolean/);
  assert.match(source, /lumi-side-tongs-walk-transparent\.png/);
  assert.match(source, /lumi-front-tongs-walk-transparent\.png/);
  assert.match(source, /runtime\.player\.walking = Math\.hypot\(inputX, inputY\) > \.05/);
  assert.match(source, /runtime\.mode === "normal" && characterId !== "lumi" && \(runtime\.levels\.tongs \?\? 0\) > 0/);
  assert.match(source, /runtime\.equipment\.headlamp \?\? 0\) > 0/);
  assert.match(source, /rgba\(255,232,151,\.27\)/);
  assert.match(source, /rgba\(164,105,193,\.24\)/);
  assert.match(source, /color: "#aa72c6"/);
  assert.doesNotMatch(source, /color: "#8fdac5"/);
  assert.doesNotMatch(source, /const grid = 80/);
  assert.match(styles, /touch-action:none/);
  assert.match(styles, /data-game-id="mudflat-survivor"/);
  assert.doesNotMatch(styles, /\.ms-tools b\{display:none\}/);
});

test("distributes persistent stage-three water channels without adding recurring floods", () => {
  const profile = mudflatStageProfile(3);
  assert.equal(profile.waterChannels, true);
  assert.ok(profile.modifiers.includes("물골"));
  assert.equal(profile.rockMultiplier, 1.55);
  assert.equal(mudflatStageStats(3).rockLimit, 100);
  assert.equal(mudflatStageStats(4).rockLimit, 100);
  assert.equal(mudflatStageStats(8).rockLimit, 100);
  assert.equal(mudflatStageStats(1).rockLimit, 13);
  assert.equal(profile.tideInterval, 0);
  assert.equal(profile.safeZone, "none");
  assert.equal(profile.mosquitoes, true);
  const lanes = mudflatWaterChannelLanes(-3000, 3000, 3);
  assert.ok(lanes.length > 6 && lanes.some((lane) => lane < 0) && lanes.some((lane) => lane > 0));
  for (const y of [-2400, -173, 0, 417, 3200]) {
    for (const lane of lanes) {
      const x = mudflatWaterChannelCenterX(y, 3, lane);
      const halfWidth = mudflatWaterChannelHalfWidth(3, lane);
      assert.equal(mudflatInWaterChannel(x, y, 3), true);
      assert.equal(mudflatInWaterChannel(x + halfWidth - 1, y, 3), true);
      assert.equal(mudflatInWaterChannel(x + halfWidth + 1, y, 3), false);
      assert.ok(mudflatWaterChannelLanes(x - 180, x + 180, 3).includes(lane));
      assert.equal(mudflatWaterChannelCenterX(y, 3, lane), x, "camera movement must not regenerate terrain");
      const nextX = mudflatWaterChannelCenterX(y, 3, lane + 1);
      assert.equal(mudflatInWaterChannel((x + nextX) / 2, y, 3), false, "leave dry routes between channels");
    }
  }
  assert.ok(mudflatWaterChannelLanes(100000, 100390, 3).length <= 3, "render only nearby lanes, even far from the start");
  assert.deepEqual(mudflatWaterChannelLanes(-3000, 3000, 2), [0]);
  assert.deepEqual(mudflatWaterChannelLanes(-3000, 3000, 8), [0, 1]);
  assert.deepEqual(mudflatWaterChannelLanes(-3000, 3000, 1), []);
});

test("scales mosquito nuisance chance by stage and applies both run and timing gates", () => {
  const expected = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9];
  expected.forEach((chance, index) => assert.ok(Math.abs(mudflatMosquitoChance(index + 1) - chance) < Number.EPSILON));
  assert.equal(mudflatMosquitoChance(11), .9);
  assert.equal(mudflatMosquitoChance(99), .9);
  assert.equal(mudflatMosquitoRunEnabled(1, 0), false);
  assert.equal(mudflatMosquitoRunEnabled(2, .099), true);
  assert.equal(mudflatMosquitoRunEnabled(2, .1), false);
  assert.equal(mudflatMosquitoRunEnabled(10, .899), true);
  assert.equal(mudflatMosquitoAppears(8, false, 0), false, "a mosquito-free run must stay mosquito-free");
  assert.equal(mudflatMosquitoAppears(3, true, .199), true);
  assert.equal(mudflatMosquitoAppears(3, true, .2), false);
});

test("uses official classic Battleship fleet and American checkers crowning", async () => {
  let seed = 4711;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const fleet = createBattleshipFleet(random);
  assert.equal(BATTLESHIP_SEA_SIZE, 10);
  assert.deepEqual(fleet.ships.map((ship) => ship.length), BATTLESHIP_SHIP_LENGTHS);
  assert.equal(fleet.cells.size, 17);
  for (const ship of fleet.ships) {
    const rows = new Set(ship.map((cell) => Math.floor(cell / BATTLESHIP_SEA_SIZE)));
    const cols = new Set(ship.map((cell) => cell % BATTLESHIP_SEA_SIZE));
    assert.ok(rows.size === 1 || cols.size === 1);
  }
  const sunkShots = new Set(fleet.ships[0]);
  assert.equal(battleshipRemainingShips(fleet, sunkShots), 4);

  const battleshipSource = await readFile(new URL("../app/more-games.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(battleshipSource, /style=\{\{ "--sea-size": SEA_SIZE \} as CSSProperties\}/);
  assert.match(battleshipSource, /theme: "reversi" \| "mancala" \| "checkers" \| "battleship"/);
  assert.match(battleshipSource, /명중한 방향을 추리하세요/);
  assert.match(battleshipSource, /다섯 척을 모두 격침하세요/);
  assert.match(styles, /grid-template-columns: repeat\(var\(--sea-size\), minmax\(0, 1fr\)\)/);
  assert.match(styles, /grid-template-rows: repeat\(var\(--sea-size\), minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.learning-modal\.battleship \{ --learning-color: #277da3; --learning-soft: #e3f3f8; --learning-dark: #173f52; \}/);
  assert.match(styles, /\.learning-modal\.battleship \.tutorial-visual/);
  assert.doesNotMatch(styles, /\.sea-grid button\.ship/);
  assert.doesNotMatch(battleshipSource, /className=\{`\$\{!conceal && ship \? "ship"/);

  const board = Array(64).fill(0);
  board[17] = 1;
  board[10] = 2;
  board[12] = 2;
  const firstJump = checkerMoves(board, 1).find((move) => move.from === 17 && move.to === 3);
  assert.ok(firstJump);
  const crowned = applyCheckerMove(board, firstJump);
  assert.equal(crowned.crowned, true);
  assert.equal(crowned.board[3], 3);
  assert.ok(checkerMoves(crowned.board, 1, 3).some((move) => move.capture !== undefined));
  assert.equal(crowned.crowned, true, "끝줄에서 킹이 된 순간에는 추가 잡기가 있어도 차례가 끝나야 합니다.");
});

test("renders the 64-cell Reversi board as a complete 8 by 8 grid", async () => {
  const gameSource = await readFile(new URL("../app/more-games.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(gameSource, /Array\.from\(\{ length: 64 \}/);
  assert.match(gameSource, /aria-label="8 곱하기 8 리버시 판"/);
  assert.match(styles, /\.reversi-board\s*\{[\s\S]*?grid-template-columns:\s*repeat\(8, minmax\(0, 1fr\)\);[\s\S]*?grid-template-rows:\s*repeat\(8, minmax\(0, 1fr\)\);/);
});

test("documents audited classic variants and player choices", async () => {
  const source = await readFile(new URL("../app/classic-games.tsx", import.meta.url), "utf8");

  assert.match(source, /상대 말을 두 개 이하로 줄이거나 상대가 합법적으로 움직일 수 없게 만들면 승리/);
  assert.match(source, /지역마다 다른 전통 고누 가운데, 네 줄 말판/);
  assert.match(source, /더블식스 28장을 쓰는 2인 드로우 도미노/);
  assert.match(source, /패를 어느 쪽에 놓을까요/);
  assert.match(source, /각자 주사위 하나를 굴려 선수를 정하세요/);
  assert.match(source, /가능하면 두 눈을 모두 사용해야 하며/);
  assert.match(source, /하나만 쓸 수 있다면 더 높은 눈을 사용/);
  assert.match(source, /더블링 큐브와 매치 점수는 사용하지 않습니다/);
});

test("matches the official IELLO 2016 Diamant relic variant", async () => {
  const source = await readFile(new URL("../app/incan-gold-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(source, /잉카의 다이아몬드/);
  assert.match(source, /\[1, 2, 3, 4, 5, 5, 7, 7, 9, 11, 11, 13, 14, 15, 17\]/);
  assert.match(source, /\[5, 7, 8, 10, 12\]/);
  assert.match(source, /IELLO 2016 규칙/);
  assert.match(source, /총점이 같으면 해당 탐험가들이 공동 승리/);
  assert.match(source, /scrollIntoView\(\{ behavior: "smooth", block: "nearest", inline: "center" \}\)/);
  assert.match(source, /aria-current=\{latest \? "step" : undefined\}/);
  assert.match(source, /latest-card-label/);
  assert.match(source, /남은 보석 \{card\.remaining\}/);
  assert.match(source, /카드 위 보석/);
  assert.doesNotMatch(source, /길에 \{card\.remaining\}|길의 보석|redistributeTrail/);
  assert.match(styles, /\.cave-card\.latest[\s\S]*?incan-latest-glow/);
  assert.match(styles, /\.cave-card > small \{[\s\S]*?font-size: 12px;[\s\S]*?white-space: nowrap;/);

  const cards = [
    { id: "a", type: "treasure", remaining: 3 },
    { id: "b", type: "hazard", hazard: "뱀" },
    { id: "c", type: "treasure", remaining: 2 },
    { id: "d", type: "treasure", remaining: 1 },
  ];
  const distributed = distributeRemainingGemsAcrossCards(cards, 4);
  assert.deepEqual(distributed.filter((card) => card.type === "treasure").map((card) => card.remaining), [2, 1, 1]);
  assert.equal(distributed.reduce((sum, card) => sum + (card.type === "treasure" ? card.remaining : 0), 0), 4);
});

test("offers all four standard Janggi horse-elephant setups", async () => {
  const source = await readFile(new URL("../app/janggi-game.tsx", import.meta.url), "utf8");

  assert.match(source, /안상 차림/);
  assert.match(source, /바깥상 차림/);
  assert.match(source, /왼상 차림/);
  assert.match(source, /오른상 차림/);
  assert.match(source, /이 차림으로 대국 시작/);
});

test("makes Janggi start action prominent and varies the AI setup", async () => {
  const source = await readFile(new URL("../app/janggi-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(source, /className="janggi-start-button"[\s\S]*?차림 선택 완료 · AI 차림 무작위[\s\S]*?이 차림으로 대국 시작/);
  assert.match(source, /setupKeys\.filter\(\(setup\) => setup !== previous\)/);
  assert.match(source, /randomJanggiSetup\(previousHanSetup\.current\)/);
  assert.match(styles, /\.janggi-setup-picker \.janggi-start-button[\s\S]*?animation: janggi-start-glow/);
});

test("starts every game at the top and keeps the latest Janggi AI piece distinct", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(pageSource, /if \(!activeGame\) return;[\s\S]*?window\.scrollTo\(\{ top: 0, left: 0, behavior: "auto" \}\)/);
  assert.match(pageSource, /window\.requestAnimationFrame\(scrollGameToTop\)/);
  assert.match(pageSource, /return installGameRefreshGuard\(document, window\)/);
  assert.match(styles, /html\.paperoid-game-active:not\(:has\(\.game-readability-scope \[data-game-menu\]\)\)[\s\S]*?overscroll-behavior-y: none/);
  assert.match(styles, /\.janggi-board button\.opponent-to \.janggi-piece \{[\s\S]*?background: #d9ba85/);
});

test("allows native refresh in game menus, protects play, and releases the guard on exit", () => {
  let menuVisible = true;
  const classes = new Set();
  const listeners = new Map();
  const root = { scrollTop: 0, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } };
  const document = { documentElement: root, querySelector: () => menuVisible ? {} : null };
  const window = {
    scrollY: 0,
    addEventListener: (type, listener, options) => {
      if (type === "touchmove") assert.equal(options.passive, false);
      listeners.set(type, listener);
    },
    removeEventListener: (type, listener) => {
      assert.equal(listeners.get(type), listener);
      listeners.delete(type);
    },
  };
  const touch = (type, positions, cancelable = true, target = null) => {
    let prevented = false;
    listeners.get(type)?.({ target, touches: positions.map((clientY) => ({ clientY })), cancelable, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  const pull = () => { touch("touchstart", [50]); return touch("touchmove", [140]); };
  const cleanup = installGameRefreshGuard(document, window);
  assert.ok(classes.has("paperoid-game-active"));
  assert.equal(pull(), false, "menu keeps the native downward gesture");
  menuVisible = false;
  assert.equal(pull(), true, "starting play immediately protects progress");
  menuVisible = true;
  assert.equal(pull(), false, "returning to the same game's menu restores refresh");
  menuVisible = false;
  window.scrollY = 80;
  assert.equal(pull(), false, "ordinary page scrolling stays available");
  window.scrollY = 0;
  root.scrollTop = 80;
  assert.equal(pull(), false);
  root.scrollTop = 0;
  touch("touchstart", [140]);
  assert.equal(touch("touchmove", [50]), false, "upward swipes are not blocked");
  // A scrolled panel inside the game (e.g. StarDraft's production list) scrolls back up with a downward drag.
  const panel = { nodeType: 1, scrollTop: 120, parentElement: root };
  const card = { nodeType: 1, scrollTop: 0, parentElement: panel };
  touch("touchstart", [50], true, card);
  assert.equal(touch("touchmove", [140], true, card), false, "a scrolled panel keeps its downward drag");
  panel.scrollTop = 0;
  touch("touchstart", [50], true, card);
  assert.equal(touch("touchmove", [140], true, card), true, "a panel already at its top still blocks pull-to-refresh");
  touch("touchstart", [50]);
  assert.equal(touch("touchmove", [140], false), false, "non-cancelable events are left alone");
  touch("touchstart", [50, 60]);
  assert.equal(touch("touchmove", [140, 150]), false, "pinch gestures are not blocked");
  assert.equal(touch("touchmove", [140]), false, "a remaining finger does not reuse a stale start");
  for (const end of ["touchend", "touchcancel"]) {
    touch("touchstart", [50]);
    touch(end, []);
    assert.equal(touch("touchmove", [140]), false);
  }
  cleanup();
  assert.equal(classes.size, 0);
  assert.equal(listeners.size, 0);
  assert.equal(pull(), false, "leaving the game restores unrestricted home refresh");
});

test("shows home games as a compact grid and keeps popular recommendations distinct from recent games", async () => {
  const [pageSource, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(pageSource, /window\.history\.scrollRestoration = "manual"/);
  assert.doesNotMatch(pageSource, /track\.scrollLeft = 0/);
  assert.match(pageSource, /window\.addEventListener\("pageshow", resetHomeView\)/);
  assert.match(pageSource, /setShowAllGames\(false\)/);
  assert.match(pageSource, /window\.localStorage\.removeItem\(SHOW_ALL_GAMES_STORAGE_KEY\)/);
  assert.match(pageSource, /key="recent-games"/);
  assert.match(pageSource, /key="popular-recommendation-games"/);
  assert.match(pageSource, /const RECENT_GAME_DISPLAY_LIMIT = 2/);
  assert.match(pageSource, /const HOME_CATEGORY_PREVIEW_LIMIT = 6/);
  assert.match(pageSource, /const recentGames = recentIds[\s\S]*?\.slice\(0, RECENT_GAME_DISPLAY_LIMIT\)/);
  assert.match(pageSource, /const recentGameIdSet = new Set\(recentGames\.map\(\(game\) => game\.id\)\)/);
  assert.match(pageSource, /!recentGameIdSet\.has\(game\.id\)/);
  assert.match(pageSource, /const \[homeCategory, setHomeCategory\] = useState<Category>\("전체"\)/);
  assert.match(pageSource, /const featuredHomeGameIds = new Set\([\s\S]*?recentGames[\s\S]*?popularRecommendationGames[\s\S]*?favoriteGames/);
  assert.match(pageSource, /const categoryPreviewGames = availableGames[\s\S]*?!featuredHomeGameIds\.has\(game\.id\)[\s\S]*?homeCategory === "전체"[\s\S]*?\.slice\(0, HOME_CATEGORY_PREVIEW_LIMIT\)/);
  assert.match(pageSource, /onClick=\{\(\) => setHomeCategory\(item\)\}/);
  assert.match(pageSource, /onClick=\{\(\) => openFinder\(homeCategory\)\}/);
  assert.match(pageSource, /className="game-shelf-count">\{games\.length\}/);
  assert.match(styles, /\.game-shelf-track\s*\{[\s\S]*?grid-auto-flow:\s*row;[\s\S]*?grid-template-columns:\s*repeat\(auto-fill, minmax\(190px, 216px\)\);[\s\S]*?overflow:\s*visible;/);
  assert.match(styles, /\.home-category-preview-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)\);/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.game-shelf-track\s*\{[\s\S]*?grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.home-category-preview-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(styles, /\.shelf-game-card\s*\{[\s\S]*?height:\s*78px;/);
  assert.match(styles, /@media \(max-width: 700px\)[\s\S]*?\.shelf-game-card\s*\{[\s\S]*?height:\s*68px;/);
});

test("balances distinct AI personalities automatically in Seven Civilizations", async () => {
  const strategyIds = Object.keys(SW_AI_STRATEGIES);
  for (const playerCount of [3, 4, 5, 6, 7]) {
    const strategies = swAssignAiStrategies(playerCount, () => 0.37);
    assert.equal(strategies.length, playerCount - 1);
    assert.ok(strategies.every((strategy) => strategyIds.includes(strategy)));
    const counts = strategyIds.map((strategy) => strategies.filter((entry) => entry === strategy).length);
    assert.ok(Math.max(...counts) - Math.min(...counts) <= 1);

    const game = swCreateGame(playerCount, () => 0.37);
    assert.deepEqual(game.players.slice(1).map((player) => player.strategy), game.aiStrategies);
  }

  const source = await readFile(new URL("../app/seven-wonders-game.tsx", import.meta.url), "utf8");
  assert.match(source, /성향을 균형 있게 자동 배정합니다/);
  assert.match(source, /AI 성향 · \{SW_AI_STRATEGIES\[player\.strategy\]\.label\}/);
  assert.doesNotMatch(source, /<legend>AI 전략<\/legend>|setDifficulty/);
  assert.equal((source.match(/<strong>7대 문명<\/strong>/g) ?? []).length, 3);
});

test("runs a complete 3-to-7 player Seven Wonders draft", () => {
  for (const playerCount of [3, 4, 5, 6, 7]) {
    for (const age of [1, 2, 3]) {
      const deck = swBuildAgeDeck(age, playerCount, () => 0.42);
      assert.equal(deck.length, playerCount * 7);
      assert.equal(new Set(deck.map((card) => card.id)).size, deck.length);
      if (age === 3) {
        assert.equal(deck.filter((card) => card.color === "purple").length, playerCount + 2);
      }
    }

    let game = swCreateGame(playerCount, () => 0.37);
    assert.equal(game.players.length, playerCount);
    assert.ok(game.hands.every((hand) => hand.length === 7));
    assert.ok(game.hands[0].some((card) => swCanBuildCard(game.players, 0, card)));
    assert.equal(typeof swScorePlayer(game.players[0], game.players).total, "number");

    let turns = 0;
    while (game.phase !== "finished" && turns < 20) {
      const choices = game.players.map((_, playerIndex) => {
        const choice = swChooseAiSelection(game, playerIndex);
        assert.ok(["build", "wonder", "discard"].includes(choice.action));
        assert.ok(choice.cardIndex >= 0 && choice.cardIndex < game.hands[playerIndex].length);
        return choice;
      });
      game = swResolveSelections(game, choices);
      turns += 1;
    }

    assert.equal(turns, 18);
    assert.equal(game.phase, "finished");
    assert.equal(game.result.length, playerCount);
    assert.deepEqual(game.result, swFinalRanking(game.players));
    assert.ok(game.result.every((entry) => Number.isFinite(entry.score.total)));
    assert.ok(game.players.every((player) => player.conflict.length <= 6));
    assert.ok(game.players.flatMap((player) => player.conflict).every((token) => [-1, 1, 3, 5].includes(token)));
  }
});

test("applies official Seven Wonders trade sources and shared-victory tiebreak", () => {
  const game = swCreateGame(3, () => 0.37);
  const [human, left, right] = game.players;
  human.coins = 10;
  human.production.wood = 0;
  human.tradeProduction.wood = 0;
  left.production.wood = 2;
  left.tradeProduction.wood = 1;
  right.production.wood = 0;
  right.tradeProduction.wood = 0;

  assert.ok(swPaymentForCost(game.players, 0, { wood: 1 }));
  assert.equal(swPaymentForCost(game.players, 0, { wood: 2 }), null);

  for (const player of game.players) {
    player.cards = [];
    player.stages = [];
    player.conflict = [];
    player.coins = 3;
  }
  const winners = swWinningEntries(game.players);
  assert.equal(winners.length, 3);
  game.players[1].coins = 4;
  assert.deepEqual(swWinningEntries(game.players).map((entry) => entry.playerId), [1]);
});

test("runs Camel Up stacking, pyramid legs, and 3-to-8 player races", () => {
  const stacked = cuCreateGame(3, "balanced", () => 0.2);
  stacked.track = Object.fromEntries(Object.keys(stacked.track).map((position) => [position, []]));
  stacked.track[2] = ["red", "yellow", "green"];
  const moved = cuMoveCamel(stacked, "yellow", 2);
  assert.deepEqual(moved.track[2], ["red"]);
  assert.deepEqual(moved.track[4], ["yellow", "green"]);
  assert.deepEqual(cuRanking(moved.track).slice(0, 3), ["green", "yellow", "red"]);

  const gray = cuCreateGame(3, "balanced", () => 0.2);
  gray.track = Object.fromEntries(Object.keys(gray.track).map((position) => [position, []]));
  gray.track[10] = ["black", "red"];
  gray.track[14] = ["white"];
  gray.dice = ["gray"];
  gray.currentPlayer = 0;
  const sequence = [0, 0, 0];
  const grayMoved = cuRollPyramid(gray, 0, () => sequence.shift() ?? 0);
  assert.deepEqual(grayMoved.track[10], ["black", "red"]);
  assert.deepEqual(grayMoved.track[13], ["white"]);

  for (const playerCount of [3, 4, 5, 6, 7, 8]) {
    let game = cuCreateGame(playerCount, "sharp", Math.random);
    let turns = 0;
    while (game.phase !== "finished" && turns < 500) {
      game = cuChooseAiAction(game, game.currentPlayer, Math.random);
      turns += 1;
    }
    assert.equal(game.phase, "finished");
    assert.equal(game.standings.length, playerCount);
    assert.ok(game.standings.every((player) => player.coins >= 0));
    assert.ok(game.leg >= 1);
  }

  const roll = cuCreateGame(3, "balanced", () => 0.1);
  const afterRoll = cuRollPyramid(roll, 0, () => 0);
  assert.equal(afterRoll.revealed.length, 1);
  assert.equal(afterRoll.players[0].pyramidTickets, 1);
});

test("runs Tichu combinations, team rounds, and a complete match", () => {
  const deck = tichuBuildDeck();
  assert.equal(deck.length, 56);
  assert.equal(new Set(deck.map((card) => card.id)).size, 56);
  assert.equal(deck.filter((card) => card.special).length, 4);
  assert.equal(deck.reduce((sum, card) => sum + card.points, 0), 100);

  const cards = Object.fromEntries(deck.map((card) => [card.id, card]));
  assert.equal(tichuClassify([cards["jade-8"], cards["sword-8"]]).type, "pair");
  assert.equal(tichuClassify([cards["jade-7"], cards["sword-7"], cards["pagoda-7"], cards["star-7"]]).type, "bomb");
  assert.equal(tichuClassify([cards["jade-3"], cards["jade-4"], cards["jade-5"], cards["jade-6"], cards["jade-7"]]).label, "스트레이트 플러시 폭탄");
  assert.equal(tichuClassify([cards["jade-9"], cards["sword-9"], cards["pagoda-9"], cards["jade-4"], cards.phoenix]).type, "full-house");

  const bombGame = tichuCreateGame("balanced", 500, () => 0.4);
  bombGame.phase = "playing";
  bombGame.currentPlayer = 1;
  bombGame.currentCombo = tichuClassify([cards["jade-14"]]);
  bombGame.table = [{ playerId: 1, cards: [cards["jade-14"]], combo: bombGame.currentCombo }];
  bombGame.lastPlayer = 1;
  bombGame.players[0].hand = [cards["jade-7"], cards["sword-7"], cards["pagoda-7"], cards["star-7"], cards["jade-2"]];
  const bombed = tichuBomb(bombGame, 0, ["jade-7", "sword-7", "pagoda-7", "star-7"]);
  assert.equal(bombed.currentCombo.type, "bomb");
  assert.equal(bombed.lastPlayer, 0);
  assert.equal(bombed.players[0].hand.length, 1);

  let seed = 20260730;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  let game = tichuCreateGame("sharp", 500, random);
  let actions = 0;
  let rounds = 0;
  while (game.phase !== "finished" && actions < 5000) {
    if (game.phase === "grand") game = tichuCompleteGrand(game, false);
    else if (game.phase === "passing") game = tichuResolvePassing(game, game.players[0].hand.slice(0, 3).map((card) => card.id));
    else if (game.phase === "playing") game = tichuChooseAiAction(game, game.currentPlayer, random);
    else if (game.phase === "dragon-choice") game = tichuGiveDragonTrick(game, 1);
    else if (game.phase === "round-end") {
      rounds += 1;
      game = tichuNextRound(game, random);
    }
    actions += 1;
  }
  assert.equal(game.phase, "finished");
  assert.ok(game.scores.some((score) => score >= 500));
  assert.ok(game.round >= 1);
  assert.ok(rounds < 30);
  assert.ok(actions < 5000);
});

test("applies official Tichu declaration, Dragon, double-win, and tie rules", () => {
  const deckById = Object.fromEntries(tichuBuildDeck().map((card) => [card.id, card]));
  let passing = tichuCompleteGrand(tichuCreateGame("balanced", 1000, () => 0.37), false);
  passing = tichuDeclare(passing, 0);
  assert.equal(passing.phase, "passing");
  assert.equal(passing.declarations[0].type, "tichu");

  let dragon = tichuCompleteGrand(tichuCreateGame("balanced", 1000, () => 0.31), false);
  dragon = tichuResolvePassing(dragon, dragon.players[0].hand.slice(0, 3).map((card) => card.id));
  dragon.phase = "playing";
  dragon.currentPlayer = 3;
  dragon.table = [{
    playerId: 0,
    cards: [deckById.dragon],
    combo: { type: "single", count: 1, strength: 16, label: "싱글" },
  }];
  dragon.currentCombo = dragon.table[0].combo;
  dragon.lastPlayer = 0;
  dragon.passes = [1, 2];
  dragon = tichuPass(dragon, 3);
  assert.equal(dragon.phase, "dragon-choice");
  dragon = tichuGiveDragonTrick(dragon, 1);
  assert.equal(dragon.phase, "playing");
  assert.ok(dragon.players[1].tricks.some((card) => card.special === "dragon"));

  let tied = tichuCompleteGrand(tichuCreateGame("balanced", 1000, () => 0.23), false);
  tied = tichuResolvePassing(tied, tied.players[0].hand.slice(0, 3).map((card) => card.id));
  tied.phase = "playing";
  tied.scores = [800, 1000];
  tied.finishOrder = [0];
  tied.players[0].hand = [];
  tied.players[2].hand = [deckById["jade-2"]];
  tied.currentPlayer = 2;
  tied.currentCombo = null;
  tied.table = [];
  tied.lastPlayer = null;
  tied = tichuPlay(tied, 2, ["jade-2"]);
  assert.equal(tied.roundResult.doubleVictory, true);
  assert.deepEqual(tied.scores, [1000, 1000]);
  assert.equal(tied.phase, "round-end");
});

test("runs Cashflow Escape financial statements, debt, and 2-to-6 player journeys", () => {
  assert.equal(CFE_INNER_TRACK.length, 24);
  assert.ok(CFE_DEALS.some((deal) => deal.category === "realestate"));
  assert.ok(CFE_DEALS.some((deal) => deal.category === "stock"));
  assert.ok(CFE_DEALS.some((deal) => deal.category === "business"));

  const financeGame = cfeCreateGame(2, "balanced", () => 0.3);
  const before = cfeFinancials(financeGame.players[0]);
  assert.equal(financeGame.players[0].cash, financeGame.players[0].profession.savings + before.monthlyCashflow);
  const debt = financeGame.players[0].liabilities.find((item) => item.balance <= financeGame.players[0].cash);
  if (debt) {
    const repaid = cfeRepayLiability(financeGame, 0, debt.id);
    const after = cfeFinancials(repaid.players[0]);
    assert.equal(after.totalExpenses, before.totalExpenses - debt.payment);
    assert.equal(repaid.players[0].cash, financeGame.players[0].cash - debt.balance);
  }
  const borrowed = cfeBorrow(financeGame, 0, 100);
  assert.equal(borrowed.players[0].bankLoan, 100);
  assert.equal(cfeFinancials(borrowed.players[0]).totalExpenses, before.totalExpenses + 10);

  const pending = cfeCreateGame(2, "balanced", () => 0.2);
  pending.pending = { kind: "deal", playerId: 0, card: CFE_DEALS[0] };
  pending.players[0].cash = CFE_DEALS[0].cost + 100;
  const invested = cfeResolvePending(pending, 0, "buy");
  assert.equal(invested.players[0].assets.length, 1);
  assert.equal(cfeFinancials(invested.players[0]).assetIncome, CFE_DEALS[0].income);
  assert.match(invested.log.at(-1), /현금 -\d+만원 · 자산소득 \+\d+만원/);

  const marketGame = cfeCreateGame(2, "balanced", () => 0.2);
  marketGame.players[0].assets = CFE_DEALS.map((deal) => ({ ...deal, income: 0, acquiredTurn: 1 }));
  marketGame.players[0].position = 2;
  const arrivedAtMarket = cfeRoll(marketGame, 0, () => 0);
  assert.equal(arrivedAtMarket.pending?.kind, "market");
  assert.match(arrivedAtMarket.log.at(-1), /시장 변화 · .+ — .+/);
  const sold = cfeResolvePending(arrivedAtMarket, 0, "sell", arrivedAtMarket.pending.assetIds[0]);
  assert.match(sold.log.at(-1), /결정 · .+ 적용 · .+ 매각 · 현금 \+\d+만원 · 자산소득 -\d+만원/);

  for (const playerCount of [2, 3, 4, 5, 6]) {
    let seed = 9070 + playerCount;
    const random = () => {
      seed = (seed * 48271) % 2147483647;
      return seed / 2147483647;
    };
    let game = cfeCreateGame(playerCount, "sharp", random);
    let actions = 0;
    while (game.phase !== "finished" && actions < 10000) {
      if (game.pending && game.pending.playerId !== game.currentPlayer) {
        const pendingPlayer = game.players[game.pending.playerId];
        const choice = game.pending.kind === "opportunity" ? "small"
          : game.pending.kind === "vision" && pendingPlayer.cash >= game.pending.dream.cost ? "buy"
          : "skip";
        game = cfeResolvePending(game, game.pending.playerId, choice);
      } else {
        game = cfeChooseAiAction(game, game.currentPlayer, random);
      }
      actions += 1;
    }
    assert.equal(game.phase, "finished", `${playerCount}인 게임이 완주되어야 합니다.`);
    assert.ok(game.winner >= 0 && game.winner < playerCount);
    assert.equal(game.standings.length, playerCount);
    assert.ok(game.players.some((player) => player.stage === "growth"));
    assert.ok(actions < 10000);
  }
});

test("matches official Cashflow movement, charity, downsize, and Fast Track rules", () => {
  const opportunityGame = cfeCreateGame(2, "balanced", () => 0.2);
  const opportunity = cfeRoll(opportunityGame, 0, () => 0);
  assert.equal(opportunity.pending?.kind, "opportunity");
  const smallDeal = cfeResolvePending(opportunity, 0, "small");
  assert.equal(smallDeal.pending?.kind, "deal");
  assert.equal(smallDeal.pending?.card.size, "small");

  const charityGame = cfeCreateGame(2, "balanced", () => 0.2);
  charityGame.players[0].position = 5;
  const charity = cfeRoll(charityGame, 0, () => 0);
  assert.equal(charity.pending?.kind, "charity");
  assert.equal(charity.pending.amount, Math.ceil(cfeFinancials(charity.players[0]).totalIncome * 0.1));
  const charityAccepted = cfeResolvePending(charity, 0, "accept");
  charityAccepted.currentPlayer = 0;
  charityAccepted.players[0].position = 6;
  const rolls = [0, 0.5];
  const twoDice = cfeRoll(charityAccepted, 0, () => rolls.shift(), 2);
  assert.deepEqual(twoDice.lastRoll.values, [1, 4]);
  assert.equal(twoDice.lastRoll.used, 5);
  assert.equal(twoDice.players[0].charityTurns, 2);

  const paydayGame = cfeCreateGame(2, "balanced", () => 0.2);
  paydayGame.players[0].position = 22;
  const paydayBefore = paydayGame.players[0].cash;
  const paydayFlow = cfeFinancials(paydayGame.players[0]).monthlyCashflow;
  const passedPayday = cfeRoll(paydayGame, 0, () => 0.2);
  assert.equal(passedPayday.players[0].position, 0);
  assert.equal(passedPayday.players[0].cash, paydayBefore + paydayFlow);

  const downsizeGame = cfeCreateGame(2, "balanced", () => 0.2);
  downsizeGame.players[0].position = 16;
  downsizeGame.players[0].charityTurns = 2;
  downsizeGame.players[0].cash = 5000;
  const expenses = cfeFinancials(downsizeGame.players[0]).totalExpenses;
  const downsized = cfeRoll(downsizeGame, 0, () => 0, 1);
  assert.equal(downsized.players[0].cash, 5000 - expenses);
  assert.equal(downsized.players[0].skipTurns, 2);
  assert.equal(downsized.players[0].charityTurns, 0);

  const fastGame = cfeCreateGame(2, "balanced", () => 0.2);
  const player = fastGame.players[0];
  const requiredIncome = cfeFinancials(player).totalExpenses + 1;
  player.assets = [{ ...CFE_DEALS[0], income: requiredIncome, acquiredTurn: 1 }];
  const fast = cfeRoll(fastGame, 0, () => 0);
  assert.equal(fast.players[0].stage, "growth");
  assert.equal(fast.lastRoll.values.length, 2);
  assert.equal(fast.players[0].growthIncome, requiredIncome * 100);
  assert.equal(fast.players[0].growthTarget, requiredIncome * 100 + 5000);
  const loanAttempt = cfeBorrow(fast, 0, 100);
  assert.equal(loanAttempt.players[0].bankLoan, fast.players[0].bankLoan);

  const fastCharityGame = cfeCreateGame(2, "balanced", () => 0.2);
  Object.assign(fastCharityGame.players[0], { stage: "growth", position: 0, cash: 20000, growthIncome: 1000, growthTarget: 6000 });
  const fastCharity = cfeRoll(fastCharityGame, 0, () => 0);
  assert.equal(CFE_GROWTH_TRACK[fastCharity.players[0].position], "charity-fast");
  assert.equal(fastCharity.pending?.kind, "charity-fast");
  const permanent = cfeResolvePending(fastCharity, 0, "accept");
  assert.equal(permanent.players[0].growthCharity, true);
  assert.equal(permanent.players[0].cash, 10000);
});

test("applies official Fast Track losses and bankruptcy outcomes", () => {
  const growthAt = (position, cash = 1000) => {
    const game = cfeCreateGame(2, "balanced", () => 0.2);
    Object.assign(game.players[0], { stage: "growth", position, cash, growthIncome: 100, growthTarget: 5100 });
    return game;
  };
  const lawsuit = cfeRoll(growthAt(4), 0, () => 0);
  assert.equal(CFE_GROWTH_TRACK[lawsuit.players[0].position], "lawsuit");
  assert.equal(lawsuit.players[0].cash, 500);
  const tax = cfeRoll(growthAt(9), 0, () => 0);
  assert.equal(CFE_GROWTH_TRACK[tax.players[0].position], "tax");
  assert.equal(tax.players[0].cash, 500);
  const divorce = cfeRoll(growthAt(11), 0, () => 0);
  assert.equal(CFE_GROWTH_TRACK[divorce.players[0].position], "divorce");
  assert.equal(divorce.players[0].cash, 0);

  const recoveredGame = cfeCreateGame(2, "balanced", () => 0.2);
  const recoveredPlayer = recoveredGame.players[0];
  const openingFlow = cfeFinancials(recoveredPlayer).monthlyCashflow;
  recoveredPlayer.position = 23;
  recoveredPlayer.cash = 0;
  recoveredPlayer.bankLoan = (openingFlow + 5) * 10;
  recoveredPlayer.assets = [{ ...CFE_DEALS[0], cost: 200, value: 200, income: 0, acquiredTurn: 1 }];
  const recovered = cfeRoll(recoveredGame, 0, () => 0);
  assert.equal(recovered.players[0].eliminated, false);
  assert.equal(recovered.players[0].skipTurns, 2);
  assert.ok(cfeFinancials(recovered.players[0]).monthlyCashflow > 0);

  const failedGame = cfeCreateGame(2, "balanced", () => 0.2);
  const failedPlayer = failedGame.players[0];
  failedPlayer.position = 23;
  failedPlayer.cash = 0;
  failedPlayer.bankLoan = (cfeFinancials(failedPlayer).monthlyCashflow + 100) * 10;
  failedPlayer.assets = [];
  const failed = cfeRoll(failedGame, 0, () => 0);
  assert.equal(failed.players[0].eliminated, true);
  assert.equal(failed.phase, "finished");
  assert.equal(failed.winner, 1);
});

test("uses asset income terminology throughout Cashflow Escape", async () => {
  const files = await Promise.all([
    readFile(new URL("../app/cashflow-escape-game.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/cashflow-escape-engine.js", import.meta.url), "utf8"),
    readFile(new URL("../app/game-objectives.js", import.meta.url), "utf8"),
  ]);
  const copy = files.join("\n");
  const legacyTerms = [
    [49688, 46041, 49548, 46301],
    [49688, 46041, 51201, 32, 49548, 46301],
    [51088, 49328, 32, 49688, 51077],
  ].map((codePoints) => String.fromCodePoint(...codePoints));
  assert.match(copy, /자산소득이 총지출보다/);
  for (const legacyTerm of legacyTerms) assert.equal(copy.includes(legacyTerm), false);
  assert.doesNotMatch(files[0] + files[1], /passiveIncome|\bpassive\b/);
  assert.match(files[0], /확인하고 계속/);
  assert.match(files[0], /TURN HISTORY/);

  const migrated = cfeMigrateSavedGame({
    lastEvent: `${legacyTerms[0]}으로 지출을 덮으세요`,
    log: [`${legacyTerms[1]} 증가`, `${legacyTerms[2]} 확인`],
    standings: [{ id: 0, passive: 120 }],
  });
  assert.equal(migrated.lastEvent, "자산소득으로 지출을 덮으세요");
  assert.deepEqual(migrated.log, ["자산소득 증가", "자산소득 확인"]);
  assert.equal(migrated.standings[0].assetIncome, 120);
  assert.equal("passive" in migrated.standings[0], false);
});

test("applies official commission Baccarat points, third-card table, and session settlement", () => {
  const card = (value, id = String(value)) => ({ id, value, rank: id, suit: "spade", symbol: "♠", color: "black" });
  assert.equal(baccaratPoint([card(7), card(8)]), 5);
  assert.equal(baccaratPoint([card(10), card(9)]), 9);

  assert.equal(baccaratShouldBankerDraw(2, 8), true);
  assert.equal(baccaratShouldBankerDraw(3, 8), false);
  assert.equal(baccaratShouldBankerDraw(3, 7), true);
  assert.equal(baccaratShouldBankerDraw(4, 1), false);
  assert.equal(baccaratShouldBankerDraw(4, 2), true);
  assert.equal(baccaratShouldBankerDraw(5, 4), true);
  assert.equal(baccaratShouldBankerDraw(6, 5), false);
  assert.equal(baccaratShouldBankerDraw(6, 6), true);
  assert.equal(baccaratShouldBankerDraw(7, 7), false);
  assert.equal(baccaratShouldBankerDraw(5, null), true);
  assert.equal(baccaratShouldBankerDraw(6, null), false);

  const draws = [card(4, "player-third"), card(2, "banker-third")];
  const resolved = baccaratResolveHands(
    [card(2, "p1"), card(3, "p2")],
    [card(2, "b1"), card(2, "b2")],
    () => draws.shift(),
  );
  assert.equal(resolved.playerDrew, true);
  assert.equal(resolved.bankerDrew, true);
  assert.equal(resolved.playerTotal, 9);
  assert.equal(resolved.bankerTotal, 6);
  assert.equal(resolved.winner, "player");

  let extraDraws = 0;
  const natural = baccaratResolveHands(
    [card(4, "np1"), card(4, "np2")],
    [card(3, "nb1"), card(3, "nb2")],
    () => { extraDraws += 1; return card(1); },
  );
  assert.equal(natural.natural, true);
  assert.equal(extraDraws, 0);
  assert.equal(baccaratPayout("player", "player", 100), 100);
  assert.equal(baccaratPayout("banker", "banker", 100), 95);
  assert.equal(baccaratPayout("tie", "tie", 100), 800);
  assert.equal(baccaratPayout("player", "tie", 100), 0);

  let game = baccaratCreateGame({ roundLimit: 10, startingChips: 1000 }, () => 0.42);
  while (game.phase !== "finished") {
    if (game.phase === "betting") game = baccaratPlayRound(game, "player", 10);
    else game = baccaratNextRound(game);
  }
  assert.equal(game.history.length, 10);
  assert.equal(game.round, 10);
  assert.equal(game.stats.player + game.stats.banker + game.stats.tie, 10);
  assert.ok(Number.isFinite(game.chips));
});

test("keeps Baccarat tutorial navigation on one horizontal row", async () => {
  const source = await readFile(new URL("../app/baccarat-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/baccarat.css", import.meta.url), "utf8");

  assert.match(source, /카드는 아직 공개되지 않았습니다/);
  assert.match(source, /베팅을 확정하면 플레이어와 뱅커의 카드가 공개됩니다/);
  assert.match(source, /aria-label="뒷면 카드"/);
  assert.match(source, /0~2점에서 항상 받고/);
  assert.match(source, /타이 적중 수익은 이 게임이 채택한 8:1/);
  assert.match(styles, /\.bc-card-reveal-notice\{/);
  assert.match(source, /className="bc-tutorial-nav"/);
  assert.match(styles, /\.bc-tutorial \.bc-tutorial-nav\{[^}]*display:grid;[^}]*grid-template-columns:1fr 1fr;/);
  assert.match(styles, /\.bc-tutorial-nav button:first-child\{justify-self:start\}/);
  assert.match(styles, /\.bc-tutorial-nav button:last-child\{justify-self:end\}/);
});

test("uses the shared Paperoid brand copy in the Baccarat topbar", async () => {
  const source = await readFile(new URL("../app/baccarat-game.tsx", import.meta.url), "utf8");

  assert.match(source, /<small>paperoid<\/small><strong>바카라<\/strong>/);
  assert.doesNotMatch(source, /TABLE CLASSIC/);
});

test("runs Scotland Yard hidden movement, tickets, and fair AI", () => {
  assert.equal(SY_MAX_ROUNDS, 24);
  assert.equal(SY_NODES.length, 96);
  assert.equal(new Set(SY_NODES.map((node) => node.id)).size, 96);
  assert.deepEqual(SY_REVEAL_MOVES, [3, 8, 13, 18, 24]);
  assert.ok(["taxi", "bus", "underground", "ferry"].every(
    (transport) => SY_EDGES.some((edge) => edge.transport === transport),
  ));

  const detectiveMoves = syLegalMoves(37, {
    tickets: { taxi: 11, bus: 8, underground: 4 },
    occupied: [38],
  });
  assert.ok(detectiveMoves.every((move) => move.transport !== "ferry"));
  assert.ok(detectiveMoves.every((move) => move.to !== 38));

  const bobbyMoves = syLegalMoves(37, {
    tickets: { taxi: 0, bus: 0, underground: 0 },
    isBobby: true,
  });
  assert.ok(bobbyMoves.length > 0);
  assert.ok(bobbyMoves.every((move) => move.transport !== "ferry"));

  const mrXMoves = syLegalMoves(37, {
    occupied: [],
    isMrX: true,
    blackTickets: 1,
  });
  assert.ok(mrXMoves.some((move) => move.transport === "ferry"));

  const visibleCandidates = syAdvanceCandidates([37], "taxi");
  const blackCandidates = syAdvanceCandidates([37], "black");
  assert.ok(visibleCandidates.every((node) => blackCandidates.includes(node)));
  assert.ok(blackCandidates.length > visibleCandidates.length);

  const aiMove = syChooseMrXMove({
    node: 43,
    detectiveNodes: [1, 12, 85, 96],
    difficulty: "inspector",
    blackTickets: 5,
    random: () => 0.42,
  });
  assert.ok(aiMove);
  assert.ok(![1, 12, 85, 96].includes(aiMove.to));

  const state = syCreateInitialState(() => 0.42);
  assert.equal(state.detectives.length, 4);
  assert.equal(new Set(state.detectives.map((piece) => piece.node)).size, 4);
  assert.ok(!state.detectives.some((piece) => piece.node === state.mrX.node));
  assert.equal(state.mrX.blackTickets, 5);
  assert.equal(state.mrX.doubleTickets, 2);
});

test("runs Whitechapel nights, dual map, clues, and hidden movement", () => {
  assert.equal(WC_NIGHTS.length, 4);
  assert.deepEqual(WC_NIGHTS.map((night) => night.kills), [1, 1, 2, 1]);
  assert.ok(WC_NIGHTS.every((night) => night.maxMoves === 15));
  assert.equal(WC_LOCATIONS.length, 84);
  assert.equal(WC_CROSSINGS.length, 66);
  assert.ok(WC_STREET_LINKS.length > WC_LOCATIONS.length);

  const adjacent = wcAdjacentLocations("c1");
  assert.ok(adjacent.length >= 2);
  const normal = wcJackNormalMoves(adjacent[0], []);
  assert.ok(normal.length > 0);
  assert.ok(wcJackNormalMoves(adjacent[0], ["c1"]).length < normal.length);
  assert.ok(wcAlleyMoves(adjacent[0]).length > 0);

  const police = wcPoliceMoves("c1", [], 2);
  assert.ok(police.some((move) => move.distance === 0));
  assert.ok(police.some((move) => move.distance === 2));
  assert.ok(police.every((move) => move.distance <= 2));

  const throughOccupied = wcPoliceMoves("c1", ["c2"], 2);
  assert.ok(!throughOccupied.some((move) => move.id === "c2"));
  assert.ok(throughOccupied.some((move) => move.id === "c3" && move.distance === 2));

  const laterNight = wcCreateNightSetup(2, 4, () => 0, [2, 7, 11]);
  assert.ok(laterNight.women.every((site) => ![2, 7, 11].includes(site)));

  const candidates = wcAdvanceCandidates([adjacent[0]], "normal", []);
  const coachCandidates = wcAdvanceCandidates([adjacent[0]], "coach", []);
  assert.ok(candidates.length > 0);
  assert.ok(coachCandidates.length > 0);

  const game = wcCreateGame("inspector", () => 0.42);
  assert.equal(game.night, 1);
  assert.equal(game.phase, "patrol");
  assert.equal(game.women.length, 8);
  assert.equal(game.targets.length, 5);
  assert.ok(game.targets.every((target) => game.women.includes(target)));

  const move = wcChooseJackMove({
    location: game.targets[0],
    hideout: game.hideout,
    policeCrossings: ["c1", "c11", "c22", "c44", "c66"],
    coaches: 3,
    alleys: 2,
    movesUsed: 0,
    difficulty: "inspector",
    random: () => 0.42,
  });
  assert.ok(move);
  assert.ok(["normal", "coach", "alley"].includes(move.type));
});

test("runs SD Gundam Deluxe space and fortress manual rules", () => {
  const deck = sdCreateBattleDeck(() => 0.42);
  assert.equal(deck.length, 36);
  assert.equal(SD_SPACE_BASES.length, 10);

  const space = sdCreateSpaceGame(6, () => 0.42);
  assert.equal(space.players.length, 6);
  assert.ok(space.players.every((player) => player.hand.length === 3));
  assert.equal(space.deck.length, 18);

  const base = { hp: 200 };
  assert.deepEqual(
    sdCaptureResult([{ hp: 120 }, { hp: 90 }], base),
    { total: 210, success: true },
  );
  assert.equal(sdCaptureResult([{ hp: 100 }, { hp: 100 }], base).success, false);
  assert.equal(sdDuelResult({ hp: 140 }, { hp: 120 }).winner, 0);
  assert.equal(sdDuelResult({ hp: 140 }, { hp: 140 }).winner, null);

  const fortress = sdFortressCreateGame(2, () => 0.42);
  assert.equal(fortress.pieces.filter((piece) => piece.side === 0).length, 9);
  assert.equal(fortress.pieces.filter((piece) => piece.side === 1).length, 9);
  const fourPlayerFortress = sdFortressCreateGame(4, () => 0.42);
  assert.equal(fourPlayerFortress.pieces.length, 36);
  const reachable = sdFortressReachable(fortress, "0-0", 5);
  assert.ok(reachable.length > 0);
  assert.ok(reachable.every(([row, column]) => row >= 0 && row < 9 && column >= 0 && column < 9));

  const cannon = sdFortressCannonCells([4, 0], "right", 8);
  assert.deepEqual(cannon.at(-1), [4, 3], "the central obstacle stops the particle cannon");
  assert.equal(
    sdFortressResolveBattle({ hp: 100 }, { hp: 110 }, [7, 2], [0, 0]).winner,
    0,
    "the +30 terrain bonus applies to the attacker",
  );
});

test("includes Qwixx game rules and a guided tutorial", async () => {
  const source = await readFile(new URL("../app/qwixx-game.tsx", import.meta.url), "utf8");
  assert.match(source, /게임 방법/);
  assert.match(source, /게임 목표/);
  assert.match(source, /최종 점수가 가장 높은 사람이 승리/);
  assert.match(source, /튜토리얼/);
  assert.match(source, /공용 합/);
  assert.match(source, /개인 조합/);
  assert.match(source, /줄 잠금/);
  assert.match(source, /점수 계산/);
  assert.match(source, /QWIXX_TUTORIAL\.length/);
});

test("builds all twelve 31-card Epic Duels teams and resolves combat", () => {
  assert.equal(EPIC_DUELS_TEAMS.length, 12);
  assert.equal(EPIC_DUELS_MAPS.length, 4);
  for (const team of EPIC_DUELS_TEAMS) {
    const deck = epicCreateDeck(team.id, () => 0.42);
    assert.equal(deck.length, 31, `${team.id} deck`);
    assert.equal(deck.filter((card) => card.type === "basic").length, 19);
    assert.equal(deck.filter((card) => card.type !== "basic").length, 12);
  }

  const match = epicCreateMatch("luke", "vader", "geonosis", () => 0.42);
  assert.equal(match.players[0].hand.length, 4);
  assert.equal(match.players[1].hand.length, 4);
  assert.equal(match.players[0].figures.length, 2);
  assert.equal(match.players[1].figures.length, 3);

  assert.deepEqual(
    Array.from({ length: 6 }, (_, index) => epicMovementRoll(() => (index + 0.1) / 6)),
    [
      { value: 3, all: false }, { value: 4, all: false }, { value: 5, all: false },
      { value: 2, all: true }, { value: 3, all: true }, { value: 4, all: true },
    ],
  );

  const reachable = epicReachableCells(match, "0-major", 3);
  assert.ok(reachable.length > 0);
  assert.ok(reachable.every(([row, column]) => row >= 0 && row <= 8 && column >= 0 && column <= 8));

  const attacker = { hp: 17 };
  const defender = { hp: 20 };
  assert.deepEqual(
    epicResolveCombat(
      attacker,
      defender,
      { attack: 8, defense: null, effect: "none" },
      { attack: 1, defense: 3, effect: "none" },
      {},
    ),
    { attack: 8, defense: 3, damage: 5, reflected: 0 },
  );
  assert.equal(
    epicResolveCombat(
      attacker,
      defender,
      { attack: 3, defense: null, effect: "unblocked-twenty" },
      null,
      {},
    ).damage,
    20,
  );

  const rangedMatch = structuredClone(match);
  rangedMatch.players[0].figures[1].pos = [4, 0];
  rangedMatch.players[1].figures[0].pos = [4, 8];
  assert.equal(epicLineOfSight(rangedMatch, rangedMatch.players[0].figures[1], rangedMatch.players[1].figures[0]), false);
  rangedMatch.mapId = "kamino";
  rangedMatch.players
    .flatMap((player) => player.figures)
    .filter((figure) => !["0-minor-0", "1-major"].includes(figure.id))
    .forEach((figure, index) => { figure.pos = [0, index]; });
  assert.equal(epicLineOfSight(rangedMatch, rangedMatch.players[0].figures[1], rangedMatch.players[1].figures[0]), true);
});

test("runs Pick Picknic feeding, sharing, fox, and duel rules", () => {
  const deck = pickPicnicCreateDeck(() => 0.42);
  assert.equal(deck.length, 42);
  assert.equal(deck.filter((card) => card.kind === "bird").length, 30);
  assert.equal(deck.filter((card) => card.kind === "fox").length, 12);
  assert.equal(pickPicnicHandSize(2), 6);
  assert.equal(pickPicnicHandSize(4), 5);

  const created = pickPicnicCreateGame(4, () => 0.42);
  assert.equal(created.players.length, 4);
  assert.ok(created.players.every((player) => player.hand.length === 5));
  assert.equal(created.yards.length, 6);
  assert.ok(created.yards.every((yard) => yard.grains.length === 1));
  assert.equal(created.bag.length, 60);

  const birdA = { uid: "a", yardId: "yellow", kind: "bird", value: 3, name: "닭" };
  const birdB = { uid: "b", yardId: "yellow", kind: "bird", value: 5, name: "닭" };
  const fox = { uid: "f", yardId: "yellow", kind: "fox", value: 4, name: "여우" };
  const fleet = { uid: "m", yardId: "yellow", kind: "bird", value: -2, name: "겁쟁이 닭" };
  const players = [
    { id: 0, name: "나", hand: [birdA, fox], grains: { green: 0, blue: 0, gold: 0 }, captured: [] },
    { id: 1, name: "AI", hand: [birdB, fleet], grains: { green: 0, blue: 0, gold: 0 }, captured: [] },
  ];
  const yards = PICK_PICNIC_YARDS.map((yard) => ({
    ...yard,
    grains: yard.id === "yellow" ? ["green", "blue", "gold"] : [],
  }));
  const base = { players, yards, deck: [], discard: [], bag: [], lastRound: false };

  const birdPlays = [{ playerId: 0, card: birdA }, { playerId: 1, card: birdB }];
  assert.deepEqual(pickPicnicHumanConflicts(birdPlays), ["yellow"]);
  const shared = pickPicnicResolveRound(base, birdPlays, { yellow: "share" }, () => 0);
  assert.equal(shared.yards[0].grains.length, 0);
  assert.equal(
    pickPicnicPlayerScore(shared.players[0]) + pickPicnicPlayerScore(shared.players[1]),
    6,
  );

  const hunted = pickPicnicResolveRound(
    base,
    [{ playerId: 0, card: fox }, { playerId: 1, card: birdB }],
    {},
    () => 0,
  );
  assert.equal(hunted.players[0].captured[0].value, 5);
  assert.equal(hunted.yards[0].grains.length, 3);

  const fleetHunt = pickPicnicResolveRound(
    base,
    [{ playerId: 0, card: fox }, { playerId: 1, card: fleet }],
    {},
    () => 0,
  );
  assert.equal(fleetHunt.players[0].captured[0].value, -2);
  assert.equal(fleetHunt.players[1].grains.green, 1);
  assert.equal(pickPicnicGrainScore(fleetHunt.players[1].grains), 1);

  const duel = pickPicnicDuel(birdPlays, () => 0);
  assert.equal(duel.winner.playerId, 1);
});

test("uses grammatically correct Korean subject particles in Pick Picnic events", () => {
  assert.equal(hasKoreanFinalConsonant("보람"), true);
  assert.equal(hasKoreanFinalConsonant("모모"), false);
  assert.equal(withKoreanSubject("보람"), "보람이");
  assert.equal(withKoreanSubject("모모"), "모모가");
  assert.equal(withKoreanSubject("나"), "내가");
  assert.equal(withKoreanSubject("AI"), "AI가");
  assert.equal(withKoreanSubject("AI 1"), "AI 1이");

  const card = { uid: "subject-card", yardId: "yellow", kind: "bird", value: 3, name: "닭" };
  const game = {
    players: [{ id: 0, name: "모모", hand: [card], grains: { green: 0, blue: 0, gold: 0 }, captured: [] }],
    yards: PICK_PICNIC_YARDS.map((yard) => ({ ...yard, grains: yard.id === "yellow" ? ["green"] : [] })),
    deck: [], discard: [], bag: [], lastRound: false,
  };
  const result = pickPicnicResolveRound(game, [{ playerId: 0, card }], {}, () => 0);
  assert.equal(result.events[0], "꼬꼬 마당: 모모가 먹이 1개를 모두 먹었습니다.");
});

test("applies Korean particles to dynamic copy across every game", async () => {
  assert.equal(withKoreanTopic("보람"), "보람은");
  assert.equal(withKoreanTopic("모모"), "모모는");
  assert.equal(withKoreanObject("용"), "용을");
  assert.equal(withKoreanObject("여우"), "여우를");
  assert.equal(withKoreanAnd("보람"), "보람과");
  assert.equal(withKoreanAnd("모모"), "모모와");
  assert.equal(withKoreanDirection("왼쪽"), "왼쪽으로");
  assert.equal(withKoreanDirection("마을"), "마을로");
  assert.equal(withKoreanDirection(1), "1로");
  assert.equal(withKoreanDirection(3), "3으로");

  const files = (await readdir(new URL("../app/", import.meta.url), { recursive: true }))
    .filter((file) => /\.(?:js|jsx|ts|tsx)$/.test(file));
  const rawParticlePatterns = [
    /\$\{[^}\r\n]+\}(?:이\(가\)|을\(를\)|[이가은는을를과와]|(?:으)?로)(?=[^가-힣]|$)/g,
    /\{[A-Za-z_$][^{}\r\n]*\}(?:이\(가\)|을\(를\)|[이가은는을를과와]|(?:으)?로)(?=[^가-힣]|$)/g,
    /\b(?:name|label|title|role)\s*\+\s*["'](?:이\(가\)|을\(를\)|[이가은는을를과와]|(?:으)?로)/g,
  ];
  const violations = [];
  for (const file of files) {
    const source = await readFile(new URL(`../app/${file.replaceAll("\\", "/")}`, import.meta.url), "utf8");
    for (const pattern of rawParticlePatterns) {
      for (const match of source.matchAll(pattern)) violations.push(`${file}: ${match[0]}`);
    }
  }
  assert.deepEqual(violations, []);
});

test("labels Pick Picknic grain blocks with visible point values", async () => {
  const source = await readFile(new URL("../app/pick-picnic-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/pick-picnic.css", import.meta.url), "utf8");
  assert.match(source, /<b>\{grainInfo\.value\}<\/b>/);
  assert.match(source, /먹이 블록 점수 안내/);
  assert.match(source, /\{grain\.name\} <strong>\{grain\.value\}점<\/strong>/);
  assert.match(styles, /\.picnic-grains i b/);
  assert.match(styles, /\.picnic-inline-legend/);
});

test("keeps Pick Picnic player scores horizontal on desktop and renders a font-independent goose", async () => {
  const source = await readFile(new URL("../app/pick-picnic-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/pick-picnic.css", import.meta.url), "utf8");
  assert.match(source, /className="picnic-score-strip" aria-label="참가자별 점수"/);
  assert.match(source, /className=\{`\$\{className\} picnic-goose-icon`\}/);
  assert.match(styles, /\.picnic-score-strip \{\s*width: 100%;/);
  assert.match(styles, /\.picnic-goose-icon::before/);
});

test("runs Miniville income, construction, trade, and landmark rules", () => {
  assert.equal(MINIVILLE_ESTABLISHMENTS.length, 15);
  const market = minivilleCreateMarket();
  assert.equal(market.wheat, 6);
  assert.equal(market.stadium, 4);

  const player = minivilleCreatePlayer(0, "나");
  const rival = {
    ...minivilleCreatePlayer(1, "AI"),
    cards: { wheat: 1, bakery: 1, cafe: 1 },
  };
  const income = minivilleResolveBaseIncome([player, rival], 0, 3);
  assert.equal(income.players[0].coins, 3);
  assert.equal(income.players[1].coins, 4);

  const mallPlayer = { ...player, landmarks: ["mall"] };
  const mallIncome = minivilleResolveBaseIncome([mallPlayer, minivilleCreatePlayer(1, "AI")], 0, 3);
  assert.equal(mallIncome.players[0].coins, 5);

  const factoryPlayer = {
    ...player,
    cards: { wheat: 1, bakery: 1, ranch: 2, "cheese-factory": 1 },
  };
  const factoryIncome = minivilleResolveBaseIncome([factoryPlayer, minivilleCreatePlayer(1, "AI")], 0, 7);
  assert.equal(factoryIncome.players[0].coins, 9);

  const richRival = { ...rival, coins: 8 };
  const tv = minivilleApplyTvStation([player, richRival], 0, 1);
  assert.equal(tv.paid, 5);
  assert.equal(tv.players[0].coins, 8);
  assert.equal(tv.players[1].coins, 3);

  const traded = minivilleApplyTrade([player, rival], 0, 1, "wheat", "cafe");
  assert.equal(traded[0].cards.wheat, 0);
  assert.equal(traded[0].cards.cafe, 1);
  assert.equal(traded[1].cards.wheat, 2);
  assert.equal(traded[1].cards.cafe, 0);

  const bought = minivilleBuyEstablishment([{ ...player, coins: 5 }], market, 0, "forest");
  assert.equal(bought.bought, true);
  assert.equal(bought.players[0].coins, 2);
  assert.equal(bought.market.forest, 5);

  let landmarkPlayers = [{ ...player, coins: 60 }];
  for (const id of ["station", "mall", "amusement", "radio"]) {
    landmarkPlayers = minivilleBuildLandmark(landmarkPlayers, 0, id).players;
  }
  assert.equal(minivilleWinner(landmarkPlayers), 0);
});

test("runs the official 21-card Love Letter rules", () => {
  const deck = loveLetterBuildDeck(() => 0.5);
  assert.equal(deck.length, 21);
  assert.deepEqual(
    deck.reduce((counts, card) => ({ ...counts, [card.value]: (counts[card.value] ?? 0) + 1 }), {}),
    LOVE_LETTER_CARD_COUNTS,
  );
  assert.equal(loveLetterFavorTarget(2), 6);
  assert.equal(loveLetterFavorTarget(4), 4);
  assert.equal(loveLetterFavorTarget(6), 3);

  const countess = { uid: "countess", value: 8 };
  assert.equal(loveLetterMustPlay([countess, { uid: "king", value: 7 }]), "countess");
  assert.equal(loveLetterMustPlay([countess, { uid: "prince", value: 5 }]), "countess");
  assert.equal(loveLetterMustPlay([countess, { uid: "guard", value: 1 }]), null);

  const players = [
    { id: 0, alive: true, protected: false, hand: [{ value: 5 }], discarded: [{ value: 0 }] },
    { id: 1, alive: true, protected: true, hand: [{ value: 4 }], discarded: [] },
    { id: 2, alive: true, protected: false, hand: [{ value: 5 }], discarded: [] },
  ];
  assert.deepEqual(loveLetterValidTargets(players, 0, 1), [2]);
  assert.deepEqual(loveLetterValidTargets(players, 0, 5), [2, 0]);
  assert.deepEqual(loveLetterRoundWinners(players), [0, 2]);
  assert.equal(loveLetterSpyBonus(players), 0);

  const sharedSpies = players.map((player) =>
    player.id === 2 ? { ...player, discarded: [{ value: 0 }] } : player,
  );
  assert.equal(loveLetterSpyBonus(sharedSpies), null);
});

test("explains every Love Letter action and highlights events involving the player", async () => {
  const source = await readFile(new URL("../app/love-letter-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/love-letter.css", import.meta.url), "utf8");

  assert.match(source, /type ActionLog = \{/);
  assert.match(source, /withKoreanSubject\(actor\.name\)/);
  assert.match(source, /withKoreanObject\(cardName\(card, state\.theme\)\)/);
  assert.match(source, /방금 일어난 일/);
  assert.match(source, /나와 관련된 행동/);
  assert.match(source, /행동 기록/);
  assert.match(source, /정확히 추측했습니다/);
  assert.match(source, /최고 카드를 버린 효과/);
  assert.match(source, /eliminatedIds: number\[\]/);
  assert.match(source, /패배 원인/);
  assert.match(source, /덱 소진 · 최종 손패 비교/);
  assert.match(source, /결정적 행동/);
  assert.match(source, /라운드 최종 상태/);
  assert.match(styles, /\.love-latest-action\.danger/);
  assert.match(styles, /\.love-log li\.involves-human/);
  assert.match(styles, /\.love-result-cause\.loss/);
  assert.match(styles, /\.love-final-hands/);
});

test("runs hidden confrontation movement, combat, and victory conditions", () => {
  const pieces = createConfrontationPieces(() => 0.42);
  assert.equal(pieces.length, 18);
  assert.equal(pieces.filter((piece) => piece.side === "dawn").length, 9);
  assert.equal(pieces.filter((piece) => piece.side === "shadow").length, 9);
  assert.equal(CONFRONTATION_CARDS.length, 9);

  const dawnFront = pieces.find((piece) => piece.side === "dawn" && piece.regionId !== "dawn-hold");
  const targets = confrontationMoveTargets(dawnFront, pieces);
  assert.ok(targets.length > 0);
  assert.ok(targets.every((region) => region.level > 1));

  const attacker = { id: "a", side: "dawn", strength: 4, ability: "brave" };
  const defender = { id: "d", side: "shadow", strength: 5, ability: "none" };
  const result = confrontationResolveCombat(
    attacker,
    defender,
    CONFRONTATION_CARDS.find((card) => card.id === "power-3"),
    CONFRONTATION_CARDS.find((card) => card.id === "power-1"),
    "old-ford",
  );
  assert.equal(result.attackerTotal, 8);
  assert.equal(result.defenderTotal, 6);
  assert.deepEqual(result.defeated, ["d"]);

  const bearer = pieces.find((piece) => piece.ability === "bearer");
  const winningPieces = pieces.map((piece) =>
    piece.id === bearer.id ? { ...piece, regionId: "shadow-hold" } : piece,
  );
  assert.equal(confrontationWinner(winningPieces), "dawn");
  assert.equal(confrontationWinner(pieces.map((piece) => piece.id === bearer.id ? { ...piece, alive: false } : piece)), "shadow");
});

test("applies Qwixx row direction, locking, and official scoring", () => {
  assert.deepEqual(QWIXX_ROWS.red, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(QWIXX_ROWS.blue, [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);

  let marks = { red: [], yellow: [], green: [], blue: [] };
  assert.equal(qwixxCanMark(marks, "red", 5), true);
  marks = qwixxApplyMark(marks, "red", 5);
  assert.equal(qwixxCanMark(marks, "red", 4), false);
  assert.equal(qwixxCanMark(marks, "red", 12), false);

  marks = { ...marks, red: [0, 1, 2, 3, 4] };
  assert.equal(qwixxCanMark(marks, "red", 12), true);
  assert.equal(qwixxCrossScore(6), 21);
  assert.equal(qwixxCrossScore(12), 78);
  assert.equal(qwixxPlayerScore({ marks, locks: ["red"], penalties: 1 }), 16);
});

test("scores dice with official Yahtzee lower-section values", () => {
  assert.deepEqual(scoreDice([6, 5, 5, 5, 6]), { score: 25, name: "풀하우스" });
  assert.deepEqual(scoreDice([4, 5, 2, 4, 5]), { score: 20, name: "찬스" });
  assert.deepEqual(scoreDice([6, 6, 6, 6, 5]), { score: 29, name: "포카드" });
  assert.deepEqual(scoreDice([6, 6, 6, 5, 4]), { score: 27, name: "트리플" });
  assert.deepEqual(scoreDice([1, 2, 3, 4, 4]), { score: 30, name: "스몰 스트레이트" });
  assert.deepEqual(scoreDice([2, 3, 4, 5, 6]), { score: 40, name: "라지 스트레이트" });
  assert.deepEqual(scoreDice([3, 3, 3, 3, 3]), { score: 50, name: "다섯 주사위!" });
});

test("AI preserves strong dice combinations and stops at completed scores", () => {
  assert.equal(shouldAiStop([1, 2, 3, 4, 5]), true);
  assert.equal(shouldAiStop([2, 3, 4, 5, 6]), true);
  assert.equal(shouldAiStop([6, 6, 6, 6, 6]), true);
  assert.equal(shouldAiStop([5, 5, 5, 2, 2]), true);
  assert.deepEqual(chooseAiHeld([1, 2, 3, 4, 5]), [true, true, true, true, true]);

  assert.equal(shouldAiStop([1, 2, 3, 4, 4]), false);
  assert.deepEqual(chooseAiHeld([1, 2, 3, 4, 4]), [true, true, true, true, false]);
  assert.equal(describeAiHeld([1, 2, 3, 4, 4], [true, true, true, true, false]), "1·2·3·4 눈 4개");

  assert.deepEqual(chooseAiHeld([6, 6, 5, 5, 2]), [true, true, true, true, false]);
  assert.deepEqual(chooseAiHeld([4, 4, 4, 2, 6]), [true, true, true, false, false]);
});

test("runs Winner's Circle movement cycles and race settlement", () => {
  const horses = createRaceHorses(1);
  assert.deepEqual(wcAvailableHorseIds(horses, []), [0, 1, 2, 3, 4, 5, 6]);

  let state = { horses, usedHorseIds: [], paceHorseId: null };
  for (const horse of horses) {
    state = wcMoveHorse(
      state.horses,
      horse.id,
      "horse",
      state.usedHorseIds,
      state.paceHorseId,
    );
  }
  assert.deepEqual(state.usedHorseIds, []);

  const finished = createRaceHorses(1).map((horse, index) => ({
    ...horse,
    position: index < 3 ? 32 : index,
    finishedRank: index < 3 ? index + 1 : null,
  }));
  const result = wcSettleRace(
    finished,
    [{ horseId: 0, value: 2 }, { horseId: 1, value: 1 }, { horseId: 6, value: 1 }],
    [{ horseId: 0, value: 1 }, { horseId: 2, value: 2 }, { horseId: 5, value: 1 }],
    0,
    3,
  );
  assert.equal(result.multiplier, 2);
  assert.equal(result.podium.length, 3);
  assert.ok(result.playerDelta > 0);
});

test("settles a six-player Winner's Circle race independently", () => {
  const finished = createRaceHorses(2).map((horse, index) => ({
    ...horse,
    position: index < 3 ? 32 : index,
    finishedRank: index < 3 ? index + 1 : null,
  }));
  const competitors = Array.from({ length: 6 }, (_, index) => ({
    id: index === 0 ? "player" : `ai-${index}`,
    bets: [
      { horseId: index % 3, value: 2 },
      { horseId: (index + 3) % 7, value: 1 },
      { horseId: (index + 4) % 7, value: 1 },
    ],
  }));
  const result = wcSettleRaceMulti(finished, competitors, 0, 1);
  assert.equal(result.results.length, 6);
  assert.ok(result.results.every((entry) => Number.isFinite(entry.delta)));
  assert.equal(result.podium.length, 3);
});

test("opens public games from direct URLs and keeps history URLs in sync", async () => {
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const directRoute = await readFile(new URL("../app/[gameId]/page.tsx", import.meta.url), "utf8");

  assert.match(directRoute, /return <Home \/>/);
  assert.match(pageSource, /function publicGameIdFromPath\(value: string \| null \| undefined\): GameId \| null/);
  assert.match(pageSource, /haeru: "mudflat-survivor"/);
  assert.match(pageSource, /if \(gameId === "mudflat-survivor"\) return "\/haeru"/);
  assert.match(pageSource, /DEFAULT_HIDDEN_GAME_IDS\.has\(gameId\) \? null : gameId/);
  assert.match(pageSource, /function gamePath\(gameId: GameId \| null\)/);
  assert.match(pageSource, /const directPath = requestedGameId \?\? window\.location\.pathname\.replace/);
  assert.match(pageSource, /const directGame = publicGameIdFromPath\(directPath\)/);
  assert.match(pageSource, /const openingGame = pendingGame \?\? directGame/);
  assert.match(pageSource, /canonicalUrl\.pathname = gamePath\(directGame\)/);
  assert.match(pageSource, /window\.history\.pushState\(window\.history\.state, "", nextUrl\.toString\(\)\)/);
  assert.match(pageSource, /window\.addEventListener\("popstate", restoreGameFromHistory\)/);
  assert.match(pageSource, /syncGameUrl\(id\);/);
  assert.match(pageSource, /syncGameUrl\(null\);/);
});

test("guards phone system back during a live Mudflat run with the same exit dialog", async () => {
  const source = await readMudflatSourceBundle();

  assert.match(source, /const MUDFLAT_BACK_GUARD_STATE = "paperoidMudflatRunBackGuard"/);
  assert.match(source, /const mudflatSystemBackGuardScreen = \(screen: Screen\) => screen === "running" \|\| screen === "paused" \|\| screen === "upgrade"/);
  assert.match(source, /window\.history\.pushState\(\{ \.\.\.\(window\.history\.state \?\? \{\}\), \[MUDFLAT_BACK_GUARD_STATE\]: true \}, "", window\.location\.href\)/);
  assert.match(source, /window\.addEventListener\("popstate", guardMudflatSystemBack\)/);
  assert.match(source, /exitOriginRef\.current = screenRef\.current;[\s\S]*?runtime\.paused = true; resetMovementInput\(\); setSelectedSkillId\(null\);[\s\S]*?setExitOpen\(true\); persistActiveRun\(\)/);
  assert.match(source, /if \(exitOpenRef\.current\) \{[\s\S]*?setExitOpen\(false\);[\s\S]*?setScreen\(origin\);/);
});

test("keeps Lumi's walk, turning, and tong collision in independent motion", () => {
  const motion = createLumiMotion();
  const tick = (values = {}) => advanceLumiMotion(motion, { facing: 0, distance: 0, walking: false, tongSpeed: 1.55, dt: .1, ...values });
  tick();
  assert.equal(motion.phase, 0, "standing must not advance the walking cycle");
  assert.ok(motion.tongAngle > 0, "the tongs must continue while standing");
  const startAngle = motion.tongAngle;
  tick({ walking: true, distance: 21, tongSpeed: 3.1 });
  assert.equal(motion.phase, .25);
  assert.ok(Math.abs(motion.tongAngle - startAngle - .31) < 1e-9, "upgrading changes speed, not angular position");
  tick({ facing: 49 * Math.PI / 180 });
  assert.equal(motion.direction, "side", "small diagonal changes must not flicker directions");
  tick({ facing: 60 * Math.PI / 180 });
  assert.equal(motion.direction, "front");
  tick({ facing: 41 * Math.PI / 180 });
  assert.equal(motion.direction, "front");
  tick({ facing: Math.PI });
  assert.equal(lumiPose(motion).mirror, -1);
  for (let step = 0; step < 60; step += 1) {
    tick();
    const tool = lumiTongPose(motion, 105);
    assert.ok(Math.abs(Math.hypot(tool.tipX, tool.tipY) - 105) < 1e-9);
    assert.ok(Math.abs(tool.handX + Math.cos(tool.angle) * tool.length - tool.tipX) < 1e-9);
    assert.ok(Math.abs(tool.handY + Math.sin(tool.angle) * tool.length - tool.tipY) < 1e-9);
  }
  assert.equal(lumiPose(motion).frame, 0, "stopping settles into a stable pose");
});

test("clears the atlas matte without clearing enclosed character highlights", () => {
  const width = 80; const height = 30;
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let y = 2; y <= 7; y += 1) for (let x = 2; x <= 7; x += 1) {
    if (x !== 2 && x !== 7 && y !== 2 && y !== 7) continue;
    const index = (y * width + x) * 4;
    pixels[index] = 40; pixels[index + 1] = 50; pixels[index + 2] = 45;
  }
  clearLumiAtlasMatte(pixels, width, height);
  assert.equal(pixels[3], 0);
  assert.equal(pixels[(4 * width + 4) * 4 + 3], 255, "enclosed whites in the face must stay opaque");
  assert.equal(pixels[(4 * width + 2) * 4 + 3], 255, "dark outlines must survive");
});

test("places the return camp wholly offscreen relative to the current player", () => {
  for (const [width, height] of [[360, 640], [1024, 600], [768, 768]]) {
    for (const radii of [{ radiusX: 460, radiusY: 92 }, { radiusX: 165.6, radiusY: 68.08 }]) {
      for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const player = { x: 2345, y: -6789, facing };
        const camp = mudflatReturnCampPosition(player, width, height, radii);
        const dx = Math.abs(camp.x - player.x); const dy = Math.abs(camp.y - player.y);
        assert.ok(dx - radii.radiusX > width / 2 || dy - radii.radiusY > height / 2);
        const approach = width <= height ? dx - radii.radiusX : dy - radii.radiusY;
        assert.ok(approach <= Math.min(width, height) / 2 + 72.001);
      }
    }
  }
  assert.equal(mudflatTideStats(229.999, 100).guideVisible, false);
  assert.equal(mudflatTideStats(230, 100).guideVisible, true);
});

test("periodic tides rise for one second, hit at the crest, and drain in one second", () => {
  for (const interval of [25, 27, 31, 43, 48]) {
    for (const elapsed of [0, .5, 1, 2, interval - .01]) {
      assert.equal(mudflatStageTideState(elapsed, interval).fill, 0, "no phantom starting tide");
      assert.equal(mudflatStageTideState(elapsed, interval).impactCycle, 0);
    }
    for (const [offset, fill, impactCycle, settled] of [
      [0, 0, 0, false], [.25, .25, 0, false], [.5, .5, 0, false],
      [1, 1, 1, false], [1.5, .5, 1, false], [1.75, .25, 1, false],
      [2, 0, 1, true], [3, 0, 1, true],
    ]) {
      assert.deepEqual(mudflatStageTideState(interval + offset, interval), { cycle: 1, fill, impactCycle, settled });
    }
    let lastImpact = 0;
    const hits = [];
    for (let frame = 0; frame < 240 * 60; frame += 1) {
      const elapsed = frame / 60;
      const state = mudflatStageTideState(elapsed, interval);
      assert.ok(state.fill >= 0 && state.fill <= 1);
      if (state.impactCycle > lastImpact) {
        lastImpact = state.impactCycle;
        hits.push(elapsed);
        assert.equal(state.fill, 1, "each damage check occurs only at the full-water crest");
      }
    }
    assert.deepEqual(hits, Array.from({ length: Math.floor((239 - 1) / interval) }, (_, index) => (index + 1) * interval + 1));
    assert.equal(mudflatStageTideState(240, interval).fill, 0, "final return tide takes over without periodic damage");
  }
  assert.equal(mudflatStageTideState(49, 0).fill, 0);
  assert.equal(mudflatStageTideState(49, 0).impactCycle, 0);
  assert.equal(mudflatTideStats(242, 100).active, true, "return tide stays full instead of draining");
});

test("rescue retry restores the stage-entry checkpoint, fills HP, and charges thirty percent of coins", async () => {
  const { createStageEntryCheckpoint, createRescueRetryCampaign, mudflatRescueCost, MUDFLAT_RESCUE_COST_RATE } = await import("../app/mudflat-retry.js");
  assert.equal(MUDFLAT_RESCUE_COST_RATE, .3);
  for (const mode of ["normal", "kids"]) {
    const campaign = { version: 1, mode, characterId: mode === "kids" ? "netter" : "lumi", stage: 14, coins: 732,
      hp: 70, maxHp: 140, baseMaxHp: 100, level: 5, xp: 4, nextXp: 35,
      levels: { hoe: 1, net: 1 }, equipment: { vest: 2 }, inventory: { clam: 3 }, lastHaul: { crab: 2 },
      totalScore: 2400, lastSaleValue: 36, lastBossCaught: true, pendingSkillDiscovery: true };
    const checkpoint = createStageEntryCheckpoint(campaign);
    const { campaign: restored, rescueCost } = createRescueRetryCampaign(checkpoint);
    assert.equal(restored.characterId, campaign.characterId);
    assert.equal(restored.stage, 14, "endless stages must not be clamped to stage 9");
    assert.equal(mudflatRescueCost(732), 220);
    assert.equal(rescueCost, 220, "fractional costs round up so the full thirty-percent penalty is never waived");
    assert.equal(restored.coins, 512);
    assert.equal(restored.totalScore, 2400);
    for (const key of ["level", "xp", "nextXp"]) assert.equal(restored[key], campaign[key]);
    assert.deepEqual(restored.levels, campaign.levels);
    assert.deepEqual(restored.equipment, campaign.equipment);
    assert.equal(restored.hp, 140);
    assert.equal(restored.maxHp, 140);
    assert.equal(restored.pendingSkillDiscovery, false);
    assert.notEqual(restored.levels, campaign.levels);
    assert.notEqual(restored.inventory, campaign.inventory);
    assert.notEqual(restored.lastHaul, campaign.lastHaul);
    assert.equal(campaign.hp, 70);
    assert.equal(campaign.coins, 732);
    assert.equal(checkpoint.coins, 732);
  }
  assert.equal(mudflatRescueCost(0), 0);
  assert.equal(mudflatRescueCost(1), 1);
  const source = await readMudflatSourceBundle();
  assert.match(source, /defeatRetryRef.current = stageEntryRef.current \? createStageEntryCheckpoint\(stageEntryRef.current\)/);
  const defeat = source.slice(source.indexOf('if (screen === "defeat") return'), source.indexOf('const pauseLayer ='));
  assert.match(defeat, /onClick=\{reset\}>메인 화면으로/);
  assert.doesNotMatch(defeat, /onClick=\{onExit\}>메인 화면으로|3초|비밀|길게 누르/);
  assert.match(source, /const beginAtStage = \(stage: number, secretEntry = false, tutorialEntry = false\) => \{\s*defeatRetryRef.current = null/);
  assert.match(source, /stageEntryRef.current = createStageEntryCheckpoint\(nextCampaign\)/);
  assert.match(source, /const reset = \(\) => \{[\s\S]*?defeatRetryRef\.current = null; stageEntryRef\.current = null/);
  assert.match(source, /createRescueRetryCampaign\(checkpoint\)/);
  assert.match(source, /runtime\.playerMessage = `구조 비용 \$\{rescueCost\.toLocaleString\(\)\}C를 내고 다시 갯벌로 돌아왔습니다\.`/);
});

test("secret route entry sets only the requested skills and leaves ordinary starts unchanged", async () => {
  const { withSecretExpeditionSkills } = await import("../app/mudflat-secret-entry.js");
  for (const characterId of ["beginner", "lumi"]) {
    for (let stage = 1; stage <= 9; stage++) {
      const fresh = { mode: "normal", characterId, stage, hp: 100, maxHp: 100, coins: 0, level: 1, xp: 0, nextXp: 10,
        levels: { tongs: 1, digging: 1, basket: 0, rocker: 0, boots: 0, net: 0, snack: 0, harpoon: 0 },
        equipment: { headlamp: 0, cooler: 0, vest: 0, gloves: 0, waders: 0 }, inventory: {}, lastHaul: {} };
      const original = structuredClone(fresh);
      const boosted = withSecretExpeditionSkills(fresh);
      assert.deepEqual(boosted.levels, { ...original.levels, electric: 5, basket: 5, rocker: 5, "cast-net": 1 });
      assert.deepEqual({ ...boosted, levels: original.levels }, original, "stage, skin, equipment, coins and XP are unchanged");
      assert.deepEqual(fresh, original, "the preset never mutates the ordinary start");
      assert.notEqual(boosted.levels, fresh.levels);
    }
  }
  const kids = { mode: "kids", levels: { hoe: 2, basket: 0 } };
  assert.equal(withSecretExpeditionSkills(kids), kids, "normal-mode-only skills must not leak into kids mode");
  const source = await readMudflatSourceBundle();
  const route = source.slice(source.indexOf('<div className="ms-stage-route-list">'), source.indexOf('if (screen === "camp" && campaign)'));
  assert.match(route, /<MudflatHoldButton key=\{`\$\{mode\}:\$\{stage.stage\}`\}/);
  assert.match(route, /disabled=\{!unlocked\}/);
  assert.match(route, /onShort=\{\(\) => setSelectedStage\(stage.stage\)\}/);
  assert.match(route, /if \(mode === "normal"\) beginAtStage\(stage.stage, true\); else setSelectedStage\(stage.stage\)/);
  assert.doesNotMatch(route, /3초|비밀|길게 누르/);
  assert.match(source, /Math.min\(highestUnlockedStage, Math.floor\(stage\)\)/);
  // 일반 시작은 새 캠페인에 원정 순위 등록 자격 표시만 더한다(기술·장비는 그대로).
  assert.match(source, /secretEntry \? withSecretExpeditionSkills\(freshCampaign\) : \{ \.\.\.freshCampaign, rankEligible: mode === "normal" && entryStage === 1 \}/);
  assert.match(source, /const begin = \(\) => beginAtStage\(selectedStage\)/);
  assert.match(source, /const beginWithTutorial = \(\) => beginAtStage\(1, false, true\)/);
});

// 가운데 정렬된 전체 화면 덮개(position:fixed; place-items:center) 안의 패널은 기본 규칙에서 최대 높이와 스크롤을 가져야 한다.
// 모바일 미디어 쿼리에만 있으면 데스크톱의 낮은 창에서 패널 위아래가 잘리고 덮개가 스크롤되지 않아 아래쪽 버튼을 누를 수 없다.
test("centered full-screen overlay panels can scroll on short desktop viewports", async () => {
  const baseRule = (css, selector) => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    let depth = 0; let buffer = ""; const stack = [];
    for (const char of stripped) {
      if (char === "{") { stack.push(buffer.trim()); buffer = ""; depth += 1; continue; }
      if (char === "}") {
        const sel = stack.pop() ?? ""; const body = buffer; buffer = ""; depth -= 1;
        const inMedia = stack.some((item) => item.startsWith("@"));
        if (!inMedia && sel.replace(/\s+/g, " ") === selector) return body.replace(/\s+/g, "");
        continue;
      }
      buffer += char;
    }
    return null;
  };
  const cases = [
    ["../app/mudflat-survivor.css", ".ms-layer>section"],
    ["../app/paper-dungeon.css", ".pd-reward-layer > section"],
    ["../app/scotland-yard.css", ".sy-tutorial-modal, .sy-rules-modal"],
    ["../app/whitechapel.css", ".wc-tutorial, .wc-rules"],
    ["../app/clocktowers.css", ".ct-rules-layer > section, .ct-result-layer > section"],
    ["../app/globals.css", ".learning-modal"],
    ["../app/globals.css", ".dice-rules-card"],
    ["../app/camel-up.css", ".cu-modal,.cu-choice"],
  ];
  for (const [file, selector] of cases) {
    const css = await readFile(new URL(file, import.meta.url), "utf8");
    const body = baseRule(css, selector);
    assert.ok(body, `${file} ${selector} 기본 규칙이 있어야 한다`);
    assert.match(body, /max-height:(calc\(100d?vh-\d+px\)|min\([^)]*vh[^)]*\)|\d+d?vh)/, `${file} ${selector} 최대 높이`);
    assert.match(body, /overflow(-y)?:(auto|hiddenauto)/, `${file} ${selector} 스크롤`);
  }
});

// JSX 여는 태그를 읽는다. 속성의 { } 안 화살표 함수와 따옴표 문자열을 건너뛰고, 태그 이름·속성 문자열·끝 위치·자기 닫힘 여부를 돌려준다.
function readJsxTag(source, start) {
  const name = source.slice(start + 1).match(/^[A-Za-z][\w.-]*/);
  if (!name) return null;
  let index = start + 1 + name[0].length; let depth = 0; let quote = null;
  for (; index < source.length; index += 1) {
    const char = source[index];
    if (quote) { if (char === quote && source[index - 1] !== "\\") quote = null; continue; }
    if (char === "\"" || char === "'" || char === "`") { quote = char; continue; }
    if (char === "{") { depth += 1; continue; }
    if (char === "}") { depth = Math.max(0, depth - 1); continue; }
    if (char === ">" && depth === 0) {
      const attrs = source.slice(start + 1 + name[0].length, index);
      return { tag: name[0], attrs, end: index + 1, selfClosing: attrs.trimEnd().endsWith("/") };
    }
  }
  return null;
}

// 모든 스타일시트에서 가운데 정렬된 전체 화면 덮개를 자동으로 모아, 그 안의 패널이 기본 규칙에서 뷰포트 기준
// 최대 높이와 스크롤을 갖는지(또는 덮개 자체가 overflow:auto + safe 정렬인지) 검사한다. 새 게임이 새 덮개를 만들면
// 자동으로 검사 대상에 들어가며, 버튼 없는 짧은 안내문만 이유와 함께 제외할 수 있다. 규칙은 AGENTS.md "Full-screen overlays".
test("every centered full-screen overlay keeps its panel scrollable in the base rules", async () => {
  const { readdir } = await import("node:fs/promises");
  const walk = async (dir, pattern) => {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name.startsWith(".")) continue;
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) files.push(...await walk(path, pattern));
      else if (pattern.test(entry.name)) files.push(path);
    }
    return files;
  };
  const appDir = new URL("../app", import.meta.url).pathname;
  const cssFiles = await walk(appDir, /\.css$/);
  const tsxFiles = await walk(appDir, /\.tsx$/);
  // CSS를 (선택자, 선언, 미디어 쿼리 안 여부)로 펼친다.
  const rules = [];
  for (const file of cssFiles) {
    const css = (await readFile(file, "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
    const stack = []; let buffer = "";
    for (const char of css) {
      if (char === "{") { stack.push(buffer.trim()); buffer = ""; continue; }
      if (char === "}") {
        const selector = stack.pop() ?? ""; const body = buffer; buffer = "";
        if (!selector.startsWith("@")) {
          const inMedia = stack.some((item) => item.startsWith("@"));
          for (const single of selector.split(",")) rules.push({ file: file.slice(appDir.length + 1), selector: single.trim().replace(/\s+/g, " "), body: body.replace(/\s+/g, "").toLowerCase(), inMedia });
        }
        continue;
      }
      buffer += char;
    }
  }
  const centered = (body) => /(place-items|place-content|align-items|align-content|justify-content):(safe)?center/.test(body);
  const fullScreen = (body) => body.includes("position:fixed") && (body.includes("inset:0") || (body.includes("top:0") && body.includes("bottom:0")));
  const overlayClasses = new Map();
  for (const rule of rules) {
    const match = rule.selector.match(/^\.([\w-]+)$/);
    if (!match || !fullScreen(rule.body) || !centered(rule.body)) continue;
    overlayClasses.set(match[1], rule.file);
  }
  assert.ok(overlayClasses.size >= 20, `덮개 수집이 너무 적다: ${overlayClasses.size}`);
  assert.ok(overlayClasses.has("ms-layer") && overlayClasses.has("overlay-layer"), "해루질럿 덮개와 공용 덮개가 수집돼야 한다");
  // 버튼 없는 짧은 안내문만 이유와 함께 제외한다.
  const excluded = {
    "bk-notice": "박살 세로 화면 안내문. 버튼 없는 두 줄 안내라 뷰포트보다 길어질 수 없다.",
    "sr-orientation-notice": "스타크 리프트 세로 화면 안내문. 버튼 없는 세 줄 안내라 뷰포트보다 길어질 수 없다.",
    "chess-promotion-backdrop": "체스 승급 선택. 기물 버튼 4개 한 줄짜리 작은 패널이다.",
  };
  const baseBody = (predicate) => rules.filter((rule) => !rule.inMedia && predicate(rule.selector)).map((rule) => rule.body).join(";");
  // 뷰포트 기준 최대 높이 + 스크롤. overflow:hidden은 패널이 세로 flex라 안쪽 목록이 스크롤하는 구조일 때만 인정한다.
  const scrollable = (body) => /max-height:[^;]*(\d+d?vh|100%)/.test(body)
    && (/overflow(-y)?:(auto|hiddenauto|scroll)/.test(body) || (/overflow:hidden/.test(body) && body.includes("display:flex") && body.includes("flex-direction:column")));
  const layerScrolls = (body) => /overflow(-y)?:auto/.test(body) && /(place-content|align-content|align-items):safecenter/.test(body);
  const problems = [];
  for (const [overlay, file] of overlayClasses) {
    if (excluded[overlay]) continue;
    const ownBody = baseBody((selector) => selector === `.${overlay}`);
    if (layerScrolls(ownBody)) continue;
    // TSX에서 덮개 요소의 직접 자식 요소(태그와 첫 클래스)를 모은다. 속성 안의 화살표 함수({ ... })와 문자열을 건너뛰며 여는 태그를 읽는다.
    const children = new Set();
    for (const file of tsxFiles) {
      const source = await readFile(file, "utf8");
      const classPattern = new RegExp("className=\\{?[`\"]" + overlay + "(?:[\\s`\"$])");
      for (let index = source.indexOf("<"); index !== -1 && index < source.length; index = source.indexOf("<", index + 1)) {
        const tag = readJsxTag(source, index);
        if (!tag || !classPattern.test(tag.attrs)) continue;
        let position = tag.end; let depth = 0;
        for (let guard = 0; guard < 4000; guard += 1) {
          const next = source.indexOf("<", position);
          if (next === -1) break;
          if (source[next + 1] === "/") {
            if (depth === 0) break;
            depth -= 1; position = source.indexOf(">", next) + 1; continue;
          }
          const child = readJsxTag(source, next);
          if (!child) { position = next + 1; continue; }
          if (depth === 0) {
            const classMatch = child.attrs.match(/className=\{?[`"]([^`"$]+)/);
            children.add(JSON.stringify([child.tag, classMatch ? classMatch[1].trim().split(/\s+/)[0] : null]));
          }
          if (!child.selfClosing) depth += 1;
          position = child.end;
        }
      }
    }
    if (children.size === 0) { problems.push(`${file}: .${overlay} 덮개를 TSX에서 찾지 못했다. 덮개 자체에 overflow-y:auto와 safe center를 주거나 제외 목록에 이유를 적어라.`); continue; }
    // 직접 자식 중 적어도 하나(패널)는 스크롤 규칙을 가져야 한다. 닫기용 배경 버튼 같은 작은 자식은 건너뛴다.
    const failures = [];
    let passed = false;
    for (const entry of children) {
      const [tag, className] = JSON.parse(entry);
      const selectorsForChild = (selector) => selector === `.${overlay}>${tag}` || selector === `.${overlay} > ${tag}` || selector === `.${overlay} ${tag}`
        || (className !== null && (selector === `.${className}` || selector === `.${overlay}>.${className}` || selector === `.${overlay} > .${className}` || selector === `.${overlay} .${className}`));
      if (scrollable(baseBody(selectorsForChild))) { passed = true; break; }
      failures.push(`<${tag}${className ? ` class="${className}"` : ""}>`);
    }
    if (!passed) problems.push(`${file}: .${overlay} 안의 ${failures.join(", ")} 기본 규칙에 뷰포트 기준 max-height와 overflow:auto가 없다 (미디어 쿼리 안에만 있으면 안 됨). 공용 .overlay-panel을 쓰거나 기본 규칙에 넣어라.`);
  }
  assert.deepEqual(problems, []);
});

test("secret retry hold fires once after three seconds and cancels without falling back", async () => {
  const { createRetryHold, SECRET_RETRY_HOLD_MS } = await import("../app/mudflat-retry.js");
  let now = 0, id = 0, short = 0, long = 0;
  const pending = new Map();
  const schedule = (fn, ms) => { const key = ++id; pending.set(key, { at: now + ms, fn }); return key; };
  const advance = (ms) => { now += ms; for (const [key, task] of pending) if (task.at <= now) { pending.delete(key); task.fn(); } };
  const hold = createRetryHold(() => short++, () => long++, schedule, (key) => pending.delete(key));
  assert.equal(SECRET_RETRY_HOLD_MS, 3000);
  hold.cancel(); hold.click(); // assistive click still works after idle cleanup
  assert.equal(short, 1);
  hold.start(); advance(2999);
  assert.equal(long, 0);
  hold.release(); hold.click(); advance(1);
  assert.equal(short, 2);
  assert.equal(long, 0);
  hold.start(); advance(1500); hold.start(); advance(1499);
  assert.equal(long, 0);
  advance(1);
  assert.equal(long, 1, "repeated keydowns do not restart or duplicate the hold");
  hold.release(); hold.click(); advance(3000);
  assert.equal(short, 2, "release/click after a secret retry must not reset its stats");
  assert.equal(long, 1);
  hold.start(); advance(2500); hold.cancel(); advance(1000); hold.release(); hold.click();
  assert.equal(short, 2);
  assert.equal(long, 1);
  assert.equal(pending.size, 0);
  hold.start(); advance(100); hold.release(); hold.cancel(); hold.click();
  assert.equal(short, 3);
  const button = await readFile(new URL("../app/mudflat-retry-button.tsx", import.meta.url), "utf8");
  assert.match(button, /onPointerCancel=\{cancel\} onLostPointerCapture=\{cancel\} onBlur=\{cancel\}/);
  assert.match(button, /getBoundingClientRect\(\)/);
  assert.match(button, /document.hidden/);
  assert.match(button, /event.repeat/);
  assert.match(button, /onContextMenu=\{\(event\) => event.preventDefault\(\)\}/);
  assert.match(button, /window.removeEventListener\("blur", stop\)/);
  assert.match(button, /\[hold, disabled\]/);
  assert.match(button, /if \(!disabled\) onLong\(\)/);
  assert.match(button, /<MudflatHoldButton className="ms-primary ms-retry-button" onShort=\{onRetry\} onLong=\{onSecretRetry\}/);
});

test("children's automatic net only acquires and follows targets inside the live viewport", async () => {
  const { mudflatKidsNetCanTarget } = await import("../app/mudflat-survivor-engine.js");
  const player = { x: 1400, y: -900 };
  for (const [width, height] of [[320, 420], [720, 420], [1440, 900]]) {
    const worldPoint = (x, y, size = 20) => ({ x: player.x + x - width / 2, y: player.y + y - height / 2, size });
    assert.equal(mudflatKidsNetCanTarget(player, player, width, height), true);
    for (const [x, y] of [[36, height / 2], [width - 36, height / 2], [width / 2, 36], [width / 2, height - 36]]) {
      assert.equal(mudflatKidsNetCanTarget(worldPoint(x, y), player, width, height), true);
    }
    for (const [x, y] of [[35, height / 2], [width - 35, height / 2], [width / 2, 35], [width / 2, height - 35], [-100, -100], [width + 100, height + 100]]) {
      assert.equal(mudflatKidsNetCanTarget(worldPoint(x, y), player, width, height), false);
    }
    assert.equal(mudflatKidsNetCanTarget(worldPoint(50, height / 2, 80), player, width, height), false);
    const target = worldPoint(width - 40, height / 2);
    assert.equal(mudflatKidsNetCanTarget(target, player, width, height), true);
    assert.equal(mudflatKidsNetCanTarget(target, { ...player, x: player.x - 10 }, width, height), false);
    assert.equal(mudflatKidsNetCanTarget(target, player, width / 2, height), false);
  }
  const source = await readMudflatSourceBundle();
  assert.match(source, /const netTargets = runtime.mode === "kids"[\s\S]*?revealedCreatures.filter\(\(creature\) => creature.hp > 0 && mudflatKidsNetCanTarget\(creature, runtime.player, width, height\)\)[\s\S]*?: revealedCreatures/);
  assert.match(source, /runtime.netClock <= 0 && netTargets.length/);
  assert.match(source, /const target = netTargets.reduce/);
  assert.match(source, /const trackedTarget = netTargets.find[\s\S]*?if \(!netSlam.area && \(!trackedTarget \|\| trackedTarget.hp <= 0\)\) \{\s*netSlam.life = 0;\s*continue;/);
  assert.match(source, /if \(!netSlam.area && !mudflatKidsNetCanTarget\(netSlam, runtime.player, width, height\)\) continue;/);
});

test("children's collection effects preserve range, orbit, and canvas state", async () => {
  const { HARVEST_PULSE_SECONDS, harvestPulseFrame, saltSpiritPose, drawHarvestPulse, drawSaltSpirit } = await import("../app/mudflat-kids-effects.js");
  assert.equal(harvestPulseFrame(0, 102).opacity, 0);
  let previousRadius = 0;
  for (let frame = 0; frame <= 60; frame += 1) {
    const pulse = harvestPulseFrame(HARVEST_PULSE_SECONDS * (1 - frame / 60), 102);
    assert.ok(pulse.waveRadius >= previousRadius && pulse.waveRadius <= 102);
    assert.ok(pulse.opacity >= 0 && pulse.opacity <= 1);
    previousRadius = pulse.waveRadius;
  }
  const states = [];
  const gradientColors = [];
  let drawCalls = 0;
  const context = new Proxy({ globalAlpha: 1 }, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === "save") return () => states.push({ ...target });
      if (key === "restore") return () => { assert.ok(states.length > 0); Object.assign(target, states.pop()); };
      return (...args) => {
        drawCalls += 1;
        for (const value of args) if (typeof value === "number") assert.ok(Number.isFinite(value));
        if (String(key).startsWith("create")) return { addColorStop(offset, color) { assert.ok(offset >= 0 && offset <= 1); gradientColors.push(color); } };
      };
    },
  });
  for (const level of [1, 2, 6]) {
    const count = 1 + Math.floor(level / 2);
    for (const elapsed of [0, .25, 240]) {
      for (let index = 0; index < count; index += 1) {
        const pose = saltSpiritPose(elapsed, level, index);
        assert.ok(Math.abs(Math.hypot(pose.x, pose.y) - (66 + level * 3)) < 1e-8);
        assert.equal(pose.angle, elapsed * (1.8 + level * .08) + index / count * Math.PI * 2);
        drawSaltSpirit(context, 180, 320, elapsed, level, index);
        assert.equal(states.length, 0);
        assert.equal(context.globalAlpha, 1);
      }
      drawHarvestPulse(context, 180, 320, 78 + level * 12, HARVEST_PULSE_SECONDS * .5, elapsed);
      assert.equal(states.length, 0);
      assert.equal(context.globalAlpha, 1);
    }
  }
  assert.ok(drawCalls > 0);
  assert.ok(gradientColors.includes("rgba(170,208,198,.25)"), "the ripple has a slightly stronger sea-green crest");
});

test("uses the salt spirit name throughout the children's mode without renaming normal digging", async () => {
  const source = await readMudflatSourceBundle();
  assert.equal(MUDFLAT_UPGRADES.find((skill) => skill.id === "salt").name, "소금 결정의 정령");
  assert.equal(MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === "digging").name, "호미질");
  assert.equal(MUDFLAT_UPGRADES.find((skill) => skill.id === "hoe").name, "갯벌 파동");
  assert.equal(MUDFLAT_UPGRADES.find((skill) => skill.id === "net").name, "장거리 자동 뜰채");
  assert.doesNotMatch(source, /왕소금|radius, -\.18, Math\.PI \* 1\.55/);
  assert.match(source, /갯벌 파동 Lv\.2/);
  assert.match(source, /뜰채장인 채리/);
  assert.match(source, /장거리 자동 뜰채 Lv\.2/);
  assert.match(source, /갯벌소년 펄럭/);
  assert.match(source, /바다요정 바요/);
  assert.match(source, /saltSpiritPose\(actionTime, saltLevel, index\)/);
  assert.match(source, /drawSaltSpirit\(context/);
  assert.match(source, /drawHarvestPulse\(context/);
  assert.match(source, /소금 결정의 정령 Lv\.2/);
});

test("preloads and caches Lumi art, reports failures, and retries without a default-character flash", async () => {
  const saved = Object.fromEntries(["Image", "document", "window"].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const images = [];
  const timers = new Map();
  let timerId = 0;
  try {
    globalThis.Image = class {
      naturalWidth = 16;
      naturalHeight = 6;
      onload = null;
      onerror = null;
      constructor() { images.push(this); }
    };
    globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({
      drawImage() {}, putImageData() {},
      getImageData: () => ({ data: new Uint8ClampedArray(16 * 6 * 4).fill(255) }),
    }) }) };
    globalThis.window = {
      setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
      clearTimeout(id) { timers.delete(id); },
    };
    const { loadLumiArt, drawLumiGatherer } = await import("../app/mudflat-lumi-renderer.ts");
    const first = loadLumiArt();
    assert.equal(first.status, "loading");
    assert.equal(loadLumiArt(), first, "selection and game entry share one load");
    assert.equal(loadLumiArt(true), first, "do not duplicate an in-flight request");
    assert.equal(drawLumiGatherer({}, 0, 0, createLumiMotion(), first, 0, false, false, 0), false);
    assert.equal(images.length, 1);
    images[0].onerror();
    assert.equal(await first.ready, false);
    assert.equal(first.status, "error");
    const timedOut = loadLumiArt(true);
    timers.values().next().value();
    assert.equal(await timedOut.ready, false);
    assert.equal(timedOut.status, "error", "a stalled request must offer retry rather than wait forever");
    const retry = loadLumiArt(true);
    images[2].onload();
    assert.equal(await retry.ready, true);
    assert.equal(retry.status, "ready");
    assert.equal(retry.frames.length, 24);
    assert.equal(loadLumiArt(), retry, "next stages reuse fully prepared frames");
    assert.equal(timers.size, 0);
  } finally {
    for (const key of ["Image", "document", "window"]) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete globalThis[key];
    }
  }
  const source = await readMudflatSourceBundle();
  assert.match(source, /const startLumiHold[\s\S]*?loadLumiArt\(\);[\s\S]*?window\.setTimeout/);
  assert.match(source, /if \(lumiArt && lumiArt\.status !== "ready"\) \{[\s\S]*?return;\s*\}[\s\S]{0,500}?update\(runtime\.deathClock !== undefined \? dt \* DEATH_SLOW_MOTION : dt/);
  assert.match(source, /if \(characterId !== "lumi"\) drawGatherer/);
  assert.doesNotMatch(source, /if \(!lumiDrawn\) drawGatherer/);
  assert.match(source, /\{lumiLoadingLayer\}/);
  assert.match(source, /loadLumiArt\(true\); setRunId/);
});

test("experience rewards visibly rise and fly before granting XP exactly once at every attraction level", () => {
  for (const fps of [30, 60, 120]) {
    for (const level of [0, 1, 5, 6]) {
      for (const cooler of [0, 6]) {
        const radius = 50 + level * 24 + cooler * 12;
        for (const distance of [0, 20, 40, radius - 1]) {
          const pickup = createExperiencePickup(7, distance, 0, 13);
          const player = { x: 0, y: 0 };
          let total = 0;
          let time = 0;
          let flightFrames = 0;
          for (let frame = 0; frame < fps * 2 && total === 0; frame += 1) {
            total += advanceExperiencePickup(pickup, player, radius, 1 / fps);
            time += 1 / fps;
            if (time < EXPERIENCE_RISE_SECONDS) {
              assert.equal(total, 0);
              assert.ok(pickup.visualY < 0);
            }
            if (pickup.phase === "pull") flightFrames += 1;
            assert.ok(pickup.trail.length <= 5);
          }
          assert.equal(total, 13);
          assert.ok(time >= .34 - 1e-9 && time < .5, `readable but brief flight at ${fps} fps`);
          assert.ok(flightFrames >= Math.floor(.2 * fps));
          assert.equal(pickup.phase, "arrived");
          assert.equal(pickup.visualX, player.x);
          assert.equal(pickup.visualY, player.y - 10);
          assert.equal(advanceExperiencePickup(pickup, player, radius, 1 / fps), 0);
        }
      }
    }
  }
  const slowFrame = createExperiencePickup(2, 0, 0, 5);
  assert.equal(advanceExperiencePickup(slowFrame, { x: 0, y: 0 }, 194, 2), 0);
  assert.equal(slowFrame.phase, "spawn", "a frame stall must not erase the visible sequence");
});

test("experience attraction respects its radius, tracks movement, and freezes safely in camp", () => {
  const player = { x: 0, y: 0 };
  const pickup = createExperiencePickup(4, 74, 0, 8);
  for (let frame = 0; frame < 60; frame += 1) assert.equal(advanceExperiencePickup(pickup, player, 74, 1 / 60), 0);
  assert.equal(pickup.phase, "idle");
  assert.equal(pickup.visualY, 0);
  assert.equal(pickup.xp, 8);
  player.x = 1;
  advanceExperiencePickup(pickup, player, 74, 1 / 60);
  assert.equal(pickup.phase, "pull");
  const beforeCamp = structuredClone(pickup);
  for (let frame = 0; frame < 60; frame += 1) assert.equal(advanceExperiencePickup(pickup, player, 74, 1 / 60, true), 0);
  assert.deepEqual(pickup, beforeCamp, "keep pending rewards and flight progress without collecting in camp");
  let total = 0;
  for (let frame = 0; frame < 60 && !total; frame += 1) {
    player.x += 4; player.y += 2;
    total += advanceExperiencePickup(pickup, player, 74, 1 / 60);
  }
  assert.equal(total, 8);
  assert.equal(pickup.visualX, player.x);
  assert.equal(pickup.visualY, player.y - 10);
});

test("keeps experience flights above gameplay art and explains checkpoint rescue cost", async () => {
  const source = await readMudflatSourceBundle();
  const styles = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");
  assert.equal((source.match(/runtime\.pickups\.push\(createExperiencePickup\(/g) ?? []).length, 2, "both creature and clam rewards use the animation");
  assert.match(source, /advanceExperiencePickup\(pickup, runtime\.player, pickupRadius, dt\)/);
  assert.doesNotMatch(source, /runtime\.xpCollectLife = inBaseCamp \? 0/);
  assert.doesNotMatch(source, /if \(distance < 22\).*runtime\.xp/);
  const gathererDraw = source.indexOf('if (characterId !== "lumi") drawGatherer');
  assert.ok(gathererDraw > 0 && source.indexOf("// Active rewards sit above") > gathererDraw);
  assert.match(source, /if \(earnedExperience > 0\) \{ hudClock = 0; snapshot\(runtime\); \}/);
  assert.match(source, /data-xp-collecting=\{hud\.xpCollecting \|\| undefined\}/);
  assert.match(source, /<p className="ms-reentry-note">스테이지 진입 시점의 장비·기술·경험치로 복구됩니다\.<br \/>보유 코인의 30%인 <strong>\{defeatRescueCost\.toLocaleString\(\)\}C<\/strong>가 구조 비용으로 차감됩니다\.<\/p>/);
  assert.match(styles, /\.ms-result\.defeat \.ms-reentry-note\{margin:10px 0 18px!important;color:#d6cbc7!important\}/);
  assert.doesNotMatch(source, /한 번 연 스테이지는 유지됩니다/);
});

test("entering camp cancels every harvest effect without deleting rewards or world state", async () => {
  const { mudflatStopHarvestInCamp } = await import("../app/mudflat-survivor-engine.js");
  const queues = ["projectiles", "harpoons", "netSlams", "castNets", "clamReveals"];
  for (const mode of ["normal", "kids"]) {
    for (const stage of [1, 2, 8]) {
      const progress = (stage - 1) / 7;
      const radii = { radiusX: 92 * (5 - 3.2 * progress), radiusY: 92 * (1 - .26 * progress) };
      const runtime = {
        mode, stage, player: { x: 0, y: 0, hp: 82, walking: true },
        baseCamp: { x: 0, y: 0 }, baseCampGuideShown: false,
        ...Object.fromEntries(queues.map((key) => [key, [{ id: key, life: .01 }]])),
        hoeEffect: .3, electricPulseLife: .2, rockFlipEffect: { rockId: 1, life: .001 },
        clamHoles: [{ id: 1, progress: 1.99 }],
        bursts: [{ id: 1, kind: "harvest" }, { id: 2 }],
        floatTexts: [{ id: 1, kind: "harvest" }, { id: 2, kind: "playerDamage" }, { id: 3 }],
        pickups: [{ x: 0, y: 0, xp: 8 }], creatures: [{ id: 1, hp: 20 }], rocks: [{ id: 1 }],
        basket: { clam: 4 }, caught: 4, xp: 12, hoeClock: .3, electricClock: .4, selfShockClock: 2,
        elapsed: 230, paused: false,
      };
      const before = structuredClone(runtime);
      assert.equal(mudflatStopHarvestInCamp(runtime, radii), false, "an unrevealed camp has no effect");
      assert.deepEqual(runtime, before);
      runtime.baseCampGuideShown = true;
      runtime.player.x = radii.radiusX + .01;
      const outside = structuredClone(runtime);
      assert.equal(mudflatStopHarvestInCamp(runtime, radii), false);
      assert.deepEqual(runtime, outside, "harvesting outside the camp is untouched");
      runtime.player.x = radii.radiusX;
      assert.equal(mudflatStopHarvestInCamp(runtime, radii), true, "the shoreline is inside the camp");
      for (const key of queues) assert.deepEqual(runtime[key], [], key);
      assert.equal(runtime.hoeEffect, 0);
      assert.equal(runtime.electricPulseLife, 0);
      assert.equal(runtime.rockFlipEffect, null, "a nearly finished rock cannot complete on entry");
      assert.equal(runtime.clamHoles[0].progress, 0);
      assert.deepEqual(runtime.bursts, [{ id: 2 }], "keep environmental effects");
      assert.deepEqual(runtime.floatTexts, [{ id: 2, kind: "playerDamage" }, { id: 3 }]);
      for (const key of ["pickups", "creatures", "rocks", "basket", "caught", "xp", "hoeClock", "electricClock", "selfShockClock", "elapsed", "paused"]) {
        assert.deepEqual(runtime[key], before[key], `preserve ${key}`);
      }
      assert.equal(runtime.player.hp, 82);
      assert.equal(runtime.player.walking, true);
      const stopped = structuredClone(runtime);
      assert.equal(mudflatStopHarvestInCamp(runtime, radii), true);
      assert.deepEqual(runtime, stopped, "staying in camp is idempotent");
      runtime.player.x = 0; runtime.player.y = radii.radiusY + .01;
      assert.equal(mudflatStopHarvestInCamp(runtime, radii), false, "leaving camp re-enables actions");
      assert.deepEqual(runtime.castNets, [], "cancelled casts never return after leaving");
    }
  }
});

test("camp obstacle exclusion accounts for the full footprint at every stage size", () => {
  const camp = { x: 987, y: -654 };
  for (let stage = 1; stage <= 8; stage += 1) {
    const progress = (stage - 1) / 7;
    const radii = { radiusX: 92 * (5 - 3.2 * progress), radiusY: 92 * (1 - .26 * progress) };
    for (const clearance of [37, 46, 48, 49]) {
      assert.equal(mudflatCampObstacleAllowed(camp, camp, radii, false, clearance), true, "hidden camp does not affect initial spawns");
      assert.equal(mudflatCampObstacleAllowed(camp, camp, radii, true, clearance), false);
      for (const angle of [0, .3, Math.PI / 2, Math.PI, -Math.PI / 4]) {
        const point = { x: camp.x + Math.cos(angle) * (radii.radiusX + clearance * .9), y: camp.y + Math.sin(angle) * (radii.radiusY + clearance * .9) };
        assert.equal(mudflatCampObstacleAllowed(point, camp, radii, true, clearance), false, "camp edge and shoreline buffer remain clear");
      }
      assert.equal(mudflatCampObstacleAllowed({ x: camp.x + radii.radiusX + clearance + 1, y: camp.y }, camp, radii, true, clearance), true);
    }
  }
});

test("all rock, hole, and falling-rock spawn paths respect the camp exclusion", async () => {
  const source = await readMudflatSourceBundle();
  assert.equal((source.match(/runtime\.rocks\.push\(/g) ?? []).length, 1, "all rocks use the guarded addRock helper");
  assert.match(source, /if \(!campObstacleAllowed\(rock, rock\.radius \+ 20\)\) return false;\s*runtime\.rocks\.push\(rock\)/);
  assert.match(source, /if \(campObstacleAllowed\(hole, 48\)\) runtime\.clamHoles\.push\(hole\)/);
  assert.match(source, /kind(?:: ClamHole\["kind"\])? = runtime\.stage === GAEBUL_STAGE/);
  assert.match(source, /if \(campObstacleAllowed\(falling, falling\.radius \+ 20\)\) runtime\.fallingRocks\.push\(falling\)/);
  assert.match(source, /function drawFallingRockTarget\(/);
  assert.match(source, /function drawFallingRockBody\(/);
  assert.match(source, /const fall = progress \* progress/);
  assert.match(source, /drawFallingRockBody\(context, screenPoint\(falling\), falling, height\)/);
  assert.match(source, /const FALLING_ROCK_DAMAGE = 100/);
  assert.match(source, /damagePlayer\(FALLING_ROCK_DAMAGE, "#d69d68", "운석 충돌"\)/);
  // 운석: 예고부터 낙하까지의 시간은 엔진 상수 하나로 정하고(예전 낙석 2.1초의 4배 속도), 화면에는 "낙석"이라는 말을 쓰지 않는다.
  assert.match(source, /life: MUDFLAT_METEOR_FALL_SECONDS, maxLife: MUDFLAT_METEOR_FALL_SECONDS, radius: 29/);
  assert.match(source, /context\.fillText\("운석", 0, -falling\.radius - 12\)/);
  assert.doesNotMatch(source, /낙석/);
  const engine = await import("../app/mudflat-survivor-engine.js");
  assert.equal(engine.MUDFLAT_METEOR_FALL_SECONDS, 2.1 / 4);
  assert.ok(engine.mudflatStageProfile(8).fallingRocks > 0, "8단계에는 운석이 떨어진다");
  // 일시정지 화면: 계속 채집하기는 제목 바로 아래(정보 카드 위)에 하나만 둔다. 카드 아래에 있으면 작은 화면에서 끌어내려야 보인다.
  assert.match(source, /모두 멈춰 있습니다\.<\/p>[\s\S]{0,160}<button className="ms-primary ms-pause-resume" onClick=\{resume\}>계속 채집하기<\/button>\s*<div className="ms-pause-dashboard"/);
  assert.equal((source.match(/>계속 채집하기</g) ?? []).length, 1);
  for (const collection of ["rocks", "clamHoles", "fallingRocks"]) {
    assert.ok(source.includes(`runtime.${collection} = runtime.${collection}.filter((`), `existing ${collection} are cleared when camp appears`);
  }
});

test("uses a throttled character speech bubble when the Mudflat haul container is full", async () => {
  const source = await readMudflatSourceBundle();
  assert.match(source, /const showCatchFullMessage = \(\) =>/);
  assert.match(source, /const CATCH_FULL_MESSAGE = "더 담을 수가 없어\. 다음에는 큰 통을 가져와야겠다\."/);
  assert.match(source, /showPlayerMessage\(CATCH_FULL_MESSAGE, 1\.2\)/);
  assert.match(source, /runtime\.catchFullNoticeClock = 15/);
  assert.match(source, /isCatchFullMessage \? Math\.min\(1, runtime\.playerMessageLife \/ \.45\)/);
  assert.match(source, /function wrapCanvasText\(/);
  assert.match(source, /const messageLines = wrapCanvasText\(context, message, width - 72\)/);
  assert.match(source, /messageLines\.forEach\(\(line, index\) => context\.fillText\(line, width \/ 2, bubbleTop \+ 24 \+ index \* lineHeight\)\)/);
  assert.doesNotMatch(source, /조과통이 가득 찼습니다/);
});

test("offers one shared daily Mudflat ranking without overwriting ordinary expeditions", async () => {
  const source = await readMudflatSourceBundle();
  const route = await readFile(new URL("../app/api/haeru-daily/route.ts", import.meta.url), "utf8");
  const schema = await readFile(new URL("../db/schema.ts", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");

  assert.match(source, /<MudflatDailyChallengePanel onStart=\{beginDailyChallenge\} hasActiveRun=\{Boolean\(savedRun\)\}/);

  // 점수 페이스 비교: 장소가 아니라 같은 시점의 점수를 견준다. 표본은 10초마다, 오늘의 갯벌에서만 찍는다.
  assert.match(schema, /pace: text\("pace"\),/);
  const paceMigration = await readFile(new URL("../drizzle/0007_mudflat_daily_pace.sql", import.meta.url), "utf8");
  assert.match(paceMigration, /^ALTER TABLE `mudflat_daily_results` ADD `pace` text;\s*$/);
  assert.match(source, /if \(dailyChallengeRef\.current\) \{\s*const pace = dailyPaceRef\.current;\s*const due = mudflatDailyPaceSamplesDue\(runtime\.elapsed\);\s*while \(pace\.length < due\) pace\.push\(score\);/);
  assert.match(source, /const rivalScore = mudflatDailyPaceScoreAt\(target\.samples, runtime\.elapsed, target\.score\);/);
  assert.match(source, /dailyRivalRef\.current = rival; dailyPaceRef\.current = \[\];/);
  assert.match(source, /dailyChallengeRef\.current = null; dailyRivalRef\.current = null; dailyPaceRef\.current = \[\];/);
  assert.match(source, /pace: \[\.\.\.dailyPaceRef\.current\],/);
  assert.match(source, / : hud\.rival \? <small className=\{`ms-hud-rival \$\{hud\.rival\.diff >= 0 \? "is-ahead" : "is-behind"\}`\}/);
  assert.match(source, /\{hud\.rival\.mine \? "내 최고" : "1위"\} \{hud\.rival\.score\.toLocaleString\(\)\} · <em>\{mudflatDailyPaceDiffLabel\(hud\.rival\.diff\)\}<\/em>/);
  assert.match(source, /onStart\(\{ \.\.\.payload\.challenge, participantId: identity\.participantId, displayName: normalizedName \}, payload\.rival \?\? null\);/);
  assert.match(source, /pace: result\.pace \?\? \[\],/);
  assert.match(styles, /\.ms-hud-score small\.ms-hud-rival\{[^}]*white-space:nowrap;text-overflow:ellipsis\}/);
  // 서버: 페이스 형식이 틀려도 기록은 받고 페이스만 비운다. 비교 상대 응답에는 참가자 ID를 싣지 않는다.
  assert.match(route, /const pace = normalizeMudflatDailyPace\(payload\.pace\);/);
  assert.match(route, /pace: pace \? JSON\.stringify\(pace\) : null,/);
  assert.match(route, /const \{ participantId: _hidden, pace: _pace, \.\.\.rest \} = entry;/);
  assert.match(route, /return \{ displayName: top\.displayName, score: top\.score, samples, mine: validMudflatDailyParticipantId\(participantId\) && top\.participantId === participantId \};/);
  assert.match(route, /rival: await readPaceRival\(challenge\.date, participantId\),/);
  assert.match(source, /className="ms-main-expedition-heading"/);
  assert.match(source, /모드·채집꾼을 골라 출정하세요\./);
  assert.match(source, /<strong className="ms-main-mode-badge">메인 원정<\/strong><i>◆<\/i>/);
  assert.match(source, /<details className="ms-daily-card" aria-label="오늘의 갯벌 일일 이벤트">/);
  assert.ok(source.indexOf("새 일반 원정 시작") < source.indexOf("<MudflatDailyChallengePanel"));
  assert.match(source, /const runtime = makeRuntime\(dailyCampaign, challenge.seed\)/);
  assert.match(source, /if \(dailyChallengeRef\.current \|\| coopRef\.current\) return true/);
  assert.match(source, /finishDailyRun\(runtime, true\)/);
  assert.match(source, /횟수 제한 없이 도전하고, 가장 좋은 귀환 기록을 통합 순위에 남깁니다/);
  assert.match(source, /다시 도전 →/);
  assert.doesNotMatch(source, /도전 횟수/);
  assert.match(source, /navigator\.share/);
  assert.match(route, /mudflatDailyRecordIsBetter\(existing, candidate\)/);
  assert.match(route, /lt\(mudflatDailyResults.score, candidate.score\)/);
  assert.match(route, /orderBy\(desc\(mudflatDailyResults.score\), desc\(mudflatDailyResults.caught\), asc\(mudflatDailyResults.elapsed\)/);
  assert.match(schema, /uniqueIndex\("mudflat_daily_results_date_participant_unique"\)/);
  // 내 순위는 상위 20·100명 안에서 찾지 않고, 같은 정렬 기준으로 나보다 앞선 귀환 기록 수를 세어 정한다(몇 위든 정확).
  assert.match(route, /async function readParticipantRank\(challengeDate: string, record: RankedRecord \| null\)/);
  assert.match(route, /\.select\(\{ ahead: count\(\) \}\)/);
  assert.match(route, /and\(eq\(mudflatDailyResults\.score, record\.score\), eq\(mudflatDailyResults\.caught, record\.caught\), eq\(mudflatDailyResults\.elapsed, record\.elapsed\), lt\(mudflatDailyResults\.id, record\.id\)\)/);
  assert.equal((route.match(/rank: await readParticipantRank\(challenge\.date, participant\)/g) ?? []).length, 2, "GET과 POST 모두 같은 순위 계산");
  assert.doesNotMatch(route, /readRanking\(challenge\.date, 100\)|leaderboard\.findIndex/);
  // 어제의 갯벌: 전날 KST 조건, 귀환 인원, 상위 3명, 내 최종 순위. 참가자 ID는 응답에 싣지 않는다.
  assert.match(route, /const previousChallenge = mudflatDailyChallengeForDate\(mudflatPreviousKstDate\(challenge\.date\)\);/);
  assert.match(route, /leaderboard: \(await readRanking\(previousChallenge\.date, 3\)\)/);
  assert.match(route, /const \{ participantId: _hidden, pace: _pace, \.\.\.rest \} = entry;\s*return rest;/);
  const dailyPanel = await readFile(new URL("../app/mudflat-daily-challenge-panel.tsx", import.meta.url), "utf8");
  assert.match(dailyPanel, /<details className="ms-daily-ranking ms-daily-yesterday">/);
  assert.match(dailyPanel, /mudflatDailyRankLabel\(payload\.participant\.rank, payload\.finishers\)/);
  assert.match(dailyPanel, /mudflatDailyRankLabel\(result\.rank, result\.finishers\)/);
  // 결과 공유 이미지: 결과가 정해지면 카드를 미리 그려 두고, 파일 공유를 지원하면 이미지를, 아니면 문구를 공유한다.
  const shareCard = await readFile(new URL("../app/mudflat-daily-share-card.ts", import.meta.url), "utf8");
  assert.match(shareCard, /export const MUDFLAT_SHARE_CARD_WIDTH = 1080;/);
  assert.match(shareCard, /export const MUDFLAT_SHARE_CARD_HEIGHT = 1350;/);
  assert.match(shareCard, /canvas\.toBlob\(resolve, type, quality\)/);
  assert.match(shareCard, /const blob = await canvasBlob\(canvas, "image\/png"\);/);
  // 공유 이미지는 100KB 이하가 되도록 단색 배경에 256색 팔레트 PNG로 만든다(그라데이션은 압축이 안 됨).
  assert.match(shareCard, /quantizeRgba\(context\.getImageData\(0, 0, canvas\.width, canvas\.height\)\.data\)/);
  assert.doesNotMatch(shareCard, /create(Linear|Radial)Gradient|globalAlpha/);
  assert.match(dailyPanel, /const cardReady = result\.submission !== "submitting";/);
  assert.match(dailyPanel, /renderMudflatDailyShareCard\(card, result\.bossCaught \? "\/mudflat-creatures\/king-crab\.svg" : "\/mudflat-creatures\/small-crab\.svg", scene\)/);
  // 공유 이미지 위쪽에는 그 판의 게임 장면을 넣는다: 쓰러졌거나 도중에 나간 판은 마지막 화면, 귀환한 판은 화면에 생물이 가장 많았던 순간.
  assert.match(shareCard, /export const MUDFLAT_SHARE_SCENE_WIDTH = 1080;\nexport const MUDFLAT_SHARE_SCENE_HEIGHT = 760;/);
  assert.match(shareCard, /export const MUDFLAT_SHARE_CARD_MAX_BYTES = 100_000;/);
  assert.match(shareCard, /const scale = Math\.max\(canvas\.width \/ source\.width, canvas\.height \/ source\.height\);/, "가운데(플레이어) 기준으로 칸을 가득 채워 자른다");
  assert.match(shareCard, /if \(scene\) \{ drawMudflatDailySceneCard\(context, card, family, scene\); return; \}/);
  assert.match(shareCard, /tag\(mudflatDailyShareSceneCaption\(scene\.kind\), inset, sceneHeight - 90,/);
  // 장면 카드는 JPEG로, 100KB 이하가 될 때까지 품질을 낮춘다. 장면이 없거나 JPEG를 못 만들면 예전 팔레트 PNG 카드로 돌아간다.
  assert.match(shareCard, /for \(const quality of SCENE_JPEG_QUALITIES\) \{\s*const blob = await canvasBlob\(canvas, "image\/jpeg", quality\);/);
  assert.match(shareCard, /if \(blob\.size <= MUDFLAT_SHARE_CARD_MAX_BYTES\) break;/);
  assert.match(shareCard, /card\.fileName\.replace\(\/\\\.png\$\/, "\.jpg"\), \{ type: "image\/jpeg" \}/);
  assert.match(dailyPanel, /\}, \[cardReady, result, scene\]\);/);
  const gameSource = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
  assert.match(gameSource, /setDailyResult\(null\); setDailyScene\(null\); dailyPeakSceneRef\.current = \{ canvas: null, count: 0 \};/);
  assert.match(gameSource, /const lastScene = completed && peakScene \? null : captureMudflatShareScene\(canvasRef\.current\);/);
  assert.match(gameSource, /kind: !completed && runtime\.deathClock !== undefined \? "defeat" : "last"/);
  assert.match(gameSource, /: peakScene \? \{ canvas: peakScene, kind: "peak" \} : null\);/);
  // 붐빈 순간은 기록을 넘을 때만, 많아야 1초에 한 번 잡는다. 공유 장면 칸 안의 생물만 세고, 쓰러지는 연출·일시정지 중에는 잡지 않는다.
  assert.match(gameSource, /if \(Math\.abs\(point\.x - width \/ 2\) <= sceneHalfWidth && Math\.abs\(point\.y - height \/ 2\) <= sceneHalfHeight\) visibleCreatureCount \+= 1;/);
  assert.match(gameSource, /if \(dailyChallengeRef\.current && runtime\.deathClock === undefined && !runtime\.paused\) \{\s*peakSceneClock \+= dt;/);
  assert.match(gameSource, /if \(peakSceneClock >= 1 && visibleCreatureCount > peak\.count\) \{/);
  assert.match(gameSource, /<MudflatDailyResultPanel result=\{dailyResult\} scene=\{dailyScene\} onBack=\{reset\}/);
  assert.doesNotMatch(gameSource, /TMP-E2E|__tmpKill|__tmpClear|__tmpGod/);
  assert.match(dailyPanel, /if \(shareFile && navigator\.canShare\?\.\(\{ files: \[shareFile\] \}\)\) await navigator\.share\(/);
  assert.match(dailyPanel, /<button type="button" onClick=\{saveImage\} disabled=\{!shareFile\}>/);
  assert.match(styles, /\.ms-daily-card/);
  assert.match(styles, /folded event banner/);
  assert.match(styles, /Mobile setup hierarchy/);
  assert.match(styles, /\.ms-main-expedition-heading>p\{grid-column:1\/-1;grid-row:2\}/);
  assert.match(styles, /\.ms-main-mode-badge\{display:none\}/);
  assert.match(styles, /\.ms-setup \.ms-mode-picker small\{display:none\}/);
  assert.match(styles, /\.ms-daily-result-card/);
});


test("keeps the Stark Rift playtest private from the home footer", async () => {
  const response = await render("/stark-rift-dev");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /스타크 리프트/);
  assert.match(html, /새 테스트 시작/);
  assert.match(html, /상대 AI는 준비 중/);
  assert.match(html, /name="robots"[^>]*content="noindex[^"]*nofollow/);
  const home = await (await render()).text();
  assert.doesNotMatch(home, /href="\/stark-rift-dev"/);
  assert.doesNotMatch(home, /스타크 리프트 개발 테스트/);
});

test("serves the Haerujilot share thumbnail meta tags only on /haeru without JavaScript", async () => {
  const { createHash } = await import("node:crypto");
  const title = "해루질럿 – 갯벌에서 펼쳐지는 유쾌한 모험!";
  const description = "귀여운 해산물 채집 모험을 즐기며 갯벌의 생태와 바다의 위험성을 알아가는 AI 개발 게임.";
  const image = "https://games.paperoid.workers.dev/og-haeru.png";
  const response = await render("/haeru");
  assert.equal(response.status, 200);
  const html = await response.text();
  // 크롤러는 스크립트를 실행하지 않으므로 서버가 보낸 HTML의 <head> 안에 있어야 한다.
  const head = html.slice(0, html.indexOf("</head>"));
  const meta = (attribute, key) => head.match(new RegExp(`<meta ${attribute}="${key}" content="([^"]*)"`))?.[1];
  assert.match(head, new RegExp(`<title>${title}</title>`));
  assert.equal(meta("name", "description"), description);
  assert.equal(meta("property", "og:title"), title);
  assert.equal(meta("property", "og:description"), description);
  assert.equal(meta("property", "og:type"), "website");
  assert.equal(meta("property", "og:url"), "https://games.paperoid.workers.dev/haeru");
  assert.equal(meta("property", "og:image"), image);
  assert.equal(meta("property", "og:image:width"), "1200");
  assert.equal(meta("property", "og:image:height"), "630");
  assert.equal(meta("property", "og:image:type"), "image/png");
  assert.equal(meta("name", "twitter:card"), "summary_large_image");
  assert.equal(meta("name", "twitter:title"), title);
  assert.equal(meta("name", "twitter:description"), description);
  assert.equal(meta("name", "twitter:image"), image);
  assert.equal([...head.matchAll(/<meta property="og:image" /g)].length, 1);
  // 서버가 보내는 첫 화면부터 해루질럿이다. 스크립트를 내려받는 동안 paperoid 메인 목록이 먼저 보이면
  // 공식 링크를 누른 사람이 메인으로 온 것처럼 보인다.
  const body = html.slice(html.indexOf("<body"));
  assert.match(body, /class="ms-shell/);
  assert.match(body, /data-game-id="mudflat-survivor"/);
  assert.doesNotMatch(body, /인기 추천/);

  // 메인과 다른 게임은 paperoid 기본 썸네일 그대로다.
  for (const path of ["/", "/gomoku", "/mudflat-survivor"]) {
    const otherHtml = await (await render(path)).text();
    const otherHead = otherHtml.slice(0, otherHtml.indexOf("</head>"));
    assert.match(otherHead, /<title>paperoid — AI 보드게임 아지트<\/title>/, path);
    assert.match(otherHead, /<meta property="og:title" content="paperoid — AI 보드게임 아지트"/, path);
    // 기본 썸네일도 예전 호스트가 아니라 현재 운영 호스트의 절대 주소다.
    assert.match(otherHead, /<meta property="og:image" content="https:\/\/games\.paperoid\.workers\.dev\/og\.png"/, path);
    assert.match(otherHead, /<meta name="twitter:image" content="https:\/\/games\.paperoid\.workers\.dev\/og\.png"/, path);
    assert.doesNotMatch(otherHtml, /itnadcom\.chatgpt\.site|itnadcom\.workers\.dev/, path);
    assert.doesNotMatch(otherHtml, /og-haeru\.png|갯벌에서 펼쳐지는 유쾌한 모험/, path);
    // 다른 경로의 서버 첫 화면은 전처럼 메인 목록이다(게임은 브라우저에서 주소를 읽어 연다).
    assert.match(otherHtml, /인기 추천/, path);
    assert.doesNotMatch(otherHtml, /class="ms-shell/, path);
  }

  // 썸네일은 받은 원본 그대로(1200×630 PNG)다. 다시 저장하거나 고치면 해시가 달라진다.
  const png = await readFile(new URL("../public/og-haeru.png", import.meta.url));
  assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.equal(createHash("sha256").update(png).digest("hex"), "675462b4a0b734cd9f16ddd5018f82a38a4c06a536b57ab07bd960a17e4b45b2");
  const built = await readFile(new URL("../dist/client/og-haeru.png", import.meta.url));
  assert.ok(built.equals(png));

  // /haeru 전용 경로는 같은 화면(Home)을 그리고, 앱 안에서 다른 화면으로 옮기면 탭 제목을 기본값으로 되돌린다.
  const route = await readFile(new URL("../app/haeru/page.tsx", import.meta.url), "utf8");
  const sync = await readFile(new URL("../app/haeru/haeru-title-sync.tsx", import.meta.url), "utf8");
  assert.match(route, /<Home requestedGameId="haeru" \/>/);
  const pageSource = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(pageSource, /useState<GameId \| null>\(\(\) => publicGameIdFromPath\(requestedGameId\)\)/);
  assert.match(route, /<HaeruTitleSync haeruTitle=\{HAERU_SHARE_TITLE\} defaultTitle=\{DEFAULT_TITLE\} \/>/);
  assert.match(sync, /const title = onHaeru \? haeruTitle : defaultTitle;/);
});

test("lets players choose and understand the Janggi bigjang rule", async () => {
  const source = await readFile(new URL("../app/janggi-game.tsx", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(source, /type BigjangRule = "enabled" \| "disabled"/);
  assert.match(source, /useState<BigjangRule>\("disabled"\)/);
  assert.match(source, /빅장 사용 여부/);
  assert.match(source, /두 궁이 같은 세로줄에서 사이에 다른 기물 없이 서로 마주 보는 상황입니다/);
  assert.match(source, /빅장을 받은 쪽이 한 수 응수합니다/);
  assert.match(source, /사용 안 함:[\s\S]*빅장으로 판정하지 않고/);
  assert.match(source, /bigjangRule === "enabled" && bigjangResponder === "cho" && isBigjang\(next\)/);
  assert.match(source, /chooseAiMove\(board, respondingToBigjang\)/);
  assert.doesNotMatch(source, /AI가 빅장 무승부를 청구했습니다/);
  assert.match(styles, /\.janggi-bigjang-setting/);
  assert.match(styles, /\.janggi-bigjang-explanation/);
});

test("Haerujilot normal expeditions register to weekly and all-time rankings only from a fresh stage-1 start", async () => {
  const game = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
  const panel = await readFile(new URL("../app/mudflat-expedition-ranking-panel.tsx", import.meta.url), "utf8");
  const route = await readFile(new URL("../app/api/haeru-expedition/route.ts", import.meta.url), "utf8");
  const schema = await readFile(new URL("../db/schema.ts", import.meta.url), "utf8");
  const migration = await readFile(new URL("../drizzle/0005_mudflat_expedition_results.sql", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");
  // 자격: 일반 모드·1단계·비밀 진입 아님. 개발 도구 런치는 항상 제외. 구조 재도전은 자격을 유지하고 횟수만 센다.
  assert.match(game, /secretEntry \? withSecretExpeditionSkills\(freshCampaign\) : \{ \.\.\.freshCampaign, rankEligible: mode === "normal" && entryStage === 1 \}/);
  assert.match(game, /pendingSkillDiscovery: false,\n(\s*\/\/[^\n]*\n)+\s*rankEligible: false,\n\s*\};/);
  // AI 감독모드는 아무것도 없는 1단계 시작(보스 조기 등장 제외)일 때만 자격이 있고, 쓰러진 뒤 감독이 등록을 골라야 올라간다.
  assert.match(game, /nextCampaign\.rankEligible = supervisor && !launch\.bossEarly && mudflatIsFreshExpeditionStart\(nextCampaign, createCampaign\(GENERAL_CHARACTER\.id, "normal", 1\)\);/);
  assert.match(game, /eligible: supervisedCampaign\.rankEligible === true,\n\s*supervised: true,/);
  assert.match(game, /<span><small>직접 사인<\/small><b>\{supervisorDefeatReason\}<\/b><\/span><\/div>\{expeditionOutcome && <MudflatExpeditionRecordPanel key=\{runId\} outcome=\{expeditionOutcome\} \/>\}/);
  assert.match(panel, /body: JSON\.stringify\(\{ participantId, displayName: normalizedName, \.\.\.record, supervised \}\)/);
  // 감독모드 기록은 결과 화면마다 새 참가자 ID·새 기본 이름으로 일반 기록과 함께 올라간다(표시 구분 없음). 기기의 이름은 건드리지 않는다.
  assert.match(panel, /const \[supervisedId\] = useState\(\(\) => \{\n\s*if \(!supervised\) return "";\n\s*try \{ return createMudflatParticipantId\(\); \}/);
  assert.match(panel, /const participantId = supervised \? supervisedId : getMudflatParticipantIdentity\(\)\.participantId;/);
  assert.match(panel, /if \(!supervised\) window\.localStorage\.setItem\(MUDFLAT_DAILY_NAME_KEY, normalizedName\);/);
  assert.match(panel, /registeredName === null \? "순위 등록" :/);
  assert.doesNotMatch(panel, /"AI 감독모드 · "|is-supervised|participantSupervised/);
  assert.doesNotMatch(styles, /is-supervised/);
  assert.match(route, /eq\(mudflatExpeditionResults\.supervised, supervised\)/);
  assert.match(route, /readBoard\(week, participantId, false, validated\.record\.supervised\)/);
  assert.match(route, /const \{ participantId: _hidden, skills, createdAt: _created, period: _period, supervised: _supervised, \.\.\.rest \} = row;/);
  assert.doesNotMatch(route, /participantSupervised/);
  assert.match(game, /totalCaught: \(current\.totalCaught \?\? 0\) \+ runtime\.caught/);
  assert.match(game, /const next: Campaign = \{ \.\.\.rescued, rescues: \(rescued\.rescues \?\? 0\) \+ 1 \};/);
  assert.match(game, /rankEligible: value\.rankEligible === true/);
  // 쓰러지면(일반 모드만) 끝낸 단계까지의 기록을 만들고, 감독모드·오늘의 갯벌은 그 전에 각자 끝난다.
  assert.match(game, /setExpeditionOutcome\(endedCampaign && runtime\.mode === "normal" \? \{/);
  assert.match(game, /mudflatExpeditionRecord\(\{ \.\.\.endedCampaign, stage: runtime\.stage \}/);
  assert.match(game, /\{expeditionOutcome && <MudflatExpeditionRecordPanel key=\{runId\} outcome=\{expeditionOutcome\} \/>\}<p className="ms-reentry-note">/);
  assert.match(game, /<MudflatDailyChallengePanel onStart=\{beginDailyChallenge\} hasActiveRun=\{Boolean\(savedRun\)\} \/>\n\s*<MudflatExpeditionRankingPanel \/>/);
  // 등록 화면: 이름을 확정해 등록, 등록 뒤에는 이름을 바꿔 다시 등록할 수 있다. 자격이 없거나 0단계면 버튼이 없다.
  assert.match(panel, /const canRegister = eligible && record\.clearedStages > 0;/);
  assert.match(panel, /registeredName === normalizedName \? "등록 완료" : "이름 바꿔 등록"/);
  assert.match(panel, /data-compact-text="true"/);
  // 서버: 주간(KST 월요일)과 역대에 함께 반영, 정렬은 성공 단계 → 점수 → 채집 수 → 먼저 남긴 기록, 참가자 ID는 응답에서 뺀다.
  assert.match(route, /const week = mudflatKstWeekStart\(\);/);
  assert.match(route, /submitToPeriod\(week, participantId, displayName, validated\.record\)/);
  assert.match(route, /submitToPeriod\(MUDFLAT_EXPEDITION_ALL_TIME, participantId, displayName, validated\.record\)/);
  assert.match(route, /orderBy\(desc\(mudflatExpeditionResults\.clearedStages\), desc\(mudflatExpeditionResults\.score\), desc\(mudflatExpeditionResults\.caught\), asc\(mudflatExpeditionResults\.id\)\)/);
  assert.doesNotMatch(route, /payload\.period|payload\.week/, "기간은 서버가 정한다");
  assert.match(schema, /uniqueIndex\("mudflat_expedition_results_period_participant_mode_unique"\)\.on\(table\.period, table\.participantId, table\.supervised\)/);
  assert.match(migration, /CREATE TABLE `mudflat_expedition_results`/);
  assert.match(styles, /\.ms-expedition-record\{/);
});

test("the health check hides details and the scheduled workflow fails loudly", async () => {
  // 테스트용 워커에는 DB 바인딩이 없으므로 DB 연결 실패 응답이 나온다. 성공 여부 말고는 아무것도 내보내지 않는다.
  const response = await render("/api/health");
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store, no-cache, must-revalidate, max-age=0");
  assert.equal(await response.text(), '{"ok":false,"db":false}');

  const route = await readFile(new URL("../app/api/health/route.ts", import.meta.url), "utf8");
  assert.match(route, /await getDb\(\)\.run\(sql`select 1`\);/, "DB를 실제로 한 번 조회한다");
  assert.match(route, /Response\.json\(\{ ok: true \}, \{ headers: NO_STORE_HEADERS \}\)/);
  assert.match(route, /Response\.json\(\{ ok: false, db: false \}, \{ status: 503, headers: NO_STORE_HEADERS \}\)/);
  assert.doesNotMatch(route, /error\.message|String\(error\)|JSON\.stringify\(error/, "오류 내용을 응답에 넣지 않는다");

  // 오류 안내 화면: DB 문제일 때의 두 문장만 쓰고, DB 종류나 처리 방법은 적지 않는다.
  const notice = await readFile(new URL("../app/service-error-notice.tsx", import.meta.url), "utf8");
  assert.match(notice, /fetch\("\/api\/health", \{ cache: "no-store" \}\)/);
  assert.match(notice, /"DB 연결을 확인해 주세요"/);
  assert.match(notice, /"잠시 뒤 다시 시도해 주시고, 계속되면 관리자에게 알려 주세요"/);
  const noticeCopy = notice.replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(noticeCopy, /supabase|postgres|cloudflare|D1|sqlite|마이그레이션|대시보드|error\.message|digest/i);
  for (const file of ["error.tsx", "global-error.tsx"]) {
    const boundary = await readFile(new URL(`../app/${file}`, import.meta.url), "utf8");
    assert.match(boundary, /^"use client";/);
    assert.match(boundary, /<ServiceErrorNotice onRetry=\{reset\} \/>/);
    assert.doesNotMatch(boundary, /error\.message|error\.digest/);
  }

  // 예약 워크플로우: 월·목 한국 시간 오전, 수동 실행, SITE_URL 없음·재시도 후 실패는 워크플로우 실패.
  const workflow = await readFile(new URL("../.github/workflows/health-check.yml", import.meta.url), "utf8");
  assert.match(workflow, /- cron: "17 0 \* \* 1,4"/, "00:17 UTC = 09:17 KST, 월·목");
  assert.match(workflow, /\n  workflow_dispatch:\n/);
  assert.match(workflow, /SITE_URL: \$\{\{ vars\.SITE_URL \}\}/);
  assert.match(workflow, /if \[ -z "\$\{SITE_URL\}" \]; then\n\s+echo "::error::[^\n]+\n\s+exit 1/);
  assert.match(workflow, /url="\$\{SITE_URL%\/\}\/api\/health"/);
  assert.match(workflow, /max_retries=3/);
  assert.match(workflow, /jq -e '\.ok == true' health\.json/);
  assert.match(workflow, /if \[ "\$attempt" -gt "\$max_retries" \]; then\n\s+break/);
  assert.match(workflow, /exit 1\n$/);
  assert.doesNotMatch(workflow, /continue-on-error|\|\| exit 0/);

  const guide = await readFile(new URL("../docs/deployment-and-recovery.md", import.meta.url), "utf8");
  assert.match(guide, /### 5\.7 DB 정지 방지와 상태 확인 정책/);
  for (const heading of ["**장치**", "**지킬 것**", "**정지됐거나 연결이 안 될 때 복구 순서**"]) assert.ok(guide.includes(heading), heading);
});

test("co-op prototype relays a room without simulating the game and stays apart from saves and rankings", async () => {
  const game = await readFile(new URL("../app/mudflat-survivor-game.tsx", import.meta.url), "utf8");
  const session = await readFile(new URL("../app/mudflat-coop-session.ts", import.meta.url), "utf8");
  const panel = await readFile(new URL("../app/mudflat-coop-panel.tsx", import.meta.url), "utf8");
  const workerSource = await readFile(new URL("../worker/index.ts", import.meta.url), "utf8");
  const viteConfig = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  const styles = await readFile(new URL("../app/mudflat-survivor.css", import.meta.url), "utf8");

  // 배포 설정과 로컬 설정이 같은 방 중계 이름을 쓴다. 무료 요금제에서도 쓸 수 있게 SQLite 기반 클래스로 등록한다.
  for (const file of ["../wrangler.direct.jsonc", "../wrangler.direct.example.jsonc"]) {
    const config = JSON.parse(await readFile(new URL(file, import.meta.url), "utf8"));
    assert.deepEqual(config.durable_objects, { bindings: [{ name: "MUDFLAT_COOP", class_name: "MudflatCoopRoom" }] }, file);
    assert.deepEqual(config.migrations, [{ tag: "v1", new_sqlite_classes: ["MudflatCoopRoom"] }], file);
  }
  assert.match(viteConfig, /durable_objects: \{ bindings: \[\{ name: "MUDFLAT_COOP", class_name: "MudflatCoopRoom" \}\] \},/);
  assert.match(workerSource, /export \{ MudflatCoopRoom \} from "\.\/mudflat-coop-room";/);
  assert.match(workerSource, /if \(origin && URL\.parse\(origin\)\?\.host !== url\.host\) return new Response\("forbidden", \{ status: 403 \}\);/);

  // 방 중계: 잘못된 방 코드나 연결이 없는 환경에서는 404, 웹소켓이 아닌 요청은 받지 않는다.
  assert.equal((await render("/api/haeru-coop/ws?room=abc")).status, 404);
  assert.equal((await render("/api/haeru-coop/ws?room=12345")).status, 404);
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `coop-${process.pid}-${Date.now()}`);
  const { default: worker, MudflatCoopRoom } = await import(workerUrl.href);
  assert.equal(typeof MudflatCoopRoom, "function");
  const forwarded = [];
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) }, MUDFLAT_COOP: { idFromName: (name) => `id:${name}`, get: (id) => ({ fetch: async () => { forwarded.push(id); return new Response("room", { status: 200 }); } }) } };
  const context = { waitUntil() {}, passThroughOnException() {} };
  const plain = await worker.fetch(new Request("http://localhost/api/haeru-coop/ws?room=12345"), env, context);
  assert.equal(plain.status, 426);
  const foreign = await worker.fetch(new Request("http://localhost/api/haeru-coop/ws?room=12345", { headers: { upgrade: "websocket", origin: "https://example.com" } }), env, context);
  assert.equal(foreign.status, 403);
  const accepted = await worker.fetch(new Request("http://localhost/api/haeru-coop/ws?room=12345", { headers: { upgrade: "websocket", origin: "http://localhost" } }), env, context);
  assert.equal(accepted.status, 200);
  assert.deepEqual(forwarded, ["id:12345"]);

  // 방은 보낸 사람 번호만 붙여 나머지에게 그대로 전달하고, 너무 긴 메시지는 버린다. 나가면 나머지에게 알린다.
  const makeSocket = (seat) => ({ seat, sent: [], send(message) { this.sent.push(message); }, close() {}, serializeAttachment(value) { this.seat = value; }, deserializeAttachment() { return this.seat; } });
  const sockets = [makeSocket({ id: 1, name: "가" }), makeSocket({ id: 2, name: "나" }), makeSocket({ id: 3, name: "다" })];
  const room = new MudflatCoopRoom({ acceptWebSocket() {}, getWebSockets: () => sockets });
  room.webSocketMessage(sockets[1], JSON.stringify({ t: "s", e: 1 }));
  assert.deepEqual(sockets[0].sent, ['2|{"t":"s","e":1}']);
  assert.deepEqual(sockets[2].sent, ['2|{"t":"s","e":1}']);
  assert.deepEqual(sockets[1].sent, []);
  room.webSocketMessage(sockets[1], "x".repeat(64_001));
  room.webSocketMessage(sockets[1], new ArrayBuffer(8));
  assert.equal(sockets[0].sent.length, 1);
  room.webSocketClose(sockets[2], 1000);
  assert.equal(sockets[0].sent.at(-1), '0|{"t":"leave","id":3}');
  assert.equal(sockets[2].sent.length, 1);

  // 게임: 남이 맡은 생물은 주인이 움직이고, 내가 준 피해는 주인에게 보낸다. 동료가 잡은 내 생물은 내 조과에 넣지 않는다.
  assert.match(game, /if \(creature\.coopOwner !== undefined\) coopRef\.current\?\.hit\(creature, safeDamage\);/);
  assert.match(game, /if \(item\.coopTaken\) \{ runtime\.bursts\.push\([^\n]*\); continue; \}\s*if \(item\.coopOwner !== undefined\) coopRef\.current\?\.taken\(item\);/);
  assert.match(game, /if \(!target\.uncollectible\) \{ target\.coopTaken = true; continue; \}/);
  assert.match(game, /const chaseTarget: Point = coop \? coop\.nearestPlayer\(creature, runtime\.player\) : runtime\.player;/);
  assert.match(game, /&& selfDistance < creature\.size \+ 17\) \{/);
  // 한 사람이 멈춰도 세상은 멈추지 않는다. 멈춘 사람은 움직이지 않고 피해를 받지 않으며, 그동안 레벨업이 겹치지 않는다.
  assert.match(game, /const coopHold = Boolean\(coop\) && runtime\.paused;\s*if \(runtime\.ended \|\| \(runtime\.paused && !coop\)\) return;/);
  assert.match(game, /if \(coopRef\.current && runtime\.paused && mudflatCoopHoldAllowed\(runtime\.elapsed, MUDFLAT_RUN_SECONDS\)\) return false;/);
  // 멈춘 채로 밀물을 넘길 수 없다: 밀물 10초 전에 멈춤이 풀리고(나가기 창 제외), 그 뒤로는 다시 멈추거나 기술 선택 창이 뜨지 않는다.
  assert.match(game, /if \(coop && runtime\.paused && !runtime\.ended && !coopHoldAllowed && !exitOpenRef\.current\) coopReleaseRef\.current\(\);/);
  assert.match(game, /const pick = pending\.find\(\(item\) => mudflatCanLearnSkill\(runtime\.skillInventory, item\.id, runtime\.mode, runtime\.activeSkills\)\) \?\? pending\[0\];\s*if \(pick\) \{ applyUpgrade\(runtime, pick\.id, null\); return; \}/);
  assert.match(game, /if \(coopRef\.current && !mudflatCoopHoldAllowed\(runtime\.elapsed, MUDFLAT_RUN_SECONDS\)\) return; runtime\.paused = true;/);
  assert.match(game, /held: status === "playing" && runtime\.paused,/);
  assert.match(game, /peer\.held \? `\$\{peer\.name\} · \$\{mudflatCoopStatusLabel\("held"\)\}` : peer\.name;/);
  assert.match(session, /peer\.held = p\[10\] === 1;/);
  assert.match(game, /같이 하기에서는 시간이 멈추지 않습니다\./);
  assert.match(game, /if \(coopHold\) \{ inputX = 0; inputY = 0; \}/);
  assert.match(game, /if \(runtime\.xp >= runtime\.nextXp && !coopHold && coopHoldAllowed\) \{/);
  // 팀에 하나: 돌발 물살 대피처는 정하는 사람만 팀 한가운데 기준으로 놓고, 대장 생물도 그 사람만 부른다. 베이스캠프는 출발점에 고정한다.
  assert.match(game, /if \(afterTide && hillCycle > runtime\.lastHillCycle && \(!coop \|\| coop\.isAuthority\(\)\)\) \{/);
  assert.match(game, /nextHillPosition\(coop \? coop\.hillOrigin\(runtime\.player\) : runtime\.player, runtime\.stage, hillCycle\)/);
  assert.match(game, /runtime\.elapsed >= runtime\.bossSpawnAt && \(!coop \|\| coop\.isAuthority\(\)\)\) \{/);
  assert.match(game, /runtime\.baseCamp = \{ \.\.\.BASE_CAMP \}; runtime\.baseCampGuideShown = true;/);
  assert.match(game, /if \(runtime\.spawnClock <= 0 && creatureLoad < MUDFLAT_CREATURE_LIMIT\) \{/);
  // 저장·순위와 분리: 이어하기 저장을 하지 않고, 끝나면 협동 결과 화면으로만 간다. 순위 API를 부르지 않는다.
  assert.match(game, /if \(dailyChallengeRef\.current \|\| coopRef\.current\) return true;/);
  assert.match(game, /if \(finishCoopRun\(runtime, false\)\) return;/);
  assert.match(game, /if \(finishCoopRun\(runtime, true\)\) return;/);
  assert.match(game, /coopRef\.current\?\.close\(\); coopRef\.current = null; setCoopSession\(null\); setCoopResult\(null\);/);
  assert.match(game, /<MudflatCoopPanel onStart=\{beginCoopRun\} \/>/);
  for (const source of [session, panel]) assert.doesNotMatch(source, /haeru-daily|haeru-expedition|localStorage\.setItem\((?!MUDFLAT_DAILY_NAME_KEY)/);
  assert.doesNotMatch(session, /Math\.random\(\)(?! \* 0x7ffffffe)/);
  // 연결: 멀리 있는 생물은 보내지 않고, 처음 알리는 생물만 전체 정보를 싣는다. 원정 중 끊기면 다시 연결한다.
  assert.match(session, /<= MUDFLAT_COOP_RELEVANCE_RADIUS\) \{ near = true; break; \}/);
  assert.match(session, /if \(batch >= MUDFLAT_COOP_FULL_BATCH\) \{ if \(!known\) continue; \}/);
  assert.match(session, /if \(this\.game && this\.retries < MAX_RECONNECTS\) \{/);
  assert.match(session, /key\.startsWith\("coop"\) \|\| key\.startsWith\("knockback"\)/);
  assert.match(panel, /disabled=\{roster\.length < 2\}/);
  assert.match(panel, /new URLSearchParams\(window\.location\.search\)\.get\("coop"\)/);
  assert.match(styles, /\.ms-coop-members li\{/);
});
