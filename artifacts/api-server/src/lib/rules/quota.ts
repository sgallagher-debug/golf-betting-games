import type { CourseHole, RoundPlayer, Game, ScoredHole } from "./types";

interface QuotaSettings {
  quotaTarget?: number;
}

function getPoints(score: number, par: number): number {
  const diff = score - par;
  if (diff <= -3) return 8;
  if (diff === -2) return 5;
  if (diff === -1) return 4;
  if (diff === 0) return 2;
  if (diff === 1) return 1;
  return 0;
}

function defaultQuota(handicap: number | null): number {
  return 36 - (handicap ?? 18);
}

export function computeQuotaStandings(
  game: Game,
  scores: ScoredHole[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  holes: CourseHole[]
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const settings = (game.settings ?? {}) as QuotaSettings;
  const stake = game.stakeAmount;

  const playerPoints: Record<number, number> = {};
  const playerQuotas: Record<number, number> = {};
  players.forEach((p) => {
    playerPoints[p.playerId] = 0;
    playerQuotas[p.playerId] = settings.quotaTarget ?? defaultQuota(p.playingHandicap);
  });

  scores.forEach((s) => {
    const hole = holes.find((h) => h.holeNumber === s.holeNumber);
    const par = hole?.par ?? 4;
    const score = game.scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
    playerPoints[s.playerId] = (playerPoints[s.playerId] ?? 0) + getPoints(score, par);
  });

  const margins: Record<number, number> = {};
  players.forEach((p) => {
    margins[p.playerId] = (playerPoints[p.playerId] ?? 0) - (playerQuotas[p.playerId] ?? 0);
  });

  const maxMargin = Math.max(...Object.values(margins));
  const winners = players.filter((p) => margins[p.playerId] === maxMargin);
  const losers = players.filter((p) => margins[p.playerId] < maxMargin);

  const moneyMap: Record<number, number> = {};
  players.forEach((p) => (moneyMap[p.playerId] = 0));
  if (winners.length > 0 && scores.length > 0) {
    const loserCount = losers.length;
    const winnerCount = winners.length;
    winners.forEach((w) => {
      moneyMap[w.playerId] = (stake * loserCount) / winnerCount;
    });
    losers.forEach((l) => {
      moneyMap[l.playerId] = -stake;
    });
  }

  const description = players.map((p) => {
    const m = margins[p.playerId] ?? 0;
    return `${playerNames[p.playerId] ?? ""}: ${m >= 0 ? "+" : ""}${m} to quota`;
  }).join(" | ");

  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId] ?? "",
    status: `${playerPoints[p.playerId] ?? 0} pts (quota ${playerQuotas[p.playerId] ?? 0}, ${(margins[p.playerId] ?? 0) >= 0 ? "+" : ""}${margins[p.playerId] ?? 0})`,
    moneyWon: moneyMap[p.playerId] ?? 0,
  }));

  return { description, playerStandings };
}
