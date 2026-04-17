import type { GameEvent, RoundPlayer, Game } from "@workspace/db";

interface DotsSettings {
  dotValue?: number;
  enabledDots?: string[];
}

const DEFAULT_ENABLED_DOTS = ["birdie", "eagle", "sandy", "greenie", "snake"];

export function computeDotsStandings(
  game: Game,
  events: GameEvent[],
  players: RoundPlayer[],
  playerNames: Record<number, string>
): { description: string; playerStandings: { playerId: number; playerName: string; status: string; moneyWon: number }[] } {
  const settings = (game.settings ?? {}) as DotsSettings;
  const dotValue = settings.dotValue ?? game.stakeAmount;
  const enabledDots = settings.enabledDots ?? DEFAULT_ENABLED_DOTS;

  const playerDots: Record<number, number> = {};
  players.forEach((p) => (playerDots[p.playerId] = 0));

  const relevantEvents = events.filter((e) => enabledDots.includes(e.eventType));

  relevantEvents.forEach((e) => {
    if (e.eventType === "snake") {
      // Snake (3-putt) subtracts from player and adds to others
      players.forEach((p) => {
        if (p.playerId === e.playerId) {
          playerDots[p.playerId] = (playerDots[p.playerId] ?? 0) - e.value;
        }
      });
    } else {
      playerDots[e.playerId] = (playerDots[e.playerId] ?? 0) + e.value;
    }
  });

  const totalDots = Object.values(playerDots).reduce((a, b) => a + Math.abs(b), 0);
  const description = `${relevantEvents.length} events recorded | ${dotValue.toFixed(0)}/dot`;

  const playerStandings = players.map((p) => ({
    playerId: p.playerId,
    playerName: playerNames[p.playerId],
    status: `${playerDots[p.playerId] ?? 0} dot${Math.abs(playerDots[p.playerId] ?? 0) !== 1 ? "s" : ""}`,
    moneyWon: (playerDots[p.playerId] ?? 0) * dotValue,
  }));

  return { description, playerStandings };
}
