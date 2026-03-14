import { Router, type IRouter } from "express";
import {
  db,
  usersTable,
  categoriesTable,
  providersTable,
  aiModelsTable,
  agentsTable,
  subscriptionPlansTable,
  userSubscriptionsTable,
  creditWalletsTable,
  creditTransactionsTable,
  usageLogsTable,
  systemSettingsTable,
  featureFlagsTable,
  conversationsTable,
  messagesTable,
  generationJobsTable,
} from "@workspace/db";
import { eq, desc, asc, count, sum, ilike, and, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";
import { addCredits } from "../lib/credits.js";

const router: IRouter = Router();

// All admin routes require admin role
router.use(requireAdmin);

// ---- Stats ----
router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [[{ total: totalUsers }], [{ active: activeUsers }], [{ total: totalModels }], [{ total: totalAgents }], [{ total: totalConvs }], [{ total: totalMsgs }], [{ total: totalJobs }], credits] = await Promise.all([
    db.select({ total: count() }).from(usersTable),
    db.select({ active: count() }).from(usersTable).where(eq(usersTable.isActive, true)),
    db.select({ total: count() }).from(aiModelsTable),
    db.select({ total: count() }).from(agentsTable),
    db.select({ total: count() }).from(conversationsTable),
    db.select({ total: count() }).from(messagesTable),
    db.select({ total: count() }).from(generationJobsTable),
    db.select({ used: sum(creditWalletsTable.lifetimeUsed), purchased: sum(creditWalletsTable.lifetimePurchased) }).from(creditWalletsTable),
  ]);

  const recentUsage = await db.select({ log: usageLogsTable, model: aiModelsTable })
    .from(usageLogsTable)
    .leftJoin(aiModelsTable, eq(usageLogsTable.aiModelId, aiModelsTable.id))
    .orderBy(desc(usageLogsTable.createdAt))
    .limit(10);

  res.json({
    totalUsers: totalUsers ?? 0,
    activeUsers: activeUsers ?? 0,
    totalModels: totalModels ?? 0,
    totalAgents: totalAgents ?? 0,
    totalConversations: totalConvs ?? 0,
    totalMessages: totalMsgs ?? 0,
    totalGenerationJobs: totalJobs ?? 0,
    totalCreditsUsed: parseInt(String(credits[0]?.used ?? "0"), 10),
    totalCreditsPurchased: parseInt(String(credits[0]?.purchased ?? "0"), 10),
    recentUsage: recentUsage.map(({ log, model }) => ({ ...log, model: model || null })),
  });
});

// ---- Categories ----
router.get("/admin/categories", async (_req, res): Promise<void> => {
  const cats = await db.select().from(categoriesTable).orderBy(asc(categoriesTable.sortOrder));
  res.json(cats);
});

router.post("/admin/categories", async (req, res): Promise<void> => {
  const { slug, name, description, icon, sortOrder, isActive } = req.body;
  if (!slug || !name) { res.status(400).json({ error: "Slug and name required" }); return; }
  const [cat] = await db.insert(categoriesTable).values({ slug, name, description, icon, sortOrder: sortOrder ?? 0, isActive: isActive ?? true }).returning();
  res.status(201).json(cat);
});

router.patch("/admin/categories/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [cat] = await db.update(categoriesTable).set(req.body).where(eq(categoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Not found" }); return; }
  res.json(cat);
});

router.delete("/admin/categories/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.sendStatus(204);
});

// ---- Providers ----
router.get("/admin/providers", async (_req, res): Promise<void> => {
  const providers = await db.select().from(providersTable);
  res.json(providers);
});

router.post("/admin/providers", async (req, res): Promise<void> => {
  const { slug, name, description, type, baseUrl, isActive } = req.body;
  if (!slug || !name || !type) { res.status(400).json({ error: "Slug, name, and type required" }); return; }
  const [p] = await db.insert(providersTable).values({ slug, name, description, type, baseUrl, isActive: isActive ?? true }).returning();
  res.status(201).json(p);
});

router.patch("/admin/providers/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [p] = await db.update(providersTable).set(req.body).where(eq(providersTable.id, id)).returning();
  if (!p) { res.status(404).json({ error: "Not found" }); return; }
  res.json(p);
});

