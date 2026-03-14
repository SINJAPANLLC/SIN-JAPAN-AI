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
  integrationProvidersTable,
  systemSettingsTable,
  featureFlagsTable,
} from "@workspace/db";
import crypto from "crypto";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "ai-hub-salt").digest("hex");
}

async function seed() {
  console.log("Seeding database...");

  // Plans
  const plans = await db.insert(subscriptionPlansTable).values([
    {
      slug: "free",
      name: "Free",
      description: "Get started with 100 free credits",
      monthlyPrice: 0,
      includedCredits: 100,
      maxRequestsPerDay: 50,
      canUseAgents: false,
      canUseVideos: false,
      canUseImages: true,
      isActive: true,
    },
    {
      slug: "starter",
      name: "Starter",
      description: "Perfect for individuals exploring AI",
      monthlyPrice: 9.99,
      includedCredits: 1000,
      maxRequestsPerDay: 500,
      canUseAgents: true,
      canUseVideos: false,
      canUseImages: true,
      isActive: true,
    },
    {
      slug: "pro",
      name: "Pro",
      description: "For power users and professionals",
      monthlyPrice: 29.99,
      includedCredits: 5000,
      maxRequestsPerDay: 2000,
      canUseAgents: true,
      canUseVideos: true,
      canUseImages: true,
      isActive: true,
    },
    {
      slug: "enterprise",
      name: "Enterprise",
      description: "Unlimited access for teams",
      monthlyPrice: 99.99,
      includedCredits: 20000,
      maxRequestsPerDay: null,
      canUseAgents: true,
      canUseVideos: true,
      canUseImages: true,
      isActive: true,
    },
  ]).onConflictDoNothing().returning();
  console.log(`Created ${plans.length} plans`);

  // Admin user
  const [admin] = await db.insert(usersTable).values({
    name: "Admin",
    email: "admin@aihub.com",
    passwordHash: hashPassword("admin123"),
    role: "admin",
    isActive: true,
  }).onConflictDoNothing().returning();

  const [demoUser] = await db.insert(usersTable).values({
    name: "Demo User",
    email: "demo@aihub.com",
    passwordHash: hashPassword("demo123"),
    role: "user",
    isActive: true,
  }).onConflictDoNothing().returning();

  if (admin) {
    const freePlan = plans.find(p => p.slug === "free") || (await db.select().from(subscriptionPlansTable).limit(1))[0];
    await db.insert(creditWalletsTable).values({ userId: admin.id, balance: 99999, lifetimePurchased: 99999, lifetimeUsed: 0 }).onConflictDoNothing();
    if (freePlan) await db.insert(userSubscriptionsTable).values({ userId: admin.id, planId: freePlan.id, status: "active", autoRenew: false }).onConflictDoNothing();
    console.log("Created admin user: admin@aihub.com / admin123");
  }

  if (demoUser) {
    const freePlan = plans.find(p => p.slug === "free") || (await db.select().from(subscriptionPlansTable).limit(1))[0];
    await db.insert(creditWalletsTable).values({ userId: demoUser.id, balance: 100, lifetimePurchased: 100, lifetimeUsed: 0 }).onConflictDoNothing();
    if (freePlan) await db.insert(userSubscriptionsTable).values({ userId: demoUser.id, planId: freePlan.id, status: "active", autoRenew: false }).onConflictDoNothing();
    console.log("Created demo user: demo@aihub.com / demo123");
  }

  // Categories
  const categories = await db.insert(categoriesTable).values([
    { slug: "models", name: "Models", description: "Large language models for text generation and reasoning", icon: "Brain", sortOrder: 1, isActive: true },
    { slug: "images", name: "Images", description: "AI-powered image generation models", icon: "Image", sortOrder: 2, isActive: true },
    { slug: "videos", name: "Videos", description: "AI video generation and editing", icon: "Video", sortOrder: 3, isActive: true },
    { slug: "agents", name: "Agents", description: "Autonomous AI agents for complex tasks", icon: "Bot", sortOrder: 4, isActive: true },
  ]).onConflictDoNothing().returning();
  console.log(`Created ${categories.length} categories`);

  const catMap: Record<string, number> = {};
  const allCats = await db.select().from(categoriesTable);
  allCats.forEach(c => catMap[c.slug] = c.id);

  // Providers
  const providers = await db.insert(providersTable).values([
    { slug: "openai", name: "OpenAI", description: "Creator of GPT and DALL-E", type: "text", isActive: true },
    { slug: "anthropic", name: "Anthropic", description: "Creator of Claude", type: "text", isActive: true },
    { slug: "google", name: "Google", description: "Creator of Gemini", type: "text", isActive: true },
    { slug: "deepseek", name: "DeepSeek", description: "Advanced reasoning models", type: "text", isActive: true },
    { slug: "mistral", name: "Mistral AI", description: "Efficient open-weight models", type: "text", isActive: true },
    { slug: "stability", name: "Stability AI", description: "Creator of Stable Diffusion", type: "image", isActive: true },
    { slug: "black-forest-labs", name: "Black Forest Labs", description: "Creator of FLUX", type: "image", isActive: true },
    { slug: "runway", name: "Runway", description: "AI video generation", type: "video", isActive: true },
    { slug: "kling", name: "Kling AI", description: "High-quality video generation", type: "video", isActive: true },
    { slug: "pika", name: "Pika Labs", description: "Creative video generation", type: "video", isActive: true },
  ]).onConflictDoNothing().returning();
  console.log(`Created ${providers.length} providers`);

  const provMap: Record<string, number> = {};
  const allProvs = await db.select().from(providersTable);
  allProvs.forEach(p => provMap[p.slug] = p.id);

  // AI Models
  if (catMap.models && provMap.openai) {
    const models = await db.insert(aiModelsTable).values([
      {
        categoryId: catMap.models, providerId: provMap.openai, slug: "gpt-4o", name: "GPT-4o",
        description: "Most capable multimodal model from OpenAI", modelKey: "gpt-4o", modelType: "text",
        tags: ["multimodal", "reasoning", "popular"], badge: "POPULAR", isFeatured: true, isPopular: true, isNew: false,
        isActive: true, sortOrder: 1, creditCost: 5, inputCostPerUnit: 0.000005, outputCostPerUnit: 0.000015,
        costUnitType: "token", maxTokens: 128000,
      },
      {
        categoryId: catMap.models, providerId: provMap.openai, slug: "gpt-4o-mini", name: "GPT-4o Mini",
        description: "Fast and affordable small model from OpenAI", modelKey: "gpt-4o-mini", modelType: "text",
        tags: ["fast", "affordable"], badge: null, isFeatured: true, isPopular: true, isNew: false,
        isActive: true, sortOrder: 2, creditCost: 1, inputCostPerUnit: 0.00000015, outputCostPerUnit: 0.0000006,
        costUnitType: "token", maxTokens: 128000,
      },
      {
        categoryId: catMap.models, providerId: provMap.anthropic, slug: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet",
        description: "Anthropic's most intelligent model for complex reasoning", modelKey: "claude-3-5-sonnet-20241022", modelType: "text",
        tags: ["reasoning", "analysis", "coding"], badge: "NEW", isFeatured: true, isPopular: true, isNew: true,
        isActive: true, sortOrder: 3, creditCost: 5, inputCostPerUnit: 0.000003, outputCostPerUnit: 0.000015,
        costUnitType: "token", maxTokens: 200000,
      },
      {
        categoryId: catMap.models, providerId: provMap.anthropic, slug: "claude-3-haiku", name: "Claude 3 Haiku",
        description: "Fast and compact model for high-throughput tasks", modelKey: "claude-3-haiku-20240307", modelType: "text",
        tags: ["fast", "efficient"], badge: null, isFeatured: false, isPopular: false, isNew: false,
        isActive: true, sortOrder: 4, creditCost: 1, inputCostPerUnit: 0.00000025, outputCostPerUnit: 0.00000125,
        costUnitType: "token", maxTokens: 200000,
      },
      {
        categoryId: catMap.models, providerId: provMap.google, slug: "gemini-1-5-pro", name: "Gemini 1.5 Pro",
        description: "Google's most capable model with 2M token context", modelKey: "gemini-1.5-pro", modelType: "text",
        tags: ["long-context", "multimodal", "reasoning"], badge: "NEW", isFeatured: true, isPopular: false, isNew: true,
        isActive: true, sortOrder: 5, creditCost: 4, inputCostPerUnit: 0.0000035, outputCostPerUnit: 0.0000105,
        costUnitType: "token", maxTokens: 2000000,
      },
      {
        categoryId: catMap.models, providerId: provMap.deepseek, slug: "deepseek-r1", name: "DeepSeek R1",
        description: "State-of-the-art reasoning model", modelKey: "deepseek-r1", modelType: "text",
        tags: ["reasoning", "math", "coding"], badge: "NEW", isFeatured: true, isPopular: false, isNew: true,
        isActive: true, sortOrder: 6, creditCost: 3, inputCostPerUnit: 0.00000014, outputCostPerUnit: 0.00000219,
        costUnitType: "token", maxTokens: 64000,
      },
      {
        categoryId: catMap.models, providerId: provMap.mistral, slug: "mistral-large", name: "Mistral Large",
        description: "Mistral's flagship model for complex tasks", modelKey: "mistral-large-latest", modelType: "text",
        tags: ["efficient", "multilingual"], badge: null, isFeatured: false, isPopular: false, isNew: false,
        isActive: true, sortOrder: 7, creditCost: 3, inputCostPerUnit: 0.000003, outputCostPerUnit: 0.000009,
        costUnitType: "token", maxTokens: 131072,
      },
    ]).onConflictDoNothing().returning();
    console.log(`Created ${models.length} text models`);
  }

  // Image models
  if (catMap.images && provMap["black-forest-labs"]) {
    const imageModels = await db.insert(aiModelsTable).values([
      {
        categoryId: catMap.images, providerId: provMap["black-forest-labs"], slug: "flux-1-pro", name: "FLUX.1 Pro",
        description: "State-of-the-art image generation with exceptional quality", modelKey: "flux-pro", modelType: "image",
        tags: ["photorealistic", "high-quality"], badge: "POPULAR", isFeatured: true, isPopular: true, isNew: false,
        isActive: true, sortOrder: 1, creditCost: 10, inputCostPerUnit: 0.055, outputCostPerUnit: 0,
        costUnitType: "image",
      },
      {
        categoryId: catMap.images, providerId: provMap["black-forest-labs"], slug: "flux-1-schnell", name: "FLUX.1 Schnell",
        description: "Fast and affordable image generation", modelKey: "flux-schnell", modelType: "image",
        tags: ["fast", "affordable"], badge: null, isFeatured: true, isPopular: false, isNew: false,
        isActive: true, sortOrder: 2, creditCost: 3, inputCostPerUnit: 0.003, outputCostPerUnit: 0,
        costUnitType: "image",
      },
      {
        categoryId: catMap.images, providerId: provMap.stability, slug: "sdxl", name: "Stable Diffusion XL",
        description: "High-resolution image generation model", modelKey: "stable-diffusion-xl-1024-v1-0", modelType: "image",
        tags: ["open-source", "versatile"], badge: null, isFeatured: false, isPopular: true, isNew: false,
        isActive: true, sortOrder: 3, creditCost: 5, inputCostPerUnit: 0.008, outputCostPerUnit: 0,
        costUnitType: "image",
      },
      {
        categoryId: catMap.images, providerId: provMap.openai, slug: "dall-e-3", name: "DALL-E 3",
        description: "OpenAI's latest image generation model with precise prompt following", modelKey: "dall-e-3", modelType: "image",
        tags: ["precise", "artistic"], badge: "POPULAR", isFeatured: true, isPopular: true, isNew: false,
        isActive: true, sortOrder: 4, creditCost: 8, inputCostPerUnit: 0.04, outputCostPerUnit: 0,
        costUnitType: "image",
      },
    ]).onConflictDoNothing().returning();
    console.log(`Created ${imageModels.length} image models`);
  }

  // Video models
  if (catMap.videos && provMap.runway) {
    const videoModels = await db.insert(aiModelsTable).values([
      {
        categoryId: catMap.videos, providerId: provMap.runway, slug: "runway-gen3", name: "Runway Gen-3 Alpha",
        description: "High-fidelity, consistent video generation", modelKey: "gen3a_turbo", modelType: "video",
        tags: ["cinematic", "high-quality"], badge: "POPULAR", isFeatured: true, isPopular: true, isNew: false,
        isActive: true, sortOrder: 1, creditCost: 50, inputCostPerUnit: 0.05, outputCostPerUnit: 0,
        costUnitType: "video",
      },
      {
        categoryId: catMap.videos, providerId: provMap.kling, slug: "kling-v1-6-pro", name: "Kling 1.6 Pro",
        description: "High-quality AI video generation with realistic motion", modelKey: "kling-v1-6-pro", modelType: "video",
        tags: ["realistic", "smooth"], badge: "NEW", isFeatured: true, isPopular: false, isNew: true,
        isActive: true, sortOrder: 2, creditCost: 40, inputCostPerUnit: 0.04, outputCostPerUnit: 0,
        costUnitType: "video",
      },
      {
        categoryId: catMap.videos, providerId: provMap.pika, slug: "pika-2-0", name: "Pika 2.0",
        description: "Creative video generation with unique visual style", modelKey: "pika-2.0", modelType: "video",
        tags: ["creative", "stylized"], badge: null, isFeatured: false, isPopular: false, isNew: true,
        isActive: true, sortOrder: 3, creditCost: 30, inputCostPerUnit: 0.03, outputCostPerUnit: 0,
        costUnitType: "video",
      },
    ]).onConflictDoNothing().returning();
    console.log(`Created ${videoModels.length} video models`);
  }

  // Agents
  if (catMap.agents) {
    const agents = await db.insert(agentsTable).values([
      {
        categoryId: catMap.agents, slug: "research-agent", name: "Research Agent",
        description: "Deep research assistant that can search the web, summarize articles, and compile reports",
        instructions: "You are a research assistant. Search the web, gather information, and produce comprehensive reports.",
        systemPrompt: "You are an expert researcher. Be thorough, cite sources, and provide balanced perspectives.",
        thumbnailUrl: null, badge: "POPULAR", isFeatured: true, isActive: true, sortOrder: 1, creditCost: 10,
        requiredIntegrationsJson: "[]",
      },
      {
        categoryId: catMap.agents, slug: "seo-agent", name: "SEO Agent",
        description: "Analyzes your content and provides actionable SEO recommendations to boost rankings",
        instructions: "You are an SEO expert. Analyze content, keywords, and provide optimization strategies.",
        systemPrompt: "You are a seasoned SEO specialist. Provide data-driven, actionable SEO recommendations.",
        thumbnailUrl: null, badge: "NEW", isFeatured: true, isActive: true, sortOrder: 2, creditCost: 15,
        requiredIntegrationsJson: "[]",
      },
      {
        categoryId: catMap.agents, slug: "sales-agent", name: "Sales Agent",
        description: "Helps craft compelling sales emails, scripts, and follow-up sequences",
        instructions: "You are a sales expert. Help write persuasive sales content and strategies.",
        systemPrompt: "You are an expert sales consultant with experience in B2B and B2C sales.",
        thumbnailUrl: null, badge: null, isFeatured: false, isActive: true, sortOrder: 3, creditCost: 10,
        requiredIntegrationsJson: JSON.stringify(["gmail"]),
      },
      {
        categoryId: catMap.agents, slug: "sns-agent", name: "SNS Agent",
        description: "Creates engaging social media content for Twitter, LinkedIn, Instagram, and more",
        instructions: "You are a social media expert. Create engaging, platform-specific content.",
        systemPrompt: "You are a social media strategist who understands each platform's unique culture and audience.",
        thumbnailUrl: null, badge: null, isFeatured: true, isActive: true, sortOrder: 4, creditCost: 8,
        requiredIntegrationsJson: "[]",
      },
    ]).onConflictDoNothing().returning();
    console.log(`Created ${agents.length} agents`);
  }

  // Integration providers
  const integrations = await db.insert(integrationProvidersTable).values([
    { slug: "gmail", name: "Gmail", description: "Connect your Gmail account", authType: "oauth", isActive: true },
    { slug: "google-calendar", name: "Google Calendar", description: "Connect your Google Calendar", authType: "oauth", isActive: true },
    { slug: "slack", name: "Slack", description: "Connect your Slack workspace", authType: "oauth", isActive: true },
    { slug: "github", name: "GitHub", description: "Connect your GitHub account", authType: "oauth", isActive: true },
    { slug: "notion", name: "Notion", description: "Connect your Notion workspace", authType: "oauth", isActive: true },
  ]).onConflictDoNothing().returning();
  console.log(`Created ${integrations.length} integrations`);

  // System settings
  await db.insert(systemSettingsTable).values([
    { key: "app_name", value: "AI Hub", type: "string", description: "Application name" },
    { key: "max_free_credits", value: "100", type: "number", description: "Credits given to new free users" },
    { key: "maintenance_mode", value: "false", type: "boolean", description: "Enable maintenance mode" },
    { key: "signup_enabled", value: "true", type: "boolean", description: "Allow new user registrations" },
  ]).onConflictDoNothing();

  // Feature flags
  await db.insert(featureFlagsTable).values([
    { key: "video_generation", name: "Video Generation", description: "Enable video generation feature", isEnabled: true },
    { key: "agent_system", name: "Agent System", description: "Enable AI agent system", isEnabled: true },
    { key: "credit_purchasing", name: "Credit Purchasing", description: "Allow users to purchase credits", isEnabled: false },
    { key: "google_auth", name: "Google Auth", description: "Enable Google OAuth login", isEnabled: false },
    { key: "dark_mode", name: "Dark Mode", description: "Enable dark mode theme toggle", isEnabled: true },
  ]).onConflictDoNothing();

  console.log("Seed complete!");
}

seed().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
