import type { HoleScore, CourseHole, RoundPlayer, Game } from "@workspace/db";

interface SkinsSettings {
  skinValue?: number;
  tiesCarryOver?: boolean;
  birdieRequired?: boolean;
}

export function computeSkinsStandings(
  game: Game,
  scores: HoleScore[],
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

  const playerSkins: Record<number, number> = {};
  players.forEach((p) => (playerSkins[p.playerId] = 0));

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

    // Check birdie required
    if (birdieRequired && minScore >= par) {
      if (tiesCarryOver) potValue += skinValue;
      else potValue = skinValue;
      continue;
    }

    if (winners.length === 1) {
      playerSkins[winners[0].playerId] = (playerSkins[winners[0].playerId] ?? 0) + potValue;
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

  const totalSkins = Object.values(playerSkins).reduce((a, b) => a + b, 0);
  const description = `${Object.values(playerSkins).reduce((sum, s) => sum + (s > 0 ? 1 : 0), 0)} skins awarded${carryover > 0 ? ` | $${carryover.toFixed(0)} carrying over` : ""}`;

  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId],
    status: `${playerSkins[p.playerId] ?? 0} skin${(playerSkins[p.playerId] ?? 0) !== 1 ? "s" : ""} won`,
    moneyWon: playerSkins[p.playerId] ?? 0,
    skinsWon: playerSkins[p.playerId] ?? 0,
  }));

  return { description, carryover, playerStandings };
}
