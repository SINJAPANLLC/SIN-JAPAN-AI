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
  modelRequestsTable,
  menuItemsTable,
  appItemsTable,
} from "@workspace/db";
import { sendAnnouncementEmail, sendSupportReply } from "../lib/mailer.js";
import { eq, desc, asc, count, sum, ilike, and, sql, gte, or, inArray } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";
import { addCredits } from "../lib/credits.js";
import { openrouter, DEFAULT_MODEL } from "../lib/ai-client.js";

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
  if (!categoryId || !providerId || !slug || !name || !modelKey) { res.status(400).json({ error: "categoryId・providerId・slug・name・modelKey は必須です" }); return; }
  try {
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
  } catch (err: any) {
    if (err?.code === "23505") {
      res.status(409).json({ error: `スラッグ「${slug}」は既に使用されています。別のスラッグを入力してください。` });
    } else {
      console.error("[POST /admin/models]", err);
      res.status(500).json({ error: err?.message ?? "モデルの作成に失敗しました" });
    }
  }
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
  let { userId, email, amount, note } = req.body;
  if (amount === undefined) { res.status(400).json({ error: "amount required" }); return; }

  // Look up user by email if userId not provided
  if (!userId && email) {
    const [found] = await db.select({ id: usersTable.id }).from(usersTable).where(ilike(usersTable.email, email.trim()));
    if (!found) { res.status(404).json({ error: `ユーザーが見つかりません: ${email}` }); return; }
    userId = found.id;
  }

  if (!userId) { res.status(400).json({ error: "userId または email が必要です" }); return; }

  await addCredits(userId, amount, "adjustment", note ?? "管理者による手動付与");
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
  const { title, body, type, targetPlan, startsAt, endsAt, ctaUrl, ctaText } = req.body;
  if (!title || !body) { res.status(400).json({ error: "title and body required" }); return; }
  const [ann] = await db.insert(announcementsTable).values({
    title,
    body,
    type: type || "banner",
    targetPlan: targetPlan || null,
    startsAt: startsAt ? new Date(startsAt) : null,
    endsAt: endsAt ? new Date(endsAt) : null,
  }).returning();

  if (type === "email") {
    setImmediate(async () => {
      try {
        let usersQuery = db.select({ email: usersTable.email }).from(usersTable);
        let users: { email: string }[];
        if (targetPlan) {
          users = await db.select({ email: usersTable.email })
            .from(usersTable)
            .innerJoin(userSubscriptionsTable, eq(usersTable.id, userSubscriptionsTable.userId))
            .innerJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
            .where(eq(subscriptionPlansTable.slug, targetPlan));
        } else {
          users = await usersQuery;
        }
        const emails = users.map(u => u.email).filter(Boolean);
        const result = await sendAnnouncementEmail(emails, title, body, ctaUrl, ctaText);
        console.log(`[mailer] announcement email sent: ${result.sent} ok, ${result.failed} failed`);
      } catch (err) {
        console.warn("[mailer] announcement email error:", err);
      }
    });
    res.status(201).json({ ...ann, emailQueued: true });
  } else {
    res.status(201).json(ann);
  }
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
  const { replyEmail, replyContent, ...fields } = req.body;
  const [updated] = await db.update(supportTicketsTable).set(fields).where(eq(supportTicketsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);

  if (replyEmail && replyContent) {
    setImmediate(async () => {
      try {
        await sendSupportReply(replyEmail, id, updated.subject, replyContent);
        console.log(`[mailer] support reply sent to ${replyEmail}`);
      } catch (err) {
        console.warn("[mailer] support reply failed:", err);
      }
    });
  }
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

// ---- User Analytics ----
router.get("/admin/user-analytics", async (_req, res): Promise<void> => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [[{ total: totalUsers }], [{ active: activeUsers }], [{ newThisMonth }], planDist, topUsers] = await Promise.all([
    db.select({ total: count() }).from(usersTable),
    db.select({ active: count() }).from(usersTable).where(eq(usersTable.isActive, true)),
    db.select({ newThisMonth: count() }).from(usersTable).where(gte(usersTable.createdAt, startOfMonth)),
    db.select({
      plan: subscriptionPlansTable.name,
      value: count(),
    }).from(userSubscriptionsTable)
      .leftJoin(subscriptionPlansTable, eq(userSubscriptionsTable.planId, subscriptionPlansTable.id))
      .where(eq(userSubscriptionsTable.status, "active"))
      .groupBy(subscriptionPlansTable.name),
    db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      balance: creditWalletsTable.balance,
      lifetimeUsed: creditWalletsTable.lifetimeUsed,
      createdAt: usersTable.createdAt,
    }).from(usersTable)
      .leftJoin(creditWalletsTable, eq(creditWalletsTable.userId, usersTable.id))
      .orderBy(desc(creditWalletsTable.lifetimeUsed))
      .limit(10),
  ]);

  // Daily signups for last 14 days
  const dailySignups = await db.select({
    day: sql<string>`DATE(${usersTable.createdAt})`,
    signups: count(),
  }).from(usersTable)
    .where(gte(usersTable.createdAt, new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)))
    .groupBy(sql`DATE(${usersTable.createdAt})`)
    .orderBy(sql`DATE(${usersTable.createdAt})`);

  res.json({ totalUsers: Number(totalUsers), activeUsers: Number(activeUsers), newThisMonth: Number(newThisMonth), planDist, topUsers, dailySignups });
});

