"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from "react";
import { withKoreanDirection, withKoreanObject, withKoreanSubject } from "../korean-particles.js";
import { stwResultTips, stwTipQueue } from "./stardraft-tips.js";
import {
  STW_AI_PERSONAS,
  STW_ARMY_UNITS,
  STW_BUILDINGS,
  STW_CANCEL_REFUND,
  STW_DIFFICULTIES,
  STW_ECONOMY,
  STW_LANE_LENGTH,
  STW_MAPS,
  STW_MAP_IDS,
  STW_PRODUCER_UNITS,
  STW_PRODUCERS,
  STW_RACES,
  STW_RESEARCH,
  STW_UNITS,
} from "./stardraft-data.js";
import {
  advanceStardraft,
  createStardraftGame,
  stwCreateScenario,
  stwRestore,
  stwSerialize,
  stwArmy,
  stwBattleFocus,
  stwBuildCheck,
  stwClock,
  stwIsGuard,
  stwIssue,
  stwDone,
  stwMap,
  stwRallyName,
  stwDropCheck,
  stwIncome,
  stwOwnBuildings,
  stwProbeCheck,
  stwRace,
  stwResearchCheck,
  stwScoutCheck,
  stwSupply,
  stwUnitLock,
  stwUnitUnlocked,
  stwWorkerSplit,
  intelSummary,
  STW_SUPERVISE,
  STW_SUPERVISE_UNITS,
} from "./stardraft-engine.js";
import { stwAiThink } from "./stardraft-ai.js";
import { stwAiReport, stwBugReport, stwLosingAiSides } from "./stardraft-report.js";
import { stwLearnAdd, stwLearnEmpty, stwLearnNormalize, stwLearnSnapshot } from "./stardraft-learn.js";
import { STW_MAX_ZOOM, stwFillZoom, stwFitScale, stwScreenToMap, stwViewport } from "./stardraft-camera.js";
import { createStwPixiRenderer, preloadStwPixiRenderer, type StwPixiRenderer } from "./stardraft-pixi";
import { LAB_PRESETS, LabScreen, normalizeLab, type LabConfig } from "./stardraft-lab";
import { STW_STORAGE_KEYS } from "./stardraft-storage.js";
import { stwHistoryAdd, stwHistoryEntry, stwHistoryNormalize, stwHistorySummary } from "./stardraft-history.js";
import { stwReplayMatches, stwReplayPlayer } from "./stardraft-replay.js";
import { stwDailyChallengeForDate, stwDailyClock, stwDailySetup } from "./stardraft-daily.js";
import { DailyCard, submitStwDaily, type StwDailyChallenge, type StwDailySubmission } from "./stardraft-daily-panel";
import { DEFAULT_WATCH, WatchScreen, type WatchConfig } from "./stardraft-watch";
import { THEMES, ThemeFonts, themeProps, type ThemeId } from "./stardraft-theme";
import { PAPEROID_BUILD_ID, PAPEROID_GIT_SHA } from "../app-version";
import { GameObjectiveGuide } from "../game-objective-guide";
import type { StwArmyType, StwBuildChoice, StwDropMission, StwDropTarget, StwFocus, StwMapData, StwMapId, StwOp, StwBuildingType, StwCheck, StwCommand, StwDefenseSpot, StwDifficulty, StwProducerType, StwRaceId, StwResearchId, StwState, StwView } from "./stardraft-types";

type Screen = "menu" | "play" | "lab" | "watch";

/** 마지막으로 쓴 실험실 설정. */
const LAB_KEY = STW_STORAGE_KEYS.lab;

function readLab(): LabConfig {
  try {
    const parsed = normalizeLab(JSON.parse(window.localStorage.getItem(LAB_KEY) ?? "null"));
    if (parsed) return parsed;
  } catch {
    // 무시한다.
  }
  return structuredClone(LAB_PRESETS[0].config);
}
type Tab = "build" | "produce" | "research" | "army";
type Toast = { id: number; text: string; tone: "good" | "warn" };
type BattleRecord = { wins: number; losses: number; best: Partial<Record<StwDifficulty, number>> };

const RECORD_KEY = STW_STORAGE_KEYS.record;
const TABS: { id: Tab; label: string }[] = [
  { id: "build", label: "경제·건설" },
  { id: "produce", label: "생산" },
  { id: "research", label: "연구" },
  { id: "army", label: "병력" },
];
const DIFFICULTY_IDS: StwDifficulty[] = ["beginner", "easy", "normal", "hard", "master", "pro"];
/** 최상급 AI가 쓰는 지난 경기 분석(사람 대 AI 경기마다 갱신). 화면에는 드러내지 않는다. */
const LEARN_KEY = STW_STORAGE_KEYS.learning;

function readLearning() {
  try {
    return stwLearnNormalize(JSON.parse(window.localStorage.getItem(LEARN_KEY) ?? "null"));
  } catch {
    return stwLearnEmpty();
  }
}

function writeLearning(data: unknown) {
  try {
    window.localStorage.setItem(LEARN_KEY, JSON.stringify(data));
  } catch {
    // 저장소가 가득 찼으면 이번 경기는 반영하지 못할 뿐이다.
  }
}
const ARMY_IDS = STW_ARMY_UNITS as StwArmyType[];
/** 고른 부대를 그대로 두는 명령: 부대를 옮기거나 본대로 돌리거나 침투를 거두는 동안에는 같은 부대를 이어서 지휘한다. */
const SQUAD_KEEP_COMMANDS = new Set<StwCommand["type"]>(["squadMove", "squadRelease", "guardRelease", "dropRecall", "focus"]);
/** 부대 지휘에서 종류마다 보낼 수. 일부만 보내면 그 유닛들은 경비가 된다. */
const SQUAD_COUNTS = [0, 1, 2, 4] as const;
const PRODUCER_NAMES: Record<StwProducerType, string> = { gateway: "게이트웨이", robo: "로보틱스", stargate: "스타게이트", barracks: "배럭", factory: "팩토리", starport: "스타포트", hatchery: "해처리", hatch: "해처리" };
/** 진행 중인 작전 한 줄 요약. */
function opStatus(game: StwState, op: StwOp) {
  const phase: Record<StwOp["phase"], string> = { load: "탑승 중", out: "이동 중", fight: `견제 중 ${Math.max(0, Math.round(game.time - op.since))}초`, pickup: "회수 중", home: "귀환 중", gather: op.sync ? "집결 · 정면 대기" : "집결 중", in: "진입 중" };
  const name = op.kind === "walk" ? `침투(${op.base === "natural" ? "앞마당" : "본진"})` : op.kind === "raid" ? "게릴라" : "폭탄";
  return `${name} ${phase[op.phase]}`;
}

/** 지금 거둘 수 있는 작전인지(침투·게릴라는 가는 중·견제 중, 폭탄은 내리기 전). */
function opRecallable(op: StwOp) {
  return op.phase === "load" || (op.kind === "bomb" ? op.phase === "gather" || op.phase === "in" : op.phase === "out" || op.phase === "fight");
}

/**
 * 건물마다 보여 줄 생산 선택지. 고를 수 있는 것이 여섯을 넘는 건물(해처리 11종)은 잠긴 유닛을 숨겨
 * 해처리가 여럿일 때 목록이 끝없이 길어지지 않게 한다. 지금 고른 유닛은 잠겨도 보인다.
 */
function lineChoices(game: StwState, type: StwProducerType, current: string | null) {
  const all = STW_PRODUCER_UNITS[type] as StwArmyType[];
  if (all.length <= 6) return { shown: all, hidden: [] as StwArmyType[] };
  const shown = all.filter((unit) => unit === current || !stwUnitLock(game, "player", unit));
  return { shown, hidden: all.filter((unit) => !shown.includes(unit)) };
}

/** 유닛 선택 버튼의 짧은 꼬리표: 떠 있는 유닛은 "공중", 공중을 쏘는 무기는 "대공", 공중만 쏘면 "공중만". */
function unitTags(def: { flying?: boolean; targets?: string; damage?: number }) {
  const tags: string[] = [];
  if (def.flying) tags.push("공중");
  if (def.targets === "air") tags.push("공중만");
  else if (def.targets === "both") tags.push("대공");
  return tags;
}
const RACE_IDS: StwRaceId[] = ["protoss", "terran", "zerg"];
/** 전투 화면 맨 위 제목에 쓰는 두 글자 종족 이름(“프토 vs 저그”). */
const RACE_SHORT: Record<StwRaceId, string> = { protoss: "프토", terran: "테란", zerg: "저그" };
type EnemyRace = StwRaceId | "random";
const ENEMY_RACE_IDS: EnemyRace[] = ["protoss", "terran", "zerg", "random"];
type MapChoice = StwMapId | "random";
const MAP_IDS = STW_MAP_IDS as StwMapId[];
const MAP_CHOICES: MapChoice[] = [...MAP_IDS, "random"];

function mapOf(game: StwState) {
  return stwMap(game) as unknown as StwMapData;
}

// 메인 화면에 들어올 때마다 종족은 둘 다 무작위, 맵은 평원, 난이도는 보통으로 시작한다(선택은 저장하지 않는다).
const MENU_DEFAULTS = { races: { player: "random", enemy: "random" } as { player: EnemyRace; enemy: EnemyRace }, map: "plain" as MapChoice, difficulty: "normal" as StwDifficulty };

const THEME_KEY = STW_STORAGE_KEYS.theme;
const DEFAULT_THEME: ThemeId = "riso";
function readTheme(): ThemeId {
  try {
    const stored = window.localStorage.getItem(THEME_KEY) as ThemeId | null;
    if (stored && THEMES.some((theme) => theme.id === stored)) return stored;
  } catch {
    // 저장소를 쓸 수 없으면 기본 테마.
  }
  return DEFAULT_THEME;
}

/** 화면 테마 고르기: 실험실 화면에만 둔다(메인 메뉴·일시정지에서는 뺐다). */
function ThemePicker({ theme, onPick }: { theme: ThemeId; onPick: (theme: ThemeId) => void }) {
  return (
    <div className="stw-theme-pick">
      <h3 className="stw-section">화면 테마</h3>
      <div className="stw-segment" role="radiogroup" aria-label="화면 테마">
        {THEMES.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={theme === item.id} className={theme === item.id ? "active" : ""} onClick={() => onPick(item.id)}>
            {item.name}<small>{item.id === DEFAULT_THEME ? "기본" : item.note}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

type RaceInfo = {
  id: StwRaceId;
  name: string;
  worker: "probe" | "scv" | "drone";
  base: StwBuildingType;
  supply: StwBuildingType;
  buildVerb: string;
  trainVerb: string;
  mainProducer: StwProducerType;
  producers: StwProducerType[];
  builds: StwBuildChoice[];
  note: string;
};

function raceOf(game: StwState, side: "player" | "enemy" = "player") {
  return stwRace(game, side) as unknown as RaceInfo;
}

/** 메뉴의 종족별 소개와 진행 안내. */
const RACE_MENU: Record<StwRaceId, { howto: [string, string][] }> = {
  protoss: {
    howto: [
      ["경제", "프로브를 늘리고 파일런으로 인구를 확보하세요. 어시밀레이터를 지으면 가스가 들어옵니다."],
      ["테크", "게이트웨이를 늘리고, 코어로 드라군을, 아카이브로 하이템플러를 해금하세요."],
      ["생산 라인", "게이트웨이마다 소환할 유닛을 정하면 자원이 있는 한 계속 소환됩니다."],
      ["웨이브", "지도를 눌러 병력을 보내세요. 누른 곳까지 싸우며 가서 머물고, 뒤쪽은 후퇴, 적 본진을 누르면 부수러 갑니다."],
    ],
  },
  terran: {
    howto: [
      ["경제", "SCV를 늘리고 서플라이 디팟으로 인구를 확보하세요. 리파이너리를 지으면 가스가 들어옵니다."],
      ["테크", "배럭을 늘리고, 아카데미로 파이어뱃·메딕을, 머신 샵으로 시즈 탱크를 해금하세요."],
      ["생산 라인", "배럭과 팩토리마다 생산할 유닛을 정하면 자원이 있는 한 계속 생산됩니다."],
      ["웨이브", "지도를 눌러 병력을 보내세요. 스팀팩과 시즈 모드는 알아서 씁니다. 적 본진을 누르면 부수러 갑니다."],
    ],
  },
  zerg: {
    howto: [
      ["경제", "드론을 늘리고 오버로드로 인구를 확보하세요. 익스트랙터를 지으면 가스가 들어옵니다."],
      ["테크", "스포닝 풀로 저글링, 히드라리스크 덴으로 히드라를 열고, 레어 변태 뒤 럴커와 울트라리스크를 해금하세요."],
      ["생산 라인", "해처리마다 변태시킬 유닛을 정하세요. 해처리를 더 지으면 생산 라인이 늘어납니다."],
      ["웨이브", "지도를 눌러 병력을 보내세요. 럴커는 적이 오면 알아서 땅속에 숨습니다. 적 본진을 누르면 부수러 갑니다."],
    ],
  },
};

/** 지금 챙길 것: 쌓인 자원, 노는 생산 건물, 인구 막힘, 멈춘 일꾼 생산. 최대 둘. */
function statusAdvice(game: StwState): string[] {
  const side = game.sides.player;
  const race = STW_RACES[side.race as StwRaceId];
  const items: string[] = [];
  const supply = stwSupply(game, "player") as { used: number; cap: number };
  if (supply.used >= supply.cap && supply.cap < 200) items.push(`인구가 찼습니다(${supply.used}/${supply.cap}) · ${STW_BUILDINGS[race.supply as StwBuildingType].name} 필요`);
  const producers = game.buildings.filter((building) => building.side === "player" && stwDone(building) && (STW_PRODUCERS as string[]).includes(building.type));
  const idle = producers.filter((building) => !building.current && building.blocked === "정지").length;
  if (idle) items.push(`쉬는 생산 건물 ${idle}개 · 생산 탭에서 유닛을 고르세요`);
  if (side.minerals >= 400) items.push(`광물 ${Math.floor(side.minerals)} 쌓임 · 생산 건물을 늘리세요`);
  const bases = stwOwnBuildings(game, "player", race.base, { doneOnly: true }) as { queue: unknown[] }[];
  if (bases.length && bases.every((base) => !base.queue.length) && side.probes < bases.length * 20) items.push(`일꾼 생산이 멈춰 있습니다(${side.probes}기)`);
  return items.slice(0, 2);
}

/** "질럿 3 · 드라군 2"처럼 0이 아닌 유닛만 나열. */
function armyText(counts: Partial<Record<string, number>>) {
  const parts = ARMY_IDS.filter((type) => (counts[type] ?? 0) > 0).map((type) => `${STW_UNITS[type].name} ${counts[type]}`);
  return parts.length ? parts.join(" · ") : "없음";
}
const RESEARCH_IDS = Object.keys(STW_RESEARCH) as StwResearchId[];
/** 자동 출격: 0은 끔, 1은 생산되는 대로 즉시, 나머지는 집결지에 모인 전투 병력 수. */
const WAVE_SIZES = [0, 1, 3, 6, 10];
/** "본진 수비" 버튼이 쓰는 집결 위치(본진 앞). */
const homeY = (game: StwState) => mapOf(game).rallyPoints.find((point) => point.id === "main")!.y;

function readRecord(): BattleRecord {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(RECORD_KEY) ?? "null");
    if (parsed && typeof parsed.wins === "number" && typeof parsed.losses === "number") return { wins: parsed.wins, losses: parsed.losses, best: parsed.best ?? {} };
  } catch {
    // 저장소를 쓸 수 없어도 게임은 진행한다.
  }
  return { wins: 0, losses: 0, best: {} };
}

/** 최근 경기 기록(재현 코드 포함). 메인 화면의 "최근 경기"에 쓴다. */
type HistoryEntry = {
  id: string; at: number; result: "won" | "lost" | "draw"; time: number; difficulty: StwDifficulty; map: string;
  races: { player: StwRaceId; enemy: StwRaceId }; persona: string | null; build: string; replay?: unknown;
};
const HISTORY_KEY = STW_STORAGE_KEYS.history;

function readHistory(): HistoryEntry[] {
  try {
    return stwHistoryNormalize(JSON.parse(window.localStorage.getItem(HISTORY_KEY) ?? "[]")) as HistoryEntry[];
  } catch {
    return [];
  }
}

/** 기록을 저장한다. 저장소가 모자라면 오래된 경기의 재현 코드부터 덜어 내고 다시 해 본다(목록은 남고 다시 보기만 안 된다). */
function writeHistory(list: HistoryEntry[]) {
  let next = list;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    } catch {
      next = next.map((entry, index) => (index >= Math.max(1, next.length - 4 * (attempt + 1)) ? { ...entry, replay: undefined } : entry));
    }
  }
  return list;
}

function writeRecord(record: BattleRecord) {
  try {
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // 기록 저장 실패는 무시한다.
  }
}

/** 감독 경기의 승패(일반 전적과 따로 센다). */
type SuperviseRecord = { wins: number; losses: number };
function readSuperviseRecord(): SuperviseRecord {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STW_STORAGE_KEYS.supervise) ?? "null") as Partial<SuperviseRecord> | null;
    return { wins: Math.max(0, Math.floor(Number(parsed?.wins) || 0)), losses: Math.max(0, Math.floor(Number(parsed?.losses) || 0)) };
  } catch {
    return { wins: 0, losses: 0 };
  }
}
function writeSuperviseRecord(record: SuperviseRecord) {
  try {
    window.localStorage.setItem(STW_STORAGE_KEYS.supervise, JSON.stringify(record));
  } catch {
    // 저장소를 쓸 수 없으면 이번 화면에서만 센다.
  }
}

/** 진행 중인 경기 저장(이어하기). 경기가 끝나거나 새 경기를 시작하면 지운다. */
const TIPS_KEY = STW_STORAGE_KEYS.tipsSeen;

