import { Router, type IRouter } from "express";
import { db, usersTable, creditWalletsTable, userSubscriptionsTable, subscriptionPlansTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  const subRows = await db.select({ sub: userSubscriptionsTable, plan: subscriptionPlansTable })
    .from(userSubscriptionsTable)
    .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
    .where(and(eq(userSubscriptionsTable.userId, user.id), eq(userSubscriptionsTable.status, "active")));

  const subscription = subRows[0] ? { ...subRows[0].sub, plan: subRows[0].plan! } : undefined;

  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    wallet,
    subscription,
  });
});

router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { name, avatarUrl } = req.body;

  const [updated] = await db.update(usersTable)
    .set({ name: name || user.name, avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl })
    .where(eq(usersTable.id, user.id))
    .returning();

  res.json({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    role: updated.role,
    avatarUrl: updated.avatarUrl,
    isActive: updated.isActive,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  });
});

export default router;
