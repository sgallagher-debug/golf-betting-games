import { pgTable, serial, integer, text, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { roundsTable } from "./rounds";

export const gamesTable = pgTable("games", {
  id: serial("id").primaryKey(),
  roundId: integer("round_id").notNull().references(() => roundsTable.id, { onDelete: "cascade" }),
  gameType: text("game_type").notNull(), // nassau | skins | match_play | best_ball | dots | quota | stroke_play
  stakeAmount: real("stake_amount").notNull().default(1),
  scoringMode: text("scoring_mode").notNull().default("gross"), // gross | net
  settings: jsonb("settings").notNull().default("{}"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGameSchema = createInsertSchema(gamesTable).omit({ id: true, createdAt: true });
export type InsertGame = z.infer<typeof insertGameSchema>;
export type Game = typeof gamesTable.$inferSelect;