function readSeenTips(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(TIPS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function markTipSeen(id: string) {
  try {
    const seen = readSeenTips().filter((item) => item !== id);
    window.localStorage.setItem(TIPS_KEY, JSON.stringify([...seen, id].slice(-80)));
  } catch {
    /* 저장소를 못 써도 팁은 보인다. */
  }
}

/**
 * 게임 팁 한 줄: 안 본 팁부터 보여 주고, rotate(초)마다 다음 팁으로 바뀐다. 누르면 바로 다음 팁.
 * 화면 표시용이라 엔진·리플레이와 상관없다.
 */
function TipLine({ race, rotate, className }: { race: string; rotate?: number; className?: string }) {
  const build = (forRace: string) => ({ race: forRace, list: typeof window === "undefined" ? [] : stwTipQueue(forRace, readSeenTips()) });
  const [queue, setQueue] = useState(() => build(race));
  const [index, setIndex] = useState(0);
  // 종족을 바꾸면 그 종족 팁으로 다시 줄을 세운다(렌더 중 상태 맞추기).
  if (queue.race !== race) {
    setQueue(build(race));
    setIndex(0);
  }
  const tip = queue.list.length ? queue.list[index % queue.list.length] : null;
  useEffect(() => {
    if (tip) markTipSeen(tip.id);
  }, [tip]);
  useEffect(() => {
    if (!rotate || queue.list.length < 2) return undefined;
    const timer = window.setInterval(() => setIndex((value) => value + 1), rotate * 1000);
    return () => window.clearInterval(timer);
  }, [queue, rotate]);
  if (!tip) return null;
  return (
    <button type="button" className={`stw-tip ${className ?? ""}`} onClick={() => setIndex((value) => value + 1)} aria-label={`게임 팁: ${tip.text} (누르면 다음 팁)`}>
      <b>TIP</b>
      <span key={tip.id} aria-live="polite">{tip.text}</span>
    </button>
  );
}

const SAVE_KEY = STW_STORAGE_KEYS.save;
/** 자동 저장 간격(경기 시간, 초). */
const SAVE_EVERY = 5;

/** 저장된 경기와, 읽은 때 기준으로 몇 분 전에 저장했는지. */
type SavedBattle = { state: StwState; minutesAgo: number | null };

function readSave(): SavedBattle | null {
  try {
    const text = window.localStorage.getItem(SAVE_KEY);
    if (!text) return null;
    const state = stwRestore(text) as StwState | null;
    if (!state) {
      window.localStorage.removeItem(SAVE_KEY);
      return null;
    }
    const savedAt = (JSON.parse(text) as { savedAt?: number }).savedAt;
    return { state, minutesAgo: savedAt ? Math.max(0, Math.round((Date.now() - savedAt) / 60000)) : null };
  } catch {
    return null;
  }
}

function writeSave(state: StwState) {
  // 실험실·AI 대 AI 관전·오늘의 대전 경기는 저장하지 않는다(진짜 경기의 이어하기를 덮어쓰지 않게).
  if (state.status !== "playing" || state.lab || state.spectate || state.daily || state.supervise) return;
  try {
    const text = stwSerialize(state) as string;
    window.localStorage.setItem(SAVE_KEY, `${text.slice(0, -1)},"savedAt":${Date.now()}}`);
  } catch {
    // 저장소가 가득 찼거나 쓸 수 없으면 이어하기만 못 할 뿐 게임은 계속한다.
  }
}

function clearSave() {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // 무시한다.
  }
}

function cost(minerals: number, gas: number) {
  return gas ? `${minerals} · 가스 ${gas}` : `${minerals}`;
}

export function StardraftGame({ onExit }: { onExit: () => void }) {
  const [screen, setScreen] = useState<Screen>("menu");
  const [difficulty, setDifficulty] = useState<StwDifficulty>(MENU_DEFAULTS.difficulty);
  const [races, setRaces] = useState<{ player: EnemyRace; enemy: EnemyRace }>(MENU_DEFAULTS.races);
  const [mapChoice, setMapChoice] = useState<MapChoice>(MENU_DEFAULTS.map);
  const [theme, setTheme] = useState<ThemeId>(() => (typeof window === "undefined" ? DEFAULT_THEME : readTheme()));
  const [game, setGame] = useState<StwState | null>(null);
  const [, setFrame] = useState(0);
  /** 따라가기를 끈 동안 화면 밖 전선을 알리는 버튼("종류:방향"). 카메라(cameraRef)가 정하고 화면 갱신 때 옮겨 온다. */
  const [battleCue, setBattleCue] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [tab, setTab] = useState<Tab>("build");
  // 방어 건물을 지을 쪽(전방·후방). 경기 중 탭을 옮겨도 그대로 둔다.
  const [defenseSpot, setDefenseSpot] = useState<StwDefenseSpot>("front");
  const [toast, setToast] = useState<Toast | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [record, setRecord] = useState<BattleRecord>(() => (typeof window === "undefined" ? { wins: 0, losses: 0, best: {} } : readRecord()));
  const [superviseRecord, setSuperviseRecord] = useState<SuperviseRecord>(() => (typeof window === "undefined" ? { wins: 0, losses: 0 } : readSuperviseRecord()));
  const [confirmReset, setConfirmReset] = useState(false);
  const [renderer, setRenderer] = useState<"loading" | "ready" | "failed">("loading");
  // 경기 시계는 안내막과 같은 조건으로 돈다: "전장을 준비하고 있습니다"가 떠 있는 동안에는 시간과 AI를 멈춘다.
  // 예전에는 그래픽 엔진이 있는지만 봐서, 안내막이 남은 채 경기가 흘러갈 수 있었다(오늘의 대전 "다시 도전").
  const rendererRef = useRef(renderer);
  useEffect(() => {
    rendererRef.current = renderer;
  }, [renderer]);
  const [rendererAttempt, setRendererAttempt] = useState(0);
  const [icons, setIcons] = useState<Record<string, string>>({});
  const [labConfig, setLabConfig] = useState<LabConfig | null>(null);
  /** 관전 경기의 배속(×1~×16). 경기 중에 바꿀 수 있고, 다음 관전 경기에도 이어진다. 일반 경기에는 쓰지 않는다. */
  const [watchSpeed, setWatchSpeed] = useState<WatchSpeed>(1);
  const watchSpeedRef = useRef<WatchSpeed>(1);
  const pickWatchSpeed = (speed: WatchSpeed) => {
    watchSpeedRef.current = speed;
    setWatchSpeed(speed);
  };
  /** AI vs AI 설정 화면에서 마지막으로 시작한 설정(다시 들어오면 그대로 보인다). */
  const [watchConfig, setWatchConfig] = useState<WatchConfig | null>(null);
  const [saved, setSaved] = useState<SavedBattle | null>(() => (typeof window === "undefined" ? null : readSave()));
  /** 최근 경기 목록(메인 화면)과, 다시 보기 중인 경기의 재생기. */
  const [history, setHistory] = useState<HistoryEntry[]>(() => (typeof window === "undefined" ? [] : readHistory()));
  /** 오늘의 대전: 기록을 올린 결과(결과 화면에 보인다)와, 메인 화면 순위표를 다시 읽게 하는 번호. */
  const [dailySubmission, setDailySubmission] = useState<StwDailySubmission | null>(null);
  const [dailyRefresh, setDailyRefresh] = useState(0);
  const replayRef = useRef<{ player: { state: unknown; done: boolean; advance: (seconds: number) => number }; code: unknown } | null>(null);

  const gameRef = useRef<StwState | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const pixiRef = useRef<StwPixiRenderer | null>(null);
  const sizeRef = useRef({ width: 1, height: 1 });
  const viewRef = useRef<StwView>(stwViewport(1, 1, { zoom: 1, cx: 20, cy: 50 }));
  // 부대 고르기: 병력 탭의 부대 칩에서 유닛 종류를 고르면, 지도 탭이 그 종류만 옮긴다. 다른 탭으로 가면 풀린다.
  const [squadCount, setSquadCount] = useState<(typeof SQUAD_COUNTS)[number]>(0);
  const [selected, setSelected] = useState<string[]>([]);
  const selectedRef = useRef<string[]>([]);
  // follow: 전선 따라가기(공격 병력 선두나 집결지를 화면 가운데로). 지도를 끌거나 벌리면 멈추고, 마지막으로 만진 뒤 8초가 지나면 다시 따라간다.
  // follow: 전선 따라가기. 경기마다 켠 채로 시작하고, 지도를 직접 옮기거나 확대하면 그 경기에서는 꺼진다.
  // fightY·fightUntil: 마지막으로 본 교전 높이와 그 높이를 붙잡아 둘 경기 시각(교전이 잠깐 끊겨도 화면이 튀지 않게).
  // focusY: 지금 볼 만한 전선의 높이(없으면 null). glide: "전선 보기"를 눌러 한 번 옮겨 가는 중인 목표 높이.
  // cue: 따라가기를 끈 동안 화면 밖에서 전선이 생겼을 때 띄울 버튼("fight:up" 같은 종류:방향). cueY: 그 버튼이 가리키는 높이.
  const cameraRef = useRef({ zoom: 1, cx: 20, cy: 94, ready: false, follow: true, fightY: 0, fightUntil: -1, focusY: null as number | null, glide: null as number | null, cue: null as string | null, cueY: 0 });
  const pausedRef = useRef(false);
  const recordedRef = useRef(false);
  const savedAtRef = useRef(0);

  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<{ moved: boolean; pinch: boolean; x: number; y: number; cx: number; cy: number; zoom: number; distance: number; anchor: { x: number; y: number } } | null>(null);

  useEffect(() => {
    if ((paused || confirmExit) && gameRef.current) writeSave(gameRef.current);
  }, [confirmExit, paused]);

  useEffect(() => {
    preloadStwPixiRenderer().catch(() => {
      // 실제 전투 화면의 초기화 단계에서 오류와 재시도를 처리한다.
    });
  }, []);

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  useEffect(() => {
    pausedRef.current = paused || confirmExit;
  }, [confirmExit, paused]);

  const refresh = useCallback(() => setFrame((value) => value + 1), []);
  const showToast = useCallback((text: string, tone: Toast["tone"] = "warn") => setToast({ id: Date.now(), text, tone }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  /** 스타드래프트 메인 화면(전투 설정)으로: 진행 중이면 저장하고, 이어하기 카드를 새로 읽는다. */
  const goMenu = () => {
    if (gameRef.current) writeSave(gameRef.current);
    setSaved(readSave());
    setScreen("menu");
  };

  const enterBattle = (next: StwState, { resumed = false, replay = null as typeof replayRef.current } = {}) => {
    replayRef.current = replay;
    setDailySubmission(null);
    gameRef.current = next;
    setGame(next);
    savedAtRef.current = next.time;
    recordedRef.current = false;
    // 카메라는 경기마다 처음부터: 따라가기를 다시 켜고, 지난 경기의 교전 기억을 지운다
    // (지우지 않으면 새 경기 시각이 지난 경기의 fightUntil보다 작은 동안 지난 경기의 교전 자리로 화면이 끌려간다).
    Object.assign(cameraRef.current, { ready: false, follow: true, fightY: 0, fightUntil: -1, focusY: null, glide: null, cue: null });
    setBattleCue(null);
    // 그래픽 엔진이 이미 있으면(전투 화면 안에서 새 경기를 열 때: 오늘의 대전 "다시 도전") 안내막을 다시 띄우지 않는다.
    // 엔진을 만드는 effect는 화면이 바뀔 때만 돌아서, 띄우면 "준비 완료"로 돌아갈 길이 없어 안내막이 지도를 가린 채 경기가 흘렀다.
    if (!pixiRef.current) setRenderer("loading");
    setTab("build");
    setSelected([]);
    // 이어할 때는 상황을 살필 수 있게 일시정지로 시작한다.
    setPaused(resumed);
    setConfirmExit(false);
    setScreen("play");
  };

  const resumeBattle = () => {
    const save = readSave();
    if (!save) {
      setSaved(null);
      showToast("저장된 전투를 불러올 수 없습니다");
      return;
    }
    enterBattle(save.state, { resumed: true });
  };

  const discardSave = () => {
    clearSave();
    setSaved(null);
  };

  const startLab = (config: LabConfig) => {
    setLabConfig(config);
    try {
      window.localStorage.setItem(LAB_KEY, JSON.stringify(config));
    } catch {
      // 무시한다.
    }
    const next = stwCreateScenario({ ...config, difficulty, seed: Math.floor(Math.random() * 2 ** 31) }) as unknown as StwState;
    enterBattle(next);
  };

  // 감독 경기: 내 진영도 AI가 운영한다(전략은 무작위로 시작, 경기 중 감독 패널에서 바꾼다). 진행 중이던 내 경기의 저장은 건드리지 않는다.
  const startSupervise = () => {
    const enemy = races.enemy === "random" ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : races.enemy;
    const player = races.player === "random" ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : races.player;
    const map = mapChoice === "random" ? MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)] : mapChoice;
    const next = createStardraftGame({ difficulty, seed: Math.floor(Math.random() * 2 ** 31), aiSides: ["player", "enemy"], supervise: true, races: { player, enemy }, hiddenEnemyRace: races.enemy === "random", map } as never) as unknown as StwState;
    enterBattle(next);
  };

  const startBattle = () => {
    const enemy = races.enemy === "random" ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : races.enemy;
    // 엔진 쪽 매개변수는 JS라 기본값(null)으로 타입이 잡힌다.
    const learned = ((STW_DIFFICULTIES[difficulty] as { master?: boolean }).master ? stwLearnSnapshot(readLearning()) : null) as never;
    const player = races.player === "random" ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : races.player;
    const map = mapChoice === "random" ? MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)] : mapChoice;
    const next = createStardraftGame({ difficulty, seed: Math.floor(Math.random() * 2 ** 31), races: { player, enemy }, hiddenEnemyRace: races.enemy === "random", learned, map }) as unknown as StwState;
    clearSave();
    enterBattle(next);
  };

  // AI vs AI: 양쪽 모두 AI가 처음부터 운영한다. 사람은 관전만 하고 전장 전체가 보인다.
  // 규칙은 일반 경기와 같다(인구·시야·자원 그대로). 진행 중이던 내 경기의 저장은 건드리지 않는다.
  // AI는 사람 상대의 "어려움"과 같은 판단 속도로 둔다(양쪽이 AI라 수입·생산 보정은 어느 쪽에도 없다).
  // 전략 선택 모드: 고른 전략(없으면 무작위)으로 시작한다. 정찰 대응 모드: 무작위 전략으로 시작해 정찰로 읽은 상대 전략에 맞대응한다.
  const openWatch = () => {
    // 메인 화면에서 종족을 골라 두었으면 그 종족으로 맞춘다(전략은 종족이 바뀐 쪽만 비운다).
    const base = watchConfig ?? { ...DEFAULT_WATCH, map: mapChoice };
    const next = { ...base, races: { ...base.races }, personas: { ...base.personas } };
    for (const side of ["player", "enemy"] as const) {
      if (races[side] === "random" || races[side] === next.races[side]) continue;
      next.races[side] = races[side];
      next.personas[side] = null;
    }
    setWatchConfig(next);
    setScreen("watch");
  };
  const startWatch = (config: WatchConfig) => {
    setWatchConfig(config);
    const side = (id: "player" | "enemy") => {
      const race = config.races[id] === "random" ? RACE_IDS[Math.floor(Math.random() * RACE_IDS.length)] : config.races[id];
      return { race, persona: config.mode === "pick" && config.races[id] !== "random" ? config.personas[id] : null };
    };
    const player = side("player");
    const enemy = side("enemy");
    const map = config.map === "random" ? MAP_IDS[Math.floor(Math.random() * MAP_IDS.length)] : config.map;
    const personas = { ...(player.persona ? { player: player.persona } : {}), ...(enemy.persona ? { enemy: enemy.persona } : {}) };
    const next = createStardraftGame({ difficulty: "hard", seed: Math.floor(Math.random() * 2 ** 31), aiSides: ["player", "enemy"], races: { player: player.race, enemy: enemy.race }, personas, map, spectate: true, scoutReact: config.mode === "react" }) as unknown as StwState;
    enterBattle(next);
  };
  // 오늘의 대전: 날짜와 내 종족으로 정해진 조건(상대 종족·맵·상대 전략·시드·난이도)으로 경기를 연다. 상대 종족은 정찰하기 전까지 가려 둔다.
  // 하던 일반 경기의 저장은 건드리지 않는다.
  const startDaily = (challenge: StwDailyChallenge) => {
    const next = createStardraftGame(stwDailySetup(challenge) as never) as unknown as StwState;
    next.daily = { date: challenge.date, race: challenge.races.player };
    enterBattle(next);
  };
  /** 오늘의 대전 기록 올리기(이긴 경기만). 실패하면 결과 화면에서 다시 보낼 수 있다. */
  const sendDaily = (target: StwState) => {
    const elapsedTicks = Math.round(target.time * 10);
    setDailySubmission({ status: "sending", elapsedTicks });
    submitStwDaily(target, STW_BUILD).then((result) => {
      if (gameRef.current !== target) return;
      setDailySubmission(result);
      if (result?.status === "saved") setDailyRefresh((value) => value + 1);
    });
  };
  // 다시 보기: 최근 경기의 재현 코드로 그 경기를 처음부터 다시 돌려 관전 화면(전체 시야, 배속, 조작 없음)으로 보여 준다.
  // 게임 판이 바뀌어 코드를 돌릴 수 없으면 알리고 그만둔다.
  const startReplay = (entry: HistoryEntry) => {
    try {
      const player = stwReplayPlayer(entry.replay) as { state: unknown; done: boolean; advance: (seconds: number) => number };
      const next = player.state as StwState;
      next.spectate = true;
      next.replayView = { result: entry.result, at: entry.at, sameBuild: entry.build === STW_BUILD };
      enterBattle(next, { replay: { player, code: entry.replay } });
    } catch {
      showToast("이 경기는 다시 볼 수 없습니다");
    }
  };
  /** 다시 보기에서 나갈 때: 메인 화면으로 돌아간다. */
  const leaveReplay = () => {
    gameRef.current = null;
    replayRef.current = null;
    setConfirmExit(false);
    setSaved(readSave());
    setScreen("menu");
  };
  /** 관전 경기에서 나갈 때: AI vs AI 설정 화면으로 돌아간다. */
  const leaveWatch = () => {
    gameRef.current = null;
    setConfirmExit(false);
    setScreen("watch");
  };

  const draw = useCallback((clock: number) => {
    const current = gameRef.current;
    const pixi = pixiRef.current;
    if (!current || !pixi) return;
    const camera = cameraRef.current;
    const { width, height } = sizeRef.current;
    if (!camera.ready && width > 1) {
      camera.zoom = width < 700 ? stwFillZoom(width, height) : 1.2;
      camera.cx = 20;
      // 기본 구도: 지도 맨 아래(아군 본진 광물 줄까지 다 보이게). 뷰포트가 지도 끝에 맞춰 자른다.
      camera.cy = STW_LANE_LENGTH;
      camera.ready = true;
    }
    // 볼 만한 전선: 출격 병력이 있으면 그 선두(6칸 뒤를 가운데로), 없으면 교전이 벌어진 곳(집결지·앞마당 수비, 따로 둔 부대, 드랍).
    // 교전 높이는 4초 동안 붙잡아 둔다(교전이 잠깐 끊겨도 화면이 튀지 않게).
    const live = stwBattleFocus(current, "player") as { kind: "attack" | "fight"; y: number } | null;
    if (live?.kind === "fight") {
      camera.fightY = live.y;
      camera.fightUntil = current.time + 4;
    }
    const focusY = live?.kind === "attack" ? live.y + 6 : current.time <= camera.fightUntil ? camera.fightY : null;
    camera.focusY = focusY;
    // 전선 따라가기: 전선이 있으면 그곳을, 없으면 기본 구도(지도 맨 아래, 아군 광물 줄까지 다 보이게)를 화면 가운데로.
    // 지도를 직접 옮기거나 확대하면 그 경기에서는 따라가지 않는다. 예전에는 8초 뒤 다시 따라가서, 본진을 보며 건설·생산을 누르는 중에도
    // 앞에 세워 둔 병력이 무언가를 노릴 때마다 화면이 적 쪽으로 끌려갔다. 이제는 "전선 보기"를 눌렀을 때만 한 번 옮겨 간다(glide).
    const aim = camera.follow ? focusY ?? STW_LANE_LENGTH : camera.glide;
    if (aim !== null) {
      // 목표를 뷰포트 한계(지도 양 끝)에 맞춰 잘라, 끝에 닿으면 바로 멈춘다.
      const target = stwViewport(width, height, { ...camera, cy: aim }).cy;
      camera.cy += (target - camera.cy) * (camera.follow ? 0.06 : 0.14);
      if (Math.abs(target - camera.cy) < 0.02) {
        camera.cy = target;
        camera.glide = null;
      }
    }
    const view = stwViewport(width, height, camera) as StwView;
    camera.zoom = view.zoom;
    camera.cx = view.cx;
    camera.cy = view.cy;
    viewRef.current = view;
    // 따라가기를 끈 동안 전선이 화면 밖(가장자리 3칸 안쪽 포함)에 있으면 "전선 보기" 버튼을 띄운다.
    const reach = focusY === null ? 0 : Math.abs(stwViewport(width, height, { ...camera, cy: focusY }).cy - view.cy);
    camera.cue = !camera.follow && camera.glide === null && focusY !== null && reach > 1 && Math.abs(focusY - view.cy) > height / view.scale / 2 - 3
      ? `${live?.kind === "attack" ? "attack" : "fight"}:${focusY < view.cy ? "up" : "down"}`
      : null;
    if (camera.cue && focusY !== null) camera.cueY = focusY;
    pixi.render(current, view, { clock, timeScale: pausedRef.current ? 0 : current.spectate ? watchSpeedRef.current : 1, rally: current.sides.player.rally, selected: selectedRef.current });
  }, []);

  useEffect(() => {
    if (screen !== "play") return;
    const surface = surfaceRef.current;
    if (!surface) return;
    let cancelled = false;
    let created: StwPixiRenderer | null = null;
    let iconTimer = 0;
    const resize = () => {
      const rect = surface.getBoundingClientRect();
      sizeRef.current = { width: rect.width, height: rect.height };
      pixiRef.current?.resize(rect.width, rect.height);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    createStwPixiRenderer(surface, sizeRef.current.width, sizeRef.current.height)
      .then((pixi) => {
        if (cancelled) {
          pixi.destroy();
          return;
        }
        created = pixi;
        pixiRef.current = pixi;
        resize();
        draw(performance.now() / 1000);
        setRenderer("ready");
        // 텍스처 아이콘 추출은 동기 작업이라 첫 지도 표시를 막지 않도록 다음 화면이 그려진 뒤 처리한다.
        iconTimer = window.setTimeout(() => {
          if (cancelled) return;
          try {
            setIcons(pixi.exportIcons());
          } catch (error) {
            // 아이콘을 못 뽑으면 글자 칩으로 보여 준다.
            console.error("stardraft icons", error);
          }
        }, 50);
      })
      .catch(() => {
        if (!cancelled) setRenderer("failed");
      });
    return () => {
      cancelled = true;
      window.clearTimeout(iconTimer);
      observer.disconnect();
      pixiRef.current = null;
      created?.destroy();
      setRenderer("loading");
    };
  }, [draw, rendererAttempt, screen]);

  useEffect(() => {
    if (screen !== "play") return;
    let frame = 0;
    let last = performance.now();
    let uiTimer = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      const current = gameRef.current;
      // 동적 Pixi 청크와 WebGL 지도가 준비되고 안내막이 걷히기 전에는 전투 시간과 AI를 진행하지 않는다.
      if (current && pixiRef.current && rendererRef.current === "ready" && !pausedRef.current && current.status === "playing") {
        // 관전 경기는 고른 배속만큼 더 돌린다(엔진은 한 번에 1초까지만 받으므로 1초씩 끊어 넘긴다).
        // 기기가 느려 한 프레임의 계산이 40ms를 넘기면 거기서 멈춰 화면이 굳지 않게 한다(그만큼 배속이 덜 나온다).
        let left = dt * (current.spectate ? watchSpeedRef.current : 1);
        const budgetEnd = performance.now() + 40;
        while (left > 1e-6 && current.status === "playing") {
          const slice = Math.min(left, 1);
          // 다시 보기는 재생기가 사람 명령을 제 틱에 넣으며 돌린다.
          if (replayRef.current) replayRef.current.player.advance(slice);
          else advanceStardraft(current, slice, stwAiThink);
          left -= slice;
          if (performance.now() > budgetEnd) break;
        }
        if (current.time - savedAtRef.current >= SAVE_EVERY) {
          savedAtRef.current = current.time;
          writeSave(current);
        }
      }
      draw(now / 1000);
      uiTimer += dt;
      if (uiTimer >= 0.25) {
        uiTimer = 0;
        setFrame((value) => value + 1);
        setBattleCue(cameraRef.current.cue);
      }
      frame = window.requestAnimationFrame(loop);
    };
    frame = window.requestAnimationFrame(loop);
    const saveNow = () => {
      if (gameRef.current) writeSave(gameRef.current);
    };
    const hide = () => {
      if (!document.hidden) return;
      setPaused(true);
      saveNow();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", saveNow);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", saveNow);
      // 전투 화면을 떠날 때(메뉴·게임 목록) 마지막 상태를 남긴다.
      saveNow();
    };
  }, [draw, screen]);

  const finished = screen === "play" && game?.status === "over";
  // 지도를 준비하는 동안(안내막이 떠 있는 동안) 조작을 잠근다. 안내막을 띄우는 것과 같은 상태(renderer)에서 렌더할 때 바로 셈하므로,
  // 안내막이 걷히는 바로 그 렌더에서 잠금도 풀린다(따로 둔 타이머·ref가 없어 지도가 보이는데 잠겨 있는 틈이 생기지 않는다).
  // inert는 터치뿐 아니라 키보드 이동·화면 낭독기도 막는다. 일시정지·나가기는 로딩 중에도 쓸 수 있게 잠그지 않는다.
  // 그래픽을 초기화하지 못한 경우("failed")는 잠그지 않는다(지도 다시 불러오기 버튼을 누를 수 있어야 하고, 시계는 엔진이 없어 멈춰 있다).
  const locked = renderer === "loading";

  useEffect(() => {
    // 실험실·AI 대 AI 관전 경기는 전적에 넣지 않는다.
    if (!finished || !game || recordedRef.current || game.lab || game.spectate) return;
    recordedRef.current = true;
    // 감독 경기는 일반 전적·학습 자료·최근 경기에 넣지 않고 감독전 승패만 따로 센다.
    if (game.supervise) {
      const current = readSuperviseRecord();
      const next = { wins: current.wins + (game.winner === "player" ? 1 : 0), losses: current.losses + (game.winner === "enemy" ? 1 : 0) };
      writeSuperviseRecord(next);
      setSuperviseRecord(next);
      return;
    }
    // 오늘의 대전은 전적·학습 자료·최근 경기·이어하기 저장과 따로 다룬다: 이기면 순위표에 올리기만 한다.
    if (game.daily) {
      if (game.winner === "player") sendDaily(game);
      return;
    }
    clearSave();
    const won = game.winner === "player";
    const lost = game.winner === "enemy";
    const current = readRecord();
    const best = { ...current.best };
    if (won && (!best[game.difficulty] || game.time < (best[game.difficulty] ?? Infinity))) best[game.difficulty] = Math.round(game.time);
    // 무승부는 전적에 넣지 않는다.
    const next = { wins: current.wins + (won ? 1 : 0), losses: current.losses + (lost ? 1 : 0), best };
    writeRecord(next);
    setRecord(next);
    // 최상급 AI용 분석: 어떤 난이도든 사람 대 AI 경기의 승패와 사람의 운영을 쌓는다.
    writeLearning(stwLearnAdd(readLearning(), game));
    // 최근 경기: 결과와 재현 코드를 남겨 메인 화면에서 다시 볼 수 있게 한다.
    const entry = stwHistoryEntry(game, { build: STW_BUILD, at: Date.now() }) as HistoryEntry | null;
    if (entry) setHistory(writeHistory(stwHistoryAdd(readHistory(), entry) as HistoryEntry[]));
  }, [finished, game]);

  const issue = (command: StwCommand, success?: string) => {
    // AI 대 AI 관전 경기에서는 사람의 명령을 어떤 경로로도 넣지 않는다(양쪽 모두 AI만 조종한다).
    if (!game || game.spectate) return;
    const result = stwIssue(game, "player", command) as StwCheck;
    if (!result.ok) showToast(result.reason ?? "지금은 할 수 없습니다");
    else if (success) showToast(success, "good");
    // 부대 명령 말고 다른 조작(건설·생산·연구·정찰·본대 출격 등)을 하면 그 부대 지휘는 끝난 것으로 보고 고른 부대를 푼다.
    if (result.ok && !SQUAD_KEEP_COMMANDS.has(command.type)) setSelected([]);
    refresh();
  };

  // 정찰 버튼 오터치 막기: 같은 정찰 버튼을 연달아 누른 경우(0.6초)는 한 번만 보낸다.
  const lastScoutTapRef = useRef<{ target: string; at: number }>({ target: "", at: 0 });
  // 시각은 이벤트의 timeStamp(같은 기준의 밀리초)로 잰다.
  const sendMapScout = (target: "main" | "resources", now: number) => {
    const last = lastScoutTapRef.current;
    lastScoutTapRef.current = { target, at: now };
    if (last.target === target && now - last.at < 600) {
      showToast("연달아 눌려 한 번만 보냈어요. 더 보내려면 천천히 누르세요.");
      return;
    }
    issue({ type: "scout", target });
  };
  const recallMapScout = (target: "main" | "resources") => issue({ type: "scoutRecall", target }, "정찰 일꾼 1기를 되돌립니다.");

  /* ───────── 지도 조작 ───────── */

  const localPoint = (event: { clientX: number; clientY: number; currentTarget: Element }) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const beginGesture = () => {
    const points = [...pointersRef.current.values()];
    const camera = cameraRef.current;
    const mid = points.length >= 2 ? { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 } : points[0];
    gestureRef.current = {
      moved: points.length >= 2 || Boolean(gestureRef.current?.moved),
      pinch: points.length >= 2 || Boolean(gestureRef.current?.pinch),
      x: mid.x,
      y: mid.y,
      cx: camera.cx,
      cy: camera.cy,
      zoom: camera.zoom,
      distance: points.length >= 2 ? Math.max(1, Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)) : 1,
      anchor: stwScreenToMap(viewRef.current, mid.x, mid.y),
    };
  };

  const zoomAround = (point: { x: number; y: number }, anchor: { x: number; y: number }, zoom: number) => {
    const camera = cameraRef.current;
    const { width, height } = sizeRef.current;
    camera.zoom = Math.min(STW_MAX_ZOOM, Math.max(1, zoom));
    const scale = stwFitScale(width, height) * camera.zoom;
    camera.cx = anchor.x - (point.x - width / 2) / scale;
    camera.cy = anchor.y - (point.y - height / 2) / scale;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointersRef.current.set(event.pointerId, localPoint(event));
    if (pointersRef.current.size === 1) gestureRef.current = null;
    beginGesture();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, localPoint(event));
    const gesture = gestureRef.current;
    if (!gesture) return;
    const points = [...pointersRef.current.values()];
    if (points.length >= 2) {
      const mid = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
      const distance = Math.max(1, Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y));
      zoomAround(mid, gesture.anchor, gesture.zoom * (distance / gesture.distance));
      cameraRef.current.follow = false;
      cameraRef.current.glide = null;
      return;
    }
    const dx = points[0].x - gesture.x;
    const dy = points[0].y - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 8) return;
    gesture.moved = true;
    cameraRef.current.follow = false;
    cameraRef.current.glide = null;
    const scale = viewRef.current.scale;
    cameraRef.current.cx = gesture.cx - dx / scale;
    cameraRef.current.cy = gesture.cy - dy / scale;
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    const point = localPoint(event);
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size > 0) {
      beginGesture();
      return;
    }
    gestureRef.current = null;
    // 끌거나 벌리지 않고 톡 눌렀으면 그 자리로 병력을 보낸다.
    // 관전 경기에서는 지도를 눌러도 병력이 움직이지 않는다(끌기·확대만 된다).
    if (!gesture || gesture.moved || gesture.pinch || event.type === "pointercancel" || finished || game?.spectate || game?.supervise) return;
    if (Math.hypot(point.x - gesture.x, point.y - gesture.y) > 10) return;
    const target = stwScreenToMap(viewRef.current, point.x, point.y);
    // 고른 부대가 있으면 그 부대만 옮기고(선택은 그대로 둬 이어서 지휘), 없으면 본대 전체를 옮긴다.
    // 고른 부대는 건설·생산 같은 다른 조작을 하거나(issue) 병력 탭을 떠나면 풀린다.
    const live = selected.filter((type) => squadCounts.has(type));
    if (live.length) issue({ type: "squadMove", units: live, y: target.y, ...(squadCount ? { count: squadCount } : {}) });
    else {
      if (selected.length) setSelected([]);
      // 고른 부대가 없으면 따로 둔 부대까지 모두 본대로 합쳐 옮긴다(전체 병력이 기본).
      issue({ type: "move", y: target.y, merge: true });
    }
  };

  /** "전선 보기": 지금 전선으로 화면을 한 번 옮긴다(따라가기는 꺼진 채로 둔다). */
  const showBattle = () => {
    const camera = cameraRef.current;
    // 버튼이 뜬 뒤 누르기 직전에 교전이 끝났어도, 버튼이 가리키던 곳으로 간다.
    camera.glide = camera.focusY ?? camera.cueY;
    camera.cue = null;
    setBattleCue(null);
  };

  const onWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const point = localPoint(event);
    zoomAround(point, stwScreenToMap(viewRef.current, point.x, point.y), cameraRef.current.zoom * Math.exp(-event.deltaY * 0.0015));
    cameraRef.current.follow = false;
    cameraRef.current.glide = null;
  };

  const pickRace = (next: Partial<{ player: EnemyRace; enemy: EnemyRace }>) => setRaces((current) => ({ ...current, ...next }));

  const pickTheme = (next: ThemeId) => {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // 선택 저장 실패는 무시한다.
    }
  };

  const pickDifficulty = (next: StwDifficulty) => setDifficulty(next);
  const pickMap = (next: MapChoice) => setMapChoice(next);

  // 경기 기록 초기화: 전적과 난이도별 최단 승리를 지운다. 한 번 더 눌러야 지워진다.
  const resetRecord = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    const empty: BattleRecord = { wins: 0, losses: 0, best: {} };
    writeRecord(empty);
    setRecord(empty);
    setHistory(writeHistory([]));
    setConfirmReset(false);
  };

  const requestExit = () => {
    if (screen === "play" && game?.status === "playing") {
      setConfirmExit(true);
      return;
    }
    // 경기가 끝난 뒤 ←는 게임 목록이 아니라 스타드래프트 메인 화면(실험 경기면 실험실)으로 간다. 게임 목록은 메인의 ←로 나간다.
    if (screen === "play" && game) {
      if (game.lab) setScreen("lab");
      else if (game.replayView) leaveReplay();
      else if (game.spectate) leaveWatch();
      else goMenu();
      return;
    }
    onExit();
  };

  /* ───────── 메뉴 ───────── */

  if (screen === "lab") {
    return <LabScreen initial={labConfig ?? readLab()} onStart={startLab} onBack={() => setScreen("menu")} theme={theme} themePicker={<ThemePicker theme={theme} onPick={pickTheme} />} />;
  }

  if (screen === "watch") {
    return <WatchScreen initial={watchConfig ?? DEFAULT_WATCH} onStart={startWatch} onBack={() => setScreen("menu")} theme={theme} />;
  }

  if (screen === "menu" || !game) {
    return (
      <main className="stw-shell stw-menu-shell" data-game-menu="true" {...themeProps(theme, races.player === "random" ? undefined : races.player)}>
        <ThemeFonts theme={theme} />
        <header className="stw-topbar">
          <button type="button" onClick={onExit} aria-label="게임 목록으로">←</button>
          <div><span className="stw-brand">paperoid</span><strong>스타드래프트</strong></div>
          <GameObjectiveGuide gameId="stardraft" inline />
        </header>
        <section className="stw-menu">
          <div className="stw-menu-hero">
            <small>BUILD · TECH · WAVE</small>
            <h1>간단한 조작. 명작의 즐거움.</h1>
            <p>무엇을 짓고 연구할지, 언제 진격할지 정하세요.</p>
            <TipLine race={races.player} rotate={9} className="stw-tip-menu" />
          </div>
          {saved ? <ResumeCard saved={saved} onResume={resumeBattle} onDiscard={discardSave} /> : null}
          <DailyCard onStart={startDaily} refresh={dailyRefresh} />
          <div className="stw-race-pick">
            <h3 className="stw-section">내 종족</h3>
            <div className="stw-segment" role="radiogroup" aria-label="내 종족">
              {ENEMY_RACE_IDS.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={races.player === id} className={races.player === id ? "active" : ""} onClick={() => pickRace({ player: id })}>{id === "random" ? "무작위" : STW_RACES[id].name}</button>
              ))}
            </div>
            <p className="stw-hint">{races.player === "random" ? "전투를 시작할 때 프로토스·테란·저그 중 하나로 정해집니다." : STW_RACES[races.player].note}</p>
            <h3 className="stw-section">상대 종족</h3>
            <div className="stw-segment" role="radiogroup" aria-label="상대 종족">
              {ENEMY_RACE_IDS.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={races.enemy === id} className={races.enemy === id ? "active" : ""} onClick={() => pickRace({ enemy: id })}>{id === "random" ? "무작위" : STW_RACES[id].name}</button>
              ))}
            </div>
            <h3 className="stw-section">맵</h3>
            <div className="stw-segment" role="radiogroup" aria-label="맵">
              {MAP_CHOICES.map((id) => (
                <button key={id} type="button" role="radio" aria-checked={mapChoice === id} className={mapChoice === id ? "active" : ""} onClick={() => pickMap(id)}>{id === "random" ? "무작위" : STW_MAPS[id].name}</button>
              ))}
            </div>
            <p className="stw-hint">{mapChoice === "random" ? "전투를 시작할 때 맵 하나가 정해집니다." : STW_MAPS[mapChoice].note}</p>
          </div>
          <div className="stw-difficulty" role="radiogroup" aria-label="난이도">
            {DIFFICULTY_IDS.map((id) => {
              const item = STW_DIFFICULTIES[id];
              return (
                <button key={id} type="button" role="radio" aria-checked={difficulty === id} className={difficulty === id ? "active" : ""} onClick={() => pickDifficulty(id)}>
                  <b>{item.name}</b>
                  <span>{item.note}</span>
                  {record.best[id] ? <em>최단 승리 {stwClock(record.best[id] ?? 0)}</em> : null}
                </button>
              );
            })}
          </div>
          <ol className="stw-howto">
            {(races.player === "random" ? [] : RACE_MENU[races.player].howto).map(([title, body]) => <li key={title}><b>{title}</b><span>{body}</span></li>)}
          </ol>
          <button type="button" className="stw-start" onClick={startBattle}>전투 시작</button>
          <button type="button" className="stw-secondary stw-supervise-entry" onClick={startSupervise}>
            감독 모드로 시작<small>AI가 내 진영을 지휘하고, 나는 전략·주력 구성·운영 성향과 공격·수비 지시를 내립니다{superviseRecord.wins + superviseRecord.losses ? ` · 감독전 ${superviseRecord.wins}승 ${superviseRecord.losses}패` : ""}</small>
          </button>
          <div className="stw-entry-row">
            <button type="button" className="stw-secondary stw-lab-entry" onClick={() => setScreen("lab")}>실험실<small>병력·연구·시각을 정해 교전 시험</small></button>
            <button type="button" className="stw-secondary stw-lab-entry" onClick={openWatch}>AI vs AI<small>AI끼리 처음부터 대결 · 관전</small></button>
          </div>
          <HistoryList history={history} onReplay={startReplay} />
          <div className="stw-record-line">
            <span>전적 {record.wins}승 {record.losses}패</span>
            {confirmReset ? (
              <>
                <button type="button" className="stw-record-reset danger" onClick={resetRecord}>지우기</button>
                <button type="button" className="stw-record-reset" onClick={() => setConfirmReset(false)}>취소</button>
              </>
            ) : (
              <button type="button" className="stw-record-reset" disabled={!record.wins && !record.losses && !Object.keys(record.best).length && !history.length} onClick={resetRecord}>경기 기록 초기화</button>
            )}
          </div>
          {confirmReset ? <p className="stw-hint stw-record-confirm">전적, 난이도별 최단 승리 기록, 최근 경기 목록을 지웁니다.</p> : null}
        </section>
      </main>
    );
  }

  /* ───────── 전투 ───────── */

  const side = game.sides.player;
  const supply = stwSupply(game, "player") as { used: number; cap: number };
  const income = stwIncome(game, "player") as { minerals: number; gas: number };
  const army = stwArmy(game, "player");
  // 지도 위에는 위험 알림 한 줄만(6초), 나머지 기록은 지도 아래 상태 줄에 최신 하나만(5초) 보인다. 없으면 정찰 정보.
  // AI 대 AI 관전: 조작 버튼을 모두 빼고 양쪽 현황을 보여 준다. 기록은 양쪽 것을 진영 이름을 붙여 보인다.
  const spectating = Boolean(game.spectate);
  const replaying = Boolean(game.replayView);
  const playerLog = game.log.filter((entry) => spectating || entry.side === "player");
  const logText = (entry: { side: string; text: string }) => (spectating ? `${watchLabel(game, entry.side === "enemy" ? "enemy" : "player")} · ${entry.text}` : entry.text);
  const watchLog = spectating ? [...playerLog].reverse().find((entry) => game.time - entry.time < 5 * watchSpeed) ?? null : null;
  const mapAlert = [...playerLog].reverse().find((entry) => entry.tone === "danger" && game.time - entry.time < 6) ?? null;
  // 지도 위 알림 한 줄: 위험(6초)이 먼저, 없으면 완성·정찰 성공·경고 같은 소식(5초). 내가 내린 명령의 되풀이(order)는 띄우지 않는다.
  // 소식(완성·정찰 성공·경고, 5초)과 지금 챙길 것: 지도를 가리지 않게 맨 위 일시정지 버튼 옆에 작은 글씨 두 줄로 보인다. 위험 알림만 지도 위에 띄운다.
  const mapNote = [...playerLog].reverse().find((entry) => (entry.tone === "good" || entry.tone === "warn") && game.time - entry.time < 5) ?? null;
  // 지금 챙길 것(인구·노는 생산 건물·쌓인 광물·일꾼 생산) 하나: 지도 왼쪽 위에 작게 띄운다.
  const advice = statusAdvice(game)[0] ?? null;
  const mapScout = stwScoutCheck(game, "player") as StwCheck;
  // 부대 칩: 지금 가진 전투 유닛 종류와 수, 따로 둔 부대면 그 자리.
  // 침투 중인 유닛도 칩에 넣는다(부대 명령으로 침투를 멈추고 옮기거나 물릴 수 있게). 칩에 "침투" 표시.
  const squadCounts = new Map<string, number>();
  const walkOpIds = new Set((game.ops ?? []).filter((op) => op.side === "player" && op.kind === "walk").map((op) => op.id));
  const walkingTypes = new Set<string>();
  for (const unit of game.units) {
    const def = STW_UNITS[unit.type as keyof typeof STW_UNITS] as { worker?: boolean; transport?: number };
    const walking = unit.raid !== undefined && walkOpIds.has(unit.raid);
    if (unit.side !== "player" || unit.hp <= 0 || def.worker || def.transport || unit.type === "overlord" || stwIsGuard(unit.squad) || (unit.group !== "rally" && unit.group !== "attack" && !walking)) continue;
    if (walking) walkingTypes.add(unit.type);
    squadCounts.set(unit.type, (squadCounts.get(unit.type) ?? 0) + 1);
  }
  const squadTypes = [...squadCounts.entries()].sort((a, b) => b[1] - a[1]);
  const squadSpots = game.sides.player.squads ?? {};
  // 경비: 자리마다 종류별 수("본진 안쪽 경비 · 해병 2").
  const guardPosts = Object.entries(squadSpots).filter(([key, spot]) => spot && stwIsGuard(key)).map(([key, spot]) => {
    const members = game.units.filter((unit) => unit.side === "player" && unit.hp > 0 && unit.squad === key);
    const byType = new Map<string, number>();
    for (const unit of members) byType.set(unit.type, (byType.get(unit.type) ?? 0) + 1);
    return { key, y: spot!.y, text: [...byType].map(([type, count]) => `${STW_UNITS[type as keyof typeof STW_UNITS].name} ${count}`).join(" · "), count: members.length };
  }).filter((post) => post.count > 0);
  const toggleSquad = (type: string) => setSelected((current) => (current.includes(type) ? current.filter((item) => item !== type) : [...current, type]));
  const mapScouts = game.units.filter((unit) => unit.side === "player" && unit.group === "scout");
  const walkOps = (game.ops ?? []).filter((op) => op.side === "player" && op.kind === "walk");
  const mapScoutsMain = mapScouts.filter((unit) => unit.scoutMode !== "resources").length;

  return (
    <main className="stw-shell stw-play-shell" data-game-menu={finished ? "true" : undefined} data-renderer={renderer} aria-busy={renderer === "loading"} {...themeProps(theme, game.sides.player.race)}>
      <ThemeFonts theme={theme} />
      <header className="stw-topbar">
        <button type="button" onClick={requestExit} aria-label="전투 나가기">←</button>
        <div className="stw-title"><strong>{stwClock(game.time)}</strong><span className="stw-brand">{game.daily ? `오늘의 대전 · ${STW_DIFFICULTIES[game.difficulty].name}` : game.supervise ? `감독 · ${STW_DIFFICULTIES[game.difficulty].name}` : replaying ? `다시 보기 · ${STW_DIFFICULTIES[game.difficulty].name}` : spectating ? (game.scoutReact ? "AI vs AI · 정찰 대응" : "AI vs AI") : STW_DIFFICULTIES[game.difficulty].name} · {mapOf(game).id === "plain" ? "" : `${mapOf(game).name} · `}{RACE_SHORT[raceOf(game).id as StwRaceId]} vs {!game.hiddenEnemyRace || side.intel?.race ? RACE_SHORT[raceOf(game, "enemy").id as StwRaceId] : "?"}</span></div>
        {(() => {
          const text = spectating || game.supervise || finished ? null : mapNote ? logText(mapNote) : advice;
          return <p className={`stw-top-note tone-${mapNote && text ? mapNote.tone : "advice"}`} role="status" aria-live="polite">{text}</p>;
        })()}
        {/* 일시정지: 맨 위 오른쪽. 로딩 중에도 누를 수 있게 잠그지 않는다. */}
        <div className="stw-speed">
          <button type="button" onClick={() => setPaused((value) => !value)} aria-label={paused ? "계속하기" : "일시정지"}>{paused ? "▶" : "Ⅱ"}</button>
        </div>
      </header>
      {spectating ? (
        <section className="stw-hud stw-hud-watch" aria-label="양쪽 인구">
          {WATCH_SIDES.map((key) => {
            const used = stwSupply(game, key) as { used: number; cap: number };
            return <span key={key} className={`stw-res stw-watch-chip ${key}`}><i aria-hidden="true" /><b>{watchLabel(game, key)} {used.used}/{used.cap}</b></span>;
          })}
        </section>
      ) : game.supervise ? (
      // 감독 모드는 조작 탭이 없어 자원 줄을 지도 위에 그대로 둔다. 일반 경기는 탭 아래 고정 줄(EconLine)에 둔다.
      <section className="stw-hud" aria-label="자원 현황">
        <span className="stw-res minerals"><i aria-hidden="true" /><b>{Math.floor(side.minerals)}</b><em>+{income.minerals}</em></span>
        <span className="stw-res gas"><i aria-hidden="true" /><b>{Math.floor(side.gas)}</b><em>+{income.gas}</em></span>
        <span className={supply.used >= supply.cap ? "stw-res supply full" : "stw-res supply"}><i aria-hidden="true" /><b>{supply.used}/{supply.cap}</b></span>
      </section>
      ) : null}
      <div className="stw-body">
        <div className="stw-map">
          <div
            ref={surfaceRef}
            className="stw-map-surface"
            role="application"
            aria-label={spectating ? "전장 관전. 끌어서 이동하고 두 손가락으로 확대합니다. 병력은 조작할 수 없습니다." : "전장. 톡 누르면 병력을 그 자리로 보내고, 끌어서 이동하고 두 손가락으로 확대합니다."}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
          />
          {renderer === "loading" ? (
            <div className="stw-map-loading" role="status" aria-live="polite">
              <i aria-hidden="true" />
              <b>전장을 준비하고 있습니다</b>
              <span>지도가 표시될 때까지 전투 시간은 흐르지 않습니다.</span>
            </div>
          ) : null}
          {renderer === "failed" ? <p className="stw-map-error">이 기기에서 그래픽을 초기화하지 못했습니다.</p> : null}
          {renderer === "failed" ? <button type="button" className="stw-map-retry" onClick={() => { setRenderer("loading"); setRendererAttempt((value) => value + 1); }}>지도 다시 불러오기</button> : null}
          {mapAlert ? <p key={mapAlert.id} className="stw-map-alert" role="alert">{logText(mapAlert)}</p> : null}
          {game.finalBattle && !finished ? <p className="stw-final-banner" role="status">최종 결전 · 전원 출격 · 지휘 불가</p> : null}
          {game.lab && !game.finalBattle && !finished && !paused && !locked ? <button type="button" className="stw-lab-final" onClick={() => issue({ type: "finalBattle" })}>최종 결전</button> : null}
          {battleCue && !finished && !paused && renderer === "ready" ? (
            <button type="button" className={`stw-battle-cue ${battleCue.endsWith("up") ? "up" : "down"}`} onClick={showBattle}>
              <i aria-hidden="true">{battleCue.endsWith("up") ? "▲" : "▼"}</i>{battleCue.startsWith("attack") ? "출격 병력 보기" : "교전 중 · 보기"}
            </button>
          ) : null}
          {toast ? <p key={toast.id} className={`stw-toast tone-${toast.tone}`} role="status">{toast.text}</p> : null}
          {paused && !finished && !confirmExit ? (
            <div className="stw-overlay">
              <section>
                <h2>일시정지</h2>
                <button type="button" className="stw-primary" onClick={() => setPaused(false)}>계속하기</button>
                <PauseReportButton game={game} />
                <button type="button" className="stw-secondary" onClick={() => setConfirmExit(true)}>나가기</button>
                <GameObjectiveGuide gameId="stardraft" inline />
                <TipLine race={game.sides.player.race} className="stw-tip-pause" />
              </section>
            </div>
          ) : null}
        </div>
        {/* 지도 아래 줄: 지도를 가리지 않게 지도 밖에 둔다(관전은 진행 기록, 감독은 AI의 의도, 일반 경기는 생산 대기열과 정찰 버튼). */}
        {spectating ? (
          <div className="stw-status">
            <div className="stw-status-row">
              <div className={`stw-status-text tone-${watchLog?.tone ?? "intel"}`}><span aria-live="polite">{watchEvent(game, 6 * watchSpeed) ?? (watchLog ? logText(watchLog) : replaying ? "다시 보기 · 지난 경기를 그대로 재생합니다 · 조작할 수 없습니다" : game.scoutReact ? "관전 중 · 정찰 대응 모드 · 조작할 수 없습니다" : "관전 중 · AI끼리 대결합니다 · 조작할 수 없습니다")}</span></div>
            </div>
          </div>
        ) : game.supervise ? (
          // 감독 경기: 상태 줄에는 AI의 지금 의도를 보여 준다(정찰·부대 버튼은 없다).
          <div className="stw-status">
            <div className="stw-status-row">
              <div className="stw-status-text stw-supervise-intent tone-intel"><span aria-live="polite">AI · {side.intent?.text ?? "판단을 기다리는 중"}</span></div>
            </div>
          </div>
        ) : (
        // 지도 아래 줄: 진행 중인 생산(넘치면 "+n"으로 펼친다)과 정찰 버튼. 생산 대기열이 조작 패널 바로 위에 온다.
        <div className="stw-status" inert={locked || undefined}>
          <div className="stw-status-row">
            <QueueStrip game={game} icons={icons} issue={issue} />
            {(["main", "resources"] as const).map((target) => {
              const count = target === "main" ? mapScoutsMain : mapScouts.length - mapScoutsMain;
              const outgoing = mapScouts.filter((unit) => unit.scoutPhase === "out" && (unit.scoutMode === "resources") === (target === "resources")).length;
              const label = target === "main" ? "본진 정찰" : "자원 정찰";
              return (
                <div key={target} className="stw-status-scout">
                  <button type="button" disabled={!mapScout.ok} title={mapScout.ok ? (target === "main" ? "적 본진의 건물·병력·연구 확인" : "적 앞마당과 광물 줄을 돌며 일꾼·가스·확장 확인") : mapScout.reason} onClick={(event) => sendMapScout(target, event.timeStamp)}>
                    {label}{count ? <em>{count}</em> : null}
                  </button>
                  {outgoing ? <button type="button" className="stw-status-undo" aria-label={`${label} 되돌리기 (가장 최근 1기)`} title="가장 최근에 보낸 정찰 1기를 되돌립니다" onClick={() => recallMapScout(target)}>↩</button> : null}
                </div>
              );
            })}
          </div>
        </div>
        )}
        {spectating ? <SpectatorPanel game={game} speed={watchSpeed} onSpeed={pickWatchSpeed} /> : game.supervise ? <SupervisorPanel game={game} issue={issue} locked={locked} /> : (
        <section className="stw-panel" aria-label="선택 패널" inert={locked || undefined}>
          <nav className="stw-tabs">
            {TABS.map((item) => (
              <button key={item.id} type="button" aria-pressed={tab === item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); if (item.id !== "army" && selected.length) setSelected([]); }}>
                {item.label}
                {item.id === "army" && army.rally.length ? <em>{army.rally.length}</em> : null}
              </button>
            ))}
          </nav>
          <EconLine game={game} />
          {(() => {
            // 부대 지휘: 병력 탭에 늘 펼쳐 둔다(예전에는 상태 줄의 "부대" 버튼으로 열었다).
            const squadPanel = (
            <div className="stw-squad-panel" role="group" aria-label="부대 고르기">
              <div className="stw-squad-head">
                <b>부대 지휘</b>
                <span>{selected.length ? "지도를 누르면 고른 부대만 그 자리로 갑니다 · 다른 탭으로 가거나 건설·생산 등 다른 조작을 하면 풀립니다" : "옮길 유닛 종류를 고르세요 · 안 고르면 본대 전체가 갑니다"}</span>
              </div>
              <div className="stw-squad-chips">
                {squadTypes.length ? squadTypes.map(([type, count]) => (
                  <button key={type} type="button" className={selected.includes(type) ? "active" : ""} aria-pressed={selected.includes(type)} onClick={() => toggleSquad(type)}>
                    {STW_UNITS[type as keyof typeof STW_UNITS].name} {count}
                    {walkingTypes.has(type) ? <small>침투</small> : squadSpots[type] ? <small>{stwRallyName(squadSpots[type]!.y, game) as string}</small> : null}
                  </button>
                )) : <span>옮길 전투 유닛이 없습니다</span>}
              </div>
              <div className="stw-squad-count" role="radiogroup" aria-label="종류마다 보낼 수">
                <span>보낼 수</span>
                {SQUAD_COUNTS.map((count) => (
                  <button key={count} type="button" role="radio" aria-checked={squadCount === count} className={squadCount === count ? "active" : ""} onClick={() => setSquadCount(count)}>{count ? `${count}기` : "전체"}</button>
                ))}
              </div>
              <div className="stw-squad-actions">
                <button type="button" disabled={!selected.length} onClick={() => issue({ type: "squadMove", units: selected, y: 96, guard: true, post: "home", ...(squadCount ? { count: squadCount } : {}) })}>본진 경비</button>
                <button type="button" disabled={!selected.some((type) => squadSpots[type] || walkingTypes.has(type))} onClick={() => issue({ type: "squadRelease", units: selected })}>본대로</button>
                <button type="button" disabled={!selected.length} onClick={() => setSelected([])}>선택 해제</button>
              </div>
              {guardPosts.length ? (
                <ul className="stw-ops stw-guards">
                  {guardPosts.map((post) => (
                    <li key={post.key}>
                      <span>{post.key === "guard:home" ? "본진 광물 줄" : (stwRallyName(post.y, game) as string)} 경비 · {post.text}</span>
                      <button type="button" onClick={() => issue({ type: "guardRelease", post: post.key })}>경비 해제</button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="stw-squad-actions two">
                <button type="button" disabled={!selected.length} onClick={() => { issue({ type: "infiltrate", units: selected, base: "main" }); setSelected([]); }}>본진 침투</button>
                <button type="button" disabled={!selected.length} onClick={() => { issue({ type: "infiltrate", units: selected, base: "natural" }); setSelected([]); }}>앞마당 침투</button>
              </div>
              {walkOps.length ? (
                <ul className="stw-ops">
                  {walkOps.map((op) => (
                    <li key={op.id}>
                      <span>{opStatus(game, op)}</span>
                      <button type="button" disabled={!opRecallable(op)} onClick={() => issue({ type: "dropRecall", opId: op.id }, "침투 병력을 돌려보냅니다.")}>{opRecallable(op) ? "지금 회수" : "귀환 중"}</button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <p className="stw-squad-hint">“보낼 수”로 일부만 보내면 그 유닛들은 경비가 되어, 본대 지도 탭에 합쳐지지 않고 “경비 해제”를 누를 때까지 그 자리를 지킵니다. “본진 경비”는 본진 간헐천과 기지 사이 양쪽에 번갈아 세워, 근접 유닛도 광물 줄에 바로 닿습니다. 전체로 보낸 종류는 새 유닛도 그 부대로 갑니다. 지도를 누르면 고른 부대만 그곳까지 싸우며 가서 머뭅니다. 적 본진을 누르면 그 기지를 부수러 갑니다(메딕처럼 무기 없는 유닛만 고르면 적 본진 바로 앞에 섭니다). 침투는 고른 부대가 싸우지 않고 가장자리를 따라 적 광물 줄까지 걸어가 일꾼을 칩니다. 닿은 뒤에는 스스로 물러나지 않고 일꾼이 없으면 기지를 치며, “지금 회수”를 눌러야 걸어서 돌아옵니다. 침투 중에도 칩을 골라 지도를 누르면(뒤쪽은 후퇴) 침투를 멈추고 그 명령을 따릅니다. 따로 옮기는 부대는 길을 막는 아군을 비키게 하며 지나갑니다.</p>
            </div>
            );
            return (
            <div className="stw-panel-body" key={tab}>
              {tab === "build" ? <BuildTab game={game} issue={issue} defenseSpot={defenseSpot} setDefenseSpot={setDefenseSpot} /> : null}
              {tab === "produce" ? <ProduceTab game={game} issue={issue} /> : null}
              {tab === "research" ? <ResearchTab game={game} issue={issue} /> : null}
              {tab === "army" ? <ArmyTab game={game} issue={issue} squad={squadPanel} /> : null}
            </div>
            );
          })()}
        </section>
        )}
      </div>
      {confirmExit ? (
        <div className="stw-overlay stw-overlay-full" role="dialog" aria-modal="true" aria-labelledby="stw-exit-title">
          <section>
            {replaying ? (
              <>
                <h2 id="stw-exit-title">다시 보기를 끝낼까요?</h2>
                <p>기록은 최근 경기 목록에 그대로 남습니다.</p>
                <button type="button" className="stw-primary" onClick={() => setConfirmExit(false)}>계속 보기</button>
                <button type="button" className="stw-secondary" onClick={leaveReplay}>메인 화면으로</button>
                <button type="button" className="stw-secondary" onClick={onExit}>게임 목록으로</button>
              </>
            ) : spectating ? (
              <>
                <h2 id="stw-exit-title">관전을 끝낼까요?</h2>
                <p>AI 대 AI 경기는 저장하지 않습니다.</p>
                <button type="button" className="stw-primary" onClick={() => setConfirmExit(false)}>계속 관전하기</button>
                <button type="button" className="stw-secondary" onClick={leaveWatch}>AI vs AI 설정으로</button>
                <button type="button" className="stw-secondary" onClick={onExit}>게임 목록으로</button>
              </>
            ) : game.lab ? (
              <>
                <h2 id="stw-exit-title">실험을 끝낼까요?</h2>
                <p>실험 경기는 저장하지 않습니다.</p>
                <button type="button" className="stw-primary" onClick={() => setConfirmExit(false)}>계속 지휘하기</button>
                <button type="button" className="stw-secondary" onClick={() => { gameRef.current = null; setConfirmExit(false); setScreen("lab"); }}>실험실로</button>
                <button type="button" className="stw-secondary" onClick={onExit}>게임 목록으로</button>
              </>
            ) : game.daily ? (
              <>
                <h2 id="stw-exit-title">오늘의 대전을 그만둘까요?</h2>
                <p>오늘의 대전은 저장되지 않습니다. 나가면 이 경기는 끝나고, 몇 번이든 처음부터 다시 도전할 수 있습니다.</p>
                <button type="button" className="stw-primary" onClick={() => setConfirmExit(false)}>계속 지휘하기</button>
                <button type="button" className="stw-secondary" onClick={() => { gameRef.current = null; setConfirmExit(false); goMenu(); }}>그만두고 메인 화면으로</button>
                <button type="button" className="stw-secondary" onClick={onExit}>그만두고 게임 목록으로</button>
              </>
            ) : (
              <>
                <h2 id="stw-exit-title">전투를 멈출까요?</h2>
                <p>지금 상태가 저장되어 메인 화면의 이어하기로 돌아올 수 있습니다. 포기하면 저장을 지웁니다(패배로 기록하지 않습니다).</p>
                <button type="button" className="stw-primary" onClick={() => setConfirmExit(false)}>계속 지휘하기</button>
                <button type="button" className="stw-secondary" onClick={() => { setConfirmExit(false); goMenu(); }}>저장하고 메인 화면으로</button>
                <button type="button" className="stw-secondary" onClick={onExit}>저장하고 게임 목록으로</button>
                <button type="button" className="stw-secondary stw-danger" onClick={() => { gameRef.current = null; clearSave(); setConfirmExit(false); goMenu(); }}>전투 포기</button>
              </>
            )}
          </section>
        </div>
      ) : null}
      {finished ? <ResultOverlay game={game} record={record} onMenu={game.lab ? () => setScreen("lab") : game.replayView ? leaveReplay : game.spectate ? leaveWatch : goMenu} onExit={onExit} replayMatched={replayRef.current ? Boolean(stwReplayMatches(replayRef.current.code, game)) : null} daily={game.daily ? { submission: dailySubmission, onRetry: () => startDaily(stwDailyChallengeForDate(game.daily?.date, game.daily?.race) as StwDailyChallenge), onResend: () => sendDaily(game) } : null} /> : null}
    </main>
  );
}

type Issue = (command: StwCommand, success?: string) => void;

type QueueItem = { key: string; icon: string; fallback: string; progress: number; badge?: string; mark?: string; title: string; detail: string; refund: string; cancel: StwCommand };

/** 진행 중인 생산·건설·연구를 모은다. 칩 하나가 한 항목이고, 일꾼 대기열은 하나로 묶어 수를 배지로 단다. */
function queueItems(game: StwState): QueueItem[] {
  const race = raceOf(game);
  const items: QueueItem[] = [];
  const worker = STW_UNITS[race.worker] as { name: string; minerals: number; time: number; short: string };
  const bases = stwOwnBuildings(game, "player", race.base) as { queue: { remaining: number }[] }[];
  const queued = bases.reduce((sum, base) => sum + base.queue.length, 0);
  if (queued) {
    const first = bases.map((base) => base.queue[0]).filter(Boolean).sort((a, b) => a.remaining - b.remaining)[0];
    items.push({ key: "worker", icon: `u:${race.worker}`, fallback: worker.short, progress: first ? 1 - first.remaining / worker.time : 0, badge: queued > 1 ? String(queued) : undefined, title: `${worker.name} 대기 ${queued}`, detail: "마지막 1기", refund: `광물 ${worker.minerals}`, cancel: { type: "cancelProbe" } });
  }
  for (const building of game.buildings) {
    if (building.side !== "player") continue;
    const def = STW_BUILDINGS[building.type];
    if (!stwDone(building)) {
      const refund = cost(Math.floor(def.minerals * STW_CANCEL_REFUND), Math.floor(def.gas * STW_CANCEL_REFUND));
      items.push({ key: `build:${building.id}`, icon: `b:${building.type}`, fallback: def.name.slice(0, 1), progress: building.progress, title: building.type === race.base ? `앞마당 ${def.name}` : def.name, detail: `${race.buildVerb} ${Math.round(building.progress * 100)}%`, refund: `광물 ${refund}`, cancel: { type: "cancelBuild", buildingId: building.id } });
      continue;
    }
    if (building.current) {
      const unit = STW_UNITS[building.current.unit] as { name: string; minerals: number; gas: number; short: string };
      items.push({ key: `unit:${building.id}`, icon: `u:${building.current.unit}`, fallback: unit.short, progress: 1 - building.current.remaining / building.current.total, title: unit.name, detail: `${PRODUCER_NAMES[building.type as StwProducerType]} · ${race.trainVerb} ${Math.round((1 - building.current.remaining / building.current.total) * 100)}%`, refund: `광물 ${cost(unit.minerals, unit.gas)}`, cancel: { type: "cancelUnit", buildingId: building.id } });
    }
    if (building.research) {
      const def2 = STW_RESEARCH[building.research.id];
      items.push({ key: `research:${building.id}`, icon: `b:${building.type}`, fallback: "연", mark: "연구", progress: 1 - building.research.remaining / def2.time, title: def2.name, detail: `연구 ${Math.round((1 - building.research.remaining / def2.time) * 100)}%`, refund: `광물 ${cost(def2.minerals, def2.gas)}`, cancel: { type: "cancelResearch", research: building.research.id } });
    }
  }
  return items;
}

/** 상단 오른쪽의 생산 현황: 아이콘 칩 한 줄. 테두리가 진행률 링이고, 누르면 아래에 이름·진행률·취소가 뜬다. */
/** 생산 대기열 칩 한 칸의 너비(칩 40 + 간격 6). 줄에 다 들어가지 않으면 마지막 칸을 "+n"으로 바꾼다. */
const QUEUE_CHIP_STEP = 46;

function QueueStrip({ game, icons, issue }: { game: StwState; icons: Record<string, string>; issue: Issue }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [fit, setFit] = useState(99);
  const rowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof ResizeObserver === "undefined") return;
    const measure = () => setFit(Math.max(1, Math.floor((row.clientWidth + 6) / QUEUE_CHIP_STEP)));
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    measure();
    return () => observer.disconnect();
  }, []);
  const items = queueItems(game);
  const active = items.find((item) => item.key === selected) ?? null;
  // 다 들어가면 모두, 넘치면 fit-1칸과 "+n". 펼치면 줄을 바꿔 모두 보인다.
  const overflow = !expanded && items.length > fit;
  const shown = overflow ? items.slice(0, fit - 1) : items;
  return (
    <div className="stw-queue" aria-label="진행 중인 생산">
      <div ref={rowRef} className={expanded ? "stw-queue-row expanded" : "stw-queue-row"}>
        {!items.length ? <span className="stw-queue-empty">진행 중인 생산 없음</span> : null}
        {shown.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`stw-chip${item.key === selected ? " active" : ""}`}
            style={{ "--p": `${Math.round(item.progress * 100)}%` } as React.CSSProperties}
            aria-label={`${item.title} ${item.detail}`}
            aria-pressed={item.key === selected}
            onClick={() => setSelected((current) => (current === item.key ? null : item.key))}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 렌더러에서 뽑은 데이터 URL 아이콘 */}
            <span>{icons[item.icon] ? <img src={icons[item.icon]} alt="" /> : <b>{item.fallback}</b>}</span>
            {item.badge ? <em>{item.badge}</em> : null}
            {item.mark ? <i>{item.mark}</i> : null}
          </button>
        ))}
        {overflow ? <button type="button" className="stw-chip stw-chip-more" aria-label={`생산 ${items.length - shown.length}개 더 보기`} aria-expanded={false} onClick={() => setExpanded(true)}><span><b>+{items.length - shown.length}</b></span></button> : null}
        {expanded && items.length > fit ? <button type="button" className="stw-chip stw-chip-more" aria-label="생산 목록 접기" aria-expanded onClick={() => setExpanded(false)}><span><b>▴</b></span></button> : null}
      </div>
      {active ? (
        <div className="stw-queue-pop" role="dialog" aria-label={`${active.title} 취소`}>
          <span><b>{active.title}</b><small>{active.detail} · 환불 {active.refund}</small></span>
          <button type="button" onClick={() => { issue(active.cancel); setSelected(null); }}>취소</button>
          <button type="button" className="stw-queue-close" onClick={() => setSelected(null)} aria-label="닫기">×</button>
        </div>
      ) : null}
    </div>
  );
}

