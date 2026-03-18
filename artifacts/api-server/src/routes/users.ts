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
    // パーソナライズ
    nickname: user.nickname,
    occupation: user.occupation,
    aboutYou: user.aboutYou,
    customInstructions: user.customInstructions,
    personaMemory: user.personaMemory,
    personaChatHistory: user.personaChatHistory,
    personaRecordHistory: user.personaRecordHistory,
  });
});

router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const {
    name, avatarUrl, email,
    nickname, occupation, aboutYou, customInstructions,
    personaMemory, personaChatHistory, personaRecordHistory,
  } = req.body;

  // メールアドレス変更時は重複チェック
  if (email && email !== user.email) {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (existing) {
      res.status(400).json({ error: "そのメールアドレスはすでに使用されています" }); return;
    }
  }

  const [updated] = await db.update(usersTable)
    .set({
      name: name || user.name,
      email: email || user.email,
      avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl,
      nickname: nickname !== undefined ? nickname : user.nickname,
      occupation: occupation !== undefined ? occupation : user.occupation,
      aboutYou: aboutYou !== undefined ? aboutYou : user.aboutYou,
      customInstructions: customInstructions !== undefined ? customInstructions : user.customInstructions,
      personaMemory: personaMemory !== undefined ? personaMemory : user.personaMemory,
      personaChatHistory: personaChatHistory !== undefined ? personaChatHistory : user.personaChatHistory,
      personaRecordHistory: personaRecordHistory !== undefined ? personaRecordHistory : user.personaRecordHistory,
    })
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
    nickname: updated.nickname,
    occupation: updated.occupation,
    aboutYou: updated.aboutYou,
    customInstructions: updated.customInstructions,
    personaMemory: updated.personaMemory,
    personaChatHistory: updated.personaChatHistory,
    personaRecordHistory: updated.personaRecordHistory,
  });
});

export default router;
