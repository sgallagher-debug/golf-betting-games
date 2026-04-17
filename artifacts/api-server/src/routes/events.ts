import { Router } from "express";
import { db, gameEventsTable, playersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateGameEventBody, CreateGameEventParams, DeleteGameEventParams } from "@workspace/api-zod";

const router = Router();

router.get("/rounds/:roundId/events", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const events = await db
    .select({ e: gameEventsTable, p: playersTable })
    .from(gameEventsTable)
    .innerJoin(playersTable, eq(gameEventsTable.playerId, playersTable.id))
    .where(eq(gameEventsTable.roundId, roundId));

  res.json(events.map((row) => ({
    id: row.e.id,
    roundId: row.e.roundId,
    holeNumber: row.e.holeNumber,
    playerId: row.e.playerId,
    playerName: row.p.name,
    eventType: row.e.eventType,
    value: row.e.value,
    metadata: null,
  })));
});

router.post("/rounds/:roundId/events", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const body = CreateGameEventBody.parse(req.body);

  const [event] = await db.insert(gameEventsTable).values({
    roundId,
    holeNumber: body.holeNumber,
    playerId: body.playerId,
    eventType: body.eventType,
    value: body.value,
  }).returning();

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, body.playerId));

  res.status(201).json({
    id: event.id,
    roundId: event.roundId,
    holeNumber: event.holeNumber,
    playerId: event.playerId,
    playerName: player?.name ?? "",
    eventType: event.eventType,
    value: event.value,
    metadata: null,
  });
});

router.delete("/rounds/:roundId/events/:eventId", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const eventId = Number(req.params.eventId);
  await db.delete(gameEventsTable).where(and(eq(gameEventsTable.id, eventId), eq(gameEventsTable.roundId, roundId)));
  res.status(204).send();
});

export default router;