function Card({ title, sub, note, disabled, onClick, tone, badge }: { title: string; sub?: string; note?: string; disabled?: boolean; onClick: () => void; tone?: string; badge?: string }) {
  return (
    <button type="button" className={`stw-card${tone ? ` ${tone}` : ""}`} disabled={disabled} onClick={onClick}>
      <span className="stw-card-head"><b>{title}</b>{badge ? <em>{badge}</em> : null}</span>
      {sub ? <span className="stw-card-cost">{sub}</span> : null}
      {note ? <small>{note}</small> : null}
    </button>
  );
}

/** 탭 아래 고정 줄: 자원·인구와 일꾼 배치. 어느 탭에서나 보인다(예전에는 자원은 지도 위, 일꾼은 경제 탭 첫 줄에 있었다). */
function EconLine({ game }: { game: StwState }) {
  const side = game.sides.player;
  const race = raceOf(game);
  const supply = stwSupply(game, "player") as { used: number; cap: number };
  const income = stwIncome(game, "player") as { minerals: number; gas: number };
  const split = stwWorkerSplit(game, "player") as { gas: number; main: number; natural: number; idle: number };
  const bases = stwOwnBuildings(game, "player", race.base);
  return (
    <div className="stw-econ" aria-label="자원 현황">
      <span className="stw-res minerals"><i aria-hidden="true" /><b>{Math.floor(side.minerals)}</b><em>+{income.minerals}</em></span>
      <span className="stw-res gas"><i aria-hidden="true" /><b>{Math.floor(side.gas)}</b><em>+{income.gas}</em></span>
      <span className={supply.used >= supply.cap ? "stw-res supply full" : "stw-res supply"}><i aria-hidden="true" /><b>{supply.used}/{supply.cap}</b></span>
      <p className="stw-workers">
        {STW_UNITS[race.worker].name} {side.probes} · 본진 {split.main}/{STW_ECONOMY.fullSaturation}{bases.length > 1 ? ` · 앞마당 ${split.natural}/${STW_ECONOMY.fullSaturation}` : ""} · 가스 {split.gas}{split.idle ? ` · 남는 ${split.idle}` : ""}
      </p>
    </div>
  );
}