// ---- Models ----
router.get("/admin/models", async (_req, res): Promise<void> => {
  const rows = await db.select({
    model: aiModelsTable, category: categoriesTable, provider: providersTable,
  })
    .from(aiModelsTable)
    .leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
    .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
    .orderBy(asc(aiModelsTable.sortOrder));
  res.json(rows.map(({ model, category, provider }) => ({ ...model, category: category!, provider: provider! })));
});

router.post("/admin/models", async (req, res): Promise<void> => {
  const { categoryId, providerId, slug, name, modelKey, modelType, tags, creditCost, inputCostPerUnit, outputCostPerUnit, costUnitType, isActive, isFeatured, isPopular, isNew, sortOrder, description, thumbnailUrl, badge, maxTokens, maxRequestsPerMinute } = req.body;
  if (!categoryId || !providerId || !slug || !name || !modelKey) { res.status(400).json({ error: "Required fields missing" }); return; }
  const [model] = await db.insert(aiModelsTable).values({
    categoryId, providerId, slug, name, modelKey,
    modelType: modelType || "text",
    tags: tags || [],
    creditCost: creditCost ?? 1,
    inputCostPerUnit: inputCostPerUnit ?? 0,
    outputCostPerUnit: outputCostPerUnit ?? 0,
    costUnitType: costUnitType || "token",
    isActive: isActive ?? true,
    isFeatured: isFeatured ?? false,
    isPopular: isPopular ?? false,
    isNew: isNew ?? false,
    sortOrder: sortOrder ?? 0,
    description, thumbnailUrl, badge, maxTokens, maxRequestsPerMinute,
  }).returning();
  const rows = await db.select({ model: aiModelsTable, category: categoriesTable, provider: providersTable })
    .from(aiModelsTable).leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
    .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
    .where(eq(aiModelsTable.id, model.id));
  res.status(201).json({ ...rows[0].model, category: rows[0].category!, provider: rows[0].provider! });
});

router.patch("/admin/models/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [model] = await db.update(aiModelsTable).set(req.body).where(eq(aiModelsTable.id, id)).returning();
  if (!model) { res.status(404).json({ error: "Not found" }); return; }
  const rows = await db.select({ model: aiModelsTable, category: categoriesTable, provider: providersTable })
    .from(aiModelsTable).leftJoin(categoriesTable, eq(aiModelsTable.categoryId, categoriesTable.id))
    .leftJoin(providersTable, eq(aiModelsTable.providerId, providersTable.id))
    .where(eq(aiModelsTable.id, id));
  res.json({ ...rows[0].model, category: rows[0].category!, provider: rows[0].provider! });
});

router.delete("/admin/models/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  await db.delete(aiModelsTable).where(eq(aiModelsTable.id, id));
  res.sendStatus(204);
});

// ---- Agents ----
router.get("/admin/agents", async (_req, res): Promise<void> => {
  const agents = await db.select().from(agentsTable).orderBy(asc(agentsTable.sortOrder));
  res.json(agents.map(a => ({ ...a, requiredIntegrations: JSON.parse(a.requiredIntegrationsJson || "[]") })));
});

router.post("/admin/agents", async (req, res): Promise<void> => {
  const { slug, name, description, instructions, systemPrompt, categoryId, providerId, defaultModelId, thumbnailUrl, badge, isFeatured, isActive, sortOrder, creditCost, requiredIntegrations } = req.body;
  if (!slug || !name) { res.status(400).json({ error: "Slug and name required" }); return; }
  const [agent] = await db.insert(agentsTable).values({
    slug, name, description, instructions, systemPrompt,
    categoryId: categoryId || null, providerId: providerId || null, defaultModelId: defaultModelId || null,
    thumbnailUrl, badge,
    isFeatured: isFeatured ?? false,
    isActive: isActive ?? true,
    sortOrder: sortOrder ?? 0,
    creditCost: creditCost ?? 1,
    requiredIntegrationsJson: JSON.stringify(requiredIntegrations || []),
  }).returning();
  res.status(201).json({ ...agent, requiredIntegrations: JSON.parse(agent.requiredIntegrationsJson || "[]") });
});

router.patch("/admin/agents/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const { requiredIntegrations, ...rest } = req.body;
  const updateData: any = { ...rest };
  if (requiredIntegrations !== undefined) updateData.requiredIntegrationsJson = JSON.stringify(requiredIntegrations);
  const [agent] = await db.update(agentsTable).set(updateData).where(eq(agentsTable.id, id)).returning();
  if (!agent) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...agent, requiredIntegrations: JSON.parse(agent.requiredIntegrationsJson || "[]") });
});

