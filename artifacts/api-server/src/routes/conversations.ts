import { Router, type IRouter } from "express";
import { db, conversationsTable, messagesTable, aiModelsTable, agentsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable, integrationProvidersTable, userIntegrationsTable, usersTable } from "@workspace/db";
import { eq, and, desc, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL, getTextClient } from "../lib/ai-client.js";
import { TOOL_CATALOG, executeTool, type ToolDefinition } from "../lib/tools.js";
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
    if (ag) agent = {
      ...ag,
      tools: JSON.parse(ag.toolsJson || "[]"),
      requiredIntegrations: JSON.parse(ag.requiredIntegrationsJson || "[]"),
    };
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

// 全会話を削除
router.delete("/conversations", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const convs = await db.select({ id: conversationsTable.id }).from(conversationsTable)
    .where(eq(conversationsTable.userId, user.id));
  for (const c of convs) {
    await db.delete(messagesTable).where(eq(messagesTable.conversationId, c.id));
  }
  await db.delete(conversationsTable).where(eq(conversationsTable.userId, user.id));
  res.json({ deleted: convs.length });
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

  // Model info
  let creditCost = 1;
  let modelName = "AI";
  let modelKey = DEFAULT_MODEL;

  if (conv.aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, conv.aiModelId));
    if (model) { creditCost = model.creditCost; modelName = model.name; modelKey = model.modelKey || DEFAULT_MODEL; }
  }

  // Credit check
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) { res.status(402).json({ error: "Insufficient credits" }); return; }

  // Save user message
  const [userMessage] = await db.insert(messagesTable).values({
    conversationId, role: "user", content, creditUsed: 0, rawCost: 0,
  }).returning();

  // Prior messages
  const priorMessages = await db.select().from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(messagesTable.createdAt);

  // ユーザーのパーソナライズ設定を取得してシステムプロンプトに付加
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id));
  const personaPrefix = (() => {
    if (!dbUser) return "";
    const parts: string[] = [];
    if (dbUser.nickname) parts.push(`【ユーザーの呼び方】${dbUser.nickname}`);
    if (dbUser.occupation) parts.push(`【職業・事業背景】${dbUser.occupation}`);
    if (dbUser.aboutYou) parts.push(`【ユーザーについて】${dbUser.aboutYou}`);
    if (dbUser.customInstructions) parts.push(`【カスタム指示（最優先で遵守）】\n${dbUser.customInstructions}`);
    return parts.length > 0 ? parts.join("\n\n") + "\n\n---\n\n" : "";
  })();

  // System prompt + agent tools
  let systemPrompt = `あなたは「SIN JAPAN AI」の汎用AIアシスタントです。丁寧でわかりやすい回答をしてください。`;
  let agentTools: ToolDefinition[] = [];

  if (conv.agentId) {
    const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, conv.agentId));
    if (agent) {
      if (agent.systemPrompt) systemPrompt = agent.systemPrompt;
      // Parse tool names from agent's toolsJson
      const toolNames: string[] = JSON.parse(agent.toolsJson || "[]");
      agentTools = toolNames.map(name => TOOL_CATALOG[name]).filter(Boolean);
    }
  } else {
    const prompts: Record<string, string> = {
      chat:    `あなたは「SIN JAPAN AI」の汎用AIアシスタントです。丁寧でわかりやすい回答をしてください。`,
      writing: `あなたは「SIN JAPAN AI」のプロライターです。`,
      code:    `あなたは「SIN JAPAN AI」の上級エンジニアです。正確で読みやすいコードを生成・解説してください。コードはコードブロックで出力してください。`,
      agent:   `あなたは「SIN JAPAN AI」の自律型AIエージェントです。ユーザーのタスクを分解し、ステップバイステップで解決策を提示してください。`,
    };
    systemPrompt = prompts[conv.type] ?? prompts["chat"];
  }
  systemPrompt = personaPrefix + systemPrompt;

  // Get user's integration tokens
  const userIntegrationRows = await db.select({ ui: userIntegrationsTable, provider: integrationProvidersTable })
    .from(userIntegrationsTable)
    .leftJoin(integrationProvidersTable, eq(userIntegrationsTable.integrationProviderId, integrationProvidersTable.id))
    .where(and(eq(userIntegrationsTable.userId, user.id), eq(userIntegrationsTable.status, "connected")));

  const userTokens: Record<string, string | null> = {};
  for (const row of userIntegrationRows) {
    if (row.provider?.slug) userTokens[row.provider.slug] = row.ui.accessToken;
  }

  // Build message history
  const buildHistory = (msgs: typeof priorMessages): OpenAI.ChatCompletionMessageParam[] =>
    msgs.map(m => {
      if (m.role === "tool") {
        const parsed = (() => { try { return JSON.parse(m.content); } catch { return { tool_call_id: "unknown", content: m.content }; } })();
        return { role: "tool" as const, tool_call_id: parsed.tool_call_id || "unknown", content: parsed.content || m.content };
      }
      if (m.role === "assistant" && m.content.startsWith("__tool_calls__:")) {
        const calls = JSON.parse(m.content.replace("__tool_calls__:", ""));
        return { role: "assistant" as const, content: null, tool_calls: calls };
      }
      return { role: m.role as "user" | "assistant", content: m.content };
    });

  const startTime = Date.now();
  let aiResponse = "";
  let toolCallMessages: any[] = [];

  try {
    const chatMessages: OpenAI.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...buildHistory(priorMessages),
    ];

    if (agentTools.length > 0) {
      // ── Function Calling ループ ───────────────────────────────────────
      let loopMessages = [...chatMessages];
      const MAX_LOOPS = 5;

      for (let i = 0; i < MAX_LOOPS; i++) {
        const { client: aiClient, key: aiModelKey } = getTextClient(modelKey);
        const completion = await aiClient.chat.completions.create({
          model: aiModelKey,
          max_tokens: 8192,
          messages: loopMessages,
          tools: agentTools,
          tool_choice: "auto",
        });

        const choice = completion.choices[0];
        const msg = choice.message;

        if (choice.finish_reason === "tool_calls" && msg.tool_calls && msg.tool_calls.length > 0) {
          // 1. AIのツール呼び出し要求を保存（表示用）
          const toolCallsJson = JSON.stringify(msg.tool_calls);
          const [toolCallRecord] = await db.insert(messagesTable).values({
            conversationId,
            role: "assistant",
            content: "__tool_calls__:" + toolCallsJson,
            creditUsed: 0,
            rawCost: 0,
          }).returning();
          toolCallMessages.push(toolCallRecord);

          // 2. 各ツールを実行
          loopMessages.push({ role: "assistant" as const, content: null, tool_calls: msg.tool_calls });
          for (const toolCall of msg.tool_calls) {
            let args: Record<string, any> = {};
            try { args = JSON.parse(toolCall.function.arguments); } catch {}

            const result = await executeTool(toolCall.function.name, args, userTokens);

            // ツール結果を保存
            const [toolResultRecord] = await db.insert(messagesTable).values({
              conversationId,
              role: "tool",
              content: JSON.stringify({ tool_call_id: toolCall.id, content: result }),
              creditUsed: 0,
              rawCost: 0,
            }).returning();
            toolCallMessages.push(toolResultRecord);

            loopMessages.push({ role: "tool" as const, tool_call_id: toolCall.id, content: result });
          }
          // 次のループへ
          continue;
        }

        // finish_reason が stop: 最終応答
        aiResponse = msg.content ?? "（応答を取得できませんでした）";
        break;
      }

      if (!aiResponse) aiResponse = "（最大ループ回数に達しました）";
    } else {
      // ── 通常のチャット ────────────────────────────────────────────────
      const { client: aiClient2, key: aiModelKey2 } = getTextClient(modelKey);
      const completion = await aiClient2.chat.completions.create({
        model: aiModelKey2,
        max_tokens: 8192,
        messages: chatMessages,
      });
      aiResponse = completion.choices[0]?.message?.content ?? "（応答を取得できませんでした）";
    }
  } catch (err: any) {
    console.error("AI error:", err?.message);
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
  if (!deducted) console.warn(`[credits] deduction failed for user ${user.id}`);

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

  res.status(201).json({ userMessage, assistantMessage, toolCallMessages });
});

export default router;
