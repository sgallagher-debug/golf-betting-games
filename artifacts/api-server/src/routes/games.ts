import { Router } from "express";
import { db, gamesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { CreateGameParams, CreateGameBody, DeleteGameParams } from "@workspace/api-zod";

const router = Router({ mergeParams: true });

router.get("/rounds/:roundId/games", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const games = await db.select().from(gamesTable).where(eq(gamesTable.roundId, roundId));
  res.json(games.map((g) => ({ ...g, createdAt: g.createdAt.toISOString() })));
});

router.post("/rounds/:roundId/games", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const body = CreateGameBody.parse(req.body);
  const [game] = await db.insert(gamesTable).values({
    roundId,
    gameType: body.gameType,
    stakeAmount: body.stakeAmount,
    scoringMode: body.scoringMode,
    settings: body.settings ?? {},
  }).returning();
  res.status(201).json({ ...game, createdAt: game.createdAt.toISOString() });
});

router.delete("/rounds/:roundId/games/:gameId", async (req, res) => {
  const roundId = Number(req.params.roundId);
  const gameId = Number(req.params.gameId);
  await db.delete(gamesTable).where(and(eq(gamesTable.id, gameId), eq(gamesTable.roundId, roundId)));
  res.status(204).send();
});

export default router;