router.delete("/admin/agents/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  await db.delete(agentsTable).where(eq(agentsTable.id, id));
  res.sendStatus(204);
});

// ---- Users ----
router.get("/admin/users", async (req, res): Promise<void> => {
  const { search, page } = req.query;
  const pageNum = parseInt((page as string) || "1", 10);
  const pageSize = 20;
  const offset = (pageNum - 1) * pageSize;

  let users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt)).limit(pageSize).offset(offset);
  const [{ total }] = await db.select({ total: count() }).from(usersTable);
  res.json({ users, total: total ?? 0, page: pageNum, pageSize });
});

router.get("/admin/users/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, id));
  const subRows = await db.select({ sub: userSubscriptionsTable, plan: subscriptionPlansTable })
    .from(userSubscriptionsTable)
    .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
    .where(and(eq(userSubscriptionsTable.userId, id), eq(userSubscriptionsTable.status, "active")));
  const subscription = subRows[0] ? { ...subRows[0].sub, plan: subRows[0].plan! } : undefined;
  res.json({ ...user, wallet, subscription });
});

router.patch("/admin/users/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const { role, isActive } = req.body;
  const [user] = await db.update(usersTable).set({ role, isActive }).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(user);
});

// ---- Credits Admin ----
router.post("/admin/credits/adjust", async (req, res): Promise<void> => {
  const { userId, amount, note } = req.body;
  if (!userId || amount === undefined) { res.status(400).json({ error: "userId and amount required" }); return; }
  await addCredits(userId, amount, "adjustment", note);
  const [wallet] = await db.select().from(creditWalletsTable).where(eq(creditWalletsTable.userId, userId));
  res.json(wallet);
});

// ---- Plans ----
router.get("/admin/plans", async (_req, res): Promise<void> => {
  const plans = await db.select().from(subscriptionPlansTable);
  res.json(plans);
});

router.post("/admin/plans", async (req, res): Promise<void> => {
  const { slug, name, description, monthlyPrice, includedCredits, maxRequestsPerDay, maxRequestsPerMinute, maxTokensPerRequest, canUseAgents, canUseVideos, canUseImages, isActive } = req.body;
  if (!slug || !name) { res.status(400).json({ error: "Slug and name required" }); return; }
  const [plan] = await db.insert(subscriptionPlansTable).values({
    slug, name, description,
    monthlyPrice: monthlyPrice ?? 0,
    includedCredits: includedCredits ?? 0,
    maxRequestsPerDay: maxRequestsPerDay || null,
    maxRequestsPerMinute: maxRequestsPerMinute || null,
    maxTokensPerRequest: maxTokensPerRequest || null,
    canUseAgents: canUseAgents ?? false,
    canUseVideos: canUseVideos ?? false,
    canUseImages: canUseImages ?? true,
    isActive: isActive ?? true,
  }).returning();
  res.status(201).json(plan);
});

router.patch("/admin/plans/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [plan] = await db.update(subscriptionPlansTable).set(req.body).where(eq(subscriptionPlansTable.id, id)).returning();
  if (!plan) { res.status(404).json({ error: "Not found" }); return; }
  res.json(plan);
});

// ---- Usage ----
router.get("/admin/usage", async (req, res): Promise<void> => {
  const { page } = req.query;
  const pageNum = parseInt((page as string) || "1", 10);
  const offset = (pageNum - 1) * 50;

  const rows = await db.select({ log: usageLogsTable, model: aiModelsTable })
    .from(usageLogsTable)
    .leftJoin(aiModelsTable, eq(usageLogsTable.aiModelId, aiModelsTable.id))
    .orderBy(desc(usageLogsTable.createdAt))
    .limit(50)
    .offset(offset);
  res.json(rows.map(({ log, model }) => ({ ...log, model: model || null })));
});

// ---- Settings ----
router.get("/admin/settings", async (_req, res): Promise<void> => {
  const settings = await db.select().from(systemSettingsTable);
  res.json(settings);
});

