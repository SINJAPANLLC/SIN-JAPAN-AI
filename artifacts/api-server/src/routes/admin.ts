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
  paymentsTable,
  auditLogsTable,
  couponsTable,
  announcementsTable,
  supportTicketsTable,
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

// ---- Billing ----
router.get("/admin/billing", async (req, res): Promise<void> => {
  const { page = "1", type, status } = req.query;
  const pageNum = parseInt(String(page), 10);
  const limitNum = 50;
  const conditions: any[] = [];
  if (type && type !== "all") conditions.push(eq(paymentsTable.type, type as any));
  if (status && status !== "all") conditions.push(eq(paymentsTable.status, status as any));

  const transactions = await db.select({
    id: paymentsTable.id,
    userId: paymentsTable.userId,
    userName: usersTable.name,
    userEmail: usersTable.email,
    type: paymentsTable.type,
    amountYen: paymentsTable.amountYen,
    status: paymentsTable.status,
    squarePaymentId: paymentsTable.squarePaymentId,
    creditAmount: paymentsTable.creditAmount,
    note: paymentsTable.note,
    createdAt: paymentsTable.createdAt,
  })
    .from(paymentsTable)
    .leftJoin(usersTable, eq(paymentsTable.userId, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(paymentsTable.createdAt))
    .limit(limitNum)
    .offset((pageNum - 1) * limitNum);

  const [{ total }] = await db.select({ total: count() }).from(paymentsTable);
  res.json({ transactions, total: Number(total) });
});

// ---- Wallets ----
router.get("/admin/wallets", async (req, res): Promise<void> => {
  const { page = "1" } = req.query;
  const pageNum = parseInt(String(page), 10);
  const limitNum = 50;

  const wallets = await db.select({
    userId: creditWalletsTable.userId,
    balance: creditWalletsTable.balance,
    lifetimePurchased: creditWalletsTable.lifetimePurchased,
    lifetimeUsed: creditWalletsTable.lifetimeUsed,
    updatedAt: creditWalletsTable.updatedAt,
    userName: usersTable.name,
    userEmail: usersTable.email,
  })
    .from(creditWalletsTable)
    .leftJoin(usersTable, eq(creditWalletsTable.userId, usersTable.id))
    .orderBy(desc(creditWalletsTable.lifetimeUsed))
    .limit(limitNum)
    .offset((pageNum - 1) * limitNum);

  const [{ total }] = await db.select({ total: count() }).from(creditWalletsTable);
  res.json({ wallets, total: Number(total) });
});

// ---- Subscriptions Admin ----
router.get("/admin/subscriptions", async (req, res): Promise<void> => {
  const { status, page = "1" } = req.query;
  const pageNum = parseInt(String(page), 10);
  const conditions: any[] = [];
  if (status && status !== "all") conditions.push(eq(userSubscriptionsTable.status, status as any));

  const subs = await db.select({
    id: userSubscriptionsTable.id,
    userId: userSubscriptionsTable.userId,
    planId: userSubscriptionsTable.planId,
    status: userSubscriptionsTable.status,
    startedAt: userSubscriptionsTable.startedAt,
    expiresAt: userSubscriptionsTable.expiresAt,
    autoRenew: userSubscriptionsTable.autoRenew,
    userName: usersTable.name,
    userEmail: usersTable.email,
    planName: subscriptionPlansTable.name,
    planPrice: subscriptionPlansTable.monthlyPrice,
  })
    .from(userSubscriptionsTable)
    .leftJoin(usersTable, eq(userSubscriptionsTable.userId, usersTable.id))
    .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(userSubscriptionsTable.startedAt))
    .limit(50)
    .offset((pageNum - 1) * 50);

  const [{ total }] = await db.select({ total: count() }).from(userSubscriptionsTable);
  res.json({ subscriptions: subs, total: Number(total) });
});

