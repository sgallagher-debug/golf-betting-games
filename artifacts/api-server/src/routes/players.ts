import { Router } from "express";
import { db, playersTable, roundPlayersTable, holeScoresTable, settlementsTable, roundsTable, courseHolesTable, gamesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { computeSkinsStandings } from "../lib/rules/skins";
import {
  CreatePlayerBody,
  GetPlayerParams,
  UpdatePlayerBody,
  UpdatePlayerParams,
  DeletePlayerParams,
  GetPlayerStatsParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/players", async (req, res) => {
  const players = await db.select().from(playersTable).orderBy(playersTable.name);
  res.json(players.map((p) => ({ ...p, handicapIndex: p.handicapIndex ?? null, paymentHandle: p.paymentHandle ?? null, createdAt: p.createdAt.toISOString() })));
});

router.post("/players", async (req, res) => {
  const body = CreatePlayerBody.parse(req.body);
  const [player] = await db.insert(playersTable).values({ name: body.name, handicapIndex: body.handicapIndex ?? null, paymentHandle: body.paymentHandle ?? null }).returning();
  res.status(201).json({ ...player, createdAt: player.createdAt.toISOString() });
});

router.get("/players/:id", async (req, res) => {
  const { id } = GetPlayerParams.parse({ id: Number(req.params.id) });
  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, id));
  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return;
  }
  res.json({ ...player, createdAt: player.createdAt.toISOString() });
});

router.put("/players/:id", async (req, res) => {
  const { id } = UpdatePlayerParams.parse({ id: Number(req.params.id) });
  const body = UpdatePlayerBody.parse(req.body);
  const [player] = await db.update(playersTable).set({ name: body.name, handicapIndex: body.handicapIndex ?? null, paymentHandle: body.paymentHandle ?? null }).where(eq(playersTable.id, id)).returning();
  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return;
  }
  res.json({ ...player, createdAt: player.createdAt.toISOString() });
});

router.delete("/players/:id", async (req, res) => {
  const { id } = DeletePlayerParams.parse({ id: Number(req.params.id) });
  await db.delete(playersTable).where(eq(playersTable.id, id));
  res.status(204).send();
});

router.get("/players/:id/stats", async (req, res) => {
  const { id } = GetPlayerStatsParams.parse({ id: Number(req.params.id) });

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, id));
  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return;
  }

  const roundParticipations = await db.select().from(roundPlayersTable).where(eq(roundPlayersTable.playerId, id));
  const totalRounds = roundParticipations.length;

  const settlements = await db.select().from(settlementsTable).where(eq(settlementsTable.playerId, id));
  const totalWinnings = settlements.filter((s) => s.amountWonLost > 0).reduce((sum, s) => sum + s.amountWonLost, 0);
  const totalLosses = Math.abs(settlements.filter((s) => s.amountWonLost < 0).reduce((sum, s) => sum + s.amountWonLost, 0));
  const netBalance = totalWinnings - totalLosses;

  // Count birdies from hole_scores joined with course_holes for actual par context
  const playerScoresWithPar = await db
    .select({
      grossScore: holeScoresTable.grossScore,
      netScore: holeScoresTable.netScore,
      roundId: holeScoresTable.roundId,
      holeNumber: holeScoresTable.holeNumber,
      par: courseHolesTable.par,
    })
    .from(holeScoresTable)
    .innerJoin(roundsTable, eq(holeScoresTable.roundId, roundsTable.id))
    .innerJoin(
      courseHolesTable,
      and(eq(courseHolesTable.courseId, roundsTable.courseId!), eq(courseHolesTable.holeNumber, holeScoresTable.holeNumber))
    )
    .where(eq(holeScoresTable.playerId, id));

  const birdiesTotal = playerScoresWithPar.filter((s) => s.grossScore <= s.par - 1).length;

  // Compute skins won by running the skins engine for each round where there's a skins game
  let skinsWon = 0;
  for (const rp of roundParticipations) {
    const skinsGames = await db.select().from(gamesTable).where(and(eq(gamesTable.roundId, rp.roundId), eq(gamesTable.gameType, "skins")));
    if (skinsGames.length === 0) continue;

    const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, rp.roundId));
    const roundPlayers = await db.select().from(roundPlayersTable).where(eq(roundPlayersTable.roundId, rp.roundId));
    const allPlayers = await db.select().from(playersTable);
    const playerNames: Record<number, string> = {};
    allPlayers.forEach((p) => (playerNames[p.id] = p.name));
    const roundScores = await db.select().from(holeScoresTable).where(eq(holeScoresTable.roundId, rp.roundId));
    let courseHoles: typeof courseHolesTable.$inferSelect[] = [];
    if (round?.courseId) {
      courseHoles = await db.select().from(courseHolesTable).where(eq(courseHolesTable.courseId, round.courseId));
    }
    const scoresWithNames = roundScores.map((s) => ({ ...s, playerName: playerNames[s.playerId] ?? "" }));

    for (const skinsGame of skinsGames) {
      const result = computeSkinsStandings(skinsGame, scoresWithNames, roundPlayers, playerNames, courseHoles);
      const ps = result.playerStandings.find((p) => p.playerId === id);
      skinsWon += ps?.skinsWon ?? 0;
    }
  }

  // Round history from settlements and rounds
  const roundHistory = await Promise.all(
    roundParticipations.map(async (rp) => {
      const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, rp.roundId));
      const settlement = settlements.find((s) => s.roundId === rp.roundId);
      return {
        roundId: rp.roundId,
        date: round?.date ?? null,
        status: round?.status ?? null,
        netAmount: settlement?.amountWonLost ?? null,
      };
    })
  );

  res.json({
    playerId: id,
    totalRounds,
    totalWinnings,
    totalLosses,
    netBalance,
    skinsWon,
    birdiesTotal,
    roundHistory,
  });
});

export default router;
