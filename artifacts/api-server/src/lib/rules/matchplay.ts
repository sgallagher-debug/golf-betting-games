import type { CourseHole, RoundPlayer, Game, ScoredHole } from "./types";

export function computeMatchPlayStandings(
  game: Game,
  scores: ScoredHole[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  holes: CourseHole[]
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const stake = game.stakeAmount;
  const holeCount = holes.length > 0 ? Math.max(...holes.map((h) => h.holeNumber)) : 18;

  if (players.length !== 2) {
    return {
      description: "Match play requires exactly 2 players",
      playerStandings: players.map((p) => ({ playerId: p.playerId, playerName: playerNames[p.playerId] ?? "", status: "", moneyWon: 0 })),
    };
  }

  const [p1, p2] = players;
  let holesUp = 0;
  const maxHole = Math.max(...scores.map((s) => s.holeNumber), 0);

  for (let holeNum = 1; holeNum <= maxHole; holeNum++) {
    const holeScores = scores.filter((s) => s.holeNumber === holeNum);
    if (holeScores.length < 2) continue;

    const s1 = holeScores.find((s) => s.playerId === p1.playerId);
    const s2 = holeScores.find((s) => s.playerId === p2.playerId);
    if (!s1 || !s2) continue;

    const score1 = game.scoringMode === "net" && s1.netScore != null ? s1.netScore : s1.grossScore;
    const score2 = game.scoringMode === "net" && s2.netScore != null ? s2.netScore : s2.grossScore;

    if (score1 < score2) holesUp++;
    else if (score2 < score1) holesUp--;
  }

  const holesRemaining = holeCount - maxHole;
  let leaderId: number | null = null;
  let description = "";

  if (holesUp > 0) {
    leaderId = p1.playerId;
    if (holesUp > holesRemaining) {
      description = `${playerNames[p1.playerId] ?? ""} wins ${holesUp} & ${holesRemaining}`;
    } else if (holesRemaining === 0) {
      description = `${playerNames[p1.playerId] ?? ""} wins ${holesUp} UP`;
    } else {
      description = `${playerNames[p1.playerId] ?? ""} ${holesUp} UP (${holesRemaining} to play)`;
    }
  } else if (holesUp < 0) {
    leaderId = p2.playerId;
    const abs = Math.abs(holesUp);
    if (abs > holesRemaining) {
      description = `${playerNames[p2.playerId] ?? ""} wins ${abs} & ${holesRemaining}`;
    } else if (holesRemaining === 0) {
      description = `${playerNames[p2.playerId] ?? ""} wins ${abs} UP`;
    } else {
      description = `${playerNames[p2.playerId] ?? ""} ${abs} UP (${holesRemaining} to play)`;
    }
  } else {
    description = `All square (${holesRemaining} to play)`;
  }

  const moneyMap: Record<number, number> = {};
  moneyMap[p1.playerId] = 0;
  moneyMap[p2.playerId] = 0;

  if (holesRemaining === 0 && leaderId != null) {
    moneyMap[leaderId] = stake;
    const loserId = leaderId === p1.playerId ? p2.playerId : p1.playerId;
    moneyMap[loserId] = -stake;
  }

  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId] ?? "",
    status: leaderId === p.playerId ? `${Math.abs(holesUp)} UP` : leaderId == null ? "A/S" : `${Math.abs(holesUp)} DN`,
    moneyWon: moneyMap[p.playerId] ?? 0,
  }));

  return { description, playerStandings };
}
