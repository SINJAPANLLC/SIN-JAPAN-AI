import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { aiModelsTable } from "./aiModels";
import { agentsTable } from "./agents";

export const generationJobsTable = pgTable("generation_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  type: text("type", { enum: ["image", "video", "agent_task"] }).notNull(),
  aiModelId: integer("ai_model_id").references(() => aiModelsTable.id),
  agentId: integer("agent_id").references(() => agentsTable.id),
  prompt: text("prompt").notNull(),
  paramsJson: text("params_json").default("{}"),
  status: text("status", { enum: ["queued", "processing", "completed", "failed"] }).notNull().default("queued"),
  resultJson: text("result_json").default("[]"),
  creditUsed: integer("credit_used").notNull().default(0),
  rawCost: real("raw_cost").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertGenerationJobSchema = createInsertSchema(generationJobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertGenerationJob = z.infer<typeof insertGenerationJobSchema>;
export type GenerationJob = typeof generationJobsTable.$inferSelect;
