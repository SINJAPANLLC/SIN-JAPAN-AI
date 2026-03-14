import { Router, type IRouter } from "express";
import { db, subscriptionPlansTable, userSubscriptionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/subscriptions/plans", async (_req, res): Promise<void> => {
  const plans = await db.select().from(subscriptionPlansTable).where(eq(subscriptionPlansTable.isActive, true));
  res.json(plans);
});

router.get("/subscriptions/current", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rows = await db.select({
    sub: userSubscriptionsTable,
    plan: subscriptionPlansTable,
  })
    .from(userSubscriptionsTable)
    .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
    .where(and(eq(userSubscriptionsTable.userId, user.id), eq(userSubscriptionsTable.status, "active")));

  if (!rows[0]) { res.status(404).json({ error: "No active subscription" }); return; }
  res.json({ ...rows[0].sub, plan: rows[0].plan! });
});

export default router;
