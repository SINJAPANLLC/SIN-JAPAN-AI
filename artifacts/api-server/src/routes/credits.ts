import { Router, type IRouter } from "express";
import { db, creditWalletsTable, creditTransactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/credits/wallet", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet) { res.status(404).json({ error: "Wallet not found" }); return; }
  res.json(wallet);
});

router.get("/credits/transactions", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const txns = await db.select().from(creditTransactionsTable)
    .where(eq(creditTransactionsTable.userId, user.id))
    .orderBy(desc(creditTransactionsTable.createdAt))
    .limit(50);
  res.json(txns);
});

export default router;
