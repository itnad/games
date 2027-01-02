"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { installMudflatViewportGuard, mudflatPortraitLockDelta } from "./mudflat-viewport-guard.js";
import { advanceLumiMotion, createLumiMotion, lumiTongPose } from "./mudflat-lumi-animation.js";
import { drawLumiGatherer, loadLumiArt } from "./mudflat-lumi-renderer";
import { GameObjectiveGuide } from "./game-objective-guide";
import { PAPEROID_BUILD_ID } from "./app-version";
import { MudflatDailyChallengePanel, MudflatDailyResultPanel, submitMudflatDailyResult, type MudflatDailyResult, type MudflatDailyRival, type MudflatDailyStart } from "./mudflat-daily-challenge-panel";
import { mudflatDailyPaceDiffLabel, mudflatDailyPaceSamplesDue, mudflatDailyPaceScoreAt } from "./mudflat-daily-challenge.js";
import { MudflatCoopPanel, MudflatCoopResultPanel, type MudflatCoopResult, type MudflatCoopStart } from "./mudflat-coop-panel";
import type { MudflatCoopPeer, MudflatCoopSelf, MudflatCoopSession } from "./mudflat-coop-session";
import { mudflatCoopCreatureLoad, mudflatCoopHoldAllowed, mudflatCoopHoldSecondsLeft, mudflatCoopSeed, mudflatCoopStatusLabel } from "./mudflat-coop.js";
import { MUDFLAT_SHARE_SCENE_HEIGHT, MUDFLAT_SHARE_SCENE_WIDTH, captureMudflatShareScene, type MudflatShareScene } from "./mudflat-daily-share-card";
import { MudflatExpeditionRankingPanel, MudflatExpeditionRecordPanel, type MudflatExpeditionOutcome } from "./mudflat-expedition-ranking-panel";
import { mudflatExpeditionRecord, mudflatIsFreshExpeditionStart } from "./mudflat-expedition-ranking.js";
import { MudflatHoldButton, MudflatRetryButton } from "./mudflat-retry-button";
import { createRescueRetryCampaign, createStageEntryCheckpoint, mudflatRescueCost } from "./mudflat-retry.js";
import { registerDevEntryTap, withSecretExpeditionSkills } from "./mudflat-secret-entry.js";
import { CAST_NET_RETRY, advanceCastNets, castNetMovementMultiplier, castNetOnScreen, createCastNet, findCastNetTarget } from "./mudflat-cast-net.js";
import { drawCastNetThrow } from "./mudflat-cast-net-renderer.js";
import { MudflatExitDialog } from "./mudflat-exit-dialog";
import { MudflatSeafoodGuide } from "./mudflat-seafood-guide";
import { MUDFLAT_AUTOSAVE_MS, clearMudflatRun, readMudflatRun, writeMudflatRun } from "./mudflat-run-save.js";
import { HARVEST_PULSE_SECONDS, drawHarvestPulse, drawSaltSpirit, saltSpiritPose } from "./mudflat-kids-effects.js";
import { EXPERIENCE_FLASH_SECONDS, createExperiencePickup, advanceExperiencePickup, startExperiencePull } from "./mudflat-experience.js";
import { createMudflatSeed, nextMudflatRandom, normalizeMudflatSeed } from "./mudflat-rng.js";
import { deepMudPatchesInView, deepMudStrengthAtPoint, randomDeepMudPointNear, traceDeepMudBlobPath, traceMudflatSurfacePatch, worldHash } from "./mudflat-terrain";
import {
  CLAM_DIG_SECONDS,
  GAEBUL_DIG_SECONDS,
  MUDFLAT_SUPERVISOR_CLAM_SEARCH_RANGE,
  MUDFLAT_SUPERVISOR_DECISION_SECONDS,
  createMudflatSupervisorMemory,
  decideMudflatSupervisorMove,
  mudflatSupervisorCanDig,
} from "./mudflat-supervisor.js";
import { MUDFLAT_SUPERVISOR_LOG_KEY, appendMudflatSupervisorLog, createMudflatSupervisorLog, serializeMudflatSupervisorLog } from "./mudflat-supervisor-log.js";
import { roundedRect, wrapCanvasText } from "./mudflat-canvas-utils";
import { withKoreanObject } from "./korean-particles.js";
import type { Campaign, CountMap, CreatureMovement, GameMode, Point, Screen, StageProfile } from "./mudflat-survivor-types";
import {
  BEST_KEY,
  CAMPAIGN_KEY,
  CATCH_FULL_MESSAGE,
  CHARACTERS,
  DAMAGE_TEXT_COLOR,
  DARK_STAGE_VISION_DARKNESS,
  DIRECTIONAL_SEAFOOD_TYPES,
  GAEBUL_STAGE,
  GENERAL_APPEARANCES,
  GENERAL_CHARACTER,
  GENERAL_SKILL_LABELS,
  GENERAL_SKILL_ORDER,
  HIGHEST_STAGE_KEY,
  LUMI_CHARACTER,
  LUMI_HOLD_MS,
  MOSQUITO_DAMAGE,
  MOSQUITO_LOW_HP_THRESHOLD,
  MOSQUITO_REPELLENT_KEY,
  MOSQUITO_REPELLENT_PRICE,
  MUDFLAT_BACK_GUARD_STATE,
  MUDFLAT_DEV_LAUNCH_KEY,
  PLAYER_DAMAGE_TEXT_COLOR,
  createCampaign,
  defaultCharacterId,
  derivedMaxHp,
  formatClock,
  mudflatHiddenRockStage,
  mudflatSkillDetail,
  mudflatStageHazardNotes,
  mudflatStageRouteSummary,
  mudflatSystemBackGuardScreen,
  unlockedNormalUpgrades,
  withoutMosquitoRepellent,
  type UpgradeChoice,
} from "./mudflat-survivor-model";
import {
  MUDFLAT_CREATURES,
  MUDFLAT_CLAM_GRADES,
  MUDFLAT_FIXED_GENERAL_SKILL_IDS,
  MUDFLAT_GAEBUL,
  MUDFLAT_GENERAL_UPGRADES,
  MUDFLAT_PEARL,
  MUDFLAT_PEARL_TEST_TAP_WINDOW_MS,
  MUDFLAT_RECOVERY_FOODS,
  MUDFLAT_REGULAR_STAGES,
  MUDFLAT_TIDE_MESSAGE_INTERVAL,
  MUDFLAT_TIDE_FILL_SECONDS as TIDE_FILL_SECONDS,
  MUDFLAT_METEOR_FALL_SECONDS,
  MUDFLAT_RUN_SECONDS,
  MUDFLAT_SEAFOOD_MARKET,
  MUDFLAT_SHOP_EQUIPMENT,
  MUDFLAT_UPGRADES,
  mudflatBossPulse,
  mudflatAdvancedSkillUnlocks,
  mudflatCanLearnSkill,
  mudflatTrainingButtonState,
  mudflatAutoSellInventory,
  mudflatBleedDamage,
  mudflatCastNetStats,
  mudflatCatchCapacity,
  mudflatElectricStats,
  mudflatEquipmentStats,
  mudflatEquipmentDescription,
  mudflatEquipmentPrice,
  mudflatClamRewardForRoll,
  mudflatCreatureForTime,
  mudflatFinalScore,
  mudflatHarpoonStats,
  mudflatHeadlampEncounterLimit,
  mudflatHeadlampDiscoveryRange,
  mudflatJoystickVector,
  mudflatNetStats,
  mudflatNetThrowStats,
  mudflatPickupRadius,
  mudflatBootsSpeedMultiplier,
  mudflatBootsMudRelief,
  mudflatMosquitoAppears,
  mudflatMosquitoRunEnabled,
  mudflatOpeningCreatureSpeedMultiplier,
  mudflatOpeningWaveCount,
  mudflatPufferEventInterval,
  mudflatCrabRushCrabsPerRow,
  mudflatCrabRushRows,
  mudflatCrabRushInterval,
  mudflatFarCreatureStep,
  MUDFLAT_CREATURE_LIMIT,
  MUDFLAT_SWARM_CREATURE_LIMIT,
  mudflatMudZombieCount,
  mudflatJellyfishInterval,
  mudflatJellyfishPoisonDamage,
  mudflatSeafoodSwarmCount,
  mudflatSeafoodSwarmInterval,
  mudflatPearlTestTapProgress,
  mudflatKidsNetCanTarget,
  mudflatMarketImageScale,
  mudflatPufferBleedOnContact,
  mudflatMudPackBleed,
  MUDFLAT_BLEED_START_MESSAGE,
  MUDFLAT_BOSS_BLEED_START_MESSAGE,
  MUDFLAT_MUD_PACK_MESSAGE,
  mudflatPufferBleedStep,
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
  mudflatSettleCatch,
  mudflatSpawnInterval,
  mudflatStageSpawnInterval,
  mudflatStageStats,
  mudflatTongStats,
  mudflatTerrainSpeedMultiplier,
  mudflatTideStats,
  mudflatStageTideState,
  mudflatCampObstacleAllowed,
  mudflatStopHarvestInCamp,
  mudflatReturnCampPosition,
  mudflatGuardBasketStats,
  mudflatHoeBotStats,
  MUDFLAT_HOE_BOT_UNLOCK_DIGS,
  MUDFLAT_ROCK_LIFT_UNLOCK_STAGE,
  MUDFLAT_ROCK_LIFT_UNLOCK_FLIPS,
  mudflatRockLiftStats,
  mudflatSmashStats,
  mudflatFireballStats,
  mudflatFirePitCanHit,
  mudflatFlameBurstStats,
  mudflatNewUnlocks,
  mudflatHitFamily,
  mudflatFrostTrailStats,
  mudflatFrostWaveStats,
  mudflatSlowMultiplier,
  mudflatApplySlow,
  mudflatChainLightningStats,
  mudflatThunderboltStats,
  mudflatChainLightningPath,
  mudflatThunderboltTarget,
  mudflatShockMultiplier,
  MUDFLAT_SHOCK_SECONDS,
  mudflatBossHpMultiplier,
  mudflatStepToward,
  mudflatPickDigHole,
  MUDFLAT_DIG_RADIUS,
  MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER,
  MUDFLAT_NORMAL_BOSS_HP_MULTIPLIER,
  mudflatSkillCharge,
  mudflatBossSkills,
  mudflatBossSkillStats,
  mudflatBossNextSkill,
  MUDFLAT_BOSS_SKILL_LABELS,
  MUDFLAT_BOSS_SPAWN_SECONDS,
  MUDFLAT_BOSS_EARLY_SPAWN_SECONDS,
  MUDFLAT_SMASH_KNOCKBACK_SECONDS,
  MUDFLAT_SMASH_CHAIN_RATIO,
  MUDFLAT_ROCK_LIFT_SECONDS,
  MUDFLAT_ROCK_LIFT_FALL_SECONDS,
  mudflatSkillUnlockChecklist,
  mudflatSkillUnlockProgress,
  MUDFLAT_GUARD_BASKET_UNLOCK_GEMS,
  mudflatActiveLevels,
  mudflatNormalizeActiveSkills,
  mudflatSelectableSkillIds,
  MUDFLAT_SELECTABLE_SKILL_LIMIT,
  mudflatTrainingPrice,
  mudflatUpgradeChoices,
} from "./mudflat-survivor-engine.js";

type ExitProps = { onExit: () => void };
type CreatureEventKind = "puffer-rush" | "crab-line" | "mud-zombie" | "jellyfish";
type Creature = Point & { id: number; type: string; name: string; family?: string; sprite?: string; icon: string; color: string; hp: number; maxHp: number; speed: number; size: number; visualScale?: number; xp: number; score: number; boss?: boolean; requiresHeadlamp?: boolean; saltHit: number; hitFlash: number; phase: number; age: number; movement: CreatureMovement; knockbackX?: number; knockbackY?: number; knockbackLife?: number; knockbackDamage?: number; knockbackRockBonus?: number; knockbackCast?: number; knockbackChain?: boolean; knockbackPendingDamage?: number; knockbackDelay?: number; flameCastId?: number; slowUntil?: number; slowFactor?: number; shockUntil?: number; bossSkill?: string; bossSkillPhase?: number; bossSkillClock?: number; bossSkillPrev?: string; jumpX?: number; jumpY?: number; movementAngle: number; movementClock: number; facing?: 1 | -1; returnSeconds?: number; ovalDirection?: number; netReleaseUntil?: number; eventKind?: CreatureEventKind; chargeX?: number; chargeY?: number; eventLife?: number; emergeSeconds?: number; uncollectible?: boolean;
  // 같이 하기: coopOwner가 있으면 다른 사람이 맡은 생물(coopId는 주인 쪽 번호, coopX·coopY는 받은 위치). coopTaken은 내 생물을 동료가 잡았다는 표시.
  coopOwner?: number; coopId?: number; coopX?: number; coopY?: number; coopTaken?: boolean };
type Pickup = ReturnType<typeof createExperiencePickup>;
type Projectile = Point & { id: number; vx: number; vy: number; damage: number; life: number };
type Harpoon = Point & { id: number; vx: number; vy: number; damage: number; distance: number; maxDistance: number; angle: number; hitIds: Set<number> };
// 파이어볼: 흔들리며 날아가는 불덩이. baseAngle 기준 수직 방향으로 사인 흔들림을 더한다.
type Fireball = Point & { id: number; vx: number; vy: number; age: number; life: number; damage: number; splash: number; wobblePhase: number; baseAngle: number };
// 파이어볼 불구덩이: 불덩이가 터지거나 사거리를 다한 자리에 남아 tickClock이 0이 될 때마다 안의 해산물에 damage를 준다.
type FirePit = Point & { id: number; radius: number; age: number; life: number; damage: number; tickClock: number };
// 화염 방사 불줄기 연출(피해는 발동 순간에 적용). 0.35초 뻗고 0.5초에 사라진다.
// 화염 방사 불줄기: 캐릭터 위치를 따라다니고 바라보는 방향 + offset으로 돈다. castId는 발동 식별값(한 발동에 생물마다 한 번만 피해).
type FlameRay = Point & { id: number; angle: number; age: number; length: number; width: number; offset?: number; castId?: number; damage?: number };
// 서리 바닥: 위의 해산물을 느리게 하고 틱 피해를 준다. 수명이 끝나면 녹듯이 사라진다.
type FrostPatch = Point & { id: number; radius: number; age: number; life: number };
// 빙결 파동 고리 연출(피해·둔화는 발동 순간에 적용).
type FrostWave = Point & { id: number; age: number; radius: number };
// 번개 체인 연출: (x, y)에서 (tx, ty)로 이어지는 지그재그 선. 피해는 발동 순간에 적용.
type LightningArc = Point & { id: number; tx: number; ty: number; age: number };
// 낙뢰: 예고(warn) 뒤 대상 위치에 strikes번 떨어진다. 대상이 살아 있으면 따라가고, 죽으면 그 자리에 떨어진다.
// 대왕 박하지 집게발: 보스에서 각도 방향으로 maxDistance까지 나갔다가(phase 0) 보스에게 돌아온다(phase 1). 왕복 각각 한 번씩 맞는다.
type BossClaw = Point & { id: number; bossId: number; originX: number; originY: number; angle: number; distance: number; maxDistance: number; phase: number; damage: number; hitPass: number; spin: number };
type Thunderbolt = Point & { id: number; targetId: number; age: number; strikes: number; struck: number; nextStrikeAt: number; lastStrikeAt: number; damage: number; splash: number; splashRatio: number; warnSeconds: number };
type NetSlamEffect = Point & { id: number; life: number; maxLife: number; damage: number; radius: number; headDepth: number; range: number; angle: number; targetId: number; area: boolean; hit: boolean };
type CastNetEffect = ReturnType<typeof createCastNet>;
type Burst = Point & { id: number; life: number; maxLife: number; color: string; size: number; kind?: "harvest" };
type FloatText = Point & { id: number; life: number; text: string; color: string; kind?: "playerDamage" | "harvest" };
// lift: 건곤대나이가 띄운 뒤 흐른 시간(초). 떠 있는 동안은 장애물이 아니고 돌뒤집개 대상도 아니다.
// impact: 뻘권에 밀린 생물이 부딪힌 뒤 남은 흔들림 시간(초).
type Rock = Point & { id: number; radius: number; tone: number; lift?: number; impact?: number };
type ClamHole = Point & { id: number; radius: number; progress: number; kind?: "clam" | "gaebul"; angle?: number };
// 호미봇: 플레이어를 따라다니다 조개 구멍을 대신 파는 로봇. 피해·충돌이 없다.
type HoeBot = Point & { id: number; targetHoleId: number; digClock: number; phase: "follow" | "move" | "dig"; facing: number };
type ClamReveal = Point & { id: number; life: number; maxLife: number; type: string };
type MudPrint = Point & { id: number; life: number; maxLife: number; angle: number; side: number };
type RockFlipEffect = Point & { rockId: number; life: number; maxLife: number };
type FallingRock = Point & { id: number; life: number; maxLife: number; radius: number };
type FirstMoveGuideStep = "move" | "catch" | "dig" | "avoid" | "done";
type FirstMoveGuide = {
  step: FirstMoveGuideStep; stepClock: number;
  moveTarget: Point; catchPoint: Point; catchCreatureId: number;
  digPoint: Point; digHoleId: number;
  avoidRockPoint: Point; avoidRockId: number; avoidTarget: Point;
};

const ACTION_PROGRESS_RING_RADIUS = 18;
const FIRE_PIT_LIMIT = 24;
const BASE_CAMP = { x: 0, y: 250 };
const BASE_CAMP_RADIUS = 92;
const BASE_CAMP_STAGE_ONE_WIDTH_MULTIPLIER = 5;
const BASE_CAMP_FINAL_WIDTH_MULTIPLIER = 1.8;
const TIDE_RETURN_MESSAGE = "물이 가득찼어. 빨리 복귀해야해!";
const DARK_STAGE_VISIBLE_DIAMETER_RATIO = 2 / 3;
const DARK_STAGE_HIDDEN_COLOR = "#03080f";
const HEADLAMP_MIN_CONE_HALF_ANGLE = Math.PI / 18;
const HEADLAMP_MAX_CONE_HALF_ANGLE = Math.PI / 4;
const HEADLAMP_MIN_VISUAL_RANGE = 34;
const HEADLAMP_MAX_VISUAL_RANGE = 155;
const GAEBUL_SPAWN_CHANCE = .24;
const DEEP_MUD_GAUGE_RISE = .42;
const DEEP_MUD_GAUGE_DECAY = .36;
const DEEP_MUD_STUCK_SECONDS = .82;
const FALLING_ROCK_DAMAGE = 100;
const FIRST_MOVE_GUIDE_TARGET_RADIUS = 38;
const FIRST_MOVE_GUIDE_DANGER_RADIUS = 62;
const PEARL_TEST_TAP_RADIUS = 66;
const PEARL_TEST_TAP_MOVE_TOLERANCE = 15;
const PEARL_TEST_TAP_MAX_DURATION_MS = 420;
const TUTORIAL_HAND_CURSOR_SRC = "/mudflat-ui/windows-hand-cursor.svg";
const MUDFLAT_DEFEAT_ART_SRC = "/mudflat-illustrations/defeat-gatherer.webp";
const MUDFLAT_DEFEAT_ART_WIDTH = 980;
const MUDFLAT_DEFEAT_ART_HEIGHT = 404;
let mudflatDarknessCanvas: HTMLCanvasElement | null = null;
let mudflatDarknessContext: CanvasRenderingContext2D | null = null;
let tutorialHandCursorImage: HTMLImageElement | null = null;
let tutorialHandCursorReady = false;
type Runtime = {
  mode: GameMode;
  stage: number;
  seed: number; rngState: number;
  lumiMotion: ReturnType<typeof createLumiMotion>;
  elapsed: number; tutorialElapsed: number; firstMoveGuide: FirstMoveGuide | null; player: Point & { hp: number; maxHp: number; baseMaxHp: number; speed: number; damageCooldown: number; facing: number; stride: number; walking: boolean };
  creatures: Creature[]; pickups: Pickup[]; projectiles: Projectile[]; harpoons: Harpoon[]; fireballs: Fireball[]; firePits: FirePit[]; flameRays: FlameRay[]; frostPatches: FrostPatch[]; frostWaves: FrostWave[]; lightningArcs: LightningArc[]; thunderbolts: Thunderbolt[]; bossFireballs: Fireball[]; bossClaws: BossClaw[]; netSlams: NetSlamEffect[]; castNets: CastNetEffect[]; rocks: Rock[]; clamHoles: ClamHole[]; hoeBots: HoeBot[]; clamReveals: ClamReveal[]; mudPrints: MudPrint[]; levels: CountMap; skillInventory: CountMap; activeSkills: string[]; equipment: CountMap; basket: CountMap;
  bursts: Burst[]; floatTexts: FloatText[];
  xpCollectLife: number;
  level: number; xp: number; nextXp: number; caught: number; catchScore: number; bossCaught: boolean;
  bossSpawned: boolean; bossSpawnAt: number; openingWaveRemaining: number; spawnClock: number; gemsCollected: number; digsCompleted: number; lateRockFlips: number; hitByCrab: boolean; hitByShrimp: boolean; hitByRock: boolean; hitByTide: boolean; hitByMosquito: boolean; hitByPufferfish: boolean; rockLiftClock: number; rockLiftEffect: number; smashClock: number; smashEffect: number; smashAngle: number; smashCastId: number; fireballClock: number; fireballQueue: number; fireballSpacingClock: number; flameBurstClock: number; frostTrailClock: number; frostTickClock: number; frostWaveClock: number; chainLightningClock: number; thunderboltClock: number; guardBasketPullClock: number; guardBasketCharges: number; guardBasketRechargeClock: number; guardBasketFlashLife: number; guardBasketInvulnerable: number; pufferEventClock: number; crabRushClock: number; mudZombieClock: number; mudZombieTriggered: boolean; jellyfishClock: number; jellyPoisonSeconds: number; jellyPoisonTickClock: number; headlampSpawnClock: number; rockSpawnClock: number; clamSpawnClock: number; rockTurnClock: number; harpoonClock: number; hoeClock: number; netClock: number; castNetClock: number; electricClock: number; selfShockClock: number; electricPulseLife: number; electricStopNotified: boolean; selfShockNotified: boolean; discoveryMessageLife: number; playerMessage: string; playerMessageLife: number; playerMessageOpacity: number; pufferTouching: boolean; hiddenRockClock: number; hiddenRockIntroShown: boolean; catchFullNoticeClock: number; hoeEffect: number; rockFlipEffect: RockFlipEffect | null; bleedSeconds: number; bleedTickClock: number; emptySeafoodSeconds: number; emptySeafoodDamageClock: number;
  deepMudGauge: number; deepMudLock: number; deepMudStepClock: number;
  safeZone: Point; baseCamp: Point; baseCampGuideShown: boolean; tideDamageClock: number; tideMessageClock: number; lastTideCycle: number; lastHillCycle: number; safeZoneTransition: number; tideFlash: number; fallClock: number; fallingRocks: FallingRock[]; swarmClock: number; mosquitoClock: number; mosquitoRunEnabled: boolean; rocksFlipped: number;
  paused: boolean; ended: boolean;
  // 사망 연출: 체력이 0이 된 뒤 흐른 실제 시간(초). 2초 동안 세상이 슬로우모션으로 돌고(첫 1초 캐릭터가 쓰러짐) 종료 화면으로 간다.
  deathClock?: number;
};
const DEATH_SEQUENCE_SECONDS = 2;
const DEATH_FALL_SECONDS = 1;
const DEATH_SLOW_MOTION = .25;
type Hud = { mode: GameMode; stage: number; elapsed: number; hp: number; maxHp: number; level: number; xp: number; nextXp: number; xpCollecting?: boolean; tutorialActive?: boolean; mosquitoRepellent?: boolean; caught: number; catchCapacity: number; rocksFlipped: number; storedSkillCount: number; score: number; rival?: { mine: boolean; name: string; score: number; diff: number } | null; team?: { players: number; score: number; offline: boolean } | null; levels: CountMap; inventoryLevels: CountMap; basket: CountMap; bossCaught: boolean; charges: Record<string, { fill: number; ready: boolean }> };
// HUD 기술 칩 충전 표시 대상: 주기 2초 이상인 선택 기술. 칩 배경이 아래에서 차오르고 준비되면 한 번 번쩍인다.
// ready는 각 기술이 대상을 찾지 못했을 때 다시 확인하는 간격(그 안이면 "준비됨"으로 본다).
const HUD_CHARGE_SKILLS: Array<[string, (runtime: Runtime) => { clock: number; interval: number; ready: number }]> = [
  ["harpoon", (runtime) => ({ clock: runtime.harpoonClock, interval: mudflatHarpoonStats(runtime.levels.harpoon ?? 1, runtime.levels.net ?? 1).interval, ready: .15 })],
  ["cast-net", (runtime) => ({ clock: runtime.castNetClock, interval: mudflatCastNetStats(runtime.levels["cast-net"] ?? 1).interval, ready: CAST_NET_RETRY })],
  // 돌뒤집개: 바위를 뒤집은 뒤(또는 뒤집다 사거리를 벗어난 뒤)의 재사용 대기. 뒤집는 중과 대기가 끝난 뒤에는 준비 상태로 본다.
  ["rocker", (runtime) => ({ clock: runtime.rockTurnClock, interval: mudflatRockTurnerStats(runtime.levels.rocker ?? 1).cooldown, ready: .12 })],
  ["rock-lift", (runtime) => ({ clock: runtime.rockLiftClock, interval: mudflatRockLiftStats(runtime.levels["rock-lift"] ?? 1).interval, ready: .5 })],
  ["smash", (runtime) => ({ clock: runtime.smashClock, interval: mudflatSmashStats(runtime.levels.smash ?? 1).cooldown, ready: .1 })],
  ["flame-burst", (runtime) => ({ clock: runtime.flameBurstClock, interval: mudflatFlameBurstStats(runtime.levels["flame-burst"] ?? 1).interval, ready: .5 })],
  ["frost-wave", (runtime) => ({ clock: runtime.frostWaveClock, interval: mudflatFrostWaveStats(runtime.levels["frost-wave"] ?? 1).interval, ready: .5 })],
  ["chain-lightning", (runtime) => ({ clock: runtime.chainLightningClock, interval: mudflatChainLightningStats(runtime.levels["chain-lightning"] ?? 1).interval, ready: .5 })],
  ["thunderbolt", (runtime) => ({ clock: runtime.thunderboltClock, interval: mudflatThunderboltStats(runtime.levels.thunderbolt ?? 1).interval, ready: .5 })],
];
function skillCharges(runtime: Runtime): Hud["charges"] {
  const charges: Hud["charges"] = {};
  if (runtime.mode !== "normal") return charges;
  for (const [id, read] of HUD_CHARGE_SKILLS) {
    if ((runtime.levels[id] ?? 0) <= 0) continue;
    const { clock, interval, ready } = read(runtime);
    charges[id] = mudflatSkillCharge(clock, interval, ready);
  }
  if ((runtime.levels["guard-basket"] ?? 0) > 0) {
    // 소쿠리의 달인 칩은 다음 경험치 보석 흡입까지 남은 시간을 보여 준다. 방어 재충전은 캐릭터 둘레의 보호막(drawGuardBasketRing)이 보여 준다.
    const guard = mudflatGuardBasketStats(runtime.levels["guard-basket"] ?? 1);
    charges["guard-basket"] = mudflatSkillCharge(guard.pullInterval - runtime.guardBasketPullClock, guard.pullInterval, .5);
  }
  return charges;
}
type SavedRun = { version: 1; savedAt: number; campaign: Campaign; stageEntryCampaign: Campaign; runtime: Runtime; choiceIds: string[]; nextSequence: number };
type MudflatDevLaunch = { version: 1; campaign: Campaign; run?: boolean; tutorial?: boolean; supervisor?: boolean; bossEarly?: boolean; label?: string; seed?: number };
type ClamHarvestReward = { id: string; name: string; xp: number; score: number };
type SupervisorDecisionState = {
  clock: number; x: number; y: number; rawX: number; rawY: number;
  lastTravelX: number; lastTravelY: number; intent: string; targetKind: string;
  targetId: number | null; targetLockUntil: number; targetDistance: number;
  desiredDistance: number; danger: number; targetPoint: Point | null;
  flipWindowStarted: number; flipCount: number; lastMovementWarningAt: number;
  // 직전 프레임에 실제로 적용된 이동 속도(px/s): 쫓아오는 목표와 후퇴 속도를 맞추는 데 쓴다.
  playerSpeed: number;
  // 지금 목표가 출혈을 멈추려는 호미질인가(이때는 움직이면서도 판다).
  bleedCure: boolean;
  // 감독 AI의 판단 사이 기억(계획한 경로, 진전 기록, 잠시 포기한 목표, 추격 중인 게의 체력 기록).
  memory: ReturnType<typeof createMudflatSupervisorMemory>;
};

const createSupervisorDecisionState = (): SupervisorDecisionState => ({
  clock: 0, x: 0, y: 0, rawX: 0, rawY: 0,
  lastTravelX: 1, lastTravelY: 0, intent: "해산물을 찾는 중", targetKind: "explore",
  targetId: null, targetLockUntil: 0, targetDistance: Infinity,
  desiredDistance: 0, danger: 0, targetPoint: null,
  flipWindowStarted: 0, flipCount: 0, lastMovementWarningAt: -Infinity,
  playerSpeed: 0,
  bleedCure: false,
  memory: createMudflatSupervisorMemory(),
});

function applyClamHarvestReward(
  runtime: Runtime,
  reward: ClamHarvestReward,
  point: Point,
  nextId: () => number,
  onCatchFull: () => void,
  onPearl: () => void,
) {
  const stored = runtime.caught < mudflatCatchCapacity(runtime.equipment.cooler ?? 0);
  if (stored) {
    runtime.caught += 1;
    runtime.catchScore += reward.score;
    runtime.basket[reward.id] = (runtime.basket[reward.id] ?? 0) + 1;
  } else onCatchFull();
  runtime.pickups.push(createExperiencePickup(nextId(), point.x, point.y, reward.xp));
  const pearl = reward.id === MUDFLAT_PEARL.id;
  const revealLife = pearl ? 1.55 : .9;
  runtime.clamReveals.push({ id: nextId(), x: point.x, y: point.y, life: revealLife, maxLife: revealLife, type: reward.id });
  runtime.bursts.push({
    id: nextId(), x: point.x, y: point.y, life: pearl ? .95 : .55, maxLife: pearl ? .95 : .55,
    color: pearl ? "#fff0a2" : reward.id === MUDFLAT_GAEBUL.id ? "#d59272" : "#dbc69c",
    size: pearl ? 38 : reward.id === MUDFLAT_GAEBUL.id ? 24 : 18,
    kind: "harvest",
  });
  runtime.floatTexts.push({
    id: nextId(), x: point.x, y: point.y - 24, life: pearl ? 1.65 : 1.05,
    text: stored ? `${reward.name} 채집!` : `${reward.name} 발견!`,
    color: pearl ? "#fff2a4" : "#ffe2a6", kind: "harvest",
  });
  if (pearl && stored) {
    runtime.bursts.push({ id: nextId(), x: point.x, y: point.y, life: 1.25, maxLife: 1.25, color: "#f6cfff", size: 58, kind: "harvest" });
    runtime.floatTexts.push({ id: nextId(), x: point.x, y: point.y - 48, life: 2, text: "희귀 보물 · 10,000C", color: "#fff7cf", kind: "harvest" });
    onPearl();
  }
  return stored;
}

const emptyHud: Hud = { mode: "kids", stage: 1, elapsed: 0, hp: 100, maxHp: 100, level: 1, xp: 0, nextXp: 8, caught: 0, catchCapacity: 500, rocksFlipped: 0, storedSkillCount: 0, score: 0, inventoryLevels: {}, levels: {}, basket: {}, bossCaught: false, charges: {} };

function MudflatBrand() {
  return <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>;
}

function MudflatTopbar({ onExit }: ExitProps) {
  return (
    <>
    <header className="game-topbar ms-topbar">
      <button className="back-button" onClick={onExit} aria-label="게임 목록으로">←</button>
      <div className="game-title-lockup">
        <MudflatBrand />
        <div><span>paperoid</span><strong>해루질럿</strong></div>
      </div>
      <button className="exit-button" onClick={onExit}>나가기</button>
    </header>
    <GameObjectiveGuide gameId="mudflat-survivor" />
    </>
  );
}

function createFirstMoveGuide(): FirstMoveGuide {
  return {
    step: "move", stepClock: 0,
    moveTarget: { x: 92, y: -52 },
    catchPoint: { x: 198, y: -54 },
    catchCreatureId: 0,
    digPoint: { x: 194, y: 48 },
    digHoleId: 0,
    avoidRockPoint: { x: 122, y: 104 },
    avoidRockId: 0,
    avoidTarget: { x: 22, y: 116 },
  };
}

// 같이 하기: 동료에게 알릴 내 상태.
function mudflatCoopSelfState(runtime: Runtime, status: MudflatCoopSelf["status"]): MudflatCoopSelf {
  return {
    status, x: runtime.player.x, y: runtime.player.y, facing: runtime.player.facing, walking: runtime.player.walking, held: status === "playing" && runtime.paused,
    hp: runtime.player.hp, maxHp: runtime.player.maxHp, caught: runtime.caught, level: runtime.level, elapsed: runtime.elapsed,
    score: mudflatFinalScore({ catchScore: runtime.catchScore, caught: runtime.caught, elapsed: runtime.elapsed, bossCaught: runtime.bossCaught }),
    hill: runtime.lastHillCycle >= 0 ? { cycle: runtime.lastHillCycle, x: runtime.safeZone.x, y: runtime.safeZone.y } : null,
  };
}

// 같이 하기: 동료 한 명을 그리고 머리 위에 이름과 체력을 붙인다.
function drawCoopPeer(context: CanvasRenderingContext2D, point: Point, peer: MudflatCoopPeer, away: boolean) {
  const down = peer.status === "down";
  context.save();
  context.globalAlpha = down || away ? .45 : 1;
  drawGatherer(context, point.x, point.y, { x: peer.x, y: peer.y, hp: peer.hp, maxHp: peer.maxHp, baseMaxHp: peer.maxHp, speed: 0, damageCooldown: 0, facing: peer.facing, stride: peer.stride, walking: peer.walking }, "beginner", false);
  context.restore();
  context.save();
  const label = away ? `${peer.name} · ${mudflatCoopStatusLabel("away")}` : peer.status !== "playing" ? `${peer.name} · ${mudflatCoopStatusLabel(peer.status)}` : peer.held ? `${peer.name} · ${mudflatCoopStatusLabel("held")}` : peer.name;
  context.font = "900 12px system-ui"; context.textAlign = "center"; context.lineWidth = 4; context.strokeStyle = "rgba(18,24,26,.82)"; context.fillStyle = peer.color;
  context.strokeText(label, point.x, point.y - 44); context.fillText(label, point.x, point.y - 44);
  if (peer.status === "playing" && peer.maxHp > 0) {
    const ratio = Math.max(0, Math.min(1, peer.hp / peer.maxHp));
    context.fillStyle = "rgba(18,24,26,.72)"; context.fillRect(point.x - 21, point.y - 39, 42, 6);
    context.fillStyle = ratio > .35 ? "#7fe0a4" : "#ff8f7a"; context.fillRect(point.x - 20, point.y - 38, 40 * ratio, 4);
  }
  context.restore();
}

// 같이 하기: 화면 밖에 있는 동료·베이스캠프 쪽을 화면 가장자리의 화살표와 이름으로 알려 준다.
function drawCoopEdgeArrow(context: CanvasRenderingContext2D, width: number, height: number, point: Point, label: string, color: string) {
  if (point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height) return;
  const centerX = width / 2; const centerY = height / 2;
  const deltaX = point.x - centerX; const deltaY = point.y - centerY;
  const distance = Math.hypot(deltaX, deltaY) || 1;
  const dirX = deltaX / distance; const dirY = deltaY / distance;
  const reachX = (width / 2 - 30) / Math.max(.0001, Math.abs(dirX));
  const reachY = (dirY < 0 ? centerY - 132 : height - centerY - 44) / Math.max(.0001, Math.abs(dirY));
  const reach = Math.max(40, Math.min(reachX, reachY));
  const x = centerX + dirX * reach; const y = centerY + dirY * reach;
  context.save();
  context.translate(x, y);
  context.save();
  context.rotate(Math.atan2(dirY, dirX));
  context.fillStyle = color; context.strokeStyle = "rgba(18,24,26,.85)"; context.lineWidth = 3; context.lineJoin = "round";
  context.beginPath(); context.moveTo(14, 0); context.lineTo(-9, -10); context.lineTo(-4, 0); context.lineTo(-9, 10); context.closePath();
  context.stroke(); context.fill();
  context.restore();
  const text = `${label} ${Math.max(1, Math.round(distance / 10))}m`;
  context.font = "900 11px system-ui"; context.textAlign = dirX > .35 ? "right" : dirX < -.35 ? "left" : "center";
  const textX = dirX > .35 ? -18 : dirX < -.35 ? 18 : 0; const textY = dirY > .35 ? -16 : dirY < -.35 ? 24 : (dirX > 0 ? -16 : -16);
  context.lineWidth = 4; context.strokeStyle = "rgba(18,24,26,.85)"; context.fillStyle = color;
  context.strokeText(text, textX, textY); context.fillText(text, textX, textY);
  context.restore();
}

function makeRuntime(campaign: Campaign, seed = createMudflatSeed()): Runtime {
  const skillInventory = { ...(campaign.mode === "normal" ? GENERAL_CHARACTER.levels : {}), ...campaign.levels };
  const activeSkills = mudflatNormalizeActiveSkills(skillInventory, campaign.activeSkills, campaign.mode);
  const activeLevels = mudflatActiveLevels(skillInventory, activeSkills, campaign.mode);
  const stats = mudflatEquipmentStats(campaign.equipment, campaign.baseMaxHp, campaign.mode === "normal" ? activeLevels.snack : 0);
  const normalizedSeed = normalizeMudflatSeed(seed);
  const mosquitoRoll = nextMudflatRandom(normalizedSeed ^ 0x6d6f7371).value;
  const initialSwarmRoll = nextMudflatRandom(normalizedSeed ^ 0x73776172).value;
  const firstMoveGuide = campaign.mode === "normal" && campaign.stage === 1 ? createFirstMoveGuide() : null;
  return {
    mode: campaign.mode, stage: campaign.stage, seed: normalizedSeed, rngState: normalizedSeed, lumiMotion: createLumiMotion(),
    xpCollectLife: 0,
    elapsed: 0, tutorialElapsed: 0, firstMoveGuide, player: { x: 0, y: 0, hp: Math.min(campaign.hp, stats.maxHp), maxHp: stats.maxHp, baseMaxHp: campaign.baseMaxHp, speed: 155, damageCooldown: 0, facing: 0, stride: 0, walking: false },
    creatures: [], pickups: [], projectiles: [], harpoons: [], fireballs: [], firePits: [], flameRays: [], frostPatches: [], frostWaves: [], lightningArcs: [], thunderbolts: [], bossFireballs: [], bossClaws: [], netSlams: [], castNets: [], rocks: [], clamHoles: [], hoeBots: [], clamReveals: [], mudPrints: [], bursts: [], floatTexts: [], levels: activeLevels, skillInventory, activeSkills, equipment: { ...campaign.equipment }, basket: {}, level: campaign.level, xp: campaign.xp, nextXp: campaign.nextXp,
    caught: 0, catchScore: 0, bossCaught: false, gemsCollected: Math.max(0, Math.floor(campaign.gemsCollected ?? 0)), digsCompleted: Math.max(0, Math.floor(campaign.digsCompleted ?? 0)), lateRockFlips: Math.max(0, Math.floor(campaign.lateRockFlips ?? 0)), hitByCrab: campaign.hitByCrab === true, hitByShrimp: campaign.hitByShrimp === true, hitByRock: campaign.hitByRock === true, hitByTide: campaign.hitByTide === true, hitByMosquito: campaign.hitByMosquito === true, hitByPufferfish: campaign.hitByPufferfish === true, rockLiftClock: 3, rockLiftEffect: 0, smashClock: 0, smashEffect: 0, smashAngle: 0, smashCastId: 0, fireballClock: 0, fireballQueue: 0, fireballSpacingClock: 0, flameBurstClock: 0, frostTrailClock: 0, frostTickClock: 0, frostWaveClock: 0, chainLightningClock: 0, thunderboltClock: 0, guardBasketPullClock: 0, guardBasketCharges: 1, guardBasketRechargeClock: 0, guardBasketFlashLife: 0, guardBasketInvulnerable: 0, bossSpawned: false, bossSpawnAt: MUDFLAT_BOSS_SPAWN_SECONDS, openingWaveRemaining: mudflatOpeningWaveCount(campaign.stage, campaign.mode), spawnClock: 0,
    pufferEventClock: campaign.stage >= 3 ? 18 : -1, crabRushClock: campaign.stage >= 4 ? 26 : -1,
    mudZombieClock: campaign.stage >= 6 ? 52 : -1, mudZombieTriggered: false,
    jellyfishClock: campaign.stage >= 8 ? mudflatJellyfishInterval(campaign.stage) : -1,
    jellyPoisonSeconds: 0, jellyPoisonTickClock: 1,
    headlampSpawnClock: 0, rockSpawnClock: 0, clamSpawnClock: 0, rockTurnClock: 0, harpoonClock: 0, hoeClock: 0, netClock: 0, castNetClock: 0, electricClock: 0, selfShockClock: 10, electricPulseLife: 0, electricStopNotified: false, selfShockNotified: false, discoveryMessageLife: campaign.pendingSkillDiscovery ? 3 : 0,
    playerMessage: "", playerMessageLife: 0, playerMessageOpacity: 1, pufferTouching: false, hiddenRockClock: mudflatHiddenRockStage(campaign.stage) ? .5 : 0, hiddenRockIntroShown: false, catchFullNoticeClock: 0,
    hoeEffect: 0, rockFlipEffect: null, bleedSeconds: 0, bleedTickClock: 1, emptySeafoodSeconds: 0, emptySeafoodDamageClock: 0, deepMudGauge: 0, deepMudLock: 0, deepMudStepClock: 0,
    safeZone: { x: 90, y: 0 }, baseCamp: { ...BASE_CAMP }, baseCampGuideShown: false, tideDamageClock: 1, tideMessageClock: 0, lastTideCycle: 0, lastHillCycle: -1, safeZoneTransition: 0, tideFlash: 0, fallClock: 5, fallingRocks: [], swarmClock: campaign.stage >= 6 ? mudflatSeafoodSwarmInterval(campaign.stage, initialSwarmRoll, 0, true) : -1, mosquitoClock: 10, mosquitoRunEnabled: mudflatMosquitoRunEnabled(campaign.stage, mosquitoRoll), rocksFlipped: 0,
    paused: false, ended: false,
  };
}

function runtimeRandom(runtime: Runtime) {
  const next = nextMudflatRandom(runtime.rngState);
  runtime.rngState = next.state;
  return next.value;
}

function firstMoveGuideActive(runtime: Runtime) {
  return Boolean(runtime.firstMoveGuide && runtime.firstMoveGuide.step !== "done");
}

function runtimeActionTime(runtime: Runtime) {
  return runtime.elapsed + runtime.tutorialElapsed;
}

function readSavedCampaign(): Campaign | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(CAMPAIGN_KEY) ?? "null") as (Partial<Campaign> & { inProgress?: boolean }) | null;
    if (!value || value.inProgress || value.version !== 1 || (value.mode !== "kids" && value.mode !== "normal") || !Number.isFinite(value.stage) || !value.levels || !value.equipment || !value.inventory) return null;
    const restored: Campaign = {
      version: 1, mode: value.mode, characterId: String(value.characterId ?? "digger"), stage: Math.max(1, Math.floor(value.stage ?? 1)),
      coins: Math.max(0, Math.floor(value.coins ?? 0)), hp: Math.max(1, Number(value.hp ?? 1)), maxHp: Math.max(1, Number(value.maxHp ?? 1)), baseMaxHp: Math.max(1, Number(value.baseMaxHp ?? (value.mode === "normal" ? 100 : (CHARACTERS.find((item) => item.id === value.characterId)?.hp ?? 100)))),
      level: Math.max(1, Math.floor(value.level ?? 1)), xp: Math.max(0, Math.floor(value.xp ?? 0)), nextXp: Math.max(1, Math.floor(value.nextXp ?? 8)),
      levels: { ...value.levels }, activeSkills: mudflatNormalizeActiveSkills(value.levels, value.activeSkills, value.mode), equipment: { ...value.equipment }, inventory: { ...value.inventory }, lastHaul: { ...(value.lastHaul ?? {}) }, lastSaleValue: Math.max(0, Math.floor(value.lastSaleValue ?? 0)), totalScore: Math.max(0, Math.floor(value.totalScore ?? 0)), lastBossCaught: Boolean(value.lastBossCaught), gemsCollected: Math.max(0, Math.floor(value.gemsCollected ?? 0)), digsCompleted: Math.max(0, Math.floor(value.digsCompleted ?? 0)), lateRockFlips: Math.max(0, Math.floor(value.lateRockFlips ?? 0)), hitByCrab: value.hitByCrab === true, hitByShrimp: value.hitByShrimp === true, hitByRock: value.hitByRock === true, hitByTide: value.hitByTide === true, hitByMosquito: value.hitByMosquito === true, hitByPufferfish: value.hitByPufferfish === true,
      lastObjectiveLabel: String(value.lastObjectiveLabel ?? ""), lastObjectiveComplete: Boolean(value.lastObjectiveComplete), lastObjectiveBonus: Math.max(0, Math.floor(value.lastObjectiveBonus ?? 0)), pendingSkillDiscovery: Boolean(value.pendingSkillDiscovery),
      rankEligible: value.rankEligible === true, totalCaught: Math.max(0, Math.floor(value.totalCaught ?? 0)), rescues: Math.max(0, Math.floor(value.rescues ?? 0)),
    };
    restored.maxHp = derivedMaxHp(restored.baseMaxHp, restored.equipment, restored.levels, restored.mode);
    restored.hp = Math.min(restored.hp, restored.maxHp);
    const unsold = mudflatAutoSellInventory(restored.inventory, restored.equipment.cooler ?? 0);
    if (unsold.count === 0) return restored;
    return { ...restored, coins: restored.coins + unsold.value, inventory: {}, lastHaul: unsold.haul as CountMap, lastSaleValue: unsold.value };
  } catch { return null; }
}

function readActiveRun(): SavedRun | null {
  const saved = readMudflatRun(makeRuntime) as SavedRun | null;
  if (!saved) return null;
  const characters = saved.campaign.mode === "normal" ? GENERAL_APPEARANCES : CHARACTERS;
  const upgrades = saved.campaign.mode === "normal" ? MUDFLAT_GENERAL_UPGRADES : MUDFLAT_UPGRADES;
  if (!characters.some((item) => item.id === saved.campaign.characterId)
    || !saved.choiceIds.every((id) => upgrades.some((item) => item.id === id))) return null;
  return saved;
}

function baseCampDimensions(stage: number) {
  const stageProgress = Math.max(0, Math.min(1, (Math.floor(stage) - 1) / 7));
  const widthMultiplier = BASE_CAMP_STAGE_ONE_WIDTH_MULTIPLIER - (BASE_CAMP_STAGE_ONE_WIDTH_MULTIPLIER - BASE_CAMP_FINAL_WIDTH_MULTIPLIER) * stageProgress;
  return { radiusX: BASE_CAMP_RADIUS * widthMultiplier, radiusY: BASE_CAMP_RADIUS * (1 - stageProgress * .26) };
}

function isInsideBaseCamp(point: Point, baseCamp: Point, stage: number, padding = 0) {
  const { radiusX, radiusY } = baseCampDimensions(stage);
  const normalizedX = (point.x - baseCamp.x) / (radiusX + padding);
  const normalizedY = (point.y - baseCamp.y) / (radiusY + padding);
  return normalizedX * normalizedX + normalizedY * normalizedY <= 1;
}

function keepCreatureOutsideBaseCamp(creature: Creature, baseCamp: Point, stage: number) {
  const { radiusX, radiusY } = baseCampDimensions(stage);
  const protectedRadiusX = radiusX + creature.size + 12;
  const protectedRadiusY = radiusY + creature.size + 12;
  const dx = creature.x - baseCamp.x;
  const dy = creature.y - baseCamp.y;
  const normalizedDistance = Math.hypot(dx / protectedRadiusX, dy / protectedRadiusY);
  if (normalizedDistance >= 1) return;
  const angle = normalizedDistance > .001 ? Math.atan2(dy / protectedRadiusY, dx / protectedRadiusX) : creature.movementAngle;
  creature.x = baseCamp.x + Math.cos(angle) * protectedRadiusX;
  creature.y = baseCamp.y + Math.sin(angle) * protectedRadiusY;
  creature.movementAngle = angle;
}

function returnTideFillProgress(elapsed: number) {
  return Math.max(0, Math.min(1, (elapsed - MUDFLAT_RUN_SECONDS) / TIDE_FILL_SECONDS));
}

function nextHillPosition(origin: Point, stage: number, cycle: number): Point {
  const seed = Math.sin((stage + 1) * 87.31 + (cycle + 1) * 43.17);
  const angle = seed * Math.PI + stage * .54 + cycle * .82;
  const distance = 172 + (Math.sin((cycle + 1) * 2.31 + stage) + 1) * 30;
  return { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance };
}

function drawWaterChannelArrows(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  player: Point,
  elapsed: number,
  profile: StageProfile,
) {
  const count = profile.endless || profile.stage === 8 ? 3 : 2;
  context.save();
  context.strokeStyle = "rgba(223, 247, 250, .72)";
  context.fillStyle = "rgba(223, 247, 250, .72)";
  context.lineWidth = 2.4;
  context.lineCap = "round";
  for (let index = 0; index < count; index += 1) {
    const channel = count === 3 && index === 2 ? 1 : 0;
    const screenY = ((elapsed * 13 + index * (height / count + 38)) % (height + 108)) - 54;
    const worldY = player.y + screenY - height / 2;
    const screenX = width / 2 + mudflatWaterChannelCenterX(worldY, profile.stage, channel) - player.x;
    context.save();
    context.translate(screenX, screenY);
    context.rotate(Math.PI / 2);
    context.beginPath();
    context.moveTo(-11, -7); context.lineTo(0, 0); context.lineTo(-11, 7);
    context.stroke();
    context.restore();
  }
  context.restore();
}

// 소쿠리의 달인 보호막. 방어 재사용 시간은 하단 기술 칩이 아니라 이 보호막이 보여 준다.
// 충전돼 있으면 캐릭터를 감싼 황금빛 막(옅은 채움·밝은 테두리·막 위를 도는 빛줄기)이 켜져 있고, 막으면 꺼진다.
// 재충전 중에는 테두리가 위에서부터 시계 방향으로 차오르고 끝에 밝은 점과 남은 초가 붙으며, 다 차기 3초 전부터 깜빡인다.
// 막거나 다 찬 순간에는 퍼지는 테두리가 한 번 보이고, 무적 시간(Lv.5 이상) 동안은 막이 더 밝게 빛난다.
function drawGuardBasketRing(context: CanvasRenderingContext2D, x: number, y: number, charges: number, maxCharges: number, progress: number, flash: number, time = 0, remainingSeconds = 0, invulnerable = 0) {
  const radius = 34;
  const charged = charges >= Math.max(1, maxCharges);
  context.save(); context.lineCap = "round";
  context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2);
  context.strokeStyle = "#f3d38a2e"; context.lineWidth = 3; context.stroke();
  if (charged || invulnerable > 0) {
    const pulse = .5 + Math.sin(time * 3) * .5;
    const boost = invulnerable > 0 ? .3 : 0;
    context.globalCompositeOperation = "lighter";
    drawGlow(context, x, y, radius * 1.55, "243,211,138", .17 + pulse * .08 + boost);
    context.globalCompositeOperation = "source-over";
    context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(243,211,138,${.07 + pulse * .03 + boost * .3})`; context.fill();
    context.strokeStyle = "#f7dc9a"; context.lineWidth = 3.5; context.stroke();
    context.globalCompositeOperation = "lighter"; context.strokeStyle = "rgba(255,250,225,.85)"; context.lineWidth = 2;
    for (let index = 0; index < 2; index += 1) {
      const start = time * 1.6 + index * Math.PI;
      context.beginPath(); context.arc(x, y, radius, start, start + .75); context.stroke();
    }
    context.globalCompositeOperation = "source-over";
  }
  if (!charged) {
    const fill = Math.max(0, Math.min(1, progress));
    const blink = remainingSeconds <= 3 ? .62 + Math.sin(time * 14) * .38 : 1;
    const tipAngle = -Math.PI / 2 + Math.PI * 2 * fill;
    if (fill > 0) {
      context.beginPath(); context.arc(x, y, radius, -Math.PI / 2, tipAngle);
      context.strokeStyle = `rgba(243,211,138,${.8 * blink})`; context.lineWidth = 3.5; context.stroke();
    }
    const tipX = x + Math.cos(tipAngle) * radius; const tipY = y + Math.sin(tipAngle) * radius;
    context.globalCompositeOperation = "lighter"; drawGlow(context, tipX, tipY, 9, "255,240,190", .9 * blink);
    context.globalCompositeOperation = "source-over";
    context.fillStyle = "#fff3cf"; context.beginPath(); context.arc(tipX, tipY, 2.6, 0, Math.PI * 2); context.fill();
    if (remainingSeconds > 0) {
      const label = String(Math.ceil(remainingSeconds));
      const labelX = x + Math.cos(tipAngle) * (radius + 13); const labelY = y + Math.sin(tipAngle) * (radius + 13);
      context.font = "900 11px system-ui"; context.textAlign = "center"; context.textBaseline = "middle";
      context.lineWidth = 3; context.strokeStyle = "rgba(18,24,26,.8)"; context.strokeText(label, labelX, labelY);
      context.fillStyle = "#ffe9b0"; context.fillText(label, labelX, labelY);
    }
  }
  if (flash > 0) {
    context.globalAlpha = Math.min(1, flash * 1.6);
    context.beginPath(); context.arc(x, y, radius + 10 + (.6 - flash) * 24, 0, Math.PI * 2);
    context.strokeStyle = "#fff1c2"; context.lineWidth = 2.5; context.stroke();
    context.globalCompositeOperation = "lighter"; drawGlow(context, x, y, radius * 1.9, "255,241,194", flash * .6);
  }
  context.restore();
}

function drawHillDirectionGuide(context: CanvasRenderingContext2D, width: number, player: Point, hill: Point) {
  const deltaX = hill.x - player.x;
  const deltaY = hill.y - player.y;
  const distance = Math.hypot(deltaX, deltaY);
  const angle = Math.atan2(deltaY, deltaX);
  const panelWidth = 208;
  const panelLeft = width / 2 - panelWidth / 2;
  const panelTop = 138;
  context.save();
  context.fillStyle = "rgba(19, 52, 64, .9)";
  roundedRect(context, panelLeft, panelTop, panelWidth, 36, 15); context.fill();
  context.strokeStyle = "rgba(151, 230, 236, .72)";
  context.lineWidth = 1.5; context.stroke();
  context.translate(panelLeft + 25, panelTop + 18);
  context.rotate(angle);
  context.fillStyle = "#ffe5a2";
  context.beginPath(); context.moveTo(10, 0); context.lineTo(-7, -7); context.lineTo(-3, 0); context.lineTo(-7, 7); context.closePath(); context.fill();
  context.restore();
  context.save();
  context.fillStyle = "#efffff";
  context.font = "800 13px system-ui";
  context.textAlign = "left";
  context.fillText(`다음 언덕배기 · ${Math.round(distance / 10)}m`, panelLeft + 47, panelTop + 23);
  context.restore();
}

function drawBaseCamp(context: CanvasRenderingContext2D, point: Point, guideVisible: boolean, tideActive: boolean, elapsed: number, stage: number) {
  const { radiusX, radiusY } = baseCampDimensions(stage);
  const pulse = .58 + Math.sin(elapsed * 4) * .18;
  context.save(); context.translate(point.x, point.y);
  if (guideVisible) {
    context.strokeStyle = tideActive ? `rgba(255,229,135,${pulse})` : `rgba(255,244,177,${pulse})`;
    context.lineWidth = 5; context.beginPath(); context.ellipse(0, 0, radiusX + 11, radiusY + 9, -.1, 0, Math.PI * 2); context.stroke();
  }
  const shore = context.createRadialGradient(-radiusX * .18, -radiusY * .32, 10, 0, 0, radiusX * 1.04);
  shore.addColorStop(0, tideActive ? "rgba(226,210,157,.85)" : "rgba(255,234,169,.96)");
  shore.addColorStop(.7, tideActive ? "rgba(167,150,107,.82)" : "rgba(220,182,105,.94)");
  shore.addColorStop(1, "rgba(111,83,53,.56)");
  context.fillStyle = shore; context.strokeStyle = "rgba(255,238,169,.86)"; context.lineWidth = 3;
  context.beginPath(); context.ellipse(0, 0, radiusX, radiusY, -.12, 0, Math.PI * 2); context.fill(); context.stroke();
  context.fillStyle = "rgba(92,67,44,.35)";
  const markSpacing = Math.max(24, radiusX / 10);
  for (let mark = -radiusX * .72; mark <= radiusX * .72; mark += markSpacing) { context.beginPath(); context.arc(mark, radiusY * .34 + Math.sin(mark) * 8, 2.5, 0, Math.PI * 2); context.fill(); }
  context.fillStyle = "#7d4b2f"; context.fillRect(-3, -49, 6, 46);
  context.fillStyle = tideActive ? "#ec695d" : "#f19a4d";
  context.beginPath(); context.moveTo(3, -47); context.lineTo(42, -33); context.lineTo(3, -18); context.closePath(); context.fill();
  context.fillStyle = "#e8d7bd"; context.beginPath(); context.moveTo(-50, 32); context.lineTo(-11, -9); context.lineTo(23, 32); context.closePath(); context.fill();
  context.strokeStyle = "#9a6540"; context.lineWidth = 3; context.stroke();
  context.fillStyle = "#ffe9a5"; context.beginPath(); context.arc(47, 20, 7 + pulse * 2, 0, Math.PI * 2); context.fill();
  context.fillStyle = "rgba(44,31,27,.82)"; context.font = "900 12px system-ui"; context.textAlign = "center";
  context.fillText(tideActive ? "베이스캠프" : (guideVisible ? "베이스캠프" : "모래사장"), 0, -radiusY - 20);
  context.restore();
}

function drawBaseCampDirectionGuide(context: CanvasRenderingContext2D, width: number, height: number, player: Point, baseCamp: Point, tideActive: boolean) {
  const deltaX = baseCamp.x - player.x; const deltaY = baseCamp.y - player.y;
  const distance = Math.hypot(deltaX, deltaY); const angle = Math.atan2(deltaY, deltaX);
  const centerX = width / 2; const centerY = height / 2;
  const radius = Math.max(98, Math.min(152, Math.min(width, height) * .26));
  context.save();
  context.translate(centerX, centerY);
  context.globalAlpha = tideActive ? .58 : .48;
  const compass = context.createRadialGradient(0, 0, radius * .16, 0, 0, radius);
  compass.addColorStop(0, tideActive ? "rgba(140,218,255,.42)" : "rgba(255,230,155,.36)");
  compass.addColorStop(.6, "rgba(24,31,36,.18)");
  compass.addColorStop(1, tideActive ? "rgba(88,188,226,.08)" : "rgba(255,212,112,.07)");
  context.fillStyle = compass;
  context.beginPath(); context.arc(0, 0, radius, 0, Math.PI * 2); context.fill();
  context.strokeStyle = tideActive ? "rgba(184,234,255,.64)" : "rgba(255,224,160,.62)";
  context.lineWidth = 2.6;
  context.beginPath(); context.arc(0, 0, radius * .82, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = tideActive ? "rgba(235,251,255,.34)" : "rgba(255,247,222,.32)";
  context.lineWidth = 1.4;
  for (let tick = 0; tick < 32; tick += 1) {
    const tickAngle = tick / 32 * Math.PI * 2;
    const inner = radius * (tick % 4 === 0 ? .68 : .74);
    const outer = radius * .82;
    context.beginPath();
    context.moveTo(Math.cos(tickAngle) * inner, Math.sin(tickAngle) * inner);
    context.lineTo(Math.cos(tickAngle) * outer, Math.sin(tickAngle) * outer);
    context.stroke();
  }
  context.fillStyle = "rgba(255,250,229,.56)";
  context.font = `900 ${Math.max(12, radius * .11)}px system-ui`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("N", 0, -radius * .58);
  context.fillText("S", 0, radius * .58);
  context.fillText("W", -radius * .58, 0);
  context.fillText("E", radius * .58, 0);
  context.rotate(angle);
  context.globalAlpha = tideActive ? .82 : .74;
  context.fillStyle = tideActive ? "rgba(184,234,255,.88)" : "rgba(255,224,128,.88)";
  context.strokeStyle = "rgba(28,24,22,.62)";
  context.lineWidth = 2.2;
  context.beginPath();
  context.moveTo(radius * .78, 0);
  context.lineTo(radius * .14, -radius * .18);
  context.lineTo(radius * .26, 0);
  context.lineTo(radius * .14, radius * .18);
  context.closePath(); context.fill(); context.stroke();
  context.fillStyle = "rgba(255,255,255,.88)";
  context.beginPath(); context.arc(0, 0, radius * .085, 0, Math.PI * 2); context.fill();
  context.restore();
  context.save();
  context.fillStyle = "rgba(18,23,27,.56)";
  roundedRect(context, centerX - 78, centerY + radius * .48, 156, 31, 15); context.fill();
  context.fillStyle = "#fff8df"; context.font = "900 12px system-ui"; context.textAlign = "center";
  context.fillText(`${tideActive ? "귀환 방향" : "캠프 방향"} · ${Math.round(distance / 10)}m`, centerX, centerY + radius * .48 + 20);
  context.restore();
  const panelWidth = 226; const panelLeft = width / 2 - panelWidth / 2; const panelTop = height - 58;
  context.save(); context.fillStyle = tideActive ? "rgba(42,73,102,.94)" : "rgba(29,54,57,.92)";
  roundedRect(context, panelLeft, panelTop, panelWidth, 38, 17); context.fill();
  context.strokeStyle = tideActive ? "#b8eaff" : "#ffe0a0"; context.lineWidth = 1.5; context.stroke();
  context.translate(panelLeft + 25, panelTop + 19); context.rotate(angle); context.fillStyle = "#fff1b3";
  context.beginPath(); context.moveTo(11, 0); context.lineTo(-8, -8); context.lineTo(-3, 0); context.lineTo(-8, 8); context.closePath(); context.fill(); context.restore();
  context.save(); context.fillStyle = "#f8ffff"; context.font = "900 13px system-ui"; context.textAlign = "left";
  context.fillText(`${tideActive ? "밀물 속 귀환" : "베이스캠프"} · ${Math.round(distance / 10)}m`, panelLeft + 47, panelTop + 24); context.restore();
}

function drawGuideMarker(context: CanvasRenderingContext2D, point: Point, radius: number, label: string, color: string, time: number) {
  const pulse = .5 + .5 * Math.sin(time * 5.4);
  context.save();
  context.fillStyle = `${color}${Math.round(28 + pulse * 28).toString(16).padStart(2, "0")}`;
  context.beginPath(); context.arc(point.x, point.y, radius + pulse * 5, 0, Math.PI * 2); context.fill();
  context.strokeStyle = color; context.lineWidth = 3;
  context.setLineDash([8, 7]); context.lineDashOffset = -time * 28;
  context.beginPath(); context.arc(point.x, point.y, radius, 0, Math.PI * 2); context.stroke();
  context.setLineDash([]);
  context.fillStyle = "rgba(26,30,31,.9)"; roundedRect(context, point.x - 42, point.y - radius - 36, 84, 25, 12); context.fill();
  context.fillStyle = "#fff9e8"; context.font = "900 12px system-ui"; context.textAlign = "center"; context.fillText(label, point.x, point.y - radius - 19);
  context.restore();
}

function drawGuideArrow(context: CanvasRenderingContext2D, from: Point, to: Point, time: number, color = "rgba(255,224,148,.78)") {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  context.save();
  context.strokeStyle = color; context.lineWidth = 4; context.lineCap = "round";
  context.setLineDash([10, 9]); context.lineDashOffset = -time * 24;
  context.beginPath();
  context.moveTo(from.x, from.y);
  context.quadraticCurveTo((from.x + to.x) / 2, Math.min(from.y, to.y) - 28, to.x, to.y);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(to.x, to.y);
  context.lineTo(to.x - Math.cos(angle - .55) * 18, to.y - Math.sin(angle - .55) * 18);
  context.lineTo(to.x - Math.cos(angle + .55) * 18, to.y - Math.sin(angle + .55) * 18);
  context.closePath(); context.fill();
  context.restore();
}

function drawGuideDottedTipArrow(context: CanvasRenderingContext2D, from: Point, to: Point, time: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const startOffset = Math.min(18, distance * .28);
  const endOffset = Math.min(24, distance * .36);
  const start = { x: from.x + Math.cos(angle) * startOffset, y: from.y + Math.sin(angle) * startOffset };
  const end = { x: to.x - Math.cos(angle) * endOffset, y: to.y - Math.sin(angle) * endOffset };
  const color = "rgba(255,226,136,.9)";
  context.save();
  context.strokeStyle = "rgba(87,55,34,.42)";
  context.lineWidth = 5.2;
  context.lineCap = "round";
  context.setLineDash([4, 8]);
  context.lineDashOffset = -time * 30;
  context.beginPath(); context.moveTo(start.x, start.y); context.lineTo(end.x, end.y); context.stroke();
  context.strokeStyle = color;
  context.lineWidth = 2.4;
  context.beginPath(); context.moveTo(start.x, start.y); context.lineTo(end.x, end.y); context.stroke();
  context.setLineDash([]);
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(end.x, end.y);
  context.lineTo(end.x - Math.cos(angle - .5) * 11, end.y - Math.sin(angle - .5) * 11);
  context.lineTo(end.x - Math.cos(angle + .5) * 11, end.y - Math.sin(angle + .5) * 11);
  context.closePath(); context.fill();
  context.restore();
}

function getTutorialHandCursorImage() {
  if (typeof Image === "undefined") return null;
  if (!tutorialHandCursorImage) {
    const image = new Image();
    image.onload = () => { tutorialHandCursorReady = true; };
    image.onerror = () => { tutorialHandCursorImage = null; tutorialHandCursorReady = false; };
    image.src = TUTORIAL_HAND_CURSOR_SRC;
    tutorialHandCursorImage = image;
  }
  if (tutorialHandCursorReady || (tutorialHandCursorImage.complete && tutorialHandCursorImage.naturalWidth > 0)) return tutorialHandCursorImage;
  return null;
}

function drawCursorHandFallback(context: CanvasRenderingContext2D, alpha: number) {
  context.fillStyle = `rgba(10,12,15,${.24 * alpha})`;
  context.beginPath(); context.ellipse(20, 76, 34, 13, .08, 0, Math.PI * 2); context.fill();
  const strokeHand = (strokeStyle: string, widthBoost: number) => {
    context.strokeStyle = strokeStyle;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.lineWidth = 20 + widthBoost;
    context.beginPath(); context.moveTo(0, 0); context.lineTo(0, 54); context.stroke();
    context.lineWidth = 16 + widthBoost;
    context.beginPath(); context.moveTo(14, 25); context.lineTo(14, 59); context.stroke();
    context.beginPath(); context.moveTo(27, 31); context.lineTo(27, 62); context.stroke();
    context.beginPath(); context.moveTo(39, 39); context.lineTo(39, 61); context.stroke();
    context.lineWidth = 15 + widthBoost;
    context.beginPath(); context.moveTo(0, 43); context.lineTo(-25, 25); context.stroke();
    context.lineWidth = 23 + widthBoost;
    context.beginPath();
    context.moveTo(-2, 50);
    context.bezierCurveTo(3, 65, 17, 78, 37, 76);
    context.bezierCurveTo(53, 74, 55, 60, 49, 48);
    context.stroke();
  };
  strokeHand("rgba(41,36,31,.9)", 7);
  strokeHand("#fff8ea", 0);
}

function drawCursorHandIcon(context: CanvasRenderingContext2D, point: Point, angle: number, alpha: number) {
  context.save();
  context.globalAlpha = Math.max(0, alpha);
  context.translate(point.x, point.y);
  const cursor = getTutorialHandCursorImage();
  if (cursor) {
    const size = 74;
    context.drawImage(cursor, -size * .74, -size * .08, size, size);
  } else {
    context.rotate(angle + Math.PI / 2);
    context.scale(.78, .78);
    drawCursorHandFallback(context, alpha);
  }
  context.restore();
}

function drawGuideDragHand(context: CanvasRenderingContext2D, from: Point, to: Point, time: number) {
  const cycleSeconds = 2.25;
  const cycle = (time % cycleSeconds) / cycleSeconds;
  if (cycle > .94) return;
  const pressEnd = .14;
  const dragEnd = .78;
  const releaseEnd = .94;
  const dragRaw = cycle <= pressEnd ? 0 : Math.min(1, (cycle - pressEnd) / (dragEnd - pressEnd));
  const dragProgress = 1 - (1 - dragRaw) ** 3;
  const release = cycle <= dragEnd ? 0 : Math.min(1, (cycle - dragEnd) / (releaseEnd - dragEnd));
  const alpha = cycle <= pressEnd ? Math.min(1, cycle / pressEnd) : 1 - release;
  const current = { x: from.x + (to.x - from.x) * dragProgress, y: from.y + (to.y - from.y) * dragProgress };
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  context.save();
  context.globalAlpha = Math.max(0, alpha);
  context.lineCap = "round";
  context.strokeStyle = "rgba(255,235,179,.28)";
  context.lineWidth = 8;
  context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(current.x, current.y); context.stroke();
  context.strokeStyle = "rgba(255,255,244,.7)";
  context.lineWidth = 2.2;
  context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(current.x, current.y); context.stroke();
  const pressRadius = 14 + Math.sin(Math.min(1, cycle / pressEnd) * Math.PI) * 7;
  context.strokeStyle = `rgba(255,226,136,${.7 * (1 - dragProgress)})`;
  context.lineWidth = 2.5;
  context.beginPath(); context.arc(from.x, from.y, pressRadius, 0, Math.PI * 2); context.stroke();
  context.fillStyle = `rgba(255,226,136,${.16 * (1 - dragProgress)})`;
  context.beginPath(); context.arc(current.x, current.y, 13 + release * 13, 0, Math.PI * 2); context.fill();
  context.restore();
  drawCursorHandIcon(context, current, angle, alpha);
}

function drawFirstMoveGuide(context: CanvasRenderingContext2D, width: number, height: number, runtime: Runtime, screenPoint: (point: Point) => Point, actionTime: number, inputActive = false) {
  const guide = runtime.firstMoveGuide;
  if (!guide || guide.step === "done") return;
  const guideAlpha = Math.min(1, runtime.tutorialElapsed * 2.4);
  const center = { x: width / 2, y: height / 2 };
  const cardWidth = Math.min(width - 28, 376);
  const cardLeft = width / 2 - cardWidth / 2;
  const cardTop = Math.min(height - 174, Math.max(86, height * .13));
  const catchStep = runtime.mode === "kids"
    ? { step: "2 / 4", title: "채집 효과가 닿도록 연습용 게 가까이 가세요", body: "캐릭터 주위의 채집 기술로 잡되, 몸은 닿지 않게 거리를 유지하세요." }
    : { step: "2 / 4", title: "집게 끝으로 연습용 게를 건드리세요", body: "캐릭터 몸이 아니라 집게 끝이 닿아야 채집됩니다." };
  const steps: Record<Exclude<FirstMoveGuideStep, "done">, { step: string; title: string; body: string }> = {
    move: { step: "1 / 4", title: "빈 곳을 누른 채 이동 방향으로 밀어보세요", body: "캐릭터를 직접 누를 필요가 없습니다." },
    catch: catchStep,
    dig: { step: "3 / 4", title: "구멍 위에 머물러 호미질하세요", body: "완성되면 조개가 떠오르고, 호미질 레벨이 높을수록 좋은 결과 확률이 올라갑니다." },
    avoid: { step: "4 / 4", title: "돌을 피해 안전 지점까지 이동하세요", body: "돌에 부딪히면 체력이 줄어드니 옆으로 돌아가세요." },
  };
  const current = steps[guide.step];
  context.save();
  context.globalAlpha = guideAlpha;
  if (guide.step === "move") {
    const target = screenPoint(guide.moveTarget);
    const directionX = target.x - center.x;
    const directionY = target.y - center.y;
    const directionLength = Math.hypot(directionX, directionY) || 1;
    const handFrom = {
      x: Math.max(58, Math.min(width - 58, center.x - 130)),
      y: Math.max(cardTop + 128, Math.min(height - 104, center.y + 132)),
    };
    const handTo = {
      x: handFrom.x + directionX / directionLength * 72,
      y: handFrom.y + directionY / directionLength * 72,
    };
    drawGuideArrow(context, center, target, actionTime);
    drawGuideMarker(context, target, FIRST_MOVE_GUIDE_TARGET_RADIUS, "이동 목표", "#ffd873", actionTime);
    if (!inputActive) {
      drawGuideMarker(context, handFrom, 29, "빈 곳 어디서든", "#fff0b7", actionTime);
      drawGuideDragHand(context, handFrom, handTo, actionTime);
    }
  } else if (guide.step === "catch") {
    const creature = runtime.creatures.find((item) => item.id === guide.catchCreatureId);
    const target = screenPoint(creature ?? guide.catchPoint);
    if (runtime.mode === "kids") {
      drawGuideArrow(context, center, target, actionTime);
      drawGuideMarker(context, target, 31, "채집 효과로", "#ff986f", actionTime);
    } else {
      const tong = mudflatTongStats(runtime.levels.tongs ?? 1);
      const angle = actionTime * tong.rotationSpeed;
      const tip = { x: center.x + Math.cos(angle) * tong.reach, y: center.y + Math.sin(angle) * tong.reach };
      drawGuideDottedTipArrow(context, tip, target, actionTime);
      drawGuideMarker(context, target, 31, "집게 끝으로", "#ff986f", actionTime);
    }
  } else if (guide.step === "dig") {
    const hole = runtime.clamHoles.find((item) => item.id === guide.digHoleId);
    const target = screenPoint(hole ?? guide.digPoint);
    drawGuideArrow(context, center, target, actionTime);
    drawGuideMarker(context, target, 34, "구멍 호미질", "#8ff0cf", actionTime);
  } else {
    const rock = runtime.rocks.find((item) => item.id === guide.avoidRockId);
    const rockPoint = screenPoint(rock ?? guide.avoidRockPoint);
    const target = screenPoint(guide.avoidTarget);
    drawGuideMarker(context, target, FIRST_MOVE_GUIDE_TARGET_RADIUS, "안전 지점", "#8fd7ff", actionTime);
    drawGuideArrow(context, { x: center.x - 12, y: center.y + 8 }, target, actionTime, "rgba(143,215,255,.78)");
    context.strokeStyle = "rgba(255,105,82,.88)"; context.lineWidth = 4;
    context.setLineDash([11, 8]); context.lineDashOffset = -actionTime * 30;
    context.beginPath(); context.arc(rockPoint.x, rockPoint.y, FIRST_MOVE_GUIDE_DANGER_RADIUS, 0, Math.PI * 2); context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#ff765f"; context.font = "900 20px system-ui"; context.textAlign = "center"; context.fillText("!", rockPoint.x, rockPoint.y - FIRST_MOVE_GUIDE_DANGER_RADIUS - 9);
  }
  context.fillStyle = "rgba(20,27,29,.92)";
  roundedRect(context, cardLeft, cardTop, cardWidth, 78, 18); context.fill();
  context.strokeStyle = "rgba(255,220,139,.5)"; context.lineWidth = 1.4; context.stroke();
  context.fillStyle = "#ffcf78"; context.font = "900 11px system-ui"; context.textAlign = "left";
  context.fillText(`직접 해보는 첫 움직임 · ${current.step} · 시간 미차감`, cardLeft + 18, cardTop + 21);
  context.fillStyle = "#fff8e9"; context.font = "900 15px system-ui"; context.fillText(current.title, cardLeft + 18, cardTop + 45);
  context.fillStyle = "#d9d2c4"; context.font = "800 12px system-ui"; context.fillText(current.body, cardLeft + 18, cardTop + 64);
  context.restore();
}

function drawDeepMudPatches(context: CanvasRenderingContext2D, width: number, height: number, player: Point, tide: number) {
  const patches = deepMudPatchesInView(player.x - width / 2, player.x + width / 2, player.y - height / 2, player.y + height / 2);
  for (const patch of patches) {
    const screenX = width / 2 + patch.x - player.x;
    const screenY = height / 2 + patch.y - player.y;
    context.save();
    context.translate(screenX, screenY);
    context.rotate(patch.angle);
    traceDeepMudBlobPath(context, patch, 1.07);
    context.fillStyle = "rgba(5,4,3,.22)";
    context.fill();
    const mud = context.createRadialGradient(-patch.radiusX * .28, -patch.radiusY * .32, 4, 0, 0, patch.radiusX * 1.16);
    mud.addColorStop(0, `rgba(30,20,17,${.86 + tide * .08})`);
    mud.addColorStop(.42, `rgba(45,31,26,${.78 + tide * .1})`);
    mud.addColorStop(.74, `rgba(24,18,16,${.58 + tide * .08})`);
    mud.addColorStop(1, "rgba(20,15,13,.06)");
    context.fillStyle = mud;
    traceDeepMudBlobPath(context, patch, 1);
    context.fill();
    context.save();
    traceDeepMudBlobPath(context, patch, .96);
    context.clip();
    for (let pool = 0; pool < 4; pool += 1) {
      const poolHash = worldHash(patch.hash * 131 + pool * 17, patch.hash * 53 - pool * 19);
      const poolX = (worldHash(pool - patch.hash * 7, patch.hash * 11 + pool) - .5) * patch.radiusX * 1.02;
      const poolY = (worldHash(patch.hash * 13 + pool, pool - patch.hash * 5) - .5) * patch.radiusY * .78;
      const poolGradient = context.createRadialGradient(poolX - patch.radiusX * .08, poolY - patch.radiusY * .1, 3, poolX, poolY, patch.radiusX * (.3 + poolHash * .18));
      poolGradient.addColorStop(0, "rgba(10,12,10,.32)");
      poolGradient.addColorStop(.68, "rgba(31,23,20,.28)");
      poolGradient.addColorStop(1, "rgba(31,23,20,0)");
      context.fillStyle = poolGradient;
      context.beginPath(); context.ellipse(poolX, poolY, patch.radiusX * (.2 + poolHash * .15), patch.radiusY * (.14 + poolHash * .08), (poolHash - .5) * .9, 0, Math.PI * 2); context.fill();
    }
    context.strokeStyle = "rgba(174,216,203,.18)";
    context.lineWidth = 1.2;
    context.lineCap = "round";
    for (let ring = 0; ring < 5; ring += 1) {
      const base = patch.hash * 21 + ring * 1.7;
      const startX = (worldHash(base, ring) - .5) * patch.radiusX * 1.18;
      const startY = (worldHash(ring, base) - .5) * patch.radiusY * .95;
      const bend = (worldHash(base + 3, ring - 5) - .5) * patch.radiusY * .45;
      context.beginPath();
      context.moveTo(startX - patch.radiusX * .18, startY);
      context.bezierCurveTo(startX - patch.radiusX * .06, startY + bend, startX + patch.radiusX * .18, startY - bend, startX + patch.radiusX * .32, startY + bend * .22);
      context.stroke();
    }
    context.restore();
    context.strokeStyle = "rgba(234,207,152,.16)";
    context.lineWidth = 2.2;
    traceDeepMudBlobPath(context, patch, 1);
    context.stroke();
    context.strokeStyle = "rgba(8,6,5,.28)";
    context.lineWidth = 5;
    traceDeepMudBlobPath(context, patch, .86);
    context.stroke();
    context.fillStyle = "rgba(230,218,170,.2)";
    for (let bubble = 0; bubble < 5; bubble += 1) {
      const angle = patch.hash * 14 + bubble * 1.91;
      const distance = .35 + worldHash(bubble, patch.hash * 17) * .45;
      context.beginPath();
      context.arc(Math.cos(angle) * patch.radiusX * distance, Math.sin(angle) * patch.radiusY * distance, 1.6 + worldHash(angle, bubble) * 2.2, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
}

function drawMudflatWetPatch(context: CanvasRenderingContext2D, seed: number, tide: number) {
  const radiusX = 56 + seed * 38;
  const radiusY = 18 + worldHash(seed * 37, seed * 19) * 24;
  context.save();
  traceMudflatSurfacePatch(context, radiusX, radiusY, seed, 1.12);
  context.fillStyle = "rgba(46,38,31,.08)";
  context.fill();
  const sheen = context.createRadialGradient(-radiusX * .22, -radiusY * .25, 2, 0, 0, radiusX * 1.08);
  sheen.addColorStop(0, `rgba(134,157,143,${.2 + tide * .1})`);
  sheen.addColorStop(.48, `rgba(87,116,104,${.13 + tide * .08})`);
  sheen.addColorStop(.78, `rgba(70,90,82,${.08 + tide * .06})`);
  sheen.addColorStop(1, "rgba(55,76,73,0)");
  context.fillStyle = sheen;
  traceMudflatSurfacePatch(context, radiusX, radiusY, seed, 1);
  context.fill();
  context.save();
  traceMudflatSurfacePatch(context, radiusX, radiusY, seed, .92);
  context.clip();
  context.strokeStyle = "rgba(229,225,190,.13)";
  context.lineWidth = 1.15;
  context.lineCap = "round";
  for (let line = 0; line < 3; line += 1) {
    const lineSeed = seed * 31 + line * 7;
    const startX = (worldHash(lineSeed, seed) - .5) * radiusX * 1.25;
    const startY = (worldHash(seed, lineSeed) - .5) * radiusY * 1.05;
    const bend = (worldHash(lineSeed + 3, seed - line) - .5) * radiusY * .58;
    context.beginPath();
    context.moveTo(startX - radiusX * .22, startY);
    context.bezierCurveTo(startX - radiusX * .05, startY + bend, startX + radiusX * .2, startY - bend, startX + radiusX * .38, startY + bend * .18);
    context.stroke();
  }
  context.restore();
  context.strokeStyle = "rgba(230,213,170,.09)";
  context.lineWidth = 1.4;
  traceMudflatSurfacePatch(context, radiusX, radiusY, seed, 1.02);
  context.stroke();
  context.restore();
}

function drawMudflatStickyStreak(context: CanvasRenderingContext2D, seed: number, tide: number) {
  const radiusX = 64 + seed * 46;
  const radiusY = 22 + worldHash(seed * 43, seed * 11) * 22;
  context.save();
  const mud = context.createRadialGradient(-radiusX * .18, -radiusY * .2, 2, 0, 0, radiusX * 1.1);
  mud.addColorStop(0, `rgba(43,34,28,${.3 + tide * .05})`);
  mud.addColorStop(.58, "rgba(58,45,36,.22)");
  mud.addColorStop(1, "rgba(37,29,25,0)");
  context.fillStyle = mud;
  traceMudflatSurfacePatch(context, radiusX, radiusY, seed + .37, 1);
  context.fill();
  context.strokeStyle = "rgba(220,190,137,.1)";
  context.lineWidth = 1.1;
  for (let ring = 0; ring < 3; ring += 1) {
    context.beginPath();
    context.ellipse(-radiusX * .16 + ring * radiusX * .17, -radiusY * .2 + ring * radiusY * .19, radiusX * (.22 + ring * .08), radiusY * (.18 + ring * .035), 0, Math.PI * .08, Math.PI * .9);
    context.stroke();
  }
  context.restore();
}

function drawMudflatMicroDetails(context: CanvasRenderingContext2D, screenX: number, screenY: number, worldX: number, worldY: number, hash: number) {
  for (let dot = 0; dot < 6; dot += 1) {
    const dotSeed = worldHash(worldX * 5 + dot, worldY * 7 - dot);
    const alpha = .045 + dotSeed * .085;
    context.fillStyle = dotSeed > .62 ? `rgba(229,205,153,${alpha})` : `rgba(48,39,32,${alpha})`;
    context.beginPath();
    context.arc(screenX + (worldHash(dot, worldX) - .5) * 88, screenY + (worldHash(worldY, dot) - .5) * 78, .7 + dotSeed * 1.5, 0, Math.PI * 2);
    context.fill();
  }
  if (hash > .22 && hash < .34) {
    context.strokeStyle = "rgba(77,62,46,.13)";
    context.lineWidth = 1.1;
    context.lineCap = "round";
    for (let layer = 0; layer < 2; layer += 1) {
      context.beginPath();
      const startY = screenY - 15 + layer * 14;
      context.moveTo(screenX - 38, startY);
      context.bezierCurveTo(screenX - 19, startY - 8, screenX + 9, startY + 10, screenX + 38, startY - 1);
      context.stroke();
    }
  }
  if (hash > .72 && hash < .77) {
    context.save();
    context.translate(screenX + (hash - .745) * 640, screenY + (worldHash(worldY, worldX) - .5) * 46);
    context.rotate((hash - .5) * 5);
    context.strokeStyle = "rgba(231,210,164,.2)";
    context.lineWidth = 1.3;
    context.beginPath();
    context.moveTo(-7, 3);
    context.quadraticCurveTo(0, -5, 8, 2);
    context.stroke();
    context.restore();
  }
}

function drawMudflat(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  player: Point,
  tide: number,
  profile: StageProfile,
) {
  const base = context.createLinearGradient(0, 0, 0, height);
  base.addColorStop(0, `rgb(${122 - tide * 16},${107 + tide * 5},${77 + tide * 14})`);
  base.addColorStop(.55, `rgb(${101 - tide * 10},${91 + tide * 7},${67 + tide * 15})`);
  base.addColorStop(1, `rgb(${82 - tide * 7},${78 + tide * 12},${63 + tide * 21})`);
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  if (profile.waterChannels) {
    const channels = mudflatWaterChannelLanes(player.x - width / 2, player.x + width / 2, profile.stage);
    for (const channel of channels) {
      context.save();
      context.strokeStyle = "rgba(75, 156, 179, .34)";
      context.lineWidth = mudflatWaterChannelHalfWidth(profile.stage, channel) * 2;
      context.lineCap = "round";
      context.beginPath();
      for (let screenY = -80; screenY <= height + 80; screenY += 24) {
        const worldY = player.y + screenY - height / 2;
        const worldX = mudflatWaterChannelCenterX(worldY, profile.stage, channel);
        const screenX = width / 2 + worldX - player.x;
        if (screenY === -80) context.moveTo(screenX, screenY); else context.lineTo(screenX, screenY);
      }
      context.stroke();
      context.strokeStyle = "rgba(191, 232, 239, .24)";
      context.lineWidth = 3;
      context.stroke();
      context.restore();
    }
  }

  if (profile.stage === GAEBUL_STAGE) drawDeepMudPatches(context, width, height, player, tide);

  const tile = 138;
  const minWorldX = Math.floor((player.x - width / 2) / tile) - 1;
  const maxWorldX = Math.ceil((player.x + width / 2) / tile) + 1;
  const minWorldY = Math.floor((player.y - height / 2) / tile) - 1;
  const maxWorldY = Math.ceil((player.y + height / 2) / tile) + 1;
  for (let worldY = minWorldY; worldY <= maxWorldY; worldY += 1) {
    for (let worldX = minWorldX; worldX <= maxWorldX; worldX += 1) {
      const hash = worldHash(worldX, worldY);
      const screenX = width / 2 + worldX * tile - player.x + (hash - .5) * 62;
      const screenY = height / 2 + worldY * tile - player.y + (worldHash(worldY, worldX) - .5) * 58;
      drawMudflatMicroDetails(context, screenX, screenY, worldX, worldY, hash);
      if (hash > .55) {
        context.save();
        context.translate(screenX, screenY);
        context.rotate((hash - .5) * 2.15);
        drawMudflatWetPatch(context, hash, tide);
        context.restore();
      } else if (profile.stage === GAEBUL_STAGE && hash > .44 && hash < .54) {
        context.save();
        context.translate(screenX, screenY);
        context.rotate((hash - .49) * 4.2);
        drawMudflatStickyStreak(context, hash, tide);
        context.restore();
      } else if (hash < .2) {
        context.fillStyle = "rgba(42,35,28,.26)";
        context.beginPath();
        context.arc(screenX, screenY, 3 + hash * 11, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "rgba(224,197,145,.16)";
        context.lineWidth = 1;
        for (let mark = 0; mark < 3; mark += 1) {
          context.beginPath();
          context.moveTo(screenX + 7, screenY + mark * 5 - 5);
          context.quadraticCurveTo(screenX + 19, screenY + mark * 4 - 9, screenX + 31, screenY + mark * 4 - 4);
          context.stroke();
        }
      } else if (hash > .34 && hash < .41) {
        context.strokeStyle = "rgba(67,92,65,.34)";
        context.lineWidth = 2;
        for (let blade = -1; blade <= 1; blade += 1) {
          context.beginPath();
          context.moveTo(screenX, screenY + 9);
          context.quadraticCurveTo(screenX + blade * 6, screenY - 2, screenX + blade * 9, screenY - 13 - Math.abs(blade) * 3);
          context.stroke();
        }
      }
    }
  }

}

function creatureSpriteHorizontalScale(creature: Creature) {
  const facesRight = (creature.facing ?? 1) > 0;
  const artworkFacesRight = creature.type !== "large-shrimp" && creature.type !== "shrimp";
  return facesRight === artworkFacesRight ? 1 : -1;
}

function drawCreatureSprite(context: CanvasRenderingContext2D, creature: Creature, elapsed: number, sprites: ReadonlyMap<string, HTMLImageElement>) {
  const size = creature.size * (creature.visualScale ?? 1);
  const wobble = Math.sin(elapsed * 5 + creature.phase) * .08;
  const bossPulse = creature.boss ? mudflatBossPulse(elapsed, creature.phase) : null;
  context.save();
  if (creature.eventKind === "jellyfish") {
    const pulse = 1 + Math.sin(elapsed * 2.2 + creature.phase) * .06;
    context.scale(pulse, 2 - pulse);
    context.globalAlpha *= .82;
    context.fillStyle = "rgba(23,18,35,.3)";
    context.beginPath(); context.ellipse(0, size * .76, size * 1.1, size * .34, 0, 0, Math.PI * 2); context.fill();
    const dome = context.createRadialGradient(-size * .28, -size * .55, size * .12, 0, 0, size * 1.18);
    dome.addColorStop(0, creature.hitFlash > 0 ? "rgba(255,255,255,.96)" : "rgba(228,247,255,.92)");
    dome.addColorStop(.5, "rgba(132,198,224,.78)");
    dome.addColorStop(1, "rgba(89,74,151,.54)");
    context.fillStyle = dome;
    context.strokeStyle = "rgba(222,247,255,.82)";
    context.lineWidth = Math.max(1.5, size * .07);
    context.beginPath();
    context.arc(0, 0, size, Math.PI, 0);
    context.quadraticCurveTo(size * .72, size * .45, size * .38, size * .27);
    context.quadraticCurveTo(0, size * .58, -size * .38, size * .27);
    context.quadraticCurveTo(-size * .72, size * .45, -size, 0);
    context.closePath(); context.fill(); context.stroke();
    context.strokeStyle = "rgba(183,224,240,.76)";
    context.lineWidth = Math.max(1.2, size * .055);
    context.lineCap = "round";
    for (let tentacle = -2; tentacle <= 2; tentacle += 1) {
      const x = tentacle * size * .3;
      context.beginPath();
      context.moveTo(x, size * .3);
      context.bezierCurveTo(x + Math.sin(elapsed * 2 + tentacle) * size * .25, size * .82, x - size * .2, size * 1.15, x + Math.sin(elapsed * 1.6 + tentacle) * size * .18, size * 1.48);
      context.stroke();
    }
    context.restore();
    return;
  }
  context.rotate(wobble);
  if (DIRECTIONAL_SEAFOOD_TYPES.has(creature.type)) context.scale(creatureSpriteHorizontalScale(creature), 1);
  context.fillStyle = "rgba(28,22,19,.28)";
  context.beginPath();
  context.ellipse(0, size * .72, size * 1.05, size * .38, 0, 0, Math.PI * 2);
  context.fill();
  if (bossPulse) context.scale(bossPulse.scaleX, bossPulse.scaleY);

  const sprite = creature.sprite && !creature.boss ? sprites.get(creature.type) : undefined;
  if (sprite?.complete && sprite.naturalWidth > 0) {
    const maxWidth = size * (creature.type === "flounder" ? 3.6 : 3.1);
    const maxHeight = size * 3;
    const scale = Math.min(maxWidth / sprite.naturalWidth, maxHeight / sprite.naturalHeight);
    const drawWidth = sprite.naturalWidth * scale;
    const drawHeight = sprite.naturalHeight * scale;
    const smallShrimpTone = creature.type === "shrimp" ? "sepia(.24) saturate(.55) hue-rotate(336deg) brightness(1.14) contrast(.92)" : "none";
    context.filter = creature.hitFlash > 0 ? "brightness(1.8) saturate(.6)" : smallShrimpTone;
    context.drawImage(sprite, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    context.restore();
    return;
  }

  if (creature.family === "crab") {
    const crabColor = bossPulse?.color ?? creature.color;
    context.strokeStyle = creature.boss ? "#111f46" : "#a94331";
    context.lineWidth = Math.max(2, size * .12);
    context.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let leg = -1; leg <= 1; leg += 1) {
        context.beginPath();
        context.moveTo(side * size * .55, leg * size * .28);
        context.lineTo(side * size * (1.03 + Math.abs(leg) * .12), leg * size * .56 + size * .28);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(side * size * .48, -size * .24);
      context.lineTo(side * size * 1.12, -size * .68);
      context.stroke();
      context.fillStyle = crabColor;
      context.beginPath();
      context.arc(side * size * 1.2, -size * .74, size * .34, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = creature.boss ? "#ffe08a" : "#f7b2a4";
      context.lineWidth = 2;
      context.stroke();
    }
    context.fillStyle = creature.hitFlash > 0 ? "#fff8e6" : crabColor;
    context.beginPath();
    context.ellipse(0, 0, size * 1.02, size * .68, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = creature.boss ? "#ffe084" : "rgba(255,238,220,.7)";
    context.lineWidth = creature.boss ? 4 : 2;
    context.stroke();
    for (const eyeX of [-.38, .38]) {
      context.fillStyle = "#fff9eb";
      context.beginPath(); context.arc(eyeX * size, -size * .56, size * .16, 0, Math.PI * 2); context.fill();
      context.fillStyle = "#31251f";
      context.beginPath(); context.arc(eyeX * size, -size * .57, size * .075, 0, Math.PI * 2); context.fill();
    }
    if (creature.boss) {
      context.fillStyle = "#ffd65f";
      context.beginPath();
      context.moveTo(-size * .48, -size * .76); context.lineTo(-size * .25, -size * 1.25); context.lineTo(0, -size * .88);
      context.lineTo(size * .27, -size * 1.28); context.lineTo(size * .5, -size * .75); context.closePath(); context.fill();
    }
  } else if (creature.type === "shrimp") {
    context.strokeStyle = creature.hitFlash > 0 ? "#fff8f1" : creature.color;
    context.lineWidth = Math.max(2, size * .18);
    context.lineCap = "round";
    context.beginPath();
    context.arc(-size * .08, 0, size * .83, -.9, Math.PI * .92);
    context.stroke();
    context.fillStyle = creature.hitFlash > 0 ? "#fff8f1" : creature.color;
    context.beginPath(); context.ellipse(size * .55, -size * .17, size * .48, size * .34, -.2, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.moveTo(-size * .73, size * .4); context.lineTo(-size * 1.22, size * .08); context.lineTo(-size * 1.05, size * .7); context.closePath(); context.fill();
    context.strokeStyle = "rgba(91,52,43,.68)"; context.lineWidth = 1.3;
    for (let segment = -1; segment <= 2; segment += 1) { context.beginPath(); context.moveTo(segment * size * .28, -size * .45); context.lineTo(segment * size * .18, size * .5); context.stroke(); }
    context.strokeStyle = creature.color; context.lineWidth = 1.2;
    context.beginPath(); context.moveTo(size * .82, -size * .34); context.quadraticCurveTo(size * 1.42, -size * .78, size * 1.66, -size * .3); context.stroke();
    context.fillStyle = "#2b2421"; context.beginPath(); context.arc(size * .75, -size * .31, size * .07, 0, Math.PI * 2); context.fill();
  } else if (creature.type === "whelk") {
    context.fillStyle = creature.hitFlash > 0 ? "#fff7e9" : creature.color;
    context.beginPath(); context.ellipse(0, size * .16, size * 1.05, size * .78, -.2, 0, Math.PI * 2); context.fill();
    context.strokeStyle = "rgba(94,58,35,.55)"; context.lineWidth = 2.2;
    context.beginPath(); context.arc(-size * .08, size * .08, size * .5, 0, Math.PI * 2); context.stroke();
    context.beginPath(); context.arc(-size * .08, size * .08, size * .25, 0, Math.PI * 2); context.stroke();
    context.fillStyle = "#b97e58"; roundedRect(context, -size * 1.18, size * .45, size * 1.2, size * .42, size * .2); context.fill();
  } else if (creature.type === "octopus") {
    context.strokeStyle = creature.hitFlash > 0 ? "#fff0fb" : creature.color; context.lineWidth = size * .3; context.lineCap = "round";
    for (let tentacle = 0; tentacle < 5; tentacle += 1) {
      const startX = (tentacle - 2) * size * .32;
      context.beginPath(); context.moveTo(startX, size * .35); context.quadraticCurveTo(startX + Math.sin(elapsed * 4 + tentacle) * size * .35, size, startX + (tentacle - 2) * size * .16, size * 1.2); context.stroke();
    }
    context.fillStyle = creature.hitFlash > 0 ? "#fff0fb" : creature.color;
    context.beginPath(); context.ellipse(0, -size * .12, size * .86, size * .9, 0, 0, Math.PI * 2); context.fill();
    for (const eyeX of [-.27, .27]) { context.fillStyle = "#fff"; context.beginPath(); context.arc(eyeX * size, -size * .24, size * .14, 0, Math.PI * 2); context.fill(); context.fillStyle = "#352438"; context.beginPath(); context.arc(eyeX * size, -size * .22, size * .065, 0, Math.PI * 2); context.fill(); }
  } else {
    context.fillStyle = creature.hitFlash > 0 ? "#fff" : creature.color;
    context.beginPath(); context.ellipse(0, size * .08, size * 1.06, size * .78, 0, Math.PI, Math.PI * 2); context.lineTo(size * 1.06, size * .28); context.quadraticCurveTo(0, size * .94, -size * 1.06, size * .28); context.closePath(); context.fill();
    context.strokeStyle = "rgba(120,91,54,.48)"; context.lineWidth = 1.5;
    for (let ridge = -2; ridge <= 2; ridge += 1) { context.beginPath(); context.moveTo(0, -size * .66); context.lineTo(ridge * size * .34, size * .4); context.stroke(); }
    for (const eyeX of [-.28, .28]) { context.fillStyle = "#2d2925"; context.beginPath(); context.arc(eyeX * size, size * .1, size * .07, 0, Math.PI * 2); context.fill(); }
  }
  context.restore();
}

function drawGatherer(context: CanvasRenderingContext2D, x: number, y: number, player: Runtime["player"], characterId: string, hasHeadlamp: boolean) {
  const direction = Math.cos(player.facing) < 0 ? -1 : 1;
  const bob = Math.sin(player.stride * 9) * 1.8;
  context.save();
  context.translate(x, y + bob);
  if (hasHeadlamp) {
    const lampY = -34;
    context.save();
    context.scale(direction, 1);
    const beam = context.createLinearGradient(12, lampY, 112, lampY);
    beam.addColorStop(0, "rgba(255,232,151,.27)");
    beam.addColorStop(1, "rgba(255,232,151,0)");
    context.fillStyle = beam;
    context.beginPath(); context.moveTo(12, lampY - 5); context.lineTo(112, lampY - 31); context.lineTo(112, lampY + 31); context.closePath(); context.fill();
    context.restore();
  }
  context.scale(direction, 1);
  context.fillStyle = "rgba(24,20,17,.3)";
  context.beginPath(); context.ellipse(0, 22, 25, 9, 0, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#273e40"; context.lineWidth = 7; context.lineCap = "round";
  context.beginPath(); context.moveTo(-7, 10); context.lineTo(-10, 22 + Math.sin(player.stride * 9) * 3); context.stroke();
  context.beginPath(); context.moveTo(7, 10); context.lineTo(11, 22 - Math.sin(player.stride * 9) * 3); context.stroke();
  context.fillStyle = player.damageCooldown > 0 ? "#fff7e7" : characterId === "netter" ? "#4a8aa6" : characterId === "salter" ? "#ad7649" : "#e76e4e";
  roundedRect(context, -16, -9, 32, 28, 11); context.fill();
  context.fillStyle = "#f2bb86"; context.beginPath(); context.arc(0, -17, 12, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#3b3029"; context.beginPath(); context.arc(-4, -18, 1.5, 0, Math.PI * 2); context.arc(4, -18, 1.5, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#6f3f2f"; context.lineWidth = 1.4; context.beginPath(); context.arc(0, -15, 4, .2, Math.PI - .2); context.stroke();
  context.fillStyle = "#f5d87a"; context.beginPath(); context.ellipse(0, -28, 24, 6, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#e8b950"; roundedRect(context, -13, -39, 26, 13, 5); context.fill();
  context.fillStyle = "#41352c"; context.fillRect(-14, -30, 28, 3);
  if (hasHeadlamp) {
    context.fillStyle = "#3b3835"; roundedRect(context, -14, -36, 28, 5, 2); context.fill();
    context.fillStyle = "#273036"; roundedRect(context, 9, -41, 13, 13, 4); context.fill();
    context.strokeStyle = "#11191d"; context.lineWidth = 1.5; context.stroke();
    context.fillStyle = "#fff0a4"; context.beginPath(); context.arc(18, -34.5, 4.2, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#fffbe0"; context.beginPath(); context.arc(19.2, -35.7, 1.5, 0, Math.PI * 2); context.fill();
  }
  context.fillStyle = "#c58b49"; roundedRect(context, 13, -1, 15, 20, 5); context.fill();
  context.strokeStyle = "#eed7a4"; context.lineWidth = 2; context.beginPath(); context.arc(20, 0, 9, Math.PI, Math.PI * 2); context.stroke();
  context.restore();
}

function mudflatHeadlampVisualProgress(level: number) {
  return Math.max(0, Math.min(1, (Math.floor(Number(level) || 0) - 1) / 5));
}

function mudflatHeadlampVisualRange(level: number) {
  if (level <= 0) return 0;
  const progress = mudflatHeadlampVisualProgress(level);
  return HEADLAMP_MIN_VISUAL_RANGE + (HEADLAMP_MAX_VISUAL_RANGE - HEADLAMP_MIN_VISUAL_RANGE) * progress;
}

function mudflatHeadlampConeHalfAngle(level: number) {
  if (level <= 0) return 0;
  const progress = mudflatHeadlampVisualProgress(level);
  return HEADLAMP_MIN_CONE_HALF_ANGLE + (HEADLAMP_MAX_CONE_HALF_ANGLE - HEADLAMP_MIN_CONE_HALF_ANGLE) * progress;
}

function mudflatHeadlampConeAlpha(level: number, inner: boolean) {
  if (level <= 0) return 0;
  const progress = mudflatHeadlampVisualProgress(level);
  return (inner ? .3 : .16) + (inner ? .56 : .32) * progress;
}

function drawMudflatDarkness(context: CanvasRenderingContext2D, width: number, height: number, darkness: number, headlampRange: number, facing: number, headlampLevel = 0) {
  const centerX = width / 2, centerY = height / 2;
  const visualRange = headlampLevel > 0 ? Math.min(headlampRange || HEADLAMP_MAX_VISUAL_RANGE, mudflatHeadlampVisualRange(headlampLevel)) : 0;
  if (darkness < DARK_STAGE_VISION_DARKNESS) {
    const radius = Math.max(112, visualRange || 112);
    context.save();
    const veil = context.createRadialGradient(centerX, centerY, radius * .16, centerX, centerY, Math.max(radius, Math.hypot(width, height) * .72));
    veil.addColorStop(0, "rgba(3,8,15,0)");
    veil.addColorStop(Math.min(.8, radius / Math.max(radius, Math.hypot(width, height) * .72)), "rgba(3,8,15,.08)");
    veil.addColorStop(1, `rgba(3,8,15,${darkness})`);
    context.fillStyle = veil; context.fillRect(0, 0, width, height); context.restore();
    return;
  }
  if (typeof document === "undefined") return;
  if (!mudflatDarknessCanvas) mudflatDarknessCanvas = document.createElement("canvas");
  const overlay = mudflatDarknessCanvas;
  const overlayWidth = Math.max(1, Math.ceil(width));
  const overlayHeight = Math.max(1, Math.ceil(height));
  if (overlay.width !== overlayWidth || overlay.height !== overlayHeight) {
    overlay.width = overlayWidth;
    overlay.height = overlayHeight;
    mudflatDarknessContext = null;
  }
  const overlayContext = mudflatDarknessContext ?? overlay.getContext("2d");
  if (!overlayContext) return;
  mudflatDarknessContext = overlayContext;
  overlayContext.setTransform(1, 0, 0, 1, 0, 0);
  overlayContext.clearRect(0, 0, overlay.width, overlay.height);
  const baseRadius = Math.max(150, height * DARK_STAGE_VISIBLE_DIAMETER_RATIO / 2);
  const fillSightCircle = (radius: number, alpha = 1) => {
    const sight = overlayContext.createRadialGradient(centerX, centerY, radius * .34, centerX, centerY, radius);
    sight.addColorStop(0, `rgba(0,0,0,${alpha})`);
    sight.addColorStop(.78, `rgba(0,0,0,${alpha})`);
    sight.addColorStop(1, "rgba(0,0,0,0)");
    overlayContext.fillStyle = sight;
    overlayContext.beginPath(); overlayContext.arc(centerX, centerY, radius, 0, Math.PI * 2); overlayContext.fill();
  };
  const fillSightCone = (halfAngle: number, alpha: number, extraRange: number) => {
    const range = Math.min(Math.hypot(width, height), baseRadius + extraRange);
    if (range <= baseRadius + 1) return;
    const cone = overlayContext.createRadialGradient(centerX, centerY, baseRadius * .64, centerX, centerY, range);
    cone.addColorStop(0, `rgba(0,0,0,${alpha})`);
    cone.addColorStop(.68, `rgba(0,0,0,${alpha})`);
    cone.addColorStop(1, "rgba(0,0,0,0)");
    overlayContext.save();
    overlayContext.beginPath();
    overlayContext.moveTo(centerX, centerY);
    overlayContext.arc(centerX, centerY, range, facing - halfAngle, facing + halfAngle);
    overlayContext.closePath();
    overlayContext.clip();
    overlayContext.fillStyle = cone; overlayContext.fillRect(0, 0, width, height);
    overlayContext.restore();
  };
  overlayContext.fillStyle = DARK_STAGE_HIDDEN_COLOR;
  overlayContext.fillRect(0, 0, width, height);
  overlayContext.globalCompositeOperation = "destination-out";
  fillSightCircle(baseRadius);
  if (visualRange > 0) {
    const halfAngle = mudflatHeadlampConeHalfAngle(headlampLevel);
    fillSightCone(halfAngle, mudflatHeadlampConeAlpha(headlampLevel, false), visualRange);
    fillSightCone(halfAngle * .72, mudflatHeadlampConeAlpha(headlampLevel, true), visualRange);
  }
  overlayContext.globalCompositeOperation = "source-over";
  context.drawImage(overlay, 0, 0, width, height);
}

// 건곤대나이로 떠 있는 바위의 높이(px). 0.3초에 걸쳐 26px까지 오르며 살짝 흔들리고,
// 체공 뒤 0.15초 동안 가속해 떨어진다.
function rockLiftHeight(rock: Rock) {
  if (rock.lift === undefined) return 0;
  if (rock.lift >= MUDFLAT_ROCK_LIFT_SECONDS) {
    const fall = Math.min(1, (rock.lift - MUDFLAT_ROCK_LIFT_SECONDS) / MUDFLAT_ROCK_LIFT_FALL_SECONDS);
    return 26 * (1 - fall * fall);
  }
  const rise = Math.min(1, rock.lift / .3);
  return 26 * rise * (2 - rise) + Math.sin(rock.lift * 11 + rock.id) * 1.5 * rise;
}

function drawRock(context: CanvasRenderingContext2D, rock: Rock, effect?: RockFlipEffect, liftHeight = 0) {
  const radius = rock.radius;
  const progress = effect ? Math.max(0, Math.min(1, 1 - effect.life / effect.maxLife)) : 0;
  const shakeEnvelope = effect ? Math.sin(Math.min(1, progress / .72) * Math.PI) : 0;
  const shake = effect ? Math.sin(progress * Math.PI * 14) * 2.4 * shakeEnvelope : 0;
  const liftProgress = effect ? Math.max(0, (progress - .58) / .42) : 0;
  // 뻘권에 밀린 생물이 꽂히면 0.3초 동안 좌우로 잦아드는 흔들림.
  const impactShake = rock.impact !== undefined && rock.impact > 0 ? Math.sin(rock.impact * 70) * 3 * (rock.impact / .3) : 0;
  if (liftHeight > 0) {
    // 떠 있는 동안은 지나갈 수 있다는 뜻으로 바닥에 반투명 청록 원을 둔다.
    context.save();
    context.strokeStyle = "rgba(120,214,206,.55)"; context.lineWidth = 2; context.setLineDash([5, 4]);
    context.beginPath(); context.arc(0, radius * .3, radius + 6, 0, Math.PI * 2); context.stroke();
    context.restore();
  }
  context.save();
  context.translate(shake + impactShake, -radius * .72 * liftProgress * liftProgress - liftHeight);
  context.rotate((rock.tone - .5) * .35 + shake * .015 + liftProgress * .24 + liftHeight * .004);
  context.globalAlpha = progress > .84 ? Math.max(0, (1 - progress) / .16) : 1;
  const shadowScale = Math.max(.45, 1 - liftHeight / 60);
  context.fillStyle = "rgba(25,21,19,.28)";
  context.beginPath(); context.ellipse(3, radius * .72 + liftHeight, radius * 1.1 * shadowScale, radius * .42 * shadowScale, 0, 0, Math.PI * 2); context.fill();
  const gradient = context.createLinearGradient(-radius, -radius, radius, radius);
  gradient.addColorStop(0, rock.tone > .5 ? "#958878" : "#81786c");
  gradient.addColorStop(1, rock.tone > .5 ? "#4f4a45" : "#5f5750");
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(-radius, radius * .2); context.lineTo(-radius * .58, -radius * .7); context.lineTo(radius * .18, -radius);
  context.lineTo(radius * .92, -radius * .32); context.lineTo(radius * .78, radius * .55); context.lineTo(-radius * .2, radius * .85);
  context.closePath(); context.fill();
  context.strokeStyle = "rgba(240,225,197,.22)"; context.lineWidth = 2; context.stroke();
  context.restore();
  if (effect) {
    context.save();
    context.strokeStyle = "rgba(38,31,28,.58)"; context.lineWidth = 6;
    context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, Math.PI * 1.5); context.stroke();
    context.strokeStyle = "#ffe29a"; context.lineWidth = 4;
    context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); context.stroke();
    context.fillStyle = "#fff8df"; context.font = "900 11px system-ui"; context.textAlign = "center";
    context.shadowColor = "rgba(20,16,14,.78)"; context.shadowBlur = 5;
    context.fillText(`돌뒤집기 ${Math.ceil(progress * 100)}%`, 0, -ACTION_PROGRESS_RING_RADIUS - 7);
    context.restore();
  }
}

function fallingRockProgress(falling: FallingRock) {
  return Math.max(0, Math.min(1, 1 - falling.life / falling.maxLife));
}

function drawFallingRockTarget(context: CanvasRenderingContext2D, point: Point, falling: FallingRock) {
  const progress = fallingRockProgress(falling);
  const pulse = .5 + Math.sin(progress * Math.PI * 9 + falling.id) * .5;
  context.save();
  context.translate(point.x, point.y);
  context.fillStyle = `rgba(34,20,17,${.16 + progress * .34})`;
  context.beginPath();
  context.ellipse(0, 7, falling.radius * (.58 + progress * .48), falling.radius * (.2 + progress * .18), 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = `rgba(255,177,108,${.58 + progress * .34})`;
  context.lineWidth = 2.4 + progress * 1.4;
  context.setLineDash([7, 6]);
  context.lineDashOffset = -progress * 34;
  context.beginPath();
  context.arc(0, 0, falling.radius * (1.2 - progress * .2) + pulse * 2, 0, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = "rgba(255,240,207,.92)";
  context.font = "900 11px system-ui";
  context.textAlign = "center";
  context.shadowColor = "rgba(20,12,10,.85)";
  context.shadowBlur = 5;
  context.fillText("운석", 0, -falling.radius - 12);
  context.restore();
}

function drawFallingRockBody(context: CanvasRenderingContext2D, point: Point, falling: FallingRock, viewportHeight: number) {
  const progress = fallingRockProgress(falling);
  const fall = progress * progress;
  const travelHeight = Math.min(360, Math.max(230, viewportHeight * .56));
  const drift = Math.sin(falling.id * 12.9898) * 66;
  const rockX = point.x + drift * (1 - fall);
  const rockY = point.y - (1 - fall) * travelHeight - falling.radius * .56;
  const scale = .52 + progress * .68;
  const spinDirection = falling.id % 2 === 0 ? 1 : -1;

  context.save();
  context.globalAlpha = Math.min(1, .3 + progress * 1.25);
  context.strokeStyle = `rgba(255,226,187,${.12 + progress * .3})`;
  context.lineWidth = 2.2;
  context.lineCap = "round";
  for (let trail = -1; trail <= 1; trail += 1) {
    const offset = trail * 8;
    context.beginPath();
    context.moveTo(rockX + offset, rockY - 20 - progress * 18);
    context.lineTo(rockX + offset - drift * .08, rockY - 64 - progress * 34);
    context.stroke();
  }
  context.translate(rockX, rockY);
  context.rotate((falling.id % 11 - 5) * .08 + progress * Math.PI * 2.2 * spinDirection);
  context.scale(scale, scale);
  context.shadowColor = "rgba(12,8,7,.76)";
  context.shadowBlur = 9 + progress * 9;
  context.shadowOffsetY = 7;
  const radius = falling.radius;
  const gradient = context.createLinearGradient(-radius, -radius, radius, radius);
  gradient.addColorStop(0, "#b09a82");
  gradient.addColorStop(.45, "#75695e");
  gradient.addColorStop(1, "#3f3a36");
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(-radius, radius * .14);
  context.lineTo(-radius * .62, -radius * .72);
  context.lineTo(radius * .12, -radius);
  context.lineTo(radius * .94, -radius * .26);
  context.lineTo(radius * .72, radius * .64);
  context.lineTo(-radius * .25, radius * .88);
  context.closePath();
  context.fill();
  context.shadowColor = "transparent";
  context.strokeStyle = "rgba(255,236,205,.38)";
  context.lineWidth = 2;
  context.stroke();
  context.strokeStyle = "rgba(47,40,36,.5)";
  context.lineWidth = 2.4;
  context.beginPath();
  context.moveTo(-radius * .54, -radius * .26);
  context.lineTo(-radius * .05, -radius * .48);
  context.lineTo(radius * .38, -radius * .18);
  context.moveTo(radius * .05, radius * .14);
  context.lineTo(radius * .48, radius * .38);
  context.stroke();
  context.restore();
}

function drawClamHole(context: CanvasRenderingContext2D, hole: ClamHole) {
  const active = hole.progress > 0;
  if (hole.kind === "gaebul") {
    const pulse = .5 + Math.sin(Date.now() / 320 + hole.id) * .5;
    context.save();
    context.rotate(hole.angle ?? 0);
    context.fillStyle = "rgba(25,18,16,.34)";
    context.beginPath(); context.ellipse(0, 5, hole.radius * 2.7, hole.radius * .95, 0, 0, Math.PI * 2); context.fill();
    context.strokeStyle = active ? "#eecb8e" : "rgba(214,181,132,.58)";
    context.lineWidth = active ? 3 : 1.6;
    for (const offset of [-hole.radius * 1.05, hole.radius * 1.05]) {
      context.fillStyle = active ? "#2d211d" : "#47362f";
      context.beginPath(); context.ellipse(offset, 0, hole.radius * .78, hole.radius * .48, 0, 0, Math.PI * 2); context.fill();
      context.stroke();
      context.fillStyle = "rgba(8,12,12,.72)";
      context.beginPath(); context.ellipse(offset, 1, hole.radius * .36, hole.radius * .18, 0, 0, Math.PI * 2); context.fill();
    }
    context.strokeStyle = `rgba(164,215,204,${.24 + pulse * .24})`;
    context.lineWidth = 1.5;
    for (let bubble = 0; bubble < 3; bubble += 1) {
      const x = -hole.radius * .8 + bubble * hole.radius * .8;
      const y = -hole.radius * 1.2 - bubble * 3 - pulse * 5;
      context.beginPath(); context.arc(x, y, 2.2 + bubble * .7, 0, Math.PI * 2); context.stroke();
    }
    if (active) {
      const progress = Math.min(1, hole.progress / GAEBUL_DIG_SECONDS);
      context.strokeStyle = "rgba(38,31,28,.5)"; context.lineWidth = 6;
      context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, Math.PI * 1.5); context.stroke();
      context.strokeStyle = "#ffd78f"; context.lineWidth = 4;
      context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); context.stroke();
      context.fillStyle = "#fff8df"; context.font = "900 11px system-ui"; context.textAlign = "center";
      context.fillText(`깊게 파기 ${Math.ceil(progress * 100)}%`, 0, -ACTION_PROGRESS_RING_RADIUS - 7);
    }
    context.restore();
    return;
  }
  context.save();
  context.fillStyle = "rgba(28,23,20,.28)";
  context.beginPath(); context.ellipse(2, 5, hole.radius * 1.2, hole.radius * .62, 0, 0, Math.PI * 2); context.fill();
  context.fillStyle = active ? "#382f29" : "#50453c";
  context.beginPath(); context.ellipse(0, 0, hole.radius, hole.radius * .48, 0, 0, Math.PI * 2); context.fill();
  context.strokeStyle = active ? "#f4d38b" : "rgba(218,191,145,.52)";
  context.lineWidth = active ? 3 : 1.5;
  context.stroke();
  context.fillStyle = "rgba(11,16,16,.7)";
  context.beginPath(); context.ellipse(0, 1, hole.radius * .48, hole.radius * .2, 0, 0, Math.PI * 2); context.fill();
  if (active) {
    const progress = Math.min(1, hole.progress / CLAM_DIG_SECONDS);
    context.strokeStyle = "rgba(38,31,28,.5)"; context.lineWidth = 6;
    context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, Math.PI * 1.5); context.stroke();
    context.strokeStyle = "#ffe29a"; context.lineWidth = 4;
    context.beginPath(); context.arc(0, 0, ACTION_PROGRESS_RING_RADIUS, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress); context.stroke();
    context.fillStyle = "#fff8df"; context.font = "900 11px system-ui"; context.textAlign = "center";
    context.fillText(`호미질 ${Math.ceil(progress * 100)}%`, 0, -ACTION_PROGRESS_RING_RADIUS - 7);
  }
  context.restore();
}

// 호미봇: 호미 날에 눈이 달린 작은 로봇. 따라다닐 때는 통통 뛰고, 팔 때는 날이
// 위아래로 움직이며 흙 알갱이가 튄다.
function drawHoeBot(context: CanvasRenderingContext2D, x: number, y: number, phase: string, digClock: number, time: number, facing: number) {
  const digging = phase === "dig";
  const bob = digging ? Math.abs(Math.sin(digClock * 9)) * 4 : Math.abs(Math.sin(time * 6)) * 3;
  context.save();
  context.fillStyle = "rgba(20,16,14,.26)";
  context.beginPath(); context.ellipse(x, y + 12, 11, 4, 0, 0, Math.PI * 2); context.fill();
  context.translate(x, y - bob); context.scale(facing || 1, 1);
  context.strokeStyle = "#8a5a2b"; context.lineWidth = 4; context.lineCap = "round";
  context.beginPath(); context.moveTo(-2, 8); context.lineTo(-2, -16); context.stroke();
  const swing = digging ? Math.sin(digClock * 9) * .55 : 0;
  context.save(); context.translate(-2, -16); context.rotate(-.35 + swing);
  context.fillStyle = "#c3ccd1"; context.strokeStyle = "#4b5a62"; context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(0, -3); context.lineTo(17, -6); context.lineTo(15, 4); context.lineTo(0, 3); context.closePath(); context.fill(); context.stroke();
  context.restore();
  context.fillStyle = "#ece0c2"; context.strokeStyle = "#5c4a2e"; context.lineWidth = 1.5;
  context.beginPath(); context.arc(0, 2, 8, 0, Math.PI * 2); context.fill(); context.stroke();
  context.fillStyle = "#2a2622";
  context.beginPath(); context.arc(-3, 1, 1.6, 0, Math.PI * 2); context.fill();
  context.beginPath(); context.arc(3, 1, 1.6, 0, Math.PI * 2); context.fill();
  if (digging) {
    context.fillStyle = "#6b4a2b";
    for (let index = 0; index < 3; index += 1) {
      const t = (digClock * 3 + index / 3) % 1;
      context.globalAlpha = 1 - t;
      context.beginPath(); context.arc(10 + index * 4 - t * 6, -4 - t * 14, 1.8, 0, Math.PI * 2); context.fill();
    }
  }
  context.restore();
}

// 파이어볼: 주황 불덩이와 노란 심지, 뒤로 흔들리는 꼬리 3개, 옅은 빛무리.
// 마법 효과 공용: 빛 번짐 그림. 색마다 한 번만 만들어 두고 늘려 그린다(프레임마다 그라데이션을 새로 만들지 않는다).
const FX_GLOW_SPRITES = new Map<string, HTMLCanvasElement>();
function drawGlow(context: CanvasRenderingContext2D, x: number, y: number, radius: number, rgb: string, alpha: number, squash = 1) {
  if (alpha <= .005 || radius <= .5) return;
  let sprite = FX_GLOW_SPRITES.get(rgb);
  if (!sprite) {
    if (typeof document === "undefined") return;
    sprite = document.createElement("canvas"); sprite.width = 64; sprite.height = 64;
    const spriteContext = sprite.getContext("2d"); if (!spriteContext) return;
    const gradient = spriteContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, `rgba(${rgb},1)`); gradient.addColorStop(.22, `rgba(${rgb},.62)`); gradient.addColorStop(.55, `rgba(${rgb},.18)`); gradient.addColorStop(1, `rgba(${rgb},0)`);
    spriteContext.fillStyle = gradient; spriteContext.fillRect(0, 0, 64, 64);
    FX_GLOW_SPRITES.set(rgb, sprite);
  }
  const previousAlpha = context.globalAlpha;
  context.globalAlpha = previousAlpha * Math.min(1, alpha);
  context.drawImage(sprite, x - radius, y - radius * squash, radius * 2, radius * 2 * squash);
  context.globalAlpha = previousAlpha;
}
// 효과 모양을 흔드는 결정적 잡음(0~1). 화면 연출 전용이며 게임 판정에는 쓰지 않는다.
function fxNoise(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}
// 위로 솟는 불꽃 한 가닥: 밑동 폭 halfWidth, 높이 height, 끝이 lean만큼 옆으로 휜다.
function fillFlameTongue(context: CanvasRenderingContext2D, baseX: number, baseY: number, halfWidth: number, height: number, lean: number) {
  context.beginPath(); context.moveTo(baseX - halfWidth, baseY);
  context.quadraticCurveTo(baseX - halfWidth * .95, baseY - height * .5, baseX + lean, baseY - height);
  context.quadraticCurveTo(baseX + halfWidth * .95, baseY - height * .5, baseX + halfWidth, baseY);
  context.quadraticCurveTo(baseX, baseY + halfWidth * .55, baseX - halfWidth, baseY);
  context.fill();
}

// 불구덩이: 그을린 바닥 위에 달궈진 숯불이 깔리고 불꽃 여러 가닥이 일렁이며 불티가 날아오른다.
// 생길 때 0.28초 동안 터지는 섬광과 퍼지는 고리가 보이고, 마지막 0.3초 동안 불꽃이 잦아든다.
function drawFirePit(context: CanvasRenderingContext2D, x: number, y: number, radius: number, age: number, life: number, time: number, seed = 0) {
  const ignite = Math.min(1, age / .16);
  const fade = Math.min(1, Math.max(0, (life - age) / .3));
  const power = ignite * fade;
  const depth = radius * .62;
  context.save(); context.translate(x, y);
  context.globalAlpha = .55 * Math.min(1, age / .08) * Math.max(.25, fade); context.fillStyle = "#1c0e09";
  context.beginPath(); context.ellipse(0, 3, radius * 1.04, depth * 1.04, 0, 0, Math.PI * 2); context.fill();
  context.globalAlpha = .6 * power; context.fillStyle = "#7d1f0e";
  context.beginPath(); context.ellipse(0, 2, radius * .9, depth * .9, 0, 0, Math.PI * 2); context.fill();
  const ember = .56 + Math.sin(time * 9 + seed) * .05;
  context.globalAlpha = .5 * power; context.fillStyle = "#e4561b";
  context.beginPath(); context.ellipse(0, 2, radius * ember, depth * ember, 0, 0, Math.PI * 2); context.fill();
  context.globalAlpha = 1; context.globalCompositeOperation = "lighter";
  drawGlow(context, 0, 0, radius * 1.7, "255,120,40", .6 * power, .68);
  drawGlow(context, 0, 2, radius * .8, "255,214,120", .7 * power, .62);
  // 불꽃 가닥: 바깥 고리 6가닥과 가운데 3가닥. 뒤쪽(위)부터 그려 앞쪽이 덮는다.
  const tongues: Array<{ baseX: number; baseY: number; index: number; center: boolean }> = [];
  for (let index = 0; index < 9; index += 1) {
    const center = index >= 6;
    const angle = (center ? index * 2.1 : index / 6 * Math.PI * 2) + seed * .7;
    const reach = center ? radius * .2 : radius * .6;
    tongues.push({ baseX: Math.cos(angle) * reach, baseY: Math.sin(angle) * reach * .62 + 3, index, center });
  }
  tongues.sort((left, right) => left.baseY - right.baseY);
  for (const tongue of tongues) {
    const wave = Math.sin(time * (9 + tongue.index % 4 * 1.7) + tongue.index * 2.3 + seed);
    const height = (tongue.center ? 36 : 23 + tongue.index % 3 * 5 + wave * 6) * (tongue.center ? 1 + wave * .16 : 1) * power;
    if (height < 2) continue;
    const halfWidth = (tongue.center ? 14 : 10 + tongue.index % 2 * 3) * (.6 + power * .4);
    const lean = Math.sin(time * 6.5 + tongue.index * 1.3 + seed) * 4.5;
    context.fillStyle = "rgba(255,84,20,.62)"; fillFlameTongue(context, tongue.baseX, tongue.baseY, halfWidth, height, lean);
    context.fillStyle = "rgba(255,176,52,.7)"; fillFlameTongue(context, tongue.baseX, tongue.baseY, halfWidth * .62, height * .7, lean * .8);
    if (tongue.center) { context.fillStyle = "rgba(255,246,206,.85)"; fillFlameTongue(context, tongue.baseX, tongue.baseY, halfWidth * .32, height * .42, lean * .6); }
  }
  // 불티: 제각기 다른 빠르기로 흔들리며 떠오르다 사라진다.
  for (let index = 0; index < 7; index += 1) {
    const phase = (time * (.9 + index * .14) + fxNoise(seed + index * 3.3)) % 1;
    const sparkX = (fxNoise(seed * 1.3 + index * 7.1) - .5) * radius * 1.4 + Math.sin(time * 5 + index * 1.9) * 3;
    const sparkY = -6 - phase * 50;
    context.fillStyle = `rgba(255,${200 + Math.round(40 * (1 - phase))},130,${(1 - phase) * power})`;
    context.beginPath(); context.arc(sparkX, sparkY, 2.1 * (1 - phase) + .6, 0, Math.PI * 2); context.fill();
  }
  // 점화: 밝은 섬광, 퍼지는 고리, 사방으로 튀는 불똥.
  if (age < .28) {
    const burst = age / .28; const rest = 1 - burst;
    drawGlow(context, 0, 0, radius * (1.1 + burst * 1.3), "255,226,160", rest * .95, .78);
    drawGlow(context, 0, 0, radius * .7, "255,255,240", rest, .78);
    context.strokeStyle = `rgba(255,210,140,${rest * .85})`; context.lineWidth = 1.5 + rest * 3;
    context.beginPath(); context.ellipse(0, 1, radius * (.45 + burst * .95), depth * (.45 + burst * .95), 0, 0, Math.PI * 2); context.stroke();
    context.lineCap = "round"; context.lineWidth = 2;
    for (let index = 0; index < 8; index += 1) {
      const angle = index / 8 * Math.PI * 2 + seed * 1.9; const from = radius * (.3 + burst * .9); const to = from + 6 + fxNoise(seed + index * 5.7) * 12;
      context.strokeStyle = `rgba(255,236,170,${rest})`;
      context.beginPath(); context.moveTo(Math.cos(angle) * from, Math.sin(angle) * from * .7); context.lineTo(Math.cos(angle) * to, Math.sin(angle) * to * .7 - burst * 8); context.stroke();
    }
  }
  context.restore();
}

// 불덩이: 하얗게 달아오른 심, 뒤로 길게 끌리는 세 겹 불꽃 꼬리, 꼬리에서 떨어져 나가는 불티, 둘레의 빛 번짐.
// hostile(대왕 박하지가 쏜 것)은 붉은 자줏빛으로 그려 내 파이어볼과 구분한다.
function drawFireball(context: CanvasRenderingContext2D, x: number, y: number, angle: number, age: number, time: number, hostile = false) {
  const halo = hostile ? "255,70,130" : "255,132,40";
  const outer = hostile ? "rgba(214,36,96,.7)" : "rgba(255,92,22,.7)";
  const middle = hostile ? "rgba(255,120,150,.85)" : "rgba(255,180,56,.85)";
  const flicker = Math.sin(time * 38 + age * 9);
  const grow = Math.min(1, age / .08);
  context.save(); context.translate(x, y); context.rotate(angle); context.scale(grow, grow);
  // 어두운 밑그림 한 겹: 밝은 모래 위에서도 꼬리 윤곽이 보이게 한다.
  context.globalAlpha = .5; context.fillStyle = hostile ? "#7a1238" : "#8a2c0c";
  context.beginPath(); context.arc(0, 0, 10.5, -Math.PI / 2, Math.PI / 2); context.quadraticCurveTo(-24, 6, -48, 0); context.quadraticCurveTo(-24, -6, 0, -10.5); context.fill();
  context.globalAlpha = 1; context.globalCompositeOperation = "lighter";
  drawGlow(context, -4, 0, 34 + flicker * 2.5, halo, .62);
  const layers: Array<[number, number, string]> = [[50, 10.5, outer], [36, 7.6, middle], [21, 4.6, "rgba(255,246,208,.95)"]];
  layers.forEach(([length, half, color], layer) => {
    const sway = Math.sin(time * 27 + age * 11 + layer * 1.7) * (3.5 - layer);
    const reach = length + flicker * (4 - layer);
    context.fillStyle = color;
    context.beginPath(); context.arc(0, 0, half, -Math.PI / 2, Math.PI / 2);
    context.quadraticCurveTo(-reach * .5, half * .62 + sway * .5, -reach, sway);
    context.quadraticCurveTo(-reach * .5, -half * .62 + sway * .5, 0, -half);
    context.fill();
  });
  // 꼬리 뒤로 흩어지는 불티.
  for (let index = 0; index < 6; index += 1) {
    const travel = age * 2.8 + index / 6; const phase = travel % 1; const lane = Math.floor(travel) * 9.1 + index * 4.7;
    const sparkX = -10 - phase * 50; const sparkY = (fxNoise(lane) - .5) * 26 * (.25 + phase);
    context.fillStyle = hostile ? `rgba(255,150,180,${1 - phase})` : `rgba(255,214,120,${1 - phase})`;
    context.beginPath(); context.arc(sparkX, sparkY, 2.3 * (1 - phase) + .5, 0, Math.PI * 2); context.fill();
  }
  drawGlow(context, 1, 0, 12, "255,255,236", 1);
  context.fillStyle = "#ffffff"; context.beginPath(); context.arc(1.5, 0, 3, 0, Math.PI * 2); context.fill();
  context.restore();
}

// 화염 방사 불줄기: 가장자리가 일렁이는 세 겹 불길(붉은 겉불·주황 속불·흰 심)이 0.7초 동안 길이만큼 뻗고,
// 줄기를 따라 불티가 밖으로 날아간다. 1초에 꺼진다(마지막 0.3초 동안 사라짐).
function drawFlameRay(context: CanvasRenderingContext2D, x: number, y: number, angle: number, age: number, length: number, width: number, time = 0, variant = 0) {
  // mudflatFlameBurstStats의 sweepSeconds·holdSeconds와 같다.
  const grow = Math.min(1, age / .7);
  const fade = age < .7 ? 1 : Math.max(0, 1 - (age - .7) / .3);
  const reach = length * grow;
  if (reach < 2 || fade <= 0) return;
  context.save(); context.translate(x, y); context.rotate(angle);
  // 불길 한 겹: 밑동은 좁고 가운데가 불룩하며 끝이 뾰족하다. 가장자리는 시간에 따라 물결친다.
  const flame = (lengthScale: number, widthScale: number, phase: number) => {
    const span = reach * lengthScale; const steps = 10;
    const half = (t: number, side: number) => (3 + width * .5 * widthScale * Math.pow(Math.sin(Math.PI * Math.pow(t, .62)), .85)) * side
      + Math.sin(time * 15 + t * 10 + phase + variant * 3) * width * .07 * t;
    context.beginPath(); context.moveTo(0, half(0, -1));
    for (let index = 1; index <= steps; index += 1) { const t = index / steps; context.lineTo(span * t, half(t, -1)); }
    for (let index = steps; index >= 0; index -= 1) { const t = index / steps; context.lineTo(span * t, half(t, 1)); }
    context.closePath(); context.fill();
  };
  context.globalAlpha = .32 * fade; context.fillStyle = "#7a230c"; flame(1, 1, 0);
  context.globalCompositeOperation = "lighter"; context.globalAlpha = fade;
  // 여덟 줄기가 한가운데에서 겹치므로, 하얗게 타서 캐릭터와 해산물이 가려지지 않게 겹마다 옅게 칠한다.
  drawGlow(context, reach * .5, 0, reach * .6, "255,120,40", .26, Math.min(1, width * 1.5 / Math.max(1, reach * .6)));
  context.fillStyle = "rgba(255,84,20,.42)"; flame(1, 1, 0);
  context.fillStyle = "rgba(255,168,48,.4)"; flame(.88, .58, 1.9);
  context.fillStyle = "rgba(255,244,200,.5)"; flame(.66, .2, 3.7);
  for (let index = 0; index < 5; index += 1) {
    const travel = time * 1.7 + index / 5 + variant; const phase = travel - Math.floor(travel);
    const sparkY = (fxNoise(Math.floor(travel) * 7.3 + index * 3.1 + variant * 11) - .5) * width * .9;
    context.fillStyle = `rgba(255,224,140,${1 - phase * .7})`;
    context.beginPath(); context.arc(reach * (.15 + phase * .9), sparkY, 2.4 * (1 - phase) + .7, 0, Math.PI * 2); context.fill();
  }
  drawGlow(context, 4, 0, width * .45, "255,246,210", .2);
  context.restore();
}

// 서리 바닥: 옅은 하늘색 원과 육각 결정 무늬. 수명 끝 0.5초 동안 녹듯이 사라진다.
function drawFrostPatch(context: CanvasRenderingContext2D, x: number, y: number, radius: number, age: number, life: number, time: number) {
  const fade = Math.min(1, age / .25) * Math.min(1, Math.max(0, (life - age) / .5));
  context.save(); context.translate(x, y); context.globalAlpha = fade;
  context.fillStyle = "rgba(190,230,255,.28)"; context.strokeStyle = "rgba(230,245,255,.55)"; context.lineWidth = 1.5;
  context.beginPath(); context.ellipse(0, 0, radius, radius * .72, 0, 0, Math.PI * 2); context.fill(); context.stroke();
  context.strokeStyle = "rgba(255,255,255,.7)"; context.lineWidth = 1;
  for (let index = 0; index < 3; index += 1) {
    const angle = index * Math.PI / 3 + Math.sin(time * 1.5 + x * .01) * .08;
    const length = radius * .55;
    context.beginPath(); context.moveTo(-Math.cos(angle) * length, -Math.sin(angle) * length * .72); context.lineTo(Math.cos(angle) * length, Math.sin(angle) * length * .72); context.stroke();
  }
  context.restore();
}

// 빙결 파동: 흰 테두리·하늘색 채움의 고리가 0.4초 동안 퍼지고 0.7초에 사라진다.
function drawFrostWave(context: CanvasRenderingContext2D, x: number, y: number, age: number, radius: number) {
  const grow = Math.min(1, age / .4);
  const fade = age < .4 ? 1 : Math.max(0, 1 - (age - .4) / .3);
  const reach = radius * Math.sin(grow * Math.PI / 2);
  context.save(); context.translate(x, y); context.globalAlpha = fade;
  context.fillStyle = "rgba(190,230,255,.18)";
  context.beginPath(); context.ellipse(0, 0, reach, reach * .72, 0, 0, Math.PI * 2); context.fill();
  context.strokeStyle = "#ffffff"; context.lineWidth = 3;
  context.beginPath(); context.ellipse(0, 0, reach, reach * .72, 0, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = "#9fd8ff"; context.lineWidth = 2;
  context.beginPath(); context.ellipse(0, 0, Math.max(0, reach - 8), Math.max(0, reach - 8) * .72, 0, 0, Math.PI * 2); context.stroke();
  context.restore();
}

// 대왕 박하지 기술 예고: 준비 중에는 기술별 색 고리가 맥동하고(돌진 빨강·점프 보라·파이어볼 주황·집게발 자주·소환 노랑),
// 공중에 떠 있는 동안에는 바닥 그림자와 착지 지점 점선 타원을 그린다.
const BOSS_SKILL_COLORS: Record<string, string> = { charge: "#ff6b57", jump: "#b58cff", fireball: "#ff9a3c", claw: "#d58cff", summon: "#ffd65f" };
function drawBossTelegraph(context: CanvasRenderingContext2D, x: number, y: number, size: number, skill: string, windupLeft: number, lift: number, landing: Point | null, time: number) {
  context.save();
  if (windupLeft > 0) {
    const pulse = .55 + Math.sin(time * 16) * .3;
    context.globalAlpha = pulse; context.strokeStyle = BOSS_SKILL_COLORS[skill] ?? "#ffffff"; context.lineWidth = 3;
    context.beginPath(); context.ellipse(x, y + size * .5, size * 1.5, size * .8, 0, 0, Math.PI * 2); context.stroke();
  }
  if (lift > 0) {
    context.globalAlpha = .35; context.fillStyle = "rgba(28,22,19,.6)";
    context.beginPath(); context.ellipse(x, y + size * .72, size * (1.05 - lift / 400), size * (.38 - lift / 900), 0, 0, Math.PI * 2); context.fill();
    if (landing) {
      context.globalAlpha = .8; context.strokeStyle = BOSS_SKILL_COLORS.jump; context.lineWidth = 2; context.setLineDash([7, 5]);
      context.beginPath(); context.ellipse(landing.x, landing.y + 4, 80 * .7, 80 * .45, 0, 0, Math.PI * 2); context.stroke();
      context.setLineDash([]);
    }
  }
  context.restore();
}

// 대왕 박하지 집게발: 자주색 집게 두 쪽이 돌며 날아간다.
function drawBossClaw(context: CanvasRenderingContext2D, x: number, y: number, spin: number, radius: number) {
  context.save(); context.translate(x, y); context.rotate(spin);
  context.fillStyle = "#4b2a6b"; context.strokeStyle = "#d58cff"; context.lineWidth = 2; context.lineJoin = "round";
  for (const side of [-1, 1]) {
    context.beginPath();
    context.moveTo(0, 0); context.lineTo(radius * .4, side * radius * .35); context.lineTo(radius, side * radius * .9); context.lineTo(radius * .75, side * radius * .2); context.closePath();
    context.fill(); context.stroke();
  }
  context.fillStyle = "#3a195b"; context.beginPath(); context.arc(0, 0, radius * .35, 0, Math.PI * 2); context.fill();
  context.restore();
}

// 번개 경로: 길이에 맞춰 마디 수를 정하고, 양 끝은 고정한 채 가운데로 갈수록 크게 꺾는다(결정적 잡음, 난수 없음).
function boltPoints(x1: number, y1: number, x2: number, y2: number, seed: number, jitter: number) {
  const deltaX = x2 - x1; const deltaY = y2 - y1; const length = Math.hypot(deltaX, deltaY) || 1;
  const normalX = -deltaY / length; const normalY = deltaX / length;
  const steps = Math.max(4, Math.min(16, Math.round(length / 20)));
  const points: Array<[number, number]> = [[x1, y1]];
  for (let index = 1; index < steps; index += 1) {
    const t = index / steps;
    const offset = (fxNoise(seed * 3.7 + index * 17.3) - .5) * 2 * jitter * (.35 + Math.sin(t * Math.PI) * .65);
    const along = (fxNoise(seed * 5.1 + index * 9.7) - .5) * length / steps * .55;
    points.push([x1 + deltaX * t + normalX * offset + deltaX / length * along, y1 + deltaY * t + normalY * offset + deltaY / length * along]);
  }
  points.push([x2, y2]);
  return points;
}
function strokeBolt(context: CanvasRenderingContext2D, points: Array<[number, number]>, layers: Array<[string, number]>) {
  for (const [color, lineWidth] of layers) {
    context.strokeStyle = color; context.lineWidth = lineWidth;
    context.beginPath(); context.moveTo(points[0][0], points[0][1]);
    for (let index = 1; index < points.length; index += 1) context.lineTo(points[index][0], points[index][1]);
    context.stroke();
  }
}
// 번개 줄기에서 갈라져 나가는 잔가지. 줄기의 마디 하나에서 비스듬히 짧게 뻗는다.
function strokeBoltBranches(context: CanvasRenderingContext2D, points: Array<[number, number]>, seed: number, count: number, reach: number) {
  if (points.length < 3) return;
  const first = points[0]; const last = points[points.length - 1];
  const heading = Math.atan2(last[1] - first[1], last[0] - first[0]);
  for (let branch = 0; branch < count; branch += 1) {
    const node = points[1 + Math.floor(fxNoise(seed + branch * 31.7) * (points.length - 2))];
    const side = fxNoise(seed + branch * 12.9) > .5 ? 1 : -1;
    const angle = heading + side * (.45 + fxNoise(seed + branch * 57.3) * .6);
    const length = reach * (.45 + fxNoise(seed + branch * 83.1) * .55);
    const twig = boltPoints(node[0], node[1], node[0] + Math.cos(angle) * length, node[1] + Math.sin(angle) * length, seed + branch * 19.3, length * .16);
    strokeBolt(context, twig, [["rgba(255,222,96,.38)", 5], ["rgba(255,250,214,.9)", 1.5]]);
  }
}

// 번개 체인 줄기: 푸른 빛 번짐, 노란 발광, 흰 심 세 겹에 잔가지가 갈라지고 0.045초마다 모양이 바뀌며 지직거린다.
// 맞은 자리에는 섬광과 퍼지는 고리, 튀는 불꽃이 보인다. 0.25초 동안 사라진다.
function drawLightningArc(context: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, age: number, seed: number) {
  const fade = Math.max(0, 1 - age / .25);
  const frame = Math.floor(age / .045);
  const shape = seed * 13.1 + frame * 101.3;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const points = boltPoints(x1, y1, x2, y2, shape, Math.min(24, 8 + length * .08));
  context.save(); context.lineCap = "round"; context.lineJoin = "round"; context.globalCompositeOperation = "lighter";
  context.globalAlpha = Math.min(1, fade * 1.35) * (frame % 2 === 0 ? 1 : .74);
  strokeBolt(context, points, [["rgba(96,156,255,.24)", 17], ["rgba(255,222,96,.5)", 8.5], ["rgba(255,246,196,.95)", 3.8], ["#ffffff", 1.7]]);
  strokeBoltBranches(context, points, shape, 3, Math.min(46, 18 + length * .18));
  drawGlow(context, x1, y1, 15, "255,236,140", .7);
  drawGlow(context, x2, y2, 30 + (1 - fade) * 10, "255,232,120", 1);
  drawGlow(context, x2, y2, 12, "255,255,255", 1);
  const spread = 1 - fade;
  context.strokeStyle = "rgba(255,244,190,.8)"; context.lineWidth = 1 + fade * 2;
  context.beginPath(); context.ellipse(x2, y2 + 2, 9 + spread * 22, (9 + spread * 22) * .62, 0, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = "rgba(255,252,224,.95)"; context.lineWidth = 1.7;
  for (let index = 0; index < 7; index += 1) {
    const angle = index / 7 * Math.PI * 2 + seed * 2.3; const from = 7 + spread * 13; const to = from + 5 + fxNoise(seed + index * 6.1) * 12;
    context.beginPath(); context.moveTo(x2 + Math.cos(angle) * from, y2 + Math.sin(angle) * from); context.lineTo(x2 + Math.cos(angle) * to, y2 + Math.sin(angle) * to); context.stroke();
  }
  context.restore();
}

// 낙뢰. 예고(0.4초): 발밑의 노란 점선 타원으로 바깥 고리가 조여 들고, 하늘에서 가느다란 선행 방전이 조금씩 내려오며 바닥에 잔불꽃이 튄다.
// 낙하(0.3초): 화면 위에서 대상까지 잔가지가 갈라진 굵은 번개 기둥이 지직거리고 기둥을 따라 빛이 번진다. 바닥에는 큰 섬광,
// 두 겹으로 퍼지는 고리, 땅을 타고 퍼지는 방전, 튀어 올랐다 떨어지는 불똥, 그을린 자국이 남는다.
function drawThunderbolt(context: CanvasRenderingContext2D, x: number, y: number, bolt: { age: number; struck: number; strikes: number; lastStrikeAt: number; splash: number; id: number; warnSeconds: number }, time: number) {
  const depth = .58;
  const skyX = x + 26 + (fxNoise(bolt.id * 3.3) - .5) * 60; const skyY = -40;
  context.save(); context.lineCap = "round"; context.lineJoin = "round";
  if (bolt.struck < bolt.strikes && bolt.lastStrikeAt < 0) {
    const charge = Math.max(0, Math.min(1, bolt.age / Math.max(.05, bolt.warnSeconds)));
    const pulse = .6 + Math.sin(time * 18) * .25;
    context.globalAlpha = Math.min(1, bolt.age / .1) * pulse; context.strokeStyle = "#ffe45a"; context.lineWidth = 2; context.setLineDash([6, 5]);
    context.beginPath(); context.ellipse(x, y + 4, bolt.splash * .7, bolt.splash * .45, 0, 0, Math.PI * 2); context.stroke();
    context.setLineDash([]);
    context.globalCompositeOperation = "lighter"; context.globalAlpha = 1;
    // 조여 드는 고리와 차오르는 빛.
    const ring = bolt.splash * (1.7 - charge);
    context.strokeStyle = `rgba(255,236,140,${.25 + charge * .6})`; context.lineWidth = 1.5 + charge * 2;
    context.beginPath(); context.ellipse(x, y + 4, ring, ring * depth, 0, 0, Math.PI * 2); context.stroke();
    drawGlow(context, x, y + 4, bolt.splash * (.7 + charge * .5), "255,228,90", .2 + charge * .4, .62);
    // 선행 방전: 하늘에서 대상 쪽으로 charge만큼만 내려온 가는 줄기. 0.05초마다 모양이 바뀐다.
    const leaderSeed = bolt.id * 7.7 + Math.floor(bolt.age / .05) * 41.9;
    const leader = boltPoints(skyX, skyY, skyX + (x - skyX) * charge, skyY + (y - skyY) * charge, leaderSeed, 18);
    context.globalAlpha = .45 + charge * .3;
    strokeBolt(context, leader, [["rgba(120,170,255,.2)", 7], ["rgba(255,244,190,.75)", 1.4]]);
    const tip = leader[leader.length - 1]; drawGlow(context, tip[0], tip[1], 12, "255,244,190", .8);
    // 바닥에서 튀는 잔불꽃.
    context.globalAlpha = 1; context.strokeStyle = `rgba(255,248,200,${.4 + charge * .5})`; context.lineWidth = 1.4;
    for (let index = 0; index < 5; index += 1) {
      const spark = Math.floor(bolt.age / .06) * 13.7 + index * 5.3 + bolt.id;
      const angle = fxNoise(spark) * Math.PI * 2; const reach = bolt.splash * (.25 + fxNoise(spark + 1.9) * .5); const lengthOfSpark = 4 + fxNoise(spark + 3.1) * 7;
      const sparkX = x + Math.cos(angle) * reach; const sparkY = y + 4 + Math.sin(angle) * reach * depth;
      context.beginPath(); context.moveTo(sparkX, sparkY); context.lineTo(sparkX + (fxNoise(spark + 4.4) - .5) * 6, sparkY - lengthOfSpark); context.stroke();
    }
    context.globalCompositeOperation = "source-over";
  }
  const sinceStrike = bolt.lastStrikeAt >= 0 ? bolt.age - bolt.lastStrikeAt : -1;
  if (sinceStrike >= 0 && sinceStrike < .3) {
    const fade = 1 - sinceStrike / .3; const spread = 1 - fade;
    const frame = Math.floor(sinceStrike / .05);
    const shape = bolt.id * 7.7 + bolt.struck * 53.9 + frame * 101.3;
    // 그을린 자국(밝은 효과 밑에 깔린다).
    context.globalAlpha = .5 * Math.min(1, fade * 1.6); context.fillStyle = "#1d1410";
    context.beginPath(); context.ellipse(x, y + 5, bolt.splash * .62, bolt.splash * .62 * depth, 0, 0, Math.PI * 2); context.fill();
    context.globalCompositeOperation = "lighter";
    const flash = Math.max(0, 1 - sinceStrike / .09);
    if (flash > 0) drawGlow(context, x, y, bolt.splash * 4.2, "255,246,200", flash * .5);
    const points = boltPoints(skyX, skyY, x, y, shape, 28);
    context.globalAlpha = Math.min(1, fade * 1.5) * (frame % 2 === 0 ? 1 : .76);
    // 기둥을 따라 번지는 빛.
    for (let index = 1; index < points.length; index += 2) drawGlow(context, points[index][0], points[index][1], 46, "140,180,255", .22);
    strokeBolt(context, points, [["rgba(96,156,255,.22)", 34 + flash * 14], ["rgba(255,222,96,.5)", 17 + flash * 8], ["rgba(255,246,196,.95)", 7.5 + flash * 4], ["#ffffff", 3 + flash * 2]]);
    strokeBoltBranches(context, points, shape, 5, 84);
    // 곁줄기: 본줄기 옆으로 가늘게 한 가닥 더.
    strokeBolt(context, boltPoints(skyX - 22, skyY, x, y, shape + 17.7, 40), [["rgba(255,222,96,.3)", 5], ["rgba(255,250,214,.8)", 1.4]]);
    drawGlow(context, x, y + 2, bolt.splash * (1.5 + spread * .7), "255,232,120", 1, .66);
    drawGlow(context, x, y, bolt.splash * .75, "255,255,255", 1, .8);
    // 땅을 타고 퍼지는 방전.
    for (let index = 0; index < 5; index += 1) {
      const angle = index / 5 * Math.PI * 2 + fxNoise(shape + index * 9.1) * 1.1;
      const reach = bolt.splash * (.7 + fxNoise(shape + index * 4.3) * .8) * (.5 + spread * .5);
      strokeBolt(context, boltPoints(x, y + 4, x + Math.cos(angle) * reach, y + 4 + Math.sin(angle) * reach * depth, shape + index * 23.1, 7), [["rgba(255,222,96,.4)", 4.5], ["rgba(255,252,224,.95)", 1.5]]);
    }
    context.globalAlpha = Math.min(1, fade * 1.5);
    for (const [scale, widthOfRing] of [[.4 + spread * .85, 1.5 + fade * 3.5], [.25 + spread * 1.25, 1 + fade * 1.5]] as Array<[number, number]>) {
      context.strokeStyle = "rgba(255,244,190,.85)"; context.lineWidth = widthOfRing;
      context.beginPath(); context.ellipse(x, y + 4, bolt.splash * scale, bolt.splash * depth * scale, 0, 0, Math.PI * 2); context.stroke();
    }
    // 튀어 올랐다 떨어지는 불똥.
    for (let index = 0; index < 10; index += 1) {
      const angle = index / 10 * Math.PI * 2 + bolt.id * 1.7 + bolt.struck; const speed = 90 + fxNoise(bolt.id + index * 6.1 + bolt.struck) * 110;
      const sparkX = x + Math.cos(angle) * speed * sinceStrike;
      const sparkY = y + 4 + Math.sin(angle) * speed * sinceStrike * depth - (150 + fxNoise(bolt.id + index * 2.7) * 90) * sinceStrike + 520 * sinceStrike * sinceStrike;
      context.fillStyle = `rgba(255,248,200,${fade})`;
      context.beginPath(); context.arc(sparkX, sparkY, 1 + fade * 1.8, 0, Math.PI * 2); context.fill();
    }
  }
  context.restore();
}

// 감전 표시: 생물 머리 위에 노란 번개 모양 하나가 0.3초 동안 깜빡인다.
function drawShockMark(context: CanvasRenderingContext2D, x: number, y: number, size: number, time: number) {
  context.save(); context.globalAlpha = Math.sin(time * 40) > -.3 ? .95 : .4;
  context.strokeStyle = "#ffe45a"; context.lineWidth = 2; context.lineJoin = "round";
  const top = y - size - 12;
  context.beginPath(); context.moveTo(x + 3, top); context.lineTo(x - 2, top + 6); context.lineTo(x + 2, top + 6); context.lineTo(x - 3, top + 13); context.stroke();
  context.restore();
}

// 번개 체인 발동 제스처: 채집꾼은 첫 대상 쪽으로 한 손을 0.25초 동안 뻗고, 루미는 몸 둘레 노란 발광만.
function drawLightningCast(context: CanvasRenderingContext2D, x: number, y: number, angle: number, age: number, lumi: boolean) {
  const fade = 1 - age / .25;
  context.save();
  context.globalAlpha = fade * .8; context.strokeStyle = "rgba(255,228,90,.9)"; context.lineWidth = 3;
  context.beginPath(); context.arc(x, y, 24 + (1 - fade) * 6, 0, Math.PI * 2); context.stroke();
  if (!lumi) {
    context.globalAlpha = 1;
    context.strokeStyle = "#8a5a3b"; context.lineWidth = 4; context.lineCap = "round";
    context.beginPath(); context.moveTo(x, y - 4); context.lineTo(x + Math.cos(angle) * 16, y - 4 + Math.sin(angle) * 16); context.stroke();
    context.fillStyle = "#e9b48c"; context.strokeStyle = "#8a5a3b"; context.lineWidth = 1.5;
    context.beginPath(); context.arc(x + Math.cos(angle) * 18, y - 4 + Math.sin(angle) * 18, 4.5, 0, Math.PI * 2); context.fill(); context.stroke();
  }
  context.restore();
}

// 밀려나는 생물의 바람 자국: 날아가는 방향 뒤쪽으로 생물 크기에 맞춘 흰·주황 속도선 3줄과 옅은 잔상.
// 남은 밀림 거리가 길수록(막 밀리기 시작) 선이 길고, 멈춰 갈수록 짧아진다.
function drawKnockbackWind(context: CanvasRenderingContext2D, x: number, y: number, size: number, remainingX: number, remainingY: number, life: number, seed: number) {
  const remaining = Math.hypot(remainingX, remainingY);
  if (remaining < 1) return;
  const backX = -remainingX / remaining; const backY = -remainingY / remaining;
  const sideX = -backY; const sideY = backX;
  const strength = Math.min(1, remaining / 120) * Math.min(1, life / .25 + .2);
  const length = size * (1.6 + 2.2 * strength);
  context.save(); context.lineCap = "round";
  context.globalAlpha = .18 * strength; context.fillStyle = "#fff1d6";
  context.beginPath(); context.arc(x + backX * size * .9, y + backY * size * .9, size * .85, 0, Math.PI * 2); context.fill();
  for (let index = -1; index <= 1; index += 1) {
    const offset = index * size * .55;
    const wobble = Math.sin(seed * 7 + index * 2.1) * size * .15;
    const startX = x + sideX * offset + backX * (size * .6 + Math.abs(index) * size * .2);
    const startY = y + sideY * offset + backY * (size * .6 + Math.abs(index) * size * .2);
    context.globalAlpha = strength * (index === 0 ? .9 : .65);
    context.strokeStyle = index === 0 ? "#ffffff" : "#ffd6a0"; context.lineWidth = index === 0 ? Math.max(2, size * .16) : Math.max(1.5, size * .11);
    context.beginPath(); context.moveTo(startX, startY); context.lineTo(startX + backX * length + sideX * wobble, startY + backY * length + sideY * wobble); context.stroke();
  }
  context.restore();
}

// 뻘권 충전 불씨: 바라보는 쪽 주먹 자리에 작은 불씨가 충전될수록 커지고 붉어진다. 준비되면 불꽃 혀가 일렁이고 불씨가 튄다.
// 루미는 몸 옆에 주황 발광으로 같은 정보를 준다. 진동·소리 없음.
function drawSmashEmber(context: CanvasRenderingContext2D, x: number, y: number, facing: number, fill: number, ready: boolean, time: number, lumi: boolean) {
  const direction = Math.cos(facing) < 0 ? -1 : 1;
  const flicker = Math.sin(time * 26) * .5 + .5;
  const handX = x + direction * (lumi ? 22 : 15); const handY = y + (lumi ? -2 : 3);
  context.save();
  const radius = (3 + 4 * fill) * (ready ? 1 + flicker * .3 : 1);
  const glow = context.createRadialGradient(handX, handY, 0, handX, handY, radius * 2.2);
  glow.addColorStop(0, ready ? "rgba(255,240,160,.95)" : `rgba(255,${Math.round(120 + 60 * fill)},60,${.25 + .5 * fill})`);
  glow.addColorStop(1, "rgba(255,70,30,0)");
  context.globalAlpha = .35 + .65 * fill;
  context.fillStyle = glow;
  context.beginPath(); context.arc(handX, handY, radius * 2.2, 0, Math.PI * 2); context.fill();
  if (ready) {
    context.fillStyle = "#ff9a3c"; context.globalAlpha = .9;
    for (let tongue = -1; tongue <= 1; tongue += 1) {
      const lengthScale = 6 + flicker * 5 + Math.abs(tongue) * -2;
      context.beginPath();
      context.moveTo(handX - 3, handY + tongue * 2); context.quadraticCurveTo(handX + tongue * 3, handY - lengthScale, handX + 3, handY + tongue * 2); context.closePath(); context.fill();
    }
    context.fillStyle = "#ffd58a";
    for (let ember = 0; ember < 2; ember += 1) {
      const phase = (time * 1.6 + ember * .5) % 1;
      context.globalAlpha = .9 * (1 - phase);
      context.beginPath(); context.arc(handX + Math.sin(time * 9 + ember * 2) * 4, handY - 6 - phase * 14, 1.6, 0, Math.PI * 2); context.fill();
    }
  }
  context.restore();
}

// 사망 연출의 쓰러지는 자세. 첫 1초 동안 바라보던 반대쪽으로 90°까지 기울고(처음엔 빠르게, 끝은 천천히) 6px 가라앉는다.
// 1초가 지나면 그 자세로 멈춘다. 진동·화면 흔들림 없음.
function deathFallPose(deathClock: number, facing: number) {
  const progress = Math.min(1, Math.max(0, deathClock) / DEATH_FALL_SECONDS);
  const eased = 1 - (1 - progress) * (1 - progress);
  const side = Math.cos(facing) < 0 ? 1 : -1;
  return { rotate: side * eased * Math.PI / 2, sink: eased * 6 };
}

// 둔화·빙결 표시: 하늘색 테두리와 얼음 결정 2개. 빙결은 결정이 크고 테두리가 두껍다. 만료 0.3초 전부터 깜빡인다.
function drawFrostMark(context: CanvasRenderingContext2D, x: number, y: number, size: number, frozen: boolean, remaining: number, time: number) {
  const blink = remaining < .3 ? (Math.sin(time * 30) > 0 ? 1 : .35) : 1;
  context.save(); context.translate(x, y); context.globalAlpha = blink * (frozen ? .95 : .75);
  context.strokeStyle = frozen ? "#e8f7ff" : "#9fd8ff"; context.lineWidth = frozen ? 3 : 1.5;
  context.beginPath(); context.arc(0, 0, size + 5, 0, Math.PI * 2); context.stroke();
  context.strokeStyle = "#ffffff"; context.lineWidth = 1.5;
  const crystal = frozen ? 7 : 4;
  for (const [cx, cy] of [[-size * .6, -size - 4], [size * .6, -size - 2]]) {
    for (let index = 0; index < 3; index += 1) {
      const angle = index * Math.PI / 3;
      context.beginPath(); context.moveTo(cx - Math.cos(angle) * crystal, cy - Math.sin(angle) * crystal); context.lineTo(cx + Math.cos(angle) * crystal, cy + Math.sin(angle) * crystal); context.stroke();
    }
  }
  context.restore();
}

// 빙결 파동 발동 제스처: 채집꾼은 양손을 가슴 앞에 모았다 0.3초에 걸쳐 펴고, 루미는 몸 둘레 하늘색 발광만.
function drawFrostCast(context: CanvasRenderingContext2D, x: number, y: number, age: number, lumi: boolean) {
  const spread = Math.sin(Math.min(1, age / .3) * Math.PI / 2);
  context.save();
  context.globalAlpha = 1 - spread * .6;
  context.strokeStyle = "rgba(159,216,255,.8)"; context.lineWidth = 3;
  context.beginPath(); context.arc(x, y, 26 + spread * 10, 0, Math.PI * 2); context.stroke();
  if (!lumi) {
    context.globalAlpha = 1;
    context.fillStyle = "#e9b48c"; context.strokeStyle = "#8a5a3b"; context.lineWidth = 1.5;
    for (const side of [-1, 1]) {
      context.beginPath(); context.arc(x + side * (4 + spread * 18), y - 4 - spread * 6, 5, 0, Math.PI * 2); context.fill(); context.stroke();
    }
  }
  context.restore();
}

// 뻘권 시간 배분(총 1.1초): 준비 0.08초 → 내지르기 0.12초(빠르게 꽂는다) → 팔 뻗은 채 충격 0.6초 → 복귀 0.3초.
// 내지르기는 빠르고, 팔을 뻗은 채 머무는 시간은 길게 둬 밀려 날아가는 모습을 따라갈 수 있게 한다.
// progress(0~1)를 초 단위 단계로 바꾼다.
const SMASH_EFFECT_SECONDS = 1.1;
const SMASH_PREP_END = .08;
const SMASH_STRIKE_END = .2;
const SMASH_IMPACT_END = .8;
function smashPhases(progress: number) {
  const t = Math.max(0, Math.min(1, progress)) * SMASH_EFFECT_SECONDS;
  const ease = (value: number) => Math.sin(Math.max(0, Math.min(1, value)) * Math.PI / 2);
  const prep = t < SMASH_PREP_END ? t / SMASH_PREP_END : 0;
  const extend = t < SMASH_PREP_END ? 0 : t < SMASH_STRIKE_END ? ease((t - SMASH_PREP_END) / (SMASH_STRIKE_END - SMASH_PREP_END)) : t < SMASH_IMPACT_END ? 1 : 1 - ease((t - SMASH_IMPACT_END) / (SMASH_EFFECT_SECONDS - SMASH_IMPACT_END));
  const impact = t < SMASH_STRIKE_END ? 0 : Math.min(1, (t - SMASH_STRIKE_END) / (SMASH_IMPACT_END - SMASH_STRIKE_END));
  const striking = t >= SMASH_PREP_END && t < SMASH_STRIKE_END;
  return { t, prep, extend, impact, striking };
}

// 뻘권 불주먹 연출. 주먹을 불길이 감싸고(노랑 심·주황 불꽃·붉은 테두리), 내지르는 동안 뒤로 불꼬리가 길게 남으며,
// 충격 순간 주먹 끝에서 주황 반원 화염 충격파가 통로 폭까지 터지고 불씨가 흩어진다. 팔·주먹은 충격파 위에 그려 가려지지 않는다.
// 루미는 팔 없이 화염 충격파·불씨·속도선만 보인다. 몸통은 움직이지 않는다.
function drawSmashCast(context: CanvasRenderingContext2D, x: number, y: number, angle: number, progress: number, length: number, width: number, lumi: boolean, time = 0) {
  const { prep, extend, impact, striking } = smashPhases(progress);
  const reachMax = 44;
  const reach = 10 + (reachMax - 10) * extend;
  const fistX = reach + 3;
  const flicker = Math.sin(time * 42) * .5 + .5;
  context.save();
  context.translate(x, y); context.rotate(angle);
  // 충격: 화염 반원 충격파 + 바깥 붉은 테두리 + 불씨 8개 + 주황 속도선.
  if (impact > 0 && impact < 1) {
    const fade = 1 - impact;
    const radius = 12 + (width / 2 - 12) * Math.sin(impact * Math.PI / 2);
    const originX = 10 + (reachMax - 10) + 6;
    const blast = context.createRadialGradient(originX, 0, 2, originX, 0, Math.max(3, radius));
    blast.addColorStop(0, "rgba(255,244,170,.9)"); blast.addColorStop(.45, "rgba(255,154,60,.7)"); blast.addColorStop(1, "rgba(255,70,30,0)");
    context.globalAlpha = fade;
    context.fillStyle = blast;
    context.beginPath(); context.arc(originX, 0, radius, -Math.PI / 2, Math.PI / 2); context.closePath(); context.fill();
    context.strokeStyle = "#ff5a2a"; context.lineWidth = 4;
    context.beginPath(); context.arc(originX, 0, radius, -Math.PI / 2.1, Math.PI / 2.1); context.stroke();
    context.strokeStyle = "#ffe08a"; context.lineWidth = 2;
    context.beginPath(); context.arc(originX, 0, Math.max(4, radius - 8), -Math.PI / 2.4, Math.PI / 2.4); context.stroke();
    context.fillStyle = "#ffb15c";
    for (let ember = 0; ember < 8; ember += 1) {
      const emberAngle = (ember / 8 - .5) * Math.PI * 1.1;
      const travel = radius * (1.05 + (ember % 3) * .12);
      context.globalAlpha = fade * .9;
      context.beginPath(); context.arc(originX + Math.cos(emberAngle) * travel, Math.sin(emberAngle) * travel, 2.5 + (ember % 2), 0, Math.PI * 2); context.fill();
    }
    // 통로 전체를 가로지르던 큰 속도선은 뺐다. 바람 자국은 밀려나는 생물마다 제 크기에 맞춰 따로 그린다(drawKnockbackWind).
  }
  context.globalAlpha = 1;
  if (lumi) {
    context.restore();
    return;
  }
  // 준비: 주먹을 몸 쪽으로 당기며 불이 붙기 시작한다(작은 불꽃). 내지르기·충격: 팔을 뻗고 주먹 뒤로 불꼬리가 남는다. 복귀: 팔을 거두며 불이 잦아든다.
  const shoulderX = -6 * prep;
  const flame = Math.max(prep * .5, extend);
  if (striking || extend >= 1) {
    const trail = striking ? extend : Math.max(0, 1 - impact * 1.6);
    if (trail > 0) {
      for (let index = -1; index <= 1; index += 1) {
        const tailLength = (46 - Math.abs(index) * 10) * trail;
        const tailY = -2 + index * 7;
        const tail = context.createLinearGradient(fistX - 6, tailY, fistX - 6 - tailLength, tailY);
        tail.addColorStop(0, "rgba(255,230,120,.95)"); tail.addColorStop(.5, "rgba(255,140,50,.8)"); tail.addColorStop(1, "rgba(255,70,30,0)");
        context.strokeStyle = tail; context.lineWidth = index === 0 ? 7 : 4; context.lineCap = "round";
        context.globalAlpha = trail;
        context.beginPath(); context.moveTo(fistX - 6, tailY); context.quadraticCurveTo(fistX - 6 - tailLength * .5, tailY + index * 5 * flicker, fistX - 6 - tailLength, tailY + index * 9); context.stroke();
      }
      context.globalAlpha = 1;
    }
  }
  context.strokeStyle = "rgba(28,23,20,.35)"; context.lineWidth = 10; context.lineCap = "round";
  context.beginPath(); context.moveTo(shoulderX, -2); context.lineTo(reach, -2); context.stroke();
  context.strokeStyle = "#f0c9a5"; context.lineWidth = 7;
  context.beginPath(); context.moveTo(shoulderX, -2); context.lineTo(reach, -2); context.stroke();
  // 불주먹: 바깥 발광 → 불꽃 혀 3개 → 주먹 → 노란 심.
  if (flame > 0) {
    const glow = context.createRadialGradient(fistX, -2, 3, fistX, -2, 16 + flicker * 3);
    glow.addColorStop(0, "rgba(255,240,160,.9)"); glow.addColorStop(.5, "rgba(255,150,50,.6)"); glow.addColorStop(1, "rgba(255,70,30,0)");
    context.globalAlpha = flame;
    context.fillStyle = glow;
    context.beginPath(); context.arc(fistX, -2, 16 + flicker * 3, 0, Math.PI * 2); context.fill();
    context.fillStyle = "#ff9a3c";
    for (let tongue = -1; tongue <= 1; tongue += 1) {
      const baseY = -2 + tongue * 5;
      const lengthScale = (10 + flicker * 5) * flame;
      context.beginPath();
      context.moveTo(fistX - 4, baseY - 4); context.quadraticCurveTo(fistX - 10 - lengthScale, baseY + tongue * 3, fistX - 4, baseY + 4); context.closePath(); context.fill();
    }
    context.globalAlpha = 1;
  }
  context.fillStyle = flame > .5 ? "#ffd58a" : "#e9b48c"; context.strokeStyle = flame > .5 ? "#ff5a2a" : "#8a5a3b"; context.lineWidth = 2;
  context.beginPath(); context.arc(fistX, -2, 8, 0, Math.PI * 2); context.fill(); context.stroke();
  context.strokeStyle = flame > .5 ? "rgba(255,90,42,.9)" : "rgba(138,90,59,.8)"; context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(fistX - 3, -6); context.lineTo(fistX - 3, 2); context.stroke();
  if (flame > .5) { context.fillStyle = "rgba(255,250,200,.9)"; context.beginPath(); context.arc(fistX + 2, -4, 2.5, 0, Math.PI * 2); context.fill(); }
  context.restore();
}

// 건곤대나이 발동 연출. 채집꾼은 호미를 머리 위로 들었다가 내리찍고(0.3초), 그 순간
// 갯벌 물결 두 겹이 반경까지 퍼진다. 떠 있는 동안은 양팔을 받치듯 든다. 루미는 자세
// 대신 몸 둘레 발광으로 표현한다. progress는 0(발동)에서 1(착지)까지다.
function drawRockLiftCast(context: CanvasRenderingContext2D, x: number, y: number, progress: number, radius: number, lumi: boolean) {
  const strikeProgress = Math.min(1, progress / .28);
  context.save();
  // 물결: 내리찍은 뒤 0.25초 동안 두 겹이 퍼지고 서서히 사라진다.
  const rippleProgress = Math.max(0, Math.min(1, (progress - .22) / .3));
  if (rippleProgress > 0 && rippleProgress < 1) {
    for (let ring = 0; ring < 2; ring += 1) {
      const ringProgress = Math.max(0, Math.min(1, rippleProgress - ring * .18));
      if (ringProgress <= 0) continue;
      context.globalAlpha = (1 - ringProgress) * .7;
      context.strokeStyle = "#8be0d6"; context.lineWidth = 3 - ring;
      context.beginPath(); context.ellipse(x, y + 10, radius * ringProgress, radius * ringProgress * .62, 0, 0, Math.PI * 2); context.stroke();
    }
  }
  context.globalAlpha = 1;
  if (lumi) {
    context.strokeStyle = "rgba(139,224,214,.75)"; context.lineWidth = 3;
    context.beginPath(); context.arc(x, y, 30 + Math.sin(progress * Math.PI * 6) * 2, 0, Math.PI * 2); context.stroke();
    context.restore();
    return;
  }
  if (strikeProgress < 1) {
    // 호미를 들어 올렸다가 내리찍는다.
    const swing = Math.sin(strikeProgress * Math.PI);
    context.translate(x + 10, y - 2); context.rotate(-2.2 + swing * .9 + strikeProgress * 2.6);
    context.strokeStyle = "rgba(28,23,20,.4)"; context.lineWidth = 8; context.lineCap = "round";
    context.beginPath(); context.moveTo(0, 0); context.lineTo(26, 0); context.stroke();
    context.strokeStyle = "#8a5a2b"; context.lineWidth = 4;
    context.beginPath(); context.moveTo(0, 0); context.lineTo(26, 0); context.stroke();
    context.fillStyle = "#c3ccd1"; context.strokeStyle = "#4b5a62"; context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(24, -3); context.lineTo(40, -7); context.lineTo(39, 4); context.lineTo(24, 3); context.closePath(); context.fill(); context.stroke();
  } else {
    // 떠 있는 동안 양팔을 받치듯 든다.
    context.strokeStyle = "#f0c9a5"; context.lineWidth = 4; context.lineCap = "round";
    const lift = Math.sin(Math.min(1, (progress - .28) / .2) * Math.PI / 2) * 10;
    context.beginPath(); context.moveTo(x - 11, y + 2); context.lineTo(x - 20, y - 6 - lift); context.stroke();
    context.beginPath(); context.moveTo(x + 11, y + 2); context.lineTo(x + 20, y - 6 - lift); context.stroke();
    context.fillStyle = "rgba(139,224,214,.35)";
    context.beginPath(); context.arc(x - 21, y - 8 - lift, 4, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(x + 21, y - 8 - lift, 4, 0, Math.PI * 2); context.fill();
  }
  context.restore();
}

function drawClamDigging(context: CanvasRenderingContext2D, origin: Point, target: Point, progress: number) {
  const angle = Math.atan2(target.y - origin.y, target.x - origin.x);
  const strike = Math.sin((progress * 4 % 1) * Math.PI);
  // Keep the hoe close to the gatherer: a short grip and an immediately
  // visible hoe head read more naturally than a long pole across the field.
  const gripLength = 24;
  const headX = gripLength + 3;
  context.save(); context.translate(origin.x, origin.y); context.rotate(angle - .85 + strike * 1.15);
  context.strokeStyle = "rgba(28,23,20,.35)"; context.lineWidth = 8; context.lineCap = "round";
  context.beginPath(); context.moveTo(8, 6); context.lineTo(gripLength, 6); context.stroke();
  context.strokeStyle = "#d7b270"; context.lineWidth = 5;
  context.beginPath(); context.moveTo(8, 0); context.lineTo(gripLength, 0); context.stroke();
  context.strokeStyle = "#64706c"; context.lineWidth = 7;
  context.beginPath(); context.moveTo(headX, -10); context.lineTo(headX + 8, 9); context.stroke();
  context.restore();
}

function drawExperiencePickup(context: CanvasRenderingContext2D, pickup: Pickup, elapsed: number) {
  const pulse = 1 + Math.sin(elapsed * 7 + pickup.id) * .12;
  const drawDiamond = (radius: number, fill: string, stroke: string, lineWidth = 1.5) => {
    context.fillStyle = fill;
    context.beginPath(); context.moveTo(0, -radius); context.lineTo(radius * .8, 0); context.lineTo(0, radius); context.lineTo(-radius * .8, 0); context.closePath(); context.fill();
    context.strokeStyle = stroke; context.lineWidth = lineWidth; context.stroke();
  };
  const drawDot = (x: number, y: number, radius = 3.25) => {
    context.beginPath(); context.arc(x, y, radius, 0, Math.PI * 2); context.fill();
    context.strokeStyle = "#e7fff4"; context.lineWidth = 1; context.stroke();
  };

  context.save(); context.scale(pulse, pulse);
  if (pickup.xp <= 5) {
    context.fillStyle = "#74e2bd";
    if (pickup.xp === 1) drawDot(0, 0);
    else if (pickup.xp === 2) { drawDot(0, -4); drawDot(0, 4); }
    else if (pickup.xp === 3) { drawDot(0, -5); drawDot(-4, 3); drawDot(4, 3); }
    else if (pickup.xp === 4) { drawDot(-4, -4); drawDot(4, -4); drawDot(-4, 4); drawDot(4, 4); }
    else { drawDot(0, 0, 5.25); }
  } else if (pickup.xp <= 10) {
    drawDiamond(8, "#74e2bd", "#e7fff4");
  } else if (pickup.xp <= 20) {
    context.fillStyle = "rgba(123,255,220,.2)"; context.beginPath(); context.arc(0, 0, 18, 0, Math.PI * 2); context.fill();
    drawDiamond(11, "#81f0ce", "#f0fff9", 1.7);
  } else if (pickup.xp <= 30) {
    context.fillStyle = "rgba(69,242,229,.19)"; context.beginPath(); context.arc(0, 0, 24, 0, Math.PI * 2); context.fill();
    drawDiamond(15, "#44cfc4", "#e6fffa", 2);
    context.fillStyle = "rgba(219,255,251,.7)"; context.beginPath(); context.moveTo(0, -10); context.lineTo(5, 0); context.lineTo(0, 5); context.closePath(); context.fill();
  } else {
    const glint = .45 + .55 * Math.max(0, Math.sin(elapsed * 12 + pickup.id));
    context.fillStyle = "rgba(248,213,111,.2)"; context.beginPath(); context.arc(0, 0, 29, 0, Math.PI * 2); context.fill();
    drawDiamond(20, "#27b9bd", "#fff7c7", 2.5);
    context.fillStyle = "rgba(213,255,252,.78)"; context.beginPath(); context.moveTo(0, -14); context.lineTo(7, -1); context.lineTo(0, 8); context.lineTo(-7, -1); context.closePath(); context.fill();
    context.fillStyle = `rgba(255,221,119,${glint})`;
    for (const [x, y] of [[-19, -12], [20, 7], [5, -24]]) { context.beginPath(); context.arc(x, y, 2.2, 0, Math.PI * 2); context.fill(); }
  }
  context.restore();
}

function drawRotatingTongs(context: CanvasRenderingContext2D, x: number, y: number, angle: number, reach: number) {
  context.save(); context.translate(x, y); context.rotate(angle);
  context.strokeStyle = "rgba(30,24,20,.28)"; context.lineWidth = 9; context.lineCap = "round";
  context.beginPath(); context.moveTo(18, 5); context.lineTo(reach - 7, 5); context.stroke();
  context.strokeStyle = "#d9c6a0"; context.lineWidth = 5;
  context.beginPath(); context.moveTo(17, 0); context.lineTo(reach - 8, 0); context.stroke();
  context.strokeStyle = "#f4e6c5"; context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(18, -1.5); context.lineTo(reach - 11, -1.5); context.stroke();
  context.strokeStyle = "#cf7449"; context.lineWidth = 5;
  context.beginPath(); context.moveTo(reach - 13, 0); context.quadraticCurveTo(reach + 4, -16, reach + 13, -8); context.stroke();
  context.beginPath(); context.moveTo(reach - 13, 0); context.quadraticCurveTo(reach + 4, 16, reach + 13, 8); context.stroke();
  context.fillStyle = "#ffe0a6"; context.beginPath(); context.arc(reach, 0, 7, 0, Math.PI * 2); context.fill();
  context.restore();
}

function distanceToSegment(point: Point, start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const ratio = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + dx * ratio), point.y - (start.y + dy * ratio));
}

function isInsideDipNetArea(creature: Point & { size: number }, netSlam: NetSlamEffect) {
  const dx = creature.x - netSlam.x;
  const dy = creature.y - netSlam.y;
  const forward = dx * Math.cos(netSlam.angle) + dy * Math.sin(netSlam.angle);
  const lateral = -dx * Math.sin(netSlam.angle) + dy * Math.cos(netSlam.angle);
  const halfWidth = netSlam.radius + creature.size;
  const depth = netSlam.headDepth + creature.size;
  if (halfWidth <= 0 || depth <= 0) return false;
  return (lateral * lateral) / (halfWidth * halfWidth) + (forward * forward) / (depth * depth) <= 1;
}

function drawHarpoonSprite(context: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.lineCap = "round";
  context.strokeStyle = "rgba(28,22,18,.4)";
  context.lineWidth = 8;
  context.beginPath(); context.moveTo(-30, 5); context.lineTo(13, 5); context.stroke();
  context.strokeStyle = "#85552f";
  context.lineWidth = 6;
  context.beginPath(); context.moveTo(-31, 0); context.lineTo(12, 0); context.stroke();
  context.strokeStyle = "#d0a066";
  context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(-28, -1.8); context.lineTo(11, -1.8); context.stroke();
  context.strokeStyle = "#aeb3ae";
  context.lineWidth = 4;
  context.beginPath(); context.moveTo(9, 0); context.lineTo(27, 0); context.stroke();
  context.fillStyle = "#e5e8df";
  context.beginPath(); context.moveTo(35, 0); context.lineTo(22, -6); context.lineTo(22, 6); context.closePath(); context.fill();
  context.fillStyle = "#5d3824";
  roundedRect(context, -35, -7, 12, 14, 4); context.fill();
  context.restore();
}

function drawRockHookBar(context: CanvasRenderingContext2D, origin: Point, target: Point, effect: RockFlipEffect) {
  const progress = 1 - effect.life / effect.maxLife;
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const extend = progress < .48 ? Math.min(1, progress / .48) : progress < .7 ? 1 : Math.max(0, 1 - (progress - .7) / .3);
  const eased = 1 - (1 - extend) ** 3;
  const behind = -30;
  const visibleLength = behind + (distance - behind) * eased;
  const impact = progress >= .42 && progress <= .72 ? Math.sin((progress - .42) / .3 * Math.PI) : 0;

  context.save();
  context.translate(origin.x, origin.y);
  context.rotate(angle - impact * .18);
  context.globalAlpha = Math.min(1, progress * 8, (1 - progress) * 7);
  context.lineCap = "round";
  context.strokeStyle = "rgba(28,22,18,.38)";
  context.lineWidth = 8;
  context.beginPath(); context.moveTo(-17, 5); context.lineTo(visibleLength, 5); context.stroke();
  context.strokeStyle = "#666b67";
  context.lineWidth = 6;
  context.beginPath(); context.moveTo(-18, 0); context.lineTo(visibleLength, 0); context.stroke();
  context.strokeStyle = "#c9d0c8";
  context.lineWidth = 1.7;
  context.beginPath(); context.moveTo(-15, -2); context.lineTo(visibleLength - 1, -2); context.stroke();
  context.strokeStyle = "#454b48";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(visibleLength - 1, 0);
  context.quadraticCurveTo(visibleLength + 13, 4, visibleLength + 8, 17);
  context.quadraticCurveTo(visibleLength + 4, 25, visibleLength - 5, 18);
  context.stroke();
  context.fillStyle = "#7b4e31";
  roundedRect(context, -24, -7, 18, 14, 5); context.fill();
  context.restore();

  if (progress > .42 && progress < .86) {
    const mudProgress = Math.min(1, (progress - .42) / .44);
    context.save();
    context.globalAlpha = Math.max(0, 1 - mudProgress);
    context.strokeStyle = "#c7a06d";
    context.lineWidth = 3;
    for (let chip = 0; chip < 6; chip += 1) {
      const chipAngle = -Math.PI * .92 + chip * .38;
      const chipDistance = 9 + mudProgress * (12 + chip * 3);
      context.beginPath();
      context.moveTo(target.x + Math.cos(chipAngle) * 5, target.y + Math.sin(chipAngle) * 5);
      context.quadraticCurveTo(target.x + Math.cos(chipAngle) * chipDistance, target.y - 8 - chip * 2, target.x + Math.cos(chipAngle) * (chipDistance + 7), target.y + Math.sin(chipAngle) * chipDistance);
      context.stroke();
    }
    context.restore();
  }
}

function drawDipNetSlam(context: CanvasRenderingContext2D, origin: Point, target: Point, effect: NetSlamEffect) {
  const progress = 1 - effect.life / effect.maxLife;
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const distance = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / distance;
  const uy = dy / distance;
  const px = -uy;
  const py = ux;
  const swingProgress = progress < .62 ? 1 - (1 - progress / .62) ** 3 : 1;
  const retract = progress < .82 ? 0 : Math.min(1, (progress - .82) / .18);
  const behindX = origin.x - ux * 34 - px * 18;
  const behindY = origin.y - uy * 34 - py * 18;
  const arc = Math.sin(swingProgress * Math.PI) * Math.min(58, distance * .22);
  const hoopX = behindX + (target.x - behindX) * swingProgress + px * arc;
  const hoopY = behindY + (target.y - behindY) * swingProgress + py * arc - Math.sin(swingProgress * Math.PI) * 18;
  const drawX = hoopX + (behindX - hoopX) * retract;
  const drawY = hoopY + (behindY - hoopY) * retract;
  const handleAngle = Math.atan2(drawY - origin.y, drawX - origin.x);
  const impact = progress >= .54 && progress <= .86;
  const fade = Math.min(1, progress * 8, (1 - progress) * 7);

  context.save();
  context.globalAlpha = fade;
  context.lineCap = "round";
  context.strokeStyle = "rgba(24,28,27,.36)";
  context.lineWidth = 10;
  context.beginPath(); context.moveTo(origin.x - ux * 18, origin.y - uy * 18 + 5); context.lineTo(drawX, drawY + 5); context.stroke();
  context.strokeStyle = "#594768";
  context.lineWidth = 6;
  context.beginPath(); context.moveTo(origin.x - ux * 20, origin.y - uy * 20); context.lineTo(drawX, drawY); context.stroke();
  context.strokeStyle = "#d8c8e8";
  context.lineWidth = 1.5;
  context.beginPath(); context.moveTo(origin.x - ux * 16, origin.y - uy * 16 - 2); context.lineTo(drawX, drawY - 2); context.stroke();
  context.fillStyle = "#8c5737";
  context.save(); context.translate(origin.x - ux * 18, origin.y - uy * 18); context.rotate(handleAngle); roundedRect(context, -8, -7, 24, 14, 5); context.fill(); context.restore();

  const hoopRadius = Math.max(16, effect.radius);
  const hoopDepth = Math.max(12, effect.headDepth);
  context.translate(drawX, drawY);
  context.rotate(handleAngle + Math.PI / 2);
  context.fillStyle = impact ? "rgba(164,105,193,.24)" : "rgba(164,105,193,.13)";
  context.strokeStyle = impact ? "#f8e7ff" : "#cda7df";
  context.lineWidth = impact ? 5 : 4;
  context.beginPath(); context.ellipse(0, 0, hoopRadius, hoopDepth * (impact ? 1 : .72), 0, 0, Math.PI * 2); context.fill(); context.stroke();
  context.strokeStyle = "rgba(241,220,251,.65)";
  context.lineWidth = 1.3;
  for (let line = -2; line <= 2; line += 1) {
    const offset = line * hoopRadius * .28;
    context.beginPath(); context.moveTo(-hoopRadius * .82, offset * .62); context.lineTo(hoopRadius * .82, -offset * .62); context.stroke();
    context.beginPath(); context.moveTo(offset, -hoopRadius * .48); context.lineTo(-offset, hoopRadius * .48); context.stroke();
  }
  context.restore();

  if (impact) {
    const impactProgress = Math.min(1, Math.max(0, (progress - .54) / .32));
    context.save();
    context.globalAlpha = (1 - impactProgress) * .78;
    context.fillStyle = "rgba(139,82,169,.16)";
    context.strokeStyle = "#d8b3eb";
    context.lineWidth = 3;
    context.save();
    context.translate(target.x, target.y);
    context.rotate(effect.angle + Math.PI / 2);
    context.beginPath(); context.ellipse(0, 0, effect.radius * (.82 + impactProgress * .18), effect.headDepth * (.82 + impactProgress * .18), 0, 0, Math.PI * 2); context.fill(); context.stroke();
    context.restore();
    for (let chip = 0; chip < 7; chip += 1) {
      const angle = chip / 7 * Math.PI * 2 + effect.id;
      const spread = Math.max(effect.radius, effect.headDepth) * (.5 + impactProgress * .46);
      context.fillStyle = "#b99a70";
      context.beginPath(); context.arc(target.x + Math.cos(angle) * spread, target.y + Math.sin(angle) * spread * .55, 2.5, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  }
}

export function MudflatSurvivorGame({ onExit }: ExitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runtimeRef = useRef<Runtime | null>(null);
  const campaignRef = useRef<Campaign | null>(null);
  const departureRef = useRef<HTMLElement | null>(null);
  const joystickRef = useRef({ pointerId: -1, originX: 0, originY: 0, x: 0, y: 0 });
  const pearlTapRef = useRef({ count: 0, lastTapAt: 0, pointerId: -1, startX: 0, startY: 0, startedAt: 0, candidate: false });
  const pearlCelebrationSequenceRef = useRef(0);
  const keysRef = useRef(new Set<string>());
  const sequenceRef = useRef(1);
  const lumiHoldTimerRef = useRef<number | null>(null);
  const defeatRetryRef = useRef<Campaign | null>(null);
  // 제목 화면 게 그림을 1.5초 안에 4번 연속 터치하면 /haeru-dev로 간다(숨은 진입, 화면 낭독기에는 노출하지 않음).
  const devEntryTapsRef = useRef<number[]>([]);
  const tapHeroCrab = () => {
    const result = registerDevEntryTap(devEntryTapsRef.current, Date.now());
    devEntryTapsRef.current = result.taps;
    if (result.triggered) window.location.assign("/haeru-dev");
  };
  const stageEntryRef = useRef<Campaign | null>(null);
  const dailyChallengeRef = useRef<MudflatDailyStart | null>(null);
  // 오늘의 갯벌 점수 페이스: 비교 상대(오늘 1위 귀환 기록)와, 이번 판에서 10초마다 찍은 내 점수.
  // 오늘의 갯벌은 이어하기 저장을 하지 않으므로 런타임 저장 형식에 넣지 않고 ref로만 둔다.
  const dailyRivalRef = useRef<MudflatDailyRival | null>(null);
  const dailyPaceRef = useRef<number[]>([]);
  // 같이 하기(시험판): 방 연결. 루프는 ref로 읽고, 화면(결과)은 state로 그린다. 오늘의 갯벌처럼 이어하기 저장을 하지 않는다.
  const coopRef = useRef<MudflatCoopSession | null>(null);
  const [coopSession, setCoopSession] = useState<MudflatCoopSession | null>(null);
  const [coopResult, setCoopResult] = useState<MudflatCoopResult | null>(null);
  const supervisorRef = useRef(false);
  const supervisorDecisionRef = useRef<SupervisorDecisionState>(createSupervisorDecisionState());
  const supervisorLastDamageRef = useRef("피해 누적");
  const supervisorLogRef = useRef<ReturnType<typeof createMudflatSupervisorLog> | null>(null);
  const defeatArtPreloadRef = useRef<HTMLImageElement | null>(null);
  const screenRef = useRef<Screen>("setup");
  const exitOpenRef = useRef(false);
  const coopReleaseRef = useRef<() => void>(() => {});
  const mudflatBackGuardRef = useRef(false);
  const [screen, setScreen] = useState<Screen>("setup");
  const [mode, setMode] = useState<GameMode>("normal");
  const [characterId, setCharacterId] = useState(defaultCharacterId("normal"));
  const [hud, setHud] = useState<Hud>(emptyHud);
  const [choices, setChoicesState] = useState<UpgradeChoice[]>([]);
  const choicesRef = useRef<UpgradeChoice[]>([]);
  // 활성 슬롯이 가득 찬 채 고른 새 기술. 보관할 기술을 고를 때까지 적용을 미룬다.
  const [swapIncomingId, setSwapIncomingId] = useState<string | null>(null);
  // 정비 화면에서 활성 6개가 가득 찬 채 새 기술을 사려 할 때, 코인을 쓰기 전에 넣을 자리를 묻는 대상.
  const [campSwapIncomingId, setCampSwapIncomingId] = useState<string | null>(null);
  const setChoices = useCallback((next: UpgradeChoice[]) => { choicesRef.current = next; setChoicesState(next); if (!next.length) setSwapIncomingId(null); }, []);
  const [savedRun, setSavedRun] = useState<SavedRun | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const exitOriginRef = useRef<Screen>("running");
  const [saveError, setSaveError] = useState("");
  const [runId, setRunId] = useState(0);
  const [best, setBest] = useState(0);
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [savedCampaign, setSavedCampaign] = useState<Campaign | null>(null);
  const [departureSpace, setDepartureSpace] = useState(220);
  const [departureCollapsed, setDepartureCollapsed] = useState(true);
  const [highestUnlockedStage, setHighestUnlockedStage] = useState(1);
  const [selectedStage, setSelectedStage] = useState(1);
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [seafoodGuideOpen, setSeafoodGuideOpen] = useState(false);
  const [lumiLoadStatus, setLumiLoadStatus] = useState<"loading" | "ready" | "error">("loading");
  const [dailyResult, setDailyResult] = useState<MudflatDailyResult | null>(null);
  // 오늘의 갯벌 공유 이미지에 넣을 게임 장면. 원정 중에는 화면에 생물이 가장 많았던 순간을 dailyPeakSceneRef에 잡아 두고,
  // 원정이 끝날 때 쓸 장면(쓰러진 판은 마지막 화면, 귀환한 판은 가장 북적였던 순간)을 dailyScene으로 넘긴다.
  const [dailyScene, setDailyScene] = useState<MudflatShareScene | null>(null);
  const dailyPeakSceneRef = useRef<{ canvas: HTMLCanvasElement | null; count: number }>({ canvas: null, count: 0 });
  const [expeditionOutcome, setExpeditionOutcome] = useState<MudflatExpeditionOutcome | null>(null);
  const [dailyChallengeActive, setDailyChallengeActive] = useState(false);
  const [pearlCelebration, setPearlCelebration] = useState<number | null>(null);
  const [supervisorSessionActive, setSupervisorActive] = useState(false);
  // 플레이·레벨업·정비 화면은 일반모드와 같은 JSX 분기를 쓴다.
  // 감독 전용 표시는 일시정지의 로그 내보내기와 종료 결과에만 둔다.
  const supervisorActive = screen === "defeat" && supervisorSessionActive;
  const supervisorIntent = "";
  const [supervisorClears, setSupervisorClears] = useState(0);
  const [supervisorDefeatReason, setSupervisorDefeatReason] = useState("피해 누적");
  const [supervisorLogCopyStatus, setSupervisorLogCopyStatus] = useState("");

  const appendSupervisorEvent = useCallback((event: string, detail = "", runtime = runtimeRef.current) => {
    const log = supervisorLogRef.current;
    if (!supervisorRef.current || !log || !runtime) return;
    const decision = supervisorDecisionRef.current;
    const nearbyCreatures = runtime.creatures.filter((creature) => creature.hp > 0
      && Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= 180).length;
    const livePickups = runtime.pickups.filter((pickup) => pickup.xp > 0 && pickup.phase !== "arrived");
    const nearestPickupDistance = livePickups.length > 0
      ? Math.min(...livePickups.map((pickup) => Math.hypot(pickup.x - runtime.player.x, pickup.y - runtime.player.y)))
      : null;
    const targetHole = decision.targetKind === "clam" ? runtime.clamHoles.find((hole) => hole.id === decision.targetId) : null;
    const targetRockEffect = decision.targetKind === "rock" && runtime.rockFlipEffect?.rockId === decision.targetId ? runtime.rockFlipEffect : null;
    appendMudflatSupervisorLog(log, {
      stage: runtime.stage,
      elapsed: Math.round(runtime.elapsed * 100) / 100,
      event,
      detail,
      hp: Math.round(runtime.player.hp * 100) / 100,
      maxHp: runtime.player.maxHp,
      level: runtime.level,
      xp: runtime.xp,
      nextXp: runtime.nextXp,
      caught: runtime.caught,
      position: { x: Math.round(runtime.player.x), y: Math.round(runtime.player.y) },
      targetKind: decision.targetKind,
      targetId: decision.targetId,
      intent: decision.intent,
      targetDistance: Number.isFinite(decision.targetDistance) ? Math.round(decision.targetDistance * 10) / 10 : null,
      desiredDistance: Math.round(decision.desiredDistance * 10) / 10,
      targetPoint: decision.targetPoint ? { x: Math.round(decision.targetPoint.x), y: Math.round(decision.targetPoint.y) } : null,
      move: {
        x: Math.round(decision.x * 100) / 100,
        y: Math.round(decision.y * 100) / 100,
        rawX: Math.round(decision.rawX * 100) / 100,
        rawY: Math.round(decision.rawY * 100) / 100,
      },
      danger: Math.round(decision.danger),
      actionProgress: targetHole ? Math.round(targetHole.progress * 100) / 100
        : targetRockEffect ? Math.round((1 - targetRockEffect.life / Math.max(.001, targetRockEffect.maxLife)) * 100) / 100 : null,
      nearbyCreatures,
      creatureCount: runtime.creatures.filter((creature) => creature.hp > 0).length,
      pickupCount: livePickups.length,
      pickupXp: livePickups.reduce((sum, pickup) => sum + pickup.xp, 0),
      nearestPickupDistance: nearestPickupDistance === null ? null : Math.round(nearestPickupDistance),
      clamHoleCount: runtime.clamHoles.length,
      rockCount: runtime.rocks.length,
    });
    try { window.sessionStorage.setItem(MUDFLAT_SUPERVISOR_LOG_KEY, serializeMudflatSupervisorLog(log)); }
    catch { /* Logging must never interrupt the simulation. */ }
  }, []);

  const copySupervisorLog = useCallback(async () => {
    const text = serializeMudflatSupervisorLog(supervisorLogRef.current);
    if (!text) { setSupervisorLogCopyStatus("복사할 로그가 없습니다"); return; }
    try {
      await navigator.clipboard.writeText(text);
      setSupervisorLogCopyStatus("로그 복사 완료");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      setSupervisorLogCopyStatus(copied ? "로그 복사 완료" : "로그 복사 실패");
    }
  }, []);

  useEffect(() => { screenRef.current = screen; }, [screen]);
  useEffect(() => { exitOpenRef.current = exitOpen; }, [exitOpen]);
  const celebratePearl = useCallback(() => {
    pearlCelebrationSequenceRef.current += 1;
    setPearlCelebration(pearlCelebrationSequenceRef.current);
    if ("vibrate" in navigator) navigator.vibrate([28, 38, 48, 42, 80]);
  }, []);

  useEffect(() => {
    if (pearlCelebration === null) return;
    const celebrationId = pearlCelebration;
    const timer = window.setTimeout(() => {
      setPearlCelebration((current) => current === celebrationId ? null : current);
    }, 2700);
    return () => window.clearTimeout(timer);
  }, [pearlCelebration]);

  const clearLumiHold = useCallback(() => {
    if (lumiHoldTimerRef.current !== null) window.clearTimeout(lumiHoldTimerRef.current);
    lumiHoldTimerRef.current = null;
  }, []);

  const startLumiHold = useCallback(() => {
    if (lumiHoldTimerRef.current !== null) return;
    loadLumiArt();
    lumiHoldTimerRef.current = window.setTimeout(() => {
      lumiHoldTimerRef.current = null;
      setCharacterId(LUMI_CHARACTER.id);
    }, LUMI_HOLD_MS);
  }, []);

  useEffect(() => {
    if (characterId === "lumi") loadLumiArt();
  }, [characterId]);

  useEffect(() => {
    let cancelled = false;
    const preloadDefeatArt = () => {
      if (cancelled || defeatArtPreloadRef.current) return;
      const image = new Image();
      image.decoding = "async";
      image.src = MUDFLAT_DEFEAT_ART_SRC;
      defeatArtPreloadRef.current = image;
    };
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(preloadDefeatArt, { timeout: 2800 });
      return () => { cancelled = true; idleWindow.cancelIdleCallback?.(handle); };
    }
    const timer = window.setTimeout(preloadDefeatArt, 1400);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);

  const startLumiPointerHold = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startLumiHold();
  };

  const startLumiKeyboardHold = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.repeat) return;
    startLumiHold();
  };

  const releaseLumiKeyboardHold = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    clearLumiHold();
  };

  // A captured pointer can survive a browser/app pause. Never let that stale
  // drag resume the gatherer: every running entry requires fresh input.
  const resetMovementInput = useCallback(() => {
    joystickRef.current = { pointerId: -1, originX: 0, originY: 0, x: 0, y: 0 };
    keysRef.current.clear();
  }, []);
  const [campNotice, setCampNotice] = useState("잡아온 해산물을 판매하고 다음 출정을 준비하세요.");
  // 정비 화면에서 뒤집어 해금 조건을 보고 있는 잠긴 기술 카드(한 번에 한 장).
  const [flippedLockedSkill, setFlippedLockedSkill] = useState<string | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setSavedRun(readActiveRun());
      try {
        setBest(Number(window.localStorage.getItem(BEST_KEY) ?? 0));
        const restoredCampaign = readSavedCampaign();
        setSavedCampaign(restoredCampaign);
        const storedHighest = Math.min(9, Math.max(1, Math.floor(Number(window.localStorage.getItem(HIGHEST_STAGE_KEY) ?? 1))));
        const restoredHighest = restoredCampaign ? Math.min(9, restoredCampaign.stage) : 1;
        const highest = Math.max(storedHighest, restoredHighest);
        setHighestUnlockedStage(highest);
        window.localStorage.setItem(HIGHEST_STAGE_KEY, String(highest));
      } catch { /* Local saving can be disabled by the browser. Report it on a save attempt. */ }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const cancelWhenHidden = () => { if (document.hidden) clearLumiHold(); };
    window.addEventListener("blur", clearLumiHold);
    document.addEventListener("visibilitychange", cancelWhenHidden);
    return () => {
      clearLumiHold();
      window.removeEventListener("blur", clearLumiHold);
      document.removeEventListener("visibilitychange", cancelWhenHidden);
    };
  }, [clearLumiHold, mode, screen]);

  // 화면 보호: 폰이 가로로 돌아가도 세로 모양을 유지하고, 확대된 채 돌아오지 못하는 상황을 막는다.
  useEffect(() => installMudflatViewportGuard(document, window), []);

  useEffect(() => {
    if (screen !== "camp") {
      const frame = window.requestAnimationFrame(() => setDepartureCollapsed(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const panel = departureRef.current;
    if (!panel) return;
    const updateSpace = () => setDepartureSpace(Math.ceil(panel.offsetHeight) + 32);
    updateSpace();
    const observer = new ResizeObserver(updateSpace);
    observer.observe(panel);
    window.addEventListener("resize", updateSpace);
    return () => { observer.disconnect(); window.removeEventListener("resize", updateSpace); };
  }, [screen, campaign?.stage]);

  useEffect(() => {
    const timers = new Map<HTMLButtonElement, number>();
    const confirmButtonTouch = (event: PointerEvent) => {
      const button = event.target instanceof Element ? event.target.closest(".ms-shell button:not(:disabled)") : null;
      if (!(button instanceof HTMLButtonElement)) return;
      const previousTimer = timers.get(button);
      if (previousTimer) window.clearTimeout(previousTimer);
      button.classList.remove("ms-touch-confirmed");
      void button.offsetWidth;
      button.classList.add("ms-touch-confirmed");
      const timer = window.setTimeout(() => {
        button.classList.remove("ms-touch-confirmed");
        timers.delete(button);
      }, 260);
      timers.set(button, timer);
    };
    document.addEventListener("pointerdown", confirmButtonTouch, true);
    return () => {
      document.removeEventListener("pointerdown", confirmButtonTouch, true);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const storeCampaign = useCallback((next: Campaign, inProgress = false) => {
    campaignRef.current = next; setCampaign(next);
    if (supervisorRef.current) return;
    setSavedCampaign(inProgress ? null : next);
    try { window.localStorage.setItem(CAMPAIGN_KEY, JSON.stringify({ ...next, inProgress })); }
    catch { setSaveError("이 기기에 저장할 수 없습니다. 브라우저의 저장 공간과 개인정보 설정을 확인해 주세요."); }
  }, []);

  const persistActiveRun = useCallback(() => {
    if (supervisorRef.current) return true;
    if (dailyChallengeRef.current || coopRef.current) return true;
    const runtime = runtimeRef.current;
    if (!runtime || runtime.ended || runtime.player.hp <= 0 || !campaignRef.current) return false;
    const success = writeMudflatRun(campaignRef.current, runtime, choicesRef.current.map((item) => item.id), sequenceRef.current, undefined, stageEntryRef.current ?? campaignRef.current);
    setSaveError(success ? "" : "진행 상황을 저장하지 못했습니다. 브라우저의 저장 공간과 개인정보 설정을 확인한 뒤 다시 시도해 주세요.");
    return success;
  }, []);

  const discardActiveRun = useCallback(() => {
    if (supervisorRef.current) { setSaveError(""); return; }
    clearMudflatRun(); setSavedRun(null); setSaveError("");
  }, []);

  useEffect(() => {
    if (!runId) return;
    persistActiveRun();
    const timer = window.setInterval(persistActiveRun, MUDFLAT_AUTOSAVE_MS);
    window.addEventListener("pagehide", persistActiveRun);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", persistActiveRun);
      persistActiveRun();
    };
  }, [runId, persistActiveRun]);

  const snapshot = useCallback((runtime: Runtime) => {
    const score = mudflatFinalScore({ catchScore: runtime.catchScore, caught: runtime.caught, elapsed: runtime.elapsed, bossCaught: runtime.bossCaught });
    // 오늘의 갯벌: 10초 경계를 지날 때마다 내 점수를 페이스 표본으로 찍고, 상대의 같은 시점 점수와 비교한다.
    let rival: Hud["rival"] = null;
    if (dailyChallengeRef.current) {
      const pace = dailyPaceRef.current;
      const due = mudflatDailyPaceSamplesDue(runtime.elapsed);
      while (pace.length < due) pace.push(score);
      const target = dailyRivalRef.current;
      if (target) {
        const rivalScore = mudflatDailyPaceScoreAt(target.samples, runtime.elapsed, target.score);
        rival = { mine: target.mine, name: target.displayName, score: rivalScore, diff: score - rivalScore };
      }
    }
    const coop = coopRef.current;
    const team = coop ? { ...coop.team({ status: "playing", score, caught: runtime.caught, level: runtime.level }), offline: coop.connection !== "open" } : null;
    setHud({
      mode: runtime.mode,
      stage: runtime.stage, elapsed: runtime.elapsed, hp: runtime.player.hp, maxHp: runtime.player.maxHp, level: runtime.level,
      xp: runtime.xp, nextXp: runtime.nextXp, caught: runtime.caught, catchCapacity: mudflatCatchCapacity(runtime.equipment.cooler ?? 0), rocksFlipped: runtime.rocksFlipped,
      storedSkillCount: runtime.mode === "normal" ? mudflatSelectableSkillIds(runtime.skillInventory).filter((id) => !runtime.activeSkills.includes(id)).length : 0,
      xpCollecting: runtime.xpCollectLife > 0, tutorialActive: firstMoveGuideActive(runtime), mosquitoRepellent: (runtime.equipment[MOSQUITO_REPELLENT_KEY] ?? 0) > 0,
      score, rival, team: team ? { players: team.players, score: team.score, offline: team.offline } : null,
      // levels는 지금 작동하는 기술(기본 + 활성)만, inventoryLevels는 보관한 기술까지 포함한 기술 인벤토리 전체다.
      levels: { ...runtime.levels }, inventoryLevels: { ...runtime.skillInventory }, basket: { ...runtime.basket }, bossCaught: runtime.bossCaught, charges: skillCharges(runtime),
    });
  }, []);

  useEffect(() => {
    let launch: MudflatDevLaunch | null = null;
    try {
      launch = JSON.parse(window.sessionStorage.getItem(MUDFLAT_DEV_LAUNCH_KEY) ?? "null") as MudflatDevLaunch | null;
      window.sessionStorage.removeItem(MUDFLAT_DEV_LAUNCH_KEY);
    } catch {
      try { window.sessionStorage.removeItem(MUDFLAT_DEV_LAUNCH_KEY); } catch { /* Ignore unavailable session storage. */ }
    }
    if (!launch || launch.version !== 1 || !launch.campaign || launch.campaign.version !== 1) return;
    const supervisor = Boolean(launch.supervisor);
    const nextCampaign: Campaign = {
      ...launch.campaign,
      stage: Math.max(1, Math.floor(launch.campaign.stage)),
      hp: Math.max(1, Math.min(launch.campaign.hp, launch.campaign.maxHp)),
      pendingSkillDiscovery: false,
      // 개발 도구로 시작한 원정은 원정 순위에 등록하지 않는다. 단, 아무것도 없는 1단계에서 시작한 AI 감독모드 원정은
      // 쓰러진 뒤 감독이 고르면 ‘AI 감독모드’ 기록으로 등록할 수 있다(맞춤 빌드·보스 조기 등장은 제외).
      rankEligible: false,
    };
    nextCampaign.rankEligible = supervisor && !launch.bossEarly && mudflatIsFreshExpeditionStart(nextCampaign, createCampaign(GENERAL_CHARACTER.id, "normal", 1));
    const runtime = makeRuntime(nextCampaign, launch.seed);
    runtime.firstMoveGuide = launch.tutorial ? createFirstMoveGuide() : null;
    if (launch.bossEarly) runtime.bossSpawnAt = MUDFLAT_BOSS_EARLY_SPAWN_SECONDS;
    const frame = window.requestAnimationFrame(() => {
      supervisorRef.current = supervisor;
      supervisorLogRef.current = supervisor ? createMudflatSupervisorLog({
        buildId: PAPEROID_BUILD_ID,
        startedAt: Date.now(),
        campaign: nextCampaign,
        seed: runtime.seed,
        viewport: {
          windowWidth: window.innerWidth,
          windowHeight: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio || 1,
        },
      }) : null;
      supervisorDecisionRef.current = createSupervisorDecisionState();
      supervisorLastDamageRef.current = "피해 누적";
      setSupervisorActive(supervisor);
      setSupervisorClears(0);
      setSupervisorDefeatReason("피해 누적");
      setSupervisorLogCopyStatus("");
      setMode(nextCampaign.mode);
      setCharacterId(nextCampaign.characterId);
      setSelectedStage(Math.min(9, nextCampaign.stage));
      if (!supervisor) setHighestUnlockedStage((previous) => {
        const highest = Math.max(previous, Math.min(9, nextCampaign.stage));
        try { window.localStorage.setItem(HIGHEST_STAGE_KEY, String(highest)); } catch { /* Ignore unavailable local storage. */ }
        return highest;
      });
      if (!supervisor) discardActiveRun();
      stageEntryRef.current = launch.run ? createStageEntryCheckpoint(nextCampaign) : null;
      if (supervisor) { campaignRef.current = nextCampaign; setCampaign(nextCampaign); }
      else storeCampaign(nextCampaign, Boolean(launch.run));
      resetMovementInput();
      runtimeRef.current = runtime;
      if (supervisor) appendSupervisorEvent("run-start", `감독모드 시작 · ${runtime.stage}단계 · seed ${runtime.seed}`, runtime);
      snapshot(runtime);
      setChoices([]);
      setSelectedSkillId(null);
      setScreen(launch.run ? "running" : "setup");
      if (launch.run) setRunId((value) => value + 1);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [appendSupervisorEvent, discardActiveRun, resetMovementInput, setChoices, snapshot, storeCampaign]);

  const shouldAutoStartTutorial = (stage: number, secretEntry: boolean, tutorialEntry: boolean) => (
    mode === "kids" || (mode === "normal" && stage === 1 && (tutorialEntry || (!secretEntry && highestUnlockedStage <= 1)))
  );

  const beginAtStage = (stage: number, secretEntry = false, tutorialEntry = false) => {
    defeatRetryRef.current = null;
    discardActiveRun();
    const entryStage = Math.max(1, Math.min(highestUnlockedStage, Math.floor(stage)));
    const freshCampaign = createCampaign(characterId, mode, entryStage);
    // 아무것도 없이 1단계부터 시작한 일반 원정만 원정 순위에 등록할 수 있다.
    const nextCampaign = secretEntry ? withSecretExpeditionSkills(freshCampaign) : { ...freshCampaign, rankEligible: mode === "normal" && entryStage === 1 };
    stageEntryRef.current = createStageEntryCheckpoint(nextCampaign);
    storeCampaign(nextCampaign, true);
    const runtime = makeRuntime(nextCampaign);
    runtime.firstMoveGuide = shouldAutoStartTutorial(entryStage, secretEntry, tutorialEntry) ? createFirstMoveGuide() : null;
    resetMovementInput(); runtimeRef.current = runtime; snapshot(runtime); setChoices([]); setScreen("running"); setRunId((value) => value + 1);
  };
  const begin = () => beginAtStage(selectedStage);
  const beginWithTutorial = () => beginAtStage(1, false, true);
  const beginDailyChallenge = (challenge: MudflatDailyStart, rival: MudflatDailyRival | null = null) => {
    defeatRetryRef.current = null;
    stageEntryRef.current = null;
    dailyChallengeRef.current = challenge;
    dailyRivalRef.current = rival; dailyPaceRef.current = [];
    setDailyChallengeActive(true);
    setDailyResult(null); setDailyScene(null); dailyPeakSceneRef.current = { canvas: null, count: 0 };
    const baseCampaign = createCampaign("beginner", "normal", challenge.stage);
    const dailyCampaign: Campaign = {
      ...baseCampaign,
      levels: { ...baseCampaign.levels, tongs: 2, digging: 2, boots: 2, basket: 1 },
      activeSkills: ["boots", "basket"],
      equipment: { ...baseCampaign.equipment, headlamp: 3, cooler: 3, vest: 1, gloves: 1, waders: 2 },
    };
    const runtime = makeRuntime(dailyCampaign, challenge.seed);
    runtime.firstMoveGuide = null;
    campaignRef.current = dailyCampaign;
    setCampaign(null);
    setCharacterId("beginner");
    resetMovementInput(); runtimeRef.current = runtime; snapshot(runtime); setChoices([]); setSelectedSkillId(null); setScreen("running"); setRunId((value) => value + 1);
  };

  // 같이 하기(시험판): 방장이 고른 단계를 오늘의 갯벌과 같은 고정 장비로 시작한다. 생물은 각자 자기 주변에 만들므로 시드를 사람마다 다르게 쓴다.
  // 베이스캠프는 출발점에 고정해 처음부터 보이게 한다(팀이 돌아올 기준점). 일반 원정·오늘의 갯벌 저장과 섞이지 않는다.
  const beginCoopRun = ({ session, game }: MudflatCoopStart) => {
    defeatRetryRef.current = null;
    stageEntryRef.current = null;
    dailyChallengeRef.current = null; dailyRivalRef.current = null; dailyPaceRef.current = [];
    coopRef.current = session; setCoopSession(session); setCoopResult(null);
    const baseCampaign = createCampaign("beginner", "normal", game.stage);
    const coopCampaign: Campaign = {
      ...baseCampaign,
      levels: { ...baseCampaign.levels, tongs: 2, digging: 2, boots: 2, basket: 1 },
      activeSkills: ["boots", "basket"],
      equipment: { ...baseCampaign.equipment, headlamp: 3, cooler: 3, vest: 1, gloves: 1, waders: 2 },
    };
    const runtime = makeRuntime(coopCampaign, mudflatCoopSeed(game.seed, session.selfId));
    runtime.firstMoveGuide = null;
    runtime.baseCamp = { ...BASE_CAMP }; runtime.baseCampGuideShown = true;
    const startAngle = session.selfId * Math.PI / 2;
    runtime.player.x = Math.cos(startAngle) * 46; runtime.player.y = Math.sin(startAngle) * 46;
    campaignRef.current = coopCampaign;
    setCampaign(null);
    setCharacterId("beginner");
    resetMovementInput(); runtimeRef.current = runtime; snapshot(runtime); setChoices([]); setSelectedSkillId(null); setScreen("running"); setRunId((value) => value + 1);
  };

  const continueActiveRun = () => {
    const saved = readActiveRun();
    if (!saved) { setSavedRun(null); setSaveError("저장된 진행 상황을 불러올 수 없습니다."); return; }
    defeatRetryRef.current = null;
    setMode(saved.campaign.mode); setCharacterId(saved.campaign.characterId);
    stageEntryRef.current = createStageEntryCheckpoint(saved.stageEntryCampaign ?? saved.campaign);
    storeCampaign(saved.campaign, true);
    runtimeRef.current = saved.runtime; sequenceRef.current = saved.nextSequence;
    resetMovementInput(); snapshot(saved.runtime); setSelectedSkillId(null);
    const upgrades = saved.campaign.mode === "normal" ? MUDFLAT_GENERAL_UPGRADES : MUDFLAT_UPGRADES;
    setChoices(saved.choiceIds.map((id) => upgrades.find((item) => item.id === id)!));
    setScreen(saved.choiceIds.length ? "upgrade" : "paused"); setRunId((value) => value + 1);
  };

  const continueCampaign = () => {
    if (!savedCampaign) return;
    setMode(savedCampaign.mode); setCharacterId(savedCampaign.characterId); storeCampaign(savedCampaign);
    const previousHaulCount = Object.values(savedCampaign.lastHaul).reduce((sum, count) => sum + count, 0);
    setCampNotice(`${savedCampaign.stage - 1}단계에서 잡은 ${previousHaulCount}마리를 판매해서 ${savedCampaign.lastSaleValue}코인을 얻었습니다.`); setScreen("camp");
  };

  const submitDailyRecord = useCallback((result: MudflatDailyResult) => {
    setDailyResult({ ...result, submission: "submitting", message: "" });
    void submitMudflatDailyResult(result)
      .then(({ participant, improved, finishers }) => setDailyResult((current) => current ? { ...current, submission: "saved", rank: participant.rank, finishers, recordImproved: improved, message: "" } : current))
      .catch((error) => setDailyResult((current) => current ? { ...current, submission: "failed", message: error instanceof Error ? error.message : "기록을 등록하지 못했습니다." } : current));
  }, []);

  const finishDailyRun = useCallback((runtime: Runtime, completed: boolean) => {
    const challenge = dailyChallengeRef.current;
    if (!challenge) return false;
    runtime.ended = true; runtime.paused = true; snapshot(runtime);
    // 공유 이미지 장면: 쓰러졌거나 도중에 나간 판은 지금 화면을, 귀환한 판은 가장 북적였던 순간을 쓴다(없으면 지금 화면).
    const peakScene = dailyPeakSceneRef.current.canvas;
    const lastScene = completed && peakScene ? null : captureMudflatShareScene(canvasRef.current);
    setDailyScene(lastScene ? { canvas: lastScene, kind: !completed && runtime.deathClock !== undefined ? "defeat" : "last" }
      : peakScene ? { canvas: peakScene, kind: "peak" } : null);
    dailyPeakSceneRef.current = { canvas: null, count: 0 };
    const result: MudflatDailyResult = {
      ...challenge,
      completed,
      score: mudflatFinalScore({ catchScore: runtime.catchScore, caught: runtime.caught, elapsed: runtime.elapsed, bossCaught: runtime.bossCaught }),
      caught: runtime.caught,
      elapsed: runtime.elapsed,
      remainingHp: runtime.player.hp,
      bossCaught: runtime.bossCaught,
      pace: [...dailyPaceRef.current],
      submission: "submitting",
      rank: null,
    };
    resetMovementInput(); setDailyChallengeActive(false);
    runtimeRef.current = null; campaignRef.current = null; setCampaign(null); setChoices([]); setSelectedSkillId(null); setRunId(0); setExitOpen(false); setScreen("daily-result");
    submitDailyRecord(result);
    return true;
  }, [resetMovementInput, setChoices, snapshot, submitDailyRecord]);

  // 같이 하기: 내 원정이 끝나면(쓰러짐·귀환·도중에 나가기) 결과 화면으로 가고, 연결은 유지해 동료의 진행을 계속 받는다.
  const finishCoopRun = useCallback((runtime: Runtime, completed: boolean) => {
    const coop = coopRef.current;
    if (!coop) return false;
    runtime.ended = true; runtime.paused = true; snapshot(runtime);
    const self = mudflatCoopSelfState(runtime, completed ? "returned" : "down");
    coop.finish(self);
    setCoopResult({ completed, stage: runtime.stage, score: self.score, caught: self.caught, level: self.level, elapsed: runtime.elapsed });
    resetMovementInput();
    runtimeRef.current = null; campaignRef.current = null; setCampaign(null); setChoices([]); setSelectedSkillId(null); setRunId(0); setExitOpen(false); setScreen("coop-result");
    return true;
  }, [resetMovementInput, setChoices, snapshot]);

  const endRun = useCallback((runtime: Runtime) => {
    if (runtime.ended) return;
    if (finishDailyRun(runtime, false)) return;
    if (finishCoopRun(runtime, false)) return;
    if (supervisorRef.current) {
      defeatRetryRef.current = null;
      runtime.ended = true; runtime.paused = true; snapshot(runtime);
      appendSupervisorEvent("run-ended", `사망 원인: ${supervisorLastDamageRef.current}`, runtime);
      setSupervisorDefeatReason(supervisorLastDamageRef.current);
      // 감독모드 기록은 자동으로 남기지 않고, 결과 화면에서 감독이 등록을 고를 때만 순위에 올린다.
      const supervisedCampaign = stageEntryRef.current ?? campaignRef.current;
      setExpeditionOutcome(supervisedCampaign ? {
        eligible: supervisedCampaign.rankEligible === true,
        supervised: true,
        record: { ...mudflatExpeditionRecord({ ...supervisedCampaign, stage: runtime.stage }, { level: runtime.level, levels: runtime.skillInventory, activeSkills: runtime.activeSkills }), rescues: 0 },
      } : null);
      campaignRef.current = null;
      setCampaign(null);
      setScreen("defeat");
      return;
    }
    defeatRetryRef.current = stageEntryRef.current ? createStageEntryCheckpoint(stageEntryRef.current) : campaignRef.current ? createStageEntryCheckpoint(campaignRef.current) : null;
    runtime.ended = true; runtime.paused = true; snapshot(runtime);
    discardActiveRun();
    const score = mudflatFinalScore({ catchScore: runtime.catchScore, caught: runtime.caught, elapsed: runtime.elapsed, bossCaught: runtime.bossCaught });
    if (score > best) { setBest(score); window.localStorage.setItem(BEST_KEY, String(score)); }
    // 일반 원정 순위에 등록할 기록: 끝까지 마친 단계까지의 누적과, 쓰러진 순간의 레벨·활성 기술.
    const endedCampaign = stageEntryRef.current ?? campaignRef.current;
    setExpeditionOutcome(endedCampaign && runtime.mode === "normal" ? {
      eligible: endedCampaign.rankEligible === true,
      record: { ...mudflatExpeditionRecord({ ...endedCampaign, stage: runtime.stage }, { level: runtime.level, levels: runtime.skillInventory, activeSkills: runtime.activeSkills }), rescues: endedCampaign.rescues ?? 0 },
    } : null);
    // The stage-entry checkpoint remains in memory for a paid rescue retry.
    window.localStorage.removeItem(CAMPAIGN_KEY);
    campaignRef.current = null;
    setCampaign(null);
    setSavedCampaign(null);
    setScreen("defeat");
  }, [appendSupervisorEvent, best, discardActiveRun, finishCoopRun, finishDailyRun, snapshot]);

  const completeStage = useCallback((runtime: Runtime) => {
    if (runtime.ended) return;
    if (finishDailyRun(runtime, true)) return;
    if (finishCoopRun(runtime, true)) return;
    runtime.ended = true; runtime.paused = true; snapshot(runtime);
    const score = mudflatFinalScore({ catchScore: runtime.catchScore, caught: runtime.caught, elapsed: runtime.elapsed, bossCaught: runtime.bossCaught });
    if (!supervisorRef.current && score > best) { setBest(score); window.localStorage.setItem(BEST_KEY, String(score)); }
    const current = campaignRef.current ?? createCampaign(characterId, runtime.mode);
    const settlement = mudflatSettleCatch(current.inventory, runtime.basket, runtime.caught, current.equipment.cooler ?? 0);
    const autoSale = mudflatAutoSellInventory(settlement.inventory, current.equipment.cooler ?? 0, runtime.stage);
    const objective = mudflatEndlessObjectiveResult(mudflatStageProfile(runtime.stage), { caught: runtime.caught, rocksFlipped: runtime.rocksFlipped, hp: runtime.player.hp, maxHp: runtime.player.maxHp });
    const next: Campaign = {
      ...current, stage: runtime.stage + 1, hp: Math.max(1, runtime.player.hp), maxHp: runtime.player.maxHp,
      coins: current.coins + autoSale.value + objective.bonus,
      level: runtime.level, xp: runtime.xp, nextXp: runtime.nextXp, levels: { ...runtime.skillInventory }, activeSkills: [...runtime.activeSkills], inventory: {}, lastHaul: autoSale.haul as CountMap, lastSaleValue: autoSale.value,
      equipment: withoutMosquitoRepellent(runtime.equipment),
      totalScore: current.totalScore + score, totalCaught: (current.totalCaught ?? 0) + runtime.caught, lastBossCaught: runtime.bossCaught, gemsCollected: runtime.gemsCollected, digsCompleted: runtime.digsCompleted, lateRockFlips: runtime.lateRockFlips, hitByCrab: runtime.hitByCrab, hitByShrimp: runtime.hitByShrimp, hitByRock: runtime.hitByRock, hitByTide: runtime.hitByTide, hitByMosquito: runtime.hitByMosquito, hitByPufferfish: runtime.hitByPufferfish,
      lastObjectiveLabel: objective.label, lastObjectiveComplete: objective.complete, lastObjectiveBonus: objective.bonus,
    };
    if (supervisorRef.current) {
      const boss = runtime.creatures.find((creature) => creature.boss && creature.hp > 0);
      const bossNote = runtime.bossCaught ? "포획" : boss ? `놓침, 남은 체력 ${Math.round(boss.hp / Math.max(1, boss.maxHp) * 100)}%` : runtime.bossSpawned ? "잡았으나 수납 한도 초과" : "놓침";
      appendSupervisorEvent("stage-clear", `${runtime.stage}단계 완료 · 채집 ${settlement.catchCount} · 잔여 체력 ${Math.floor(runtime.player.hp)} (대왕 박하지 ${bossNote})`, runtime);
      campaignRef.current = next;
      setCampaign(next);
      setSupervisorClears((value) => value + 1);
      setCampNotice(`${runtime.stage}단계 자동 정산 완료 · ${settlement.catchCount}마리 판매 · 감독이 직접 정비 항목을 구매하고 출정을 선택해 주세요.`);
      appendSupervisorEvent("maintenance-ready", `감독 선택 대기 · 잔액 ${next.coins.toLocaleString()}코인`, runtime);
      setScreen("camp");
      return;
    }
    const newlyUnlockedStage = Math.min(9, runtime.stage + 1);
    setHighestUnlockedStage((previous) => {
      const highest = Math.max(previous, newlyUnlockedStage);
      window.localStorage.setItem(HIGHEST_STAGE_KEY, String(highest));
      return highest;
    });
    const regularClear = runtime.stage === 8 ? " 정규 원정을 완주해 끝없는 물때가 열렸습니다." : "";
    const objectiveNotice = objective.label ? ` 보조 목표 ${objective.complete ? `달성(+${objective.bonus}코인)` : "미달성"}: ${objective.label}.` : "";
    stageEntryRef.current = null; defeatRetryRef.current = null;
    storeCampaign(next); discardActiveRun(); setCampNotice(`${runtime.stage}단계에서 잡은 ${settlement.catchCount}마리를 판매해서 ${autoSale.value}코인을 얻었습니다.${regularClear}${objectiveNotice}`); setScreen("camp");
  }, [appendSupervisorEvent, best, characterId, discardActiveRun, finishDailyRun, resetMovementInput, setChoices, snapshot, storeCampaign]);

  useEffect(() => {
    if (!runId) return;
    const canvas = canvasRef.current;
    const runtime = runtimeRef.current;
    if (!canvas || !runtime) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let animation = 0;
    let previous = performance.now();
    let hudClock = 0;
    // 오늘의 갯벌 공유 이미지용: 이번 프레임에 공유 장면 칸(화면 가운데를 잘라 낸 부분) 안에 그린 생물 수와,
    // 마지막으로 장면을 잡은 뒤 흐른 시간.
    let visibleCreatureCount = 0;
    let peakSceneClock = 1;
    let supervisorTelemetryClock = 0;
    let supervisorMotionClock = 2;
    let supervisorMotionPoint = { x: runtime.player.x, y: runtime.player.y };
    // 이 2초 창에서 이동 명령 없이 서 있던 시간(호미질·바위 뒤집기). 서서 일하다 창 끝에 막 다음 목표로 출발했을 때를
    // 정체로 잘못 기록하지 않는다.
    let supervisorMotionIdle = 0;
    let mounted = true;
    const stageStats = mudflatStageStats(runtime.stage);
    const stageProfile = mudflatStageProfile(runtime.stage) as StageProfile;
    const creatureSprites = new Map<string, HTMLImageElement>();
    for (const item of MUDFLAT_CREATURES) {
      if (!item.sprite) continue;
      const image = new Image(); image.src = item.sprite; creatureSprites.set(item.id, image);
    }
    const clamSprite = new Image(); clamSprite.src = "/mudflat-creatures/clam.png"; creatureSprites.set("clam-reveal", clamSprite);
    const razorClamSprite = new Image(); razorClamSprite.src = "/mudflat-creatures/razor-clam.svg"; creatureSprites.set("razor-clam-reveal", razorClamSprite);
    const gaebulSprite = new Image(); gaebulSprite.src = "/mudflat-creatures/gaebul.svg"; creatureSprites.set("gaebul-reveal", gaebulSprite);
    const pearlSprite = new Image(); pearlSprite.src = "/mudflat-creatures/pearl.png"; creatureSprites.set("pearl-reveal", pearlSprite);
    const lumiArt = characterId === "lumi" ? loadLumiArt() : null;
    if (lumiArt) {
      window.requestAnimationFrame(() => { if (mounted) setLumiLoadStatus(lumiArt.status); });
      void lumiArt.ready.then((ready) => {
        if (!mounted) return;
        previous = performance.now();
        resetMovementInput();
        setLumiLoadStatus(ready ? "ready" : "error");
      });
    }

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(320, canvas.clientWidth);
      const height = Math.max(420, canvas.clientHeight);
      if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
        canvas.width = Math.floor(width * ratio); canvas.height = Math.floor(height * ratio);
      }
      const logViewport = supervisorLogRef.current?.viewport;
      if (logViewport && logViewport.canvasWidth === undefined) {
        logViewport.canvasWidth = width;
        logViewport.canvasHeight = height;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      return { width, height };
    };

    const creatureRevealStrength = (creature: Creature) => {
      if (!creature.requiresHeadlamp) return 1;
      const headlampLevel = runtime.equipment.headlamp ?? 0;
      const discoveryRange = mudflatHeadlampDiscoveryRange(headlampLevel);
      if (discoveryRange <= 0) return 0;
      const radius = discoveryRange + creature.size;
      const distance = Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y);
      return Math.max(0, Math.min(1, (radius + 48 - distance) / 48));
    };

    const isCreatureRevealed = (creature: Creature) => (creature.emergeSeconds ?? 0) <= 0 && creatureRevealStrength(creature) >= .98;

    const spawnCreature = (width: number, height: number, forcedBoss = false, openingWave = false, preferredSpawn?: Point, selectionTime?: number) => {
      const headlampRange = mudflatHeadlampDiscoveryRange(runtime.equipment.headlamp ?? 0);
      const openingSelectionTime = openingWave
        ? Math.min(48, 12 + Math.max(0, runtime.stage - 3) * 6 + runtimeRandom(runtime) * 28)
        : selectionTime !== undefined && Number.isFinite(selectionTime) ? Math.max(0, selectionTime) : runtime.elapsed;
      let template = forcedBoss ? MUDFLAT_CREATURES.find((item) => item.boss)! : mudflatCreatureForTime(openingSelectionTime, runtimeRandom(runtime), { headlamp: headlampRange > 0 });
      if (!forcedBoss && template.requiresHeadlamp) {
        const headlampLevel = runtime.equipment.headlamp ?? 0;
        const encounterLimit = mudflatHeadlampEncounterLimit(headlampLevel);
        const nearbyShells = runtime.creatures.filter((creature) => creature.requiresHeadlamp && Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= headlampRange + 118).length;
        const activeShells = runtime.creatures.filter((creature) => creature.requiresHeadlamp).length;
        const canCreateEncounter = runtime.headlampSpawnClock <= 0 && nearbyShells < encounterLimit && activeShells < encounterLimit + 1;
        if (!canCreateEncounter) template = mudflatCreatureForTime(runtime.elapsed, runtimeRandom(runtime), { headlamp: false });
        else runtime.headlampSpawnClock = 4.4 + runtimeRandom(runtime) * 1.8;
      }
      let angle = preferredSpawn
        ? Math.atan2(preferredSpawn.y - runtime.player.y, preferredSpawn.x - runtime.player.x)
        : runtimeRandom(runtime) * Math.PI * 2;
      const lightMargin = template.requiresHeadlamp ? headlampRange + 96 : 0;
      const edgeDistance = Math.min(
        Math.abs(Math.cos(angle)) > .001 ? width / 2 / Math.abs(Math.cos(angle)) : Infinity,
        Math.abs(Math.sin(angle)) > .001 ? height / 2 / Math.abs(Math.sin(angle)) : Infinity,
      );
      let distance = openingWave
        ? Math.max(edgeDistance + template.size + 24 + runtimeRandom(runtime) * 44, lightMargin)
        : Math.max(Math.hypot(width, height) * .58 + 70, lightMargin) + runtimeRandom(runtime) * 80;
      let spawnPoint = { x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance };
      if (preferredSpawn) spawnPoint = preferredSpawn;
      for (let attempt = 0; runtime.baseCampGuideShown && attempt < 8 && isInsideBaseCamp(spawnPoint, runtime.baseCamp, runtime.stage, template.size + 12); attempt += 1) {
        angle = runtimeRandom(runtime) * Math.PI * 2;
        distance += 56 + runtimeRandom(runtime) * 44;
        spawnPoint = { x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance };
      }
      // 일반 모드 체력 배율: 해산물은 임시로 1배(키즈와 같음), 대왕 박하지는 예전 1.15배.
      const difficulty = runtime.mode === "normal" ? (forcedBoss ? MUDFLAT_NORMAL_BOSS_HP_MULTIPLIER : MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER) : 1;
      // 대왕 박하지: 8단계·끝없는 강화 1.7배에 더해 5단계부터 단계마다 2배(9단계 이후 32배).
      const bossScale = forcedBoss ? (stageProfile.finalBoss ? 1.7 : 1) * mudflatBossHpMultiplier(runtime.stage) : 1;
      // 일반 해산물은 단계 체력 배율(현재 임시 미적용이면 1), 대왕 박하지는 스위치와 무관한 보스용 단계 배율을 받는다.
      const scale = (forcedBoss ? bossScale * stageStats.bossHpMultiplier : (1 + runtime.elapsed / 420) * stageStats.creatureHpMultiplier) * difficulty;
      const openingSpeed = mudflatOpeningCreatureSpeedMultiplier(runtime.stage, runtime.elapsed, template.id, runtime.mode);
      runtime.creatures.push({
        ...template, id: sequenceRef.current++, type: template.id, x: spawnPoint.x,
        y: spawnPoint.y, hp: template.hp * scale, maxHp: template.hp * scale,
        speed: template.speed * (1 + runtime.elapsed / 750) * (runtime.mode === "normal" ? 1.12 : 1) * stageStats.creatureSpeedMultiplier * openingSpeed, saltHit: 0, hitFlash: 0, phase: runtimeRandom(runtime) * Math.PI * 2, age: 0,
        movement: (template.movement ?? "chase") as CreatureMovement, movementAngle: angle + Math.PI, movementClock: 1,
      });
    };

    const spawnSeafoodSwarm = (width: number, height: number) => {
      const count = mudflatSeafoodSwarmCount(runtime.stage, runtimeRandom(runtime));
      const sourceAngle = runtimeRandom(runtime) * Math.PI * 2;
      const sourceX = Math.cos(sourceAngle);
      const sourceY = Math.sin(sourceAngle);
      const sideX = -sourceY;
      const sideY = sourceX;
      const edgeDistance = Math.hypot(width, height) * .58 + 86;
      const columns = 4;
      for (let index = 0; index < count; index += 1) {
        const column = index % columns;
        const row = Math.floor(index / columns);
        const lateral = (column - (columns - 1) / 2) * 42 + (runtimeRandom(runtime) - .5) * 22;
        const depth = row * 38 + (runtimeRandom(runtime) - .5) * 18;
        const selectionTime = 45 + Math.max(0, runtime.stage - 6) * 18 + runtimeRandom(runtime) * 150;
        spawnCreature(width, height, false, false, {
          x: runtime.player.x + sourceX * (edgeDistance + depth) + sideX * lateral,
          y: runtime.player.y + sourceY * (edgeDistance + depth) + sideY * lateral,
        }, selectionTime);
      }
    };

    const eventCreatureFromTemplate = (
      template: (typeof MUDFLAT_CREATURES)[number], point: Point, eventKind: CreatureEventKind,
      overrides: Partial<Creature> = {},
    ): Creature => {
      const hpScale = (runtime.mode === "normal" ? MUDFLAT_NORMAL_CREATURE_HP_MULTIPLIER : 1) * stageStats.creatureHpMultiplier;
      return {
        ...template,
        id: sequenceRef.current++, type: template.id, x: point.x, y: point.y,
        hp: template.hp * hpScale, maxHp: template.hp * hpScale,
        speed: template.speed * stageStats.creatureSpeedMultiplier,
        saltHit: 0, hitFlash: 0, phase: runtimeRandom(runtime) * Math.PI * 2, age: 0,
        movement: (template.movement ?? "chase") as CreatureMovement,
        movementAngle: runtimeRandom(runtime) * Math.PI * 2, movementClock: 1,
        eventKind,
        ...overrides,
      };
    };

    const spawnPufferEvent = (width: number, height: number) => {
      const template = MUDFLAT_CREATURES.find((item) => item.id === "pufferfish");
      if (!template) return;
      const angle = runtimeRandom(runtime) * Math.PI * 2;
      const distance = Math.hypot(width, height) * .62 + 90;
      runtime.creatures.push(eventCreatureFromTemplate(template, {
        x: runtime.player.x + Math.cos(angle) * distance,
        y: runtime.player.y + Math.sin(angle) * distance,
      }, "puffer-rush", {
        movement: "chase", speed: template.speed * (1.08 + runtime.stage * .025), movementAngle: angle + Math.PI,
      }));
    };

    // 대왕 박하지 기술(일반 모드, 3단계부터). 기술 사이 4초를 쉬고, 플레이어가 460px 안에 있을 때 직전과 다른 기술을 저장 난수로 고른다.
    // 돌진: 0.6초 준비 뒤 플레이어 방향으로 0.55초 동안 420px/s. 점프: 0.4초 준비 때 플레이어 자리를 찍고 0.7초 공중(접촉 없음), 착지 반경 80px 피해.
    // 파이어볼: 플레이어 Lv.5 수치(5발·0.1초 간격·속도 240)와 보스 전용 사거리 260으로 플레이어 쪽에 ±10° 흩뿌림. 집게발: 300px 왕복 부메랑. 소환: 둘레 70px에 돌진 복어 4마리.
    const bossSkillIds = runtime.mode === "normal" ? mudflatBossSkills(runtime.stage) : [];
    const bossStats = mudflatBossSkillStats(runtime.stage);
    const bossAirborne = (creature: Creature) => creature.bossSkill === "jump" && (creature.bossSkillPhase ?? 0) >= bossStats.jump.windup;
    const bossJumpHeight = (creature: Creature) => {
      if (!bossAirborne(creature)) return 0;
      const progress = Math.min(1, ((creature.bossSkillPhase ?? 0) - bossStats.jump.windup) / bossStats.jump.air);
      return Math.sin(progress * Math.PI) * bossStats.jump.height;
    };
    const bossWindup = (creature: Creature) => {
      const skill = creature.bossSkill as keyof typeof MUDFLAT_BOSS_SKILL_LABELS | undefined;
      return skill ? bossStats[skill].windup : 0;
    };
    const playerInBaseCamp = () => runtime.baseCampGuideShown && isInsideBaseCamp(runtime.player, runtime.baseCamp, runtime.stage);
    const advanceBossSkill = (creature: Creature, dt: number) => {
      if (!creature.boss || bossSkillIds.length === 0) return false;
      const playerDx = runtime.player.x - creature.x; const playerDy = runtime.player.y - creature.y; const playerDistance = Math.hypot(playerDx, playerDy) || 1;
      if (!creature.bossSkill) {
        creature.bossSkillClock = (creature.bossSkillClock ?? bossStats.firstDelay) - dt;
        if (creature.bossSkillClock > 0 || playerDistance > bossStats.engageRange || playerInBaseCamp()) return false;
        const next = mudflatBossNextSkill(bossSkillIds, creature.bossSkillPrev, runtimeRandom(runtime));
        if (!next) return false;
        creature.bossSkill = next; creature.bossSkillPhase = 0; creature.bossSkillPrev = next;
        if (supervisorRef.current) appendSupervisorEvent("boss-skill", `대왕 박하지 ${MUDFLAT_BOSS_SKILL_LABELS[next as keyof typeof MUDFLAT_BOSS_SKILL_LABELS]}`, runtime);
        return true;
      }
      const before = creature.bossSkillPhase ?? 0; const phase = before + dt; creature.bossSkillPhase = phase;
      const crossed = (at: number) => before < at && phase >= at;
      const finish = () => {
        creature.bossSkill = undefined; creature.bossSkillPhase = undefined; creature.chargeX = undefined; creature.chargeY = undefined;
        creature.jumpX = undefined; creature.jumpY = undefined; creature.bossSkillClock = bossStats.cooldown;
      };
      if (creature.bossSkill === "charge") {
        const charge = bossStats.charge;
        if (crossed(charge.windup)) { creature.chargeX = playerDx / playerDistance; creature.chargeY = playerDy / playerDistance; creature.facing = playerDx >= 0 ? 1 : -1; }
        if (phase >= charge.windup) { creature.x += (creature.chargeX ?? 0) * charge.speed * dt; creature.y += (creature.chargeY ?? 0) * charge.speed * dt; }
        if (phase >= charge.windup + charge.duration) finish();
        return true;
      }
      if (creature.bossSkill === "jump") {
        const jump = bossStats.jump;
        if (crossed(jump.windup)) { creature.jumpX = runtime.player.x; creature.jumpY = runtime.player.y; }
        if (phase >= jump.windup && creature.jumpX !== undefined && creature.jumpY !== undefined) {
          const step = Math.min(1, dt / Math.max(dt, jump.windup + jump.air - before));
          creature.x += (creature.jumpX - creature.x) * step; creature.y += (creature.jumpY - creature.y) * step;
        }
        if (phase >= jump.windup + jump.air) {
          if (!playerInBaseCamp() && Math.hypot(runtime.player.x - creature.x, runtime.player.y - creature.y) <= jump.radius + 16) damagePlayer(jump.damage, "#b58cff", "대왕 박하지 착지");
          runtime.bursts.push({ id: sequenceRef.current++, x: creature.x, y: creature.y, life: .45, maxLife: .45, color: "#cdb6ff", size: jump.radius });
          finish();
        }
        return true;
      }
      if (creature.bossSkill === "fireball") {
        const cast = bossStats.fireball; const fire = mudflatFireballStats(cast.level);
        for (let shot = 0; shot < fire.shots; shot += 1) {
          if (!crossed(cast.windup + shot * fire.spacing)) continue;
          const angle = Math.atan2(playerDy, playerDx) + (runtimeRandom(runtime) - .5) * 2 * cast.spread;
          runtime.bossFireballs.push({ id: sequenceRef.current++, x: creature.x + Math.cos(angle) * creature.size * .6, y: creature.y + Math.sin(angle) * creature.size * .6, vx: Math.cos(angle) * fire.speed, vy: Math.sin(angle) * fire.speed, age: 0, life: cast.range / fire.speed, damage: cast.damage, splash: fire.splash, wobblePhase: runtimeRandom(runtime) * Math.PI * 2, baseAngle: angle });
        }
        if (phase >= cast.windup + fire.shots * fire.spacing + .3) finish();
        return true;
      }
      if (creature.bossSkill === "claw") {
        const claw = bossStats.claw;
        if (crossed(claw.windup)) runtime.bossClaws.push({ id: sequenceRef.current++, x: creature.x, y: creature.y, bossId: creature.id, originX: creature.x, originY: creature.y, angle: Math.atan2(playerDy, playerDx), distance: 0, maxDistance: claw.range, phase: 0, damage: claw.damage, hitPass: -1, spin: 0 });
        if (phase >= claw.windup + .3) finish();
        return true;
      }
      if (creature.bossSkill === "summon") {
        const summon = bossStats.summon;
        if (crossed(summon.windup)) {
          const template = MUDFLAT_CREATURES.find((item) => item.id === "pufferfish");
          if (template) for (let index = 0; index < summon.count; index += 1) {
            const angle = index / summon.count * Math.PI * 2 + creature.phase;
            const point = { x: creature.x + Math.cos(angle) * summon.distance, y: creature.y + Math.sin(angle) * summon.distance };
            runtime.creatures.push(eventCreatureFromTemplate(template, point, "puffer-rush", { movement: "chase", speed: template.speed * (1.08 + runtime.stage * .025), movementAngle: angle }));
            runtime.bursts.push({ id: sequenceRef.current++, x: point.x, y: point.y, life: .4, maxLife: .4, color: "#d69a38", size: 18 });
          }
        }
        if (phase >= summon.windup + .4) finish();
        return true;
      }
      finish();
      return false;
    };

    // 되돌아오는 생물이 들어올 자리: 새 생물과 같은 화면 가장자리 바깥(플레이어 둘레의 무작위 방향). 귀환 단계에는 베이스캠프 안을 피한다.
    const creatureReturnPoint = (width: number, height: number, size: number): Point => {
      let angle = runtimeRandom(runtime) * Math.PI * 2;
      let distance = Math.hypot(width, height) * .58 + 70 + runtimeRandom(runtime) * 80;
      let point = { x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance };
      for (let attempt = 0; runtime.baseCampGuideShown && attempt < 8 && isInsideBaseCamp(point, runtime.baseCamp, runtime.stage, size + 12); attempt += 1) {
        angle = runtimeRandom(runtime) * Math.PI * 2;
        distance += 56 + runtimeRandom(runtime) * 44;
        point = { x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance };
      }
      return point;
    };

    const spawnCrabRush = (width: number, height: number) => {
      const template = MUDFLAT_CREATURES.find((item) => item.id === "small-crab");
      const rows = mudflatCrabRushRows(runtime.stage);
      const crabsPerRow = mudflatCrabRushCrabsPerRow(runtime.stage, runtime.elapsed);
      if (!template || rows <= 0 || crabsPerRow <= 0) return;
      const sourceAngle = runtimeRandom(runtime) * Math.PI * 2;
      const forwardX = -Math.cos(sourceAngle);
      const forwardY = -Math.sin(sourceAngle);
      const sideX = -forwardY;
      const sideY = forwardX;
      const edgeDistance = Math.hypot(width, height) * .6 + 80;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < crabsPerRow; column += 1) {
          const lateral = (column - (crabsPerRow - 1) / 2) * 38;
          const depth = row * 58;
          const point = {
            x: runtime.player.x + Math.cos(sourceAngle) * (edgeDistance + depth) + sideX * lateral,
            y: runtime.player.y + Math.sin(sourceAngle) * (edgeDistance + depth) + sideY * lateral,
          };
          runtime.creatures.push(eventCreatureFromTemplate(template, point, "crab-line", {
            movement: "still", speed: 218 + runtime.stage * 7,
            chargeX: forwardX, chargeY: forwardY, eventLife: 9,
            movementAngle: Math.atan2(forwardY, forwardX), facing: forwardX >= 0 ? 1 : -1,
          }));
        }
      }
    };

    const spawnMudZombieEvent = (width: number, height: number) => {
      const template = MUDFLAT_CREATURES.find((item) => item.id === "small-crab");
      const count = mudflatMudZombieCount(runtime.stage);
      if (!template || count <= 0) return;
      for (let index = 0; index < count; index += 1) {
        const angle = runtimeRandom(runtime) * Math.PI * 2;
        const minimum = 105;
        const distance = minimum + runtimeRandom(runtime) * Math.max(180, Math.hypot(width, height) * .54);
        const point = { x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance };
        runtime.creatures.push(eventCreatureFromTemplate(template, point, "mud-zombie", {
          movement: "chase", speed: (112 + runtime.stage * 5) * (.88 + runtimeRandom(runtime) * .24),
          emergeSeconds: .55 + runtimeRandom(runtime) * 1.45,
        }));
      }
    };

    const spawnJellyfish = (width: number, height: number) => {
      const angle = runtimeRandom(runtime) * Math.PI * 2;
      const distance = Math.hypot(width, height) * .56 + 48;
      runtime.creatures.push({
        id: sequenceRef.current++, type: "jellyfish", name: "해파리", family: "hazard", icon: "◌", color: "#8bc6dc",
        x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance,
        hp: 1000, maxHp: 1000, speed: 34 + runtime.stage * 1.5, size: 25, xp: 0, score: 0,
        saltHit: 0, hitFlash: 0, phase: runtimeRandom(runtime) * Math.PI * 2, age: 0,
        movement: "wander", movementAngle: angle + Math.PI, movementClock: 1.4,
        eventKind: "jellyfish", uncollectible: true,
      });
    };

    const revealRockCreature = (rock: Rock, finding: NonNullable<ReturnType<typeof mudflatRockCreatureForRoll>>) => {
      const template = MUDFLAT_CREATURES.find((item) => item.id === finding.type);
      if (!template) return;
      const crabSpeed = MUDFLAT_CREATURES.find((item) => item.id === "crab")?.speed ?? 34;
      const revealAngle = runtimeRandom(runtime) * Math.PI * 2;
      const offset = Math.max(8, rock.radius * .38);
      const revealedCreature: Creature = {
        ...template,
        id: sequenceRef.current++,
        type: template.id,
        name: finding.name,
        x: rock.x + Math.cos(revealAngle) * offset,
        y: rock.y + Math.sin(revealAngle) * offset,
        hp: template.hp,
        maxHp: template.hp,
        speed: finding.type === "pufferfish" ? template.speed : ((finding.type === "shrimp" || finding.type === "large-shrimp") ? crabSpeed * (1 + runtime.elapsed / 750) * 1.12 : template.speed) * stageStats.creatureSpeedMultiplier,
        saltHit: 0,
        hitFlash: .18,
        phase: runtimeRandom(runtime) * Math.PI * 2,
        age: 0,
        movement: finding.movement as CreatureMovement,
        movementAngle: revealAngle,
        movementClock: 1,
        ovalDirection: runtimeRandom(runtime) < .5 ? -1 : 1,
      };
      if (runtime.baseCampGuideShown) keepCreatureOutsideBaseCamp(revealedCreature, runtime.baseCamp, runtime.stage);
      runtime.creatures.push(revealedCreature);
      runtime.bursts.push({ id: sequenceRef.current++, x: rock.x, y: rock.y, life: .62, maxLife: .62, color: template.color, size: rock.radius + 5 });
      runtime.floatTexts.push({ id: sequenceRef.current++, x: rock.x, y: rock.y - 20, life: 1.05, text: `${finding.name} 발견!`, color: "#fff0a8" });
    };

    const campObstacleAllowed = (point: Point, clearance: number) => mudflatCampObstacleAllowed(
      point, runtime.baseCamp, baseCampDimensions(runtime.stage), runtime.baseCampGuideShown, clearance,
    );
    const addRock = (rock: Rock) => {
      if (!campObstacleAllowed(rock, rock.radius + 20)) return false;
      runtime.rocks.push(rock);
      return true;
    };

    const spawnRock = (width: number, height: number) => {
      const angle = runtimeRandom(runtime) * Math.PI * 2;
      const distance = 105 + runtimeRandom(runtime) * Math.max(160, Math.hypot(width, height) * .58);
      addRock({
        id: sequenceRef.current++,
        x: runtime.player.x + Math.cos(angle) * distance,
        y: runtime.player.y + Math.sin(angle) * distance,
        radius: 17 + runtimeRandom(runtime) * 9,
        tone: runtimeRandom(runtime),
      });
    };

    const spawnClamHole = (width: number, height: number) => {
      const angle = runtimeRandom(runtime) * Math.PI * 2;
      const distance = 70 + runtimeRandom(runtime) * Math.max(150, Math.hypot(width, height) * .52);
      const kind: ClamHole["kind"] = runtime.stage === GAEBUL_STAGE && runtimeRandom(runtime) < GAEBUL_SPAWN_CHANCE ? "gaebul" : "clam";
      const deepMudPoint = kind === "gaebul" ? randomDeepMudPointNear(runtime.player, width, height, () => runtimeRandom(runtime)) : null;
      const hole = {
        id: sequenceRef.current++,
        x: deepMudPoint?.x ?? runtime.player.x + Math.cos(angle) * distance,
        y: deepMudPoint?.y ?? runtime.player.y + Math.sin(angle) * distance,
        radius: kind === "gaebul" ? 10 + runtimeRandom(runtime) * 3 : 8 + runtimeRandom(runtime) * 3,
        progress: 0,
        kind,
        angle: runtimeRandom(runtime) * Math.PI,
      };
      if (campObstacleAllowed(hole, 48)) runtime.clamHoles.push(hole);
    };

    const damageCreature = (creature: Creature, damage: number, hitFlash = .12) => {
      if (runtime.baseCampGuideShown && isInsideBaseCamp(runtime.player, runtime.baseCamp, runtime.stage)) return;
      const safeDamage = Math.max(0, Number(damage) || 0);
      if (safeDamage <= 0 || creature.hp <= 0) return;
      const hitPoint = { x: creature.x, y: creature.y };
      creature.hp -= safeDamage;
      // 같이 하기: 남이 맡은 생물이면 피해량을 주인에게 보낸다(주인이 체력을 깎는다).
      if (creature.coopOwner !== undefined) coopRef.current?.hit(creature, safeDamage);
      creature.hitFlash = Math.max(creature.hitFlash, hitFlash);
      if (creature.uncollectible && creature.eventKind === "jellyfish" && creature.hp <= 0) {
        const awayX = creature.x - runtime.player.x;
        const awayY = creature.y - runtime.player.y;
        const awayDistance = Math.hypot(awayX, awayY);
        const awayAngle = awayDistance > .001 ? Math.atan2(awayY, awayX) : creature.movementAngle;
        creature.x += Math.cos(awayAngle) * 470;
        creature.y += Math.sin(awayAngle) * 470;
        creature.hp = creature.maxHp;
        creature.movementAngle = awayAngle;
        for (const net of runtime.castNets) net.caughtIds.delete(creature.id);
      }
      const roundedDamage = Math.round(safeDamage * 10) / 10;
      const damageText = Number.isInteger(roundedDamage) ? `-${roundedDamage}` : `-${roundedDamage.toFixed(1)}`;
      const horizontalJitter = (sequenceRef.current % 3 - 1) * 9;
      runtime.floatTexts.push({
        id: sequenceRef.current++, x: hitPoint.x + horizontalJitter, y: hitPoint.y - creature.size - 4,
        life: .62, text: damageText, color: DAMAGE_TEXT_COLOR, kind: "harvest",
      });
    };

    // 뻘권 넉백: 0.35초 동안 밀리며 자기 이동을 멈춘다. 바위에 부딪히면 멈추고 추가 피해,
    // 연쇄가 켜져 있으면 날아가다 닿은 해산물에 50% 피해와 같은 넉백을 전파한다.
    const advanceKnockback = (creature: Creature, dt: number) => {
      const life = creature.knockbackLife ?? 0;
      if (life <= 0) return;
      const step = Math.min(1, dt / life);
      const moveX = (creature.knockbackX ?? 0) * step; const moveY = (creature.knockbackY ?? 0) * step;
      creature.x += moveX; creature.y += moveY;
      creature.knockbackX = (creature.knockbackX ?? 0) - moveX; creature.knockbackY = (creature.knockbackY ?? 0) - moveY;
      creature.knockbackLife = Math.max(0, life - dt);
      if (Math.abs(moveX) > .001) creature.facing = moveX > 0 ? -1 : 1;
      const rock = runtime.rocks.find((item) => item.lift === undefined && Math.hypot(item.x - creature.x, item.y - creature.y) <= item.radius + creature.size);
      if (rock) {
        creature.knockbackLife = 0;
        rock.impact = .3;
        // 바위에 꽂히면 미뤄 둔 뻘권 피해와 바위 추가 피해를 한 번에 준다.
        damageCreature(creature, (creature.knockbackPendingDamage ?? 0) + (creature.knockbackRockBonus ?? 0), .18);
        delete creature.knockbackPendingDamage;
        runtime.bursts.push({ id: sequenceRef.current++, x: creature.x, y: creature.y, life: .32, maxLife: .32, color: "#d8cbb4", size: creature.size + 10 });
      }
      if (creature.knockbackChain && creature.knockbackLife > 0) {
        for (const other of runtime.creatures) {
          if (other === creature || other.hp <= 0 || other.knockbackCast === creature.knockbackCast) continue;
          if (castNetMovementMultiplier(other, runtime.castNets) === 0) continue;
          if (Math.hypot(other.x - creature.x, other.y - creature.y) > creature.size + other.size) continue;
          const chainDamage = (creature.knockbackDamage ?? 0) * MUDFLAT_SMASH_CHAIN_RATIO;
          // 연쇄로 맞은 생물도 밀려난 뒤에 피해를 받는다.
          other.hitFlash = Math.max(other.hitFlash, .16);
          other.knockbackPendingDamage = chainDamage;
          const scale = other.boss ? .5 : 1;
          other.knockbackX = (creature.knockbackX ?? 0) * scale; other.knockbackY = (creature.knockbackY ?? 0) * scale;
          other.knockbackLife = creature.knockbackLife; other.knockbackCast = creature.knockbackCast;
          other.knockbackDamage = chainDamage; other.knockbackRockBonus = creature.knockbackRockBonus; other.knockbackChain = true;
        }
      }
      if (creature.knockbackLife <= 0) {
        // 밀림이 끝나는 순간 미뤄 둔 피해를 준다(바위에 꽂힌 경우는 위에서 이미 줬다).
        delete creature.knockbackDelay;
        if ((creature.knockbackPendingDamage ?? 0) > 0) damageCreature(creature, creature.knockbackPendingDamage ?? 0, .2);
        delete creature.knockbackPendingDamage;
        delete creature.knockbackX; delete creature.knockbackY; delete creature.knockbackLife;
        delete creature.knockbackDamage; delete creature.knockbackRockBonus; delete creature.knockbackChain;
      }
    };
    // 소쿠리의 달인: 충전된 소쿠리가 단발 피해 하나를 막는다. 모기떼·전기 스파크
    // 자기 피해·밀물·출혈·깊은 구역 지속 피해는 호출 쪽에서 blockable=false로 제외한다.
    const tryGuardBasketBlock = (reason: string) => {
      const level = runtime.mode === "normal" ? (runtime.levels["guard-basket"] ?? 0) : 0;
      if (level <= 0) return false;
      if (runtime.guardBasketInvulnerable > 0) return true;
      if (runtime.guardBasketCharges <= 0) return false;
      const guard = mudflatGuardBasketStats(level);
      runtime.guardBasketCharges -= 1; runtime.guardBasketFlashLife = .6;
      if (guard.bleedStop) runtime.bleedSeconds = 0;
      if (guard.invulnerableSeconds > 0) runtime.guardBasketInvulnerable = guard.invulnerableSeconds;
      runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, life: .4, maxLife: .4, color: "#f3d38a", size: 32 });
      runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 4, life: .8, text: "막음", color: "#f3d38a", kind: "playerDamage" });
      runtime.playerMessage = "소쿠리로 막아냈다!"; runtime.playerMessageLife = 1.6; runtime.playerMessageOpacity = 1;
      if (supervisorRef.current) appendSupervisorEvent("guard-blocked", `${reason} · 소쿠리 방어`, runtime);
      return true;
    };
    const damagePlayer = (damage: number, color = PLAYER_DAMAGE_TEXT_COLOR, reason = "피해 누적", blockable = true) => {
      const safeDamage = Math.max(0, Math.round((Number(damage) || 0) * 100) / 100);
      if (!safeDamage || runtime.deathClock !== undefined) return false;
      // 같이 하기: 기술을 고르거나 멈춰 둔 동안에는 세상이 계속 돌아가므로, 그동안은 피해를 받지 않는다.
      // 이 보호는 밀물 10초 전에 끝난다. 멈춘 채로 밀물을 넘기며 버틸 수는 없다.
      if (coopRef.current && runtime.paused && mudflatCoopHoldAllowed(runtime.elapsed, MUDFLAT_RUN_SECONDS)) return false;
      if (blockable && tryGuardBasketBlock(reason)) return false;
      if (supervisorRef.current) supervisorLastDamageRef.current = reason;
      runtime.player.hp = Math.max(0, runtime.player.hp - safeDamage);
      if (supervisorRef.current) appendSupervisorEvent("damage", `${reason} · -${safeDamage}`, runtime);
      runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, life: .42, maxLife: .42, color, size: 25 });
      const damageLabel = Number.isInteger(safeDamage) ? String(safeDamage) : safeDamage.toFixed(1);
      runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 4, life: .78, text: `-${damageLabel}`, color: PLAYER_DAMAGE_TEXT_COLOR, kind: "playerDamage" });
      return true;
    };
    // 피격 경험(게·새우·바위·돌발 물살·모기떼·복어): 막히지 않은 피해에서만 기록하고, 조건이 완성되면 발견 문구를 띄운다.
    const markHitExperience = (kind: "crab" | "shrimp" | "rock" | "tide" | "mosquito" | "pufferfish" | null) => {
      if (!kind || runtime.mode !== "normal") return;
      const key = kind === "crab" ? "hitByCrab" : kind === "shrimp" ? "hitByShrimp" : kind === "rock" ? "hitByRock" : kind === "tide" ? "hitByTide" : kind === "mosquito" ? "hitByMosquito" : "hitByPufferfish";
      if (runtime[key]) return;
      const before = mudflatAdvancedSkillUnlocks(runtime.skillInventory, runtime);
      runtime[key] = true;
      if (mudflatNewUnlocks(before, mudflatAdvancedSkillUnlocks(runtime.skillInventory, runtime))) runtime.discoveryMessageLife = 3;
    };

    const showPlayerMessage = (message: string, life: number, opacity = 1) => {
      runtime.playerMessage = message;
      runtime.playerMessageLife = life;
      runtime.playerMessageOpacity = opacity;
    };

    const showTutorialDamageAndReset = (message: string, safePoint: Point) => {
      if (runtime.player.damageCooldown > 0) return;
      damagePlayer(1, "#ff7868", "피해 누적", false);
      runtime.player.hp = runtime.player.maxHp;
      runtime.player.damageCooldown = .62;
      runtime.player.x = safePoint.x;
      runtime.player.y = safePoint.y;
      runtime.player.walking = false;
      resetMovementInput();
      showPlayerMessage(message, 3.1);
    };

    const showCatchFullMessage = () => {
      if (runtime.catchFullNoticeClock > 0) return;
      showPlayerMessage(CATCH_FULL_MESSAGE, 1.2);
      runtime.catchFullNoticeClock = 15;
    };

    const setFirstMoveGuideStep = (guide: FirstMoveGuide, step: FirstMoveGuideStep) => {
      guide.step = step;
      guide.stepClock = 0;
      if (step === "catch") showPlayerMessage(runtime.mode === "kids" ? "좋아요. 이번엔 채집 효과가 닿도록 게 가까이 가봐요." : "좋아요. 이번엔 집게 끝으로 게를 건드려봐요.", 2.4);
      else if (step === "dig") showPlayerMessage("잘했어요. 구멍 위에 서서 호미질해봐요.", 2.4);
      else if (step === "avoid") showPlayerMessage("조개 채집 완료! 호미질 레벨이 높을수록 좋은 결과 확률이 올라가요. 이제 돌을 피해 안전 지점으로 가요.", 3.6);
      else if (step === "done") showPlayerMessage(`연습 완료! 이제 ${runtime.stage}스테이지 시간이 시작됩니다.`, 2.4);
    };

    const ensureFirstMoveGuideObjects = () => {
      const guide = runtime.firstMoveGuide;
      if (!guide || guide.step === "done") return;
      if (guide.step === "catch" && !runtime.creatures.some((item) => item.id === guide.catchCreatureId)) {
        const template = MUDFLAT_CREATURES.find((item) => item.id === "small-crab")!;
        guide.catchCreatureId = sequenceRef.current++;
        runtime.creatures.push({
          ...template,
          id: guide.catchCreatureId,
          type: template.id,
          x: guide.catchPoint.x,
          y: guide.catchPoint.y,
          hp: 1.2,
          maxHp: 1.2,
          speed: 0,
          saltHit: 0,
          hitFlash: 0,
          phase: 0,
          age: 0,
          movement: "still",
          movementAngle: Math.PI,
          movementClock: 99,
        });
      }
      if (guide.step === "dig" && !runtime.clamHoles.some((hole) => hole.id === guide.digHoleId)) {
        guide.digHoleId = sequenceRef.current++;
        runtime.clamHoles.push({
          id: guide.digHoleId,
          x: guide.digPoint.x,
          y: guide.digPoint.y,
          radius: 10,
          progress: 0,
          kind: "clam",
          angle: -.3,
        });
      }
      if (guide.step === "avoid" && !runtime.rocks.some((rock) => rock.id === guide.avoidRockId)) {
        guide.avoidRockId = sequenceRef.current++;
        addRock({
          id: guide.avoidRockId,
          x: guide.avoidRockPoint.x,
          y: guide.avoidRockPoint.y,
          radius: 23,
          tone: .72,
        });
      }
    };

    const advanceFirstMoveGuide = (dt: number) => {
      const guide = runtime.firstMoveGuide;
      if (!guide || guide.step === "done") return;
      guide.stepClock += dt;
      const caughtTutorialCrab = guide.step === "catch" && guide.catchCreatureId > 0 && !runtime.creatures.some((item) => item.id === guide.catchCreatureId);
      const dugTutorialHole = guide.step === "dig" && guide.digHoleId > 0 && !runtime.clamHoles.some((hole) => hole.id === guide.digHoleId);
      if (guide.step === "move" && Math.hypot(runtime.player.x - guide.moveTarget.x, runtime.player.y - guide.moveTarget.y) <= FIRST_MOVE_GUIDE_TARGET_RADIUS) {
        setFirstMoveGuideStep(guide, "catch");
        ensureFirstMoveGuideObjects();
      } else if (caughtTutorialCrab) {
        setFirstMoveGuideStep(guide, "dig");
        ensureFirstMoveGuideObjects();
      } else if (dugTutorialHole) {
        setFirstMoveGuideStep(guide, "avoid");
        ensureFirstMoveGuideObjects();
      } else if (guide.step === "avoid" && Math.hypot(runtime.player.x - guide.avoidTarget.x, runtime.player.y - guide.avoidTarget.y) <= FIRST_MOVE_GUIDE_TARGET_RADIUS) {
        runtime.rocks = runtime.rocks.filter((rock) => rock.id !== guide.avoidRockId);
        setFirstMoveGuideStep(guide, "done");
        runtime.spawnClock = 0;
        runtime.clamSpawnClock = 0;
        runtime.rockSpawnClock = 0;
      } else ensureFirstMoveGuideObjects();
    };

    const damageAndCollect = () => {
      const defeated = runtime.creatures.filter((item) => item.hp <= 0 && !item.uncollectible);
      if (defeated.length) {
        const catchCapacity = mudflatCatchCapacity(runtime.equipment.cooler ?? 0);
        for (const item of defeated) {
          // 같이 하기: 내 생물을 동료가 잡았으면 조과·경험치는 동료 몫이다. 남의 생물을 내가 잡았으면 주인이 뺄 때까지 다시 만들지 않게 표시한다.
          if (item.coopTaken) { runtime.bursts.push({ id: sequenceRef.current++, x: item.x, y: item.y, life: .5, maxLife: .5, color: item.color, size: item.size, kind: "harvest" }); continue; }
          if (item.coopOwner !== undefined) coopRef.current?.taken(item);
          if (runtime.caught < catchCapacity) {
            runtime.caught += 1; runtime.catchScore += item.score;
            runtime.basket[item.type] = (runtime.basket[item.type] ?? 0) + 1;
            if (item.boss) {
              runtime.bossCaught = true;
              if (supervisorRef.current) appendSupervisorEvent("boss-caught", "대왕 박하지 포획", runtime);
            }
          } else showCatchFullMessage();
          if (item.requiresHeadlamp) runtime.headlampSpawnClock = Math.max(runtime.headlampSpawnClock, 4.8);
          // A full container prevents selling the catch, not learning from it.
          runtime.pickups.push(createExperiencePickup(sequenceRef.current++, item.x, item.y, item.xp));
          runtime.bursts.push({ id: sequenceRef.current++, x: item.x, y: item.y, life: .5, maxLife: .5, color: item.color, size: item.size, kind: "harvest" });
        }
        runtime.creatures = runtime.creatures.filter((item) => item.hp > 0 || item.uncollectible);
      }
    };

    // 불구덩이 중복 피해 방지용: 해산물 id → 마지막으로 불구덩이 피해를 받은 원정 시각. 구덩이가 모두 꺼지면 비운다.
    const firePitHitAt = new Map<number, number>();
    // 플레이어가 지금 파고 있는 구멍. 반경 안에 구멍이 여럿일 때 파던 구멍을 계속 파게 하는 데 쓴다(저장하지 않음).
    let playerDigHoleId = 0;
    const update = (dt: number, width: number, height: number) => {
      // 같이 하기에서는 한 사람이 멈춰도 세상이 멈추지 않는다. 기술 선택·일시정지 중에는 내 캐릭터만 멈추고 피해를 받지 않는다(coopHold).
      const coop = coopRef.current;
      // 팀의 시계는 멈추지 않으므로 밀물 10초 전에는 멈춤을 풀어 베이스캠프로 돌아갈 수 있게 한다(나가기 창은 열어 둔다).
      const coopHoldAllowed = !coop || mudflatCoopHoldAllowed(runtime.elapsed, MUDFLAT_RUN_SECONDS);
      if (coop && runtime.paused && !runtime.ended && !coopHoldAllowed && !exitOpenRef.current) coopReleaseRef.current();
      const coopHold = Boolean(coop) && runtime.paused;
      if (runtime.ended || (runtime.paused && !coop)) return;
      let creatureLoad = runtime.creatures.length;
      if (coop) {
        // 받은 내용 반영: 남이 맡은 생물 목록, 내 생물이 동료에게 맞은 피해, 원정 시계, 팀 공용 대피처.
        const synced = coop.sync(runtime.creatures, () => sequenceRef.current++);
        runtime.creatures = synced.creatures;
        for (const hit of synced.hits) {
          const target = runtime.creatures.find((creature) => creature.id === hit.id && creature.coopOwner === undefined);
          if (!target || target.hp <= 0) continue;
          target.hp -= hit.damage; target.hitFlash = Math.max(target.hitFlash, .12);
          if (target.hp > 0) continue;
          if (!target.uncollectible) { target.coopTaken = true; continue; }
          // 잡을 수 없는 생물(해파리)은 때린 동료에게서 멀리 밀려나 체력을 되찾는다.
          const hitter = coop.peers.get(hit.from);
          const awayAngle = hitter ? Math.atan2(target.y - hitter.y, target.x - hitter.x) : target.movementAngle;
          target.x += Math.cos(awayAngle) * 470; target.y += Math.sin(awayAngle) * 470;
          target.hp = target.maxHp; target.movementAngle = awayAngle;
        }
        if (synced.bossSeen) runtime.bossSpawned = true;
        coop.advance(dt);
        const latestElapsed = coop.latestElapsed();
        if (latestElapsed - runtime.elapsed > .6) runtime.elapsed = latestElapsed;
        const sharedHill = coop.authorityHill();
        if (sharedHill && sharedHill.cycle >= 0 && (sharedHill.cycle > runtime.lastHillCycle
          || (sharedHill.cycle === runtime.lastHillCycle && Math.hypot(sharedHill.x - runtime.safeZone.x, sharedHill.y - runtime.safeZone.y) > 2))) {
          runtime.lastHillCycle = sharedHill.cycle; runtime.safeZone = { x: sharedHill.x, y: sharedHill.y }; runtime.safeZoneTransition = .72;
        }
        let ownedCreatures = 0;
        for (const creature of runtime.creatures) if (creature.coopOwner === undefined) ownedCreatures += 1;
        creatureLoad = mudflatCoopCreatureLoad(ownedCreatures, coop.playerCount());
      }
      const tutorialActiveAtFrame = firstMoveGuideActive(runtime);
      if (tutorialActiveAtFrame) runtime.tutorialElapsed += dt;
      else {
        runtime.elapsed += dt;
        const guide = runtime.firstMoveGuide;
        if (guide?.step === "done") {
          const previousClock = guide.stepClock;
          guide.stepClock += dt;
          if (previousClock < 2.65 && guide.stepClock >= 2.65) showPlayerMessage("일단 저 구멍들을 파봐야겠다.", 3);
          if (guide.stepClock > 6.5) runtime.firstMoveGuide = null;
        }
      }
      const actionTime = runtimeActionTime(runtime);
      runtime.player.damageCooldown = Math.max(0, runtime.player.damageCooldown - dt);
      runtime.headlampSpawnClock = Math.max(0, runtime.headlampSpawnClock - dt); runtime.hoeEffect = Math.max(0, runtime.hoeEffect - dt);
      runtime.electricPulseLife = Math.max(0, runtime.electricPulseLife - dt); runtime.discoveryMessageLife = Math.max(0, runtime.discoveryMessageLife - dt); runtime.playerMessageLife = Math.max(0, runtime.playerMessageLife - dt); runtime.catchFullNoticeClock = Math.max(0, runtime.catchFullNoticeClock - dt);
      if (runtime.bleedSeconds > 0) {
        const bleed = mudflatPufferBleedStep(runtime.bleedSeconds, runtime.bleedTickClock, dt);
        runtime.bleedSeconds = bleed.seconds; runtime.bleedTickClock = bleed.tickClock;
        for (let tick = 0; tick < bleed.ticks; tick += 1) {
          if (damagePlayer(mudflatBleedDamage(runtime.player.maxHp), "#ff695f", "복어 출혈", false)) markHitExperience("pufferfish");
        }
      }
      if (runtime.jellyPoisonSeconds > 0) {
        const activePoisonTime = Math.min(dt, runtime.jellyPoisonSeconds);
        runtime.jellyPoisonSeconds = Math.max(0, runtime.jellyPoisonSeconds - activePoisonTime);
        runtime.jellyPoisonTickClock -= activePoisonTime;
        let poisonTicks = 0;
        while (runtime.jellyPoisonTickClock <= 0 && poisonTicks < 10) {
          runtime.jellyPoisonTickClock += 1;
          poisonTicks += 1;
        }
        for (let tick = 0; tick < poisonTicks; tick += 1) damagePlayer(mudflatJellyfishPoisonDamage(), "#8e82d9", "해파리 독성 피해");
        if (runtime.jellyPoisonSeconds <= 0) runtime.jellyPoisonTickClock = 1;
      }

      let inputX = joystickRef.current.x;
      let inputY = joystickRef.current.y;
      const keys = runtime.deathClock !== undefined ? new Set<string>() : keysRef.current;
      if (runtime.deathClock !== undefined) { inputX = 0; inputY = 0; }
      if (keys.has("ArrowLeft") || keys.has("KeyA")) inputX -= 1;
      if (keys.has("ArrowRight") || keys.has("KeyD")) inputX += 1;
      if (keys.has("ArrowUp") || keys.has("KeyW")) inputY -= 1;
      if (keys.has("ArrowDown") || keys.has("KeyS")) inputY += 1;
      const inWaterChannel = stageProfile.waterChannels && mudflatInWaterChannel(runtime.player.x, runtime.player.y, runtime.stage);
      const stageTide = mudflatStageTideState(runtime.elapsed, stageProfile.tideInterval);
      if (supervisorRef.current) {
        const decisionState = supervisorDecisionRef.current;
        decisionState.clock -= dt;
        if (decisionState.clock <= 0) {
          const tideInterval = stageProfile.tideInterval;
          const phase = tideInterval > 0 ? runtime.elapsed % tideInterval : 0;
          const secondsToTide = !(tideInterval > 0) || runtime.elapsed >= MUDFLAT_RUN_SECONDS ? Infinity
            : runtime.elapsed < tideInterval ? tideInterval + 1 - runtime.elapsed
              : phase <= 1 ? Math.max(0, 1 - phase) : tideInterval - phase + 1;
          const decision = decideMudflatSupervisorMove({
            player: runtime.player,
            stage: runtime.stage,
            elapsed: runtime.elapsed,
            creatures: runtime.creatures.filter((creature) => isCreatureRevealed(creature)
              && Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= 720),
            pickups: runtime.pickups,
            rocks: runtime.rocks,
            fallingRocks: runtime.fallingRocks,
            clamHoles: runtime.clamHoles.filter((hole) => !runtime.hoeBots.some((unit) => unit.targetHoleId === hole.id)),
            bleedSeconds: runtime.bleedSeconds,
            contactDamage: (runtime.mode === "normal" ? 9 : 7) + stageStats.contactDamageBonus + Math.floor(runtime.elapsed / 70),
            // 대왕 박하지 기술(3단계부터): 돌진·점프 공격을 내다보고 피할 수 있게 이 단계의 기술 목록과 수치를 넘긴다.
            // 기술 상태(준비 시간·쉬는 시간·돌진 방향·착지 지점)는 생물 정보에 들어 있다.
            bossSkillIds: runtime.mode === "normal" ? mudflatBossSkills(runtime.stage) : [],
            bossSkillStats: mudflatBossSkillStats(runtime.stage),
            pickupRadius: mudflatPickupRadius(runtime.levels.basket ?? 0, runtime.equipment.cooler ?? 0),
            rockerLevel: runtime.levels.rocker ?? 0,
            rockReach: mudflatTongStats(runtime.levels.tongs ?? 1).reach,
            // 일반 게는 지금 집게가 실제로 닿는 거리 구간에서 잡는다(집게가 없는 모드는 0: 예전 고정 거리).
            tongReach: runtime.mode === "normal" && (runtime.levels.tongs ?? 0) > 0 ? mudflatTongStats(runtime.levels.tongs).reach : 0,
            tongRotationSpeed: mudflatTongStats(runtime.levels.tongs ?? 1).rotationSpeed,
            // 집게 끝이 지금 가리키는 방향(대왕 박하지 둘레를 집게 회전에 맞춰 돌 때 쓴다). 루미는 몸짓에 따라 달라 넘기지 않는다.
            tongAngle: characterId === "lumi" ? undefined : actionTime * mudflatTongStats(runtime.levels.tongs ?? 1).rotationSpeed,
            playerSpeed: decisionState.playerSpeed > 0 ? decisionState.playerSpeed : runtime.player.speed * mudflatBootsSpeedMultiplier(runtime.levels.boots ?? 0),
            memory: decisionState.memory,
            activeRockId: runtime.rockFlipEffect?.rockId,
            lockedTargetKind: runtime.elapsed < decisionState.targetLockUntil ? decisionState.targetKind : null,
            lockedTargetId: runtime.elapsed < decisionState.targetLockUntil ? decisionState.targetId : null,
            safeZone: stageProfile.safeZone !== "none" ? runtime.safeZone : null,
            secondsToTide,
            baseCampGuideShown: runtime.baseCampGuideShown,
            baseCamp: runtime.baseCamp,
            emptySeafoodRisk: runtime.emptySeafoodSeconds / Math.max(.35, stageProfile.coldThresholdMultiplier),
            retreatDirection: { x: -decisionState.lastTravelX, y: -decisionState.lastTravelY },
            terrainRisk: (point: Point) => deepMudStrengthAtPoint(point, runtime.stage).strength
              + (stageProfile.waterChannels && mudflatInWaterChannel(point.x, point.y, runtime.stage) ? .65 : 0),
          });
          for (const item of decision.released ?? []) {
            const reason = item.reason === "unreachable" ? "도달 경로 없음"
              : item.reason === "no-progress" ? "진전 없음"
                : item.reason === "hp-stall" ? "체력이 줄지 않음"
                  : item.reason === "boss-out-of-time" ? "제시간에 잡기 어려움" : "추격 거리 초과";
            appendSupervisorEvent("target-released", `${item.kind} ${item.id ?? "-"} · ${reason}`, runtime);
          }
          const previousIntent = decisionState.intent;
          const previousTargetKind = decisionState.targetKind;
          const previousTargetId = decisionState.targetId;
          const previousRawMagnitude = Math.hypot(decisionState.rawX, decisionState.rawY);
          const rawMagnitude = Math.hypot(decision.x, decision.y);
          const sameTarget = previousTargetKind === decision.targetKind && previousTargetId === decision.targetId;
          if (sameTarget && previousRawMagnitude > .35 && rawMagnitude > .35) {
            const headingDot = (decisionState.rawX * decision.x + decisionState.rawY * decision.y) / (previousRawMagnitude * rawMagnitude);
            if (headingDot < -.25) {
              if (runtime.elapsed - decisionState.flipWindowStarted > 1.2) {
                decisionState.flipWindowStarted = runtime.elapsed;
                decisionState.flipCount = 0;
              }
              decisionState.flipCount += 1;
              if (decisionState.flipCount >= 3 && runtime.elapsed - decisionState.lastMovementWarningAt > 2) {
                decisionState.lastMovementWarningAt = runtime.elapsed;
                appendSupervisorEvent("movement-warning", `동일 목표에서 방향 급반전 ${decisionState.flipCount}회`, runtime);
              }
            }
          } else if (!sameTarget) {
            decisionState.flipWindowStarted = runtime.elapsed;
            decisionState.flipCount = 0;
          }
          decisionState.clock = MUDFLAT_SUPERVISOR_DECISION_SECONDS;
          decisionState.rawX = decision.x;
          decisionState.rawY = decision.y;
          const stopForAction = rawMagnitude <= .05;
          // 게가 집게 거리보다 가까이 들어와 물러날 때도 섞지 않고 바로 최대 속도로 움직인다.
          const emergencyMove = decision.danger > 1000 || Boolean(decision.urgent) || ["camp", "safe-zone", "seafood-search"].includes(decision.targetKind);
          if (stopForAction || emergencyMove) {
            decisionState.x = decision.x;
            decisionState.y = decision.y;
          } else {
            const blend = .38;
            decisionState.x = decisionState.x * (1 - blend) + decision.x * blend;
            decisionState.y = decisionState.y * (1 - blend) + decision.y * blend;
            const blendedMagnitude = Math.hypot(decisionState.x, decisionState.y);
            if (blendedMagnitude > 1) {
              decisionState.x /= blendedMagnitude;
              decisionState.y /= blendedMagnitude;
            }
          }
          decisionState.targetKind = decision.targetKind;
          decisionState.targetId = decision.targetId;
          decisionState.targetDistance = decision.targetDistance;
          decisionState.desiredDistance = decision.desiredDistance;
          decisionState.danger = decision.danger;
          decisionState.targetPoint = decision.targetPoint;
          if (!sameTarget) {
            const lockSeconds = decision.targetKind === "clam" ? 14
              : decision.targetKind === "rock" ? 10
                : decision.targetKind === "creature" ? 4
                  : decision.targetKind === "pickup" ? 2.5 : 0;
            decisionState.targetLockUntil = runtime.elapsed + lockSeconds;
          }
          if (decision.targetKind !== "seafood-search" && Math.hypot(decision.x, decision.y) > .2) {
            decisionState.lastTravelX = decision.x;
            decisionState.lastTravelY = decision.y;
          }
          if (decisionState.intent !== decision.intent) {
            decisionState.intent = decision.intent;
          }
          decisionState.bleedCure = Boolean(decision.bleedCure);
          if (previousIntent !== decision.intent || previousTargetKind !== decision.targetKind || previousTargetId !== decision.targetId) {
            appendSupervisorEvent("decision", `${decision.targetKind} · ${decision.intent}`, runtime);
          }
        }
        inputX = decisionState.x;
        inputY = decisionState.y;
        // 사망 연출 중에는 감독 AI도 움직이지 않는다.
        if (runtime.deathClock !== undefined) { inputX = 0; inputY = 0; }
      }
      if (coopHold) { inputX = 0; inputY = 0; }
      const inputLength = Math.hypot(inputX, inputY);
      if (inputLength > 1) { inputX /= inputLength; inputY /= inputLength; }
      const tideSurge = stageTide.fill;
      const inHill = stageProfile.safeZone !== "none" && Math.hypot(runtime.player.x - runtime.safeZone.x, runtime.player.y - runtime.safeZone.y) <= 112;
      const incomingTideSlow = tideSurge > 0 && !inHill ? .8 : 1;
      const deepMud = deepMudStrengthAtPoint(runtime.player, runtime.stage);
      const mudBootLevel = Math.max(runtime.levels.boots ?? 0, runtime.equipment.waders ?? 0);
      const mudRelief = mudflatBootsMudRelief(mudBootLevel);
      runtime.deepMudLock = Math.max(0, runtime.deepMudLock - dt);
      if (deepMud.strength > 0) {
        runtime.deepMudGauge = Math.min(1, runtime.deepMudGauge + dt * deepMud.strength * Math.max(.16, DEEP_MUD_GAUGE_RISE - mudRelief * .26));
      } else {
        runtime.deepMudGauge = Math.max(0, runtime.deepMudGauge - dt * (DEEP_MUD_GAUGE_DECAY + mudRelief * .34));
      }
      if (runtime.deepMudGauge >= 1 && runtime.deepMudLock <= 0) {
        runtime.deepMudLock = Math.max(.48, DEEP_MUD_STUCK_SECONDS - mudRelief * .42);
        runtime.deepMudGauge = Math.max(.34, .54 - mudRelief * .12);
        showPlayerMessage("발이 깊게 빠졌다!", 1.15);
        runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 8, life: .48, maxLife: .48, color: "#704f42", size: 34 });
        runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y - 30, life: .9, text: "발이 깊게 빠졌다!", color: "#ffe0aa" });
        if ("vibrate" in navigator) navigator.vibrate(28);
      }
      const deepMudSlow = deepMud.strength > 0 ? Math.max(.42 + mudRelief * .26, 1 - deepMud.strength * Math.max(.28, .6 - mudRelief * .28)) : 1;
      const stuckSlow = runtime.deepMudLock > 0 ? .16 + mudRelief * .16 : 1;
      const rawTerrainSpeed = stageProfile.mudSlow * (inWaterChannel ? .68 : 1) * incomingTideSlow;
      const terrainSpeed = mudflatTerrainSpeedMultiplier(rawTerrainSpeed, runtime.equipment.waders ?? 0);
      const tide = mudflatTideStats(runtime.elapsed, runtime.player.maxHp);
      const regularSpeed = runtime.player.speed * mudflatBootsSpeedMultiplier(runtime.levels.boots ?? 0) * terrainSpeed;
      const speed = (tide.active ? runtime.player.speed * tide.speedMultiplier : regularSpeed) * deepMudSlow * stuckSlow;
      if (supervisorRef.current) supervisorDecisionRef.current.playerSpeed = speed;
      runtime.player.x += inputX * speed * dt; runtime.player.y += inputY * speed * dt;
      // 바람은 의도된 난이도다. 호미질 중에도 똑같이 밀린다(버티려면 바람을 거슬러 움직여 구멍 반경 안에 머물러야 한다).
      if (stageProfile.wind > 0) {
        const windAngle = Math.sin(runtime.elapsed / 8 + runtime.stage) * .7 + runtime.stage * .31;
        runtime.player.x += Math.cos(windAngle) * stageProfile.wind * dt;
        runtime.player.y += Math.sin(windAngle) * stageProfile.wind * dt;
      }
      if (tide.guideVisible && !runtime.baseCampGuideShown) {
        runtime.baseCamp = mudflatReturnCampPosition(runtime.player, width, height, baseCampDimensions(runtime.stage));
        runtime.baseCampGuideShown = true;
        runtime.rocks = runtime.rocks.filter((rock) => campObstacleAllowed(rock, rock.radius + 20));
        runtime.clamHoles = runtime.clamHoles.filter((hole) => campObstacleAllowed(hole, 48));
        runtime.fallingRocks = runtime.fallingRocks.filter((rock) => campObstacleAllowed(rock, rock.radius + 20));
        showPlayerMessage("베이스캠프가 보인다. 귀환 준비하자.", 3);
      }
      const inBaseCamp = mudflatStopHarvestInCamp(runtime, baseCampDimensions(runtime.stage));
      if (!inBaseCamp) {
        runtime.hoeClock -= dt; runtime.netClock -= dt; runtime.castNetClock -= dt; runtime.electricClock -= dt;
        runtime.selfShockClock -= dt; runtime.rockTurnClock -= dt; runtime.harpoonClock -= dt; runtime.smashClock -= dt; runtime.fireballClock -= dt; runtime.flameBurstClock -= dt; runtime.frostTrailClock -= dt; runtime.frostWaveClock -= dt; runtime.chainLightningClock -= dt; runtime.thunderboltClock -= dt;
      }
      if (tide.active && inBaseCamp) { completeStage(runtime); return; }
      if (runtime.rockFlipEffect) {
        const completedEffect = runtime.rockFlipEffect;
        const target = runtime.rocks.find((rock) => rock.id === completedEffect.rockId);
        const tongReach = mudflatTongStats(runtime.levels.tongs ?? 1).reach;
        const stillInRange = target && Math.hypot(target.x - runtime.player.x, target.y - runtime.player.y) <= tongReach + target.radius;
        if (!stillInRange) {
          runtime.rockFlipEffect = null;
          runtime.rockTurnClock = mudflatRockTurnerStats(runtime.levels.rocker ?? 1).cooldown;
        } else {
          const activeEffect = runtime.rockFlipEffect;
          if (activeEffect) activeEffect.life = (activeEffect.life ?? 0) - dt;
        }
        if (runtime.rockFlipEffect && runtime.rockFlipEffect.life <= 0) {
          if (target) {
            const finding = mudflatRockCreatureForRoll(runtimeRandom(runtime), runtime.levels.rocker ?? 1);
            runtime.rocks = runtime.rocks.filter((rock) => rock.id !== target.id);
            runtime.rocksFlipped += 1;
            // 건곤대나이 해금 집계: 5단계 이후 일반 원정에서 돌뒤집개로 뒤집은 바위만 센다. 3번째에 발견 문구.
            if (runtime.mode === "normal" && runtime.stage >= MUDFLAT_ROCK_LIFT_UNLOCK_STAGE) {
              runtime.lateRockFlips += 1;
              if (runtime.lateRockFlips === MUDFLAT_ROCK_LIFT_UNLOCK_FLIPS) runtime.discoveryMessageLife = 3;
            }
            runtime.bursts.push({ id: sequenceRef.current++, x: target.x, y: target.y, life: .5, maxLife: .5, color: "#b89569", size: target.radius, kind: "harvest" });
            if (finding) revealRockCreature(target, finding);
            if (supervisorRef.current) appendSupervisorEvent("rock-flipped", finding ? `바위에서 ${finding.name} 발견` : "빈 바위 확인", runtime);
          }
          runtime.rockFlipEffect = null;
          runtime.rockTurnClock = mudflatRockTurnerStats(runtime.levels.rocker ?? 1).cooldown;
        }
      }
      if (tide.active) {
        runtime.tideDamageClock -= dt;
        while (runtime.tideDamageClock <= 0) {
          damagePlayer(tide.damagePerSecond, "#73d4ea", "밀물 귀환 실패", false);
          runtime.tideDamageClock += 1;
        }
        runtime.tideMessageClock -= dt;
        if (runtime.tideMessageClock <= 0) {
          showPlayerMessage(TIDE_RETURN_MESSAGE, 3);
          runtime.tideMessageClock += MUDFLAT_TIDE_MESSAGE_INTERVAL;
        }
        runtime.tideFlash = Math.max(runtime.tideFlash, .28);
      }
      runtime.player.walking = Math.hypot(inputX, inputY) > .05;
      if (runtime.player.walking) {
        runtime.player.facing = Math.atan2(inputY, inputX);
        runtime.player.stride += dt * Math.max(.35, Math.hypot(inputX, inputY));
        if (deepMud.strength > 0 && runtime.deepMudLock <= 0) {
          runtime.deepMudStepClock -= dt;
          if (runtime.deepMudStepClock <= 0) {
            const side = sequenceRef.current % 2 === 0 ? 1 : -1;
            const angle = runtime.player.facing;
            const backX = Math.cos(angle + Math.PI) * 11;
            const backY = Math.sin(angle + Math.PI) * 11;
            const sideX = Math.cos(angle + Math.PI / 2) * side * 5;
            const sideY = Math.sin(angle + Math.PI / 2) * side * 5;
            runtime.mudPrints.push({ id: sequenceRef.current++, x: runtime.player.x + backX + sideX, y: runtime.player.y + backY + sideY, life: 1.4, maxLife: 1.4, angle, side });
            runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x + sideX, y: runtime.player.y + sideY + 8, life: .28, maxLife: .28, color: "#5d4238", size: 12 });
            runtime.deepMudStepClock = .22 + mudRelief * .1;
          }
        } else {
          runtime.deepMudStepClock = Math.min(runtime.deepMudStepClock, .12);
        }
      }

      if (!tide.active && stageProfile.safeZone !== "none" && stageProfile.tideInterval > 0) {
        const hillCycle = stageTide.cycle;
        const afterTide = hillCycle === 0 ? runtime.elapsed >= 7 : stageTide.settled;
        // 같이 하기: 대피처는 팀에 하나다. 정하는 사람만 팀 한가운데를 기준으로 놓고, 나머지는 받은 자리를 쓴다(update 첫머리).
        if (afterTide && hillCycle > runtime.lastHillCycle && (!coop || coop.isAuthority())) {
          runtime.lastHillCycle = hillCycle;
          runtime.safeZone = nextHillPosition(coop ? coop.hillOrigin(runtime.player) : runtime.player, runtime.stage, hillCycle);
          runtime.safeZoneTransition = .72;
        }
        runtime.safeZoneTransition = Math.max(0, runtime.safeZoneTransition - dt);
      }
      if (!tide.active && stageProfile.tideInterval > 0) {
        const tideCycle = stageTide.impactCycle;
        if (tideCycle > runtime.lastTideCycle) {
          runtime.lastTideCycle = tideCycle;
          const inSafeZone = Math.hypot(runtime.player.x - runtime.safeZone.x, runtime.player.y - runtime.safeZone.y) <= 112;
          if (!inSafeZone && !inBaseCamp) {
            if (damagePlayer(10 + runtime.stage, "#79c7df", "돌발 물살")) markHitExperience("tide");
            showPlayerMessage("돌발 물살에 휩쓸렸다! 밝은 언덕배기로!", 3.6);
          } else if (inSafeZone) {
            showPlayerMessage("언덕배기에서 돌발 물살을 피했다.", 2.6);
          }
        }
      }
      runtime.tideFlash = Math.max(0, runtime.tideFlash - dt);

      if (!tutorialActiveAtFrame && runtime.mode === "normal" && mudflatHiddenRockStage(runtime.stage)) {
        runtime.hiddenRockClock -= dt;
        if (runtime.hiddenRockClock <= 0 && runtime.rocks.length < stageStats.rockLimit) {
          const firstReveal = !runtime.hiddenRockIntroShown;
          const angle = firstReveal ? Math.PI * .18 : runtimeRandom(runtime) * Math.PI * 2;
          const distance = firstReveal ? 58 : 72 + runtimeRandom(runtime) * 74;
          const rock = { id: sequenceRef.current++, x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance, radius: 18 + runtimeRandom(runtime) * 7, tone: runtimeRandom(runtime) };
          if (addRock(rock)) {
            runtime.bursts.push({ id: sequenceRef.current++, x: rock.x, y: rock.y, life: .46, maxLife: .46, color: "#c5a276", size: rock.radius + 10 });
            if (firstReveal) {
              runtime.hiddenRockIntroShown = true;
              showPlayerMessage("아 깜짝이야, 여기 돌이 있었네!", 3);
            }
          }
          runtime.hiddenRockClock = 7 + runtimeRandom(runtime) * 5;
        }
      }

      if (!tutorialActiveAtFrame && stageProfile.fallingRocks > 0) {
        runtime.fallClock -= dt;
        if (runtime.fallClock <= 0) {
          const angle = runtimeRandom(runtime) * Math.PI * 2;
          const distance = 45 + runtimeRandom(runtime) * 230;
          const falling = { id: sequenceRef.current++, x: runtime.player.x + Math.cos(angle) * distance, y: runtime.player.y + Math.sin(angle) * distance, life: MUDFLAT_METEOR_FALL_SECONDS, maxLife: MUDFLAT_METEOR_FALL_SECONDS, radius: 29 };
          if (campObstacleAllowed(falling, falling.radius + 20)) runtime.fallingRocks.push(falling);
          runtime.fallClock = stageProfile.fallingRocks * (.72 + runtimeRandom(runtime) * .48);
        }
        for (const falling of runtime.fallingRocks) {
          const previousLife = falling.life;
          falling.life -= dt;
          if (previousLife > 0 && falling.life <= 0 && campObstacleAllowed(falling, falling.radius + 20)) {
            if (Math.hypot(falling.x - runtime.player.x, falling.y - runtime.player.y) <= falling.radius + 16) damagePlayer(FALLING_ROCK_DAMAGE, "#d69d68", "운석 충돌");
            addRock({ id: sequenceRef.current++, x: falling.x, y: falling.y, radius: 18 + runtimeRandom(runtime) * 7, tone: runtimeRandom(runtime) });
            runtime.bursts.push({ id: sequenceRef.current++, x: falling.x, y: falling.y, life: .55, maxLife: .55, color: "#c99564", size: 36 });
          }
        }
        runtime.fallingRocks = runtime.fallingRocks.filter((item) => item.life > 0);
      }

      if (!tutorialActiveAtFrame && runtime.mosquitoRunEnabled) {
        runtime.mosquitoClock -= dt;
        if (runtime.mosquitoClock <= 0) {
          if (mudflatMosquitoAppears(runtime.stage, runtime.mosquitoRunEnabled, runtimeRandom(runtime))) {
            if ((runtime.equipment[MOSQUITO_REPELLENT_KEY] ?? 0) > 0) showPlayerMessage("해충기피제 덕분에 모기떼를 피했다.", 2.2);
            else if (runtime.player.hp < MOSQUITO_LOW_HP_THRESHOLD) showPlayerMessage("모기떼가 성가시게 구네.", 2.2);
            else {
              if (damagePlayer(MOSQUITO_DAMAGE, "#d69d68", "모기떼 피해", false)) markHitExperience("mosquito");
              showPlayerMessage("모기떼에 물렸다!", 2.2);
            }
          }
          runtime.mosquitoClock = 16 + runtimeRandom(runtime) * 8;
        }
      }

      if (!tutorialActiveAtFrame) {
        if (runtime.openingWaveRemaining > 0) {
          const openingCount = Math.min(18, Math.max(0, Math.floor(runtime.openingWaveRemaining)));
          for (let index = 0; index < openingCount; index += 1) spawnCreature(width, height, false, true);
          runtime.openingWaveRemaining = 0;
          const regularInterval = mudflatSpawnInterval(runtime.elapsed, runtime.mode) * stageStats.spawnIntervalMultiplier;
          runtime.spawnClock = mudflatStageSpawnInterval(runtime.stage, runtime.mode, regularInterval);
        }
        runtime.spawnClock -= dt;
        if (runtime.spawnClock <= 0 && creatureLoad < MUDFLAT_CREATURE_LIMIT) {
          spawnCreature(width, height);
          const regularInterval = mudflatSpawnInterval(runtime.elapsed, runtime.mode) * stageStats.spawnIntervalMultiplier;
          runtime.spawnClock = mudflatStageSpawnInterval(runtime.stage, runtime.mode, regularInterval);
        }
        if (runtime.stage >= 3) {
          runtime.pufferEventClock -= dt;
          if (runtime.pufferEventClock <= 0) {
            spawnPufferEvent(width, height);
            runtime.pufferEventClock = mudflatPufferEventInterval(runtime.stage, runtimeRandom(runtime));
          }
        }
        if (runtime.stage >= 4) {
          runtime.crabRushClock -= dt;
          if (runtime.crabRushClock <= 0) {
            spawnCrabRush(width, height);
            runtime.crabRushClock = mudflatCrabRushInterval(runtime.stage, runtimeRandom(runtime));
          }
        }
        if (runtime.stage >= 6 && !runtime.mudZombieTriggered) {
          runtime.mudZombieClock -= dt;
          if (runtime.mudZombieClock <= 0) {
            runtime.mudZombieTriggered = true;
            spawnMudZombieEvent(width, height);
          }
        }
        if (runtime.stage >= 8) {
          runtime.jellyfishClock -= dt;
          if (runtime.jellyfishClock <= 0) {
            spawnJellyfish(width, height);
            runtime.jellyfishClock += mudflatJellyfishInterval(runtime.stage);
          }
        }
        if (runtime.stage >= 6) {
          runtime.swarmClock -= dt;
          if (runtime.swarmClock <= 0 && creatureLoad < MUDFLAT_SWARM_CREATURE_LIMIT) {
            spawnSeafoodSwarm(width, height);
            runtime.swarmClock = mudflatSeafoodSwarmInterval(runtime.stage, runtimeRandom(runtime), runtimeRandom(runtime));
          }
        }
        if (!runtime.bossSpawned && runtime.elapsed >= runtime.bossSpawnAt && (!coop || coop.isAuthority())) {
          runtime.bossSpawned = true; spawnCreature(width, height, true);
          if (supervisorRef.current) appendSupervisorEvent("boss-spawned", "대왕 박하지 등장", runtime);
        }
        if (runtime.elapsed < .08 && runtime.clamHoles.length === 0) for (let index = 0; index < 12; index += 1) spawnClamHole(width, height);
        runtime.clamSpawnClock -= dt;
        const nearbySupervisorHoleCount = supervisorRef.current
          ? runtime.clamHoles.filter((hole) => Math.hypot(hole.x - runtime.player.x, hole.y - runtime.player.y) <= MUDFLAT_SUPERVISOR_CLAM_SEARCH_RANGE).length
          : 0;
        const needsSupervisorHoles = supervisorRef.current && nearbySupervisorHoleCount < 3;
        if (runtime.clamSpawnClock <= 0 && (runtime.clamHoles.length < 18 || needsSupervisorHoles)) {
          spawnClamHole(width, height);
          if (supervisorRef.current && runtime.clamHoles.length > 24) {
            const protectedHoleId = supervisorDecisionRef.current.targetKind === "clam" ? supervisorDecisionRef.current.targetId : null;
            runtime.clamHoles = runtime.clamHoles
              .sort((left, right) => {
                if (left.id === protectedHoleId) return -1;
                if (right.id === protectedHoleId) return 1;
                return Math.hypot(left.x - runtime.player.x, left.y - runtime.player.y)
                  - Math.hypot(right.x - runtime.player.x, right.y - runtime.player.y);
              })
              .slice(0, 24);
          }
          runtime.clamSpawnClock = 4.8;
        }
        if (runtime.mode === "normal") {
          if (runtime.elapsed < .08 && runtime.rocks.length === 0) for (let index = 0; index < 12; index += 1) spawnRock(width, height);
          runtime.rockSpawnClock -= dt;
          if (runtime.rockSpawnClock <= 0 && runtime.rocks.length < stageStats.rockLimit) { spawnRock(width, height); runtime.rockSpawnClock = Math.max(2.4, 4.2 * stageStats.spawnIntervalMultiplier); }
        }
      } else ensureFirstMoveGuideObjects();

      let touching = false;
      let touchingCreature: Creature | null = null;
      let bleedingCreatureTouching = false;
      let pufferTouching = false;
      const canNetCatch = (creature: Creature) => isCreatureRevealed(creature) && castNetOnScreen(creature, runtime.player, width, height);
      if (!inBaseCamp) {
        runtime.castNets = runtime.castNets.filter((net) => campObstacleAllowed(net, net.radius + 8));
        runtime.castNets = advanceCastNets(runtime.castNets, runtime.creatures, dt, actionTime, canNetCatch, damageCreature);
      }
      for (const creature of runtime.creatures) {
        if (creature.hp <= 0) continue;
        if (creature.coopOwner !== undefined) {
          // 같이 하기: 남이 맡은 생물은 주인이 움직인다. 받은 위치로 부드럽게 옮기고, 내게 닿았는지만 본다.
          // 넉백은 주인만 계산하므로, 내 뻘권이 미뤄 둔 피해는 바로 주고 밀림 상태는 지운다.
          if (creature.knockbackLife !== undefined || creature.knockbackDelay !== undefined || creature.knockbackPendingDamage !== undefined) {
            const pendingDamage = creature.knockbackPendingDamage ?? 0;
            delete creature.knockbackPendingDamage; delete creature.knockbackDelay; delete creature.knockbackLife; delete creature.knockbackX; delete creature.knockbackY;
            delete creature.knockbackDamage; delete creature.knockbackRockBonus; delete creature.knockbackChain;
            if (pendingDamage > 0) damageCreature(creature, pendingDamage, .2);
            if (creature.hp <= 0) continue;
          }
          const remoteX = creature.x;
          const blend = Math.min(1, dt * 10);
          creature.x += ((creature.coopX ?? creature.x) - creature.x) * blend; creature.y += ((creature.coopY ?? creature.y) - creature.y) * blend;
          if (Math.abs(creature.x - remoteX) > .05) creature.facing = creature.x > remoteX ? 1 : -1;
          creature.age += dt;
          if ((creature.emergeSeconds ?? 0) > 0) creature.emergeSeconds = Math.max(0, (creature.emergeSeconds ?? 0) - dt);
          creature.saltHit = Math.max(0, creature.saltHit - dt); creature.hitFlash = Math.max(0, creature.hitFlash - dt);
          if (!inBaseCamp && isCreatureRevealed(creature) && (creature.emergeSeconds ?? 0) <= 0 && !bossAirborne(creature)
            && Math.hypot(runtime.player.x - creature.x, runtime.player.y - creature.y) < creature.size + 17) {
            touching = true;
            touchingCreature = creature;
            if (creature.type === "pufferfish" || creature.type === "king-crab") bleedingCreatureTouching = true;
            if (creature.type === "pufferfish") pufferTouching = true;
            if (creature.eventKind === "jellyfish") runtime.jellyPoisonSeconds = Math.max(runtime.jellyPoisonSeconds, 4);
          }
          continue;
        }
        if ((creature.knockbackDelay ?? 0) > 0) {
          // 뻘권 주먹이 아직 뻗는 중: 평소대로 움직이다가 주먹이 닿는 순간부터 밀린다.
          creature.knockbackDelay = Math.max(0, (creature.knockbackDelay ?? 0) - dt);
          if (creature.knockbackDelay <= 0) { delete creature.knockbackDelay; creature.hitFlash = Math.max(creature.hitFlash, .2); }
        } else if ((creature.knockbackLife ?? 0) > 0) { advanceKnockback(creature, dt); creature.hitFlash = Math.max(0, creature.hitFlash - dt); continue; }
        creature.age += dt;
        if (creature.eventLife !== undefined) creature.eventLife -= dt;
        if ((creature.emergeSeconds ?? 0) > 0) creature.emergeSeconds = Math.max(0, (creature.emergeSeconds ?? 0) - dt);
        const previousX = creature.x;
        // 같이 하기: 내가 맡은 생물은 나와 동료 중 가까운 쪽을 쫓는다. 닿았는지는 항상 내 캐릭터 기준(selfDistance)으로 본다.
        const chaseTarget: Point = coop ? coop.nearestPlayer(creature, runtime.player) : runtime.player;
        const dx = chaseTarget.x - creature.x; const dy = chaseTarget.y - creature.y; const distance = Math.hypot(dx, dy) || 1;
        const selfDistance = chaseTarget === runtime.player ? distance : Math.hypot(runtime.player.x - creature.x, runtime.player.y - creature.y) || 1;
        const revealed = isCreatureRevealed(creature);
        const activeMovement = creature.requiresHeadlamp && !revealed ? "wander"
          : creature.eventKind === "puffer-rush" ? "chase"
            : (creature.type === "pufferfish" ? mudflatPufferMovementForAge(creature.age) : creature.movement);
        const baseCreatureSpeed = ["whelk", "fist-whelk", "golbaengi"].includes(creature.type) ? mudflatShellMovementSpeed(speed) : creature.speed;
        const creatureSpeed = (creature.requiresHeadlamp && !revealed ? baseCreatureSpeed * .25 : baseCreatureSpeed) * castNetMovementMultiplier(creature, runtime.castNets) * mudflatSlowMultiplier(creature, runtime.elapsed) * mudflatShockMultiplier(creature, runtime.elapsed);
        const bossActing = advanceBossSkill(creature, dt);
        if (bossActing) {
          // 대왕 박하지 기술 중에는 기술이 이동을 맡는다(준비 중에는 제자리).
        } else if ((creature.emergeSeconds ?? 0) > 0) {
          // Buried crabs become tangible only after their staggered emergence.
        } else if (creature.eventKind === "crab-line") {
          creature.x += (creature.chargeX ?? 0) * creatureSpeed * dt;
          creature.y += (creature.chargeY ?? 0) * creatureSpeed * dt;
        } else if (creature.eventKind === "jellyfish") {
          creature.movementAngle += Math.sin(creature.age * 1.35 + creature.phase) * .42 * dt;
          const driftX = Math.cos(creature.movementAngle) * .7 + dx / distance * .3;
          const driftY = Math.sin(creature.movementAngle) * .7 + dy / distance * .3;
          creature.x += driftX * creatureSpeed * dt;
          creature.y += driftY * creatureSpeed * dt;
        } else if (activeMovement === "chase") {
          creature.x += dx / distance * creatureSpeed * dt; creature.y += dy / distance * creatureSpeed * dt;
        } else if (activeMovement === "wander") {
          creature.movementClock -= dt;
          if (creature.movementClock <= 0) { creature.movementAngle = runtimeRandom(runtime) * Math.PI * 2; creature.movementClock += 1; }
          creature.x += Math.cos(creature.movementAngle) * creatureSpeed * dt;
          creature.y += Math.sin(creature.movementAngle) * creatureSpeed * dt;
        } else if (activeMovement === "flee") {
          creature.x -= dx / distance * creatureSpeed * dt; creature.y -= dy / distance * creatureSpeed * dt;
        } else if (activeMovement === "oval") {
          creature.movementClock -= dt;
          if (creature.movementClock <= 0) {
            creature.movementClock = .8 + runtimeRandom(runtime) * 1.6;
            creature.ovalDirection = runtimeRandom(runtime) < .5 ? -1 : 1;
          }
          const direction = creature.ovalDirection ?? 1;
          const travelSpeed = creatureSpeed;
          creature.movementAngle += direction * travelSpeed / 52 * dt;
          // The ellipse travels with the fish while its centre consistently
          // retreats from the player, so a loop can never bring it closer.
          const retreatSpeed = travelSpeed * .62;
          const orbitSpeed = travelSpeed * .34;
          const localX = -Math.sin(creature.movementAngle) * orbitSpeed * direction;
          const localY = Math.cos(creature.movementAngle) * orbitSpeed * .58 * direction;
          creature.x += (-dx / distance * retreatSpeed + Math.cos(creature.phase) * localX - Math.sin(creature.phase) * localY) * dt;
          creature.y += (-dy / distance * retreatSpeed + Math.sin(creature.phase) * localX + Math.cos(creature.phase) * localY) * dt;
        }
        // 먼 생물 되돌리기: 1,000px 넘게 멀어진 채 5초가 지나면 새 생물이 나오는 자리(화면 가장자리 바깥)에서 다시 들어온다.
        const farStep = mudflatFarCreatureStep(creature, distance, dt, { blocked: tutorialActiveAtFrame || castNetMovementMultiplier(creature, runtime.castNets) === 0 });
        if (farStep.returnSeconds === undefined) delete creature.returnSeconds; else creature.returnSeconds = farStep.returnSeconds;
        if (farStep.returnNow) {
          const entry = creatureReturnPoint(width, height, creature.size);
          creature.x = entry.x; creature.y = entry.y;
        }
        if (runtime.baseCampGuideShown) keepCreatureOutsideBaseCamp(creature, runtime.baseCamp, runtime.stage);
        if (Math.abs(creature.x - previousX) > .001) creature.facing = creature.x > previousX ? 1 : -1;
        creature.saltHit = Math.max(0, creature.saltHit - dt); creature.hitFlash = Math.max(0, creature.hitFlash - dt);
        if (!inBaseCamp && revealed && (creature.emergeSeconds ?? 0) <= 0 && !bossAirborne(creature) && selfDistance < creature.size + 17) {
          touching = true;
          touchingCreature = creature;
          if (creature.type === "pufferfish" || creature.type === "king-crab") bleedingCreatureTouching = true;
          if (creature.type === "pufferfish") pufferTouching = true;
          if (creature.eventKind === "jellyfish") runtime.jellyPoisonSeconds = Math.max(runtime.jellyPoisonSeconds, 4);
        }
      }
      const headlampRetentionDistance = Math.max(Math.hypot(width, height) * 1.15, mudflatHeadlampDiscoveryRange(runtime.equipment.headlamp ?? 0) + 360);
      runtime.creatures = runtime.creatures.filter((creature) => (creature.eventLife === undefined || creature.eventLife > 0)
        && (!creature.requiresHeadlamp || creature.coopOwner !== undefined || Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= headlampRetentionDistance));
      if (bleedingCreatureTouching) {
        const wasBleeding = runtime.bleedSeconds > 0;
        const bleed = mudflatPufferBleedOnContact(runtime.bleedSeconds, runtime.bleedTickClock, runtime.equipment.vest ?? 0);
        runtime.bleedSeconds = bleed.seconds; runtime.bleedTickClock = bleed.tickClock;
        // 대왕 박하지에게 베여 출혈이 새로 시작된 경우에도 멈추는 방법을 알려 준다(복어는 아래에서 닿을 때마다 알린다).
        if (!wasBleeding && !pufferTouching) showPlayerMessage(MUDFLAT_BOSS_BLEED_START_MESSAGE, 3.6);
      }
      if (pufferTouching && !runtime.pufferTouching) {
        showPlayerMessage(MUDFLAT_BLEED_START_MESSAGE, 3.6);
      }
      runtime.pufferTouching = pufferTouching;
      let touchingRock = runtime.mode === "normal" || tutorialActiveAtFrame ? runtime.rocks.find((rock) => rock.lift === undefined && Math.hypot(rock.x - runtime.player.x, rock.y - runtime.player.y) < rock.radius + 16) : undefined;
      const guide = runtime.firstMoveGuide;
      if (tutorialActiveAtFrame && guide) {
        if (guide.step === "catch" && touchingCreature?.id === guide.catchCreatureId) {
          showTutorialDamageAndReset(runtime.mode === "kids" ? "해산물에 몸이 닿으면 피해를 입을 수 있어요. 채집 효과가 닿는 거리를 유지해봐요." : "해산물에 몸이 닿으면 피해를 입을 수 있어요. 집게 끝으로 거리를 두고 채집해봐요.", guide.moveTarget);
        } else if (guide.step === "avoid" && touchingRock?.id === guide.avoidRockId) {
          showTutorialDamageAndReset("돌이나 장애물에 부딪히면 피해를 입을 수 있어요. 옆으로 돌아서 피해보세요.", guide.digPoint);
        }
        touching = false;
        touchingRock = undefined;
        bleedingCreatureTouching = false;
        pufferTouching = false;
        runtime.pufferTouching = false;
      }
      if ((touching || touchingRock) && runtime.player.damageCooldown <= 0) {
        const baseDamage = runtime.mode === "normal" ? (touchingRock ? 10 : 9) : 7;
        const playerDamage = baseDamage + stageStats.contactDamageBonus + Math.floor(runtime.elapsed / 70);
        if (supervisorRef.current) supervisorLastDamageRef.current = touchingRock ? "바위 충돌" : touchingCreature?.eventKind === "jellyfish" ? "해파리 접촉" : `${touchingCreature?.name ?? "해산물"} 접촉`;
        const contactReason = touchingRock ? "바위 충돌" : touchingCreature?.eventKind === "jellyfish" ? "해파리 접촉" : `${touchingCreature?.name ?? "해산물"} 접촉`;
        const contactBlocked = tryGuardBasketBlock(contactReason);
        if (!contactBlocked) runtime.player.hp = Math.max(0, runtime.player.hp - playerDamage);
        // 게·새우에게 실제로 피해를 받으면 파이어볼·화염 방사 해금 조건의 피격 경험을 채운다(막힌 피해는 제외).
        if (!contactBlocked) markHitExperience(touchingRock ? "rock" : mudflatHitFamily(touchingCreature));
        if (!contactBlocked && supervisorRef.current) appendSupervisorEvent("contact-damage", `${supervisorLastDamageRef.current} · -${playerDamage}`, runtime);
        if (supervisorRef.current) supervisorDecisionRef.current.clock = 0;
        runtime.player.damageCooldown = .52;
        if (!contactBlocked) runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, life: .35, maxLife: .35, color: "#ff7868", size: 24 });
        if (!contactBlocked) runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 4, life: .72, text: `-${playerDamage}`, color: PLAYER_DAMAGE_TEXT_COLOR, kind: "playerDamage" });
        if ("vibrate" in navigator) navigator.vibrate(22);
      }

      const supervisorCanDig = !supervisorRef.current || mudflatSupervisorCanDig(supervisorDecisionRef.current);
      // 파던 구멍이 반경 안에 있으면 그 구멍을 계속 판다(더 가까운 구멍이 생겨도 진행을 버리지 않는다).
      const activeClamHole: ClamHole | null = !inBaseCamp && supervisorCanDig ? mudflatPickDigHole(runtime.clamHoles, runtime.player, playerDigHoleId) as ClamHole | null : null;
      playerDigHoleId = activeClamHole?.id ?? 0;
      const botHoleIds = new Set(runtime.hoeBots.filter((unit) => unit.phase === "dig").map((unit) => unit.targetHoleId));
      for (const hole of runtime.clamHoles) {
        if (hole !== activeClamHole && !botHoleIds.has(hole.id)) hole.progress = 0;
      }
      if (activeClamHole) {
        activeClamHole.progress += dt;
        runtime.player.facing = Math.atan2(activeClamHole.y - runtime.player.y, activeClamHole.x - runtime.player.x);
        if (activeClamHole.kind === "gaebul" && activeClamHole.progress > .45 && activeClamHole.progress < .45 + dt) {
          runtime.floatTexts.push({ id: sequenceRef.current++, x: activeClamHole.x, y: activeClamHole.y - 28, life: 1.05, text: "두 개의 숨구멍을 깊게 파는 중", color: "#ffe8b8" });
        }
        const digSeconds = activeClamHole.kind === "gaebul" ? GAEBUL_DIG_SECONDS : CLAM_DIG_SECONDS;
        if (activeClamHole.progress >= digSeconds) {
          const diggingLevel = runtime.mode === "normal" ? (runtime.levels.digging ?? 1) : Math.max(1, runtime.levels.hoe ?? 1);
          const reward = activeClamHole.kind === "gaebul" ? MUDFLAT_GAEBUL : (mudflatClamRewardForRoll(diggingLevel, runtimeRandom(runtime)) ?? MUDFLAT_CLAM_GRADES[0]!);
          applyClamHarvestReward(
            runtime, reward, activeClamHole,
            () => sequenceRef.current++, showCatchFullMessage, celebratePearl,
          );
          if (supervisorRef.current) appendSupervisorEvent("hole-harvested", `${activeClamHole.kind === "gaebul" ? "개불 숨구멍" : "조개구멍"} · ${reward.name}`, runtime);
          runtime.clamHoles = runtime.clamHoles.filter((hole) => hole.id !== activeClamHole.id);
          playerDigHoleId = 0;
          runtime.digsCompleted += 1;
          if (runtime.mode === "normal" && runtime.digsCompleted === MUDFLAT_HOE_BOT_UNLOCK_DIGS) runtime.discoveryMessageLife = 3;
          // 진흙 지혈: 직접 호미질을 끝내면 출혈이 멈춘다(호미봇이 캔 구멍은 이 분기를 타지 않는다).
          const mudPack = mudflatMudPackBleed(runtime.bleedSeconds, runtime.bleedTickClock);
          if (mudPack.stopped) {
            runtime.bleedSeconds = mudPack.seconds; runtime.bleedTickClock = mudPack.tickClock;
            runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y - 46, life: 1.2, text: "진흙 지혈", color: "#d9b98a" });
            if (reward.id !== MUDFLAT_PEARL.id) showPlayerMessage(MUDFLAT_MUD_PACK_MESSAGE, 2.6);
            if (supervisorRef.current) appendSupervisorEvent("bleed-stopped", "진흙 지혈", runtime);
          }
          if (reward.id !== MUDFLAT_PEARL.id && "vibrate" in navigator) navigator.vibrate([18, 25, 35]);
        }
      }

      // 건곤대나이: 주기마다 반경 안에서 가까운 바위를 띄웠다 떨어뜨린다. 떠 있는 동안은
      // 장애물이 아니고, 떨어지면 반경 안 해산물에 피해를 준 뒤 돌뒤집개 레벨로 발견물을
      // 굴리고 바위는 사라진다. 캠프 안·밀물·튜토리얼 중에는 발동하지 않는다.
      const rockLiftLevel = runtime.mode === "normal" ? (runtime.levels["rock-lift"] ?? 0) : 0;
      runtime.rockLiftEffect = Math.max(0, runtime.rockLiftEffect - dt);
      runtime.smashEffect = Math.max(0, runtime.smashEffect - dt);
      if (rockLiftLevel > 0 && !inBaseCamp && !tutorialActiveAtFrame && runtime.elapsed < MUDFLAT_RUN_SECONDS) {
        const lift = mudflatRockLiftStats(rockLiftLevel);
        runtime.rockLiftClock -= dt;
        if (runtime.rockLiftClock <= 0) {
          const targets = runtime.rocks
            .filter((rock) => rock.lift === undefined && runtime.rockFlipEffect?.rockId !== rock.id
              && !(runtime.baseCampGuideShown && isInsideBaseCamp(rock, runtime.baseCamp, runtime.stage))
              && Math.hypot(rock.x - runtime.player.x, rock.y - runtime.player.y) <= lift.radius)
            .sort((left, right) => Math.hypot(left.x - runtime.player.x, left.y - runtime.player.y) - Math.hypot(right.x - runtime.player.x, right.y - runtime.player.y))
            .slice(0, lift.rocks);
          if (targets.length > 0) {
            for (const rock of targets) rock.lift = 0;
            runtime.rockLiftEffect = MUDFLAT_ROCK_LIFT_SECONDS + MUDFLAT_ROCK_LIFT_FALL_SECONDS;
            runtime.rockLiftClock = lift.interval;
            if (supervisorRef.current) appendSupervisorEvent("rock-lift-cast", `건곤대나이 Lv.${rockLiftLevel} · 바위 ${targets.length}개`, runtime);
          } else runtime.rockLiftClock = .5;
        }
      }
      for (const rock of runtime.rocks) {
        if (rock.impact === undefined) continue;
        rock.impact -= dt;
        if (rock.impact <= 0) delete rock.impact;
      }
      if (runtime.rocks.some((rock) => rock.lift !== undefined)) {
        const lift = mudflatRockLiftStats(Math.max(1, rockLiftLevel));
        const landed: Rock[] = [];
        for (const rock of runtime.rocks) {
          if (rock.lift === undefined) continue;
          rock.lift += dt;
          if (rock.lift >= MUDFLAT_ROCK_LIFT_SECONDS + MUDFLAT_ROCK_LIFT_FALL_SECONDS) landed.push(rock);
        }
        for (const rock of landed) {
          const impactRadius = rock.radius + lift.impactPadding;
          for (const creature of runtime.creatures) {
            if (creature.hp > 0 && Math.hypot(creature.x - rock.x, creature.y - rock.y) <= impactRadius + creature.size) damageCreature(creature, lift.damage, .16);
          }
          if (Math.hypot(rock.x - runtime.player.x, rock.y - runtime.player.y) < rock.radius + 16) damagePlayer(10 + stageStats.contactDamageBonus, "#d69d68", "건곤대나이 바위 낙하");
          const finding = mudflatRockCreatureForRoll(runtimeRandom(runtime), Math.max(1, runtime.levels.rocker ?? 0));
          runtime.rocksFlipped += 1;
          runtime.bursts.push({ id: sequenceRef.current++, x: rock.x, y: rock.y, life: .5, maxLife: .5, color: "#b89569", size: rock.radius + 8, kind: "harvest" });
          runtime.floatTexts.push({ id: sequenceRef.current++, x: rock.x, y: rock.y - 18, life: .6, text: "쿵", color: "#e9dcc6" });
          if (finding) revealRockCreature(rock, finding);
          if (supervisorRef.current) appendSupervisorEvent("rock-lift-landed", finding ? `바위 낙하 · ${finding.name} 발견` : "바위 낙하 · 빈 바위", runtime);
        }
        if (landed.length > 0) runtime.rocks = runtime.rocks.filter((rock) => !landed.includes(rock));
      }

      // 파이어볼 비행: 사인 흔들림을 더해 날아가다 처음 닿은 해산물 반경 splash 안에 같은 피해를 주고 터진다.
      if (runtime.fireballs.length > 0) {
        const fire = mudflatFireballStats(Math.max(1, runtime.levels.fireball ?? 0));
        const leaveFirePit = (ball: Fireball) => {
          runtime.firePits.push({ id: sequenceRef.current++, x: ball.x, y: ball.y, radius: fire.pitRadius, age: 0, life: fire.pitSeconds, damage: Math.round(ball.damage * 100 / 3) / 100, tickClock: fire.pitTickSeconds });
          while (runtime.firePits.length > FIRE_PIT_LIMIT) runtime.firePits.shift();
        };
        const exploded: Fireball[] = [];
        for (const ball of runtime.fireballs) {
          const previousWobble = Math.sin(ball.wobblePhase + ball.age / fire.wobblePeriod * Math.PI * 2) * fire.wobble;
          ball.age += dt;
          const wobble = Math.sin(ball.wobblePhase + ball.age / fire.wobblePeriod * Math.PI * 2) * fire.wobble;
          const perpX = -Math.sin(ball.baseAngle); const perpY = Math.cos(ball.baseAngle);
          ball.x += ball.vx * dt + perpX * (wobble - previousWobble); ball.y += ball.vy * dt + perpY * (wobble - previousWobble);
          // 사거리를 다한 불덩이도 그 자리에 불구덩이를 남긴다.
          if (ball.age >= ball.life) { leaveFirePit(ball); exploded.push(ball); continue; }
          const hit = runtime.creatures.find((creature) => creature.hp > 0 && isCreatureRevealed(creature) && Math.hypot(creature.x - ball.x, creature.y - ball.y) <= creature.size + 8);
          if (hit) {
            leaveFirePit(ball);
            for (const creature of runtime.creatures) {
              if (creature.hp > 0 && isCreatureRevealed(creature) && Math.hypot(creature.x - ball.x, creature.y - ball.y) <= ball.splash + creature.size) damageCreature(creature, ball.damage, .16);
            }
            runtime.bursts.push({ id: sequenceRef.current++, x: ball.x, y: ball.y, life: .35, maxLife: .35, color: "#ff9a3c", size: ball.splash });
            exploded.push(ball);
          }
        }
        if (exploded.length > 0) runtime.fireballs = runtime.fireballs.filter((ball) => !exploded.includes(ball));
      }
      // 불구덩이: 구덩이마다 0.5초에 한 번 안의 해산물에 피해를 준다. 구덩이가 겹쳐도 한 해산물은 0.5초에 한 번만 맞는다.
      if (runtime.firePits.length > 0) {
        const pitTick = mudflatFireballStats(1).pitTickSeconds;
        for (const pit of runtime.firePits) {
          pit.age += dt; pit.tickClock -= dt;
          if (pit.tickClock > 0) continue;
          pit.tickClock += pitTick;
          for (const creature of runtime.creatures) {
            if (creature.hp <= 0 || !isCreatureRevealed(creature) || Math.hypot(creature.x - pit.x, creature.y - pit.y) > pit.radius + creature.size) continue;
            if (!mudflatFirePitCanHit(firePitHitAt.get(creature.id), runtime.elapsed, pitTick)) continue;
            firePitHitAt.set(creature.id, runtime.elapsed);
            damageCreature(creature, pit.damage, .1);
          }
        }
        runtime.firePits = runtime.firePits.filter((pit) => pit.age < pit.life);
      } else if (firePitHitAt.size > 0) firePitHitAt.clear();
      // 화염 방사 불줄기: 캐릭터를 따라 움직이고 바라보는 방향으로 돌며, 뻗은 길이 안에 들어온 해산물에 발동당 한 번씩 피해를 준다.
      if (runtime.flameRays.length > 0) {
        const flame = mudflatFlameBurstStats(Math.max(1, runtime.levels["flame-burst"] ?? 0));
        for (const ray of runtime.flameRays) {
          ray.age += dt;
          ray.x = runtime.player.x; ray.y = runtime.player.y;
          if (ray.offset !== undefined) ray.angle = runtime.player.facing + ray.offset;
          if (ray.castId === undefined) continue;
          const reach = ray.length * Math.min(1, ray.age / flame.sweepSeconds);
          const dirX = Math.cos(ray.angle); const dirY = Math.sin(ray.angle);
          for (const creature of runtime.creatures) {
            if (creature.hp <= 0 || creature.flameCastId === ray.castId || !isCreatureRevealed(creature)) continue;
            const ox = creature.x - ray.x; const oy = creature.y - ray.y;
            const localX = ox * dirX + oy * dirY; const localY = -ox * dirY + oy * dirX;
            if (localX >= -creature.size && localX <= reach + creature.size && Math.abs(localY) <= ray.width / 2 + creature.size) {
              damageCreature(creature, ray.damage ?? flame.damage, .2);
              creature.flameCastId = ray.castId;
            }
          }
        }
        runtime.flameRays = runtime.flameRays.filter((ray) => ray.age < flame.holdSeconds);
      }
      // 대왕 박하지 파이어볼: 플레이어 파이어볼과 같은 흔들림 비행. 플레이어(반지름 16 + 10)에 닿거나 사거리를 다하면 터진다. 베이스캠프 안의 플레이어는 맞지 않는다.
      if (runtime.bossFireballs.length > 0) {
        const fire = mudflatFireballStats(bossStats.fireball.level);
        const playerSafe = playerInBaseCamp();
        const done: Fireball[] = [];
        for (const ball of runtime.bossFireballs) {
          const previousWobble = Math.sin(ball.wobblePhase + ball.age / fire.wobblePeriod * Math.PI * 2) * fire.wobble;
          ball.age += dt;
          const wobble = Math.sin(ball.wobblePhase + ball.age / fire.wobblePeriod * Math.PI * 2) * fire.wobble;
          const perpX = -Math.sin(ball.baseAngle); const perpY = Math.cos(ball.baseAngle);
          ball.x += ball.vx * dt + perpX * (wobble - previousWobble);
          ball.y += ball.vy * dt + perpY * (wobble - previousWobble);
          const hit = !playerSafe && Math.hypot(runtime.player.x - ball.x, runtime.player.y - ball.y) <= 26;
          if (hit) damagePlayer(ball.damage, "#ff9a3c", "대왕 박하지 파이어볼");
          if (hit || ball.age >= ball.life) {
            runtime.bursts.push({ id: sequenceRef.current++, x: ball.x, y: ball.y, life: .3, maxLife: .3, color: "#ff9a3c", size: ball.splash * .6 });
            done.push(ball);
          }
        }
        if (done.length > 0) runtime.bossFireballs = runtime.bossFireballs.filter((ball) => !done.includes(ball));
      }
      // 대왕 박하지 집게발: 보스 위치를 기준으로 300px 나갔다가 돌아온다. 나갈 때·돌아올 때 각각 한 번씩 플레이어를 맞힌다.
      if (runtime.bossClaws.length > 0) {
        const clawStats = bossStats.claw;
        const playerSafe = playerInBaseCamp();
        for (const claw of runtime.bossClaws) {
          const owner = runtime.creatures.find((creature) => creature.id === claw.bossId && creature.hp > 0);
          if (owner) { claw.originX = owner.x; claw.originY = owner.y; }
          claw.spin += dt * 14;
          if (claw.phase === 0) {
            claw.distance += clawStats.speed * dt;
            if (claw.distance >= claw.maxDistance) { claw.distance = claw.maxDistance; claw.phase = 1; }
          } else claw.distance -= clawStats.speed * dt;
          claw.x = claw.originX + Math.cos(claw.angle) * claw.distance; claw.y = claw.originY + Math.sin(claw.angle) * claw.distance;
          if (!playerSafe && claw.hitPass !== claw.phase && Math.hypot(runtime.player.x - claw.x, runtime.player.y - claw.y) <= clawStats.radius + 16) {
            claw.hitPass = claw.phase;
            damagePlayer(claw.damage, "#b58cff", "대왕 박하지 집게발");
          }
        }
        runtime.bossClaws = runtime.bossClaws.filter((claw) => !(claw.phase === 1 && claw.distance <= 0));
      }
      // 서리 바닥: 수명을 세고, 0.5초마다 바닥 위 해산물에 틱 피해와 둔화(바닥을 벗어난 뒤 1초 더)를 준다.
      if (runtime.frostPatches.length > 0) {
        const trail = mudflatFrostTrailStats(Math.max(1, runtime.levels["frost-trail"] ?? 0));
        for (const patch of runtime.frostPatches) patch.age += dt;
        runtime.frostPatches = runtime.frostPatches.filter((patch) => patch.age < patch.life);
        runtime.frostTickClock -= dt;
        if (runtime.frostTickClock <= 0 && runtime.frostPatches.length > 0) {
          runtime.frostTickClock += trail.tickSeconds;
          for (const creature of runtime.creatures) {
            if (creature.hp <= 0 || !isCreatureRevealed(creature)) continue;
            if (!runtime.frostPatches.some((patch) => Math.hypot(creature.x - patch.x, creature.y - patch.y) <= patch.radius + creature.size)) continue;
            damageCreature(creature, trail.tickDamage, .1);
            mudflatApplySlow(creature, creature.boss ? trail.slow / 2 : trail.slow, trail.tickSeconds + trail.lingerSeconds, runtime.elapsed);
          }
        }
      } else runtime.frostTickClock = 0;
      if (runtime.frostWaves.length > 0) {
        for (const wave of runtime.frostWaves) wave.age += dt;
        runtime.frostWaves = runtime.frostWaves.filter((wave) => wave.age < .7);
      }
      if (runtime.lightningArcs.length > 0) {
        for (const arc of runtime.lightningArcs) arc.age += dt;
        runtime.lightningArcs = runtime.lightningArcs.filter((arc) => arc.age < .25);
      }
      // 낙뢰: 대상이 살아 있으면 따라가고, 예정 시각마다 떨어져 대상에 전체 피해·반경 50px 안의 다른 해산물에 비율 피해를 준다.
      if (runtime.thunderbolts.length > 0) {
        for (const bolt of runtime.thunderbolts) {
          bolt.age += dt;
          const target = runtime.creatures.find((creature) => creature.id === bolt.targetId && creature.hp > 0);
          if (target) { bolt.x = target.x; bolt.y = target.y; }
          if (bolt.struck < bolt.strikes && bolt.age >= bolt.nextStrikeAt) {
            for (const creature of runtime.creatures) {
              if (creature.hp <= 0 || !isCreatureRevealed(creature)) continue;
              const isTarget = creature.id === bolt.targetId;
              if (!isTarget && Math.hypot(creature.x - bolt.x, creature.y - bolt.y) > bolt.splash + creature.size) continue;
              damageCreature(creature, isTarget ? bolt.damage : bolt.damage * bolt.splashRatio, .2);
              if (!creature.boss) creature.shockUntil = runtime.elapsed + MUDFLAT_SHOCK_SECONDS;
            }
            bolt.struck += 1; bolt.lastStrikeAt = bolt.age; bolt.nextStrikeAt = bolt.age + .1;
          }
        }
        runtime.thunderbolts = runtime.thunderbolts.filter((bolt) => bolt.struck < bolt.strikes || bolt.age < bolt.lastStrikeAt + .3);
      }

      // 호미봇: 플레이어를 따라다니다 범위 안의 조개 구멍을 대신 판다. 플레이어가 같은
      // 구멍에 오면 진행도를 함께 올려 더 빨리 끝난다. 캠프 안·밀물·튜토리얼 중에는 쉰다.
      const hoeBotLevel = runtime.mode === "normal" ? (runtime.levels["hoe-bot"] ?? 0) : 0;
      if (hoeBotLevel > 0) {
        const bot = mudflatHoeBotStats(hoeBotLevel);
        while (runtime.hoeBots.length < bot.bots) runtime.hoeBots.push({ id: sequenceRef.current++, x: runtime.player.x - 46, y: runtime.player.y + 28, targetHoleId: 0, digClock: 0, phase: "follow", facing: 1 });
        if (runtime.hoeBots.length > bot.bots) runtime.hoeBots = runtime.hoeBots.slice(0, bot.bots);
        const botsResting = inBaseCamp || runtime.elapsed >= MUDFLAT_RUN_SECONDS || tutorialActiveAtFrame;
        const botSpeed = runtime.player.speed * bot.speedMultiplier;
        // 도착 판정은 mudflatStepToward가 맡는다. 예전 구현은 멈춤 거리에 14.0000001px로 닿으면 영원히 "이동 중"에 머물러
        // 로봇이 구멍 앞에 선 채 파지 않았다(감독 로그 재현: 15초 뒤 수확 0).
        const moveBotToward = (unit: HoeBot, targetX: number, targetY: number, stopDistance: number) => mudflatStepToward(unit, { x: targetX, y: targetY }, stopDistance, botSpeed * dt);
        runtime.hoeBots.forEach((unit, index) => {
          const targetHole = unit.targetHoleId > 0 ? runtime.clamHoles.find((hole) => hole.id === unit.targetHoleId) : undefined;
          if (unit.phase !== "follow" && (botsResting || !targetHole)) {
            if (targetHole && targetHole !== activeClamHole) targetHole.progress = 0;
            unit.phase = "follow"; unit.targetHoleId = 0; unit.digClock = 0;
          }
          if (unit.phase === "follow") {
            const side = index % 2 === 0 ? -1 : 1;
            moveBotToward(unit, runtime.player.x + side * 46, runtime.player.y + 28, 6);
            if (!botsResting) {
              const claimed = new Set(runtime.hoeBots.filter((other) => other !== unit && other.targetHoleId > 0).map((other) => other.targetHoleId));
              let nearest: ClamHole | undefined; let nearestDistance = Infinity;
              for (const hole of runtime.clamHoles) {
                if (hole === activeClamHole || claimed.has(hole.id)) continue;
                if (hole.kind === "gaebul" && !bot.gaebul) continue;
                if (runtime.baseCampGuideShown && isInsideBaseCamp(hole, runtime.baseCamp, runtime.stage)) continue;
                if (Math.hypot(hole.x - runtime.player.x, hole.y - runtime.player.y) > bot.searchRange) continue;
                const length = Math.hypot(hole.x - unit.x, hole.y - unit.y);
                if (length < nearestDistance) { nearest = hole; nearestDistance = length; }
              }
              if (nearest) { unit.targetHoleId = nearest.id; unit.phase = "move"; }
            }
          } else if (unit.phase === "move" && targetHole) {
            unit.digClock += dt;
            if (moveBotToward(unit, targetHole.x, targetHole.y, 14)) { unit.phase = "dig"; unit.digClock = 0; }
            // 안전장치: 12초 넘게 가고 있으면(막힘·오류) 구멍을 놓고 플레이어에게 돌아간다.
            else if (unit.digClock > 12) { unit.phase = "follow"; unit.targetHoleId = 0; unit.digClock = 0; }
          } else if (unit.phase === "dig" && targetHole) {
            unit.digClock += dt;
            const digSeconds = targetHole.kind === "gaebul" ? GAEBUL_DIG_SECONDS : CLAM_DIG_SECONDS;
            targetHole.progress += dt * digSeconds / bot.digSeconds;
            if (targetHole.progress >= digSeconds) {
              const diggingLevel = runtime.levels.digging ?? 1;
              const reward = targetHole.kind === "gaebul" ? MUDFLAT_GAEBUL : (mudflatClamRewardForRoll(diggingLevel, runtimeRandom(runtime)) ?? MUDFLAT_CLAM_GRADES[0]!);
              applyClamHarvestReward(runtime, reward, targetHole, () => sequenceRef.current++, showCatchFullMessage, celebratePearl);
              if (supervisorRef.current) appendSupervisorEvent("hoe-bot-harvested", `${targetHole.kind === "gaebul" ? "개불 숨구멍" : "조개구멍"} · ${reward.name}`, runtime);
              runtime.clamHoles = runtime.clamHoles.filter((hole) => hole.id !== targetHole.id);
              unit.phase = "follow"; unit.targetHoleId = 0; unit.digClock = 0;
            }
          }
        });
      } else if (runtime.hoeBots.length > 0) runtime.hoeBots = [];

      if (characterId === "lumi") {
        advanceLumiMotion(runtime.lumiMotion, {
          facing: runtime.player.facing, walking: runtime.player.walking,
          distance: Math.hypot(inputX, inputY) * speed * dt,
          tongSpeed: !inBaseCamp && runtime.mode === "normal" && (runtime.levels.tongs ?? 0) > 0 ? mudflatTongStats(runtime.levels.tongs).rotationSpeed : 0,
          dt,
        });
      }
      if (!inBaseCamp) {
        const revealedCreatures = runtime.creatures.filter(isCreatureRevealed);
        const hoeLevel = runtime.levels.hoe ?? 0;
        const toolPower = mudflatEquipmentStats(runtime.equipment, runtime.player.baseMaxHp, runtime.levels.snack ?? 0).toolPowerMultiplier;
        if (hoeLevel > 0 && runtime.hoeClock <= 0) {
          const radius = 78 + hoeLevel * 12;
          for (const creature of revealedCreatures) if (Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= radius + creature.size) damageCreature(creature, (3 + hoeLevel * 2.3) * toolPower, .1);
          runtime.hoeClock = Math.max(.42, 1.02 - hoeLevel * .09); runtime.hoeEffect = HARVEST_PULSE_SECONDS;
        }

        const netLevel = runtime.levels.net ?? 0;
        const netTargets = runtime.mode === "kids"
          ? revealedCreatures.filter((creature) => creature.hp > 0 && mudflatKidsNetCanTarget(creature, runtime.player, width, height))
          : revealedCreatures;
        if (netLevel > 0 && runtime.netClock <= 0 && netTargets.length) {
          const target = netTargets.reduce((nearest, item) => Math.hypot(item.x - runtime.player.x, item.y - runtime.player.y) < Math.hypot(nearest.x - runtime.player.x, nearest.y - runtime.player.y) ? item : nearest);
          const netStats = mudflatNetStats(netLevel);
          const targetDx = target.x - runtime.player.x; const targetDy = target.y - runtime.player.y;
          const targetDistance = Math.hypot(targetDx, targetDy) || 1;
          const angle = Math.atan2(targetDy, targetDx);
          const impactDistance = runtime.mode === "normal" ? Math.min(targetDistance, netStats.range) : targetDistance;
          runtime.netSlams.push({
            id: sequenceRef.current++, x: runtime.player.x + Math.cos(angle) * impactDistance, y: runtime.player.y + Math.sin(angle) * impactDistance, targetId: target.id,
            damage: mudflatNetThrowStats(netLevel).damage * toolPower,
            radius: runtime.mode === "normal" ? netStats.radius : 30,
            headDepth: runtime.mode === "normal" ? netStats.headDepth : 20,
            range: runtime.mode === "normal" ? netStats.range : targetDistance,
            angle,
            area: runtime.mode === "normal", hit: false, life: .62, maxLife: .62,
          });
          runtime.netClock = mudflatNetThrowStats(netLevel).interval;
        }
        for (const netSlam of runtime.netSlams) {
          const trackedTarget = netTargets.find((item) => item.id === netSlam.targetId);
          // Recheck while swinging: moving the camera must not catch a hidden target.
          if (!netSlam.area && (!trackedTarget || trackedTarget.hp <= 0)) {
            netSlam.life = 0;
            continue;
          }
          const progressBefore = 1 - netSlam.life / netSlam.maxLife;
          if (trackedTarget && !netSlam.hit && progressBefore < .54) {
            const dx = trackedTarget.x - runtime.player.x; const dy = trackedTarget.y - runtime.player.y;
            const distance = Math.hypot(dx, dy) || 1;
            netSlam.angle = Math.atan2(dy, dx);
            const impactDistance = netSlam.area ? Math.min(distance, netSlam.range) : distance;
            netSlam.x = runtime.player.x + Math.cos(netSlam.angle) * impactDistance;
            netSlam.y = runtime.player.y + Math.sin(netSlam.angle) * impactDistance;
          }
          netSlam.life -= dt;
          const progress = 1 - netSlam.life / netSlam.maxLife;
          if (!netSlam.hit && progress >= .54) {
            if (netSlam.area) {
              for (const creature of revealedCreatures) {
                if (isInsideDipNetArea(creature, netSlam)) {
                  damageCreature(creature, netSlam.damage, .16);
                }
              }
            } else if (trackedTarget) {
              damageCreature(trackedTarget, netSlam.damage, .16);
            }
            netSlam.hit = true;
            runtime.bursts.push({ id: sequenceRef.current++, x: netSlam.x, y: netSlam.y, life: .34, maxLife: .34, color: "#aa72c6", size: netSlam.radius, kind: "harvest" });
          }
        }
        runtime.netSlams = runtime.netSlams.filter((item) => item.life > 0);

        // 파이어볼: 화면 안에 해산물이 있을 때만 0.8초마다 한 묶음을 쏜다. 방향은 저장 난수로 뽑고,
        // 그 방향 ±45°·사거리 안에 해산물이 없으면 한 번 다시 뽑는다.
        const fireballLevel = runtime.levels.fireball ?? 0;
        if (runtime.mode === "normal" && fireballLevel > 0) {
          const fire = mudflatFireballStats(fireballLevel);
          const onScreen = (creature: Creature) => Math.abs(creature.x - runtime.player.x) <= width / 2 + 24 && Math.abs(creature.y - runtime.player.y) <= height / 2 + 24;
          const sectorHasTarget = (candidate: number) => revealedCreatures.some((creature) => {
            if (creature.hp <= 0) return false;
            const dx = creature.x - runtime.player.x; const dy = creature.y - runtime.player.y;
            if (Math.hypot(dx, dy) > fire.range + creature.size) return false;
            const delta = Math.atan2(dy, dx) - candidate;
            return Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) <= fire.sectorHalfAngle;
          });
          const shootFireball = () => {
            let angle = runtimeRandom(runtime) * Math.PI * 2;
            if (!sectorHasTarget(angle)) angle = runtimeRandom(runtime) * Math.PI * 2;
            runtime.fireballs.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, vx: Math.cos(angle) * fire.speed, vy: Math.sin(angle) * fire.speed, age: 0, life: fire.range / fire.speed, damage: fire.damage, splash: fire.splash, wobblePhase: runtimeRandom(runtime) * Math.PI * 2, baseAngle: angle });
          };
          if (runtime.fireballQueue > 0) {
            runtime.fireballSpacingClock -= dt;
            if (runtime.fireballSpacingClock <= 0) { shootFireball(); runtime.fireballQueue -= 1; runtime.fireballSpacingClock = fire.spacing; }
          } else if (runtime.fireballClock <= 0) {
            if (revealedCreatures.some((creature) => creature.hp > 0 && onScreen(creature))) {
              shootFireball(); runtime.fireballQueue = fire.shots - 1; runtime.fireballSpacingClock = fire.spacing; runtime.fireballClock = fire.interval;
              if (supervisorRef.current) appendSupervisorEvent("fireball-volley", `파이어볼 Lv.${fireballLevel} · ${fire.shots}발`, runtime);
            } else runtime.fireballClock = .25;
          }
        }
        // 화염 방사: 5초마다 반경 340px 안에 해산물이 있을 때 바라보는 방향을 첫 줄기로 사방에 불줄기를 뿜는다.
        // 줄기는 1초 동안 캐릭터를 따라다니며(위치·바라보는 방향) 뻗어 나가고, 유지되는 동안 줄기에 닿은 해산물은
        // 발동당 한 번씩 피해를 받는다(겹치는 줄기도 한 번). 피해 적용은 아래 불줄기 갱신에서 한다.
        const flameLevel = runtime.levels["flame-burst"] ?? 0;
        if (runtime.mode === "normal" && flameLevel > 0 && runtime.flameBurstClock <= 0) {
          const flame = mudflatFlameBurstStats(flameLevel);
          if (revealedCreatures.some((creature) => creature.hp > 0 && Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= flame.checkRadius + creature.size)) {
            const castId = sequenceRef.current++;
            for (let index = 0; index < flame.rays; index += 1) {
              const offset = index * Math.PI * 2 / flame.rays;
              runtime.flameRays.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, angle: runtime.player.facing + offset, offset, age: 0, length: flame.length, width: flame.width, castId, damage: flame.damage });
            }
            runtime.flameBurstClock = flame.interval;
            if (supervisorRef.current) appendSupervisorEvent("flame-burst", `화염 방사 Lv.${flameLevel} · ${flame.rays}방향`, runtime);
          } else runtime.flameBurstClock = .5;
        }
        // 서리 발자국: 0.9초마다 플레이어 자리에 서리 바닥을 남긴다(같은 자리면 수명 갱신, 최대 12개). 캠프 안에서는 남기지 않는다.
        const frostTrailLevel = runtime.levels["frost-trail"] ?? 0;
        if (runtime.mode === "normal" && frostTrailLevel > 0 && runtime.frostTrailClock <= 0) {
          const trail = mudflatFrostTrailStats(frostTrailLevel);
          const last = runtime.frostPatches[runtime.frostPatches.length - 1];
          if (last && Math.hypot(last.x - runtime.player.x, last.y - runtime.player.y) <= 8) { last.age = 0; last.life = trail.life; last.radius = trail.radius; }
          else {
            runtime.frostPatches.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, radius: trail.radius, age: 0, life: trail.life });
            while (runtime.frostPatches.length > trail.maxPatches) runtime.frostPatches.shift();
          }
          runtime.frostTrailClock = trail.interval;
        }
        // 빙결 파동: 주기마다 반경 170px 안에 해산물이 있을 때 반경 안 모든 해산물에 피해와 둔화(Lv.6 빙결)를 준다.
        const frostWaveLevel = runtime.levels["frost-wave"] ?? 0;
        if (runtime.mode === "normal" && frostWaveLevel > 0 && runtime.frostWaveClock <= 0) {
          const wave = mudflatFrostWaveStats(frostWaveLevel);
          if (revealedCreatures.some((creature) => creature.hp > 0 && Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= wave.checkRadius + creature.size)) {
            let hits = 0;
            for (const creature of revealedCreatures) {
              if (creature.hp <= 0 || Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) > wave.radius + creature.size) continue;
              damageCreature(creature, wave.damage, .2);
              const bossScale = creature.boss ? .5 : 1;
              if (wave.freeze) mudflatApplySlow(creature, 1, wave.slowSeconds * bossScale, runtime.elapsed);
              else mudflatApplySlow(creature, wave.slow * bossScale, wave.slowSeconds, runtime.elapsed);
              hits += 1;
            }
            runtime.frostWaves.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, age: 0, radius: wave.radius });
            runtime.frostWaveClock = wave.interval;
            if (supervisorRef.current) appendSupervisorEvent("frost-wave", `빙결 파동 Lv.${frostWaveLevel} · ${hits}마리${wave.freeze ? " 빙결" : " 둔화"}`, runtime);
          } else runtime.frostWaveClock = .5;
        }
        // 번개 체인: 주기마다 반경 220px 안의 가장 가까운 해산물에서 시작해 근처 해산물로 번진다. 번질 때마다 피해가 줄고,
        // 대왕 박하지가 아니면 0.2초 감전. 그물에 잡힌 생물도 맞는다.
        const chainLightningLevel = runtime.levels["chain-lightning"] ?? 0;
        if (runtime.mode === "normal" && chainLightningLevel > 0 && runtime.chainLightningClock <= 0) {
          const chain = mudflatChainLightningStats(chainLightningLevel);
          const path = mudflatChainLightningPath(revealedCreatures, runtime.player, chain) as Creature[];
          if (path.length > 0) {
            let from: Point = runtime.player;
            path.forEach((creature, index) => {
              damageCreature(creature, chain.damage * Math.pow(1 - chain.decay, index), .18);
              if (!creature.boss) creature.shockUntil = runtime.elapsed + MUDFLAT_SHOCK_SECONDS;
              runtime.lightningArcs.push({ id: sequenceRef.current++, x: from.x, y: from.y, tx: creature.x, ty: creature.y, age: 0 });
              from = creature;
            });
            runtime.chainLightningClock = chain.interval;
            if (supervisorRef.current) appendSupervisorEvent("chain-lightning", `번개 체인 Lv.${chainLightningLevel} · ${path.length}마리`, runtime);
          } else runtime.chainLightningClock = .5;
        }
        // 낙뢰: 주기마다 화면 안에서 체력이 가장 높은 해산물(대왕 박하지 우선) 발밑에 0.4초 예고를 띄운 뒤 번개를 떨어뜨린다.
        // Lv.5는 0.1초 뒤 한 번, Lv.6은 0.1초 간격으로 두 번 더 떨어진다. 피해는 떨어지는 순간 적용(아래 낙뢰 갱신).
        const thunderboltLevel = runtime.levels.thunderbolt ?? 0;
        if (runtime.mode === "normal" && thunderboltLevel > 0 && runtime.thunderboltClock <= 0) {
          const bolt = mudflatThunderboltStats(thunderboltLevel);
          const onScreenCreature = (creature: Creature) => Math.abs(creature.x - runtime.player.x) <= width / 2 + 24 && Math.abs(creature.y - runtime.player.y) <= height / 2 + 24;
          const target = mudflatThunderboltTarget(revealedCreatures.filter(onScreenCreature)) as Creature | null;
          if (target) {
            runtime.thunderbolts.push({ id: sequenceRef.current++, x: target.x, y: target.y, targetId: target.id, age: 0, strikes: bolt.strikes, struck: 0, nextStrikeAt: bolt.warnSeconds, lastStrikeAt: -1, damage: bolt.damage, splash: bolt.splash, splashRatio: bolt.splashRatio, warnSeconds: bolt.warnSeconds });
            runtime.thunderboltClock = bolt.interval;
            if (supervisorRef.current) appendSupervisorEvent("thunderbolt", `낙뢰 Lv.${thunderboltLevel} · ${target.name}${bolt.strikes > 1 ? ` · ${bolt.strikes}연타` : ""}`, runtime);
          } else runtime.thunderboltClock = .5;
        }
        // 뻘권: 어느 방향이든 48px 안에 해산물이 들어오면 가장 가까운 해산물 쪽으로 주먹을 내지른다. 그 방향 통로 안의 해산물에
        // 피해를 주고, 생물마다 "다가온 반대 방향"(플레이어에서 그 생물을 향한 방향)으로 밀친다. 몸은 제자리. 그물에 잡힌 생물은 제외.
        const smashLevel = runtime.levels.smash ?? 0;
        if (runtime.mode === "normal" && smashLevel > 0 && runtime.smashClock <= 0) {
          const smash = mudflatSmashStats(smashLevel);
          let nearest: Creature | null = null; let nearestDistance = Infinity;
          for (const creature of revealedCreatures) {
            if (creature.hp <= 0 || (creature.emergeSeconds ?? 0) > 0) continue;
            const gap = Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) - creature.size;
            if (gap <= smash.triggerRange && gap < nearestDistance) { nearest = creature; nearestDistance = gap; }
          }
          if (nearest) {
            const angle = Math.atan2(nearest.y - runtime.player.y, nearest.x - runtime.player.x);
            const dirX = Math.cos(angle); const dirY = Math.sin(angle);
            const localPoint = (creature: Creature) => { const ox = creature.x - runtime.player.x; const oy = creature.y - runtime.player.y; return { x: ox * dirX + oy * dirY, y: -ox * dirY + oy * dirX }; };
            runtime.smashCastId += 1;
            let hits = 0;
            for (const creature of revealedCreatures) {
              if (creature.hp <= 0 || (creature.emergeSeconds ?? 0) > 0 || castNetMovementMultiplier(creature, runtime.castNets) === 0) continue;
              const local = localPoint(creature);
              if (local.x < -creature.size || local.x > smash.length || Math.abs(local.y) > smash.width / 2 + creature.size) continue;
              // 밀림은 주먹이 다 뻗어 닿는 순간(발동 0.4초 뒤)에 시작하고, 피해는 밀려난 뒤(넉백이 끝나거나 바위에 꽂힐 때) 한 번에 준다.
              // 그때까지 생물은 평소대로 움직이고, 주먹이 닿는 순간 섬광이 난다.
              creature.knockbackDelay = SMASH_STRIKE_END;
              creature.knockbackPendingDamage = smash.damage;
              const awayDistance = Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y);
              const awayX = awayDistance > .001 ? (creature.x - runtime.player.x) / awayDistance : dirX;
              const awayY = awayDistance > .001 ? (creature.y - runtime.player.y) / awayDistance : dirY;
              const scale = creature.boss ? .5 : 1;
              creature.knockbackX = awayX * smash.knockback * scale; creature.knockbackY = awayY * smash.knockback * scale;
              creature.knockbackLife = MUDFLAT_SMASH_KNOCKBACK_SECONDS; creature.knockbackCast = runtime.smashCastId;
              creature.knockbackDamage = smash.damage; creature.knockbackRockBonus = smash.rockBonus; creature.knockbackChain = smash.chain;
              runtime.bursts.push({ id: sequenceRef.current++, x: creature.x, y: creature.y, life: .3, maxLife: .3, color: "#ff8a3c", size: creature.size + 6 });
              hits += 1;
            }
            runtime.player.facing = angle;
            runtime.smashEffect = SMASH_EFFECT_SECONDS; runtime.smashAngle = angle; runtime.smashClock = smash.cooldown;
            if (supervisorRef.current) appendSupervisorEvent("smash", `뻘권 Lv.${smashLevel} · ${hits}마리`, runtime);
          } else runtime.smashClock = .1;
        }
        const harpoonLevel = runtime.levels.harpoon ?? 0;
        if (runtime.mode === "normal" && harpoonLevel > 0 && runtime.harpoonClock <= 0) {
          const target = revealedCreatures.reduce<Creature | null>((nearest, item) => {
            if (!nearest) return item;
            return Math.hypot(item.x - runtime.player.x, item.y - runtime.player.y) < Math.hypot(nearest.x - runtime.player.x, nearest.y - runtime.player.y) ? item : nearest;
          }, null);
          if (target) {
            const stats = mudflatHarpoonStats(harpoonLevel, netLevel);
            const dx = target.x - runtime.player.x; const dy = target.y - runtime.player.y; const distance = Math.hypot(dx, dy) || 1;
            const angle = Math.atan2(dy, dx);
            runtime.harpoons.push({
              id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y,
              vx: dx / distance * stats.speed, vy: dy / distance * stats.speed,
              damage: stats.damage * toolPower, distance: 0, maxDistance: stats.range, angle, hitIds: new Set<number>(),
            });
            runtime.harpoonClock = stats.interval;
          } else runtime.harpoonClock = .15;
        }
        for (const harpoon of runtime.harpoons) {
          const previousPosition = { x: harpoon.x, y: harpoon.y };
          const step = Math.min(Math.hypot(harpoon.vx, harpoon.vy) * dt, Math.max(0, harpoon.maxDistance - harpoon.distance));
          harpoon.x += Math.cos(harpoon.angle) * step;
          harpoon.y += Math.sin(harpoon.angle) * step;
          harpoon.distance += step;
          for (const creature of revealedCreatures) {
            if (harpoon.hitIds.has(creature.id)) continue;
            if (distanceToSegment(creature, previousPosition, harpoon) <= creature.size + 7) {
              damageCreature(creature, harpoon.damage, .16);
              harpoon.hitIds.add(creature.id);
            }
          }
        }
        runtime.harpoons = runtime.harpoons.filter((item) => item.distance < item.maxDistance);

        const electricLevel = runtime.levels.electric ?? 0;
        if (runtime.mode === "normal" && electricLevel > 0 && runtime.player.hp > 50) {
          const electric = mudflatElectricStats(electricLevel);
          if (runtime.electricClock <= 0) {
            const reach = electric.reach;
            for (const creature of revealedCreatures) {
              if (Math.hypot(creature.x - runtime.player.x, creature.y - runtime.player.y) <= reach + creature.size) damageCreature(creature, electric.damage * toolPower, .14);
            }
            runtime.electricPulseLife = .42;
            runtime.electricClock = electric.interval;
          }
          if (runtime.selfShockClock <= 0) {
            damagePlayer(electric.selfDamage, "#79ddff", "전기 스파크 자기 피해", false);
            const hasSelfShockMessage = runtime.selfShockNotified;
            showPlayerMessage(hasSelfShockMessage ? "악 찌릿찌릿해!" : "악 찌릿찌릿해, 전기를 계속 쓸 수는 없겠네.", hasSelfShockMessage ? 1 : 3, hasSelfShockMessage ? .7 : 1);
            runtime.selfShockNotified = true;
            runtime.selfShockClock = electric.selfInterval;
          }
          runtime.electricStopNotified = false;
        } else {
          runtime.electricClock = 0;
          runtime.selfShockClock = 10;
          if (runtime.mode === "normal" && electricLevel > 0 && runtime.player.hp <= 50 && !runtime.electricStopNotified && runtime.playerMessageLife <= 0) {
            showPlayerMessage("체력이 부족해서 지금은 전기 스파크를 못 쓰겠어.", 3);
            runtime.electricStopNotified = true;
          }
        }

        const castNetLevel = runtime.levels["cast-net"] ?? 0;
        if (runtime.mode === "normal" && castNetLevel > 0 && runtime.castNetClock <= 0) {
          const castNet = mudflatCastNetStats(castNetLevel);
          const target = findCastNetTarget({
            creatures: runtime.creatures, player: runtime.player, width, height, stats: castNet,
            nets: runtime.castNets, now: actionTime, canCatch: canNetCatch,
            canPlace: (point: Point, radius: number) => campObstacleAllowed(point, radius + 8),
          });
          if (target) {
            runtime.castNets.push(createCastNet(sequenceRef.current++, runtime.player, target, castNet, toolPower));
            runtime.castNetClock = castNet.interval;
          } else {
            runtime.castNetClock = CAST_NET_RETRY;
          }
        }

        const saltLevel = runtime.levels.salt ?? 0;
        if (saltLevel > 0) {
          const count = 1 + Math.floor(saltLevel / 2);
          for (let index = 0; index < count; index += 1) {
            const spirit = saltSpiritPose(actionTime, saltLevel, index);
            const saltX = runtime.player.x + spirit.x;
            const saltY = runtime.player.y + spirit.y;
            for (const creature of revealedCreatures) if (creature.saltHit <= 0 && Math.hypot(creature.x - saltX, creature.y - saltY) < creature.size + 10) { damageCreature(creature, (3 + saltLevel * 2) * toolPower, .1); creature.saltHit = .22; }
          }
        }

        const tongLevel = runtime.levels.tongs ?? 0;
        if (runtime.mode === "normal" && tongLevel > 0) {
          const tong = mudflatTongStats(tongLevel);
          const angle = actionTime * tong.rotationSpeed;
          const lumiTool = characterId === "lumi" ? lumiTongPose(runtime.lumiMotion, tong.reach) : null;
          const tipX = runtime.player.x + (lumiTool ? lumiTool.tipX : Math.cos(angle) * tong.reach);
          const tipY = runtime.player.y + (lumiTool ? lumiTool.tipY : Math.sin(angle) * tong.reach);
          for (const creature of revealedCreatures) {
            if (creature.saltHit <= 0 && Math.hypot(creature.x - tipX, creature.y - tipY) < creature.size + 10) {
              damageCreature(creature, tong.power * toolPower, .1); creature.saltHit = .22;
            }
          }

          const rockerLevel = runtime.levels.rocker ?? 0;
          if (rockerLevel > 0 && !runtime.rockFlipEffect && runtime.rockTurnClock <= 0) {
            const target = runtime.rocks
              .filter((rock) => rock.lift === undefined && Math.hypot(rock.x - runtime.player.x, rock.y - runtime.player.y) <= tong.reach + rock.radius)
              .sort((left, right) => Math.hypot(left.x - runtime.player.x, left.y - runtime.player.y) - Math.hypot(right.x - runtime.player.x, right.y - runtime.player.y))[0];
            if (target) {
              const stats = mudflatRockTurnerStats(rockerLevel);
              runtime.rockFlipEffect = { rockId: target.id, x: target.x, y: target.y, life: stats.processingTime, maxLife: stats.processingTime };
              runtime.rockTurnClock = 0;
              if (supervisorRef.current) appendSupervisorEvent("rock-flip-started", `돌뒤집개 Lv.${rockerLevel} · 바위 ${target.id}`, runtime);
            } else runtime.rockTurnClock = .12;
          }
        }
        damageAndCollect();
      }
      advanceFirstMoveGuide(dt);
      if (supervisorRef.current) {
        supervisorTelemetryClock -= dt;
        if (supervisorTelemetryClock <= 0) {
          appendSupervisorEvent("snapshot", "5초 상태 기록", runtime);
          supervisorTelemetryClock += 5;
        }
        supervisorMotionClock -= dt;
        if (Math.hypot(supervisorDecisionRef.current.x, supervisorDecisionRef.current.y) <= .35) supervisorMotionIdle += dt;
        if (supervisorMotionClock <= 0) {
          const decisionState = supervisorDecisionRef.current;
          const displacement = Math.hypot(runtime.player.x - supervisorMotionPoint.x, runtime.player.y - supervisorMotionPoint.y);
          if (Math.hypot(decisionState.x, decisionState.y) > .35 && displacement < 10 && supervisorMotionIdle < .5
            && runtime.elapsed - decisionState.lastMovementWarningAt > 2) {
            decisionState.lastMovementWarningAt = runtime.elapsed;
            appendSupervisorEvent("movement-warning", `이동 명령 중 정체 · 2초 이동 ${Math.round(displacement)}px`, runtime);
          }
          supervisorMotionPoint = { x: runtime.player.x, y: runtime.player.y };
          supervisorMotionClock += 2;
          supervisorMotionIdle = 0;
        }
      }

      const hasVisibleSeafood = runtime.creatures.some((creature) => {
        if (!isCreatureRevealed(creature)) return false;
        const screenX = width / 2 + creature.x - runtime.player.x;
        const screenY = height / 2 + creature.y - runtime.player.y;
        const margin = Math.max(10, creature.size * 1.6);
        return screenX >= -margin && screenX <= width + margin && screenY >= -margin && screenY <= height + margin;
      });
      if (tutorialActiveAtFrame || inBaseCamp || hasVisibleSeafood) {
        runtime.emptySeafoodSeconds = 0;
        runtime.emptySeafoodDamageClock = 0;
      } else {
        runtime.emptySeafoodSeconds += dt;
        const emptyHazard = mudflatStageEmptySeafoodHazard(runtime.emptySeafoodSeconds, runtime.stage);
        if (emptyHazard.damagePerSecond > 0) {
          runtime.emptySeafoodDamageClock += dt;
          while (runtime.emptySeafoodDamageClock >= 1) {
            runtime.emptySeafoodDamageClock -= 1;
            if (supervisorRef.current) supervisorLastDamageRef.current = "해산물이 보이지 않는 깊은 구역 피해";
            runtime.player.hp = Math.max(0, runtime.player.hp - emptyHazard.damagePerSecond);
            if (supervisorRef.current) appendSupervisorEvent("damage", `해산물이 보이지 않는 깊은 구역 피해 · -${emptyHazard.damagePerSecond}`, runtime);
            runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, life: .4, maxLife: .4, color: emptyHazard.damagePerSecond >= 10 ? "#8bbcff" : "#d6bcff", size: 22 });
            runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 4, life: .8, text: `-${emptyHazard.damagePerSecond}`, color: PLAYER_DAMAGE_TEXT_COLOR, kind: "playerDamage" });
          }
        } else runtime.emptySeafoodDamageClock = 0;
      }

      const pickupRadius = mudflatPickupRadius(runtime.levels.basket ?? 0, runtime.equipment.cooler ?? 0);
      runtime.xpCollectLife = Math.max(0, runtime.xpCollectLife - dt);
      // 소쿠리의 달인: 주기 흡입과 방어 충전. 캠프 안에서도 보석은 날아오므로 멈추지 않는다.
      const guardLevel = runtime.mode === "normal" ? (runtime.levels["guard-basket"] ?? 0) : 0;
      if (guardLevel > 0) {
        const guard = mudflatGuardBasketStats(guardLevel);
        runtime.guardBasketFlashLife = Math.max(0, runtime.guardBasketFlashLife - dt);
        runtime.guardBasketInvulnerable = Math.max(0, runtime.guardBasketInvulnerable - dt);
        if (runtime.guardBasketCharges < guard.charges) {
          runtime.guardBasketRechargeClock += dt;
          if (runtime.guardBasketRechargeClock >= guard.rechargeSeconds) { runtime.guardBasketRechargeClock = 0; runtime.guardBasketCharges += 1; runtime.guardBasketFlashLife = .5; }
        } else runtime.guardBasketRechargeClock = 0;
        runtime.guardBasketPullClock += dt;
        if (runtime.guardBasketPullClock >= guard.pullInterval) {
          runtime.guardBasketPullClock = 0;
          let pulled = 0;
          for (const pickup of runtime.pickups) {
            if (Math.hypot(pickup.x - runtime.player.x, pickup.y - runtime.player.y) <= guard.pullRadius && startExperiencePull(pickup, runtime.player)) pulled += 1;
          }
          if (pulled > 0) {
            runtime.bursts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y, life: .3, maxLife: .3, color: "#f3d38a", size: 64 });
            runtime.xpCollectLife = EXPERIENCE_FLASH_SECONDS;
          }
        }
      }
      let earnedExperience = 0;
      for (const pickup of runtime.pickups) {
        // 베이스캠프에서는 채집 도구만 멈춘다. 캠프 안에 먼저 떨어진 경험치는 그대로 끌어와 획득한다.
        const gained = advanceExperiencePickup(pickup, runtime.player, pickupRadius, dt);
        if (gained > 0) {
          runtime.gemsCollected += 1;
          if (runtime.mode === "normal" && runtime.gemsCollected === MUDFLAT_GUARD_BASKET_UNLOCK_GEMS) runtime.discoveryMessageLife = 3;
        }
        earnedExperience += gained;
      }
      runtime.xp += earnedExperience;
      if (earnedExperience > 0) runtime.xpCollectLife = EXPERIENCE_FLASH_SECONDS;
      runtime.pickups = runtime.pickups.filter((item) => item.xp > 0);
      for (const burst of runtime.bursts) burst.life -= dt;
      runtime.bursts = runtime.bursts.filter((item) => item.life > 0);
      for (const print of runtime.mudPrints) print.life -= dt;
      runtime.mudPrints = runtime.mudPrints.filter((item) => item.life > 0).slice(-28);
      for (const reveal of runtime.clamReveals) reveal.life -= dt;
      runtime.clamReveals = runtime.clamReveals.filter((item) => item.life > 0);
      for (const label of runtime.floatTexts) { label.life -= dt; label.y -= 28 * dt; }
      runtime.floatTexts = runtime.floatTexts.filter((item) => item.life > 0);
      if (runtime.xp >= runtime.nextXp && !coopHold && coopHoldAllowed) {
        runtime.xp -= runtime.nextXp; runtime.level += 1; runtime.nextXp = Math.floor(runtime.nextXp * 1.24 + 4); runtime.paused = true;
        const nextChoices = mudflatUpgradeChoices(runtime.level, runtime.skillInventory, runtime.mode, Math.random, runtime);
        if (nextChoices.length) { setChoices(nextChoices); setScreen("upgrade"); if ("vibrate" in navigator) navigator.vibrate([30, 30, 30]); }
        else runtime.paused = false;
      }
      if (earnedExperience > 0) { hudClock = 0; snapshot(runtime); }
      // 체력 0: 바로 끝내지 않고 사망 연출을 시작한다(입력 차단, 세상은 슬로우모션). 2초 뒤 루프에서 endRun을 부른다.
      if (runtime.player.hp <= 0 && runtime.deathClock === undefined) { runtime.deathClock = 0; resetMovementInput(); }
    };

    const draw = (width: number, height: number) => {
      visibleCreatureCount = 0;
      const sceneScale = Math.max(MUDFLAT_SHARE_SCENE_WIDTH / width, MUDFLAT_SHARE_SCENE_HEIGHT / height);
      const sceneHalfWidth = MUDFLAT_SHARE_SCENE_WIDTH / sceneScale / 2; const sceneHalfHeight = MUDFLAT_SHARE_SCENE_HEIGHT / sceneScale / 2;
      const inBaseCamp = runtime.baseCampGuideShown && isInsideBaseCamp(runtime.player, runtime.baseCamp, runtime.stage);
      const actionTime = runtimeActionTime(runtime);
      const tutorialActive = firstMoveGuideActive(runtime);
      context.clearRect(0, 0, width, height);
      const tide = Math.min(1, runtime.elapsed / MUDFLAT_RUN_SECONDS);
      drawMudflat(context, width, height, runtime.player, tide, stageProfile);
      const returnTide = mudflatTideStats(runtime.elapsed, runtime.player.maxHp);
      const returnTideFill = returnTide.active ? returnTideFillProgress(runtime.elapsed) : 0;
      const stageTide = mudflatStageTideState(runtime.elapsed, stageProfile.tideInterval);
      const waterFill = returnTide.active ? returnTideFill : stageTide.fill;
      if (waterFill > 0) {
        const waterHeight = height * waterFill;
        const waterTop = height - waterHeight;
        context.save(); context.globalAlpha = waterFill; context.beginPath(); context.rect(0, waterTop, width, waterHeight); context.clip();
        const flood = context.createLinearGradient(0, waterTop, 0, height);
        flood.addColorStop(0, `rgba(83,176,198,${.34 + waterFill * .16})`);
        flood.addColorStop(1, `rgba(19,81,117,${.46 + waterFill * .18})`);
        context.fillStyle = flood; context.fillRect(0, waterTop, width, waterHeight);
        context.fillStyle = `rgba(9,46,66,${waterFill * .18})`; context.fillRect(0, waterTop, width, waterHeight);
        context.strokeStyle = "rgba(222,250,255,.28)"; context.lineWidth = 2;
        for (let wave = 0; wave < 5; wave += 1) {
          const y = waterTop + (actionTime * 26 + wave * (Math.max(42, waterHeight / 5) + 24)) % (waterHeight + 48) - 24;
          context.beginPath();
          for (let x = -18; x <= width + 18; x += 18) {
            const waveY = y + Math.sin(x * .045 + actionTime * 3 + wave) * 5;
            if (x === -18) context.moveTo(x, waveY); else context.lineTo(x, waveY);
          }
          context.stroke();
        }
        context.restore();
      }
      const screenPoint = (point: Point) => ({ x: width / 2 + point.x - runtime.player.x, y: height / 2 + point.y - runtime.player.y });
      const tideSurge = stageTide.fill;
      if (stageProfile.waterChannels && tideSurge > 0) {
        context.save(); context.globalAlpha = tideSurge;
        drawWaterChannelArrows(context, width, height, runtime.player, actionTime, stageProfile);
        context.restore();
      }

      if (stageProfile.safeZone !== "none") {
        const safe = screenPoint(runtime.safeZone);
        const hillAlpha = runtime.safeZoneTransition > 0 ? Math.max(0, 1 - runtime.safeZoneTransition / .72) : 1;
        context.save(); context.globalAlpha = hillAlpha; context.translate(safe.x, safe.y);
        const hill = context.createRadialGradient(-18, -22, 10, 0, 0, 118);
        hill.addColorStop(0, "rgba(239,241,242,.97)"); hill.addColorStop(.72, "rgba(185,191,195,.92)"); hill.addColorStop(1, "rgba(119,128,134,.76)");
        context.fillStyle = hill; context.strokeStyle = "rgba(247,249,250,.94)"; context.lineWidth = 4;
        context.beginPath(); context.ellipse(0, 0, 112, 94, -.12, 0, Math.PI * 2); context.fill(); context.stroke();
        context.strokeStyle = "rgba(255,255,255,.43)"; context.lineWidth = 2;
        for (let ridge = 0; ridge < 3; ridge += 1) { context.beginPath(); context.ellipse(0, 8 + ridge * 6, 76 - ridge * 14, 54 - ridge * 10, -.12, Math.PI * .1, Math.PI * .92); context.stroke(); }
        context.fillStyle = "rgba(245,248,250,.96)"; context.font = "900 12px system-ui"; context.textAlign = "center"; context.fillText("언덕배기 · 돌발 물살 대피처", 0, -126); context.restore();
      }
      if (runtime.baseCampGuideShown) drawBaseCamp(context, screenPoint(runtime.baseCamp), returnTide.guideVisible, returnTide.active, actionTime, runtime.stage);
      if (runtime.hoeEffect > 0) drawHarvestPulse(context, width / 2, height / 2, 78 + (runtime.levels.hoe ?? 0) * 12, runtime.hoeEffect, actionTime);
      for (const print of runtime.mudPrints) {
        const point = screenPoint(print); if (point.x < -35 || point.y < -35 || point.x > width + 35 || point.y > height + 35) continue;
        const alpha = Math.max(0, print.life / print.maxLife);
        context.save(); context.globalAlpha = alpha * .78; context.translate(point.x, point.y); context.rotate(print.angle);
        context.fillStyle = "rgba(25,17,15,.5)";
        context.beginPath(); context.ellipse(0, 0, 7, 4.2, print.side * .18, 0, Math.PI * 2); context.fill();
        context.strokeStyle = "rgba(180,218,204,.16)"; context.lineWidth = 1;
        context.beginPath(); context.ellipse(0, 1, 15 * (1.1 - alpha * .25), 6 * (1.1 - alpha * .25), 0, 0, Math.PI * 2); context.stroke();
        context.restore();
      }
      for (const falling of runtime.fallingRocks) {
        drawFallingRockTarget(context, screenPoint(falling), falling);
      }

      for (const pit of runtime.firePits) {
        const point = screenPoint(pit); if (point.x < -90 || point.y < -110 || point.x > width + 90 || point.y > height + 90) continue;
        drawFirePit(context, point.x, point.y, pit.radius, pit.age, pit.life, actionTime, pit.id);
      }
      for (const patch of runtime.frostPatches) {
        const point = screenPoint(patch); if (point.x < -70 || point.y < -70 || point.x > width + 70 || point.y > height + 70) continue;
        drawFrostPatch(context, point.x, point.y, patch.radius, patch.age, patch.life, actionTime);
      }
      for (const hole of runtime.clamHoles) {
        const point = screenPoint(hole); if (point.x < -35 || point.y < -35 || point.x > width + 35 || point.y > height + 35) continue;
        context.save(); context.translate(point.x, point.y); drawClamHole(context, hole); context.restore();
      }
      for (const unit of runtime.hoeBots) {
        const point = screenPoint(unit); if (point.x < -40 || point.y < -40 || point.x > width + 40 || point.y > height + 40) continue;
        drawHoeBot(context, point.x, point.y, unit.phase, unit.digClock, actionTime, unit.facing);
      }

      for (const rock of runtime.rocks) {
        const point = screenPoint(rock); if (point.x < -45 || point.y < -45 || point.x > width + 45 || point.y > height + 45) continue;
        const effect = runtime.rockFlipEffect?.rockId === rock.id ? runtime.rockFlipEffect : undefined;
        context.save(); context.translate(point.x, point.y); drawRock(context, rock, effect, rockLiftHeight(rock)); context.restore();
      }

      for (const pickup of runtime.pickups) {
        if (pickup.phase !== "idle") continue;
        const point = screenPoint({ x: pickup.visualX, y: pickup.visualY });
        context.save(); context.translate(point.x, point.y); drawExperiencePickup(context, pickup, actionTime); context.restore();
      }
      for (const ray of runtime.flameRays) {
        const point = screenPoint(ray);
        drawFlameRay(context, point.x, point.y, ray.angle, ray.age, ray.length, ray.width, actionTime, ray.offset ?? 0);
      }
      for (const wave of runtime.frostWaves) {
        const point = screenPoint(wave);
        drawFrostWave(context, point.x, point.y, wave.age, wave.radius);
      }
      for (const bolt of runtime.thunderbolts) {
        const point = screenPoint(bolt);
        drawThunderbolt(context, point.x, point.y, bolt, actionTime);
      }
      for (const arc of runtime.lightningArcs) {
        const from = screenPoint(arc); const to = screenPoint({ x: arc.tx, y: arc.ty });
        drawLightningArc(context, from.x, from.y, to.x, to.y, arc.age, arc.id);
      }
      for (const ball of runtime.fireballs) {
        const point = screenPoint(ball); if (point.x < -60 || point.y < -60 || point.x > width + 60 || point.y > height + 60) continue;
        drawFireball(context, point.x, point.y, Math.atan2(ball.vy, ball.vx), ball.age, actionTime);
      }
      for (const ball of runtime.bossFireballs) {
        const point = screenPoint(ball); if (point.x < -60 || point.y < -60 || point.x > width + 60 || point.y > height + 60) continue;
        drawFireball(context, point.x, point.y, Math.atan2(ball.vy, ball.vx), ball.age, actionTime, true);
      }
      for (const claw of runtime.bossClaws) {
        const point = screenPoint(claw);
        drawBossClaw(context, point.x, point.y, claw.spin, bossStats.claw.radius);
      }
      for (const projectile of runtime.projectiles) {
        const point = screenPoint(projectile);
        context.save(); context.translate(point.x, point.y); context.rotate(Math.atan2(projectile.vy, projectile.vx));
        context.strokeStyle = "#f7e5b8"; context.lineWidth = 2;
        context.beginPath(); context.arc(0, 0, 11, 0, Math.PI * 2); context.stroke();
        for (let line = -1; line <= 1; line += 1) { context.beginPath(); context.moveTo(-9, line * 5); context.lineTo(9, line * 5); context.moveTo(line * 5, -9); context.lineTo(line * 5, 9); context.stroke(); }
        context.restore();
      }
      for (const harpoon of runtime.harpoons) {
        const point = screenPoint(harpoon);
        drawHarpoonSprite(context, point.x, point.y, harpoon.angle);
      }
      for (const creature of runtime.creatures) {
        const visibility = creatureRevealStrength(creature);
        const point = screenPoint(creature); if (visibility <= 0 || point.x < -70 || point.y < -70 || point.x > width + 70 || point.y > height + 70) continue;
        if (Math.abs(point.x - width / 2) <= sceneHalfWidth && Math.abs(point.y - height / 2) <= sceneHalfHeight) visibleCreatureCount += 1;
        if ((creature.knockbackLife ?? 0) > 0 && !((creature.knockbackDelay ?? 0) > 0)) drawKnockbackWind(context, point.x, point.y, creature.size, creature.knockbackX ?? 0, creature.knockbackY ?? 0, creature.knockbackLife ?? 0, actionTime + creature.id);
        const slowRemaining = creature.slowUntil !== undefined ? creature.slowUntil - runtime.elapsed : 0;
        if (slowRemaining > 0 && (creature.slowFactor ?? 0) > 0) drawFrostMark(context, point.x, point.y, creature.size, (creature.slowFactor ?? 0) >= 1, slowRemaining, actionTime);
        if ((creature.shockUntil ?? 0) > runtime.elapsed) drawShockMark(context, point.x, point.y, creature.size, actionTime);
        const netStruggle = castNetMovementMultiplier(creature, runtime.castNets) === 0 ? Math.sin(actionTime * 19 + creature.id) * .8 : 0;
        const emerging = creature.eventKind === "mud-zombie" && (creature.emergeSeconds ?? 0) > 0;
        if (emerging) {
          const emergeProgress = 1 - Math.min(1, (creature.emergeSeconds ?? 0) / 2);
          context.save(); context.translate(point.x, point.y + creature.size * .72);
          context.fillStyle = "rgba(42,27,20,.72)"; context.strokeStyle = "rgba(151,111,72,.55)"; context.lineWidth = 2;
          context.beginPath(); context.ellipse(0, 0, creature.size * (1.15 + emergeProgress * .45), creature.size * (.34 + emergeProgress * .12), creature.phase, 0, Math.PI * 2); context.fill(); context.stroke(); context.restore();
        }
        const bossLift = creature.boss ? bossJumpHeight(creature) : 0;
        const bossWindupLeft = creature.boss && creature.bossSkill ? bossWindup(creature) - (creature.bossSkillPhase ?? 0) : 0;
        const bossShake = bossWindupLeft > 0 ? Math.sin(actionTime * 60) * 3 : 0;
        if (creature.boss && creature.bossSkill) drawBossTelegraph(context, point.x, point.y, creature.size, creature.bossSkill, bossWindupLeft, bossLift, creature.jumpX !== undefined && creature.jumpY !== undefined ? screenPoint({ x: creature.jumpX, y: creature.jumpY }) : null, actionTime);
        context.save();
        context.globalAlpha = visibility * (emerging ? .25 + (1 - Math.min(1, (creature.emergeSeconds ?? 0) / 2)) * .75 : 1);
        context.translate(point.x + netStruggle + bossShake, point.y - bossLift);
        if (emerging) {
          const emergeScale = .35 + (1 - Math.min(1, (creature.emergeSeconds ?? 0) / 2)) * .65;
          context.translate(0, creature.size * (1 - emergeScale)); context.scale(emergeScale, emergeScale);
        }
        drawCreatureSprite(context, creature, actionTime, creatureSprites); context.restore();
        if (creature.boss || creature.hp < creature.maxHp) {
          context.save(); context.globalAlpha = visibility;
          const visualSize = creature.size * (creature.visualScale ?? 1);
          const barWidth = creature.boss ? 104 : Math.max(28, visualSize * 2);
          const barY = point.y - visualSize - (creature.boss ? 29 : 13);
          context.fillStyle = "rgba(28,22,21,.64)"; roundedRect(context, point.x - barWidth / 2, barY, barWidth, creature.boss ? 9 : 5, 4); context.fill();
          context.fillStyle = creature.boss ? "#ffd55f" : "#ff8a6f"; roundedRect(context, point.x - barWidth / 2 + 2, barY + 2, Math.max(0, (barWidth - 4) * creature.hp / creature.maxHp), creature.boss ? 5 : 1.5, 3); context.fill();
          if (creature.boss) { context.fillStyle = "#fff4cf"; context.font = "800 12px system-ui"; context.textAlign = "center"; context.fillText("대왕 박하지", point.x, barY - 6); }
          context.restore();
        }
      }
      for (const netSlam of runtime.netSlams) {
        if (!netSlam.area && !mudflatKidsNetCanTarget(netSlam, runtime.player, width, height)) continue;
        const point = screenPoint(netSlam);
        drawDipNetSlam(context, { x: width / 2, y: height / 2 }, point, netSlam);
      }
      for (const castNet of runtime.castNets) {
        drawCastNetThrow(context, screenPoint({ x: castNet.originX, y: castNet.originY }), screenPoint(castNet), castNet);
      }
      for (const burst of runtime.bursts) {
        const point = screenPoint(burst); const progress = 1 - burst.life / burst.maxLife;
        context.save(); context.globalAlpha = Math.max(0, burst.life / burst.maxLife);
        for (let particle = 0; particle < 8; particle += 1) {
          const angle = particle / 8 * Math.PI * 2 + burst.id;
          const distance = progress * (burst.size + 20);
          context.fillStyle = burst.color; context.beginPath(); context.arc(point.x + Math.cos(angle) * distance, point.y + Math.sin(angle) * distance, 3 + (particle % 2), 0, Math.PI * 2); context.fill();
        }
        context.restore();
      }
      if (runtime.mode === "normal" && (runtime.levels["guard-basket"] ?? 0) > 0) {
        const guard = mudflatGuardBasketStats(runtime.levels["guard-basket"] ?? 1);
        drawGuardBasketRing(context, width / 2, height / 2, runtime.guardBasketCharges, guard.charges, runtime.guardBasketCharges < guard.charges ? runtime.guardBasketRechargeClock / guard.rechargeSeconds : 1, runtime.guardBasketFlashLife,
          actionTime, runtime.guardBasketCharges < guard.charges ? guard.rechargeSeconds - runtime.guardBasketRechargeClock : 0, runtime.guardBasketInvulnerable);
      }
      if (!inBaseCamp && (runtime.levels.salt ?? 0) > 0) {
        const count = 1 + Math.floor((runtime.levels.salt ?? 0) / 2);
        for (let index = 0; index < count; index += 1) {
          drawSaltSpirit(context, width / 2, height / 2, actionTime, runtime.levels.salt ?? 0, index);
        }
      }
      if (!inBaseCamp && runtime.mode === "normal" && characterId !== "lumi" && (runtime.levels.tongs ?? 0) > 0) {
        const tong = mudflatTongStats(runtime.levels.tongs);
        drawRotatingTongs(context, width / 2, height / 2, actionTime * tong.rotationSpeed, tong.reach);
      }
      if (runtime.rockFlipEffect) {
        const point = screenPoint(runtime.rockFlipEffect);
        drawRockHookBar(context, { x: width / 2, y: height / 2 }, point, runtime.rockFlipEffect);
      }
      const lumiTongReach = !inBaseCamp && runtime.mode === "normal" && (runtime.levels.tongs ?? 0) > 0 ? mudflatTongStats(runtime.levels.tongs).reach : 0;
      // 사망 연출: 첫 1초 동안 바라보던 반대쪽으로 넘어지며(90°까지 기울고 살짝 가라앉음) 그 뒤로는 쓰러진 채 둔다.
      const fall = runtime.deathClock !== undefined ? deathFallPose(runtime.deathClock, runtime.player.facing) : null;
      // 같이 하기: 동료를 내 캐릭터보다 먼저 그린다(겹치면 내가 위).
      const coopView = coopRef.current;
      const coopActivePeers = coopView ? new Set(coopView.activePeers()) : null;
      if (coopView) for (const peer of coopView.peers.values()) {
        if (!peer.positioned || peer.status === "lobby") continue;
        drawCoopPeer(context, screenPoint(peer), peer, peer.status === "playing" && !coopActivePeers?.has(peer));
      }
      context.save();
      if (fall) { context.translate(width / 2, height / 2 + fall.sink); context.rotate(fall.rotate); context.translate(-width / 2, -height / 2); }
      if (lumiArt) drawLumiGatherer(context, width / 2, height / 2, runtime.lumiMotion, lumiArt,
        actionTime, runtime.player.damageCooldown > 0, (runtime.equipment.headlamp ?? 0) > 0, lumiTongReach);
      // 뻘권 중에도 몸통은 제자리에 둔다(자리가 빠졌다 끼워지는 느낌을 없앰). 동작은 팔·불주먹 연출이 맡는다.
      if (characterId !== "lumi") drawGatherer(context, width / 2, height / 2, runtime.player, characterId, (runtime.equipment.headlamp ?? 0) > 0);
      context.restore();
      // 뻘권 충전: 주먹에 불씨가 차오르고 준비되면 불꽃이 일렁인다(루미는 몸 옆 주황 발광). 발동 연출 중에는 그리지 않는다.
      if (runtime.mode === "normal" && (runtime.levels.smash ?? 0) > 0 && runtime.smashEffect <= 0) {
        const smashCharge = mudflatSkillCharge(runtime.smashClock, mudflatSmashStats(runtime.levels.smash ?? 1).cooldown, .1);
        drawSmashEmber(context, width / 2, height / 2, runtime.player.facing, smashCharge.fill, smashCharge.ready, actionTime, characterId === "lumi");
      }
      if (runtime.smashEffect > 0) {
        const smashStats = mudflatSmashStats(Math.max(1, runtime.levels.smash ?? 0));
        drawSmashCast(context, width / 2, height / 2, runtime.smashAngle, 1 - runtime.smashEffect / SMASH_EFFECT_SECONDS, smashStats.length, smashStats.width, characterId === "lumi", actionTime);
      }
      const freshWave = runtime.frostWaves.find((wave) => wave.age < .3);
      if (freshWave) drawFrostCast(context, width / 2, height / 2, freshWave.age, characterId === "lumi");
      const freshArc = runtime.lightningArcs.find((arc) => arc.age < .25 && Math.abs(arc.x - runtime.player.x) < .5 && Math.abs(arc.y - runtime.player.y) < .5);
      if (freshArc) drawLightningCast(context, width / 2, height / 2, Math.atan2(freshArc.ty - freshArc.y, freshArc.tx - freshArc.x), freshArc.age, characterId === "lumi");
      if (runtime.rockLiftEffect > 0) {
        const liftStats = mudflatRockLiftStats(Math.max(1, runtime.levels["rock-lift"] ?? 0));
        drawRockLiftCast(context, width / 2, height / 2, 1 - runtime.rockLiftEffect / (MUDFLAT_ROCK_LIFT_SECONDS + MUDFLAT_ROCK_LIFT_FALL_SECONDS), Math.min(liftStats.radius, Math.hypot(width, height)), characterId === "lumi");
      }
      for (const falling of runtime.fallingRocks) {
        drawFallingRockBody(context, screenPoint(falling), falling, height);
      }
      for (const reveal of runtime.clamReveals) {
        const point = screenPoint(reveal); const progress = 1 - reveal.life / reveal.maxLife;
        context.save(); context.globalAlpha = Math.min(1, reveal.life * 3); context.translate(point.x, point.y - progress * 26);
        if (reveal.type === "pearl") {
          const glow = context.createRadialGradient(0, 0, 2, 0, 0, 22); glow.addColorStop(0, "#fffef2"); glow.addColorStop(.35, "#ffe98e"); glow.addColorStop(1, "rgba(255,219,94,0)");
          context.fillStyle = glow; context.beginPath(); context.arc(0, 0, 22, 0, Math.PI * 2); context.fill();
          const pearlImage = creatureSprites.get("pearl-reveal");
          if (pearlImage?.complete && pearlImage.naturalWidth > 0) {
            const pearlSize = 52 + Math.sin(progress * Math.PI) * 8;
            context.drawImage(pearlImage, -pearlSize / 2, -pearlSize / 2, pearlSize, pearlSize);
          } else {
            context.fillStyle = "#fffbe3"; context.beginPath(); context.arc(0, 0, 8, 0, Math.PI * 2); context.fill();
          }
        } else if (reveal.type === "gaebul") {
          const image = creatureSprites.get("gaebul-reveal");
          if (image?.complete && image.naturalWidth > 0) {
            const drawWidth = 62;
            const drawHeight = drawWidth * image.naturalHeight / image.naturalWidth;
            context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
          } else {
            context.fillStyle = "#c98265";
            context.beginPath(); context.ellipse(0, 0, 28, 8, .08, 0, Math.PI * 2); context.fill();
            context.strokeStyle = "rgba(98,54,43,.52)"; context.lineWidth = 2; context.stroke();
          }
        } else {
          const isRazorClam = reveal.type === "razor-clam";
          const image = creatureSprites.get(isRazorClam ? "razor-clam-reveal" : "clam-reveal");
          const clamGrade = MUDFLAT_CLAM_GRADES.find((grade) => grade.id === reveal.type);
          const clamSize = clamGrade?.visualSize ?? 42;
          if (image?.complete && image.naturalWidth > 0) {
            if (clamGrade?.vertical) {
              context.save(); context.rotate(Math.PI / 2);
              context.drawImage(image, -clamSize / 2, -clamSize * .2, clamSize, clamSize * .4);
              context.restore();
            } else context.drawImage(image, -clamSize / 2, -clamSize / 2, clamSize, clamSize);
          }
        }
        context.restore();
      }
      if (runtime.stage === GAEBUL_STAGE && runtime.deepMudGauge > .03) {
        const gaugeWidth = 94;
        const gaugeY = height / 2 + 47;
        context.save();
        context.fillStyle = "rgba(29,21,18,.74)"; roundedRect(context, width / 2 - gaugeWidth / 2, gaugeY, gaugeWidth, 15, 7); context.fill();
        context.fillStyle = runtime.deepMudLock > 0 ? "#ffbf7d" : "#8f6a4c";
        roundedRect(context, width / 2 - gaugeWidth / 2 + 2, gaugeY + 2, Math.max(4, (gaugeWidth - 4) * Math.min(1, runtime.deepMudGauge)), 11, 6); context.fill();
        context.fillStyle = "#fff3d8"; context.font = "900 9px system-ui"; context.textAlign = "center";
        context.fillText(runtime.deepMudLock > 0 ? "발 빠짐 탈출" : "발빠짐", width / 2, gaugeY - 4);
        context.restore();
      }
      if (runtime.electricPulseLife > 0) {
        const reach = mudflatElectricStats(runtime.levels.electric ?? 0).reach;
        const pulse = Math.min(1, runtime.electricPulseLife / .42);
        const centerX = width / 2; const centerY = height / 2;
        const phase = actionTime * 12;
        context.save(); context.globalCompositeOperation = "lighter";
        const cloud = context.createRadialGradient(centerX, centerY, reach * .08, centerX, centerY, reach * 1.04);
        cloud.addColorStop(0, `rgba(250,245,255,${pulse * .42})`);
        cloud.addColorStop(.32, `rgba(193,115,255,${pulse * .22})`);
        cloud.addColorStop(.7, `rgba(79,78,255,${pulse * .1})`);
        cloud.addColorStop(1, "rgba(72,62,255,0)");
        context.fillStyle = cloud; context.beginPath(); context.arc(centerX, centerY, reach * 1.05, 0, Math.PI * 2); context.fill();
        for (let ring = 0; ring < 3; ring += 1) {
          const ringRadius = reach * (.38 + ring * .22) + Math.sin(phase + ring * 1.8) * 5;
          context.strokeStyle = ring === 1 ? `rgba(235,188,255,${pulse * .65})` : `rgba(100,192,255,${pulse * .5})`;
          context.lineWidth = 1.5 + (2 - ring) * .6;
          context.setLineDash([5 + ring * 4, 9 - ring]); context.lineDashOffset = -phase * (4 + ring * 2);
          context.beginPath(); context.arc(centerX, centerY, ringRadius, phase * (.4 + ring * .11), phase * (.4 + ring * .11) + Math.PI * 1.45); context.stroke();
        }
        context.setLineDash([]);
        for (let bolt = 0; bolt < 10; bolt += 1) {
          const angle = bolt / 10 * Math.PI * 2 + phase * .24;
          const endRadius = reach * (.58 + ((bolt * 17) % 4) * .1);
          context.strokeStyle = bolt % 2 ? `rgba(124,222,255,${pulse * .8})` : `rgba(231,184,255,${pulse * .82})`;
          context.lineWidth = bolt % 3 === 0 ? 2.6 : 1.35;
          context.beginPath();
          context.moveTo(centerX + Math.cos(angle) * 14, centerY + Math.sin(angle) * 14);
          for (let step = 1; step <= 4; step += 1) {
            const distance = endRadius * step / 4;
            const jitter = Math.sin(phase * 2.6 + bolt * 3.1 + step * 4.7) * 10 * (step < 4 ? 1 : .25);
            context.lineTo(centerX + Math.cos(angle) * distance + Math.cos(angle + Math.PI / 2) * jitter, centerY + Math.sin(angle) * distance + Math.sin(angle + Math.PI / 2) * jitter);
          }
          context.stroke();
        }
        for (let spark = 0; spark < 18; spark += 1) {
          const angle = spark / 18 * Math.PI * 2 - phase * .32;
          const distance = reach * (.26 + ((spark * 7) % 11) / 18);
          const radius = 1.4 + (spark % 3) * .65;
          context.fillStyle = spark % 2 ? `rgba(225,188,255,${pulse * .78})` : `rgba(144,236,255,${pulse * .7})`;
          context.beginPath(); context.arc(centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance, radius, 0, Math.PI * 2); context.fill();
        }
        context.restore();
      }
      if (runtime.tideFlash > 0) {
        const tideFlashStrength = returnTide.active ? returnTideFill : 1;
        context.fillStyle = `rgba(84,181,206,${runtime.tideFlash * .28 * tideFlashStrength})`; context.fillRect(0, 0, width, height);
      }
      // Active rewards sit above the character and attack effects, below HUD/messages.
      if (!inBaseCamp) {
        for (const pickup of runtime.pickups) {
          if (pickup.phase === "idle") continue;
          const point = screenPoint({ x: pickup.visualX, y: pickup.visualY });
          context.save();
          context.lineCap = "round";
          for (let index = 0; index < pickup.trail.length; index += 1) {
            const from = screenPoint(pickup.trail[index]!);
            const to = index + 1 < pickup.trail.length ? screenPoint(pickup.trail[index + 1]!) : point;
            context.strokeStyle = `rgba(160, 234, 214, ${.05 + .16 * (index + 1) / pickup.trail.length})`;
            context.lineWidth = 1 + (index + 1) / pickup.trail.length;
            context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(to.x, to.y); context.stroke();
          }
          context.translate(point.x, point.y);
          const scale = pickup.phase === "pull" ? 1 - .25 * pickup.pullTime / pickup.pullDuration : 1;
          context.scale(scale, scale);
          drawExperiencePickup(context, pickup, actionTime);
          context.restore();
        }
        if (runtime.xpCollectLife > 0) {
          const progress = 1 - runtime.xpCollectLife / EXPERIENCE_FLASH_SECONDS;
          context.save(); context.translate(width / 2, height / 2 - 10);
          context.globalAlpha = (1 - progress) * .65;
          context.strokeStyle = "#ceeee2"; context.lineWidth = 1.3;
          const radius = 5 + progress * 9;
          context.beginPath(); context.moveTo(0, -radius); context.lineTo(radius * .8, 0);
          context.lineTo(0, radius); context.lineTo(-radius * .8, 0); context.closePath(); context.stroke();
          context.restore();
        }
      }
      const diggingHole = playerDigHoleId ? runtime.clamHoles.find((hole) => hole.id === playerDigHoleId && hole.progress > 0 && Math.hypot(hole.x - runtime.player.x, hole.y - runtime.player.y) <= MUDFLAT_DIG_RADIUS) : undefined;
      if (diggingHole) drawClamDigging(context, { x: width / 2, y: height / 2 }, screenPoint(diggingHole), diggingHole.progress / (diggingHole.kind === "gaebul" ? GAEBUL_DIG_SECONDS : CLAM_DIG_SECONDS));
      for (const label of runtime.floatTexts) {
        const point = screenPoint(label); context.save(); context.globalAlpha = Math.min(1, label.life * 2.5);
        const isPlayerDamage = label.kind === "playerDamage";
        context.font = isPlayerDamage ? "900 25px system-ui" : "900 14px system-ui"; context.textAlign = "center"; context.lineWidth = isPlayerDamage ? 6 : 4; context.strokeStyle = isPlayerDamage ? "rgba(42,14,18,.9)" : "rgba(38,29,27,.72)"; context.strokeText(label.text, point.x, point.y); context.fillStyle = label.color; context.fillText(label.text, point.x, point.y); context.restore();
      }
      if (stageProfile.darkness > 0) {
        drawMudflatDarkness(context, width, height, stageProfile.darkness, mudflatHeadlampDiscoveryRange(runtime.equipment.headlamp ?? 0), runtime.player.facing, runtime.equipment.headlamp ?? 0);
      }
      if (!returnTide.active && stageProfile.tideInterval > 0) {
        const phase = runtime.elapsed % stageProfile.tideInterval;
        const warning = stageProfile.tideInterval - phase;
        if (warning <= 7) {
          const warningText = `돌발 물살 접근 · ${Math.max(1, Math.ceil(warning))}초`;
          context.save(); context.fillStyle = "rgba(16,48,65,.92)"; roundedRect(context, width / 2 - 158, 88, 316, 42, 18); context.fill();
          context.strokeStyle = "#8de4ef"; context.lineWidth = 2; context.stroke(); context.fillStyle = "#eaffff"; context.font = "900 14px system-ui"; context.textAlign = "center";
          context.fillText(warningText, width / 2, 114); context.restore();
          if (stageProfile.safeZone !== "none") drawHillDirectionGuide(context, width, runtime.player, runtime.safeZone);
        }
      }
      if (returnTide.guideVisible) drawBaseCampDirectionGuide(context, width, height, runtime.player, runtime.baseCamp, returnTide.active);
      // 같이 하기: 화면 밖의 동료와 출발점 베이스캠프 쪽을 가장자리 화살표로 알려 준다.
      if (coopView) {
        drawCoopEdgeArrow(context, width, height, screenPoint(runtime.baseCamp), "베이스캠프", "#ffe2a0");
        for (const peer of coopActivePeers ?? []) drawCoopEdgeArrow(context, width, height, screenPoint(peer), peer.name, peer.color);
      }
      if (!tutorialActive && runtime.elapsed < 4.5) {
        const alpha = Math.min(1, runtime.elapsed * 2, (4.5 - runtime.elapsed) * 1.5);
        context.save(); context.globalAlpha = alpha; context.fillStyle = "rgba(21,27,29,.9)"; roundedRect(context, 18, height - 155, width - 36, 118, 22); context.fill();
        context.strokeStyle = "rgba(255,220,139,.55)"; context.lineWidth = 1.5; context.stroke(); context.fillStyle = "#ffcf78"; context.font = "900 12px system-ui"; context.textAlign = "left"; context.fillText(`STAGE ${runtime.stage}`, 38, height - 125);
        context.fillStyle = "#fff8e9"; context.font = "900 23px system-ui"; context.fillText(stageProfile.name, 38, height - 94);
        context.fillStyle = "#d8d3c6"; context.font = "700 13px system-ui"; context.fillText(stageProfile.subtitle, 38, height - 67); context.restore();
      }
      drawFirstMoveGuide(context, width, height, runtime, screenPoint, actionTime, joystickRef.current.pointerId >= 0);
      // 채집꾼 말풍선과 새 기술 알림이 함께 뜨면 알림을 말풍선 위로 올려 서로 가리지 않게 한다.
      let playerBubbleTop: number | null = null;
      if (runtime.playerMessageLife > 0) {
        const message = runtime.playerMessage;
        const isCatchFullMessage = message === CATCH_FULL_MESSAGE;
        const messageAlpha = (isCatchFullMessage ? Math.min(1, runtime.playerMessageLife / .45) : Math.min(1, runtime.playerMessageLife * 2)) * runtime.playerMessageOpacity;
        context.save(); context.globalAlpha = messageAlpha; context.font = "900 14px system-ui"; context.textAlign = "center";
        const messageLines = wrapCanvasText(context, message, width - 72);
        const lineHeight = 18;
        const messageWidth = Math.max(...messageLines.map((line) => context.measureText(line).width));
        const bubbleWidth = Math.min(width - 28, Math.max(120, messageWidth + 36));
        const bubbleHeight = Math.max(40, 22 + messageLines.length * lineHeight);
        const bubbleTop = Math.max(18, height / 2 - 116 - Math.max(0, messageLines.length - 1) * 9);
        playerBubbleTop = bubbleTop;
        context.fillStyle = "rgba(255,244,218,.97)"; roundedRect(context, width / 2 - bubbleWidth / 2, bubbleTop, bubbleWidth, bubbleHeight, 16); context.fill();
        context.strokeStyle = "rgba(134,76,48,.48)"; context.lineWidth = 1.5; context.stroke(); context.fillStyle = "#512f25";
        messageLines.forEach((line, index) => context.fillText(line, width / 2, bubbleTop + 24 + index * lineHeight));
        context.restore();
      }
      if (runtime.discoveryMessageLife > 0) {
        const message = "신기술을 알게되었다.";
        context.save(); context.globalAlpha = Math.min(1, runtime.discoveryMessageLife * 2); context.font = "900 15px system-ui"; context.textAlign = "center";
        const bubbleWidth = Math.min(width - 28, context.measureText(message).width + 40); const bubbleTop = playerBubbleTop === null ? height / 2 - 124 : Math.max(18, playerBubbleTop - 50);
        context.fillStyle = "rgba(224,250,255,.97)"; roundedRect(context, width / 2 - bubbleWidth / 2, bubbleTop, bubbleWidth, 42, 17); context.fill();
        context.strokeStyle = "#61cde8"; context.lineWidth = 2; context.stroke(); context.fillStyle = "#123f53"; context.fillText(message, width / 2, bubbleTop + 27); context.restore();
      }
      const emptyHazard = mudflatStageEmptySeafoodHazard(runtime.emptySeafoodSeconds, runtime.stage);
      if (emptyHazard.message) {
        context.save();
        context.font = "900 14px system-ui"; context.textAlign = "center";
        const messageWidth = Math.min(width - 30, context.measureText(emptyHazard.message).width + 34);
        context.fillStyle = emptyHazard.damagePerSecond >= 10 ? "rgba(21,42,72,.92)" : "rgba(47,34,62,.9)";
        roundedRect(context, width / 2 - messageWidth / 2, height / 2 - 92, messageWidth, 36, 14); context.fill();
        context.strokeStyle = emptyHazard.damagePerSecond >= 10 ? "#9fc9ff" : "#d8b9ff"; context.lineWidth = 1.5; context.stroke();
        context.fillStyle = "#fffaf2"; context.fillText(emptyHazard.message, width / 2, height / 2 - 69); context.restore();
      }
    };

    const loop = (now: number) => {
      if (!mounted) return;
      const size = resize(); const dt = Math.min(.034, Math.max(0, (now - previous) / 1000)); previous = now;
      if (lumiArt && lumiArt.status !== "ready") {
        drawMudflat(context, size.width, size.height, runtime.player, 0, stageProfile);
        animation = requestAnimationFrame(loop);
        return;
      }
      if (runtime.deathClock !== undefined && !runtime.ended) {
        runtime.deathClock += dt;
        if (runtime.deathClock >= DEATH_SEQUENCE_SECONDS) { endRun(runtime); draw(size.width, size.height); animation = requestAnimationFrame(loop); return; }
      }
      update(runtime.deathClock !== undefined ? dt * DEATH_SLOW_MOTION : dt, size.width, size.height); draw(size.width, size.height); hudClock += dt;
      if (hudClock >= .1) { hudClock = 0; snapshot(runtime); }
      // 같이 하기: 정해진 간격으로 내 상태와 내가 맡은 생물을 동료에게 보낸다.
      if (coopRef.current && !runtime.ended) coopRef.current.publish(dt, mudflatCoopSelfState(runtime, "playing"), runtime.creatures);
      // 오늘의 갯벌: 화면에 생물이 가장 많았던 순간을 공유 이미지용으로 잡아 둔다. 기록을 넘을 때만, 많아야 1초에 한 번
      // 캔버스를 한 장 복사하므로 부담이 없다. 쓰러지는 연출 중에는 잡지 않는다(쓰러진 판은 마지막 화면을 쓴다).
      if (dailyChallengeRef.current && runtime.deathClock === undefined && !runtime.paused) {
        peakSceneClock += dt;
        const peak = dailyPeakSceneRef.current;
        if (peakSceneClock >= 1 && visibleCreatureCount > peak.count) {
          const captured = captureMudflatShareScene(canvas, peak.canvas);
          if (captured) { dailyPeakSceneRef.current = { canvas: captured, count: visibleCreatureCount }; peakSceneClock = 0; }
        }
      }
      animation = requestAnimationFrame(loop);
    };
    animation = requestAnimationFrame(loop);
    return () => { mounted = false; cancelAnimationFrame(animation); };
  }, [appendSupervisorEvent, celebratePearl, characterId, completeStage, endRun, resetMovementInput, runId, setChoices, snapshot]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => { if (!supervisorRef.current && !runtimeRef.current?.paused && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code)) { event.preventDefault(); keysRef.current.add(event.code); } };
    const up = (event: KeyboardEvent) => keysRef.current.delete(event.code);
    const visibility = () => {
      const runtime = runtimeRef.current;
      if (!document.hidden || !runtime || runtime.ended) return;
      if (!runtime.paused) { runtime.paused = true; resetMovementInput(); setScreen("paused"); }
      persistActiveRun();
    };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); document.addEventListener("visibilitychange", visibility);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); document.removeEventListener("visibilitychange", visibility); };
  }, [persistActiveRun, resetMovementInput]);

  const triggerPearlTest = useCallback(() => {
    const runtime = runtimeRef.current;
    if (!runtime || screenRef.current !== "running" || runtime.paused || runtime.ended || exitOpenRef.current) return;
    if (firstMoveGuideActive(runtime)) return;
    if (runtime.baseCampGuideShown && isInsideBaseCamp(runtime.player, runtime.baseCamp, runtime.stage)) return;
    const point = { x: runtime.player.x, y: runtime.player.y - 18 };
    const stored = applyClamHarvestReward(
      runtime, MUDFLAT_PEARL, point,
      () => sequenceRef.current++,
      () => {
        if (runtime.catchFullNoticeClock > 0) return;
        runtime.playerMessage = CATCH_FULL_MESSAGE;
        runtime.playerMessageLife = 1.2;
        runtime.playerMessageOpacity = 1;
        runtime.catchFullNoticeClock = 15;
      },
      celebratePearl,
    );
    if (stored) {
      runtime.playerMessage = "반짝이는 진주를 찾아냈다! 정말 귀한 보물이야.";
      runtime.playerMessageLife = 2.7;
      runtime.playerMessageOpacity = 1;
    }
    snapshot(runtime);
    persistActiveRun();
  }, [celebratePearl, persistActiveRun, snapshot]);

  const pointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (supervisorRef.current || screen !== "running" || runtimeRef.current?.paused || exitOpen || !event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const nearPlayer = Math.hypot(localX - rect.width / 2, localY - rect.height / 2) <= PEARL_TEST_TAP_RADIUS;
    const tapState = pearlTapRef.current;
    if (tapState.lastTapAt > 0 && event.timeStamp - tapState.lastTapAt > MUDFLAT_PEARL_TEST_TAP_WINDOW_MS) tapState.count = 0;
    if (!nearPlayer) { tapState.count = 0; tapState.lastTapAt = 0; }
    tapState.pointerId = event.pointerId;
    tapState.startX = event.clientX;
    tapState.startY = event.clientY;
    tapState.startedAt = event.timeStamp;
    tapState.candidate = nearPlayer;
    event.currentTarget.setPointerCapture(event.pointerId);
    joystickRef.current = { pointerId: event.pointerId, originX: event.clientX, originY: event.clientY, x: 0, y: 0 };
  };
  const pointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const joystick = joystickRef.current; if (joystick.pointerId !== event.pointerId) return;
    const tapState = pearlTapRef.current;
    if (tapState.pointerId === event.pointerId && tapState.candidate
      && Math.hypot(event.clientX - tapState.startX, event.clientY - tapState.startY) > PEARL_TEST_TAP_MOVE_TOLERANCE) {
      tapState.candidate = false;
      tapState.count = 0;
      tapState.lastTapAt = 0;
    }
    // 세로 고정으로 화면을 돌려 그리는 동안에는 손가락 이동량을 게임 좌표로 바꾼다.
    const drag = mudflatPortraitLockDelta(event.clientX - joystick.originX, event.clientY - joystick.originY, document.documentElement.dataset.msPortraitLock);
    const vector = mudflatJoystickVector(drag.x, drag.y);
    joystick.x = vector.x; joystick.y = vector.y;
  };
  const pointerEnd = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (joystickRef.current.pointerId !== event.pointerId) return;
    const tapState = pearlTapRef.current;
    const validTap = event.type === "pointerup"
      && tapState.pointerId === event.pointerId
      && tapState.candidate
      && event.timeStamp - tapState.startedAt <= PEARL_TEST_TAP_MAX_DURATION_MS
      && Math.hypot(event.clientX - tapState.startX, event.clientY - tapState.startY) <= PEARL_TEST_TAP_MOVE_TOLERANCE;
    if (validTap) {
      const progress = mudflatPearlTestTapProgress(tapState.count, tapState.lastTapAt, event.timeStamp);
      tapState.count = progress.count;
      tapState.lastTapAt = progress.lastTapAt;
      if (progress.triggered) triggerPearlTest();
    } else {
      tapState.count = 0;
      tapState.lastTapAt = 0;
    }
    tapState.pointerId = -1;
    tapState.candidate = false;
    joystickRef.current = { pointerId: -1, originX: 0, originY: 0, x: 0, y: 0 };
  };
  const skipFirstMoveGuide = () => {
    const runtime = runtimeRef.current;
    const guide = runtime?.firstMoveGuide;
    if (!runtime || !guide || guide.step === "done") return;
    runtime.creatures = runtime.creatures.filter((item) => item.id !== guide.catchCreatureId);
    runtime.clamHoles = runtime.clamHoles.filter((hole) => hole.id !== guide.digHoleId);
    runtime.rocks = runtime.rocks.filter((rock) => rock.id !== guide.avoidRockId);
    runtime.firstMoveGuide = { ...guide, step: "done", stepClock: 0 };
    runtime.spawnClock = 0;
    runtime.clamSpawnClock = 0;
    runtime.rockSpawnClock = 0;
    runtime.playerMessage = `튜토리얼을 건너뛰었습니다. 이제 ${runtime.stage}스테이지 시간이 시작됩니다.`;
    runtime.playerMessageLife = 2.4;
    runtime.playerMessageOpacity = 1;
    resetMovementInput();
    snapshot(runtime);
    persistActiveRun();
  };
  const pause = () => { const runtime = runtimeRef.current; if (!runtime || runtime.ended || runtime.paused) return; if (coopRef.current && !mudflatCoopHoldAllowed(runtime.elapsed, MUDFLAT_RUN_SECONDS)) return; runtime.paused = true; resetMovementInput(); setScreen("paused"); persistActiveRun(); };
  const resume = () => { const runtime = runtimeRef.current; if (!runtime) return; resetMovementInput(); runtime.paused = false; setScreen("running"); };
  // 레벨업 적용. 기술 인벤토리(skillInventory)에 레벨을 더하고, 활성 슬롯에
  // 자리가 있으면 바로 활성화한다. 가득 차 있으면 releaseId를 보관으로 내리고
  // 그 자리에 넣는다. 보관된 기술은 레벨을 잃지 않는다.
  const applyUpgrade = (runtime: Runtime, id: string, releaseId: string | null) => {
    const beforeUnlocks = mudflatAdvancedSkillUnlocks(runtime.skillInventory);
    runtime.skillInventory[id] = (runtime.skillInventory[id] ?? 0) + 1;
    let released = "";
    if (runtime.mode === "normal" && !MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(id) && !runtime.activeSkills.includes(id)) {
      if (releaseId && runtime.activeSkills.includes(releaseId)) { runtime.activeSkills = runtime.activeSkills.filter((item) => item !== releaseId); released = releaseId; }
      if (runtime.activeSkills.length < MUDFLAT_SELECTABLE_SKILL_LIMIT) runtime.activeSkills = [...runtime.activeSkills, id];
    }
    runtime.levels = mudflatActiveLevels(runtime.skillInventory, runtime.activeSkills, runtime.mode);
    if (supervisorRef.current) appendSupervisorEvent("upgrade-selected", `${id} Lv.${runtime.skillInventory[id]}${released ? ` · ${released} 보관` : ""}`, runtime);
    runtime.bleedSeconds = 0; runtime.bleedTickClock = 1;
    if (id === "stamina") { runtime.player.maxHp += 18; runtime.player.hp = Math.min(runtime.player.maxHp, runtime.player.hp + 35); }
    if (runtime.mode === "normal") {
      const nextMaxHp = derivedMaxHp(runtime.player.baseMaxHp, runtime.equipment, runtime.levels, runtime.mode);
      runtime.player.maxHp = nextMaxHp;
      if (id === "snack") runtime.player.hp = nextMaxHp;
      else runtime.player.hp = Math.min(runtime.player.hp, nextMaxHp);
      const afterUnlocks = mudflatAdvancedSkillUnlocks(runtime.skillInventory);
      if (mudflatNewUnlocks(beforeUnlocks, afterUnlocks)) runtime.discoveryMessageLife = 3;
    }
    resetMovementInput(); setChoices([]); runtime.paused = false; snapshot(runtime); setScreen("running"); persistActiveRun();
  };
  const chooseUpgrade = (id: string) => {
    const runtime = runtimeRef.current; if (!runtime) return;
    // 활성 6개가 가득 찬 상태에서 새 기술을 고르면 무엇을 보관할지 먼저 고른다.
    // 감독모드에서도 이 선택은 사람이 하고 AI는 멈춘 채 기다린다.
    if (!mudflatCanLearnSkill(runtime.skillInventory, id, runtime.mode, runtime.activeSkills)) { setSwapIncomingId(id); return; }
    applyUpgrade(runtime, id, null);
  };
  // 같이 하기: 밀물 10초 전에 멈춤을 푼다. 고르던 기술이 있으면 교체 없이 배울 수 있는 첫 후보를 대신 고른다.
  const releaseCoopHold = () => {
    const runtime = runtimeRef.current; if (!runtime || runtime.ended || !runtime.paused) return;
    runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y - 54, life: 2.2, text: "곧 밀물 · 멈춤이 풀렸습니다", color: "#ffe2a0" });
    const pending = choicesRef.current;
    const pick = pending.find((item) => mudflatCanLearnSkill(runtime.skillInventory, item.id, runtime.mode, runtime.activeSkills)) ?? pending[0];
    if (pick) { applyUpgrade(runtime, pick.id, null); return; }
    resetMovementInput(); runtime.paused = false; setScreen("running");
  };
  useEffect(() => { coopReleaseRef.current = releaseCoopHold; });
  const chooseSwap = (releaseId: string) => {
    const runtime = runtimeRef.current; if (!runtime || !swapIncomingId) return;
    applyUpgrade(runtime, swapIncomingId, releaseId);
  };
  const cancelSwap = () => setSwapIncomingId(null);
  const rerollUpgradeChoices = () => {
    const runtime = runtimeRef.current; if (!runtime) return;
    const cost = Math.ceil(runtime.player.maxHp * .2);
    if (runtime.player.hp <= cost) return;
    runtime.player.hp -= cost;
    runtime.floatTexts.push({ id: sequenceRef.current++, x: runtime.player.x, y: runtime.player.y + 4, life: .72, text: `-${cost}`, color: PLAYER_DAMAGE_TEXT_COLOR, kind: "playerDamage" });
    setChoices(mudflatUpgradeChoices(runtime.level, runtime.skillInventory, runtime.mode, Math.random, runtime)); snapshot(runtime); persistActiveRun();
    if ("vibrate" in navigator) navigator.vibrate(18);
  };
  const buyEquipment = (id: string) => {
    const current = campaignRef.current; if (!current) return;
    const item = MUDFLAT_SHOP_EQUIPMENT.find((entry) => entry.id === id); if (!item) return;
    const level = current.equipment[id] ?? 0; const price = mudflatEquipmentPrice(id, level);
    if (level >= item.max) { setCampNotice("이미 최고 단계까지 정비했습니다."); return; }
    if (current.coins < price) { setCampNotice("코인이 부족합니다. 해산물을 먼저 판매해 보세요."); return; }
    const equipment = { ...current.equipment, [id]: level + 1 };
    const maxHp = Math.max(current.maxHp, derivedMaxHp(current.baseMaxHp, equipment, current.levels, current.mode));
    const hp = Math.min(maxHp, current.hp + Math.max(0, maxHp - current.maxHp));
    const next = { ...current, coins: current.coins - price, equipment, maxHp, hp };
    storeCampaign(next); setCampNotice(`${item.name} Lv.${level + 1} 정비 완료 · ${mudflatEquipmentDescription(id, level + 1)}`);
    if (supervisorRef.current) {
      appendSupervisorEvent("maintenance-purchase", `감독 선택 · ${item.name} Lv.${level + 1} · ${price.toLocaleString()}코인 사용 · 잔액 ${next.coins.toLocaleString()}코인`);
    }
  };
  const buyFood = (id: string) => {
    const current = campaignRef.current; if (!current) return;
    const food = MUDFLAT_RECOVERY_FOODS.find((entry) => entry.id === id); if (!food) return;
    if (current.hp >= current.maxHp) { setCampNotice("현재 체력이 가득 찼습니다."); return; }
    if (current.coins < food.price) { setCampNotice("회복 음식을 구매할 코인이 부족합니다."); return; }
    const healedHp = food.heal === Infinity ? current.maxHp : Math.min(current.maxHp, current.hp + food.heal);
    const next = { ...current, coins: current.coins - food.price, hp: healedHp };
    storeCampaign(next); setCampNotice(`${food.name} 구매 · 체력 ${Math.floor(healedHp)} / ${Math.floor(current.maxHp)}`);
    if (supervisorRef.current) {
      appendSupervisorEvent("maintenance-purchase", `감독 선택 · ${food.name} · ${food.price.toLocaleString()}코인 사용 · 잔액 ${next.coins.toLocaleString()}코인`);
    }
  };
  const buyMosquitoRepellent = () => {
    const current = campaignRef.current; if (!current) return;
    if ((current.equipment[MOSQUITO_REPELLENT_KEY] ?? 0) > 0) { setCampNotice("해충기피제를 이미 준비했습니다."); return; }
    if (current.coins < MOSQUITO_REPELLENT_PRICE) { setCampNotice("해충기피제를 구매할 코인이 부족합니다."); return; }
    const equipment = { ...current.equipment, [MOSQUITO_REPELLENT_KEY]: 1 };
    const next = { ...current, coins: current.coins - MOSQUITO_REPELLENT_PRICE, equipment };
    storeCampaign(next); setCampNotice("해충기피제 구매 완료 · 다음 갯벌에서 모기떼 피해를 1회 대비합니다.");
    if (supervisorRef.current) {
      appendSupervisorEvent("maintenance-purchase", `감독 선택 · 해충기피제 · ${MOSQUITO_REPELLENT_PRICE.toLocaleString()}코인 사용 · 잔액 ${next.coins.toLocaleString()}코인`);
    }
  };
  // 정비 화면 기술 인벤토리 토글. 보관으로 내려도 레벨은 그대로다.
  const toggleActiveSkill = (id: string) => {
    const current = campaignRef.current; if (!current || current.mode !== "normal") return;
    if (MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(id)) { setCampNotice("집게와 호미질은 기본 기술이라 항상 작동합니다."); return; }
    const skill = MUDFLAT_GENERAL_UPGRADES.find((entry) => entry.id === id);
    if (!skill || (current.levels[id] ?? 0) <= 0) return;
    const isActive = current.activeSkills.includes(id);
    if (!isActive && current.activeSkills.length >= MUDFLAT_SELECTABLE_SKILL_LIMIT) { setCampNotice(`활성 기술은 최대 ${MUDFLAT_SELECTABLE_SKILL_LIMIT}개입니다. 먼저 하나를 보관으로 내려 주세요.`); return; }
    const activeSkills = isActive ? current.activeSkills.filter((item) => item !== id) : [...current.activeSkills, id];
    const maxHp = derivedMaxHp(current.baseMaxHp, current.equipment, mudflatActiveLevels(current.levels, activeSkills, current.mode), current.mode);
    const next = { ...current, activeSkills, maxHp, hp: Math.min(current.hp, maxHp) };
    storeCampaign(next);
    setCampNotice(isActive ? `${skill.name} 보관 · 레벨은 유지됩니다. 활성 ${activeSkills.length} / ${MUDFLAT_SELECTABLE_SKILL_LIMIT}` : `${skill.name} 활성화 · 활성 ${activeSkills.length} / ${MUDFLAT_SELECTABLE_SKILL_LIMIT}`);
    if (supervisorRef.current) {
      appendSupervisorEvent("maintenance-skill-toggle", `감독 선택 · ${skill.name} ${isActive ? "보관" : "활성화"} · 활성 ${activeSkills.length} / ${MUDFLAT_SELECTABLE_SKILL_LIMIT}`);
    }
  };
  // placement: 활성 6개가 가득 찬 채 새 기술을 살 때의 선택. releaseId는 보관으로 내릴 활성 기술,
  // store는 활성 기술을 그대로 두고 새 기술을 보관함에 익혀 두는 선택이다. 없으면 먼저 묻는다.
  const trainSkill = (id: string, placement?: { releaseId?: string; store?: boolean }) => {
    const current = campaignRef.current; if (!current) return;
    const upgrades = current.mode === "normal" ? unlockedNormalUpgrades(current.levels, current) : MUDFLAT_UPGRADES;
    const skill = upgrades.find((entry) => entry.id === id); if (!skill) return;
    const level = current.levels[id] ?? 0; const price = mudflatTrainingPrice(level);
    if (level >= skill.max) { setCampNotice("이미 최고 레벨에 도달한 기술입니다."); return; }
    if (current.coins < price) { setCampNotice("기술 훈련에 필요한 코인이 부족합니다."); return; }
    const beforeUnlocks = mudflatAdvancedSkillUnlocks(current.levels);
    const levels = { ...current.levels, [id]: level + 1 };
    // 인벤토리의 모든 기술을 훈련할 수 있다. 새로 익힌 기술은 활성 슬롯에 자리가 있으면 바로 활성화한다.
    // 가득 차 있으면 코인을 쓰기 전에 넣을 자리를 묻고(교체 화면), 고른 활성 기술을 보관으로 내린 자리에 넣는다.
    // 이미 익혀 보관 중인 기술의 레벨업은 묻지 않고 보관한 채 올린다(훈련 버튼에 `보관 중`이 보인다).
    let activeSkills = current.activeSkills;
    let stored = false;
    let releasedName = "";
    if (current.mode === "normal" && !MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(id) && !activeSkills.includes(id)) {
      if (activeSkills.length < MUDFLAT_SELECTABLE_SKILL_LIMIT) activeSkills = [...activeSkills, id];
      else if (level > 0 || placement?.store) stored = true;
      else if (placement?.releaseId && activeSkills.includes(placement.releaseId)) {
        releasedName = MUDFLAT_GENERAL_UPGRADES.find((entry) => entry.id === placement.releaseId)?.name ?? placement.releaseId;
        activeSkills = [...activeSkills.filter((item) => item !== placement.releaseId), id];
      } else { setCampSwapIncomingId(id); return; }
    }
    let maxHp = current.maxHp; let hp = current.hp;
    if (id === "stamina") { maxHp += 18; hp = Math.min(maxHp, hp + 35); }
    if (current.mode === "normal") {
      maxHp = derivedMaxHp(current.baseMaxHp, current.equipment, mudflatActiveLevels(levels, activeSkills, current.mode), current.mode);
      hp = id === "snack" && !stored ? maxHp : Math.min(hp, maxHp);
    }
    const afterUnlocks = mudflatAdvancedSkillUnlocks(levels);
    const discovered = mudflatNewUnlocks(beforeUnlocks, afterUnlocks);
    const next = { ...current, coins: current.coins - price, levels, activeSkills, maxHp, hp, pendingSkillDiscovery: current.pendingSkillDiscovery || discovered };
    const storedNotice = releasedName ? ` · 바로 활성화 · ${releasedName} 보관`
      : stored ? (level > 0 ? " · 보관 중인 기술입니다. 채집기술 목록에서 눌러 활성화할 수 있습니다." : " · 보관함에 넣었습니다. 채집기술 목록에서 눌러 활성화할 수 있습니다.") : "";
    storeCampaign(next); setCampSwapIncomingId(null); setCampNotice(`${discovered ? "신기술을 알게 되었습니다. " : ""}${skill.name} Lv.${level + 1} 훈련 완료${storedNotice}`);
    if (supervisorRef.current) {
      appendSupervisorEvent("maintenance-purchase", `감독 선택 · ${skill.name} Lv.${level + 1} · ${price.toLocaleString()}코인 사용 · 잔액 ${next.coins.toLocaleString()}코인${releasedName ? ` · ${releasedName} 보관` : stored ? " · 보관함" : ""}`);
    }
  };
  const startNextStage = () => {
    const current = campaignRef.current; if (!current) return;
    setCampSwapIncomingId(null);
    const entry = { ...current, pendingSkillDiscovery: false };
    stageEntryRef.current = createStageEntryCheckpoint(entry);
    const runtime = makeRuntime(entry);
    if (supervisorRef.current) {
      runtime.firstMoveGuide = null;
      campaignRef.current = entry; setCampaign(entry);
      supervisorDecisionRef.current = createSupervisorDecisionState();
      supervisorLastDamageRef.current = "피해 누적";
      appendSupervisorEvent("maintenance-complete", `감독이 출정 선택 · 잔액 ${entry.coins.toLocaleString()}코인`, runtime);
      appendSupervisorEvent("stage-start", `${runtime.stage}단계 진입 · 체력 ${Math.floor(runtime.player.hp)} / ${Math.floor(runtime.player.maxHp)}`, runtime);
    } else {
      if (!(current.mode === "normal" && current.stage === 1 && highestUnlockedStage <= 1)) runtime.firstMoveGuide = null;
      storeCampaign(entry, true);
    }
    resetMovementInput(); runtimeRef.current = runtime; snapshot(runtime); setChoices([]); setScreen("running"); setRunId((value) => value + 1);
  };
  const retryFromCheckpoint = () => {
    const checkpoint = defeatRetryRef.current;
    if (screen !== "defeat" || !checkpoint) return;
    defeatRetryRef.current = null;
    const { campaign: rescued, rescueCost } = createRescueRetryCampaign(checkpoint) as { campaign: Campaign; rescueCost: number };
    const next: Campaign = { ...rescued, rescues: (rescued.rescues ?? 0) + 1 };
    setExpeditionOutcome(null);
    stageEntryRef.current = createStageEntryCheckpoint(next);
    const runtime: Runtime = makeRuntime(next);
    runtime.playerMessage = `구조 비용 ${rescueCost.toLocaleString()}C를 내고 다시 갯벌로 돌아왔습니다.`;
    runtime.playerMessageLife = 3; runtime.playerMessageOpacity = 1;
    setMode(next.mode); setCharacterId(next.characterId); storeCampaign(next, true);
    resetMovementInput(); runtimeRef.current = runtime; snapshot(runtime);
    setChoices([]); setSelectedSkillId(null); setScreen("running"); setRunId((value) => value + 1);
  };
  const reset = () => {
    supervisorRef.current = false;
    coopRef.current?.close(); coopRef.current = null; setCoopSession(null); setCoopResult(null);
    defeatRetryRef.current = null; stageEntryRef.current = null; dailyChallengeRef.current = null; dailyRivalRef.current = null; dailyPaceRef.current = []; runtimeRef.current = null; campaignRef.current = null;
    setExpeditionOutcome(null);
    resetMovementInput(); setRunId(0); setExitOpen(false); setCampaign(null); setDailyResult(null); setDailyScene(null); setDailyChallengeActive(false); setSupervisorActive(false); setSupervisorClears(0);
    setMode("normal"); setCharacterId(defaultCharacterId("normal")); setHud({ ...emptyHud, mode: "normal" }); setSelectedStage(1); setChoices([]); setSelectedSkillId(null); setScreen("setup");
  };
  const clearCampaign = () => { window.localStorage.removeItem(CAMPAIGN_KEY); discardActiveRun(); setSavedCampaign(null); reset(); };
  const openExitDialog = () => {
    const runtime = runtimeRef.current;
    if (!runtime || runtime.ended || exitOpen) return;
    exitOriginRef.current = screen;
    runtime.paused = true; resetMovementInput(); setSelectedSkillId(null);
    setExitOpen(true); persistActiveRun();
  };
  const cancelExit = () => {
    resetMovementInput(); setExitOpen(false);
    const origin = exitOriginRef.current;
    if (runtimeRef.current) runtimeRef.current.paused = origin !== "running";
    setScreen(origin);
  };
  const leaveGame = (destination: "main" | "home") => {
    const dailyRuntime = dailyChallengeRef.current ? runtimeRef.current : null;
    if (dailyRuntime && !dailyRuntime.ended) {
      finishDailyRun(dailyRuntime, false);
      if (destination === "home") onExit();
      return;
    }
    const coopRuntime = coopRef.current ? runtimeRef.current : null;
    if (coopRuntime && !coopRuntime.ended) {
      finishCoopRun(coopRuntime, false);
      if (destination === "home") { coopRef.current?.close(); coopRef.current = null; onExit(); }
      return;
    }
    // Never navigate away after a failed save and silently lose the run.
    if (!persistActiveRun()) return;
    setSavedRun(readActiveRun());
    setExitOpen(false);
    if (destination === "home") onExit();
    else reset();
  };
  useEffect(() => {
    if (!mudflatSystemBackGuardScreen(screen)) {
      mudflatBackGuardRef.current = false;
      return;
    }

    const pushMudflatBackGuard = () => {
      window.history.pushState({ ...(window.history.state ?? {}), [MUDFLAT_BACK_GUARD_STATE]: true }, "", window.location.href);
      mudflatBackGuardRef.current = true;
    };
    if (!mudflatBackGuardRef.current) pushMudflatBackGuard();

    const guardMudflatSystemBack = () => {
      const runtime = runtimeRef.current;
      if (!runtime || runtime.ended || !mudflatSystemBackGuardScreen(screenRef.current)) {
        mudflatBackGuardRef.current = false;
        return;
      }
      pushMudflatBackGuard();
      if (exitOpenRef.current) {
        resetMovementInput(); setExitOpen(false);
        const origin = exitOriginRef.current;
        if (runtimeRef.current) runtimeRef.current.paused = origin !== "running";
        setScreen(origin);
        return;
      }
      exitOriginRef.current = screenRef.current;
      runtime.paused = true; resetMovementInput(); setSelectedSkillId(null);
      setExitOpen(true); persistActiveRun();
    };
    window.addEventListener("popstate", guardMudflatSystemBack);
    return () => window.removeEventListener("popstate", guardMudflatSystemBack);
  }, [persistActiveRun, resetMovementInput, screen]);
  const seafoodGuideStage = screen === "running" || screen === "paused" || screen === "upgrade" ? hud.stage : campaign?.stage ?? savedCampaign?.stage ?? selectedStage;
  const seafoodGuideLayer = seafoodGuideOpen ? <MudflatSeafoodGuide activeStage={seafoodGuideStage} onClose={() => setSeafoodGuideOpen(false)} /> : null;
  const routeStageProfiles = [...MUDFLAT_REGULAR_STAGES.map((stage) => mudflatStageProfile(stage.stage) as StageProfile), mudflatStageProfile(9) as StageProfile];
  const selectedRouteProfile = routeStageProfiles.find((stage) => stage.stage === selectedStage) ?? (mudflatStageProfile(1) as StageProfile);
  const selectedRouteStats = mudflatStageStats(selectedRouteProfile.stage);
  const selectedRouteHazards = mudflatStageHazardNotes(selectedRouteProfile);
  const defeatRescueCost = defeatRetryRef.current ? mudflatRescueCost(defeatRetryRef.current.coins) : 0;

  if (screen === "setup") return (
    <main className="ms-shell ms-setup" data-game-menu>
      <MudflatTopbar onExit={onExit} />
      <section className="ms-setup-hero">
        <img className="ms-hero-crab" src="/mudflat-creatures/crab.png" alt="" aria-hidden="true" draggable={false} onClick={tapHeroCrab} />
        <h1>해루질에 <em>미친 자여!</em></h1>
      </section>
      <section className="ms-character-select">
        {savedRun && <div className="ms-live-resume">
          <button type="button" className="ms-continue" onClick={continueActiveRun}>
            <span><small>진행 중인 원정 · {savedRun.campaign.mode === "normal" ? "일반 모드" : "어린이 모드"}</small><b>이어서 채집하기</b><em>{savedRun.runtime.stage}단계 · {mudflatStageProfile(savedRun.runtime.stage).name} · {formatClock(savedRun.runtime.elapsed)}<br />체력 {Math.floor(savedRun.runtime.player.hp)} / {Math.floor(savedRun.runtime.player.maxHp)} · LV.{savedRun.runtime.level} · {savedRun.campaign.coins.toLocaleString()}코인</em></span><strong aria-hidden="true">→</strong>
          </button>
          <p>이 기기·브라우저에 저장됩니다. 새 원정을 시작하면 기존 진행 상황이 교체됩니다.</p>
        </div>}
        {saveError && <p className="ms-save-error" role="alert">{saveError}</p>}
        <div className="ms-main-expedition-heading">
          <span>MAIN</span>
          <h2>일반 원정</h2>
          <p>모드·채집꾼을 골라 출정하세요.</p>
        </div>
        <h3 className="ms-mode-heading">원정 방식 선택</h3>
        <div className="ms-mode-picker">
          <button type="button" className={mode === "normal" ? "selected" : ""} onClick={() => { setMode("normal"); setCharacterId("beginner"); }}>
            <strong className="ms-main-mode-badge">메인 원정</strong><i>◆</i><span><b>일반 모드</b><small>강한 해산물·돌 장애물·전용 기술</small></span>
          </button>
          <button type="button" className={mode === "kids" ? "selected" : ""} onClick={() => { setMode("kids"); setCharacterId((current) => CHARACTERS.some((item) => item.id === current && item.id !== LUMI_CHARACTER.id) ? current : defaultCharacterId("kids")); }}>
            <i>☀</i><span><b>어린이 모드</b><small>가볍게 익히는 채집 모험</small></span>
          </button>
        </div>
        {mode === "kids" ? <>
          <h3 className="ms-selection-title">채집꾼 선택</h3>
          <div className="ms-character-grid">
            {CHARACTERS.map((item) => {
              const isLumi = item.id === LUMI_CHARACTER.id;
              return <button
                type="button" key={item.id}
                className={`${characterId === item.id ? "selected " : ""}${isLumi ? "lumi-hold" : ""}`}
                aria-label={isLumi ? `${item.name}, 준비중` : undefined}
                aria-pressed={characterId === item.id}
                onClick={() => { if (!isLumi) { clearLumiHold(); setCharacterId(item.id); } }}
                onPointerDown={isLumi ? startLumiPointerHold : undefined}
                onPointerUp={isLumi ? clearLumiHold : undefined}
                onPointerCancel={isLumi ? clearLumiHold : undefined}
                onLostPointerCapture={isLumi ? clearLumiHold : undefined}
                onBlur={isLumi ? clearLumiHold : undefined}
                onKeyDown={isLumi ? startLumiKeyboardHold : undefined}
                onKeyUp={isLumi ? releaseLumiKeyboardHold : undefined}
                onContextMenu={isLumi ? (event) => event.preventDefault() : undefined}
              >
                <i className={item.sprite ? `ms-character-portrait${item.spriteSheet ? " ms-character-sprite-sheet" : ""}` : ""}>{item.sprite ? <img src={item.portrait ?? item.sprite} alt="" draggable={false} /> : item.icon}</i>
                <span><b>{item.name}</b>{!isLumi && <small>{item.description}</small>}</span>
                <em>{isLumi ? "준비중" : item.startLabel}</em>
              </button>;
            })}
          </div>
        </> : <>
          <h3 className="ms-selection-title">채집꾼 모습 선택</h3>
          <div className="ms-character-grid ms-general-character-grid">
            {GENERAL_APPEARANCES.map((item) => {
              const isLumi = item.id === LUMI_CHARACTER.id;
              return <button
                type="button" key={item.id}
                className={`${characterId === item.id ? "selected " : ""}${isLumi ? "lumi-hold" : ""}`}
                aria-label={isLumi ? `${item.name}, 준비중` : undefined}
                aria-pressed={characterId === item.id}
                onClick={() => { if (!isLumi) { clearLumiHold(); setCharacterId(item.id); } }}
                onPointerDown={isLumi ? startLumiPointerHold : undefined}
                onPointerUp={isLumi ? clearLumiHold : undefined}
                onPointerCancel={isLumi ? clearLumiHold : undefined}
                onLostPointerCapture={isLumi ? clearLumiHold : undefined}
                onBlur={isLumi ? clearLumiHold : undefined}
                onKeyDown={isLumi ? startLumiKeyboardHold : undefined}
                onKeyUp={isLumi ? releaseLumiKeyboardHold : undefined}
                onContextMenu={isLumi ? (event) => event.preventDefault() : undefined}
              >
                <i className={item.sprite ? `ms-character-portrait${item.spriteSheet ? " ms-character-sprite-sheet" : ""}` : ""}>{item.sprite ? <img src={item.portrait ?? item.sprite} alt="" draggable={false} /> : item.icon}</i>
                <span><b>{item.name}</b>{!isLumi && <small>{item.description}</small>}</span>
                <em>{isLumi ? "준비중" : item.startLabel}</em>
              </button>;
            })}
          </div>
        </>}
        <button className="ms-primary" type="button" onClick={begin}>
          {selectedStage > 1 ? `${selectedStage === 9 ? "끝없는 물때" : `${selectedStage}단계`} 새 원정 시작` : mode === "normal" ? "새 일반 원정 시작" : "새 어린이 원정 시작"} <span>→</span>
        </button>
        {mode === "normal" && <button className="ms-tutorial-start" type="button" onClick={beginWithTutorial}>튜토리얼부터 <span aria-hidden="true">→</span></button>}
        <button className="ms-seafood-guide-open" type="button" aria-label="해산물 도감 열기" onClick={() => setSeafoodGuideOpen(true)}>해산물 도감 <span aria-hidden="true">↗</span></button>
        <MudflatDailyChallengePanel onStart={beginDailyChallenge} hasActiveRun={Boolean(savedRun)} />
        <MudflatExpeditionRankingPanel />
        <MudflatCoopPanel onStart={beginCoopRun} />
        {savedCampaign && !savedRun && <details className="ms-setup-details ms-saved-expedition">
          <summary><span><small>SAVED EXPEDITION</small><b>저장된 원정 이어하기</b></span><i>⌄</i></summary>
          <button type="button" className="ms-continue" onClick={continueCampaign}><span><b>{savedCampaign.stage}단계 정비 화면</b><em>{savedCampaign.coins.toLocaleString()}코인 · LV.{savedCampaign.level}</em></span><strong>→</strong></button>
        </details>}
        <details className="ms-setup-details ms-route-select-details">
          <summary><span><small>EXPEDITION ROUTE</small><b>원정 경로·단계 선택</b></span><i>⌄</i></summary>
          <div className="ms-stage-route">
            <p>열린 갯벌을 골라 새 원정을 시작하세요. 재도전하면 장비·기술·경험치·코인은 모두 처음 상태입니다.</p>
            <div className="ms-stage-route-list">{routeStageProfiles.map((stage) => {
              const unlocked = stage.stage <= highestUnlockedStage;
              const selected = selectedStage === stage.stage;
              return <MudflatHoldButton key={`${mode}:${stage.stage}`} className={`${stage.stage === 9 ? "endless " : ""}${selected ? "selected " : ""}${unlocked ? "unlocked" : "locked"}`} disabled={!unlocked} aria-pressed={selected} onShort={() => setSelectedStage(stage.stage)} onLong={() => { if (mode === "normal") beginAtStage(stage.stage, true); else setSelectedStage(stage.stage); }}><i>{stage.stage === 9 ? "9+" : stage.stage}</i><span><b>{stage.name}</b><small>{stage.subtitle}</small><strong>{stage.modifiers.slice(0, 4).join(" · ")}</strong></span><em>{unlocked ? (selected ? "선택됨" : "선택") : "잠김"}</em></MudflatHoldButton>;
            })}</div>
            <aside className="ms-stage-route-preview" aria-live="polite">
              <small>선택한 갯벌 요약</small>
              <b>{selectedRouteProfile.stage === 9 ? "끝없는 물때" : `${selectedRouteProfile.stage}단계 · ${selectedRouteProfile.name}`}</b>
              <p>{selectedRouteProfile.subtitle}</p>
              <div className="ms-stage-modifiers">{selectedRouteProfile.modifiers.map((modifier: string) => <em key={modifier}>{modifier}</em>)}</div>
              <ul>{selectedRouteHazards.length > 0 ? selectedRouteHazards.map((note) => <li key={note}>{note}</li>) : <li>{mudflatStageRouteSummary(selectedRouteProfile)}</li>}</ul>
              <div className="ms-stage-route-stats">
                <span><small>해산물 체력</small><b>×{selectedRouteStats.creatureHpMultiplier.toFixed(2)}</b></span>
                <span><small>접촉 피해</small><b>+{selectedRouteStats.contactDamageBonus}</b></span>
                <span><small>바위 한도</small><b>{selectedRouteStats.rockLimit}</b></span>
              </div>
            </aside>
          </div>
        </details>
      </section>
      {seafoodGuideLayer}
    </main>
  );

  if (screen === "coop-result" && coopResult && coopSession) return <MudflatCoopResultPanel session={coopSession} result={coopResult} onBack={reset} />;

  if (screen === "daily-result" && dailyResult) return <MudflatDailyResultPanel result={dailyResult} scene={dailyScene} onBack={reset} onRetrySubmit={() => submitDailyRecord(dailyResult)} />;

  if (screen === "camp" && campaign) {
    const haulCount = Object.values(campaign.lastHaul).reduce((sum, count) => sum + count, 0);
    const unlockedUpgrades = campaign.mode === "normal" ? unlockedNormalUpgrades(campaign.levels, campaign) : MUDFLAT_UPGRADES;
    const lockedUpgrades = campaign.mode === "normal" ? MUDFLAT_GENERAL_UPGRADES.filter((skill) => skill.advanced && !unlockedUpgrades.includes(skill)) : [];
    const upgrades = campaign.mode === "normal"
      ? GENERAL_SKILL_ORDER.map((id) => unlockedUpgrades.find((skill) => skill.id === id)).filter((skill): skill is (typeof MUDFLAT_GENERAL_UPGRADES)[number] => Boolean(skill))
      : unlockedUpgrades;
    const nextStageStats = mudflatStageStats(campaign.stage);
    const nextStageProfile = mudflatStageProfile(campaign.stage) as StageProfile;
    const nextStageObjective = nextStageProfile.objective;
    const mosquitoRepellentReady = (campaign.equipment[MOSQUITO_REPELLENT_KEY] ?? 0) > 0;
    const soldItems = MUDFLAT_SEAFOOD_MARKET.filter((item) => (campaign.lastHaul[item.type] ?? 0) > 0);
    const campHpPercent = Math.max(0, Math.min(100, campaign.hp / Math.max(1, campaign.maxHp) * 100));
    const campXpPercent = Math.max(0, Math.min(100, campaign.xp / Math.max(1, campaign.nextXp) * 100));
    const campSwapIncoming = campSwapIncomingId && campaign.mode === "normal" ? MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === campSwapIncomingId) : undefined;
    const campSwapPrice = campSwapIncoming ? mudflatTrainingPrice(campaign.levels[campSwapIncoming.id] ?? 0) : 0;
    const campActiveSkills = campaign.activeSkills.map((id) => MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === id)).filter((skill): skill is (typeof MUDFLAT_GENERAL_UPGRADES)[number] => Boolean(skill));
    return <main className="ms-shell ms-camp" style={{ "--ms-departure-space": `${departureSpace}px` } as CSSProperties}>
      <MudflatTopbar onExit={onExit} />
      <section className="ms-camp-hero">
        <div><small>STAGE {campaign.stage - 1} CLEAR</small><h1>무사히 돌아왔습니다</h1><p>{campNotice}</p></div>
        <div className="ms-wallet">
          <span><small>보유 코인</small><b>{campaign.coins.toLocaleString()}</b></span>
          <span><small>현재 체력</small><b>{Math.floor(campaign.hp)} / {Math.floor(campaign.maxHp)}</b></span>
          <span><small>다음 갯벌</small><b>{campaign.stage} · {nextStageProfile.name}</b></span>
          <span className="ms-boss-status"><small>대왕 박하지</small><b>{campaign.lastBossCaught ? "포획" : "미포획"}</b></span>
        </div>
        <div className="ms-camp-auto-sale"><span>이번 바구니 {haulCount}마리</span><b>+{campaign.lastSaleValue.toLocaleString()}코인</b></div>
      </section>
      <section className="ms-camp-layout">
        <article className="ms-market">
          <header><div><small>CATCH SUMMARY</small><h2>해산물 정산 내역</h2></div><span>{haulCount}마리 · 판매 완료</span><button type="button" className="ms-seafood-guide-link" onClick={() => setSeafoodGuideOpen(true)}>도감 보기</button></header>
          <div className="ms-market-table" role="table" aria-label="해산물별 판매 내역">
            {soldItems.length > 0 ? soldItems.map((item) => {
              const count = campaign.lastHaul[item.type] ?? 0;
              const marketScale = mudflatMarketImageScale(item.type);
              const isVertical = MUDFLAT_CLAM_GRADES.find((grade) => grade.id === item.type)?.vertical;
              return <div className={`ms-market-cell${marketScale !== 1 ? " is-scaled" : ""}${isVertical ? " is-vertical" : ""}`} role="cell" key={item.type} style={{ "--ms-market-scale": marketScale } as CSSProperties}>
                <img className={item.type === "shrimp" ? "is-small-shrimp" : undefined} src={item.image} alt="" />
                <b>{item.name}</b>
                <small>{count.toLocaleString()}×{item.price}C</small>
              </div>;
            }) : <p className="ms-market-empty">이번 단계에서 정산할 해산물이 없습니다.</p>}
          </div>
          <div className="ms-sale-total"><span>전체 판매 가격</span><b>{campaign.lastSaleValue.toLocaleString()}코인</b></div>
          <div className="ms-camp-skill-levels" aria-label="채집기술 레벨">
            <header><div><small>SKILL LEVEL</small><h3>채집기술</h3></div>{campaign.mode === "normal" && <em className="ms-active-count" aria-label={`활성 기술 ${campaign.activeSkills.length} / ${MUDFLAT_SELECTABLE_SKILL_LIMIT}`}>활성 {campaign.activeSkills.length} / {MUDFLAT_SELECTABLE_SKILL_LIMIT}</em>}</header>
            {campaign.mode === "normal" && <p className="ms-skill-inventory-hint">익힌 기술은 기술 인벤토리에 남습니다. 눌러서 활성·보관을 바꾸세요. 보관한 기술도 레벨을 유지합니다.</p>}
            <div>{upgrades.map((skill) => {
              const level = campaign.levels[skill.id] ?? 0;
              const label = campaign.mode === "normal" ? (GENERAL_SKILL_LABELS[skill.id] ?? skill.name) : skill.name;
              const isBasic = campaign.mode === "normal" && MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id);
              if (campaign.mode === "normal" && !isBasic && level > 0) {
                const isActive = campaign.activeSkills.includes(skill.id);
                return <button type="button" key={skill.id} className={`is-learned is-tagged ${isActive ? "is-active" : "is-inactive"}`} aria-pressed={isActive} aria-label={`${label} 레벨 ${level} · ${isActive ? "활성, 누르면 보관" : "보관, 누르면 활성화"}`} onClick={() => toggleActiveSkill(skill.id)}><i>{skill.icon}</i><b>{label}</b><small className="ms-skill-kind">{isActive ? "활성" : "보관"}</small><em>Lv.{level}</em></button>;
              }
              return <span key={skill.id} className={`${level > 0 ? "is-learned" : "is-empty"}${isBasic ? " is-basic is-tagged" : ""}`} aria-label={`${label} ${isBasic ? "기본 기술 " : ""}레벨 ${level}`}><i>{skill.icon}</i><b>{label}</b>{isBasic && <small className="ms-skill-kind">기본</small>}<em>Lv.{level}</em></span>;
            })}{lockedUpgrades.map((skill) => {
              const progress = mudflatSkillUnlockProgress(skill, campaign.levels, campaign);
              const checklist = mudflatSkillUnlockChecklist(skill, campaign.levels, campaign);
              const label = GENERAL_SKILL_LABELS[skill.id] ?? skill.name;
              const flipped = flippedLockedSkill === skill.id;
              // 앞면: 짧은 진행 표시와 진행 막대. 누르면 카드가 뒤집혀 뒷면에 조건을 한 줄씩 보여 준다(다른 카드를 누르면 그 카드로 바뀐다).
              return <button type="button" key={skill.id} className={`is-empty is-locked is-tagged${flipped ? " is-flipped" : ""}`} aria-expanded={flipped} aria-label={`${label} 잠김 · ${progress.label} · 누르면 해금 조건 ${flipped ? "접기" : "보기"}`} onClick={() => setFlippedLockedSkill((current) => current === skill.id ? null : skill.id)} style={{ "--ms-lock-progress": `${Math.round(checklist.ratio * 100)}%` } as CSSProperties}>
                <i>{skill.icon}</i><b>{label}</b><small className="ms-skill-kind">잠김</small><small className="ms-lock-summary">{checklist.summary.replace(/ \/ /g, "\u00a0/\u00a0")}</small><em aria-hidden="true">?</em><span className="ms-lock-bar" aria-hidden="true" />
                <span className="ms-lock-back" aria-hidden="true"><b>{label} 해금 조건</b>{checklist.conditions.map((condition) => <span key={condition.label} className={condition.done ? "is-done" : undefined}><i>{condition.done ? "✓" : "•"}</i>{condition.label.replace(/ \/ /g, "\u00a0/\u00a0")}</span>)}</span>
              </button>;
            })}</div>
          </div>
        </article>
        <div className="ms-shop-stack">
          <article className="ms-shop"><header><small>EQUIPMENT SHOP</small><h2>장비 물품</h2></header><div>{MUDFLAT_SHOP_EQUIPMENT.map((item) => { const level = campaign.equipment[item.id] ?? 0; const price = mudflatEquipmentPrice(item.id, level); const effectLevel = Math.max(1, Math.min(item.max, level >= item.max ? level : level + 1)); const effectDescription = `Lv.${effectLevel} 효과 · ${mudflatEquipmentDescription(item.id, effectLevel)}`; return <button type="button" key={item.id} disabled={level >= item.max || campaign.coins < price} onClick={() => buyEquipment(item.id)}><i>{item.icon}</i><span><b>{item.name}</b><small>{effectDescription}</small></span><em>{level >= item.max ? "최고 단계" : `${price}코인 · Lv.${level} → ${level + 1}`}</em></button>; })}</div></article>
          <article className="ms-shop"><header><small>FIELD SUPPLY</small><h2>소모품</h2></header><div><button type="button" disabled={mosquitoRepellentReady || campaign.coins < MOSQUITO_REPELLENT_PRICE} onClick={buyMosquitoRepellent}><i>✹</i><span><b>해충기피제</b><small>언제 나타날지 모를 모기떼에 대비합니다. 다음 갯벌 1회 동안 피해를 막습니다.</small></span><em>{mosquitoRepellentReady ? "준비 완료" : `${MOSQUITO_REPELLENT_PRICE}코인`}</em></button></div></article>
          <article className="ms-shop"><header><small>RECOVERY FOOD</small><h2>체력 회복 음식</h2></header><div>{MUDFLAT_RECOVERY_FOODS.map((food) => <button type="button" key={food.id} disabled={campaign.hp >= campaign.maxHp || campaign.coins < food.price} onClick={() => buyFood(food.id)}><i>{food.icon}</i><span><b>{food.name}</b><small>{food.description} 구매 즉시 먹습니다.</small></span><em>{food.price}코인</em></button>)}</div></article>
          <article className="ms-shop"><header><small>SKILL TRAINING</small><h2>기술 레벨업</h2></header><div>{upgrades.map((skill) => { const training = mudflatTrainingButtonState(campaign.levels, skill.id, campaign.mode, campaign.coins, campaign.activeSkills); return <button type="button" key={skill.id} disabled={training.disabled} data-needs-slot={training.needsSlot || undefined} data-benched={training.benched || undefined} onClick={() => trainSkill(skill.id)}><i>{skill.icon}</i><span><b>{skill.name}</b><small>{skill.description}</small></span><em>{training.label}</em></button>; })}</div></article>
        </div>
      </section>
      <section className={`ms-departure${departureCollapsed ? " is-collapsed" : ""}`} ref={departureRef} aria-label="다음 갯벌 출정 패널">
        <button type="button" className="ms-departure-toggle" aria-expanded={!departureCollapsed} aria-controls="ms-departure-details" aria-label={departureCollapsed ? "출정 패널 펼치기" : "출정 패널 접고 정산 내용 더 보기"} title={departureCollapsed ? "출정 패널 펼치기" : "패널을 접어 아래 정산 내용 보기"} onClick={() => setDepartureCollapsed((collapsed) => !collapsed)}>
          <span aria-hidden="true">{departureCollapsed ? "▲" : "▼"}</span>
        </button>
        <div className="ms-departure-copy">
          {!departureCollapsed && <small>{nextStageProfile.endless ? "ENDLESS TIDE" : "NEXT TIDE"}</small>}
          <b>{campaign.stage}단계 · {nextStageProfile.name}</b>
          <div id="ms-departure-details" className="ms-departure-details" hidden={departureCollapsed}>
            <span>{nextStageProfile.subtitle}</span>
            <div className="ms-stage-modifiers">{nextStageProfile.modifiers.map((modifier: string) => <em key={modifier}>{modifier}</em>)}</div>
            {nextStageObjective && <strong>보조 목표 · {nextStageObjective.label} · 성공 보너스 {nextStageObjective.bonus}C</strong>}
            <small>해산물 체력 ×{nextStageStats.creatureHpMultiplier.toFixed(2)} · 접촉 피해 +{nextStageStats.contactDamageBonus}</small>
          </div>
        </div>
        <div className="ms-departure-status" aria-label="현재 원정 상태">
          <span className="ms-departure-coins"><small>보유 코인</small><b>{campaign.coins.toLocaleString()}C</b></span>
          <span className="ms-departure-meter hp"><small><b>체력</b><em>{Math.floor(campaign.hp)} / {Math.floor(campaign.maxHp)}</em></small><i role="progressbar" aria-label="현재 체력" aria-valuemin={0} aria-valuemax={Math.floor(campaign.maxHp)} aria-valuenow={Math.floor(campaign.hp)}><span style={{ width: `${campHpPercent}%` }} /></i></span>
          <span className="ms-departure-meter xp"><small><b>경험치</b><em>{campaign.xp} / {campaign.nextXp}</em></small><i role="progressbar" aria-label="현재 경험치" aria-valuemin={0} aria-valuemax={campaign.nextXp} aria-valuenow={campaign.xp}><span style={{ width: `${campXpPercent}%` }} /></i></span>
        </div>
        {!departureCollapsed && <button type="button" className="ms-clear-save" onClick={clearCampaign}>새 원정으로 초기화</button>}
        <button type="button" className="ms-primary" onClick={startNextStage}>{departureCollapsed ? "출정" : "다음 갯벌 출정"} <span aria-hidden="true">→</span></button>
      </section>
      {campSwapIncoming && <div className="ms-layer overlay-layer"><section className="ms-skill-swap overlay-panel" role="dialog" aria-modal="true" aria-label="활성 기술 교체">
        <small>SKILL SWAP</small><h2>{withKoreanObject(campSwapIncoming.name)} 넣을 자리를 고르세요</h2>
        <p>활성 기술 {MUDFLAT_SELECTABLE_SKILL_LIMIT} / {MUDFLAT_SELECTABLE_SKILL_LIMIT} · 아직 코인을 쓰지 않았습니다. 자리를 고르면 {campSwapPrice.toLocaleString()}코인으로 익히고, 내려놓은 기술은 레벨을 유지한 채 보관됩니다.</p>
        <div>{campActiveSkills.map((skill) => <button type="button" key={skill.id} onClick={() => trainSkill(campSwapIncoming.id, { releaseId: skill.id })} aria-label={`${skill.name} 보관하고 ${campSwapIncoming.name} 익혀서 활성화`}><i>{skill.icon}</i><span><b>{GENERAL_SKILL_LABELS[skill.id] ?? skill.name}</b><small>Lv.{campaign.levels[skill.id] ?? 0} · 보관하기</small></span><em>→ {campSwapIncoming.name}</em></button>)}</div>
        <button type="button" className="ms-swap-store" onClick={() => trainSkill(campSwapIncoming.id, { store: true })}>활성 기술은 그대로 두고 보관함에 익혀 두기</button>
        <button type="button" className="ms-swap-cancel" onClick={() => setCampSwapIncomingId(null)}>구매 취소</button>
        <small className="ms-skill-slots">보관한 기술은 채집기술 목록에서 눌러 언제든 다시 활성화할 수 있습니다.</small>
      </section></div>}
      {seafoodGuideLayer}
    </main>;
  }

  if (screen === "defeat" && supervisorActive) return <main className="ms-shell ms-result defeat ms-supervisor-result"><MudflatTopbar onExit={onExit} /><section><img className="ms-defeat-art" src={MUDFLAT_DEFEAT_ART_SRC} width={MUDFLAT_DEFEAT_ART_WIDTH} height={MUDFLAT_DEFEAT_ART_HEIGHT} decoding="async" alt="갯벌에 쓰러진 해루질럿" /><small>SUPERVISOR RUN ENDED</small><h1>감독모드가 종료되었습니다</h1><p>실제 게임 판정으로 자동 플레이한 결과입니다. 이어하기 저장과 최고 점수에는 반영되지 않고, 원정 순위는 아래에서 등록할 때만 올라갑니다.</p><div className="ms-result-grid"><span><small>종료 스테이지</small><b>{hud.stage}</b></span><span><small>완료 단계</small><b>{supervisorClears}</b></span><span><small>최종 레벨</small><b>{hud.level}</b></span><span><small>직접 사인</small><b>{supervisorDefeatReason}</b></span></div>{expeditionOutcome && <MudflatExpeditionRecordPanel key={runId} outcome={expeditionOutcome} />}<div className="ms-result-actions"><button type="button" onClick={copySupervisorLog}>{supervisorLogCopyStatus || "플레이 로그 복사"}</button><button type="button" onClick={() => window.location.assign("/haeru-dev")}>개발 도구로 돌아가기</button><button type="button" onClick={reset}>해루질럿 메인</button></div></section></main>;

  if (screen === "defeat") return <main className="ms-shell ms-result defeat"><MudflatTopbar onExit={onExit} /><section><img className="ms-defeat-art" src={MUDFLAT_DEFEAT_ART_SRC} width={MUDFLAT_DEFEAT_ART_WIDTH} height={MUDFLAT_DEFEAT_ART_HEIGHT} decoding="async" alt="갯벌에 쓰러진 해루질럿" /><small>EXPEDITION ENDED</small><h1><span>갯벌에서</span>{" "}<span>힘이 다했습니다</span></h1><p><span>갯벌에는 여러가지 위험이 도사리고 있습니다.</span><br /><span>절대로 자만하지 말고 안전한 해루질 하세요.</span></p><div className="ms-result-grid"><span><small>도전 스테이지</small><b>{hud.stage}</b></span><span><small>잡은 수</small><b>{hud.caught}</b></span><span><small>레벨</small><b>{hud.level}</b></span><span><small>대왕 박하지</small><b>{hud.bossCaught ? "포획" : "놓침"}</b></span></div>{expeditionOutcome && <MudflatExpeditionRecordPanel key={runId} outcome={expeditionOutcome} />}<p className="ms-reentry-note">스테이지 진입 시점의 장비·기술·경험치로 복구됩니다.<br />보유 코인의 30%인 <strong>{defeatRescueCost.toLocaleString()}C</strong>가 구조 비용으로 차감됩니다.</p><div className="ms-result-actions"><button onClick={reset}>메인 화면으로</button><MudflatRetryButton onRetry={retryFromCheckpoint} onSecretRetry={retryFromCheckpoint}>{hud.stage === 9 ? "끝없는 물때 구조 재도전" : `${hud.stage}단계 구조 재도전`}</MudflatRetryButton></div></section></main>;

  const hpWidth = Math.max(0, hud.hp / hud.maxHp * 100);
  const lumiLoadingLayer = <>
    {pearlCelebration !== null && <div key={pearlCelebration} className="ms-pearl-celebration" role="status" aria-live="assertive">
      <i className="ms-pearl-rays" aria-hidden="true" />
      <section className="ms-pearl-treasure">
        <small>RARE TREASURE</small>
        <div className="ms-pearl-gem" aria-hidden="true"><img src="/mudflat-creatures/pearl.png" alt="" /></div>
        <strong>귀한 보물을 발견했습니다!</strong>
        <span>진주 · 감정가 10,000C</span>
      </section>
    </div>}
    {characterId === "lumi" && screen === "running" && lumiLoadStatus !== "ready" ? <div className="ms-layer pause"><section role={lumiLoadStatus === "error" ? "alert" : "status"}>
      <h2>{lumiLoadStatus === "error" ? "루미를 불러오지 못했어요" : "루미를 준비하고 있어요"}</h2>
      <p>{lumiLoadStatus === "error" ? "연결을 확인한 뒤 다시 시도해 주세요." : "준비가 끝나면 바로 시작합니다. 게임 시간은 흐르지 않습니다."}</p>
      {lumiLoadStatus === "error" && <button type="button" className="ms-primary" onClick={() => {
        setLumiLoadStatus("loading"); loadLumiArt(true); setRunId((value) => value + 1);
      }}>다시 불러오기</button>}
      <button type="button" className="ms-quit" onClick={openExitDialog}>저장하고 나가기</button>
    </section></div> : null}
  </>;
  const xpWidth = Math.max(0, hud.xp / hud.nextXp * 100);
  const fixedNormalSkills = GENERAL_SKILL_ORDER.map((id) => MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === id)).filter((skill): skill is (typeof MUDFLAT_GENERAL_UPGRADES)[number] => Boolean(skill && MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id)));
  const normalSkills = GENERAL_SKILL_ORDER.map((id) => MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === id)).filter((skill): skill is (typeof MUDFLAT_GENERAL_UPGRADES)[number] => Boolean(skill && !MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id) && (hud.levels[skill.id] ?? 0) > 0)).slice(0, 6);
  const selectedSkill = selectedSkillId ? MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === selectedSkillId && (hud.levels[skill.id] ?? 0) > 0) : undefined;
  const selectedSkillDetail = selectedSkill ? mudflatSkillDetail(selectedSkill, hud.levels[selectedSkill.id] ?? 1, hud.levels.digging ?? 1, hud.levels.rocker ?? 0) : null;
  const rerollCost = Math.ceil(hud.maxHp * .2);
  const canReroll = hud.hp > rerollCost;
  const activeStageProfile = mudflatStageProfile(hud.stage) as StageProfile;
  const activeStageObjective = activeStageProfile.objective;
  const activeObjectiveProgress = mudflatEndlessObjectiveProgress(activeStageProfile, { caught: hud.caught, rocksFlipped: hud.rocksFlipped, hp: hud.hp, maxHp: hud.maxHp });
  const swapIncoming = swapIncomingId ? MUDFLAT_GENERAL_UPGRADES.find((skill) => skill.id === swapIncomingId) : undefined;
  const activeStageStats = mudflatStageStats(hud.stage);
  const pauseHazards = mudflatStageHazardNotes(activeStageProfile);
  // 일시정지 화면은 보관한 기술도 레벨과 함께 보여 준다(보관해도 레벨은 그대로 남는다).
  const learnedPauseSkills = (hud.mode === "normal" ? MUDFLAT_GENERAL_UPGRADES : MUDFLAT_UPGRADES).filter((skill) => (hud.inventoryLevels[skill.id] ?? hud.levels[skill.id] ?? 0) > 0);
  const pauseSkills = hud.mode === "normal"
    ? GENERAL_SKILL_ORDER.map((id) => learnedPauseSkills.find((skill) => skill.id === id)).filter((skill): skill is (typeof MUDFLAT_GENERAL_UPGRADES)[number] => Boolean(skill))
    : learnedPauseSkills;
  const pauseClockLabel = hud.elapsed >= MUDFLAT_RUN_SECONDS ? formatClock(hud.elapsed) : `${formatClock(hud.elapsed)} 남음`;
  const pauseTimeRemaining = Math.max(0, MUDFLAT_RUN_SECONDS - Math.min(hud.elapsed, MUDFLAT_RUN_SECONDS));
  const pauseTimePercent = hud.elapsed >= MUDFLAT_RUN_SECONDS ? 100 : Math.max(0, Math.min(100, pauseTimeRemaining / MUDFLAT_RUN_SECONDS * 100));
  const pauseHpPercent = Math.max(0, Math.min(100, hud.hp / Math.max(1, hud.maxHp) * 100));
  const pauseXpPercent = Math.max(0, Math.min(100, hud.xp / Math.max(1, hud.nextXp) * 100));
  const pauseCatchPercent = Math.max(0, Math.min(100, hud.caught / Math.max(1, hud.catchCapacity) * 100));
  const pauseCoopHoldLeft = mudflatCoopHoldSecondsLeft(hud.elapsed, MUDFLAT_RUN_SECONDS);
  const pauseLayer = screen === "paused" ? (
    <div className="ms-layer pause"><section className="ms-pause-panel">
      <small>PAUSED</small><h2>잠시 쉬어갈까요?</h2>
      {hud.team ? <p>{pauseCoopHoldLeft > 0 ? `같이 하기에서는 시간이 멈추지 않습니다. 내 캐릭터만 멈추고 피해를 받지 않으며, ${pauseCoopHoldLeft}초 뒤 밀물 직전에 자동으로 원정에 돌아갑니다.` : "밀물이 가까워 멈춤 보호가 끝났습니다."}</p> : <p>게임 시간과 해산물 움직임이 모두 멈춰 있습니다.</p>}
      {/* 계속 채집하기는 맨 위에 둔다: 아래 정보 카드가 길어 작은 화면에서는 끌어내려야 보였다. */}
      <button className="ms-primary ms-pause-resume" onClick={resume}>계속 채집하기</button>
      <div className="ms-pause-dashboard" aria-label="현재 원정 정보">
        <article className="ms-pause-card ms-pause-stage">
          <small>STAGE INFO</small>
          <h3>{hud.stage}단계 · {activeStageProfile.name}</h3>
          <p>{activeStageProfile.subtitle}</p>
          <div className="ms-stage-modifiers">{activeStageProfile.modifiers.map((modifier: string) => <em key={modifier}>{modifier}</em>)}</div>
          {activeStageObjective && <strong>보조 목표 · {activeStageObjective.label} · 성공 보너스 {activeStageObjective.bonus}C</strong>}
          <ul>{pauseHazards.length > 0 ? pauseHazards.map((note) => <li key={note}>{note}</li>) : <li>특수 환경 없음</li>}</ul>
        </article>
        <article className="ms-pause-card">
          <small>STATUS</small>
          <h3>현재 상태</h3>
          <div className="ms-pause-meters">
            <span className={`ms-pause-meter time${hud.elapsed >= MUDFLAT_RUN_SECONDS ? " is-return" : ""}`}><small><b>{hud.elapsed >= MUDFLAT_RUN_SECONDS ? "귀환 상태" : "남은 시간"}</b><em>{pauseClockLabel}</em></small><i role="progressbar" aria-label="일시정지 남은 시간" aria-valuemin={0} aria-valuemax={MUDFLAT_RUN_SECONDS} aria-valuenow={Math.floor(pauseTimeRemaining)}><span style={{ width: `${pauseTimePercent}%` }} /></i></span>
            <span className="ms-pause-meter hp"><small><b>체력</b><em>{Math.floor(hud.hp)} / {Math.floor(hud.maxHp)}</em></small><i role="progressbar" aria-label="일시정지 체력" aria-valuemin={0} aria-valuemax={Math.floor(hud.maxHp)} aria-valuenow={Math.floor(hud.hp)}><span style={{ width: `${pauseHpPercent}%` }} /></i></span>
            <span className="ms-pause-meter xp"><small><b>경험치 · Lv.{hud.level}</b><em>{hud.xp} / {hud.nextXp}</em></small><i role="progressbar" aria-label="일시정지 경험치" aria-valuemin={0} aria-valuemax={hud.nextXp} aria-valuenow={hud.xp}><span style={{ width: `${pauseXpPercent}%` }} /></i></span>
            <span className="ms-pause-meter catch"><small><b>채집</b><em>{hud.caught} / {hud.catchCapacity}</em></small><i role="progressbar" aria-label="일시정지 채집량" aria-valuemin={0} aria-valuemax={hud.catchCapacity} aria-valuenow={hud.caught}><span style={{ width: `${pauseCatchPercent}%` }} /></i></span>
          </div>
          <div className="ms-pause-stat-chips">
            <span><small>점수</small><b>{hud.score.toLocaleString()}</b></span>
            <span><small>접촉 피해</small><b>+{activeStageStats.contactDamageBonus}</b></span>
            <span><small>해충기피제</small><b>{hud.mosquitoRepellent ? "사용 중" : "없음"}</b></span>
          </div>
        </article>
        <article className="ms-pause-card ms-pause-skills">
          <small>SKILL LEVEL</small>
          <h3>채집기술</h3>
          <div>{pauseSkills.length > 0 ? pauseSkills.map((skill) => {
            const label = hud.mode === "normal" ? (GENERAL_SKILL_LABELS[skill.id] ?? skill.name) : skill.name;
            const level = hud.inventoryLevels[skill.id] ?? hud.levels[skill.id] ?? 0;
            const isBasic = hud.mode === "normal" && MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(skill.id);
            const isStored = hud.mode === "normal" && !isBasic && !(skill.id in hud.levels);
            return <span key={skill.id} className={isBasic ? "is-basic" : isStored ? "is-stored" : undefined} aria-label={`${label} ${isBasic ? "기본 기술 " : isStored ? "보관 중 " : ""}레벨 ${level}`}><i>{skill.icon}</i><b>{label}</b>{isBasic && <small className="ms-skill-kind">기본</small>}{isStored && <small className="ms-skill-kind">보관</small>}<em>Lv.{level}</em></span>;
          }) : <p>아직 배운 기술이 없습니다.</p>}</div>
        </article>
      </div>
      <GameObjectiveGuide gameId="mudflat-survivor" inline />
      <div className="ms-pause-actions">
        {supervisorSessionActive && <button type="button" className="ms-pause-guide-button" onClick={copySupervisorLog}>{supervisorLogCopyStatus || "AI 리포트용 로그 복사"}</button>}
        <button type="button" className="ms-pause-guide-button" onClick={() => setSeafoodGuideOpen(true)}>해산물 도감 보기</button>
        <button className="ms-quit" onClick={openExitDialog}>저장하고 나가기</button>
      </div>
    </section></div>
  ) : null;
  return <main className={`ms-shell ms-game${hud.mode === "kids" ? " ms-kids-game" : ""}${supervisorActive ? " ms-supervisor-game" : ""}`}><header className="ms-game-head"><button onClick={openExitDialog} aria-label="나가기 선택">←</button><div className="ms-hud-title"><small>STAGE {hud.stage} · {activeStageProfile.name}</small><b>{formatClock(hud.elapsed)}</b></div><div className="ms-hud-score">{hud.team ? <small className={`ms-hud-rival${hud.team.offline ? " is-behind" : ""}`} aria-label={`팀 ${hud.team.players}명 · 팀 점수 ${hud.team.score.toLocaleString()}점${hud.team.offline ? " · 연결 끊김" : ""}`}>{hud.team.offline ? <em>연결 끊김</em> : <>팀 {hud.team.players}명 · <em>{hud.team.score.toLocaleString()}</em></>}</small> : hud.rival ? <small className={`ms-hud-rival ${hud.rival.diff >= 0 ? "is-ahead" : "is-behind"}`} aria-label={`같은 시점 ${hud.rival.mine ? "내 최고 기록" : `1위 ${hud.rival.name}`} ${hud.rival.score.toLocaleString()}점 · 내 점수와의 차이 ${mudflatDailyPaceDiffLabel(hud.rival.diff)}`}>{hud.rival.mine ? "내 최고" : "1위"} {hud.rival.score.toLocaleString()} · <em>{mudflatDailyPaceDiffLabel(hud.rival.diff)}</em></small> : <small>SCORE</small>}<b>{hud.score.toLocaleString()}</b></div><button onClick={pause} aria-label="일시정지">Ⅱ</button></header><section className="ms-canvas-wrap"><canvas ref={canvasRef} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd} aria-label={supervisorActive ? "AI 감독모드로 자동 진행 중인 해루질럿 게임 화면" : "해루질럿 게임 화면. 아무 곳이나 누르고 드래그해 이동합니다."} /><div className="ms-hud-bars" data-xp-collecting={hud.xpCollecting || undefined}><div className="hp"><span>체력</span><i><b style={{ width: `${hpWidth}%` }} /></i><em>{Math.floor(hud.hp)} / {Math.floor(hud.maxHp)}</em></div><div className="xp"><span>LV.{hud.level}</span><i><b style={{ width: `${xpWidth}%` }} /></i><em>{hud.xp} / {hud.nextXp}</em></div>{activeObjectiveProgress && <div className="goal" data-complete={activeObjectiveProgress.complete || undefined} role="status" aria-label={`보조 목표 ${activeObjectiveProgress.label} · ${activeObjectiveProgress.text}`}><span>목표</span><i><b style={{ width: `${Math.round(activeObjectiveProgress.ratio * 100)}%` }} /></i><em>{activeObjectiveProgress.text}</em></div>}</div>{supervisorActive && <aside className="ms-supervisor-status" role="status" aria-live="polite"><small>AI SUPERVISOR · {supervisorClears}단계 완료</small><b>{supervisorIntent}</b><span>실제 피해 판정 · 레벨업 선택만 직접 진행</span><button type="button" onClick={copySupervisorLog}>{supervisorLogCopyStatus || "플레이 로그 복사"}</button></aside>}{hud.mode === "normal" && <div className="ms-base-tools" aria-label="기본 채집 도구">{fixedNormalSkills.map((skill) => <button type="button" key={skill.id} onClick={() => setSelectedSkillId(skill.id)}><i>{skill.icon}</i><span>{GENERAL_SKILL_LABELS[skill.id] ?? skill.name} <em>Lv.{hud.levels[skill.id] ?? 0}</em></span></button>)}</div>}<div className="ms-caught"><b>채집 {hud.caught}</b><span>(최대 {hud.catchCapacity})</span></div>{!supervisorActive && <div className="ms-touch-hint">아무 곳이나 누르고 드래그</div>}{hud.tutorialActive && <button type="button" className="ms-tutorial-skip" onClick={skipFirstMoveGuide}>튜토리얼 건너뛰기</button>}</section><section className={`ms-tools${hud.mode === "kids" ? " ms-kids-tools" : ""}`} aria-label="선택 기술">{hud.mode === "normal" ? <>{normalSkills.map((skill) => { const charge = hud.charges[skill.id]; return <button type="button" key={skill.id} className={charge ? (charge.ready ? "is-charging is-ready" : "is-charging") : undefined} style={charge ? { "--ms-charge": charge.fill } as CSSProperties : undefined} onClick={() => setSelectedSkillId(skill.id)} aria-label={`${skill.name} 상세 보기${charge ? (charge.ready ? " · 준비됨" : ` · 충전 ${Math.round(charge.fill * 100)}%`) : ""}`}><i>{skill.icon}</i><b>{GENERAL_SKILL_LABELS[skill.id] ?? skill.name}</b><em>Lv.{hud.levels[skill.id] ?? 0}</em></button>; })}{Array.from({ length: Math.max(0, 6 - normalSkills.length) }, (_, index) => <span className="ms-tool-empty" key={`empty-${index}`} aria-label="비어 있는 선택 기술 칸">+</span>)}</> : <><span><i>⌁</i><b>{MUDFLAT_UPGRADES.find((skill) => skill.id === "hoe")?.name}</b><em>Lv.{hud.levels.hoe ?? 0}</em></span><span><i>◇</i><b>{MUDFLAT_UPGRADES.find((skill) => skill.id === "net")?.name}</b><em>Lv.{hud.levels.net ?? 0}</em></span><span><i>✦</i><b>소금 결정의 정령</b><em>Lv.{hud.levels.salt ?? 0}</em></span><span><i>≫</i><b>장화</b><em>Lv.{hud.levels.boots ?? 0}</em></span><span><i>◉</i><b>쓸어담기</b><em>Lv.{hud.levels.basket ?? 0}</em></span></>}</section>{lumiLoadingLayer}{selectedSkill && selectedSkillDetail && <aside className="ms-skill-detail" role="dialog" aria-label={`${selectedSkill.name} 상세`}><button type="button" aria-label="기술 상세 닫기" onClick={() => setSelectedSkillId(null)}>×</button><i>{selectedSkill.icon}</i><div><small>{MUDFLAT_FIXED_GENERAL_SKILL_IDS.includes(selectedSkill.id) ? "기본 채집 도구" : "선택 기술"} · Lv.{hud.levels[selectedSkill.id] ?? 0}</small><b>{selectedSkill.name}</b><p>{selectedSkillDetail.current}</p><strong>{selectedSkillDetail.next}</strong></div></aside>}{screen === "upgrade" && !swapIncoming && <div className="ms-layer"><section><small>{supervisorActive ? "SUPERVISOR PAUSED" : `LEVEL ${hud.level}`}</small><h2>새 채집 기술을 고르세요</h2><p>{supervisorActive ? "기술을 선택하면 AI가 관전을 계속합니다." : hud.team ? "고르는 동안에도 시간은 흐릅니다. 내 캐릭터만 멈추며, 밀물 직전에는 첫 번째 기술이 자동으로 선택됩니다." : `선택 기술 ${normalSkills.length} / 6 · 집게와 호미질은 기본 기술입니다.`}</p><div>{choices.map((item) => { const owned = hud.inventoryLevels[item.id] ?? 0; const stored = hud.mode === "normal" && owned > 0 && !(item.id in hud.levels); return <button key={item.id} className={stored ? "is-stored" : undefined} onClick={() => chooseUpgrade(item.id)}><i>{item.icon}</i><span><b>{item.name}</b>{stored && <strong className="ms-choice-stored">보관 중 · 레벨 이어서 활성화</strong>}<small>{item.description}</small></span><em>Lv.{owned} → Lv.{owned + 1}</em></button>; })}</div><button type="button" className="ms-reroll" disabled={!canReroll} onClick={rerollUpgradeChoices}>새로고침 · 최대 체력 20% ({rerollCost}) 사용</button><small className="ms-skill-slots">기본 기술 이외에 6개의 채집 기술을 활성화할 수 있습니다. 가득 차면 하나를 보관하고 바꿉니다.{hud.storedSkillCount > 0 ? ` 보관 중 ${hud.storedSkillCount}개.` : ""}</small></section></div>}{screen === "upgrade" && swapIncoming && <div className="ms-layer"><section className="ms-skill-swap" aria-label="활성 기술 교체"><small>{supervisorActive ? "SUPERVISOR PAUSED" : "SKILL SWAP"}</small><h2>{withKoreanObject(swapIncoming.name)} 넣을 자리를 고르세요</h2><p>활성 기술 {MUDFLAT_SELECTABLE_SKILL_LIMIT} / {MUDFLAT_SELECTABLE_SKILL_LIMIT} · 내려놓은 기술은 레벨을 유지한 채 기술 인벤토리에 보관됩니다.</p><div>{normalSkills.map((skill) => <button type="button" key={skill.id} onClick={() => chooseSwap(skill.id)} aria-label={`${skill.name} 보관하고 ${swapIncoming.name} 활성화`}><i>{skill.icon}</i><span><b>{skill.name}</b><small>Lv.{hud.levels[skill.id] ?? 0} · 보관하기</small></span><em>→ {swapIncoming.name}</em></button>)}</div><button type="button" className="ms-swap-cancel" onClick={cancelSwap}>다른 기술 고르기</button><small className="ms-skill-slots">보관한 기술은 정비 화면에서 언제든 다시 활성화할 수 있습니다.</small></section></div>}{pauseLayer}{seafoodGuideLayer}{saveError && !exitOpen && <p className="ms-live-save-warning" role="status">{saveError}</p>}{exitOpen && <MudflatExitDialog onMain={() => leaveGame("main")} onHome={() => leaveGame("home")} onCancel={cancelExit} error={saveError} dailyChallenge={dailyChallengeActive} />}</main>;
}
