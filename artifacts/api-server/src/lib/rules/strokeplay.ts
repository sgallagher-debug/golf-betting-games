import type { RoundPlayer, Game, ScoredHole } from "./types";

interface StrokePlaySettings {
  payoutStructure?: "winner_take_all" | "top_three" | "per_stroke";
}

export function computeStrokePlayStandings(
  game: Game,
  scores: ScoredHole[],
  players: RoundPlayer[],
  playerNames: Record<number, string>
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const settings = (game.settings ?? {}) as StrokePlaySettings;
  const stake = game.stakeAmount;
  const payout = settings.payoutStructure ?? "winner_take_all";

  const playerTotals: Record<number, number> = {};
  players.forEach((p) => (playerTotals[p.playerId] = 0));

  scores.forEach((s) => {
    const score = game.scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
    playerTotals[s.playerId] = (playerTotals[s.playerId] ?? 0) + score;
  });

  const ranked = [...players].sort((a, b) => (playerTotals[a.playerId] ?? 0) - (playerTotals[b.playerId] ?? 0));

  const moneyMap: Record<number, number> = {};
  players.forEach((p) => (moneyMap[p.playerId] = 0));

  const hasAllScores = players.every((p) => (playerTotals[p.playerId] ?? 0) > 0);

  if (hasAllScores) {
    if (payout === "winner_take_all") {
      const minScore = Math.min(...Object.values(playerTotals));
      const winners = players.filter((p) => playerTotals[p.playerId] === minScore);
      const losers = players.filter((p) => playerTotals[p.playerId] !== minScore);
      winners.forEach((w) => (moneyMap[w.playerId] = (stake * losers.length) / winners.length));
      losers.forEach((l) => (moneyMap[l.playerId] = -stake));
    } else if (payout === "top_three" && ranked.length >= 3) {
      const payouts = [stake * 2, stake, 0, ...ranked.slice(3).map(() => -stake)];
      ranked.forEach((p, i) => (moneyMap[p.playerId] = payouts[i] ?? -stake));
    }
  }

  const description = ranked.map((p, i) => `${i + 1}. ${playerNames[p.playerId] ?? ""} (${playerTotals[p.playerId] ?? 0})`).join(" | ");

  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId] ?? "",
    status: `Total: ${playerTotals[p.playerId] ?? 0}`,
    moneyWon: moneyMap[p.playerId] ?? 0,
  }));

  return { description, playerStandings };
}
