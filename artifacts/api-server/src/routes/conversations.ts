import { Router, type IRouter } from "express";
import { db, conversationsTable, messagesTable, aiModelsTable, agentsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable } from "@workspace/db";
import { eq, and, desc, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL } from "../lib/ai-client.js";
import type OpenAI from "openai";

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

  // Get model info
  let creditCost = 1;
  let modelName = "AI";
  let modelKey = DEFAULT_MODEL;

  if (conv.aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, conv.aiModelId));
    if (model) {
      creditCost = model.creditCost;
      modelName = model.name;
      modelKey = model.modelKey || DEFAULT_MODEL;
    }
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

  // Load prior messages for context (up to 30 most recent)
  const priorMessages = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(messagesTable.createdAt);

  // Get agent system prompt if applicable
  let systemPrompt = `あなたは「SIN JAPAN AI」の汎用AIアシスタントです。丁寧でわかりやすい回答をしてください。`;
  if (conv.agentId) {
    const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, conv.agentId));
    if (agent?.systemPrompt) systemPrompt = agent.systemPrompt;
  } else {
    const prompts: Record<string, string> = {
      chat:    `あなたは「SIN JAPAN AI」の汎用AIアシスタントです。丁寧でわかりやすい回答をしてください。`,
      writing: `あなたは「SIN JAPAN AI」のプロライターです。ユーザーの要望に応じて、構成・表現・文体に優れた文章を作成してください。`,
      code:    `あなたは「SIN JAPAN AI」の上級エンジニアです。正確で読みやすいコードを生成・解説してください。コードはコードブロックで出力してください。`,
      agent:   `あなたは「SIN JAPAN AI」の自律型AIエージェントです。ユーザーのタスクを分解し、ステップバイステップで解決策を提示してください。`,
    };
    systemPrompt = prompts[conv.type] ?? prompts["chat"];
  }

  const chatMessages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...priorMessages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  const startTime = Date.now();
  let aiResponse = "";
  try {
    const completion = await openrouter.chat.completions.create({
      model: modelKey,
      max_tokens: 8192,
      messages: chatMessages,
    });
    aiResponse = completion.choices[0]?.message?.content ?? "（応答を取得できませんでした）";
  } catch (err: any) {
    console.error("OpenRouter error:", err?.message);
    aiResponse = `申し訳ありません。AIの応答中にエラーが発生しました。(${err?.message ?? "Unknown error"})`;
  }
  const latencyMs = Date.now() - startTime;

  const [assistantMessage] = await db.insert(messagesTable).values({
    conversationId,
    role: "assistant",
    content: aiResponse,
    creditUsed: creditCost,
    rawCost: creditCost * 0.001,
  }).returning();

  const deducted = await deductCredits(user.id, creditCost, `Chat with ${modelName}`);
  if (!deducted) {
    console.warn(`[credits] deduction failed for user ${user.id} (creditCost=${creditCost}) — possible concurrent request`);
  }

  await db.insert(usageLogsTable).values({
    userId: user.id,
    aiModelId: conv.aiModelId || null,
    agentId: conv.agentId || null,
    requestType: "chat",
    inputUnits: content.split(" ").length,
    outputUnits: aiResponse.split(" ").length,
    rawCost: creditCost * 0.001,
    creditUsed: deducted ? creditCost : 0,
    latencyMs,
    status: "success",
  });

  await db.update(conversationsTable)
    .set({ updatedAt: new Date() })
    .where(eq(conversationsTable.id, conversationId));

  res.status(201).json({ userMessage, assistantMessage });
});

export default router;
