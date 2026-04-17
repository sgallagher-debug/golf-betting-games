import { db, roundsTable, roundPlayersTable, playersTable, gamesTable, holeScoresTable, gameEventsTable, courseHolesTable, settlementsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { computeNassauStandings } from "./nassau";
import { computeSkinsStandings } from "./skins";
import { computeDotsStandings } from "./dots";
import { computeQuotaStandings } from "./quota";
import { computeMatchPlayStandings } from "./matchplay";
import { computeBestBallStandings } from "./bestball";
import { computeStrokePlayStandings } from "./strokeplay";

export async function computeStandings(roundId: number) {
  const [round] = await db.select().from(roundsTable).where(eq(roundsTable.id, roundId));
  if (!round) throw new Error("Round not found");

  const roundPlayers = await db
    .select({ rp: roundPlayersTable, p: playersTable })
    .from(roundPlayersTable)
    .innerJoin(playersTable, eq(roundPlayersTable.playerId, playersTable.id))
    .where(eq(roundPlayersTable.roundId, roundId));

  const players = roundPlayers.map((rp) => rp.rp);
  const playerNames: Record<number, string> = {};
  roundPlayers.forEach((rp) => (playerNames[rp.rp.playerId] = rp.p.name));

  const games = await db.select().from(gamesTable).where(eq(gamesTable.roundId, roundId));
  const scores = await db.select().from(holeScoresTable).where(eq(holeScoresTable.roundId, roundId));
  const events = await db.select().from(gameEventsTable).where(eq(gameEventsTable.roundId, roundId));

  let holes: typeof courseHolesTable.$inferSelect[] = [];
  if (round.courseId) {
    holes = await db.select().from(courseHolesTable).where(eq(courseHolesTable.courseId, round.courseId));
  }

  // Add player names to scores
  const scoresWithNames = scores.map((s) => ({ ...s, playerName: playerNames[s.playerId] ?? "" }));

  const gameStandings = [];
  let skinsCarryover: number | null = null;

  for (const game of games) {
    let standing: { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] };

    switch (game.gameType) {
      case "nassau":
        standing = computeNassauStandings(game, scoresWithNames as any, players, playerNames, holes as any);
        break;
      case "skins": {
        const skinsResult = computeSkinsStandings(game, scoresWithNames as any, players, playerNames, holes as any);
        skinsCarryover = skinsResult.carryover;
        standing = { description: skinsResult.description, playerStandings: skinsResult.playerStandings };
        break;
      }
      case "dots":
        standing = computeDotsStandings(game, events as any, players, playerNames);
        break;
      case "quota":
        standing = computeQuotaStandings(game, scoresWithNames as any, players, playerNames, holes as any);
        break;
      case "match_play":
        standing = computeMatchPlayStandings(game, scoresWithNames as any, players, playerNames, holes as any);
        break;
      case "best_ball":
        standing = computeBestBallStandings(game, scoresWithNames as any, players, playerNames, holes as any);
        break;
      case "stroke_play":
        standing = computeStrokePlayStandings(game, scoresWithNames as any, players, playerNames);
        break;
      default:
        standing = { description: "Unknown game type", playerStandings: players.map((p) => ({ playerId: p.playerId, playerName: playerNames[p.playerId], status: "", moneyWon: 0 })) };
    }

    gameStandings.push({
      gameId: game.id,
      gameType: game.gameType,
      description: standing.description,
      playerStandings: standing.playerStandings,
    });
  }

  // Compute money board — net of all games
  const moneyBoard: Record<number, number> = {};
  players.forEach((p) => (moneyBoard[p.playerId] = 0));
  gameStandings.forEach((gs) => {
    gs.playerStandings.forEach((ps) => {
      moneyBoard[ps.playerId] = (moneyBoard[ps.playerId] ?? 0) + ps.moneyWon;
    });
  });

  return {
    roundId,
    currentHole: round.currentHole,
    gameStandings,
    moneyBoard: players.map((p) => ({
      playerId: p.playerId,
      playerName: playerNames[p.playerId],
      netAmount: moneyBoard[p.playerId] ?? 0,
    })),
    skinsCarryover,
  };
}

export async function computeSettlement(roundId: number) {
  const standings = await computeStandings(roundId);

  const { gameStandings, moneyBoard } = standings;

  // Compute minimal transactions to settle debts
  const balances = [...moneyBoard].map((b) => ({ ...b }));
  const transactions: { fromPlayerId: number; fromPlayerName: string; toPlayerId: number; toPlayerName: string; amount: number }[] = [];

  const payers = balances.filter((b) => b.netAmount < 0).sort((a, b) => a.netAmount - b.netAmount);
  const payees = balances.filter((b) => b.netAmount > 0).sort((a, b) => b.netAmount - a.netAmount);

  let i = 0;
  let j = 0;
  while (i < payers.length && j < payees.length) {
    const payer = payers[i];
    const payee = payees[j];
    const amount = Math.min(Math.abs(payer.netAmount), payee.netAmount);
    if (amount > 0.01) {
      transactions.push({
        fromPlayerId: payer.playerId,
        fromPlayerName: payer.playerName,
        toPlayerId: payee.playerId,
        toPlayerName: payee.playerName,
        amount: Math.round(amount * 100) / 100,
      });
    }
    payer.netAmount += amount;
    payee.netAmount -= amount;
    if (Math.abs(payer.netAmount) < 0.01) i++;
    if (Math.abs(payee.netAmount) < 0.01) j++;
  }

  return {
    roundId,
    gameBreakdowns: gameStandings,
    playerTotals: moneyBoard,
    transactions,
  };
}
