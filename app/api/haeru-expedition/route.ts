import { and, asc, count, desc, eq, gt, lt, or } from "drizzle-orm";
import { getDb } from "../../../db";
import { mudflatExpeditionResults } from "../../../db/schema";
import { normalizeMudflatDailyName, validMudflatDailyParticipantId } from "../../mudflat-daily-challenge.js";
import {
  MUDFLAT_EXPEDITION_ALL_TIME,
  mudflatExpeditionRecordIsBetter,
  mudflatKstWeekStart,
  parseMudflatExpeditionSkills,
  validateMudflatExpeditionRecord,
} from "../../mudflat-expedition-ranking.js";

const LEADERBOARD_SIZE = 20;

function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("no such table") || message.includes("mudflat_expedition_results")) {
    return "원정 순위판을 준비하고 있습니다. 잠시 후 다시 시도해 주세요.";
  }
  return "원정 순위를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

type Row = typeof mudflatExpeditionResults.$inferSelect;

// 응답에는 참가자 ID를 싣지 않고, 기술은 [{ id, level }]로 풀어 준다.
function publicEntry(row: Row) {
  const { participantId: _hidden, skills, createdAt: _created, period: _period, supervised: _supervised, ...rest } = row;
  return { ...rest, skills: parseMudflatExpeditionSkills(skills) };
}

async function readRanking(period: string) {
  return getDb()
    .select()
    .from(mudflatExpeditionResults)
    .where(eq(mudflatExpeditionResults.period, period))
    .orderBy(desc(mudflatExpeditionResults.clearedStages), desc(mudflatExpeditionResults.score), desc(mudflatExpeditionResults.caught), asc(mudflatExpeditionResults.id))
    .limit(LEADERBOARD_SIZE);
}

// 내 순위 = 나보다 앞선 기록 수 + 1. 정렬 기준은 readRanking과 같다(성공 단계 → 점수 → 채집 수 → 먼저 남긴 기록).
async function readRank(period: string, record: Row) {
  const table = mudflatExpeditionResults;
  const [row] = await getDb()
    .select({ ahead: count() })
    .from(table)
    .where(and(
      eq(table.period, period),
      or(
        gt(table.clearedStages, record.clearedStages),
        and(eq(table.clearedStages, record.clearedStages), gt(table.score, record.score)),
        and(eq(table.clearedStages, record.clearedStages), eq(table.score, record.score), gt(table.caught, record.caught)),
        and(eq(table.clearedStages, record.clearedStages), eq(table.score, record.score), eq(table.caught, record.caught), lt(table.id, record.id)),
      ),
    ));
  return Number(row?.ahead ?? 0) + 1;
}

// 순위에 오른 참가자 수. 감독모드 기록은 등록마다 새 참가자라 한 명으로 센다.
async function readPlayers(period: string) {
  const [row] = await getDb().select({ total: count() }).from(mudflatExpeditionResults).where(eq(mudflatExpeditionResults.period, period));
  return Number(row?.total ?? 0);
}

// 직접 플레이는 기기의 참가자 ID로 기간마다 최고 기록 한 행이다. 감독모드는 등록할 때마다 새로 만든 참가자 ID를
// 쓰므로 매번 다른 사람처럼 새 행이 되고(이름 바꿔 다시 등록하면 같은 행), 순위에서는 직접 플레이와 똑같이 다룬다.
async function readParticipant(period: string, participantId: string | null, supervised: boolean) {
  if (!validMudflatDailyParticipantId(participantId)) return null;
  return (await getDb()
    .select()
    .from(mudflatExpeditionResults)
    .where(and(eq(mudflatExpeditionResults.period, period), eq(mudflatExpeditionResults.participantId, participantId as string), eq(mudflatExpeditionResults.supervised, supervised)))
    .limit(1))[0] ?? null;
}

async function rankedParticipant(period: string, row: Row | null) {
  return row ? { ...publicEntry(row), rank: await readRank(period, row) } : null;
}

async function readBoard(period: string, participantId: string | null, withLeaderboard: boolean, supervised = false) {
  return {
    period,
    players: await readPlayers(period),
    leaderboard: withLeaderboard ? (await readRanking(period)).map((row, index) => ({ ...publicEntry(row), rank: index + 1 })) : [],
    participant: await rankedParticipant(period, await readParticipant(period, participantId, supervised)),
  };
}

export async function GET(request: Request) {
  const week = mudflatKstWeekStart();
  try {
    const participantId = new URL(request.url).searchParams.get("participantId");
    return Response.json({
      week: await readBoard(week, participantId, true),
      allTime: await readBoard(MUDFLAT_EXPEDITION_ALL_TIME, participantId, true),
    }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: errorMessage(error), week }, { status: 500 });
  }
}

// 한 기간에 기록을 반영한다. 더 좋으면 기록 전체를 바꾸고, 아니면 이름만 새로 확정한 이름으로 바꾼다.
async function submitToPeriod(period: string, participantId: string, displayName: string, record: { clearedStages: number; score: number; caught: number; level: number; skills: { id: string; level: number }[]; rescues: number; supervised: boolean }) {
  const db = getDb();
  const values = { ...record, displayName, skills: JSON.stringify(record.skills) };
  const existing = await readParticipant(period, participantId, record.supervised);
  if (!existing) {
    const inserted = await db.insert(mudflatExpeditionResults).values({ period, participantId, ...values })
      .onConflictDoNothing({ target: [mudflatExpeditionResults.period, mudflatExpeditionResults.participantId, mudflatExpeditionResults.supervised] })
      .returning({ id: mudflatExpeditionResults.id });
    if (inserted.length > 0) return true;
  }
  const current = existing ?? await readParticipant(period, participantId, record.supervised);
  if (current && mudflatExpeditionRecordIsBetter(current, record)) {
    await db.update(mudflatExpeditionResults).set(values).where(eq(mudflatExpeditionResults.id, current.id));
    return true;
  }
  if (current && current.displayName !== displayName) {
    await db.update(mudflatExpeditionResults).set({ displayName }).where(eq(mudflatExpeditionResults.id, current.id));
  }
  return false;
}

export async function POST(request: Request) {
  const week = mudflatKstWeekStart();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const participantId = typeof payload.participantId === "string" ? payload.participantId : "";
    const displayName = normalizeMudflatDailyName(payload.displayName);
    if (!validMudflatDailyParticipantId(participantId) || !displayName || Array.from(displayName).length > 12) {
      return Response.json({ error: "기록 이름이나 기기 식별값이 올바르지 않습니다." }, { status: 400 });
    }
    const validated = validateMudflatExpeditionRecord(payload);
    if ("error" in validated) return Response.json({ error: validated.error }, { status: 400 });

    const improvedWeek = await submitToPeriod(week, participantId, displayName, validated.record);
    const improvedAllTime = await submitToPeriod(MUDFLAT_EXPEDITION_ALL_TIME, participantId, displayName, validated.record);
    return Response.json({
      accepted: true,
      improved: { week: improvedWeek, allTime: improvedAllTime },
      week: await readBoard(week, participantId, false, validated.record.supervised),
      allTime: await readBoard(MUDFLAT_EXPEDITION_ALL_TIME, participantId, false, validated.record.supervised),
    });
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 500 });
  }
}
