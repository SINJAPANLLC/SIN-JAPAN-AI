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

  const newBalance = wallet.balance + amount;
  await db.update(creditWalletsTable)
    .set({ balance: newBalance, lifetimePurchased: wallet.lifetimePurchased + (type === "purchase" || type === "grant" ? amount : 0) })
    .where(eq(creditWalletsTable.userId, userId));

  await db.insert(creditTransactionsTable).values({
    userId,
    type,
    amount,
    balanceAfter: newBalance,
    note: note || null,
  });
}
