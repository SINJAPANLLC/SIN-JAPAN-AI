import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import categoriesRouter from "./categories.js";
import providersRouter from "./providers.js";
import modelsRouter from "./models.js";
import agentsRouter from "./agents.js";
import conversationsRouter from "./conversations.js";
import generationRouter from "./generation.js";
import creditsRouter from "./credits.js";
import subscriptionsRouter from "./subscriptions.js";
import usageRouter from "./usage.js";
import integrationsRouter from "./integrations.js";
import usersRouter from "./users.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(categoriesRouter);
router.use(providersRouter);
router.use(modelsRouter);
router.use(agentsRouter);
router.use(conversationsRouter);
router.use(generationRouter);
router.use(creditsRouter);
router.use(subscriptionsRouter);
router.use(usageRouter);
router.use(integrationsRouter);
router.use(usersRouter);
router.use(adminRouter);

export default router;
