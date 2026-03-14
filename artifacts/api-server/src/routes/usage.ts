import { Router, type IRouter } from "express";
import { db, usageLogsTable, aiModelsTable, categoriesTable, providersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/usage", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const limit = parseInt((req.query.limit as string) || "50", 10);

  const logs = await db.select({
    log: usageLogsTable,
    model: aiModelsTable,
  })
    .from(usageLogsTable)
    .leftJoin(aiModelsTable, eq(usageLogsTable.aiModelId, aiModelsTable.id))
    .where(eq(usageLogsTable.userId, user.id))
    .orderBy(desc(usageLogsTable.createdAt))
    .limit(limit);

  res.json(logs.map(({ log, model }) => ({ ...log, model: model || null })));
});

export default router;
