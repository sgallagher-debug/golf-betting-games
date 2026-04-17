import { Router } from "express";
import { db, settlementsTable, playersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { computeSettlement } from "../lib/rules/engine";

const router = Router();

router.get("/rounds/:roundId/settlements", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const records = await db
    .select({ s: settlementsTable, p: playersTable })
    .from(settlementsTable)
    .innerJoin(playersTable, eq(settlementsTable.playerId, playersTable.id))
    .where(eq(settlementsTable.roundId, roundId));

  res.json(records.map((row) => ({
    id: row.s.id,
    roundId: row.s.roundId,
    playerId: row.s.playerId,
    playerName: row.p.name,
    amountWonLost: row.s.amountWonLost,
    settled: row.s.settled,
  })));
});

router.post("/rounds/:roundId/settlements", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const settlement = await computeSettlement(roundId);

  // Delete existing and replace
  await db.delete(settlementsTable).where(eq(settlementsTable.roundId, roundId));

  const records = [];
  for (const pt of settlement.playerTotals) {
    const [record] = await db.insert(settlementsTable).values({
      roundId,
      playerId: pt.playerId,
      amountWonLost: pt.netAmount,
      settled: false,
    }).returning();
    records.push({ ...record, playerName: pt.playerName });
  }

  res.json(records.map((r) => ({
    id: r.id,
    roundId: r.roundId,
    playerId: r.playerId,
    playerName: r.playerName,
    amountWonLost: r.amountWonLost,
    settled: r.settled,
  })));
});

router.post("/rounds/:roundId/settlements/:playerId/mark-paid", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const playerId = Number(req.params.playerId);

  const [record] = await db
    .update(settlementsTable)
    .set({ settled: true })
    .where(and(eq(settlementsTable.roundId, roundId), eq(settlementsTable.playerId, playerId)))
    .returning();

  if (!record) return res.status(404).json({ error: "Settlement not found" });

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, playerId));

  res.json({
    id: record.id,
    roundId: record.roundId,
    playerId: record.playerId,
    playerName: player?.name ?? "",
    amountWonLost: record.amountWonLost,
    settled: record.settled,
  });
});

export default router;
