# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## AI Hub Application

The main app is at `artifacts/ai-hub` (React + Vite, dark purple/indigo theme).

### Frontend Pages
- `/` — Home / Discover (model grid, search, category filter)
- `/chat` / `/chat/:id` — Chat interface with credit deduction
- `/images` — Image generation with model selection and job history
- `/videos` — Video generation with duration/ratio/resolution params
- `/agents` — AI Agents list and `/agents/:id` — Agent conversation UI
- `/profile` — User profile settings
- `/credits` — Credit wallet, transaction history, plan cards
- `/history` — Usage log table with request type, model, status
- `/plans` — Pricing plans (Free/Starter/Pro/Enterprise)
- `/login`, `/register` — Authentication pages
- `/admin` — Admin dashboard (stats + activity chart)
- `/admin/models` — CRUD for AI models
- `/admin/agents` — CRUD for agents
- `/admin/users` — User management + credit adjustment
- `/admin/settings` — System settings + feature flags toggle
- `/admin/billing` — Payment/transaction history (billing, Square IDs)
- `/admin/credits-mgmt` — Credit wallet list + manual grant tool
- `/admin/plans-admin` — Plan pricing / feature edit (CRUD via modal)
- `/admin/subscriptions-admin` — Subscription list + cancel action
- `/admin/segments` — Pie/bar charts: plan distribution + monthly signups
- `/admin/coupons` — Coupon CRUD (percent / fixed ¥ / credit discount)
- `/admin/announcements` — Banner/popup/email announcement CRUD
- `/admin/referrals` — Referral bonus settings + program info
- `/admin/moderation` — Recent user message review + BAN action
- `/admin/support` — Support ticket list + status update modal
- `/admin/api-keys` — Provider API key management (masked, editable)
- `/admin/feature-flags` — Feature flag toggle + create/delete
- `/admin/audit-log` — Admin audit log with pagination + action filter
- **AdminLayout** redesigned: collapsible left sidebar (7 category groups, 21 nav items) with hamburger toggle, logo, admin badge, logout/site-link in header

### Auth
- JWT-style tokens stored in `localStorage` as `'token'`
- Token injected via `Authorization: Bearer <token>` in `lib/api-client-react/src/custom-fetch.ts`
- Admin: info@sinjapan.jp / Kazuya8008 (user id: 3, role: admin)
- New users get 100 free credits on registration

### Seeded Data
- 4 plans, 3 users, 4 categories, 34 providers, 148 AI models, 4 agents, 5 integrations
- System settings and 5 feature flags
- New DB tables (added Mar 2026): `coupons`, `announcements`, `support_tickets`
- Venice.ai provider (id:34) with 5 text models (ids:144-148); VENICE_API_KEY set

### Venice.ai Integration
- `artifacts/api-server/src/lib/ai-client.ts` — `getTextClient(modelKey)` routes `venice:` prefix to Venice client at `https://api.venice.ai/api/v1`
- Logo: `public/images/logos/venice.png`; home.tsx `getCompany()` maps `venice:` → "Venice.ai"

### Default Model
- `artifacts/api-server/src/lib/ai-client.ts`: `DEFAULT_MODEL = "anthropic/claude-3.7-sonnet"`
- Frontend default resolution: searches `name === "Claude 3.7 Sonnet"`, fallback: Claude 3.5 Sonnet → GPT-4o → first model

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server. Routes live in `src/routes/` and use `@workspace/api-zod` for request and response validation and `@workspace/db` for persistence.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts sub-routers; `src/routes/health.ts` exposes `GET /health` (full path: `/api/health`)
- Depends on: `@workspace/db`, `@workspace/api-zod`
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

## Agent Tool Execution & Integrations

### Tool Catalog (`artifacts/api-server/src/lib/tools.ts`)
- 7 tools: `gmail_send`, `calendar_create_event`, `github_create_issue`, `github_list_issues`, `slack_send_message`, `notion_create_page`, `web_search`
- `executeTool(name, args, userTokens)` — dispatches to stub/real implementations
- Function Calling loop in `conversations.ts`: max 5 loops, saves `__tool_calls__:` and `tool` role messages to DB

### Integration Providers (seeded)
- Google (OAuth), GitHub (API Key), Slack (OAuth), Notion (API Key), Discord (API Key)
- Endpoints: `GET /api/integrations`, `GET /api/integrations/user`, `POST /api/integrations/connect/api-key`, `POST /api/integrations/connect/oauth`, `POST /api/integrations/disconnect`

### Agent Page (`artifacts/ai-hub/src/pages/agent.tsx`)
- `ToolCallBubble` component: collapsible display for `__tool_calls__` and `tool` role messages
- `IntegrationPanel` right-side panel: connect/disconnect integrations per agent
- "連携" button in header toggles the integration panel
- Agent cards on welcome screen show tool count badge

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

## Deployment

- **Build script**: `scripts/build-prod.sh` — builds frontend → copies to `artifacts/api-server/dist/public/` → builds API server bundle
- **Run**: `node artifacts/api-server/dist/index.cjs` (reads PORT env var)
- **Static serving**: `artifacts/api-server/src/app.ts` serves `dist/public/` in `NODE_ENV=production` with SPA fallback to `index.html`
- **vite.config.ts**: PORT/BASE_PATH checks are skipped during `vite build` (only enforced for dev server)
- **Root package.json**: `build` = `bash scripts/build-prod.sh`; `start` = `node artifacts/api-server/dist/index.cjs`

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
