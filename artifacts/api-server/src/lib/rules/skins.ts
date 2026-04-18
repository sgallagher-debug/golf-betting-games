import type { CourseHole, RoundPlayer, Game, ScoredHole } from "./types";

interface SkinsSettings {
  skinValue?: number;
  tiesCarryOver?: boolean;
  birdieRequired?: boolean;
}

export function computeSkinsStandings(
  game: Game,
  scores: ScoredHole[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  holes: CourseHole[]
): {
  description: string;
  carryover: number;
  playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number; skinsWon: number }[];
} {
  const settings = (game.settings ?? {}) as SkinsSettings;
  const skinValue = settings.skinValue ?? game.stakeAmount;
  const tiesCarryOver = settings.tiesCarryOver ?? true;
  const birdieRequired = settings.birdieRequired ?? false;

  const playerMoney: Record<number, number> = {};
  const playerSkinCount: Record<number, number> = {};
  players.forEach((p) => { playerMoney[p.playerId] = 0; playerSkinCount[p.playerId] = 0; });

  const maxHole = Math.max(...scores.map((s) => s.holeNumber), 0);
  let carryover = 0;
  let potValue = skinValue;

  for (let holeNum = 1; holeNum <= maxHole; holeNum++) {
    const holeScores = scores.filter((s) => s.holeNumber === holeNum);
    if (holeScores.length < players.length) continue;

    const hole = holes.find((h) => h.holeNumber === holeNum);
    const par = hole?.par ?? 4;

    const playerScores = holeScores.map((s) => {
      const score = game.scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
      return { playerId: s.playerId, score };
    });

    const minScore = Math.min(...playerScores.map((p) => p.score));
    const winners = playerScores.filter((p) => p.score === minScore);

    if (birdieRequired && minScore >= par) {
      if (tiesCarryOver) potValue += skinValue;
      else potValue = skinValue;
      continue;
    }

    if (winners.length === 1) {
      const winnerId = winners[0].playerId;
      playerMoney[winnerId] = (playerMoney[winnerId] ?? 0) + potValue;
      playerSkinCount[winnerId] = (playerSkinCount[winnerId] ?? 0) + 1 + carryover / skinValue;
      carryover = 0;
      potValue = skinValue;
    } else {
      if (tiesCarryOver) {
        carryover += skinValue;
        potValue += skinValue;
      } else {
        potValue = skinValue;
      }
    }
  }

  const totalSkinsAwarded = Object.values(playerSkinCount).reduce((sum, c) => sum + c, 0);
  const description = `${Math.round(totalSkinsAwarded)} skin${Math.round(totalSkinsAwarded) !== 1 ? "s" : ""} awarded${carryover > 0 ? ` | $${carryover.toFixed(0)} carrying over` : ""}`;

  const playerStandings = players.map((p) => {
    const count = Math.round(playerSkinCount[p.playerId] ?? 0);
    return {
      playerId: p.playerId,
      playerName: playerNames[p.playerId] ?? "",
      status: `${count} skin${count !== 1 ? "s" : ""} won`,
      moneyWon: playerMoney[p.playerId] ?? 0,
      skinsWon: count,
    };
  });

  return { description, carryover, playerStandings };
}
