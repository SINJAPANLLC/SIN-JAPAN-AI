import { Router, type IRouter } from "express";
import { db, integrationProvidersTable, userIntegrationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router: IRouter = Router();

router.get("/integrations", async (_req, res): Promise<void> => {
  const providers = await db.select().from(integrationProvidersTable).where(eq(integrationProvidersTable.isActive, true));
  res.json(providers);
});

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

export default router;
