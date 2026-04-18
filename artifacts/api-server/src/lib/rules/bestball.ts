import type { CourseHole, RoundPlayer, Game, ScoredHole } from "./types";

interface BestBallSettings {
  teamA?: number[];
  teamB?: number[];
}

export function computeBestBallStandings(
  game: Game,
  scores: ScoredHole[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  holes: CourseHole[]
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const settings = (game.settings ?? {}) as BestBallSettings;
  const stake = game.stakeAmount;

  const teamA = settings.teamA ?? players.slice(0, 2).map((p) => p.playerId);
  const teamB = settings.teamB ?? players.slice(2).map((p) => p.playerId);

  const teamANames = teamA.map((id) => playerNames[id] ?? "").join(" & ");
  const teamBNames = teamB.map((id) => playerNames[id] ?? "").join(" & ");

  let teamAHoles = 0;
  let teamBHoles = 0;

  const maxHole = Math.max(...scores.map((s) => s.holeNumber), 0);

  for (let holeNum = 1; holeNum <= maxHole; holeNum++) {
    const holeScores = scores.filter((s) => s.holeNumber === holeNum);

    const scoreA = teamA
      .map((pid) => {
        const s = holeScores.find((sc) => sc.playerId === pid);
        if (!s) return Infinity;
        return game.scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
      })
      .reduce((min, v) => Math.min(min, v), Infinity);

    const scoreB = teamB
      .map((pid) => {
        const s = holeScores.find((sc) => sc.playerId === pid);
        if (!s) return Infinity;
        return game.scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
      })
      .reduce((min, v) => Math.min(min, v), Infinity);

    if (scoreA === Infinity || scoreB === Infinity) continue;
    if (scoreA < scoreB) teamAHoles++;
    else if (scoreB < scoreA) teamBHoles++;
  }

  const diff = teamAHoles - teamBHoles;
  let description = "";
  if (diff > 0) description = `${teamANames} ${diff} UP`;
  else if (diff < 0) description = `${teamBNames} ${Math.abs(diff)} UP`;
  else description = "All square";

  const moneyMap: Record<number, number> = {};
  players.forEach((p) => (moneyMap[p.playerId] = 0));

  const holeCount = holes.length > 0 ? Math.max(...holes.map((h) => h.holeNumber)) : 18;
  if (maxHole >= holeCount) {
    if (diff > 0) {
      teamA.forEach((id) => (moneyMap[id] = stake / teamA.length));
      teamB.forEach((id) => (moneyMap[id] = -stake / teamB.length));
    } else if (diff < 0) {
      teamB.forEach((id) => (moneyMap[id] = stake / teamB.length));
      teamA.forEach((id) => (moneyMap[id] = -stake / teamA.length));
    }
  }

  const playerStandings = players.map((p) => {
    const inTeamA = teamA.includes(p.playerId);
    return {
      playerId: p.playerId,
      playerName: playerNames[p.playerId] ?? "",
      status: `Team ${inTeamA ? "A" : "B"} (${inTeamA ? teamAHoles : teamBHoles} holes)`,
      moneyWon: moneyMap[p.playerId] ?? 0,
    };
  });

  return { description, playerStandings };
}
