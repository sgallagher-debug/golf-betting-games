import type { HoleScore, CourseHole, RoundPlayer, Game } from "@workspace/db";

interface NassauSettings {
  pressAllowed?: boolean;
  autoPress?: boolean;
  pressAt?: number;
  maxPresses?: number;
  tiePushes?: boolean;
  frontStake?: number;
  backStake?: number;
  overallStake?: number;
}

interface HoleResult {
  holeNumber: number;
  winner: number | null; // playerId or null for tie
  par: number;
}

interface SegmentResult {
  name: string;
  stake: number;
  status: string;
  leaderId: number | null;
  leaderName: string;
  margin: number;
  moneyMap: Record<number, number>;
}

function computeHoleWinner(
  holeNumber: number,
  scores: HoleScore[],
  players: RoundPlayer[],
  holes: CourseHole[],
  scoringMode: string
): HoleResult {
  const hole = holes.find((h) => h.holeNumber === holeNumber);
  const par = hole?.par ?? 4;

  const holeScores = scores.filter((s) => s.holeNumber === holeNumber);
  if (holeScores.length < players.length) {
    return { holeNumber, winner: null, par };
  }

  const playerScores = holeScores.map((s) => {
    const rp = players.find((p) => p.playerId === s.playerId);
    const score = scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
    return { playerId: s.playerId, score };
  });

  const minScore = Math.min(...playerScores.map((p) => p.score));
  const winners = playerScores.filter((p) => p.score === minScore);
  return { holeNumber, winner: winners.length === 1 ? winners[0].playerId : null, par };
}

function computeSegment(
  holeResults: HoleResult[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  stake: number,
  tiePushes: boolean
): SegmentResult {
  if (players.length !== 2) {
    return computeSegmentMultiplayer(holeResults, players, playerNames, stake);
  }

  const [p1, p2] = players;
  let score = 0; // positive = p1 up
  for (const r of holeResults) {
    if (r.winner === p1.playerId) score++;
    else if (r.winner === p2.playerId) score--;
    // tie: no change
  }

  let leaderId: number | null = null;
  let leaderName = "All square";
  if (score > 0) {
    leaderId = p1.playerId;
    leaderName = `${playerNames[p1.playerId]} up ${score}`;
  } else if (score < 0) {
    leaderId = p2.playerId;
    leaderName = `${playerNames[p2.playerId]} up ${Math.abs(score)}`;
  }

  const moneyMap: Record<number, number> = {};
  if (leaderId != null && holeResults.length > 0) {
    const allHolesPlayed = holeResults.every((r) => r.winner !== undefined);
    moneyMap[leaderId] = stake;
    const loserId = leaderId === p1.playerId ? p2.playerId : p1.playerId;
    moneyMap[loserId] = -stake;
  }

  return { name: "", stake, status: leaderName, leaderId, leaderName, margin: Math.abs(score), moneyMap };
}

function computeSegmentMultiplayer(
  holeResults: HoleResult[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  stake: number
): SegmentResult {
  const wins: Record<number, number> = {};
  players.forEach((p) => (wins[p.playerId] = 0));
  for (const r of holeResults) {
    if (r.winner != null) wins[r.winner] = (wins[r.winner] ?? 0) + 1;
  }

  const maxWins = Math.max(...Object.values(wins));
  const leaders = players.filter((p) => wins[p.playerId] === maxWins);
  const leaderId = leaders.length === 1 ? leaders[0].playerId : null;
  const leaderName = leaderId != null ? `${playerNames[leaderId]} leads (${maxWins} holes)` : "All square";

  const moneyMap: Record<number, number> = {};
  return { name: "", stake, status: leaderName, leaderId, leaderName, margin: maxWins, moneyMap };
}

export function computeNassauStandings(
  game: Game,
  scores: HoleScore[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  holes: CourseHole[]
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const settings = (game.settings ?? {}) as NassauSettings;
  const stake = game.stakeAmount;
  const frontStake = settings.frontStake ?? stake;
  const backStake = settings.backStake ?? stake;
  const overallStake = settings.overallStake ?? stake;
  const tiePushes = settings.tiePushes ?? false;

  const allHoles = Array.from({ length: 18 }, (_, i) => i + 1);
  const frontHoles = allHoles.slice(0, 9);
  const backHoles = allHoles.slice(9, 18);

  const holeResultsFront = frontHoles.map((h) =>
    computeHoleWinner(h, scores, players, holes, game.scoringMode)
  );
  const holeResultsBack = backHoles.map((h) =>
    computeHoleWinner(h, scores, players, holes, game.scoringMode)
  );
  const holeResultsAll = [...holeResultsFront, ...holeResultsBack];

  const front = computeSegment(holeResultsFront, players, playerNames, frontStake, tiePushes);
  const back = computeSegment(holeResultsBack, players, playerNames, backStake, tiePushes);
  const overall = computeSegment(holeResultsAll, players, playerNames, overallStake, tiePushes);

  front.name = "Front 9";
  back.name = "Back 9";
  overall.name = "Overall";

  const netMoney: Record<number, number> = {};
  players.forEach((p) => (netMoney[p.playerId] = 0));

  [front, back, overall].forEach((seg) => {
    Object.entries(seg.moneyMap).forEach(([pid, amt]) => {
      netMoney[Number(pid)] = (netMoney[Number(pid)] ?? 0) + amt;
    });
  });

  const description = `Front: ${front.status} | Back: ${back.status} | Overall: ${overall.status}`;
  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId],
    status: `Front: ${front.leaderId === p.playerId ? "UP" : front.leaderId == null ? "AS" : "DOWN"} | Back: ${back.leaderId === p.playerId ? "UP" : back.leaderId == null ? "AS" : "DOWN"}`,
    moneyWon: netMoney[p.playerId] ?? 0,
  }));

  return { description, playerStandings };
}