// ---- Generation Job Admin ----
router.get("/admin/gen-jobs", async (req, res): Promise<void> => {
  const { type, page = "1" } = req.query;
  const pageNum = parseInt(String(page), 10);
  const conditions: any[] = [];
  if (type && type !== "all") conditions.push(eq(generationJobsTable.type, String(type) as any));

  const jobs = await db.select({
    job: generationJobsTable,
    user: { id: usersTable.id, name: usersTable.name, email: usersTable.email },
    model: { id: aiModelsTable.id, name: aiModelsTable.name },
  }).from(generationJobsTable)
    .leftJoin(usersTable, eq(generationJobsTable.userId, usersTable.id))
    .leftJoin(aiModelsTable, eq(generationJobsTable.aiModelId, aiModelsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(generationJobsTable.createdAt))
    .limit(50)
    .offset((pageNum - 1) * 50);

  const [{ total }] = await db.select({ total: count() }).from(generationJobsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const stats = await db.select({
    status: generationJobsTable.status,
    cnt: count(),
  }).from(generationJobsTable)
    .where(type && type !== "all" ? eq(generationJobsTable.type, String(type) as any) : undefined)
    .groupBy(generationJobsTable.status);

  const modelUsage = await db.select({
    name: aiModelsTable.name,
    value: count(),
  }).from(generationJobsTable)
    .leftJoin(aiModelsTable, eq(generationJobsTable.aiModelId, aiModelsTable.id))
    .where(type && type !== "all" ? eq(generationJobsTable.type, String(type) as any) : undefined)
    .groupBy(aiModelsTable.name)
    .orderBy(desc(count()))
    .limit(5);

  res.json({ jobs: jobs.map(j => ({ ...j.job, user: j.user, model: j.model })), total: Number(total), stats, modelUsage });
});

// ---- User Audit ----
router.get("/admin/user-audit", async (req, res): Promise<void> => {
  const { search = "", page = "1", status = "all" } = req.query;
  const pageNum = parseInt(String(page), 10);

  const userConditions: any[] = [];
  if (search) userConditions.push(or(ilike(usersTable.email, `%${search}%`), ilike(usersTable.name, `%${search}%`)));
  if (status === "active") userConditions.push(eq(usersTable.isActive, true));
  if (status === "inactive") userConditions.push(eq(usersTable.isActive, false));
  if (status === "admin") userConditions.push(eq(usersTable.role, "admin"));

  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    email: usersTable.email,
    role: usersTable.role,
    isActive: usersTable.isActive,
    oauthProvider: usersTable.oauthProvider,
    lastLoginAt: usersTable.lastLoginAt,
    lastLoginIp: usersTable.lastLoginIp,
    lastLoginDevice: usersTable.lastLoginDevice,
    lastLoginLocation: usersTable.lastLoginLocation,
    loginCount: usersTable.loginCount,
    createdAt: usersTable.createdAt,
    updatedAt: usersTable.updatedAt,
    balance: creditWalletsTable.balance,
    lifetimeUsed: creditWalletsTable.lifetimeUsed,
    lifetimePurchased: creditWalletsTable.lifetimePurchased,
  }).from(usersTable)
    .leftJoin(creditWalletsTable, eq(creditWalletsTable.userId, usersTable.id))
    .where(userConditions.length > 0 ? and(...userConditions) : undefined)
    .orderBy(desc(usersTable.createdAt))
    .limit(20)
    .offset((pageNum - 1) * 20);

  const [{ total }] = await db.select({ total: count() }).from(usersTable)
    .where(userConditions.length > 0 ? and(...userConditions) : undefined);

  const [{ activeCount }] = await db.select({ activeCount: count() }).from(usersTable).where(eq(usersTable.isActive, true));
  const [{ adminCount }] = await db.select({ adminCount: count() }).from(usersTable).where(eq(usersTable.role, "admin"));

  const userIds = users.map(u => u.id);

  let usageStats: any[] = [];
  let recentLogs: any[] = [];

  if (userIds.length > 0) {
    usageStats = await db.select({
      userId: usageLogsTable.userId,
      requestType: usageLogsTable.requestType,
      totalCount: count(),
      totalCredits: sum(usageLogsTable.creditUsed),
    }).from(usageLogsTable)
      .where(inArray(usageLogsTable.userId, userIds))
      .groupBy(usageLogsTable.userId, usageLogsTable.requestType);

    recentLogs = await db.select({
      userId: usageLogsTable.userId,
      requestType: usageLogsTable.requestType,
      status: usageLogsTable.status,
      creditUsed: usageLogsTable.creditUsed,
      createdAt: usageLogsTable.createdAt,
    }).from(usageLogsTable)
      .where(inArray(usageLogsTable.userId, userIds))
      .orderBy(desc(usageLogsTable.createdAt))
      .limit(200);
  }

  res.json({
    users,
    total: Number(total),
    activeCount: Number(activeCount),
    adminCount: Number(adminCount),
    usageStats,
    recentLogs,
  });
});

