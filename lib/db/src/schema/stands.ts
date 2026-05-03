import { pgTable, text, serial, integer, numeric, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { kidsTable } from "./kids";
import { charitiesTable } from "./charities";

export const standsTable = pgTable("stands", {
  id: serial("id").primaryKey(),
  kidId: integer("kid_id").notNull().references(() => kidsTable.id, { onDelete: "cascade" }),
  charityId: integer("charity_id").notNull().references(() => charitiesTable.id),
  name: text("name").notNull(),
  description: text("description").notNull(),
  bannerUrl: text("banner_url"),
  logoUrl: text("logo_url"),
  charityPercent: numeric("charity_percent", { precision: 5, scale: 2 }).notNull(),
  pickupEnabled: boolean("pickup_enabled").notNull().default(false),
  pickupStreet: text("pickup_street"),
  pickupCity: text("pickup_city"),
  pickupRegion: text("pickup_region"),
  pickupCountry: text("pickup_country"),
  pickupPostalCode: text("pickup_postal_code"),
  pickupNotes: text("pickup_notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStandSchema = createInsertSchema(standsTable).omit({ id: true, createdAt: true });
export type InsertStand = z.infer<typeof insertStandSchema>;
export type Stand = typeof standsTable.$inferSelect;
