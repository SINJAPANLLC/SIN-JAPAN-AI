import { Router, type IRouter } from "express";
import { randomUUID } from "crypto";
import {
  db,
  paymentsTable,
  creditWalletsTable,
  creditTransactionsTable,
  subscriptionPlansTable,
  userSubscriptionsTable,
} from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { createPayment, SQUARE_JS_URL, SQUARE_ENV } from "../lib/square-client.js";

const router: IRouter = Router();

// Credit packages available for one-time purchase
export const CREDIT_PACKAGES = [
  { id: "pack_100",  credits: 100,  amountYen: 500,   label: "100 クレジット" },
  { id: "pack_300",  credits: 300,  amountYen: 1200,  label: "300 クレジット" },
  { id: "pack_700",  credits: 700,  amountYen: 2500,  label: "700 クレジット",  badge: "人気" },
  { id: "pack_1500", credits: 1500, amountYen: 4800,  label: "1,500 クレジット" },
  { id: "pack_3500", credits: 3500, amountYen: 9800,  label: "3,500 クレジット", badge: "お得" },
];

// Return Square config for the frontend (no secrets exposed)
router.get("/payments/config", (_req, res): void => {
  res.json({
    applicationId: process.env.SQUARE_APPLICATION_ID ?? "",
    locationId: process.env.SQUARE_LOCATION_ID ?? "",
    environment: SQUARE_ENV,
    squareJsUrl: SQUARE_JS_URL,
    isConfigured: !!(
      process.env.SQUARE_APPLICATION_ID &&
      process.env.SQUARE_ACCESS_TOKEN &&
      process.env.SQUARE_LOCATION_ID
    ),
  });
});

// Return credit packages
router.get("/payments/credit-packages", (_req, res): void => {
  res.json(CREDIT_PACKAGES);
});

// Process a payment (subscription upgrade OR credit purchase)
router.post("/payments/process", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { sourceId, type, planId, packageId } = req.body;

  if (!sourceId) {
    res.status(400).json({ error: "sourceId (支払いトークン) が必要です" });
    return;
  }
  if (!["subscription", "credit_purchase"].includes(type)) {
    res.status(400).json({ error: "type は subscription または credit_purchase を指定してください" });
    return;
  }

  let amountYen = 0;
  let creditAmount = 0;
  let note = "";
  let resolvedPlanId: number | null = null;

  if (type === "subscription") {
    if (!planId) { res.status(400).json({ error: "planId が必要です" }); return; }
    const [plan] = await db.select().from(subscriptionPlansTable).where(eq(subscriptionPlansTable.id, planId));
    if (!plan) { res.status(404).json({ error: "プランが見つかりません" }); return; }
    amountYen = Math.round(plan.monthlyPrice);
    creditAmount = plan.includedCredits;
    note = `SIN JAPAN AI ${plan.name} プラン`;
    resolvedPlanId = plan.id;
  } else {
    // credit_purchase
    const pkg = CREDIT_PACKAGES.find(p => p.id === packageId);
    if (!pkg) { res.status(400).json({ error: "クレジットパッケージが見つかりません" }); return; }
    amountYen = pkg.amountYen;
    creditAmount = pkg.credits;
    note = `SIN JAPAN AI ${pkg.label}`;
  }

  if (amountYen <= 0) {
    res.status(400).json({ error: "無料プランはお支払い不要です" });
    return;
  }

  // Create a pending payment record
  const idempotencyKey = randomUUID();
  const [payment] = await db.insert(paymentsTable).values({
    userId: user.id,
    type,
    planId: resolvedPlanId,
    creditAmount,
    amountYen,
    status: "pending",
    note,
  }).returning();

  try {
    // Process with Square
    const result = await createPayment({
      sourceId,
      amountYen,
      idempotencyKey,
      note,
    });

    // Mark payment completed
    await db.update(paymentsTable).set({
      squarePaymentId: result.paymentId,
      squareOrderId: result.orderId,
      status: "completed",
    }).where(eq(paymentsTable.id, payment.id));

    // Update wallet / subscription
    const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
    const newBalance = (wallet?.balance ?? 0) + creditAmount;

    await db.update(creditWalletsTable).set({
      balance: newBalance,
      lifetimePurchased: (wallet?.lifetimePurchased ?? 0) + creditAmount,
    }).where(eq(creditWalletsTable.userId, user.id));

    await db.insert(creditTransactionsTable).values({
      userId: user.id,
      type: "purchase",
      amount: creditAmount,
      balanceAfter: newBalance,
      sourceType: "square_payment",
      sourceId: result.paymentId,
      note,
    });

    if (type === "subscription" && resolvedPlanId) {
      // Expire old subscription
      await db.update(userSubscriptionsTable)
        .set({ status: "expired" })
        .where(and(
          eq(userSubscriptionsTable.userId, user.id),
          eq(userSubscriptionsTable.status, "active")
        ));

      // Create new subscription (expires in 30 days)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await db.insert(userSubscriptionsTable).values({
        userId: user.id,
        planId: resolvedPlanId,
        status: "active",
        expiresAt,
        autoRenew: true,
      });
    }

    res.json({
      success: true,
      paymentId: result.paymentId,
      creditsAdded: creditAmount,
      newBalance,
    });
  } catch (err: any) {
    // Mark payment failed
    await db.update(paymentsTable).set({ status: "failed" }).where(eq(paymentsTable.id, payment.id));
    console.error("Square payment error:", err.message);
    res.status(402).json({ error: err.message ?? "お支払い処理に失敗しました" });
  }
});

// Payment history for current user
router.get("/payments/history", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const history = await db.select().from(paymentsTable)
    .where(eq(paymentsTable.userId, user.id))
    .orderBy(paymentsTable.createdAt);
  res.json(history);
});

// Square webhook (for recurring billing / refunds etc.)
router.post("/payments/webhook", async (req, res): Promise<void> => {
  // TODO: verify Square-Signature header
  const event = req.body;
  console.log("Square webhook:", event?.type);
  res.sendStatus(200);
});

export default router;
