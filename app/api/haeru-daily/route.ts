import { and, asc, count, desc, eq, gt, lt, or } from "drizzle-orm";
import { getDb } from "../../../db";
import { mudflatDailyResults } from "../../../db/schema";
import {
  mudflatDailyChallengeForDate,
  mudflatDailyRecordIsBetter,
  mudflatPreviousKstDate,
  normalizeMudflatDailyName,
  normalizeMudflatDailyPace,
  parseMudflatDailyPace,
  validMudflatDailyParticipantId,
} from "../../mudflat-daily-challenge.js";

// 점수·채집 수·시간·체력은 게임 안 상한(조과통 용량 등)을 서버가 추정해 막지 않는다. 추정이 실제보다 낮으면
// 정상 기록이 거절되기 때문이다(예전 채집 상한 500은 오늘의 갯벌 조과통 용량 1,700보다 낮았다). 저장할 수 있는 정수인지만 확인한다.
const MAX_RECORD_VALUE = 999_999_999;

function errorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "오늘의 갯벌 기록을 불러오지 못했습니다.";
  if (message.includes("no such table") || message.includes("mudflat_daily_results")) {
    return "오늘의 갯벌 기록판을 준비하고 있습니다. 잠시 후 다시 시도해 주세요.";
  }
  return "오늘의 갯벌 기록을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.";
}

function integerInRange(value: unknown, minimum: number, maximum: number) {
  const numeric = Number(value);
  return Number.isInteger(numeric) && numeric >= minimum && numeric <= maximum ? numeric : null;
}

async function readRanking(challengeDate: string, limit = 20) {
  const db = getDb();
  return db
    .select({
      id: mudflatDailyResults.id,
      participantId: mudflatDailyResults.participantId,
      displayName: mudflatDailyResults.displayName,
      score: mudflatDailyResults.score,
      caught: mudflatDailyResults.caught,
      elapsed: mudflatDailyResults.elapsed,
      remainingHp: mudflatDailyResults.remainingHp,
      bossCaught: mudflatDailyResults.bossCaught,
    })
    .from(mudflatDailyResults)
    .where(and(eq(mudflatDailyResults.challengeDate, challengeDate), eq(mudflatDailyResults.completed, true)))
    .orderBy(desc(mudflatDailyResults.score), desc(mudflatDailyResults.caught), asc(mudflatDailyResults.elapsed), asc(mudflatDailyResults.id))
    .limit(limit);
}

type RankedRecord = { id: number; score: number; caught: number; elapsed: number; completed: boolean };

// 내 순위 = 나보다 앞선 귀환 기록 수 + 1. 상위 몇 명 안에서 찾지 않으므로 몇 위든 정확히 나온다.
// 정렬 기준은 readRanking과 같다(점수 → 채집 수 → 짧은 시간 → 먼저 남긴 기록).
async function readParticipantRank(challengeDate: string, record: RankedRecord | null) {
  if (!record?.completed) return null;
  const [row] = await getDb()
    .select({ ahead: count() })
    .from(mudflatDailyResults)
    .where(and(
      eq(mudflatDailyResults.challengeDate, challengeDate),
      eq(mudflatDailyResults.completed, true),
      or(
        gt(mudflatDailyResults.score, record.score),
        and(eq(mudflatDailyResults.score, record.score), gt(mudflatDailyResults.caught, record.caught)),
        and(eq(mudflatDailyResults.score, record.score), eq(mudflatDailyResults.caught, record.caught), lt(mudflatDailyResults.elapsed, record.elapsed)),
        and(eq(mudflatDailyResults.score, record.score), eq(mudflatDailyResults.caught, record.caught), eq(mudflatDailyResults.elapsed, record.elapsed), lt(mudflatDailyResults.id, record.id)),
      ),
    ));
  return Number(row?.ahead ?? 0) + 1;
}

