import { Router } from "express";
import { db, holeScoresTable, roundPlayersTable, playersTable, courseHolesTable, roundsTable, gamesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { UpsertHoleScoreBody, UpsertHoleScoreParams, GetHoleScoresParams } from "@workspace/api-zod";

const router = Router();

function computeNetScore(grossScore: number, playingHandicap: number | null, handicapRank: number, holeCount: number): number {
  if (playingHandicap == null) return grossScore;
  const strokes = Math.floor(playingHandicap / holeCount) + (handicapRank <= (playingHandicap % holeCount) ? 1 : 0);
  return grossScore - strokes;
}

router.get("/rounds/:roundId/scores", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const scores = await db
    .select({ s: holeScoresTable, p: playersTable })
    .from(holeScoresTable)
    .innerJoin(playersTable, eq(holeScoresTable.playerId, playersTable.id))
    .where(eq(holeScoresTable.roundId, roundId));

  res.json(scores.map((row) => ({
    id: row.s.id,
    roundId: row.s.roundId,
    holeNumber: row.s.holeNumber,
    playerId: row.s.playerId,
    playerName: row.p.name,
    grossScore: row.s.grossScore,
    netScore: row.s.netScore ?? null,
    putts: row.s.putts ?? null,
    fairwayHit: row.s.fairwayHit ?? null,
    gir: row.s.gir ?? null,
    sandSave: row.s.sandSave ?? null,
  })));
});

router.post("/rounds/:roundId/scores", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const body = UpsertHoleScoreBody.parse(req.body);

  // Look up playing handicap
  const [rp] = await db
    .select({ rp: roundPlayersTable })
    .from(roundPlayersTable)
    .where(and(eq(roundPlayersTable.roundId, roundId), eq(roundPlayersTable.playerId, body.playerId)));

  // Look up hole info for net score calculation
  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, roundId));
  let netScore: number | null = null;

  if (round?.courseId) {
    const [hole] = await db.select().from(courseHolesTable).where(
      and(eq(courseHolesTable.courseId, round.courseId), eq(courseHolesTable.holeNumber, body.holeNumber))
    );
    if (hole && rp) {
      netScore = computeNetScore(body.grossScore, rp.rp.playingHandicap, hole.handicapRank, round.holeCount);
    }
  }

  // Upsert
  const existing = await db
    .select()
    .from(holeScoresTable)
    .where(and(eq(holeScoresTable.roundId, roundId), eq(holeScoresTable.holeNumber, body.holeNumber), eq(holeScoresTable.playerId, body.playerId)));

  let score;
  if (existing.length > 0) {
    [score] = await db.update(holeScoresTable).set({
      grossScore: body.grossScore,
      netScore,
      putts: body.putts ?? null,
      fairwayHit: body.fairwayHit ?? null,
      gir: body.gir ?? null,
      sandSave: body.sandSave ?? null,
      updatedAt: new Date(),
    }).where(eq(holeScoresTable.id, existing[0].id)).returning();
  } else {
    [score] = await db.insert(holeScoresTable).values({
      roundId,
      holeNumber: body.holeNumber,
      playerId: body.playerId,
      grossScore: body.grossScore,
      netScore,
      putts: body.putts ?? null,
      fairwayHit: body.fairwayHit ?? null,
      gir: body.gir ?? null,
      sandSave: body.sandSave ?? null,
    }).returning();
  }

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, body.playerId));

  res.json({
    id: score.id,
    roundId: score.roundId,
    holeNumber: score.holeNumber,
    playerId: score.playerId,
    playerName: player?.name ?? "",
    grossScore: score.grossScore,
    netScore: score.netScore ?? null,
    putts: score.putts ?? null,
    fairwayHit: score.fairwayHit ?? null,
    gir: score.gir ?? null,
    sandSave: score.sandSave ?? null,
  });
});

router.get("/rounds/:roundId/scores/hole/:holeNumber", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const holeNumber = Number(req.params.holeNumber);

  const scores = await db
    .select({ s: holeScoresTable, p: playersTable })
    .from(holeScoresTable)
    .innerJoin(playersTable, eq(holeScoresTable.playerId, playersTable.id))
    .where(and(eq(holeScoresTable.roundId, roundId), eq(holeScoresTable.holeNumber, holeNumber)));

  res.json(scores.map((row) => ({
    id: row.s.id,
    roundId: row.s.roundId,
    holeNumber: row.s.holeNumber,
    playerId: row.s.playerId,
    playerName: row.p.name,
    grossScore: row.s.grossScore,
    netScore: row.s.netScore ?? null,
    putts: row.s.putts ?? null,
    fairwayHit: row.s.fairwayHit ?? null,
    gir: row.s.gir ?? null,
    sandSave: row.s.sandSave ?? null,
  })));
});

export default router;
