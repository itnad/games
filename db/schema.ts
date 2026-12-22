import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const gameSuggestions = sqliteTable("game_suggestions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  completedAt: text("completed_at"),
});

export const mudflatDailyResults = sqliteTable("mudflat_daily_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  challengeDate: text("challenge_date").notNull(),
  participantId: text("participant_id").notNull(),
  displayName: text("display_name").notNull(),
  stage: integer("stage").notNull(),
  seed: integer("seed").notNull(),
  score: integer("score").notNull(),
  caught: integer("caught").notNull(),
  elapsed: integer("elapsed").notNull(),
  remainingHp: integer("remaining_hp").notNull(),
  bossCaught: integer("boss_caught", { mode: "boolean" }).notNull().default(false),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  // 점수 페이스: 10초마다의 점수를 담은 JSON 배열 문자열([10초 시점, 20초 시점, …]). 이 기능 이전의 기록은 null.
  pace: text("pace"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("mudflat_daily_results_date_participant_unique").on(table.challengeDate, table.participantId),
  index("mudflat_daily_results_ranking_index").on(table.challengeDate, table.completed, table.score),
]);

// 일반 원정 순위. period는 주간(KST 월요일 날짜) 또는 "all"(역대)이고, 참가자마다 기간별·플레이 방식(직접/감독모드)별 최고 기록 하나만 남긴다.
export const mudflatExpeditionResults = sqliteTable("mudflat_expedition_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  period: text("period").notNull(),
  participantId: text("participant_id").notNull(),
  displayName: text("display_name").notNull(),
  clearedStages: integer("cleared_stages").notNull(),
  score: integer("score").notNull(),
  caught: integer("caught").notNull(),
  level: integer("level").notNull(),
  skills: text("skills").notNull().default("[]"),
  rescues: integer("rescues").notNull().default(0),
  // AI 감독모드 원정 기록. 같은 참가자라도 직접 플레이 기록과 감독모드 기록은 기간마다 따로 한 행씩 둔다.
  supervised: integer("supervised", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("mudflat_expedition_results_period_participant_mode_unique").on(table.period, table.participantId, table.supervised),
  index("mudflat_expedition_results_ranking_index").on(table.period, table.clearedStages, table.score),
]);

export const baksalDailyResults = sqliteTable("baksal_daily_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  challengeDate: text("challenge_date").notNull(),
  participantId: text("participant_id").notNull(),
  displayName: text("display_name").notNull(),
  seed: integer("seed").notNull(),
  bpm: integer("bpm").notNull(),
  reinforced: integer("reinforced", { mode: "boolean" }).notNull().default(false),
  score: integer("score").notNull(),
  roomsCleared: integer("rooms_cleared").notNull(),
  maxCombo: integer("max_combo").notNull(),
  remainingHp: integer("remaining_hp").notNull(),
  purified: integer("purified").notNull(),
  dodges: integer("dodges").notNull(),
  ttak: integer("ttak").notNull(),
  judged: integer("judged").notNull(),
  completed: integer("completed", { mode: "boolean" }).notNull().default(false),
  lenient: integer("lenient", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("baksal_daily_results_date_participant_unique").on(table.challengeDate, table.participantId),
  index("baksal_daily_results_ranking_index").on(table.challengeDate, table.score),
]);

export const stardraftDailyResults = sqliteTable("stardraft_daily_results", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  challengeDate: text("challenge_date").notNull(),
  // 내 종족: 날마다 종족별로 대전이 하나씩 열리고, 순위표도 종족별로 따로다.
  playerRace: text("player_race").notNull().default(""),
  participantId: text("participant_id").notNull(),
  displayName: text("display_name").notNull(),
  seed: integer("seed").notNull(),
  // 승리까지 걸린 경기 시간(틱, 0.1초)과 잃은 병력 가치. 순위는 시간이 짧은 순, 같으면 잃은 가치가 적은 순이다.
  elapsedTicks: integer("elapsed_ticks").notNull(),
  lostValue: integer("lost_value").notNull(),
  // 그 경기를 다시 돌릴 수 있는 재현 코드(JSON)와 기록한 게임 판.
  build: text("build").notNull().default(""),
  replay: text("replay").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("stardraft_daily_results_date_race_participant_unique").on(table.challengeDate, table.playerRace, table.participantId),
  index("stardraft_daily_results_race_ranking_index").on(table.challengeDate, table.playerRace, table.elapsedTicks),
]);
