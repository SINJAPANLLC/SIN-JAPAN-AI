import { Router } from "express";
import { db, supportTicketsTable } from "@workspace/db";
import { sendContactConfirmation, sendAdminContactNotification } from "../lib/mailer.js";

const router = Router();

router.post("/contact", async (req, res): Promise<void> => {
  const { name, email, category = "general", subject, body, userId } = req.body;

  if (!email || !subject || !body) {
    res.status(400).json({ error: "email, subject, body are required" });
    return;
  }

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }

  const fullBody = name ? `差出人: ${name}\n\n${body}` : body;

  try {
    const [ticket] = await db.insert(supportTicketsTable).values({
      userId: userId || null,
      email,
      category,
      subject,
      body: fullBody,
      status: "open",
    }).returning();

    res.status(201).json({ ok: true, ticketId: ticket.id });

    setImmediate(async () => {
      try {
        await sendContactConfirmation(email, subject, ticket.id, category, fullBody);
      } catch (err) {
        console.warn("[mailer] contact confirmation failed:", err);
      }
      try {
        await sendAdminContactNotification(email, subject, category, fullBody, ticket.id);
      } catch (err) {
        console.warn("[mailer] admin notification failed:", err);
      }
    });
  } catch (err) {
    console.error("[contact] DB error:", err);
    res.status(500).json({ error: "Failed to submit contact form" });
  }
});

export default router;
