import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { aiModelsTable } from "./aiModels";
import { agentsTable } from "./agents";
import { categoriesTable } from "./categories";

export const usageLogsTable = pgTable("usage_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  aiModelId: integer("ai_model_id").references(() => aiModelsTable.id),
  agentId: integer("agent_id").references(() => agentsTable.id),
  categoryId: integer("category_id").references(() => categoriesTable.id),
  requestType: text("request_type").notNull(),
  inputUnits: integer("input_units").notNull().default(0),
  outputUnits: integer("output_units").notNull().default(0),
  rawCost: real("raw_cost").notNull().default(0),
  creditUsed: integer("credit_used").notNull().default(0),
  latencyMs: integer("latency_ms"),
  status: text("status").notNull().default("success"),
  metadataJson: text("metadata_json").default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUsageLogSchema = createInsertSchema(usageLogsTable).omit({ id: true, createdAt: true });
export type InsertUsageLog = z.infer<typeof insertUsageLogSchema>;
export type UsageLog = typeof usageLogsTable.$inferSelect;