const DEFENSE_SPOTS: { id: StwDefenseSpot; name: string; note: string }[] = [
  { id: "front", name: "전방", note: "앞마당(없으면 본진 앞줄)부터" },
  { id: "rear", name: "후방", note: "본진 광물 줄 좌우부터 · 드랍 막기" },
];

function BuildTab({ game, issue, defenseSpot, setDefenseSpot }: { game: StwState; issue: Issue; defenseSpot: StwDefenseSpot; setDefenseSpot: (spot: StwDefenseSpot) => void }) {
  const race = raceOf(game);
  const worker = STW_UNITS[race.worker];
  const baseDef = STW_BUILDINGS[race.base];
  const bases = stwOwnBuildings(game, "player", race.base);
  const probe = stwProbeCheck(game, "player") as StwCheck;
  const queued = bases.reduce((sum, nexus) => sum + (nexus as { queue: unknown[] }).queue.length, 0);
  return (
    <div className="stw-tab">
      <div className="stw-defense-spot" role="group" aria-label="방어 건물 위치">
        <span>방어 건물</span>
        {DEFENSE_SPOTS.map((item) => (
          <button key={item.id} type="button" className={defenseSpot === item.id ? "active" : ""} aria-pressed={defenseSpot === item.id} onClick={() => setDefenseSpot(item.id)}>{item.name}</button>
        ))}
        <small>{DEFENSE_SPOTS.find((item) => item.id === defenseSpot)?.note}</small>
      </div>
      <div className="stw-grid">
        <Card title={`${worker.name} +1`} sub={cost(worker.minerals, 0)} badge={queued ? `대기 ${queued}` : undefined} note={probe.ok ? "광물 채취 속도 증가" : probe.reason} disabled={!probe.ok} onClick={() => issue({ type: "probe" })} />
        {race.builds.map((id) => {
          const def = id === "expand" ? baseDef : STW_BUILDINGS[id];
          const defense = id !== "expand" && Boolean((def as { defense?: boolean }).defense);
          const spot = defense ? defenseSpot : undefined;
          const check = stwBuildCheck(game, "player", id, spot) as StwCheck;
          const owned = id === "expand" ? bases.filter((item) => (item as { base: string }).base === "natural") : stwOwnBuildings(game, "player", id);
          const building = owned.filter((item) => !stwDone(item)).length;
          const done = owned.length - building;
          const badge = building ? `${race.buildVerb} 중 ${building}` : done ? `보유 ${done}` : undefined;
          const note = check.ok ? (id === "expand" ? "앞마당 광물 채취 · 인구 +10" : `${defense ? `${spot === "rear" ? "후방" : "전방"} · ` : ""}${"note" in def ? def.note : ""}`) : check.reason;
          return <Card key={id} title={id === "expand" ? `앞마당 ${baseDef.name}` : def.name} sub={cost(def.minerals, def.gas)} badge={badge} note={note} disabled={!check.ok} onClick={() => issue(spot ? { type: "build", building: id, spot } : { type: "build", building: id })} />;
        })}
      </div>
    </div>
  );
}

