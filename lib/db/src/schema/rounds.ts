import { pgTable, serial, integer, text, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { coursesTable } from "./courses";
import { playersTable } from "./players";

export const roundsTable = pgTable("rounds", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => coursesTable.id),
  date: date("date").notNull(),
  holeCount: integer("hole_count").notNull().default(18),
  status: text("status").notNull().default("setup"), // setup | active | complete
  currentHole: integer("current_hole").notNull().default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const roundPlayersTable = pgTable("round_players", {
  id: serial("id").primaryKey(),
  roundId: integer("round_id").notNull().references(() => roundsTable.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => playersTable.id),
  playingHandicap: integer("playing_handicap"),
  teeBox: text("tee_box"),
});

export const insertRoundSchema = createInsertSchema(roundsTable).omit({ id: true, createdAt: true, status: true, currentHole: true });
export const insertRoundPlayerSchema = createInsertSchema(roundPlayersTable).omit({ id: true });
export type InsertRound = z.infer<typeof insertRoundSchema>;
export type Round = typeof roundsTable.$inferSelect;
export type RoundPlayer = typeof roundPlayersTable.$inferSelect;
