import { Router } from "express";
import crypto from "crypto";
import { db, usersTable, passwordResetsTable } from "@workspace/db";
import { eq, and, gt } from "drizzle-orm";
import { hashPassword } from "../lib/auth.js";
import { sendPasswordResetEmail } from "../lib/mailer.js";

const router = Router();

router.post("/auth/forgot-password", async (req, res): Promise<void> => {
  const { email, lang } = req.body as { email: string; lang?: string };

  if (!email) {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email.toLowerCase().trim()));

  if (!user) {
    res.json({ success: true });
    return;
  }

  await db.delete(passwordResetsTable).where(eq(passwordResetsTable.userId, user.id));

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await db.insert(passwordResetsTable).values({ userId: user.id, token, expiresAt });

  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host = (req.headers["x-forwarded-host"] as string) || (req.headers.host as string);
  const baseUrl = `${proto}://${host}`;
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;

  try {
    await sendPasswordResetEmail(email, resetUrl, lang || "ja");
  } catch (e) {
    console.error("Failed to send password reset email:", e);
    res.status(503).json({ error: "Failed to send email. Please check SMTP configuration." });
    return;
  }

  res.json({ success: true });
});

router.post("/auth/reset-password", async (req, res): Promise<void> => {
  const { token, password } = req.body as { token: string; password: string };

  if (!token || !password) {
    res.status(400).json({ error: "Token and password are required" });
    return;
  }

  if (password.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" });
    return;
  }

  const now = new Date();
  const [reset] = await db.select().from(passwordResetsTable)
    .where(and(eq(passwordResetsTable.token, token), gt(passwordResetsTable.expiresAt, now)));

  if (!reset) {
    res.status(400).json({ error: "Invalid or expired reset token" });
    return;
  }

  const passwordHash = hashPassword(password);
  await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, reset.userId));
  await db.delete(passwordResetsTable).where(eq(passwordResetsTable.id, reset.id));

  res.json({ success: true });
});

router.get("/auth/verify-reset-token", async (req, res): Promise<void> => {
  const { token } = req.query as { token: string };
  if (!token) {
    res.status(400).json({ valid: false });
    return;
  }
  const now = new Date();
  const [reset] = await db.select().from(passwordResetsTable)
    .where(and(eq(passwordResetsTable.token, token), gt(passwordResetsTable.expiresAt, now)));
  res.json({ valid: !!reset });
});

export default router;
