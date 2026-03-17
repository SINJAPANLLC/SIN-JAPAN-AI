import { pgTable, text, serial, boolean, integer, timestamp } from "drizzle-orm/pg-core";

export const appItemsTable = pgTable("app_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull().default("app"),
  description: text("description"),
  longDescription: text("long_description"),
  url: text("url"),
  iconBase64: text("icon_base64"),
  tags: text("tags"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type AppItem = typeof appItemsTable.$inferSelect;
