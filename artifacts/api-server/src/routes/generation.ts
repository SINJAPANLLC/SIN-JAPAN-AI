import { Router, type IRouter } from "express";
import { db, generationJobsTable, aiModelsTable, categoriesTable, providersTable, creditWalletsTable, usageLogsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { deductCredits } from "../lib/credits.js";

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
  if (aiModelId) {
    const [model] = await db.select().from(aiModelsTable).where(eq(aiModelsTable.id, aiModelId));
    if (model) creditCost = model.creditCost;
  }

  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, user.id));
  if (!wallet || wallet.balance < creditCost) {
    res.status(402).json({ error: "Insufficient credits" });
    return;
  }

  const allParams = { ...params, negativePrompt };

  // TODO: Integrate with actual image/video generation APIs (e.g., Replicate, RunwayML, etc.)
  // For now, create a mock completed job with placeholder results
  const mockResult = type === "image"
    ? ["/images/pattern-mesh.png"]
    : [];

  const [job] = await db.insert(generationJobsTable).values({
    userId: user.id,
    type,
    aiModelId: aiModelId || null,
    prompt,
    paramsJson: JSON.stringify(allParams),
    status: "completed",
    resultJson: JSON.stringify(mockResult),
    creditUsed: creditCost,
    rawCost: creditCost * 0.01,
  }).returning();

  await deductCredits(user.id, creditCost, `${type} generation`);
  await db.insert(usageLogsTable).values({
    userId: user.id,
    aiModelId: aiModelId || null,
    requestType: type,
    inputUnits: 1,
    outputUnits: 1,
    rawCost: creditCost * 0.01,
    creditUsed: creditCost,
    latencyMs: 2000,
    status: "success",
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
