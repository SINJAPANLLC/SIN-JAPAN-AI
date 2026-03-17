import { Router, type IRouter } from "express";
import { db, apiKeysTable, usersTable, creditWalletsTable, aiModelsTable, usageLogsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { deductCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL } from "../lib/ai-client.js";
import { hashApiKey } from "./dev.js";

const router: IRouter = Router();

async function resolveApiKey(rawKey: string) {
  const keyHash = hashApiKey(rawKey);
  const [apiKey] = await db
    .select()
    .from(apiKeysTable)
    .where(and(eq(apiKeysTable.keyHash, keyHash), eq(apiKeysTable.isActive, true)));
  if (!apiKey) return null;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, apiKey.userId));
  if (!user || !user.isActive) return null;

  await db.update(apiKeysTable).set({ lastUsedAt: new Date() }).where(eq(apiKeysTable.id, apiKey.id));
  return { apiKey, user };
}

router.post("/v1/chat/completions", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: { message: "Authorization header required", type: "auth_error" } });
    return;
  }
  const rawKey = auth.slice(7);
  const resolved = await resolveApiKey(rawKey);
  if (!resolved) {
    res.status(401).json({ error: { message: "Invalid or revoked API key", type: "auth_error" } });
    return;
  }
  const { user } = resolved;

  const { model, messages, stream, max_tokens, temperature } = req.body;
  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: { message: "messages is required", type: "invalid_request_error" } });
    return;
  }

  let modelKey = model || DEFAULT_MODEL;
  let creditCost = 1;
  let modelName = model || "default";

  const [dbModel] = await db
    .select()
    .from(aiModelsTable)
    .where(eq(aiModelsTable.modelKey, modelKey));
  if (dbModel) {
    creditCost = dbModel.creditCost;
    modelName = dbModel.name;
  } else if (!modelKey.includes("/")) {
    modelKey = `openai/${modelKey}`;
  }

  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) {
    res.status(402).json({ error: { message: "Insufficient credits", type: "insufficient_quota" } });
    return;
  }

  try {
    if (stream) {
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const streamResp = await openrouter.chat.completions.create({
        model: modelKey,
        messages,
        stream: true,
        max_tokens: max_tokens || undefined,
        temperature: temperature ?? undefined,
      });

      let fullContent = "";
      for await (const chunk of streamResp) {
        const content = chunk.choices[0]?.delta?.content || "";
        fullContent += content;
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      }
      res.write("data: [DONE]\n\n");
      res.end();

      await deductCredits(user.id, creditCost, `API: ${modelName}`);
      await db.insert(usageLogsTable).values({
        userId: user.id,
        requestType: "api_chat",
        creditUsed: creditCost,
        rawCost: creditCost * 0.001,
        metadataJson: JSON.stringify({ model: modelKey, source: "api" }),
      });
    } else {
      const completion = await openrouter.chat.completions.create({
        model: modelKey,
        messages,
        max_tokens: max_tokens || undefined,
        temperature: temperature ?? undefined,
      });

      await deductCredits(user.id, creditCost, `API: ${modelName}`);
      await db.insert(usageLogsTable).values({
        userId: user.id,
        requestType: "api_chat",
        creditUsed: creditCost,
        rawCost: creditCost * 0.001,
        metadataJson: JSON.stringify({ model: modelKey, source: "api" }),
      });

      res.json(completion);
    }
  } catch (err: any) {
    console.error("[v1/chat/completions]", err?.message);
    res.status(500).json({ error: { message: err?.message || "Internal error", type: "server_error" } });
  }
});

router.get("/v1/models", async (req, res): Promise<void> => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: { message: "Authorization header required", type: "auth_error" } });
    return;
  }
  const rawKey = auth.slice(7);
  const resolved = await resolveApiKey(rawKey);
  if (!resolved) {
    res.status(401).json({ error: { message: "Invalid or revoked API key", type: "auth_error" } });
    return;
  }

  const models = await db.select().from(aiModelsTable).where(eq(aiModelsTable.isActive, true));
  res.json({
    object: "list",
    data: models.map(m => ({
      id: m.modelKey,
      object: "model",
      created: Math.floor(new Date(m.createdAt).getTime() / 1000),
      owned_by: "sinjapanai",
      name: m.name,
      credit_cost: m.creditCost,
    })),
  });
});

export default router;