router.patch("/admin/settings", async (req, res): Promise<void> => {
  const { key, value } = req.body;
  if (!key || value === undefined) { res.status(400).json({ error: "Key and value required" }); return; }
  const [existing] = await db.select().from(systemSettingsTable).where(eq(systemSettingsTable.key, key));
  if (existing) {
    const [updated] = await db.update(systemSettingsTable).set({ value }).where(eq(systemSettingsTable.key, key)).returning();
    res.json(updated);
  } else {
    const [created] = await db.insert(systemSettingsTable).values({ key, value, type: "string" }).returning();
    res.json(created);
  }
});

// ---- Feature Flags ----
router.get("/admin/feature-flags", async (_req, res): Promise<void> => {
  const flags = await db.select().from(featureFlagsTable);
  res.json(flags);
});

router.patch("/admin/feature-flags/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const { isEnabled } = req.body;
  const [flag] = await db.update(featureFlagsTable).set({ isEnabled }).where(eq(featureFlagsTable.id, id)).returning();
  if (!flag) { res.status(404).json({ error: "Not found" }); return; }
  res.json(flag);
});

// ---- Activity (14 days) ----
router.get("/admin/activity", async (_req, res): Promise<void> => {
  const rows = await db.execute(sql`
    SELECT DATE(created_at AT TIME ZONE 'Asia/Tokyo') AS day,
           COUNT(*)::int AS requests,
           COALESCE(SUM(credit_used),0)::int AS credits
    FROM usage_logs
    WHERE created_at >= NOW() - INTERVAL '14 days'
    GROUP BY DATE(created_at AT TIME ZONE 'Asia/Tokyo')
    ORDER BY day ASC
  `);
  // Fill missing days
  const map: Record<string, { requests: number; credits: number }> = {};
  for (const r of (rows as any).rows ?? rows) {
    map[String(r.day).slice(0,10)] = { requests: Number(r.requests), credits: Number(r.credits) };
  }
  const result = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0,10);
    const label = `${d.getMonth()+1}/${d.getDate()}`;
    result.push({ date: key, label, requests: map[key]?.requests ?? 0, credits: map[key]?.credits ?? 0 });
  }
  res.json(result);
});

// ---- Revenue ----
router.get("/admin/revenue", async (_req, res): Promise<void> => {
  const plans = await db.select({
    id: subscriptionPlansTable.id,
    name: subscriptionPlansTable.name,
    monthlyPrice: subscriptionPlansTable.monthlyPrice,
    subscribers: count(userSubscriptionsTable.id),
  })
    .from(subscriptionPlansTable)
    .leftJoin(userSubscriptionsTable, and(
      eq(userSubscriptionsTable.planId, subscriptionPlansTable.id),
      eq(userSubscriptionsTable.status, "active")
    ))
    .groupBy(subscriptionPlansTable.id)
    .orderBy(asc(subscriptionPlansTable.monthlyPrice));

  const mrr = plans.reduce((acc, p) => acc + (Number(p.monthlyPrice) * Number(p.subscribers)), 0);

  const creditRows = await db.execute(sql`
    SELECT DATE(created_at AT TIME ZONE 'Asia/Tokyo') AS day,
           COALESCE(SUM(CASE WHEN type='purchase' THEN amount ELSE 0 END),0)::int AS purchased,
           COALESCE(SUM(CASE WHEN type='use' THEN ABS(amount) ELSE 0 END),0)::int AS used
    FROM credit_transactions
    WHERE created_at >= NOW() - INTERVAL '30 days'
    GROUP BY DATE(created_at AT TIME ZONE 'Asia/Tokyo')
    ORDER BY day ASC
  `);

  const [totals] = await db.select({
    totalUsed: sum(creditWalletsTable.lifetimeUsed),
    totalPurchased: sum(creditWalletsTable.lifetimePurchased),
  }).from(creditWalletsTable);

  const [activeSubs] = await db.select({ cnt: count() }).from(userSubscriptionsTable).where(eq(userSubscriptionsTable.status, "active"));

  res.json({
    mrr,
    activeSubscriptions: Number(activeSubs?.cnt ?? 0),
    plans: plans.map(p => ({ ...p, monthlyPrice: Number(p.monthlyPrice), subscribers: Number(p.subscribers), revenue: Number(p.monthlyPrice) * Number(p.subscribers) })),
    totalCreditsUsed: parseInt(String(totals?.totalUsed ?? "0"), 10),
    totalCreditsPurchased: parseInt(String(totals?.totalPurchased ?? "0"), 10),
    creditActivity: (creditRows as any).rows ?? creditRows,
  });
});

export default router;