// ---- Agent Prompt Update ----
router.patch("/admin/agents/:id/prompt", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  const { systemPrompt, temperature, maxTokens } = req.body;
  const [agent] = await db.update(agentsTable)
    .set({ systemPrompt, ...(temperature !== undefined ? {} : {}), updatedAt: new Date() })
    .where(eq(agentsTable.id, id))
    .returning();
  res.json(agent);
});

// ---- AI Content Generation ----
async function callAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const completion = await openrouter.chat.completions.create({
    model: DEFAULT_MODEL,
    messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
    max_tokens: 2000,
  });
  return completion.choices[0]?.message?.content ?? "";
}

router.post("/admin/generate/sns", async (req, res): Promise<void> => {
  const { platform = "X", topic, tone = "プロフェッショナル", hashtagCount = 5, charLimit = 280 } = req.body;
  const result = await callAI(
    `あなたは${platform}のSNSマーケター専門家です。${charLimit}文字以内で投稿文を作成してください。`,
    `トピック: ${topic}\nトーン: ${tone}\nハッシュタグ数: ${hashtagCount}個\n\n投稿文とハッシュタグを含めて生成してください。JSONで返してください: { "post": "...", "hashtags": ["#..."], "engagement_tips": ["..."] }`
  );
  try { res.json(JSON.parse(result)); } catch { res.json({ post: result, hashtags: [], engagement_tips: [] }); }
});

