import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const integrationProvidersTable = pgTable("integration_providers", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  authType: text("auth_type", { enum: ["oauth", "api_key", "none"] }).notNull().default("oauth"),
  scopesJson: text("scopes_json").default("[]"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const userIntegrationsTable = pgTable("user_integrations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  integrationProviderId: integer("integration_provider_id").notNull().references(() => integrationProvidersTable.id),
  status: text("status", { enum: ["connected", "disconnected", "error"] }).notNull().default("disconnected"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  metadataJson: text("metadata_json").default("{}"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertIntegrationProviderSchema = createInsertSchema(integrationProvidersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertIntegrationProvider = z.infer<typeof insertIntegrationProviderSchema>;
export type IntegrationProvider = typeof integrationProvidersTable.$inferSelect;

export const insertUserIntegrationSchema = createInsertSchema(userIntegrationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUserIntegration = z.infer<typeof insertUserIntegrationSchema>;
export type UserIntegration = typeof userIntegrationsTable.$inferSelect;
