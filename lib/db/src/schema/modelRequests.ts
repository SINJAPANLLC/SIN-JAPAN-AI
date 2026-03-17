import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const modelRequestsTable = pgTable("model_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  requestType: text("request_type", { enum: ["new_model", "bring_own_key"] }).notNull().default("new_model"),
  modelName: text("model_name").notNull(),
  providerName: text("provider_name"),
  useCase: text("use_case"),
  usageType: text("usage_type", { enum: ["personal", "commercial"] }),
  estimatedMonthlyRequests: text("estimated_monthly_requests"),
  externalApiKey: text("external_api_key"),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  adminNote: text("admin_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type ModelRequest = typeof modelRequestsTable.$inferSelect;
