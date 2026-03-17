import { Router, type IRouter } from "express";
import { db, integrationProvidersTable, userIntegrationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

// ── 全インテグレーションプロバイダ一覧 ──────────────────────────────────
router.get("/integrations", async (_req, res): Promise<void> => {
  const providers = await db.select().from(integrationProvidersTable).where(eq(integrationProvidersTable.isActive, true));
  res.json(providers);
});

// ── ユーザーの接続済みインテグレーション ────────────────────────────────
router.get("/integrations/user", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const rows = await db.select({
    ui: userIntegrationsTable,
    provider: integrationProvidersTable,
  })
    .from(userIntegrationsTable)
    .leftJoin(integrationProvidersTable, eq(userIntegrationsTable.integrationProviderId, integrationProvidersTable.id))
    .where(eq(userIntegrationsTable.userId, user.id));

  res.json(rows.map(({ ui, provider }) => ({ ...ui, provider: provider! })));
});

// ── API Key で接続 ──────────────────────────────────────────────────────
router.post("/integrations/connect/api-key", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { slug, apiKey } = req.body;
  if (!slug || !apiKey) { res.status(400).json({ error: "slug と apiKey が必要です" }); return; }

  const [provider] = await db.select().from(integrationProvidersTable).where(eq(integrationProvidersTable.slug, slug));
  if (!provider) { res.status(404).json({ error: "プロバイダが見つかりません" }); return; }

  const existing = await db.select().from(userIntegrationsTable)
    .where(and(eq(userIntegrationsTable.userId, user.id), eq(userIntegrationsTable.integrationProviderId, provider.id)));

  if (existing.length > 0) {
    const [updated] = await db.update(userIntegrationsTable)
      .set({ accessToken: apiKey, status: "connected", updatedAt: new Date() })
      .where(eq(userIntegrationsTable.id, existing[0].id))
      .returning();
    res.json({ ...updated, provider });
  } else {
    const [created] = await db.insert(userIntegrationsTable).values({
      userId: user.id,
      integrationProviderId: provider.id,
      accessToken: apiKey,
      status: "connected",
    }).returning();
    res.status(201).json({ ...created, provider });
  }
});

// ── OAuth スタブ接続 ─────────────────────────────────────────────────────
// TODO: 実際の OAuth フロー（認証コードをトークンに交換）
// 現在は stubToken またはダミートークンで「接続済み」状態にする
router.post("/integrations/connect/oauth", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { slug, stubToken } = req.body;
  if (!slug) { res.status(400).json({ error: "slug が必要です" }); return; }

  const [provider] = await db.select().from(integrationProvidersTable).where(eq(integrationProvidersTable.slug, slug));
  if (!provider) { res.status(404).json({ error: "プロバイダが見つかりません" }); return; }

  const token = stubToken || `stub_oauth_${slug}_${user.id}_${Date.now()}`;

  const existing = await db.select().from(userIntegrationsTable)
    .where(and(eq(userIntegrationsTable.userId, user.id), eq(userIntegrationsTable.integrationProviderId, provider.id)));

  if (existing.length > 0) {
    const [updated] = await db.update(userIntegrationsTable)
      .set({ accessToken: token, status: "connected", updatedAt: new Date() })
      .where(eq(userIntegrationsTable.id, existing[0].id))
      .returning();
    res.json({ ...updated, provider });
  } else {
    const [created] = await db.insert(userIntegrationsTable).values({
      userId: user.id,
      integrationProviderId: provider.id,
      accessToken: token,
      status: "connected",
    }).returning();
    res.status(201).json({ ...created, provider });
  }
});

// ── 切断 ────────────────────────────────────────────────────────────────
router.post("/integrations/disconnect", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const { slug } = req.body;
  if (!slug) { res.status(400).json({ error: "slug が必要です" }); return; }

  const [provider] = await db.select().from(integrationProvidersTable).where(eq(integrationProvidersTable.slug, slug));
  if (!provider) { res.status(404).json({ error: "プロバイダが見つかりません" }); return; }

  await db.update(userIntegrationsTable)
    .set({ status: "disconnected", accessToken: null, refreshToken: null, updatedAt: new Date() })
    .where(and(eq(userIntegrationsTable.userId, user.id), eq(userIntegrationsTable.integrationProviderId, provider.id)));

  res.json({ success: true });
});

export default router;
