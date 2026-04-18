import type { HoleScore, RoundPlayer, CourseHole, Game, GameEvent } from "@workspace/db";

export type { RoundPlayer, CourseHole, Game, GameEvent };

export type ScoredHole = HoleScore & { playerName: string };
