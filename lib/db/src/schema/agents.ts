import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./categories";
import { providersTable } from "./providers";

export const agentsTable = pgTable("agents", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => categoriesTable.id),
  providerId: integer("provider_id").references(() => providersTable.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  systemPrompt: text("system_prompt"),
  defaultModelId: integer("default_model_id"),
  toolsJson: text("tools_json").default("[]"),
  requiredIntegrationsJson: text("required_integrations_json").default("[]"),
  thumbnailUrl: text("thumbnail_url"),
  badge: text("badge"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  creditCost: integer("credit_cost").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAgentSchema = createInsertSchema(agentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAgent = z.infer<typeof insertAgentSchema>;
export type Agent = typeof agentsTable.$inferSelect;