router.post("/admin/generate/youtube", async (req, res): Promise<void> => {
  const { topic, audience, duration = "10分", style = "解説系" } = req.body;
  const result = await callAI(
    "あなたはYouTubeチャンネル運営の専門家です。",
    `動画テーマ: ${topic}\n対象視聴者: ${audience}\n動画の長さ: ${duration}\nスタイル: ${style}\n\n以下をJSONで生成してください: { "titles": ["タイトル案1", "タイトル案2", "タイトル案3"], "description": "説明文...", "thumbnail_text": "サムネイル文字", "script_outline": ["導入...", "本編1...", "本編2...", "まとめ..."], "tags": ["タグ1", "タグ2"] }`
  );
  try { res.json(JSON.parse(result)); } catch { res.json({ titles: [], description: result, thumbnail_text: "", script_outline: [], tags: [] }); }
});

router.post("/admin/generate/email", async (req, res): Promise<void> => {
  const { emailType = "新規営業", targetCompany, targetPerson, product, goal } = req.body;
  const result = await callAI(
    "あなたはセールスライティングの専門家です。効果的なビジネスメールを作成してください。",
    `メール種別: ${emailType}\n送付先企業: ${targetCompany || "（未指定）"}\n担当者名: ${targetPerson || "ご担当者"}\n提案内容: ${product}\n目的: ${goal}\n\nJSONで返してください: { "subject": "件名...", "body": "本文（\\n改行）...", "ps": "追伸..." }`
  );
  try { res.json(JSON.parse(result)); } catch { res.json({ subject: "", body: result, ps: "" }); }
});

router.post("/admin/generate/seo", async (req, res): Promise<void> => {
  const { keyword, secondaryKeywords = [], siteType = "ブログ", wordCount = 2000 } = req.body;
  const result = await callAI(
    "あなたはSEOライティングの専門家です。検索上位を狙う記事を生成してください。",
    `メインキーワード: ${keyword}\nサブキーワード: ${secondaryKeywords.join(", ")}\nサイト種別: ${siteType}\n目標文字数: ${wordCount}文字\n\nJSONで返してください: { "metaTitle": "...", "metaDescription": "...", "h1": "...", "outline": [{"h2": "...", "h3s": ["..."]}], "article": "本文..." }`
  );
  try { res.json(JSON.parse(result)); } catch { res.json({ metaTitle: keyword, metaDescription: "", h1: keyword, outline: [], article: result }); }
});

router.post("/admin/generate/lp", async (req, res): Promise<void> => {
  const { product, targetCustomer, usp, price, cta } = req.body;
  const result = await callAI(
    "あなたはランディングページのコピーライター専門家です。高CVのLPコピーを作成してください。",
    `商品・サービス名: ${product}\nターゲット顧客: ${targetCustomer}\nUSP: ${usp}\n価格: ${price || "要問合せ"}\nCTAボタン文言: ${cta || "今すぐ始める"}\n\nJSONで返してください: { "hero": { "headline": "...", "subheadline": "...", "cta": "..." }, "features": [{"title": "...", "desc": "..."}], "testimonials": [{"name": "...", "text": "..."}], "faq": [{"q": "...", "a": "..."}], "finalCta": { "headline": "...", "cta": "..." } }`
  );
  try { res.json(JSON.parse(result)); } catch { res.json({ hero: { headline: product, subheadline: "", cta }, features: [], testimonials: [], faq: [], finalCta: { headline: "", cta } }); }
});

router.get("/admin/model-requests", async (_req, res): Promise<void> => {
  const requests = await db
    .select({ req: modelRequestsTable, user: { name: usersTable.name, email: usersTable.email } })
    .from(modelRequestsTable)
    .leftJoin(usersTable, eq(modelRequestsTable.userId, usersTable.id))
    .orderBy(desc(modelRequestsTable.createdAt));
  res.json(requests.map(r => ({ ...r.req, userName: r.user?.name, userEmail: r.user?.email })));
});

/* ── アプリ管理 ───────────────────────────────────────── */
router.get("/admin/app-items", async (_req, res): Promise<void> => {
  const items = await db
    .select()
    .from(appItemsTable)
    .orderBy(asc(appItemsTable.sortOrder), desc(appItemsTable.createdAt));
  res.json(items);
});

