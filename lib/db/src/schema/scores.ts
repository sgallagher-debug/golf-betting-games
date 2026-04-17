import { pgTable, serial, integer, boolean, timestamp, text, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { roundsTable } from "./rounds";
import { playersTable } from "./players";

export const holeScoresTable = pgTable("hole_scores", {
  id: serial("id").primaryKey(),
  roundId: integer("round_id").notNull().references(() => roundsTable.id, { onDelete: "cascade" }),
  holeNumber: integer("hole_number").notNull(),
  playerId: integer("player_id").notNull().references(() => playersTable.id),
  grossScore: integer("gross_score").notNull(),
  netScore: integer("net_score"),
  putts: integer("putts"),
  fairwayHit: boolean("fairway_hit"),
  gir: boolean("gir"),
  sandSave: boolean("sand_save"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const gameEventsTable = pgTable("game_events", {
  id: serial("id").primaryKey(),
  roundId: integer("round_id").notNull().references(() => roundsTable.id, { onDelete: "cascade" }),
  holeNumber: integer("hole_number").notNull(),
  playerId: integer("player_id").notNull().references(() => playersTable.id),
  eventType: text("event_type").notNull(), // birdie | eagle | sandy | greenie | barkie | poley | long_drive | closest_pin | snake | custom
  value: real("value").notNull().default(1),
  metadata: text("metadata"), // for extra data if needed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const settlementsTable = pgTable("settlements", {
  id: serial("id").primaryKey(),
  roundId: integer("round_id").notNull().references(() => roundsTable.id, { onDelete: "cascade" }),
  playerId: integer("player_id").notNull().references(() => playersTable.id),
  amountWonLost: real("amount_won_lost").notNull().default(0),
  settled: boolean("settled").notNull().default(false),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertHoleScoreSchema = createInsertSchema(holeScoresTable).omit({ id: true, updatedAt: true });
export const insertGameEventSchema = createInsertSchema(gameEventsTable).omit({ id: true, createdAt: true });
export const insertSettlementSchema = createInsertSchema(settlementsTable).omit({ id: true, updatedAt: true });
export type InsertHoleScore = z.infer<typeof insertHoleScoreSchema>;
export type HoleScore = typeof holeScoresTable.$inferSelect;
export type GameEvent = typeof gameEventsTable.$inferSelect;
export type Settlement = typeof settlementsTable.$inferSelect;
