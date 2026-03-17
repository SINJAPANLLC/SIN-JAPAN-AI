import { Router, type IRouter } from "express";
import crypto from "crypto";
import { db, apiKeysTable, usersTable, usageLogsTable, modelRequestsTable, appItemsTable } from "@workspace/db";
import { eq, and, desc, asc, or } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

function hashApiKey(key: string): string {
  return crypto.createHash("sha256").update(key).digest("hex");
}

function generateApiKey(): string {
  const rand = crypto.randomBytes(32).toString("hex");
  return `sk-sinja-${rand}`;
}

router.get("/dev/keys", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const keys = await db
    .select({
      id: apiKeysTable.id,
      keyPrefix: apiKeysTable.keyPrefix,
      name: apiKeysTable.name,
      isActive: apiKeysTable.isActive,
      lastUsedAt: apiKeysTable.lastUsedAt,
      createdAt: apiKeysTable.createdAt,
    })
    .from(apiKeysTable)
    .where(eq(apiKeysTable.userId, user.id))
    .orderBy(desc(apiKeysTable.createdAt));
  res.json(keys);
});

router.post("/dev/keys", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { name } = req.body;

  const existing = await db
    .select({ id: apiKeysTable.id })
    .from(apiKeysTable)
    .where(and(eq(apiKeysTable.userId, user.id), eq(apiKeysTable.isActive, true)));

  if (existing.length >= 5) {
    res.status(400).json({ error: "APIキーは最大5個まで作成できます" });
    return;
  }

  const rawKey = generateApiKey();
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = rawKey.slice(0, 16) + "...";

  const [created] = await db.insert(apiKeysTable).values({
    userId: user.id,
    keyHash,
    keyPrefix,
    name: name || "デフォルト",
  }).returning();

  res.status(201).json({ ...created, rawKey });
});

router.delete("/dev/keys/:id", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const keyId = parseInt(req.params.id);

  const [deleted] = await db
    .update(apiKeysTable)
    .set({ isActive: false })
    .where(and(eq(apiKeysTable.id, keyId), eq(apiKeysTable.userId, user.id)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "APIキーが見つかりません" });
    return;
  }

  res.json({ success: true });
});

router.get("/dev/usage", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const logs = await db
    .select()
    .from(usageLogsTable)
    .where(eq(usageLogsTable.userId, user.id))
    .orderBy(desc(usageLogsTable.createdAt))
    .limit(20);
  res.json(logs);
});

router.get("/dev/model-requests", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const requests = await db
    .select()
    .from(modelRequestsTable)
    .where(eq(modelRequestsTable.userId, user.id))
    .orderBy(desc(modelRequestsTable.createdAt));
  res.json(requests);
});

router.post("/dev/model-requests", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { requestType, modelName, providerName, useCase, usageType, estimatedMonthlyRequests, appUrl, apiEndpoint, externalApiKey, providerCostInfo, modelIconBase64 } = req.body;
  if (!modelName?.trim()) {
    res.status(400).json({ error: "名前は必須です" });
    return;
  }
  if (requestType === "model_provider") {
    if (!apiEndpoint?.trim()) { res.status(400).json({ error: "APIエンドポイントは必須です" }); return; }
    if (!externalApiKey?.trim()) { res.status(400).json({ error: "APIキーは必須です" }); return; }
    if (!providerCostInfo?.trim()) { res.status(400).json({ error: "APIコスト情報は必須です" }); return; }
  }
  const validType = ["new_model", "model_provider", "app_provider"].includes(requestType) ? requestType : "new_model";
  const [created] = await db.insert(modelRequestsTable).values({
    userId: user.id,
    requestType: validType as "new_model" | "model_provider" | "app_provider",
    modelName: modelName.trim(),
    providerName: providerName?.trim() || null,
    useCase: useCase?.trim() || null,
    usageType: usageType || null,
    estimatedMonthlyRequests: estimatedMonthlyRequests?.trim() || null,
    appUrl: appUrl?.trim() || null,
    apiEndpoint: apiEndpoint?.trim() || null,
    externalApiKey: externalApiKey?.trim() || null,
    providerCostInfo: providerCostInfo?.trim() || null,
    modelIconBase64: modelIconBase64 || null,
  }).returning();
  res.status(201).json(created);
});

router.get("/apps", async (_req, res): Promise<void> => {
  const [adminApps, approvedApps] = await Promise.all([
    db.select()
      .from(appItemsTable)
      .where(eq(appItemsTable.isPublished, true))
      .orderBy(asc(appItemsTable.sortOrder), desc(appItemsTable.createdAt)),
    db.select({
      id: modelRequestsTable.id,
      name: modelRequestsTable.modelName,
      providerName: modelRequestsTable.providerName,
      description: modelRequestsTable.useCase,
      url: modelRequestsTable.appUrl,
      iconBase64: modelRequestsTable.modelIconBase64,
      createdAt: modelRequestsTable.createdAt,
    })
    .from(modelRequestsTable)
    .where(and(
      eq(modelRequestsTable.requestType, "app_provider"),
      eq(modelRequestsTable.status, "approved")
    ))
    .orderBy(desc(modelRequestsTable.createdAt)),
  ]);

  const result = [
    ...adminApps.map(a => ({ ...a, source: "admin" as const })),
    ...approvedApps.map(a => ({
      ...a, category: "app", isFeatured: false, tags: null,
      longDescription: null, slug: null, sortOrder: 0, isPublished: true,
      source: "developer" as const,
    })),
  ];

  res.json(result);
});

export { hashApiKey };
export default router;
