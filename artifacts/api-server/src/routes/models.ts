import { Router, type IRouter } from "express";
import { db, aiModelsTable, categoriesTable, providersTable } from "@workspace/db";
import { eq, and, ilike, asc } from "drizzle-orm";

const router: IRouter = Router();

async function modelsWithRelations(where?: any) {
  const rows = await db
    .select({
      model: aiModelsTable,
      category: categoriesTable,
      provider: providersTable,
    })
    .from(aiModelsTable)
    .leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
    .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
    .where(where)
    .orderBy(asc(aiModelsTable.sortOrder));

  return rows.map(({ model, category, provider }) => ({
    ...model,
    category: category!,
    provider: provider!,
  }));
}

router.get("/models", async (req, res): Promise<void> => {
  const { categoryId, featured } = req.query;
  const conditions = [eq(aiModelsTable.isActive, true)];
  if (categoryId) conditions.push(eq(aiModelsTable.categoryId, parseInt(categoryId as string, 10)));
  if (featured === "true") conditions.push(eq(aiModelsTable.isFeatured, true));

  const models = await modelsWithRelations(and(...conditions));
  res.json(models);
});

router.get("/models/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const models = await modelsWithRelations(eq(aiModelsTable.id, id));
  if (!models[0]) { res.status(404).json({ error: "Model not found" }); return; }
  res.json(models[0]);
});

export default router;