function ProduceTab({ game, issue }: { game: StwState; issue: Issue }) {
  const race = raceOf(game);
  const verb = race.trainVerb;
  const mainName = PRODUCER_NAMES[race.mainProducer];
  const mainUnits = STW_PRODUCER_UNITS[race.mainProducer] as StwArmyType[];
  const producers = game.buildings.filter((building) => building.side === "player" && (STW_PRODUCERS as string[]).includes(building.type));
  // 저그 해처리처럼 같은 생산 목록을 쓰는 건물은 한 묶음으로 본다.
  const gateways = producers.filter((building) => STW_PRODUCER_UNITS[building.type as StwProducerType] === STW_PRODUCER_UNITS[race.mainProducer]);
  const templars = game.units.filter((unit) => unit.side === "player" && unit.type === "templar").length;
  const darks = game.units.filter((unit) => unit.side === "player" && unit.type === "dark" && unit.group !== "cargo").length;
  const counters: Record<string, number> = {};
  return (
    <div className="stw-tab">
      <div className="stw-lines">
        <div className="stw-line-all">
          <span>모든 {mainName}</span>
          {mainUnits.map((unit) => (
            <button key={unit} type="button" disabled={!gateways.length || !stwUnitUnlocked(game, "player", unit)} onClick={() => issue({ type: "lineAll", unit }, `${withKoreanSubject(`모든 ${mainName}`)} ${withKoreanDirection(STW_UNITS[unit].name)} ${withKoreanObject(verb)} 시작합니다.`)}>{STW_UNITS[unit].name}</button>
          ))}
          <button type="button" disabled={!gateways.length} onClick={() => issue({ type: "lineAll", unit: null, producer: race.mainProducer }, `모든 ${mainName} 생산을 멈췄습니다.`)}>정지</button>
        </div>
        {!producers.length ? <p className="stw-empty">{`${withKoreanObject(race.producers.map((type) => STW_BUILDINGS[type].name).join(" 또는 "))} 지으면 여기서 ${verb}할 유닛을 정할 수 있습니다.`}</p> : null}
        {producers.map((building) => {
          const type = building.type as StwProducerType;
          counters[PRODUCER_NAMES[type]] = (counters[PRODUCER_NAMES[type]] ?? 0) + 1;
          const label = `${PRODUCER_NAMES[type]} ${counters[PRODUCER_NAMES[type]]}`;
          const progress = building.current ? 1 - building.current.remaining / building.current.total : 0;
          const status = !stwDone(building) ? `${race.buildVerb} 중 ${Math.round(building.progress * 100)}%` : building.current ? `${STW_UNITS[building.current.unit].name} ${verb} ${Math.round(progress * 100)}%` : building.blocked ?? "대기";
          return (
            <div key={building.id} className="stw-line">
              <header>
                <b>{label}</b><span>{status}</span>
                {building.current ? <button type="button" className="stw-cancel" onClick={() => issue({ type: "cancelUnit", buildingId: building.id })} aria-label={`${label}의 ${STW_UNITS[building.current.unit].name} ${verb} 취소`}>취소</button> : null}
              </header>
              <span className="stw-progress"><span style={{ width: `${Math.round(progress * 100)}%` }} /></span>
              <div className="stw-line-choices">
                {lineChoices(game, type, building.line).shown.map((unit) => {
                  const lock = stwUnitLock(game, "player", unit) as string | null;
                  const def = STW_UNITS[unit] as { name: string; minerals: number; gas: number; pair?: boolean; flying?: boolean; targets?: string; damage?: number };
                  const tags = unitTags(def);
                  return (
                    <button key={unit} type="button" disabled={Boolean(lock)} className={building.line === unit ? "active" : ""} aria-pressed={building.line === unit} onClick={() => issue({ type: "line", buildingId: building.id, unit })}>
                      {def.name}{tags.length ? <i className="stw-tags">{tags.join(" · ")}</i> : null}<small>{lock ?? `${cost(def.minerals, def.gas)}${def.pair ? " · 2기" : ""}`}</small>
                    </button>
                  );
                })}
                <button type="button" className={building.line === null ? "active" : ""} aria-pressed={building.line === null} onClick={() => issue({ type: "line", buildingId: building.id, unit: null })}>정지</button>
              </div>
              {counters[PRODUCER_NAMES[type]] === 1 && lineChoices(game, type, building.line).hidden.length ? (
                <p className="stw-line-locked">{`아직 잠긴 유닛: ${lineChoices(game, type, building.line).hidden.map((unit) => `${STW_UNITS[unit].name}(${stwUnitLock(game, "player", unit)})`).join(", ")}`}</p>
              ) : null}
            </div>
          );
        })}
        {race.id === "protoss" ? <Card title="아콘 합체" sub={`하이템플러 2기 → 아콘 · 보유 ${templars}`} note={templars >= 2 ? STW_UNITS.archon.note : "하이템플러 2기가 필요합니다"} disabled={templars < 2} onClick={() => issue({ type: "merge" })} /> : null}
        {race.id === "protoss" ? <Card title="다크 아콘 합체" sub={`다크템플러 2기 → 다크 아콘 · 보유 ${darks}`} note={darks >= 2 ? STW_UNITS.darkArchon.note : "다크템플러 2기가 필요합니다"} disabled={darks < 2} onClick={() => issue({ type: "darkMerge" })} /> : null}
      </div>
    </div>
  );
}

