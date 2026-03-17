import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import categoriesRouter from "./categories.js";
import providersRouter from "./providers.js";
import modelsRouter from "./models.js";
import agentsRouter from "./agents.js";
import conversationsRouter from "./conversations.js";
import generationRouter from "./generation.js";
import creditsRouter from "./credits.js";
import subscriptionsRouter from "./subscriptions.js";
import usageRouter from "./usage.js";
import integrationsRouter from "./integrations.js";
import usersRouter from "./users.js";
import adminRouter from "./admin.js";
import oauthRouter from "./oauth.js";
import passwordResetRouter from "./password-reset.js";
import paymentsRouter from "./payments.js";
import contactRouter from "./contact.js";
import devRouter from "./dev.js";
import { db, systemSettingsTable, announcementsTable, menuItemsTable } from "@workspace/db";
import { inArray, eq, and, or, isNull, lte, gte, asc } from "drizzle-orm";

const router: IRouter = Router();

const PUBLIC_SETTING_KEYS = [
  "app_name",
  "social_x",
  "social_youtube",
  "social_linkedin",
  "social_instagram",
  "social_tiktok",
  "social_discord",
  "link_app_store",
  "link_google_play",
];

router.get("/public/settings", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(systemSettingsTable)
    .where(inArray(systemSettingsTable.key, PUBLIC_SETTING_KEYS));
  const result: Record<string, string> = {};
  for (const row of rows) {
    result[row.key] = row.value ?? "";
  }
  res.json(result);
});

router.get("/menu-items", async (_req, res): Promise<void> => {
  const items = await db
    .select()
    .from(menuItemsTable)
    .where(eq(menuItemsTable.isEnabled, true))
    .orderBy(asc(menuItemsTable.sortOrder), asc(menuItemsTable.createdAt));
  res.json(items);
});

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(providersRouter);
router.use(modelsRouter);
router.use(agentsRouter);
router.use(conversationsRouter);
router.use(generationRouter);
router.use(creditsRouter);
router.use(subscriptionsRouter);
router.use(usageRouter);
router.use(integrationsRouter);
router.use(usersRouter);
router.use(oauthRouter);
router.use(passwordResetRouter);
router.use(paymentsRouter);
router.use(contactRouter);
router.use(devRouter);

router.get("/announcements", async (_req, res): Promise<void> => {
  const now = new Date();
  const active = await db
    .select()
    .from(announcementsTable)
    .where(
      and(
        eq(announcementsTable.isActive, true),
        or(
          isNull(announcementsTable.type),
          eq(announcementsTable.type, "banner"),
          eq(announcementsTable.type, "popup")
        ),
        or(isNull(announcementsTable.startsAt), lte(announcementsTable.startsAt, now)),
        or(isNull(announcementsTable.endsAt), gte(announcementsTable.endsAt, now))
      )
    );
  res.json(active);
});

router.use(adminRouter);

export default router;