router.patch("/admin/subscriptions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { status, autoRenew, expiresAt } = req.body;
  const updateData: any = {};
  if (status) updateData.status = status;
  if (autoRenew !== undefined) updateData.autoRenew = autoRenew;
  if (expiresAt) updateData.expiresAt = new Date(expiresAt);
  const [updated] = await db.update(userSubscriptionsTable).set(updateData).where(eq(userSubscriptionsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

// ---- Segments ----
router.get("/admin/segments", async (_req, res): Promise<void> => {
  const planDist = await db.select({
    planName: subscriptionPlansTable.name,
    cnt: count(userSubscriptionsTable.id),
  })
    .from(userSubscriptionsTable)
    .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
    .where(eq(userSubscriptionsTable.status, "active"))
    .groupBy(subscriptionPlansTable.name);

  const monthlySignups = await db.execute(sql`
    SELECT TO_CHAR(created_at AT TIME ZONE 'Asia/Tokyo', 'YYYY-MM') AS month,
           COUNT(*)::int AS signups
    FROM users
    WHERE created_at >= NOW() - INTERVAL '12 months'
    GROUP BY month ORDER BY month ASC
  `);

  const [activeUsers] = await db.select({ cnt: count() }).from(usersTable).where(eq(usersTable.isActive, true));

  res.json({
    planDistribution: planDist.map(p => ({ name: p.planName ?? "無料", value: Number(p.cnt) })),
    monthlySignups: (monthlySignups as any).rows ?? monthlySignups,
    totalActiveUsers: Number(activeUsers?.cnt ?? 0),
  });
});

// ---- Coupons ----
router.get("/admin/coupons", async (_req, res): Promise<void> => {
  const coupons = await db.select().from(couponsTable).orderBy(desc(couponsTable.createdAt));
  res.json(coupons);
});

router.post("/admin/coupons", async (req, res): Promise<void> => {
  const { code, discountType, discountValue, targetPlan, maxUses, expiresAt, note } = req.body;
  if (!code || !discountType || discountValue === undefined) {
    res.status(400).json({ error: "code, discountType, discountValue required" }); return;
  }
  const [coupon] = await db.insert(couponsTable).values({
    code: String(code).toUpperCase(),
    discountType,
    discountValue: Number(discountValue),
    targetPlan: targetPlan || null,
    maxUses: maxUses ? Number(maxUses) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    note: note || null,
  }).returning();
  res.status(201).json(coupon);
});

router.patch("/admin/coupons/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [updated] = await db.update(couponsTable).set(req.body).where(eq(couponsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/coupons/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  await db.delete(couponsTable).where(eq(couponsTable.id, id));
  res.json({ ok: true });
});

// ---- Announcements ----
router.get("/admin/announcements", async (_req, res): Promise<void> => {
  const anns = await db.select().from(announcementsTable).orderBy(desc(announcementsTable.createdAt));
  res.json(anns);
});

router.post("/admin/announcements", async (req, res): Promise<void> => {
  const { title, body, type, targetPlan, startsAt, endsAt } = req.body;
  if (!title || !body) { res.status(400).json({ error: "title and body required" }); return; }
  const [ann] = await db.insert(announcementsTable).values({
    title,
    body,
    type: type || "banner",
    targetPlan: targetPlan || null,
    startsAt: startsAt ? new Date(startsAt) : null,
    endsAt: endsAt ? new Date(endsAt) : null,
  }).returning();
  res.status(201).json(ann);
});

router.patch("/admin/announcements/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [updated] = await db.update(announcementsTable).set(req.body).where(eq(announcementsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/announcements/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  await db.delete(announcementsTable).where(eq(announcementsTable.id, id));
  res.json({ ok: true });
});

// ---- Referrals ----
router.get("/admin/referrals", async (_req, res): Promise<void> => {
  const settings = await db.select().from(systemSettingsTable)
    .where(ilike(systemSettingsTable.key, "referral%"));
  res.json({ settings, total: 0, referrals: [] });
});

// ---- Moderation ----
router.get("/admin/moderation", async (req, res): Promise<void> => {
  const { page = "1" } = req.query;
  const pageNum = parseInt(String(page), 10);

  const msgs = await db.select({
    id: messagesTable.id,
    content: messagesTable.content,
    role: messagesTable.role,
    createdAt: messagesTable.createdAt,
    conversationId: messagesTable.conversationId,
    userId: conversationsTable.userId,
    userName: usersTable.name,
    userEmail: usersTable.email,
  })
    .from(messagesTable)
    .leftJoin(conversationsTable, eq(messagesTable.conversationId, conversationsTable.id))
    .leftJoin(usersTable, eq(conversationsTable.userId, usersTable.id))
    .where(eq(messagesTable.role, "user"))
    .orderBy(desc(messagesTable.createdAt))
    .limit(50)
    .offset((pageNum - 1) * 50);

  res.json({ messages: msgs });
});

// ---- Support Tickets ----
router.get("/admin/support", async (req, res): Promise<void> => {
  const { status, page = "1" } = req.query;
  const pageNum = parseInt(String(page), 10);
  const conditions: any[] = [];
  if (status && status !== "all") conditions.push(eq(supportTicketsTable.status, status as any));

  const tickets = await db.select()
    .from(supportTicketsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportTicketsTable.createdAt))
    .limit(50)
    .offset((pageNum - 1) * 50);

  const [{ total }] = await db.select({ total: count() }).from(supportTicketsTable);
  res.json({ tickets, total: Number(total) });
});

router.post("/admin/support", async (req, res): Promise<void> => {
  const { userId, email, category, subject, body } = req.body;
  if (!email || !subject || !body) { res.status(400).json({ error: "email, subject, body required" }); return; }
  const [ticket] = await db.insert(supportTicketsTable).values({
    userId: userId || null,
    email,
    category: category || "general",
    subject,
    body,
  }).returning();
  res.status(201).json(ticket);
});

router.patch("/admin/support/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const [updated] = await db.update(supportTicketsTable).set(req.body).where(eq(supportTicketsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

// ---- Feature Flags (create + delete) ----
router.post("/admin/feature-flags", async (req, res): Promise<void> => {
  const { key, name, description, isEnabled } = req.body;
  if (!key || !name) { res.status(400).json({ error: "key and name required" }); return; }
  const [flag] = await db.insert(featureFlagsTable).values({ key, name, description, isEnabled: isEnabled ?? false }).returning();
  res.status(201).json(flag);
});

router.delete("/admin/feature-flags/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  await db.delete(featureFlagsTable).where(eq(featureFlagsTable.id, id));
  res.json({ ok: true });
});

// ---- Audit Log ----
router.get("/admin/audit-log", async (req, res): Promise<void> => {
  const { page = "1", action } = req.query;
  const pageNum = parseInt(String(page), 10);
  const conditions: any[] = [];
  if (action && action !== "all") conditions.push(eq(auditLogsTable.action, String(action)));

  const logs = await db.select().from(auditLogsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(100)
    .offset((pageNum - 1) * 100);

  const [{ total }] = await db.select({ total: count() }).from(auditLogsTable);
  res.json({ logs, total: Number(total) });
});

export default router;