/** 연구 탭: 그 종족의 연구와 업그레이드. 진행 중이면 진행률, 끝났으면 완료로 보인다. */
function ResearchTab({ game, issue }: { game: StwState; issue: Issue }) {
  const race = raceOf(game);
  const research = game.sides.player.research;
  const researchIds = RESEARCH_IDS.filter((id) => (STW_RESEARCH[id] as { race?: string }).race === race.id);
  const running = game.buildings.filter((building) => building.side === "player" && building.research).length;
  const done = researchIds.filter((id) => research[id] === "done").length;
  return (
    <div className="stw-tab">
      <p className="stw-workers">완료 {done}/{researchIds.length}{running ? ` · 진행 중 ${running}` : ""}</p>
      <div className="stw-grid">
        {researchIds.map((id) => {
          const def = STW_RESEARCH[id];
          const status = research[id];
          const check = stwResearchCheck(game, "player", id) as StwCheck;
          const running = game.buildings.find((building) => building.side === "player" && building.research?.id === id);
          const note = status === "done" ? "완료" : running ? `연구 중 ${Math.round((1 - (running.research?.remaining ?? 0) / def.time) * 100)}%` : check.ok ? def.note : check.reason;
          return <Card key={id} title={def.name} sub={cost(def.minerals, def.gas)} note={note} tone={status === "done" ? "done" : undefined} disabled={!check.ok} onClick={() => issue({ type: "research", research: id })} />;
        })}
      </div>
    </div>
  );
}

