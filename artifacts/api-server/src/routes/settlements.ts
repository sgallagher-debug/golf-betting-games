import { Router } from "express";
import { db, settlementsTable, playersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { computeSettlement } from "../lib/rules/engine";

function parseId(raw: string | undefined): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

const router = Router();

router.get("/rounds/:roundId/settlements", async (req, res) => {
  const roundId = parseId(req.params.roundId);
  if (!roundId) { res.status(400).json({ error: "Invalid roundId" }); return; }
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
  const roundId = parseId(req.params.roundId);
  if (!roundId) { res.status(400).json({ error: "Invalid roundId" }); return; }
  const settlement = await computeSettlement(roundId);

  await db.delete(settlementsTable).where(eq(settlementsTable.roundId, roundId));

  const records = [];
  for (const pt of settlement.playerTotals) {
    const [record] = await db.insert(settlementsTable).values({
      roundId,
      playerId: pt.playerId,
      amountWonLost: pt.netAmount,
      settled: false,
    }).returning();
    records.push({ ...record, playerName: pt.playerName ?? "" });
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
  const roundId = parseId(req.params.roundId);
  const playerId = parseId(req.params.playerId);
  if (!roundId || !playerId) { res.status(400).json({ error: "Invalid roundId or playerId" }); return; }

  const [record] = await db
    .update(settlementsTable)
    .set({ settled: true })
    .where(and(eq(settlementsTable.roundId, roundId), eq(settlementsTable.playerId, playerId)))
    .returning();

  if (!record) {
    res.status(404).json({ error: "Settlement not found" });
    return;
  }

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
