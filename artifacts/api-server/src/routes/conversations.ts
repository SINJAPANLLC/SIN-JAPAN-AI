import { Router, type IRouter } from "express";
import { db, conversationsTable, messagesTable, aiModelsTable, agentsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable } from "@workspace/db";
import { eq, and, desc, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";

const router: IRouter = Router();

async function conversationWithRelations(conv: any) {
  const [msgCount] = await db.select({ count: count() }).from(messagesTable).where(eq(messagesTable.conversationId, conv.id));
  let model = null;
  let agent = null;

  if (conv.aiModelId) {
    const rows = await db.select({ model: aiModelsTable, category: categoriesTable, provider: providersTable })
      .from(aiModelsTable)
      .leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
      .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
      .where(eq(aiModelsTable.id, conv.aiModelId));
    if (rows[0]) model = { ...rows[0].model, category: rows[0].category!, provider: rows[0].provider! };
  }

  if (conv.agentId) {
    const [ag] = await db.select().from(agentsTable).where(eq(agentsTable.id, conv.agentId));
    if (ag) agent = { ...ag, requiredIntegrations: JSON.parse(ag.requiredIntegrationsJson || "[]") };
  }

  return { ...conv, messageCount: msgCount?.count ?? 0, model, agent };
}

router.get("/conversations", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const convs = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.userId, user.id), eq(conversationsTable.isArchived, false)))
    .orderBy(desc(conversationsTable.updatedAt));
  const result = await Promise.all(convs.map(conversationWithRelations));
  res.json(result);
});

router.post("/conversations", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { type, aiModelId, agentId, title } = req.body;
  if (!type) { res.status(400).json({ error: "Type is required" }); return; }

  const [conv] = await db.insert(conversationsTable).values({
    userId: user.id,
    type,
    aiModelId: aiModelId || null,
    agentId: agentId || null,
    title: title || "New Conversation",
  }).returning();
  const result = await conversationWithRelations(conv);
  res.status(201).json(result);
});

router.get("/conversations/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id)));
  if (!conv) { res.status(404).json({ error: "Conversation not found" }); return; }
  const result = await conversationWithRelations(conv);
  res.json(result);
});

router.patch("/conversations/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const { title, isPinned, isArchived } = req.body;

  const [conv] = await db.update(conversationsTable)
    .set({ title, isPinned, isArchived })
    .where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id)))
    .returning();
  if (!conv) { res.status(404).json({ error: "Conversation not found" }); return; }
  const result = await conversationWithRelations(conv);
  res.json(result);
});

router.delete("/conversations/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  await db.delete(messagesTable).where(eq(messagesTable.conversationId, id));
  await db.delete(conversationsTable).where(and(eq(conversationsTable.id, id), eq(conversationsTable.userId, user.id)));
  res.sendStatus(204);
});

// Messages
router.get("/conversations/:conversationId/messages", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.conversationId) ? req.params.conversationId[0] : req.params.conversationId;
  const conversationId = parseInt(rawId, 10);

  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, conversationId), eq(conversationsTable.userId, user.id)));
  if (!conv) { res.status(404).json({ error: "Conversation not found" }); return; }

  const messages = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(messagesTable.createdAt);
  res.json(messages);
});

router.post("/conversations/:conversationId/messages", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.conversationId) ? req.params.conversationId[0] : req.params.conversationId;
  const conversationId = parseInt(rawId, 10);

  const [conv] = await db.select().from(conversationsTable)
    .where(and(eq(conversationsTable.id, conversationId), eq(conversationsTable.userId, user.id)));
  if (!conv) { res.status(404).json({ error: "Conversation not found" }); return; }

  const { content } = req.body;
  if (!content) { res.status(400).json({ error: "Content is required" }); return; }

  // Determine credit cost
  let creditCost = 1;
  let modelName = "AI";
  if (conv.aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, conv.aiModelId));
    if (model) { creditCost = model.creditCost; modelName = model.name; }
  }

  // Check wallet
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) {
    res.status(402).json({ error: "Insufficient credits" });
    return;
  }

  // Save user message
  const [userMessage] = await db.insert(messagesTable).values({
    conversationId,
    role: "user",
    content,
    creditUsed: 0,
    rawCost: 0,
  }).returning();

  // Generate AI response (TODO: integrate with actual AI provider APIs)
  const aiResponse = `Thank you for your message! I'm ${modelName}, and I received: "${content.slice(0, 50)}${content.length > 50 ? "..." : ""}". This is a placeholder response — connect a real AI provider API to get actual responses.`;

  // Save assistant message + deduct credits
  const [assistantMessage] = await db.insert(messagesTable).values({
    conversationId,
    role: "assistant",
    content: aiResponse,
    creditUsed: creditCost,
    rawCost: creditCost * 0.001,
  }).returning();

  // Deduct credits
  await deductCredits(user.id, creditCost, `Chat with ${modelName}`);

  // Log usage
  await db.insert(usageLogsTable).values({
    userId: user.id,
    aiModelId: conv.aiModelId || null,
    agentId: conv.agentId || null,
    requestType: "chat",
    inputUnits: content.split(" ").length,
    outputUnits: aiResponse.split(" ").length,
    rawCost: creditCost * 0.001,
    creditUsed: creditCost,
    latencyMs: 100,
    status: "success",
  });

  // Update conversation
  await db.update(conversationsTable)
    .set({ updatedAt: new Date() })
    .where(eq(conversationsTable.id, conversationId));

  res.status(201).json({ userMessage, assistantMessage });
});

export default router;
