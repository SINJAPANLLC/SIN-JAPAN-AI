import { pgTable, text, serial, timestamp, boolean, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./categories";
import { providersTable } from "./providers";

export const aiModelsTable = pgTable("ai_models", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id),
  providerId: integer("provider_id").notNull().references(() => providersTable.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  modelKey: text("model_key").notNull(),
  modelType: text("model_type", { enum: ["text", "image", "video", "agent"] }).notNull().default("text"),
  tags: text("tags").array().notNull().default([]),
  thumbnailUrl: text("thumbnail_url"),
  badge: text("badge"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isPopular: boolean("is_popular").notNull().default(false),
  isNew: boolean("is_new").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  creditCost: integer("credit_cost").notNull().default(1),
  inputCostPerUnit: real("input_cost_per_unit").notNull().default(0),
  outputCostPerUnit: real("output_cost_per_unit").notNull().default(0),
  costUnitType: text("cost_unit_type", { enum: ["token", "image", "video", "request"] }).notNull().default("token"),
  maxTokens: integer("max_tokens"),
  maxRequestsPerMinute: integer("max_requests_per_minute"),
  configJson: text("config_json").default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAIModelSchema = createInsertSchema(aiModelsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAIModel = z.infer<typeof insertAIModelSchema>;
export type AIModel = typeof aiModelsTable.$inferSelect;