router.post("/admin/app-items", async (req, res): Promise<void> => {
  const { name, slug, category, description, longDescription, url, iconBase64, tags, isFeatured, isPublished, sortOrder } = req.body;
  if (!name?.trim()) { res.status(400).json({ error: "名前は必須です" }); return; }
  const rawSlug = (slug?.trim() || name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")) || `app-${Date.now()}`;
  const [created] = await db.insert(appItemsTable).values({
    name: name.trim(),
    slug: rawSlug,
    category: category || "app",
    description: description?.trim() || null,
    longDescription: longDescription?.trim() || null,
    url: url?.trim() || null,
    iconBase64: iconBase64 || null,
    tags: tags?.trim() || null,
    isFeatured: isFeatured === true,
    isPublished: isPublished === true,
    sortOrder: parseInt(sortOrder ?? "0") || 0,
  }).returning();
  res.status(201).json(created);
});

router.patch("/admin/app-items/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { name, slug, category, description, longDescription, url, iconBase64, tags, isFeatured, isPublished, sortOrder } = req.body;
  const [updated] = await db
    .update(appItemsTable)
    .set({
      ...(name !== undefined && { name: name.trim() }),
      ...(slug !== undefined && { slug: slug.trim() }),
      ...(category !== undefined && { category }),
      ...(description !== undefined && { description: description?.trim() || null }),
      ...(longDescription !== undefined && { longDescription: longDescription?.trim() || null }),
      ...(url !== undefined && { url: url?.trim() || null }),
      ...(iconBase64 !== undefined && { iconBase64 }),
      ...(tags !== undefined && { tags: tags?.trim() || null }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(isPublished !== undefined && { isPublished }),
      ...(sortOrder !== undefined && { sortOrder: parseInt(sortOrder) || 0 }),
    })
    .where(eq(appItemsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/app-items/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  await db.delete(appItemsTable).where(eq(appItemsTable.id, id));
  res.json({ ok: true });
});

/* ── メニュー管理 ─────────────────────────────────────── */
router.get("/admin/menu-items", async (_req, res): Promise<void> => {
  const items = await db
    .select()
    .from(menuItemsTable)
    .orderBy(asc(menuItemsTable.sortOrder), asc(menuItemsTable.createdAt));
  res.json(items);
});

router.post("/admin/menu-items", async (req, res): Promise<void> => {
  const { label, emoji, href, sortOrder, isEnabled, openInNewTab } = req.body;
  if (!label?.trim() || !href?.trim()) {
    res.status(400).json({ error: "ラベルとURLは必須です" });
    return;
  }
  const [created] = await db.insert(menuItemsTable).values({
    label: label.trim(),
    emoji: emoji?.trim() || "🔗",
    href: href.trim(),
    sortOrder: parseInt(sortOrder ?? "0") || 0,
    isEnabled: isEnabled !== false,
    openInNewTab: openInNewTab === true,
  }).returning();
  res.status(201).json(created);
});

router.patch("/admin/menu-items/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { label, emoji, href, sortOrder, isEnabled, openInNewTab } = req.body;
  const [updated] = await db
    .update(menuItemsTable)
    .set({
      ...(label !== undefined && { label: label.trim() }),
      ...(emoji !== undefined && { emoji: emoji.trim() || "🔗" }),
      ...(href !== undefined && { href: href.trim() }),
      ...(sortOrder !== undefined && { sortOrder: parseInt(sortOrder) || 0 }),
      ...(isEnabled !== undefined && { isEnabled }),
      ...(openInNewTab !== undefined && { openInNewTab }),
    })
    .where(eq(menuItemsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/menu-items/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  await db.delete(menuItemsTable).where(eq(menuItemsTable.id, id));
  res.json({ ok: true });
});

router.patch("/admin/model-requests/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const { status, adminNote } = req.body;
  if (!["pending", "approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Invalid status" });
    return;
  }
  const [updated] = await db
    .update(modelRequestsTable)
    .set({ status, adminNote: adminNote || null })
    .where(eq(modelRequestsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

export default router;
