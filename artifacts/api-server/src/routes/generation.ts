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

  if (aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, aiModelId));
    if (model) {
      creditCost = model.creditCost;
      modelName = model.name;
      modelKey = model.modelKey || DEFAULT_MODEL;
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
    const systemPrompts: Record<string, string> = {
      image: "あなたはプロのアートディレクターです。ユーザーの要望に基づいて、生成AIで画像を作成するための詳細なプロンプト（英語）と、その画像の日本語による視覚的な説明（構図・色彩・雰囲気・スタイルなど）を提供してください。",
      video: "あなたはプロの動画ディレクターです。ユーザーのプロンプトに基づいて、詳細な動画シナリオ（シーン構成・ナレーション・演出の指示）を日本語で作成してください。",
      audio: "あなたはプロのナレーターです。ユーザーのプロンプトに基づいて、読み上げ用の自然な日本語テキスト（ナレーション原稿）を作成してください。",
    };

    const systemPrompt = systemPrompts[type] ?? systemPrompts["image"];
    const completion = await openrouter.chat.completions.create({
      model: DEFAULT_MODEL,
      max_tokens: 2048,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
    });
    const content = completion.choices[0]?.message?.content ?? "";
    resultData = [content];
  } catch (err: any) {
    console.error("Generation error:", err?.message);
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
    console.warn(`[credits] deduction failed for user ${user.id} (creditCost=${creditCost}) — possible concurrent request`);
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
