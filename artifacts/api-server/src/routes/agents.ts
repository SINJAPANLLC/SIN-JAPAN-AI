import { Router, type IRouter } from "express";
import { db, agentsTable } from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";

const router: IRouter = Router();

function parseAgent(agent: any) {
  return {
    ...agent,
    tools: JSON.parse(agent.toolsJson || "[]"),
    requiredIntegrations: JSON.parse(agent.requiredIntegrationsJson || "[]"),
  };
}

router.get("/agents", async (req, res): Promise<void> => {
  const { featured } = req.query;
  const conditions = [eq(agentsTable.isActive, true)];
  if (featured === "true") conditions.push(eq(agentsTable.isFeatured, true));

  const agents = await db.select().from(agentsTable).where(and(...conditions)).orderBy(asc(agentsTable.sortOrder));
  res.json(agents.map(parseAgent));
});

router.get("/agents/:id", async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, id));
  if (!agent) { res.status(404).json({ error: "Agent not found" }); return; }
  res.json(parseAgent(agent));
});

export default router;
