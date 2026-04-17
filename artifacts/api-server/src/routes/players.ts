import { Router } from "express";
import { db, playersTable, roundPlayersTable, holeScoresTable, gameEventsTable, settlementsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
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
  if (!player) return res.status(404).json({ error: "Player not found" });
  res.json({ ...player, createdAt: player.createdAt.toISOString() });
});

router.put("/players/:id", async (req, res) => {
  const { id } = UpdatePlayerParams.parse({ id: Number(req.params.id) });
  const body = UpdatePlayerBody.parse(req.body);
  const [player] = await db.update(playersTable).set({ name: body.name, handicapIndex: body.handicapIndex ?? null, paymentHandle: body.paymentHandle ?? null }).where(eq(playersTable.id, id)).returning();
  if (!player) return res.status(404).json({ error: "Player not found" });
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
  if (!player) return res.status(404).json({ error: "Player not found" });

  const roundParticipations = await db.select().from(roundPlayersTable).where(eq(roundPlayersTable.playerId, id));
  const totalRounds = roundParticipations.length;

  const settlements = await db.select().from(settlementsTable).where(eq(settlementsTable.playerId, id));
  const totalWinnings = settlements.filter((s) => s.amountWonLost > 0).reduce((sum, s) => sum + s.amountWonLost, 0);
  const totalLosses = Math.abs(settlements.filter((s) => s.amountWonLost < 0).reduce((sum, s) => sum + s.amountWonLost, 0));
  const netBalance = totalWinnings - totalLosses;

  const skinsWon = await db.select({ count: sql<number>`count(*)` }).from(gameEventsTable).where(eq(gameEventsTable.playerId, id));
  const birdies = await db.select({ count: sql<number>`count(*)` }).from(gameEventsTable).where(eq(gameEventsTable.playerId, id));

  res.json({
    playerId: id,
    totalRounds,
    totalWinnings,
    totalLosses,
    netBalance,
    skinsWon: 0,
    birdiesTotal: 0,
    roundHistory: [],
  });
});

export default router;
