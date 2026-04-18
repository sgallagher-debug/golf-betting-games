import type { RoundPlayer, CourseHole, Game, ScoredHole } from "./types";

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
  winner: number | null;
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
  scores: ScoredHole[],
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
    const score = scoringMode === "net" && s.netScore != null ? s.netScore : s.grossScore;
    return { playerId: s.playerId, score };
  });

  const minScore = Math.min(...playerScores.map((p) => p.score));
  const winners = playerScores.filter((p) => p.score === minScore);
  return { holeNumber, winner: winners.length === 1 ? winners[0].playerId : null, par };
}

function resolveMatch(
  score: number,
  p1Id: number,
  p2Id: number,
  playerNames: Record<number, string>,
  stake: number,
  tiePushes: boolean
): { leaderId: number | null; moneyMap: Record<number, number>; status: string; pushed: boolean } {
  const moneyMap: Record<number, number> = {};
  let leaderId: number | null = null;
  let status = "All square";
  let pushed = false;

  if (score > 0) {
    leaderId = p1Id;
    status = `${playerNames[p1Id] ?? ""} up ${score}`;
    moneyMap[p1Id] = stake;
    moneyMap[p2Id] = -stake;
  } else if (score < 0) {
    leaderId = p2Id;
    status = `${playerNames[p2Id] ?? ""} up ${Math.abs(score)}`;
    moneyMap[p2Id] = stake;
    moneyMap[p1Id] = -stake;
  } else if (tiePushes) {
    status = "All square (pushed)";
    pushed = true;
  }

  return { leaderId, moneyMap, status, pushed };
}

function computeSegment(
  holeResults: HoleResult[],
  players: RoundPlayer[],
  playerNames: Record<number, string>,
  stake: number,
  tiePushes: boolean,
  autoPress: boolean,
  pressAt: number,
  maxPresses: number
): SegmentResult & { pushed: boolean } {
  if (players.length !== 2) {
    const result = computeSegmentMultiplayer(holeResults, players, playerNames, stake);
    return { ...result, pushed: false };
  }

  const [p1, p2] = players;
  const p1Id = p1.playerId;
  const p2Id = p2.playerId;

  let mainScore = 0;
  const presses: { score: number; pressCount: number }[] = [];
  let pressesTriggered = 0;
  const moneyMap: Record<number, number> = { [p1Id]: 0, [p2Id]: 0 };

  for (const r of holeResults) {
    if (r.winner === p1Id) {
      mainScore++;
      presses.forEach((p) => p.score++);
    } else if (r.winner === p2Id) {
      mainScore--;
      presses.forEach((p) => p.score--);
    }

    if (autoPress && pressesTriggered < maxPresses) {
      if (mainScore <= -pressAt || mainScore >= pressAt) {
        presses.push({ score: 0, pressCount: pressesTriggered });
        pressesTriggered++;
      }
    }
  }

  const mainResult = resolveMatch(mainScore, p1Id, p2Id, playerNames, stake, tiePushes);
  Object.entries(mainResult.moneyMap).forEach(([pid, amt]) => {
    moneyMap[Number(pid)] = (moneyMap[Number(pid)] ?? 0) + amt;
  });

  for (const press of presses) {
    const pressResult = resolveMatch(press.score, p1Id, p2Id, playerNames, stake, false);
    Object.entries(pressResult.moneyMap).forEach(([pid, amt]) => {
      moneyMap[Number(pid)] = (moneyMap[Number(pid)] ?? 0) + amt;
    });
  }

  const pressNote = presses.length > 0 ? ` (+${presses.length} press${presses.length > 1 ? "es" : ""})` : "";
  const status = mainResult.status + pressNote;

  return {
    name: "",
    stake,
    status,
    leaderId: mainResult.leaderId,
    leaderName: mainResult.status,
    margin: Math.abs(mainScore),
    moneyMap: mainResult.pushed ? {} : moneyMap,
    pushed: mainResult.pushed,
  };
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
  if (leaderId != null) {
    const losers = players.filter((p) => p.playerId !== leaderId);
    moneyMap[leaderId] = stake * losers.length;
    losers.forEach((p) => (moneyMap[p.playerId] = -stake));
  }
  return { name: "", stake, status: leaderName, leaderId, leaderName, margin: maxWins, moneyMap };
}

