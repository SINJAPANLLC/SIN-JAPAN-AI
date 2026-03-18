import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "admin"] }).notNull().default("user"),
  avatarUrl: text("avatar_url"),
  isActive: boolean("is_active").notNull().default(true),
  oauthProvider: text("oauth_provider"),
  oauthId: text("oauth_id"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  lastLoginIp: text("last_login_ip"),
  lastLoginDevice: text("last_login_device"),
  lastLoginLocation: text("last_login_location"),
  loginCount: integer("login_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  // パーソナライズ設定
  nickname: text("nickname"),
  occupation: text("occupation"),
  aboutYou: text("about_you"),
  customInstructions: text("custom_instructions"),
  personaMemory: boolean("persona_memory").notNull().default(true),
  personaChatHistory: boolean("persona_chat_history").notNull().default(true),
  personaRecordHistory: boolean("persona_record_history").notNull().default(false),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