function ArmyTab({ game, issue, squad }: { game: StwState; issue: Issue; squad: React.ReactNode }) {
  const side = game.sides.player;
  const army = stwArmy(game, "player");
  const scout = stwScoutCheck(game, "player") as StwCheck;
  const race = raceOf(game);
  const workerName = STW_UNITS[race.worker].name;
  const count = (list: { type: string }[], type: StwArmyType) => list.filter((unit) => unit.type === type).length;
  const overlordsReady = stwOwnBuildings(game, "player", "overlord").filter((item) => stwDone(item)).length;
  const escorts = game.units.filter((unit) => unit.side === "player" && unit.type === "overlord" && unit.escort);
  const escortBusy = escorts.filter((unit) => unit.standby && unit.op !== undefined).length;
  const escortWaiting = escorts.filter((unit) => unit.standby).length - escortBusy;
  const overlordsBack = game.units.filter((unit) => unit.side === "player" && unit.type === "overlord" && !unit.escort && unit.op === undefined).length;
  const escortMode: 0 | 1 | 2 | "all" = side.escort ? side.escortMode ?? 1 : 0;
  const scouts = game.units.filter((unit) => unit.side === "player" && unit.group === "scout");
  const scoutingMain = scouts.filter((unit) => unit.scoutMode !== "resources").length;
  const scoutingResources = scouts.length - scoutingMain;
  const scoutsOut = scouts.filter((unit) => unit.scoutPhase === "out").length;
  const intel = side.intel;
  const plan = side.dropPlan ?? { mission: "raid", target: "main", repeat: false, sync: false };
  const drop = stwDropCheck(game, "player", plan.mission) as StwCheck;
  const ops = (game.ops ?? []).filter((op) => op.side === "player");
  const transportName = race.id === "terran" ? "드랍십" : race.id === "zerg" ? "오버로드" : "셔틀";
  const targets: [StwDropTarget, string][] = plan.mission === "raid"
    ? [["main", "본진"], ["natural", "앞마당"], ["tech", "기술 건물"], ["alternate", "번갈아"]]
    : [["production", "생산 건물"], ["tech", "기술 건물"], ["main", "본진 중심"]];
  return (
    <div className="stw-tab">
      <div className="stw-army-summary">
        <div><small>대기 병력</small><b>{army.rally.length}</b><span>{armyText(Object.fromEntries(ARMY_IDS.map((type) => [type, count(army.rally, type)])))}</span></div>
        <div><small>공격 병력</small><b>{army.attack.length}</b><span>{armyText(Object.fromEntries(ARMY_IDS.map((type) => [type, count(army.attack, type)])))}</span></div>
      </div>
      {/* 정찰 요약: 출격을 정하는 병력 탭 맨 위에 둔다(예전에는 지도 아래 상태 줄). */}
        <div className="stw-intel">
          {intel ? (
            <>
              <b>{stwClock(intel.time)} 정찰 기준{intel.race ? ` · ${STW_RACES[intel.race].name}` : ""}</b>
              <span>건물: {Object.entries(intel.buildings).map(([type, value]) => `${STW_BUILDINGS[type as keyof typeof STW_BUILDINGS].name} ${value}`).join(", ")}</span>
              <span>병력: {armyText(intel.units)}</span>
              <span>연구: {intel.research.length ? intel.research.map((item) => `${STW_RESEARCH[item.id].name}${item.status === "running" ? "(진행 중)" : ""}`).join(", ") : "없음"}</span>
            </>
          ) : <span>아직 적 본진을 보지 못했습니다. 정찰을 보내면 적의 테크와 병력 구성을 알 수 있습니다.</span>}
        </div>
      {squad}
      {/* 공격 목표: 전투 중에 한 번에 바꾸도록 부대 지휘 바로 아래에 둔다(예전에는 맨 위 자원 줄의 체크박스). */}
      <h3 className="stw-section">공격 목표</h3>
      <div className="stw-segment two">
        {([["fight", "교전 우선"], ["buildings", "건물 강제공격"]] as [StwFocus, string][]).map(([mode, label]) => (
          <button key={mode} type="button" className={(side.focus ?? "fight") === mode ? "active" : ""} aria-pressed={(side.focus ?? "fight") === mode} onClick={() => issue({ type: "focus", mode })}>{label}</button>
        ))}
      </div>
      <p className="stw-hint">{(side.focus ?? "fight") === "fight"
        ? "교전 우선: 맞으면 때린 적과 방어 건물에게 반격하고, 싸울 수 있는 적을 먼저 친 뒤 건물을 깹니다."
        : "건물 강제공격: 맞아도 무시하고 근처 건물부터 깹니다(세워 둔 병력은 그 자리 12칸 안의 건물). 칠 건물이 없을 때만 유닛과 싸웁니다. 메딕·하이템플러 같은 지원 유닛, 시즈 탱크·러커, 경비, 수송 작전 병력은 따르지 않습니다."}</p>
      <h3 className="stw-section">병력 이동</h3>
      <p className="stw-hint">지도를 톡 누르면 누른 곳까지 싸우며 가서 그 자리에 머물며 근처 적과 싸웁니다. 병력보다 뒤쪽을 누르면 교전을 끊고 물러나고, 적 본진을 누르면 그 기지를 다 부술 때까지 싸웁니다. 기지에 적이 들어오면 저절로 막으러 가지 않으니, 그쪽을 누르거나 “본진 수비”를 누르세요.</p>
      <div className="stw-recall">
        <button type="button" disabled={!army.rally.length && !army.attack.length} onClick={() => issue({ type: "move", y: homeY(game) })}>본진 수비<small>전원 본진 앞으로</small></button>
        <button type="button" disabled={!army.attack.length} onClick={() => issue({ type: "retreat" })}>후퇴<small>공격 병력을 집결지로</small></button>
      </div>
      <h3 className="stw-section">자동 출격</h3>
      <p className="stw-hint">집결지에 모인 전투 병력이 이 수에 이르면 자동으로 출격합니다. &quot;즉시&quot;는 생산되는 대로 바로 내보냅니다. 옵저버·오버로드 같은 지원 유닛은 세지 않습니다.</p>
      <div className="stw-segment">
        {WAVE_SIZES.map((size) => (
          <button key={size} type="button" className={side.autoWave === size ? "active" : ""} aria-pressed={side.autoWave === size} onClick={() => issue({ type: "autoWave", size }, size === 1 ? "전투 유닛이 생산되는 대로 바로 출격합니다." : size ? `전투 병력이 ${size}기 모이면 자동으로 출격합니다.` : "자동 출격을 껐습니다.")}>{size === 1 ? "즉시" : size ? `${size}기` : "끔"}</button>
        ))}
      </div>
      {side.autoWave && side.autoWaveHold ? <p className="stw-hint stw-hold">후퇴 명령으로 자동 출격이 멈춰 있습니다. 지도 앞쪽이나 적 본진을 누르거나 위 단계를 다시 고르면 켜집니다.</p> : null}
      {race.id === "zerg" ? (
        <>
          <h3 className="stw-section">오버로드 동행</h3>
          <p className="stw-hint">1기째는 공격 병력 선두 뒤를 따라다니며 은폐 유닛을 탐지합니다. 2기째부터는 집결지의 대기 병력 곁에 떠 있어, 수송 작전을 내리면 그 자리에서 바로 병력을 태웁니다. &quot;전체&quot;는 기지마다 탐지용 1기만 남기고 모두 띄웁니다. 인구 +8은 유지되지만 잃을 때마다 상한이 8 줄어듭니다.</p>
          <div className="stw-segment" role="radiogroup" aria-label="오버로드 동행 수">
            {([[0, "끔"], [1, "1기"], [2, "2기"], ["all", "전체"]] as [0 | 1 | 2 | "all", string][]).map(([mode, label]) => (
              <button key={mode} type="button" role="radio" aria-checked={escortMode === mode} className={escortMode === mode ? "active" : ""} disabled={mode !== 0 && !side.escort && !overlordsReady && !escorts.length && !overlordsBack} onClick={() => issue({ type: "escort", mode })}>{label}</button>
            ))}
          </div>
          <p className="stw-hint" role="status">{overlordsReady || escorts.length
            ? `둥지 ${overlordsReady}기${escorts.length ? ` · 선두 동행 ${escorts.length - escortWaiting - escortBusy}기 · 집결지 대기 ${escortWaiting}기` : ""}${escortBusy ? ` · 수송 중 ${escortBusy}기` : ""}${overlordsBack ? ` · 둥지로 돌아오는 중 ${overlordsBack}기` : ""}`
            : overlordsBack ? `둥지로 돌아오는 중 ${overlordsBack}기` : "완성된 오버로드가 없습니다"}</p>
        </>
      ) : null}
      <h3 className="stw-section">수송 작전</h3>
      <div className="stw-drop-head">
        <p className={drop.ok ? "stw-drop-status ready" : "stw-drop-status"} role="status">
          {drop.ok
            ? `쉬는 ${transportName} ${(drop as StwCheck & { carriers?: unknown[] }).carriers?.length ?? 0}기 · 태울 병력 ${(drop as StwCheck & { passengers?: unknown[] }).passengers?.length ?? 0}기`
            : drop.reason}
        </p>
        <button type="button" className="stw-primary" disabled={!drop.ok} onClick={() => issue({ type: "drop" })}>{plan.mission === "raid" ? "견제 출발" : "폭탄 드랍 출발"}</button>
      </div>
      {ops.length ? (
        <ul className="stw-ops">
          {ops.map((op) => {
            const recallable = opRecallable(op);
            return (
              <li key={op.id}>
                <span>{opStatus(game, op)}</span>
                <button type="button" disabled={!recallable} onClick={() => issue({ type: "dropRecall", opId: op.id }, op.kind === "walk" ? "침투 병력을 돌려보냅니다." : "수송 작전 병력을 거둬들입니다.")}>
                  {recallable ? "지금 회수" : op.phase === "pickup" ? "회수 중" : op.kind === "bomb" && op.phase === "home" ? "내린 병력은 끝까지" : "귀환 중"}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p className="stw-hint">{plan.mission === "raid"
        ? `게릴라 드랍: ${transportName} 1기에 대기 병력 한 분대(8칸)를 태워 본진이나 앞마당 광물 줄의 일꾼을 칩니다(빠른 병력부터, 없으면 다른 지상 병력. 기술 건물을 고르면 그 건물을). 적이 몰려오거나 25초가 지나면 회수해 돌아옵니다.`
        : `폭탄 드랍: 쉬는 ${transportName} 모두에 대기 병력을 비싼 것부터 가득 싣고 가장자리에 모였다가 한꺼번에 내립니다(1기부터). 내린 병력은 끝까지 싸웁니다.`}{race.id === "zerg" ? " 오버로드는 기지(본진·앞마당)마다 탐지용 1기를 남기고 나가며, 돌아오면 자기 둥지에 내려앉습니다. 날아가다 체력이 30% 아래로 떨어진 오버로드는 그 자리에 병력을 내리고 돌아옵니다." : race.id === "protoss" ? " 날아가다 체력과 보호막이 30% 아래로 떨어진 셔틀은 그 자리에 병력을 내리고 돌아옵니다." : " 날아가다 체력이 30% 아래로 떨어진 드랍십은 그 자리에 병력을 내리고 돌아옵니다."}</p>
      <div className="stw-segment two">
        {([["raid", "게릴라 드랍"], ["bomb", "폭탄 드랍"]] as [StwDropMission, string][]).map(([mission, label]) => (
          <button key={mission} type="button" className={plan.mission === mission ? "active" : ""} aria-pressed={plan.mission === mission} onClick={() => issue({ type: "dropPlan", mission })}>{label}</button>
        ))}
      </div>
      <div className="stw-segment">
        {targets.map(([target, label]) => (
          <button key={target} type="button" className={plan.target === target ? "active" : ""} aria-pressed={plan.target === target} onClick={() => issue({ type: "dropPlan", target })}>{label}</button>
        ))}
      </div>
      <div className="stw-segment one">
        {plan.mission === "raid" ? (
          <button type="button" className={plan.repeat ? "active" : ""} aria-pressed={plan.repeat} onClick={() => issue({ type: "dropPlan", repeat: !plan.repeat }, plan.repeat ? "계속 견제를 껐습니다." : "견제를 마치고 돌아오면 다시 나갑니다.")}>{plan.repeat ? "계속 견제 켬" : "계속 견제 끔"}</button>
        ) : (
          <button type="button" className={plan.sync ? "active" : ""} aria-pressed={plan.sync} onClick={() => issue({ type: "dropPlan", sync: !plan.sync }, plan.sync ? "정면 출격과 따로 들어갑니다." : "정면이 맞붙을 때 함께 들어갑니다.")}>{plan.sync ? "정면 출격과 동시에 켬" : "정면 출격과 동시에 끔"}</button>
        )}
      </div>
      <h3 className="stw-section">정찰</h3>
      <div className="stw-scout">
        <div className="stw-scout-pair">
          <Card title="본진 정찰" sub={`${workerName} 1기 잠시 이탈`} badge={scoutingMain ? `정찰 중 ${scoutingMain}` : undefined} note={scout.ok ? "적 본진의 건물·병력·연구 확인" : scout.reason} disabled={!scout.ok} onClick={() => issue({ type: "scout", target: "main" })} />
          <Card title="자원 정찰" sub={`${workerName} 1기 잠시 이탈`} badge={scoutingResources ? `정찰 중 ${scoutingResources}` : undefined} note={scout.ok ? "적 앞마당과 광물 줄을 돌며 일꾼·가스·확장 확인" : scout.reason} disabled={!scout.ok} onClick={() => issue({ type: "scout", target: "resources" })} />
        </div>
        {scoutsOut ? <Card title="정찰 되돌리기" sub={`가는 중 ${scoutsOut}기`} note="가는 중인 정찰 일꾼을 모두 불러들입니다 · 지도 정찰 버튼 옆 ↩는 가장 최근 1기" onClick={() => issue({ type: "scoutRecall", all: true }, `정찰 일꾼 ${scoutsOut}기를 되돌립니다.`)} /> : null}
      </div>
    </div>
  );
}

/** 완료한 연구 수. */
/** AI 대 AI 관전: 아래쪽(아군 자리)은 파랑, 위쪽(적 자리)은 빨강 진영이다. 같은 종족끼리도 구분되게 색 이름을 붙인다. */
const WATCH_SIDES = ["player", "enemy"] as const;
/** 관전 경기에서 고를 수 있는 배속. */
const WATCH_SPEEDS = [1, 2, 4, 8, 16] as const;
type WatchSpeed = (typeof WATCH_SPEEDS)[number];
function watchLabel(game: StwState, side: "player" | "enemy") {
  // 다시 보기는 내 경기라 "나/적", AI 대 AI는 색 이름으로 부른다.
  if (game.replayView) return `${side === "player" ? "나" : "적"} ${raceOf(game, side).name}`;
  return `${side === "player" ? "파랑" : "빨강"} ${raceOf(game, side).name}`;
}

const personaName = (id: string | null | undefined) => (id ? (STW_AI_PERSONAS as unknown as Record<string, { name: string }>)[id]?.name ?? id : "무작위");

/** 그 진영 AI의 전략 이름. 경기 중에 바꿨으면(정찰 대응·막힌 뒤 전환) "처음 → 바꾼 전략(시각)"을 차례로 잇는다. */
function watchStrategy(game: StwState, side: "player" | "enemy") {
  const record = game.sides[side];
  if (!game.aiSides.includes(side)) return "직접 지휘";
  const changes = [...(record.ai?.reacts ?? []), ...(record.ai?.switched ? [record.ai.switched] : [])].sort((a, b) => a.at - b.at);
  if (!changes.length) return personaName(record.persona);
  return `${personaName(changes[0].from)}${changes.map((change) => ` → ${personaName(change.to)} (${stwClock(change.at)})`).join("")}`;
}

/** 정찰 대응 모드: 그 진영이 정찰로 읽은 상대 전략(가장 최근 것). 아직 못 읽었으면 null. */
function watchRead(game: StwState, side: "player" | "enemy") {
  if (!game.scoutReact?.includes(side)) return null;
  const read = game.sides[side].ai?.reads?.at(-1);
  return read ? `${personaName(read.persona)} (${stwClock(read.at)})` : "아직 모름";
}

/** 정찰 대응 모드의 알림 한 줄: 방금(6초 안) 상대 전략을 읽었거나 전략을 갈아탔으면 그 내용. */
function watchEvent(game: StwState, within = 6) {
  let latest: { at: number; text: string } | null = null;
  for (const side of WATCH_SIDES) {
    if (!game.scoutReact?.includes(side)) continue;
    const ai = game.sides[side].ai;
    const react = ai?.reacts?.at(-1);
    const read = ai?.reads?.at(-1);
    const event = react && game.time - react.at < within
      ? { at: react.at, text: `${watchLabel(game, side)} 맞대응 · 상대 ${personaName(react.read)} → ${personaName(react.to)}` }
      : read && game.time - read.at < within ? { at: read.at, text: `${watchLabel(game, side)} 정찰 · 상대 전략: ${personaName(read.persona)}` } : null;
    if (event && (!latest || event.at > latest.at)) latest = event;
  }
  return latest?.text ?? null;
}

const POSTURE_LABEL: Record<"aggressive" | "balanced" | "defensive", [string, string]> = {
  aggressive: ["공격적", "적게 모여도 나가고, 싸움에서 잘 물러나지 않습니다"],
  balanced: ["균형", "전략의 기본 출격 규모와 판단을 따릅니다"],
  defensive: ["수비적", "더 많이 모은 뒤 나가고, 불리하면 일찍 물러납니다"],
};
const MIX_WEIGHTS: [1 | 2 | 3, string][] = [[3, "주력"], [2, "보조"], [1, "소량"]];

const ECONOMY_LABEL: Record<"tech" | "balanced" | "army", [string, string]> = {
  tech: ["테크 우선", "다음 테크·업그레이드 자원을 먼저 모으고, 그동안 생산을 줄입니다"],
  balanced: ["균형", "전략의 기본 운영을 따릅니다"],
  army: ["병력 우선", "자원을 모으느라 생산 건물을 멈추지 않습니다"],
};
const RALLY_LABEL: Record<"main" | "natural" | "forward", string> = { main: "본진", natural: "앞마당", forward: "중앙 전진" };
const TARGET_LABEL: Record<"fight" | "buildings", [string, string]> = {
  fight: ["교전 우선", "맞으면 반격하고 싸울 수 있는 적부터 칩니다. 공격 병력은 적 앞마당을 지나 본진으로 갑니다"],
  buildings: ["건물 우선", "맞아도 근처 건물부터 깹니다"],
};
type SupervisorTab = "orders" | "economy" | "info";

/** 지시 하나의 결과: 지시 뒤 30초가 지난 첫 기록점의 양쪽 병력 가치. 아직이면 null. */
function directiveOutcome(game: StwState, entry: { t: number; own: number; foe: number }) {
  const point = (game.history ?? []).find((item) => item.t >= entry.t + 30);
  if (!point) return null;
  return { own: point.player.army, foe: point.enemy.army };
}

/** 지시 기록(정보 탭·결과 화면): 시각·지시·그 뒤 30초의 양쪽 병력 가치 변화. */
function DirectiveTimeline({ game, limit = 40 }: { game: StwState; limit?: number }) {
  const log = (game.sides.player.directiveLog ?? []).slice(-limit).reverse();
  if (!log.length) return <p className="stw-hint">아직 내린 지시가 없습니다.</p>;
  const change = (from: number, to: number) => `${from} → ${to}${to < from ? ` (−${Math.round((1 - to / Math.max(1, from)) * 100)}%)` : ""}`;
  return (
    <ol className="stw-supervise-timeline">
      {log.map((entry, index) => {
        const after = directiveOutcome(game, entry);
        return (
          <li key={`${entry.t}-${index}`}>
            <time>{stwClock(entry.t)}</time>
            <b>{entry.text}</b>
            <span>{after ? `30초 뒤 · 우리 ${change(entry.own, after.own)} · 적 ${change(entry.foe, after.foe)}` : `지금 · 우리 ${entry.own} · 적 ${entry.foe}`}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** 상대 정보(정보 탭): AI가 본 것만 보여 준다. 정찰 요약, 최근 한 번에 본 적 병력, 본 방어 건물, 마지막 정찰 시각. */
function SupervisorIntel({ game }: { game: StwState }) {
  const side = game.sides.player;
  const memory = (side as unknown as { ai?: { peakTypes?: string[]; peakFoeAt?: number } }).ai;
  const counts: Record<string, number> = {};
  for (const type of memory?.peakTypes ?? []) counts[type] = (counts[type] ?? 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const defenses = Object.values(side.seen ?? {}).filter((item) => (STW_BUILDINGS as Record<string, { damage?: number }>)[item.type]?.damage).length;
  return (
    <dl className="stw-supervise-intel">
      <dt>정찰 요약</dt>
      <dd>{side.intel ? `${intelSummary(side.intel)} · ${stwClock(side.intel.time)}에 봄` : "아직 정찰하지 못했습니다"}</dd>
      <dt>최근 본 적 병력</dt>
      <dd>{top.length ? `${top.map(([type, count]) => `${STW_UNITS[type as keyof typeof STW_UNITS]?.name ?? type} ${count}`).join(" · ")}${memory?.peakFoeAt !== undefined ? ` · ${stwClock(memory.peakFoeAt)}` : ""}` : "아직 보지 못했습니다"}</dd>
      <dt>본 방어 건물</dt>
      <dd>{defenses ? `${defenses}개` : "보지 못했습니다"}</dd>
    </dl>
  );
}

/**
 * 감독 패널(감독 경기): 조작 탭 대신 지시·운영·정보 탭을 둔다. 유닛을 하나하나 움직이는 조작은 없다.
 * 지시는 모두 directive 명령이라 경기 기록(연대기)과 다시 보기에 남는다.
 */
function SupervisorPanel({ game, issue, locked }: { game: StwState; issue: Issue; locked: boolean }) {
  const [tab, setTab] = useState<SupervisorTab>("orders");
  const side = game.sides.player;
  const race = side.race;
  const directives = side.directives ?? { posture: "balanced", mix: [], correct: true };
  const personas = (Object.values(STW_AI_PERSONAS) as { id: string; name: string; note: string; race?: string }[]).filter((item) => (item.race ?? "protoss") === race);
  const current = side.persona ? STW_AI_PERSONAS[side.persona as keyof typeof STW_AI_PERSONAS] : null;
  const wait = directives.personaAt === undefined ? 0 : Math.max(0, Math.ceil(directives.personaAt + STW_SUPERVISE.personaCooldown - game.time));
  const units = STW_SUPERVISE_UNITS[race] ?? [];
  const [draft, setDraft] = useState<{ type: string; weight: 1 | 2 | 3 }[]>(() => directives.mix.map((item) => ({ ...item })));
  const slots = Array.from({ length: STW_SUPERVISE.mixMax }, (_, index) => draft[index] ?? { type: "", weight: (index === 0 ? 3 : index === 1 ? 2 : 1) as 1 | 2 | 3 });
  const setSlot = (index: number, patch: Partial<{ type: string; weight: 1 | 2 | 3 }>) => {
    const next = slots.map((item, at) => (at === index ? { ...item, ...patch } : item));
    setDraft(next.filter((item) => item.type));
  };
  const chosen = slots.filter((item) => item.type);
  const changed = JSON.stringify(chosen) !== JSON.stringify(directives.mix);
  const holdLeft = directives.holdUntil !== undefined ? Math.max(0, Math.ceil(directives.holdUntil - game.time)) : 0;
  const hasNatural = game.buildings.some((building) => building.side === "player" && building.base === "natural" && STW_RACES[race].base === building.type);
  const recent = game.log.filter((entry) => entry.side === "player" && /^(감독 지시|AI 보정)/.test(entry.text)).slice(-3).reverse();
  const economy = (directives.economy ?? "balanced") as keyof typeof ECONOMY_LABEL;
  const target = (directives.target ?? "fight") as keyof typeof TARGET_LABEL;
  const tabs: [SupervisorTab, string][] = [["orders", "지시"], ["economy", "운영"], ["info", "정보"]];
  return (
    <section className="stw-panel stw-supervise" aria-label="감독 패널" inert={locked || undefined}>
      <nav className="stw-tabs">
        {tabs.map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      <div className="stw-panel-body" key={tab}>
        {tab === "orders" ? (
          <>
            <div className="stw-supervise-orders">
              <button type="button" className="stw-primary" onClick={() => issue({ type: "directive", kind: "attack" }, "총공격을 지시했습니다")}>지금 총공격</button>
              <button type="button" className="stw-secondary" onClick={() => issue({ type: "directive", kind: "hold", seconds: STW_SUPERVISE.holdSeconds }, "수비를 지시했습니다")}>
                {holdLeft ? `수비 중 · ${holdLeft}초` : `후퇴·수비 ${STW_SUPERVISE.holdSeconds}초`}
              </button>
            </div>
            <h3 className="stw-section">공격 목표</h3>
            <div className="stw-segment stw-supervise-two" role="radiogroup" aria-label="공격 목표">
              {STW_SUPERVISE.targets.map((id) => {
                const key = id as keyof typeof TARGET_LABEL;
                return <button key={id} type="button" role="radio" aria-checked={target === key} className={target === key ? "active" : ""} onClick={() => issue({ type: "directive", kind: "target", value: key })}>{TARGET_LABEL[key][0]}</button>;
              })}
            </div>
            <p className="stw-hint">{TARGET_LABEL[target][1]}</p>
            <h3 className="stw-section">집결 위치</h3>
            <div className="stw-segment" role="radiogroup" aria-label="집결 위치">
              {STW_SUPERVISE.rallies.map((id) => {
                const key = id as keyof typeof RALLY_LABEL;
                return <button key={id} type="button" role="radio" aria-checked={directives.rally === key} className={directives.rally === key ? "active" : ""} onClick={() => issue({ type: "directive", kind: "rally", value: key })}>{RALLY_LABEL[key]}</button>;
              })}
            </div>
            <p className="stw-hint">{directives.rally ? "기지가 공격받으면 AI가 먼저 병력을 불러들입니다." : "고르지 않으면 AI가 앞마당 유무와 경계 상황에 맞춰 정합니다."}</p>
            <h3 className="stw-section">정찰</h3>
            <div className="stw-supervise-orders">
              <button type="button" className="stw-secondary" onClick={() => issue({ type: "directive", kind: "scout", target: "main" }, "본진 정찰을 보냈습니다")}>본진 정찰</button>
              <button type="button" className="stw-secondary" onClick={() => issue({ type: "directive", kind: "scout", target: "resources" }, "자원 정찰을 보냈습니다")}>자원 정찰</button>
            </div>
            {recent.length ? <ul className="stw-supervise-log">{recent.map((entry) => <li key={entry.id}><time>{stwClock(entry.time)}</time>{entry.text}</li>)}</ul> : null}
          </>
        ) : null}
        {tab === "economy" ? (
          <>
            <h3 className="stw-section">전략</h3>
            <label className="stw-supervise-field">
              <span>{current ? current.name : "정하는 중"}</span>
              <select aria-label="전략 바꾸기" value={side.persona ?? ""} disabled={wait > 0} onChange={(event) => issue({ type: "directive", kind: "persona", persona: event.target.value }, "전략을 바꿨습니다")}>
                {personas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <p className="stw-hint">{wait > 0 ? `${wait}초 뒤에 다시 바꿀 수 있습니다. ` : ""}{current?.note ?? ""}</p>

            <h3 className="stw-section">주력 구성</h3>
            <div className="stw-supervise-mix">
              {slots.map((item, index) => (
                <div key={index} className="stw-supervise-slot">
                  <select aria-label={`구성 ${index + 1}번 유닛`} value={item.type} onChange={(event) => setSlot(index, { type: event.target.value })}>
                    <option value="">{index === 0 ? "전략 기본 구성" : "없음"}</option>
                    {units.map((type) => <option key={type} value={type} disabled={slots.some((other, at) => at !== index && other.type === type)}>{STW_UNITS[type as keyof typeof STW_UNITS].name}</option>)}
                  </select>
                  <div className="stw-segment" role="radiogroup" aria-label={`구성 ${index + 1}번 비중`}>
                    {MIX_WEIGHTS.map(([weight, label]) => (
                      <button key={weight} type="button" role="radio" aria-checked={item.weight === weight} className={item.weight === weight ? "active" : ""} disabled={!item.type} onClick={() => setSlot(index, { weight })}>{label}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="stw-primary" disabled={!changed} onClick={() => issue({ type: "directive", kind: "mix", mix: chosen }, chosen.length ? "주력 구성을 바꿨습니다" : "전략의 기본 구성으로 돌렸습니다")}>
              {chosen.length ? "이 구성으로 생산" : "전략 기본 구성으로"}
            </button>
            {side.mixStatus?.length ? <ul className="stw-supervise-status">{side.mixStatus.map((text) => <li key={text}>{text}</li>)}</ul> : null}
            <label className="stw-supervise-check">
              <input type="checkbox" checked={directives.correct !== false} onChange={(event) => issue({ type: "directive", kind: "correct", value: event.target.checked })} />
              <span>AI 보정 허용 · 구성에 없어도 위급하면 탐지·대공 유닛을 섞고, 기지가 공격받으면 다른 생산 건물도 돌립니다</span>
            </label>

            <h3 className="stw-section">운영 성향</h3>
            <div className="stw-segment" role="radiogroup" aria-label="운영 성향">
              {STW_SUPERVISE.postures.map((id) => {
                const key = id as keyof typeof POSTURE_LABEL;
                return <button key={id} type="button" role="radio" aria-checked={directives.posture === id} className={directives.posture === id ? "active" : ""} onClick={() => issue({ type: "directive", kind: "posture", value: key })}>{POSTURE_LABEL[key][0]}</button>;
              })}
            </div>
            <p className="stw-hint">{POSTURE_LABEL[(directives.posture ?? "balanced") as keyof typeof POSTURE_LABEL][1]}</p>

            <h3 className="stw-section">경제</h3>
            <div className="stw-segment" role="radiogroup" aria-label="경제 우선순위">
              {STW_SUPERVISE.economies.map((id) => {
                const key = id as keyof typeof ECONOMY_LABEL;
                return <button key={id} type="button" role="radio" aria-checked={economy === key} className={economy === key ? "active" : ""} onClick={() => issue({ type: "directive", kind: "economy", value: key })}>{ECONOMY_LABEL[key][0]}</button>;
              })}
            </div>
            <p className="stw-hint">{ECONOMY_LABEL[economy][1]}</p>
            <button type="button" className="stw-secondary" disabled={hasNatural || directives.expandAt !== undefined} onClick={() => issue({ type: "directive", kind: "expand" }, "확장을 지시했습니다")}>
              {hasNatural ? "확장할 자리 없음 · 앞마당 있음" : directives.expandAt !== undefined ? "앞마당 확장 준비 중" : "앞마당 확장 서둘러"}
            </button>
          </>
        ) : null}
        {tab === "info" ? (
          <>
            <h3 className="stw-section">상대 정보 · AI가 본 것</h3>
            <SupervisorIntel game={game} />
            <h3 className="stw-section">지시 기록</h3>
            <DirectiveTimeline game={game} />
          </>
        ) : null}
      </div>
    </section>
  );
}

/** 관전 패널: 조작 탭 대신 양쪽 진영의 전략·자원·인구·병력 구성을 나란히 보여 준다(누를 것이 없다). */
function SpectatorPanel({ game, speed, onSpeed }: { game: StwState; speed: WatchSpeed; onSpeed: (speed: WatchSpeed) => void }) {
  return (
    <section className="stw-panel stw-watch" aria-label="양쪽 진영 현황">
      <div className="stw-watch-speed">
        <span id="stw-watch-speed-label">경기 속도</span>
        <div className="stw-segment" role="radiogroup" aria-labelledby="stw-watch-speed-label">
          {WATCH_SPEEDS.map((item) => (
            <button key={item} type="button" role="radio" aria-checked={speed === item} className={speed === item ? "active" : ""} onClick={() => onSpeed(item)}>×{item}</button>
          ))}
        </div>
      </div>
      <div className="stw-panel-body stw-watch-body">
        {WATCH_SIDES.map((side) => {
          const record = game.sides[side];
          const supply = stwSupply(game, side) as { used: number; cap: number };
          const income = stwIncome(game, side) as { minerals: number; gas: number };
          const counts = new Map<string, number>();
          for (const unit of game.units) {
            const def = STW_UNITS[unit.type as keyof typeof STW_UNITS] as { worker?: boolean };
            if (unit.side !== side || unit.hp <= 0 || def.worker) continue;
            counts.set(unit.type, (counts.get(unit.type) ?? 0) + 1);
          }
          const mix = [...counts.entries()].sort((a, b) => b[1] - a[1]);
          const total = mix.reduce((sum, [, count]) => sum + count, 0);
          const buildings = game.buildings.filter((building) => building.side === side && building.hp > 0).length;
          return (
            <article key={side} className={`stw-watch-side ${side}`}>
              <h3><i aria-hidden="true" />{watchLabel(game, side)}</h3>
              <p className="stw-watch-plan">전략 · {watchStrategy(game, side)}</p>
              {watchRead(game, side) ? <p className="stw-watch-read">상대 전략 읽기 · {watchRead(game, side)}</p> : null}
              <dl>
                <div className="wide"><dt>광물</dt><dd>{Math.floor(record.minerals)} <em>+{income.minerals}</em></dd></div>
                <div className="wide"><dt>가스</dt><dd>{Math.floor(record.gas)} <em>+{income.gas}</em></dd></div>
                <div className="wide"><dt>인구</dt><dd>{supply.used}/{supply.cap}</dd></div>
                <div><dt>일꾼</dt><dd>{record.probes}</dd></div>
                <div><dt>건물</dt><dd>{buildings}</dd></div>
                <div><dt>연구</dt><dd>{researchDone(game, side)}</dd></div>
              </dl>
              <p className="stw-watch-army"><b>병력 {total}</b>{mix.length ? ` · ${mix.slice(0, 6).map(([type, count]) => `${STW_UNITS[type as keyof typeof STW_UNITS].name} ${count}`).join(" · ")}` : ""}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function researchDone(game: StwState, side: "player" | "enemy") {
  return Object.values(game.sides[side].research).filter((status) => status === "done").length;
}

/** 결과 화면의 병력 가치 추이: 10초마다 기록한 양쪽 병력 가치(광물 + 가스, 일꾼 제외)를 선 두 개로. */
function ArmyChart({ game }: { game: StwState }) {
  const history = game.history ?? [];
  if (history.length < 2) return null;
  const width = 300;
  const height = 96;
  // 실험실처럼 중간 시각에서 시작한 경기도 첫 기록부터 그린다.
  const start = history[0].t;
  const span = Math.max(1, history.at(-1)!.t - start);
  const top = Math.max(100, ...history.map((point) => Math.max(point.player.army, point.enemy.army)));
  const line = (side: "player" | "enemy") => history.map((point) => `${(((point.t - start) / span) * width).toFixed(1)},${(height - (point[side].army / top) * (height - 6) - 3).toFixed(1)}`).join(" ");
  const peak = (side: "player" | "enemy") => Math.max(...history.map((point) => point[side].army));
  return (
    <figure className="stw-result-chart">
      <figcaption>병력 가치 추이 <span className="mine">● 나 최고 {peak("player")}</span> <span className="theirs">● 적 최고 {peak("enemy")}</span></figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`병력 가치 추이. 나의 최고 ${peak("player")}, 적의 최고 ${peak("enemy")}`} preserveAspectRatio="none">
        <polyline className="theirs" points={line("enemy")} />
        <polyline className="mine" points={line("player")} />
      </svg>
      <div className="stw-result-axis"><span>{stwClock(start)}</span><span>{stwClock(game.time)}</span></div>
    </figure>
  );
}

/** 게임 판: 단일 HTML 빌드는 빌드 스크립트가 넣는 커밋·날짜, 웹 빌드는 빌드한 커밋과 배포 번호. */
declare const __STW_BUILD__: string | undefined;
const STW_BUILD = typeof __STW_BUILD__ === "string"
  ? __STW_BUILD__
  : `웹 빌드 · 커밋 ${PAPEROID_GIT_SHA}${PAPEROID_BUILD_ID !== PAPEROID_GIT_SHA && !PAPEROID_GIT_SHA.startsWith(PAPEROID_BUILD_ID) ? ` · 배포 ${PAPEROID_BUILD_ID}` : ""}`;

type ReportKind = "bug" | "ai";

/** 리포트에 붙일 기기 정보와 복사한 때. */
function reportEnv() {
  const screen = typeof window === "undefined" ? "" : ` · 화면 ${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio}`;
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  return { build: STW_BUILD, device: `${agent}${screen}`, copiedAt: new Date().toLocaleString("ko-KR") };
}

/** 클립보드에 쓴다. 막혀 있으면(앱 안 화면 등) 숨은 입력칸으로 한 번 더 시도한다. */
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 아래 방법으로 넘어간다.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

/**
 * 결과 화면의 리포트 창.
 * - 버그 리포트: 겪은 일을 적을 칸과 함께 경기 정보·명령·최근 기록·재현 코드를 복사한다.
 * - AI 개선 자료: 진 AI의 운영과 이긴 쪽 비교, 큰 교전, 자동 진단, 재현 코드를 복사한다.
 * 자동 복사가 막히면 글을 보여 주고 직접 복사하게 한다.
 */
function ReportPanel({ game, kind, onClose }: { game: StwState; kind: ReportKind; onClose: () => void }) {
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const [env] = useState(reportEnv);
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const text = useMemo(
    () => (kind === "bug" ? (stwBugReport(game, { ...env, note: note.trim() }) as string) : ((stwAiReport(game, env) as string | null) ?? "")),
    [env, game, kind, note],
  );
  useEffect(() => {
    if (status !== "manual" || !areaRef.current) return;
    areaRef.current.focus();
    areaRef.current.select();
  }, [status]);
  const copy = async () => setStatus((await copyText(text)) ? "copied" : "manual");
  const title = kind === "bug" ? "버그 리포트" : "AI 개선 자료";
  return (
    <div className="stw-overlay stw-overlay-full stw-report" role="dialog" aria-modal="true" aria-labelledby="stw-report-title">
      <section>
        <h2 id="stw-report-title">{title}</h2>
        <p>
          {kind === "bug"
            ? "경기 설정·결과 흐름·내 명령·최근 기록과, 이 경기를 처음부터 똑같이 다시 돌릴 수 있는 재현 코드를 복사합니다. 개선 요청 대화에 그대로 붙여 넣어 주세요."
            : "진 AI의 빌드 순서·일꾼·자원·병력 구성과 이긴 쪽의 운영, 큰 교전, 자동 진단, 재현 코드를 복사합니다. AI 개선 요청 대화에 붙여 넣어 주세요."}
        </p>
        {kind === "bug" ? (
          <label className="stw-report-note">
            <span>무슨 일이 있었나요? (선택)</span>
            <textarea value={note} rows={3} placeholder="예: 7분쯤 드라군이 앞마당에서 멈춰 움직이지 않았어요" onChange={(event) => { setNote(event.target.value); setStatus("idle"); }} />
          </label>
        ) : null}
        <button type="button" className="stw-primary" onClick={copy}>{status === "copied" ? "복사했습니다 ✓" : "클립보드에 복사"}</button>
        {status === "manual" ? <p className="stw-report-warn">이 화면에서는 자동 복사가 막혀 있습니다. 아래 글을 전체 선택해 복사해 주세요.</p> : null}
        <details className="stw-report-text" open={status === "manual"}>
          <summary>내용 보기 ({text.length.toLocaleString("en-US")}자)</summary>
          <textarea ref={areaRef} readOnly value={text} rows={10} onFocus={(event) => event.currentTarget.select()} />
        </details>
        <button type="button" className="stw-secondary" onClick={onClose}>닫기</button>
      </section>
    </div>
  );
}

/**
 * 일시정지 화면의 리포트 복사: 경기가 끝나기를 기다리지 않고 지금까지의 버그 리포트(흐름·명령·기록·지금 상태·재현 코드)를 바로 복사한다.
 * 재현 코드는 이 시각에서 멈추도록 남는다. 자동 복사가 막히면 리포트 창을 열어 직접 복사하게 한다.
 */
function PauseReportButton({ game }: { game: StwState }) {
  const [status, setStatus] = useState<"idle" | "copied">("idle");
  const [panel, setPanel] = useState(false);
  const copy = async () => {
    const ok = await copyText(stwBugReport(game, reportEnv()) as string);
    if (ok) setStatus("copied");
    else setPanel(true);
  };
  return (
    <>
      <button type="button" className="stw-secondary" onClick={copy}>{status === "copied" ? `복사했습니다 ✓ (${stwClock(game.time)})` : "리포트 데이터 복사"}</button>
      <button type="button" className="stw-link" onClick={() => setPanel(true)}>메모를 붙여 복사하거나 내용 보기</button>
      {panel ? <ReportPanel game={game} kind="bug" onClose={() => setPanel(false)} /> : null}
    </>
  );
}

/** 결과 화면의 오늘의 대전 줄: 기록과 순위, 올리는 중·실패 안내. 진 경기는 순위표에 오르지 않는다. */
function DailyResult({ game, daily }: { game: StwState; daily: DailyResultProps }) {
  const submission = daily.submission;
  if (game.winner !== "player") return <p className="stw-result-record stw-daily-result">이겨야 순위표에 오릅니다. 같은 조건으로 몇 번이든 다시 도전할 수 있습니다.</p>;
  if (!submission || submission.status === "sending") return <p className="stw-result-record stw-daily-result" role="status">기록 {stwDailyClock(Math.round(game.time * 10))} · 순위표에 올리는 중입니다.</p>;
  if (submission.status === "failed") {
    return (
      <p className="stw-result-record stw-daily-result failed" role="status">
        기록 {stwDailyClock(submission.elapsedTicks)} · {submission.message}
        <button type="button" className="stw-secondary" onClick={daily.onResend}>다시 보내기</button>
      </p>
    );
  }
  const best = submission.best ?? submission.elapsedTicks;
  return (
    <p className="stw-result-record stw-daily-result saved" role="status">
      기록 {stwDailyClock(submission.elapsedTicks)} · {submission.improved ? `오늘 ${submission.rank}위에 올랐습니다` : `오늘의 내 최고 기록은 ${stwDailyClock(best)} (${submission.rank}위)`}
    </p>
  );
}

type DailyResultProps = { submission: StwDailySubmission | null; onRetry: () => void; onResend: () => void };

function ResultOverlay({ game, record, onMenu, onExit, replayMatched = null, daily = null }: { game: StwState; record: BattleRecord; onMenu: () => void; onExit: () => void; replayMatched?: boolean | null; daily?: DailyResultProps | null }) {
  const [report, setReport] = useState<ReportKind | null>(null);
  const aiLost = stwLosingAiSides(game).length > 0;
  const won = game.winner === "player";
  const draw = game.winner === "draw";
  const mine = game.sides.player.stats;
  const theirs = game.sides.enemy.stats;
  const persona = game.sides.enemy.persona;
  const switched = game.sides.enemy.ai?.switched;
  const matchup = `${raceOf(game, "player").name} vs ${raceOf(game, "enemy").name}`;
  const best = record.best[game.difficulty];
  // 실험실 경기는 연습이라 다음 판 팁을 띄우지 않는다.
  // AI 대 AI 관전 경기는 내 승패가 아니라 이긴 진영을 알리고, 팁·기록 없이 양쪽 전략을 함께 적는다.
  // 다시 보기는 내 지난 경기라 결과는 평소처럼(승리·패배) 적되, 전적·팁은 건드리지 않는다.
  const replaying = Boolean(game.replayView);
  const spectating = Boolean(game.spectate) && !replaying;
  const nextTips = useMemo(() => (game.lab || game.spectate ? [] : stwResultTips(game)), [game]);
  const newBest = !game.lab && !spectating && !replaying && won && best !== undefined && Math.round(game.time) <= best;
  // 세 번째 값이 true인 줄은 적을수록 낫다(굵게 표시할 쪽이 반대).
  const rows: [string, number, number, boolean?][] = [
    ["채취 광물", Math.floor(mine.minerals), Math.floor(theirs.minerals)],
    ["채취 가스", Math.floor(mine.gas), Math.floor(theirs.gas)],
    ["생산 유닛", mine.produced, theirs.produced],
    ["잃은 유닛", mine.lost, theirs.lost, true],
    ["잃은 병력 가치", Math.round(mine.valueLost ?? 0), Math.round(theirs.valueLost ?? 0), true],
    ["파괴한 건물", mine.buildingsDestroyed, theirs.buildingsDestroyed],
    ["처치한 일꾼", mine.workersKilled ?? 0, theirs.workersKilled ?? 0],
    ["최대 인구", mine.supplyPeak ?? 0, theirs.supplyPeak ?? 0],
    ["마법 사용", (mine.spells ?? 0) + mine.storms, (theirs.spells ?? 0) + theirs.storms],
    ["완료한 연구", researchDone(game, "player"), researchDone(game, "enemy")],
  ];
  if ((mine.repaired ?? 0) + (theirs.repaired ?? 0) > 0) rows.push(["SCV 수리 체력", Math.round(mine.repaired ?? 0), Math.round(theirs.repaired ?? 0)]);
  return (
    <div className="stw-overlay stw-overlay-full stw-result" role="dialog" aria-modal="true" aria-labelledby="stw-result-title">
      <section className={spectating ? (draw ? "draw" : "won") : won ? "won" : draw ? "draw" : "lost"}>
        <small>{game.lab ? "실험실 · " : ""}{daily ? "오늘의 대전 · " : ""}{replaying ? "다시 보기 · " : ""}{spectating ? "AI vs AI" : won ? "VICTORY" : draw ? "DRAW" : "DEFEAT"}</small>
        <h2 id="stw-result-title">{spectating ? (draw ? "자원 고갈 무승부" : `${watchLabel(game, won ? "player" : "enemy")} 승리`) : won ? "적 본진 함락" : draw ? "자원 고갈 무승부" : "아군 본진 함락"}</h2>
        <div className="stw-result-time">
          <span>경기 시간</span>
          <b>{stwClock(game.time)}</b>
          {newBest ? <em>최단 승리 기록</em> : won && best !== undefined && !game.lab && !spectating && !replaying ? <em className="quiet">최단 {stwClock(best)}</em> : null}
        </div>
        {/* 오늘의 대전: 기록과 순위는 경기 시간 바로 아래에 둬 내리지 않아도 보인다. */}
        {daily ? <DailyResult game={game} daily={daily} /> : null}
        {spectating ? <p>{mapOf(game).name} · {WATCH_SIDES.map((side) => `${watchLabel(game, side)}: ${watchStrategy(game, side)}`).join(" / ")}</p> : (
        <p>
          {STW_DIFFICULTIES[game.difficulty].name} · {mapOf(game).name} · {matchup}
          {persona ? ` · 상대 전략: ${STW_AI_PERSONAS[switched ? switched.from as keyof typeof STW_AI_PERSONAS : persona].name}` : ""}
          {switched ? ` → ${stwClock(switched.at)}에 ${withKoreanDirection(STW_AI_PERSONAS[switched.to as keyof typeof STW_AI_PERSONAS].name)} 전환` : ""}
        </p>
        )}
        <ArmyChart game={game} />
        <table className="stw-result-table">
          <thead><tr><th scope="col">항목</th><th scope="col" className="mine">{spectating ? "파랑" : "나"}</th><th scope="col" className="theirs">{spectating ? "빨강" : "적"}</th></tr></thead>
          <tbody>
            {rows.map(([label, a, b, lowerIsBetter]) => {
              const better = a === b ? null : (a > b) !== Boolean(lowerIsBetter) ? "mine" : "theirs";
              return <tr key={label}><th scope="row">{label}</th><td className={better === "mine" ? "lead" : undefined}>{a}</td><td className={better === "theirs" ? "lead" : undefined}>{b}</td></tr>;
            })}
          </tbody>
        </table>
        {nextTips.length ? (
          <div className="stw-result-tips">
            <b>다음 판 팁</b>
            <ul>{nextTips.map((text) => <li key={text}>{text}</li>)}</ul>
          </div>
        ) : null}
        {game.supervise ? (
          <div className="stw-result-supervise">
            <h3>지시 기록</h3>
            <DirectiveTimeline game={game} limit={12} />
          </div>
        ) : null}
        {game.supervise ? <p className="stw-result-record">감독전은 일반 전적과 최근 경기에 넣지 않고 따로 셉니다.</p> : daily ? <p className="stw-result-record">오늘의 대전은 전적과 최근 경기에 넣지 않습니다.</p> : replaying ? <p className="stw-result-record">다시 보기는 전적에 넣지 않습니다.{replayMatched === false ? " 게임 판이 바뀌어 실제 경기와 다르게 흘러갔을 수 있습니다." : ""}</p> : spectating ? <p className="stw-result-record">AI 대 AI 경기는 전적에 넣지 않습니다.</p> : game.lab ? <p className="stw-result-record">실험 경기는 전적에 넣지 않습니다.</p> : <p className="stw-result-record">전적 {record.wins}승 {record.losses}패</p>}
        <div className={aiLost ? "stw-result-tools" : "stw-result-tools one"}>
          <button type="button" className="stw-secondary" onClick={() => setReport("bug")}>버그 리포트</button>
          {aiLost ? <button type="button" className="stw-secondary" onClick={() => setReport("ai")}>AI 개선 자료</button> : null}
        </div>
        {/* 나가는 버튼은 결과 창 맨 아래에 붙여, 통계·팁을 내리지 않아도 늘 보인다. */}
        <div className={daily ? "stw-result-nav daily" : "stw-result-nav"}>
          {daily ? <button type="button" className="stw-primary" onClick={daily.onRetry}>다시 도전</button> : null}
          <button type="button" className={daily ? "stw-secondary" : "stw-primary"} onClick={onMenu}>{game.lab ? "실험실로" : spectating ? "AI vs AI 설정으로" : "스타드래프트 메인으로"}</button>
          <button type="button" className="stw-secondary" onClick={onExit}>게임 목록으로</button>
        </div>
      </section>
      {report ? <ReportPanel game={game} kind={report} onClose={() => setReport(null)} /> : null}
    </div>
  );
}

/** 메뉴의 이어하기 카드: 저장된 경기의 종족·난이도·진행 시간. */
const readClock = () => Date.now();

/** "3분 전", "2일 전" 같은 지난 시간 표시. */
function agoLabel(at: number, now: number) {
  const minutes = Math.max(0, Math.round((now - at) / 60000));
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}시간 전`;
  return `${Math.round(minutes / (60 * 24))}일 전`;
}

const HISTORY_RESULT = { won: "승", lost: "패", draw: "무" } as const;
/** 처음에 보여 주는 최근 경기 수. 나머지는 "더 보기"로 편다. */
const HISTORY_PREVIEW = 3;

/** 메인 화면의 "최근 경기": 끝난 경기의 결과·조건을 보여 주고, 재현 코드가 있으면 다시 본다. */
function HistoryList({ history, onReplay }: { history: HistoryEntry[]; onReplay: (entry: HistoryEntry) => void }) {
  const [open, setOpen] = useState(false);
  // 지난 시간 표시는 메인 화면을 연 때의 시각으로 계산한다(렌더마다 시각을 읽지 않는다).
  const [now] = useState(readClock);
  if (!history.length) return null;
  const summary = stwHistorySummary(history) as { total: number; wins: number; losses: number; draws: number; byRace: Record<string, { wins: number; losses: number; draws: number }> };
  const shown = open ? history : history.slice(0, HISTORY_PREVIEW);
  return (
    <section className="stw-history" aria-label="최근 경기">
      <header>
        <h3 className="stw-section">최근 경기</h3>
        <span>{summary.total}경기 {summary.wins}승 {summary.losses}패{summary.draws ? ` ${summary.draws}무` : ""}</span>
      </header>
      <p className="stw-history-races">
        {RACE_IDS.filter((race) => summary.byRace[race]).map((race) => `${STW_RACES[race].name} ${summary.byRace[race].wins}승 ${summary.byRace[race].losses}패`).join(" · ")}
      </p>
      <ul>
        {shown.map((entry) => {
          const map = (STW_MAPS as Record<string, { name: string }>)[entry.map];
          const persona = entry.persona ? (STW_AI_PERSONAS as unknown as Record<string, { name: string }>)[entry.persona]?.name : null;
          return (
            <li key={entry.id} className={entry.result}>
              <b aria-label={entry.result === "won" ? "승리" : entry.result === "lost" ? "패배" : "무승부"}>{HISTORY_RESULT[entry.result]}</b>
              <div>
                <strong>{STW_RACES[entry.races.player].name} vs {STW_RACES[entry.races.enemy].name} · {STW_DIFFICULTIES[entry.difficulty].name}{map && entry.map !== "plain" ? ` · ${map.name}` : ""}</strong>
                <span>{persona ? `상대 ${persona} · ` : ""}{stwClock(entry.time)} · {agoLabel(entry.at, now)}{entry.replay && entry.build !== STW_BUILD ? " · 예전 판" : ""}</span>
              </div>
              {entry.replay
                ? <button type="button" className="stw-secondary" onClick={() => onReplay(entry)} aria-label={`${STW_RACES[entry.races.player].name} vs ${STW_RACES[entry.races.enemy].name} ${stwClock(entry.time)} 경기 다시 보기`}>다시 보기</button>
                : <em>기록만</em>}
            </li>
          );
        })}
      </ul>
      {history.length > HISTORY_PREVIEW ? <button type="button" className="stw-history-more" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? "접기" : `더 보기 (${history.length - HISTORY_PREVIEW})`}</button> : null}
    </section>
  );
}

function ResumeCard({ saved, onResume, onDiscard }: { saved: SavedBattle; onResume: () => void; onDiscard: () => void }) {
  const game = saved.state;
  const enemy = game.hiddenEnemyRace && !game.sides.player.intel?.race ? "?" : raceOf(game, "enemy").name;
  const minutes = saved.minutesAgo;
  const ago = minutes === null ? "" : minutes < 1 ? " · 방금 저장" : minutes < 60 ? ` · ${minutes}분 전 저장` : ` · ${Math.round(minutes / 60)}시간 전 저장`;
  return (
    <section className="stw-resume" aria-label="멈춘 전투">
      <div>
        <small>멈춘 전투</small>
        <b>{raceOf(game).name} vs {enemy} · {STW_DIFFICULTIES[game.difficulty].name}{mapOf(game).id === "plain" ? "" : ` · ${mapOf(game).name}`}</b>
        <span>{stwClock(game.time)} 진행{ago}</span>
      </div>
      <button type="button" className="stw-primary" onClick={onResume}>이어하기</button>
      <button type="button" className="stw-secondary" onClick={onDiscard} aria-label="저장된 전투 지우기">지우기</button>
    </section>
  );
}