export function computeNassauStandings(
  game: Game,
  scores: ScoredHole[],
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
  const autoPress = settings.autoPress ?? false;
  const pressAt = settings.pressAt ?? 2;
  const maxPresses = settings.maxPresses ?? 3;

  const holeCount = holes.length > 0 ? Math.max(...holes.map((h) => h.holeNumber)) : 18;
  const allHoles = Array.from({ length: holeCount }, (_, i) => i + 1);

  const netMoney: Record<number, number> = {};
  players.forEach((p) => (netMoney[p.playerId] = 0));

  let description: string;
  let playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[];

  if (holeCount <= 9) {
    // 9-hole round: single Nassau bet (no front/back split)
    const holeResultsAll = allHoles.map((h) => computeHoleWinner(h, scores, players, holes, game.scoringMode));
    const overall = computeSegment(holeResultsAll, players, playerNames, overallStake, tiePushes, autoPress, pressAt, maxPresses);
    overall.name = "Overall";

    Object.entries(overall.moneyMap).forEach(([pid, amt]) => {
      netMoney[Number(pid)] = (netMoney[Number(pid)] ?? 0) + amt;
    });

    description = `Overall: ${overall.status}`;
    playerStandings = players.map((p) => ({
      playerId: p.playerId,
      playerName: playerNames[p.playerId] ?? "",
      status: overall.leaderId === p.playerId ? "UP" : overall.leaderId == null ? "AS" : "DOWN",
      moneyWon: netMoney[p.playerId] ?? 0,
    }));
  } else {
    // 18-hole round: Front 9, Back 9, Overall
    const frontHoles = allHoles.slice(0, 9);
    const backHoles = allHoles.slice(9);

    const holeResultsFront = frontHoles.map((h) => computeHoleWinner(h, scores, players, holes, game.scoringMode));
    const holeResultsBack = backHoles.map((h) => computeHoleWinner(h, scores, players, holes, game.scoringMode));
    const holeResultsAll = [...holeResultsFront, ...holeResultsBack];

    const front = computeSegment(holeResultsFront, players, playerNames, frontStake, tiePushes, autoPress, pressAt, maxPresses);
    const back = computeSegment(holeResultsBack, players, playerNames, backStake, tiePushes, autoPress, pressAt, maxPresses);

    // When tiePushes=true, tied segment stakes are added to the overall bet
    const effectiveOverallStake = overallStake
      + (tiePushes && front.pushed ? frontStake : 0)
      + (tiePushes && back.pushed ? backStake : 0);

    const overall = computeSegment(holeResultsAll, players, playerNames, effectiveOverallStake, false, autoPress, pressAt, maxPresses);

    front.name = "Front 9";
    back.name = "Back 9";
    overall.name = "Overall";

    [front, back, overall].forEach((seg) => {
      Object.entries(seg.moneyMap).forEach(([pid, amt]) => {
        netMoney[Number(pid)] = (netMoney[Number(pid)] ?? 0) + amt;
      });
    });

    description = `Front: ${front.status} | Back: ${back.status} | Overall: ${overall.status}`;
    playerStandings = players.map((p) => ({
      playerId: p.playerId,
      playerName: playerNames[p.playerId] ?? "",
      status: `Front: ${front.leaderId === p.playerId ? "UP" : front.leaderId == null ? "AS" : "DOWN"} | Back: ${back.leaderId === p.playerId ? "UP" : back.leaderId == null ? "AS" : "DOWN"}`,
      moneyWon: netMoney[p.playerId] ?? 0,
    }));
  }

  return { description, playerStandings };
}