async function readFinisherCount(challengeDate: string) {
  const [row] = await getDb()
    .select({ total: count() })
    .from(mudflatDailyResults)
    .where(and(eq(mudflatDailyResults.challengeDate, challengeDate), eq(mudflatDailyResults.completed, true)));
  return Number(row?.total ?? 0);
}

async function readParticipant(challengeDate: string, participantId: string | null) {
  if (!validMudflatDailyParticipantId(participantId)) return null;
  return (await getDb()
    .select()
    .from(mudflatDailyResults)
    .where(and(eq(mudflatDailyResults.challengeDate, challengeDate), eq(mudflatDailyResults.participantId, participantId as string)))
    .limit(1))[0] ?? null;
}

// 응답에는 참가자 ID를 싣지 않는다. 페이스 원문(JSON 문자열)도 빼고, 비교 상대의 것만 rival로 따로 보낸다.
function publicEntry<T extends { participantId: string; pace?: string | null }>(entry: T): Omit<T, "participantId" | "pace"> {
  const { participantId: _hidden, pace: _pace, ...rest } = entry;
  return rest;
}

// 점수 페이스 비교 상대: 오늘 1위 귀환 기록. 그 기록에 페이스가 없으면(이 기능 이전 기록) 비교하지 않는다.
// mine은 그 1위가 요청한 참가자 본인의 기록인지(화면에서 "내 최고"로 표시)만 알려 주고, 참가자 ID는 싣지 않는다.
async function readPaceRival(challengeDate: string, participantId: string | null) {
  const [top] = await getDb()
    .select({
      participantId: mudflatDailyResults.participantId,
      displayName: mudflatDailyResults.displayName,
      score: mudflatDailyResults.score,
      pace: mudflatDailyResults.pace,
    })
    .from(mudflatDailyResults)
    .where(and(eq(mudflatDailyResults.challengeDate, challengeDate), eq(mudflatDailyResults.completed, true)))
    .orderBy(desc(mudflatDailyResults.score), desc(mudflatDailyResults.caught), asc(mudflatDailyResults.elapsed), asc(mudflatDailyResults.id))
    .limit(1);
  const samples = top ? parseMudflatDailyPace(top.pace) : null;
  if (!top || !samples) return null;
  return { displayName: top.displayName, score: top.score, samples, mine: validMudflatDailyParticipantId(participantId) && top.participantId === participantId };
}

