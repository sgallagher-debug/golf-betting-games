import { Router } from "express";
import { db, roundsTable, roundPlayersTable, playersTable, coursesTable, gamesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateRoundBody,
  GetRoundParams,
  UpdateRoundParams,
  UpdateRoundBody,
  AddRoundPlayerParams,
  AddRoundPlayerBody,
  ListRoundsQueryParams,
} from "@workspace/api-zod";
import { computeStandings, computeSettlement } from "../lib/rules/engine";

const router = Router();

function formatRound(round: typeof roundsTable.$inferSelect) {
  return { ...round, createdAt: round.createdAt.toISOString() };
}

router.get("/rounds", async (req, res) => {
  const query = ListRoundsQueryParams.parse(req.query);

  let rounds = await db.select().from(roundsTable).orderBy(roundsTable.date);
  if (query.status) {
    rounds = rounds.filter((r) => r.status === query.status);
  }

  const result = await Promise.all(
    rounds.map(async (r) => {
      const rPlayers = await db.select({ p: playersTable }).from(roundPlayersTable).innerJoin(playersTable, eq(roundPlayersTable.playerId, playersTable.id)).where(eq(roundPlayersTable.roundId, r.id));
      const rGames = await db.select().from(gamesTable).where(eq(gamesTable.roundId, r.id));
      const course = r.courseId ? (await db.select().from(coursesTable).where(eq(coursesTable.id, r.courseId)))[0] : null;
      return {
        id: r.id,
        courseName: course?.name ?? null,
        date: r.date,
        holeCount: r.holeCount,
        status: r.status,
        currentHole: r.currentHole,
        playerNames: rPlayers.map((rp) => rp.p.name),
        gameTypes: rGames.map((g) => g.gameType),
        createdAt: r.createdAt.toISOString(),
      };
    })
  );

  res.json(result);
});

router.post("/rounds", async (req, res) => {
  const body = CreateRoundBody.parse(req.body);
  const dateStr = body.date instanceof Date ? body.date.toISOString().split("T")[0] : String(body.date);
  const [round] = await db.insert(roundsTable).values({ courseId: body.courseId ?? null, date: dateStr, holeCount: body.holeCount }).returning();
  res.status(201).json({ ...formatRound(round), players: [], games: [], courseName: null });
});

router.get("/rounds/:id", async (req, res) => {
  const { id } = GetRoundParams.parse({ id: Number(req.params.id) });
  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, id));
  if (!round) {
    res.status(404).json({ error: "Round not found" });
    return;
  }

  const course = round.courseId ? (await db.select().from(coursesTable).where(eq(coursesTable.id, round.courseId)))[0] : null;
  const players = await db.select({ rp: roundPlayersTable, p: playersTable }).from(roundPlayersTable).innerJoin(playersTable, eq(roundPlayersTable.playerId, playersTable.id)).where(eq(roundPlayersTable.roundId, id));
  const games = await db.select().from(gamesTable).where(eq(gamesTable.roundId, id));

  res.json({
    ...formatRound(round),
    courseName: course?.name ?? null,
    players: players.map((rp) => ({ id: rp.rp.id, roundId: rp.rp.roundId, playerId: rp.rp.playerId, playerName: rp.p.name, playingHandicap: rp.rp.playingHandicap ?? null, teeBox: rp.rp.teeBox ?? null })),
    games: games.map((g) => ({ ...g, createdAt: g.createdAt.toISOString() })),
  });
});

router.patch("/rounds/:id", async (req, res) => {
  const { id } = UpdateRoundParams.parse({ id: Number(req.params.id) });
  const body = UpdateRoundBody.parse(req.body);

  const updateData: Record<string, unknown> = {};
  if (body.status) updateData.status = body.status;
  if (body.currentHole) updateData.currentHole = body.currentHole;

  const [round] = await db.update(roundsTable).set(updateData).where(eq(roundsTable.id, id)).returning();
  if (!round) {
    res.status(404).json({ error: "Round not found" });
    return;
  }

  const course = round.courseId ? (await db.select().from(coursesTable).where(eq(coursesTable.id, round.courseId)))[0] : null;
  const players = await db.select({ rp: roundPlayersTable, p: playersTable }).from(roundPlayersTable).innerJoin(playersTable, eq(roundPlayersTable.playerId, playersTable.id)).where(eq(roundPlayersTable.roundId, id));
  const games = await db.select().from(gamesTable).where(eq(gamesTable.roundId, id));

  res.json({
    ...formatRound(round),
    courseName: course?.name ?? null,
    players: players.map((rp) => ({ id: rp.rp.id, roundId: rp.rp.roundId, playerId: rp.rp.playerId, playerName: rp.p.name, playingHandicap: rp.rp.playingHandicap ?? null, teeBox: rp.rp.teeBox ?? null })),
    games: games.map((g) => ({ ...g, createdAt: g.createdAt.toISOString() })),
  });
});

router.post("/rounds/:id/players", async (req, res) => {
  const { id } = AddRoundPlayerParams.parse({ id: Number(req.params.id) });
  const body = AddRoundPlayerBody.parse(req.body);

  const [player] = await db.select().from(playersTable).where(eq(playersTable.id, body.playerId));
  if (!player) {
    res.status(404).json({ error: "Player not found" });
    return;
  }

  const existingPlayers = await db.select().from(roundPlayersTable).where(eq(roundPlayersTable.roundId, id));
  if (existingPlayers.length >= 4) {
    res.status(422).json({ error: "A round can have at most 4 players" });
    return;
  }

  const [rp] = await db.insert(roundPlayersTable).values({ roundId: id, playerId: body.playerId, playingHandicap: body.playingHandicap ?? null, teeBox: body.teeBox ?? null }).returning();
  res.status(201).json({ id: rp.id, roundId: rp.roundId, playerId: rp.playerId, playerName: player.name, playingHandicap: rp.playingHandicap ?? null, teeBox: rp.teeBox ?? null });
});

router.get("/rounds/:id/standings", async (req, res) => {
  const { id } = GetRoundParams.parse({ id: Number(req.params.id) });
  const standings = await computeStandings(id);
  res.json(standings);
});

router.get("/rounds/:id/settlement", async (req, res) => {
  const { id } = GetRoundParams.parse({ id: Number(req.params.id) });
  const settlement = await computeSettlement(id);
  res.json(settlement);
});

export default router;
