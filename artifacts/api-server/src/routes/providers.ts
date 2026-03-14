import { Router, type IRouter } from "express";
import { db, providersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/providers", async (_req, res): Promise<void> => {
  const providers = await db.select().from(providersTable).where(eq(providersTable.isActive, true));
  res.json(providers);
});

export default router;
