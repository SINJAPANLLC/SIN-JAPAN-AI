import { db, creditWalletsTable, creditTransactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function deductCredits(userId: number, amount: number, note: string): Promise<boolean> {
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, userId));
  if (!wallet || wallet.balance < amount) return false;

  const newBalance = wallet.balance - amount;
  await db.update(creditWalletsTable)
    .set({ balance: newBalance, lifetimeUsed: wallet.lifetimeUsed + amount })
    .where(eq(creditWalletsTable.userId, userId));

  await db.insert(creditTransactionsTable).values({
    userId,
    type: "use",
    amount: -amount,
    balanceAfter: newBalance,
    sourceType: "api",
    note,
  });
  return true;
}

export async function addCredits(userId: number, amount: number, type: "grant" | "purchase" | "refund" | "adjustment", note?: string): Promise<void> {
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, userId));
  if (!wallet) return;

  // Clamp balance to 0 — never allow negative credit balance
  const newBalance = Math.max(0, wallet.balance + amount);
  const actualChange = newBalance - wallet.balance; // may differ from amount if clamped
  await db.update(creditWalletsTable)
    .set({ balance: newBalance, lifetimePurchased: wallet.lifetimePurchased + (type === "purchase" || type === "grant" ? Math.max(0, amount) : 0) })
    .where(eq(creditWalletsTable.userId, userId));

  await db.insert(creditTransactionsTable).values({
    userId,
    type,
    amount: actualChange,
    balanceAfter: newBalance,
    note: note || null,
  });
}
