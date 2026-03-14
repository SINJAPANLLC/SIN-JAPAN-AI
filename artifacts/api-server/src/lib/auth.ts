import crypto from "crypto";
import { db, usersTable, creditWalletsTable, userSubscriptionsTable, subscriptionPlansTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { Request, Response, NextFunction } from "express";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "ai-hub-salt").digest("hex");
}

export function generateToken(userId: number, role: string): string {
  const payload = JSON.stringify({ userId, role, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  const encoded = Buffer.from(payload).toString("base64");
  const sig = crypto.createHmac("sha256", process.env.JWT_SECRET || "ai-hub-secret").update(encoded).digest("hex");
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): { userId: number; role: string } | null {
  try {
    const [encoded, sig] = token.split(".");
    const expectedSig = crypto.createHmac("sha256", process.env.JWT_SECRET || "ai-hub-secret").update(encoded).digest("hex");
    if (sig !== expectedSig) return null;
    const payload = JSON.parse(Buffer.from(encoded, "base64").toString());
    if (payload.exp < Date.now()) return null;
    return { userId: payload.userId, role: payload.role };
  } catch {
    return null;
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = header.slice(7);
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.userId));
  if (!user || !user.isActive) {
    res.status(401).json({ error: "User not found or inactive" });
    return;
  }
  (req as any).user = user;
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, async () => {
    const user = (req as any).user;
    if (user.role !== "admin") {
      res.status(403).json({ error: "Admin access required" });
      return;
    }
    next();
  });
}

export async function createUserWithWallet(name: string, email: string, passwordHash: string) {
  return await db.transaction(async (tx) => {
    const [user] = await tx.insert(usersTable).values({ name, email, passwordHash }).returning();
    await tx.insert(creditWalletsTable).values({ userId: user.id, balance: 100, lifetimePurchased: 100, lifetimeUsed: 0 });

    const [freePlan] = await tx.select().from(subscriptionPlansTable).where(eq(subscriptionPlansTable.slug, "free"));
    if (freePlan) {
      await tx.insert(userSubscriptionsTable).values({
        userId: user.id,
        planId: freePlan.id,
        status: "active",
        autoRenew: false,
      });
    }
    return user;
  });
}
