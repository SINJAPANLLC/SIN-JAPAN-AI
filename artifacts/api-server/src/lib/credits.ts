import { db, creditWalletsTable, creditTransactionsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

/**
 * Atomically deducts credits from a wallet using a single SQL UPDATE with
 * a WHERE balance >= amount guard. Returns true on success, false if insufficient.
 * This prevents double-spend race conditions without needing a separate DB lock.
 */
export async function deductCredits(userId: number, amount: number, note: string): Promise<boolean> {
  const [updated] = await db
    .update(creditWalletsTable)
    .set({
      balance: sql`${creditWalletsTable.balance} - ${amount}`,
      lifetimeUsed: sql`${creditWalletsTable.lifetimeUsed} + ${amount}`,
    })
    .where(sql`${creditWalletsTable.userId} = ${userId} AND ${creditWalletsTable.balance} >= ${amount}`)
    .returning();

  if (!updated) return false;

  await db.insert(creditTransactionsTable).values({
    userId,
    type: "use",
    amount: -amount,
    balanceAfter: updated.balance,
    sourceType: "api",
    note,
  });

  return true;
}

export async function addCredits(userId: number, amount: number, type: "grant" | "purchase" | "refund" | "adjustment", note?: string): Promise<void> {
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, userId));

  if (!wallet) {
    // Safety: create wallet if missing (e.g. edge case after payment)
    const startBalance = Math.max(0, amount);
    await db.insert(creditWalletsTable).values({
      userId,
      balance: startBalance,
      lifetimePurchased: (type === "purchase" || type === "grant") ? Math.max(0, amount) : 0,
      lifetimeUsed: 0,
    });
    await db.insert(creditTransactionsTable).values({
      userId, type, amount: startBalance, balanceAfter: startBalance, note: note || null,
    });
    return;
  }

  // Clamp balance to 0 — never allow negative credit balance
  const newBalance = Math.max(0, wallet.balance + amount);
  const actualChange = newBalance - wallet.balance;

  await db.update(creditWalletsTable)
    .set({
      balance: newBalance,
      lifetimePurchased: wallet.lifetimePurchased + (type === "purchase" || type === "grant" ? Math.max(0, amount) : 0),
    })
    .where(eq(creditWalletsTable.userId, userId));

  await db.insert(creditTransactionsTable).values({
    userId,
    type,
    amount: actualChange,
    balanceAfter: newBalance,
    note: note || null,
  });
}
