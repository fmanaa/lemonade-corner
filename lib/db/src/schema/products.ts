import { pgTable, text, serial, integer, numeric, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { standsTable } from "./stands";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  standId: integer("stand_id").notNull().references(() => standsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 6, scale: 2 }).notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  images: jsonb("images").$type<string[]>().default([]),
  stock: integer("stock").notNull().default(1),
  personalizationEnabled: boolean("personalization_enabled").notNull().default(false),
  personalizationOptions: text("personalization_options"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
