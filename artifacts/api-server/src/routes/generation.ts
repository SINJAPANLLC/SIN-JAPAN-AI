import { Router, type IRouter } from "express";
import { db, generationJobsTable, aiModelsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL } from "../lib/ai-client.js";

const router: IRouter = Router();

async function jobWithModel(job: any) {
  let model = null;
  if (job.aiModelId) {
    const rows = await db.select({ model: aiModelsTable, category: categoriesTable, provider: providersTable })
      .from(aiModelsTable)
      .leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
      .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
      .where(eq(aiModelsTable.id, job.aiModelId));
    if (rows[0]) model = { ...rows[0].model, category: rows[0].category!, provider: rows[0].provider! };
  }
  return {
    ...job,
    params: JSON.parse(job.paramsJson || "{}"),
    resultUrls: JSON.parse(job.resultJson || "[]"),
    model,
  };
}

router.get("/generation", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { type } = req.query;
  const conditions = [eq(generationJobsTable.userId, user.id)];
  if (type) conditions.push(eq(generationJobsTable.type, type as any));

  const jobs = await db.select().from(generationJobsTable)
    .where(and(...conditions))
    .orderBy(desc(generationJobsTable.createdAt));
  const result = await Promise.all(jobs.map(jobWithModel));
  res.json(result);
});

router.post("/generation", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { type, aiModelId, prompt, negativePrompt, params } = req.body;
  if (!type || !prompt) { res.status(400).json({ error: "Type and prompt are required" }); return; }

  let creditCost = 5;
  let modelName = "AI";
  let modelKey = DEFAULT_MODEL;
  let modelType = "text";

  if (aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, aiModelId));
    if (model) {
      creditCost = model.creditCost;
      modelName = model.name;
      modelKey = model.modelKey || DEFAULT_MODEL;
      modelType = model.modelType;
    }
  }

  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) {
    res.status(402).json({ error: "Insufficient credits" });
    return;
  }

  const allParams = { ...params, negativePrompt };
  const startTime = Date.now();
  let resultData: string[] = [];
  let status = "completed";

  try {
    if (type === "image") {
      // 画像生成: OpenRouterの画像出力対応モデルを使用
      const imageSystemPrompt = `You are an AI image generator. Generate an image based on the user's description. 
Additional context: negative prompt = ${negativePrompt || "none"}, params = ${JSON.stringify(params || {})}.
Respond with the generated image only.`;

      const completion = await openrouter.chat.completions.create({
        model: modelKey,
        max_tokens: 4096,
        messages: [
          { role: "system", content: imageSystemPrompt },
          { role: "user", content: prompt },
        ],
      });

      const message = completion.choices[0]?.message;
      const content = message?.content;

      if (Array.isArray(content)) {
        // 配列形式の応答 (image_url type items)
        const imageItems = content.filter((c: any) => c.type === "image_url");
        if (imageItems.length > 0) {
          resultData = imageItems.map((c: any) => c.image_url?.url ?? "").filter(Boolean);
        } else {
          // テキスト内容をフォールバックとして使用
          const textItems = content.filter((c: any) => c.type === "text");
          resultData = textItems.map((c: any) => c.text ?? "").filter(Boolean);
        }
      } else if (typeof content === "string") {
        // 文字列応答の場合、data:image または http URL かどうか確認
        if (content.startsWith("data:image") || content.startsWith("http")) {
          resultData = [content];
        } else {
          resultData = [content];
        }
      }

    } else if (type === "audio") {
      // 音声生成: OpenRouterのGPT-Audioモデルを使用
      const audioCompletion = await (openrouter.chat.completions.create as any)({
        model: modelKey,
        modalities: ["text", "audio"],
        audio: { voice: "alloy", format: "mp3" },
        max_tokens: 2048,
        messages: [
          { role: "user", content: prompt },
        ],
      });

      const audioData = audioCompletion.choices[0]?.message?.audio;
      if (audioData?.data) {
        // Base64 MP3データをdata URLとして返す
        resultData = [`data:audio/mp3;base64,${audioData.data}`];
      } else {
        const textContent = audioCompletion.choices[0]?.message?.content ?? "";
        resultData = [textContent];
      }

    } else {
      // テキスト (writing, code, agent等)
      const systemPrompts: Record<string, string> = {
        text: "あなたはプロのライターです。ユーザーのリクエストに基づいて高品質なコンテンツを作成してください。",
        writing: "あなたはプロのライターです。ユーザーのリクエストに基づいて高品質なコンテンツを作成してください。",
        code: "あなたはプロのソフトウェアエンジニアです。クリーンで効率的なコードを書いてください。",
        video: "あなたはプロの動画ディレクターです。詳細な動画シナリオを日本語で作成してください。",
      };
      const systemPrompt = systemPrompts[type] ?? systemPrompts["text"];

      const completion = await openrouter.chat.completions.create({
        model: modelKey,
        max_tokens: 4096,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      });
      const content = completion.choices[0]?.message?.content ?? "";
      resultData = [content];
    }
  } catch (err: any) {
    console.error(`[generation] ${type} error with model ${modelKey}:`, err?.message);
    status = "failed";
    resultData = [];
  }

  const latencyMs = Date.now() - startTime;

  const [job] = await db.insert(generationJobsTable).values({
    userId: user.id,
    type,
    aiModelId: aiModelId || null,
    prompt,
    paramsJson: JSON.stringify(allParams),
    status,
    resultJson: JSON.stringify(resultData),
    creditUsed: creditCost,
    rawCost: creditCost * 0.01,
  }).returning();

  const deducted = await deductCredits(user.id, creditCost, `${type} generation`);
  if (!deducted) {
    console.warn(`[credits] deduction failed for user ${user.id} (creditCost=${creditCost})`);
  }
  await db.insert(usageLogsTable).values({
    userId: user.id,
    aiModelId: aiModelId || null,
    requestType: type,
    inputUnits: prompt.split(" ").length,
    outputUnits: resultData.join("").split(" ").length,
    rawCost: creditCost * 0.01,
    creditUsed: creditCost,
    latencyMs,
    status: status === "completed" ? "success" : "error",
  });

  const result = await jobWithModel(job);
  res.status(201).json(result);
});

router.get("/generation/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [job] = await db.select().from(generationJobsTable)
    .where(and(eq(generationJobsTable.id, id), eq(generationJobsTable.userId, user.id)));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  const result = await jobWithModel(job);
  res.json(result);
});

export default router;