export async function GET(request: Request) {
  const challenge = mudflatDailyChallengeForDate();
  try {
    const participantId = new URL(request.url).searchParams.get("participantId");
    const leaderboard = await readRanking(challenge.date);
    const participant = await readParticipant(challenge.date, participantId);
    // 어제의 갯벌: 같은 KST 규칙으로 정해진 전날 조건, 상위 3명, 내 최종 순위. 어제 기록은 더 바뀌지 않는다.
    const previousChallenge = mudflatDailyChallengeForDate(mudflatPreviousKstDate(challenge.date));
    const previousParticipant = await readParticipant(previousChallenge.date, participantId);

    return Response.json({
      challenge,
      finishers: await readFinisherCount(challenge.date),
      leaderboard: leaderboard.map((entry, index) => ({ ...publicEntry(entry), rank: index + 1 })),
      participant: participant ? { ...publicEntry(participant), rank: await readParticipantRank(challenge.date, participant) } : null,
      rival: await readPaceRival(challenge.date, participantId),
      previous: {
        challenge: previousChallenge,
        finishers: await readFinisherCount(previousChallenge.date),
        leaderboard: (await readRanking(previousChallenge.date, 3)).map((entry, index) => ({ ...publicEntry(entry), rank: index + 1 })),
        participant: previousParticipant ? { ...publicEntry(previousParticipant), rank: await readParticipantRank(previousChallenge.date, previousParticipant) } : null,
      },
    }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: errorMessage(error), challenge }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const challenge = mudflatDailyChallengeForDate();
  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const participantId = typeof payload.participantId === "string" ? payload.participantId : "";
    const displayName = normalizeMudflatDailyName(payload.displayName);
    const stage = integerInRange(payload.stage, 1, 9);
    const seed = integerInRange(payload.seed, 1, 0xffffffff);
    const score = integerInRange(payload.score, 0, MAX_RECORD_VALUE);
    const caught = integerInRange(payload.caught, 0, MAX_RECORD_VALUE);
    const elapsed = integerInRange(payload.elapsed, 0, MAX_RECORD_VALUE);
    const remainingHp = integerInRange(payload.remainingHp, 0, MAX_RECORD_VALUE);
    const completed = payload.completed === true;
    const bossCaught = payload.bossCaught === true;
    // 페이스는 비교용 부가 정보라 형식이 틀려도 기록 등록을 거절하지 않고 비워 둔다.
    const pace = normalizeMudflatDailyPace(payload.pace);

    if (!validMudflatDailyParticipantId(participantId) || !displayName || Array.from(displayName).length > 12) {
      return Response.json({ error: "참가자 이름이나 기기 식별값이 올바르지 않습니다." }, { status: 400 });
    }
    if (stage !== challenge.stage || seed !== challenge.seed) {
      return Response.json({ error: "오늘의 갯벌 조건과 일치하지 않는 기록입니다." }, { status: 400 });
    }
    if (score === null || caught === null || elapsed === null || remainingHp === null) {
      return Response.json({ error: "기록 수치가 올바른 숫자가 아닙니다." }, { status: 400 });
    }

    const candidate = {
      displayName,
      stage,
      seed,
      score: completed ? score : 0,
      caught,
      elapsed,
      remainingHp,
      bossCaught,
      completed,
      pace: pace ? JSON.stringify(pace) : null,
    };
    const db = getDb();
    const existing = (await db
      .select()
      .from(mudflatDailyResults)
      .where(and(eq(mudflatDailyResults.challengeDate, challenge.date), eq(mudflatDailyResults.participantId, participantId)))
      .limit(1))[0] ?? null;
    const inserted = await db
      .insert(mudflatDailyResults)
      .values({
        challengeDate: challenge.date,
        participantId,
        ...candidate,
      })
      .onConflictDoNothing({ target: [mudflatDailyResults.challengeDate, mudflatDailyResults.participantId] })
      .returning({ id: mudflatDailyResults.id });

    let improved = inserted.length > 0 && completed;
    if (completed && (!existing || mudflatDailyRecordIsBetter(existing, candidate))) {
      const updated = await db
        .update(mudflatDailyResults)
        .set(candidate)
        .where(and(
          eq(mudflatDailyResults.challengeDate, challenge.date),
          eq(mudflatDailyResults.participantId, participantId),
          or(
            eq(mudflatDailyResults.completed, false),
            lt(mudflatDailyResults.score, candidate.score),
            and(eq(mudflatDailyResults.score, candidate.score), lt(mudflatDailyResults.caught, candidate.caught)),
            and(eq(mudflatDailyResults.score, candidate.score), eq(mudflatDailyResults.caught, candidate.caught), gt(mudflatDailyResults.elapsed, candidate.elapsed)),
          ),
        ))
        .returning({ id: mudflatDailyResults.id });
      improved ||= updated.length > 0;
    } else if (existing && existing.displayName !== displayName) {
      await db
        .update(mudflatDailyResults)
        .set({ displayName })
        .where(and(eq(mudflatDailyResults.challengeDate, challenge.date), eq(mudflatDailyResults.participantId, participantId)));
    }

    const participant = (await db
      .select()
      .from(mudflatDailyResults)
      .where(and(eq(mudflatDailyResults.challengeDate, challenge.date), eq(mudflatDailyResults.participantId, participantId)))
      .limit(1))[0];

    return Response.json({
      accepted: true,
      improved,
      finishers: await readFinisherCount(challenge.date),
      participant: { ...publicEntry(participant), rank: await readParticipantRank(challenge.date, participant) },
    }, { status: inserted.length > 0 ? 201 : 200 });
  } catch (error) {
    return Response.json({ error: errorMessage(error) }, { status: 500 });
  }
}
