import { Router, type Request } from "express";
import crypto from "crypto";
import { db, usersTable, creditWalletsTable, userSubscriptionsTable, subscriptionPlansTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { generateToken } from "../lib/auth.js";
import { resolveGeoLocation } from "../lib/geoip.js";

const router = Router();

function getBaseUrl(req: Request): string {
  const proto = (req.headers["x-forwarded-proto"] as string) || "https";
  const host = (req.headers["x-forwarded-host"] as string) || (req.headers.host as string);
  return `${proto}://${host}`;
}

// ─── Google OAuth ────────────────────────────────────────────────────────────

router.get("/auth/oauth/google/redirect", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    const base = getBaseUrl(req);
    res.redirect(`${base}/login?error=google_not_configured`);
    return;
  }
  const baseUrl = getBaseUrl(req);
  const redirectUri = `${baseUrl}/api/auth/oauth/google/callback`;
  const state = crypto.randomBytes(16).toString("hex");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("access_type", "online");
  res.redirect(url.toString());
});

router.get("/auth/oauth/google/callback", async (req, res): Promise<void> => {
  const { code, error } = req.query as Record<string, string>;
  const baseUrl = getBaseUrl(req);
  if (error || !code) {
    res.redirect(`${baseUrl}/login?error=oauth_cancelled`);
    return;
  }
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID!;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
    const redirectUri = `${baseUrl}/api/auth/oauth/google/callback`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token from Google");

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const gu = await userInfoRes.json() as any;
    const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "";
    const ua = (req.headers["user-agent"] || "").slice(0, 255);
    const jwt = await findOrCreateOAuthUser("google", gu.sub, gu.email, gu.name || gu.email?.split("@")[0], gu.picture || null, ip, ua);
    res.redirect(`${baseUrl}/oauth-callback?token=${jwt}`);
  } catch (e) {
    console.error("Google OAuth error:", e);
    const baseUrl = getBaseUrl(req);
    res.redirect(`${baseUrl}/login?error=oauth_failed`);
  }
});

// ─── Microsoft OAuth ─────────────────────────────────────────────────────────

router.get("/auth/oauth/microsoft/redirect", (req, res) => {
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  if (!clientId) {
    const base = getBaseUrl(req);
    res.redirect(`${base}/login?error=microsoft_not_configured`);
    return;
  }
  const baseUrl = getBaseUrl(req);
  const redirectUri = `${baseUrl}/api/auth/oauth/microsoft/callback`;
  const url = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile User.Read");
  url.searchParams.set("response_mode", "query");
  res.redirect(url.toString());
});

router.get("/auth/oauth/microsoft/callback", async (req, res): Promise<void> => {
  const { code, error } = req.query as Record<string, string>;
  const baseUrl = getBaseUrl(req);
  if (error || !code) {
    res.redirect(`${baseUrl}/login?error=oauth_cancelled`);
    return;
  }
  try {
    const clientId = process.env.MICROSOFT_CLIENT_ID!;
    const clientSecret = process.env.MICROSOFT_CLIENT_SECRET!;
    const redirectUri = `${baseUrl}/api/auth/oauth/microsoft/callback`;

    const tokenRes = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code", scope: "openid email profile User.Read" }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token from Microsoft");

    const userInfoRes = await fetch("https://graph.microsoft.com/v1.0/me", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const mu = await userInfoRes.json() as any;
    const email = mu.mail || mu.userPrincipalName;
    const name = mu.displayName || email?.split("@")[0] || "User";
    const ip2 = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "";
    const ua2 = (req.headers["user-agent"] || "").slice(0, 255);
    const jwt = await findOrCreateOAuthUser("microsoft", mu.id, email, name, null, ip2, ua2);
    res.redirect(`${baseUrl}/oauth-callback?token=${jwt}`);
  } catch (e) {
    console.error("Microsoft OAuth error:", e);
    const baseUrl = getBaseUrl(req);
    res.redirect(`${baseUrl}/login?error=oauth_failed`);
  }
});

// ─── Apple OAuth ─────────────────────────────────────────────────────────────

router.get("/auth/oauth/apple/redirect", (req, res) => {
  const clientId = process.env.APPLE_SERVICE_ID;
  if (!clientId) {
    const base = getBaseUrl(req);
    res.redirect(`${base}/login?error=apple_not_configured`);
    return;
  }
  const baseUrl = getBaseUrl(req);
  const redirectUri = `${baseUrl}/api/auth/oauth/apple/callback`;
  const url = new URL("https://appleid.apple.com/auth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code id_token");
  url.searchParams.set("response_mode", "form_post");
  url.searchParams.set("scope", "name email");
  res.redirect(url.toString());
});

router.post("/auth/oauth/apple/callback", async (req, res): Promise<void> => {
  const { code, id_token, user: userJson, error } = req.body;
  const baseUrl = getBaseUrl(req);
  if (error || !code) {
    res.redirect(`${baseUrl}/login?error=oauth_cancelled`);
    return;
  }
  try {
    const clientId = process.env.APPLE_SERVICE_ID!;
    const teamId = process.env.APPLE_TEAM_ID!;
    const keyId = process.env.APPLE_KEY_ID!;
    const privateKey = (process.env.APPLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
    const clientSecret = generateAppleClientSecret(clientId, teamId, keyId, privateKey);
    const redirectUri = `${baseUrl}/api/auth/oauth/apple/callback`;

    const tokenRes = await fetch("https://appleid.apple.com/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code" }),
    });
    const tokens = await tokenRes.json() as any;
    const rawIdToken = tokens.id_token || id_token;
    if (!rawIdToken) throw new Error("No id_token from Apple");

    const idPayload = JSON.parse(Buffer.from(rawIdToken.split(".")[1], "base64url").toString());
    const appleUserId = idPayload.sub;
    const email = idPayload.email;

    let name = email?.split("@")[0] || "User";
    if (userJson) {
      try {
        const userData = typeof userJson === "string" ? JSON.parse(userJson) : userJson;
        const fn = userData?.name?.firstName || "";
        const ln = userData?.name?.lastName || "";
        if (fn || ln) name = `${fn} ${ln}`.trim();
      } catch {}
    }

    const ip3 = (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() || req.ip || "";
    const ua3 = (req.headers["user-agent"] || "").slice(0, 255);
    const jwt = await findOrCreateOAuthUser("apple", appleUserId, email, name, null, ip3, ua3);
    res.redirect(`${baseUrl}/oauth-callback?token=${jwt}`);
  } catch (e) {
    console.error("Apple OAuth error:", e);
    const baseUrl = getBaseUrl(req);
    res.redirect(`${baseUrl}/login?error=oauth_failed`);
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function generateAppleClientSecret(clientId: string, teamId: string, keyId: string, privateKey: string): string {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: keyId })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ iss: teamId, iat: now, exp: now + 180, aud: "https://appleid.apple.com", sub: clientId })).toString("base64url");
  const signingInput = `${header}.${payload}`;
  const sign = crypto.createSign("SHA256");
  sign.update(signingInput);
  const sig = sign.sign({ key: privateKey, dsaEncoding: "ieee-p1363" }, "base64url");
  return `${signingInput}.${sig}`;
}

async function findOrCreateOAuthUser(
  provider: string,
  providerId: string,
  email: string,
  name: string,
  avatarUrl: string | null,
  ip = "",
  ua = ""
): Promise<string> {
  let [user] = await db.select().from(usersTable)
    .where(and(eq(usersTable.oauthProvider, provider), eq(usersTable.oauthId, providerId)));

  if (!user && email) {
    const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    if (existing) {
      [user] = await db.update(usersTable)
        .set({ oauthProvider: provider, oauthId: providerId, avatarUrl: avatarUrl || existing.avatarUrl })
        .where(eq(usersTable.id, existing.id))
        .returning();
    }
  }

  if (!user) {
    user = await createOAuthUserWithWallet(name, email, provider, providerId, avatarUrl);
  }

  setImmediate(async () => {
    try {
      const geo = ip ? await resolveGeoLocation(ip) : null;
      await db.update(usersTable).set({
        lastLoginAt: new Date(),
        lastLoginIp: ip || null,
        lastLoginDevice: ua || null,
        lastLoginLocation: geo?.display ?? null,
        loginCount: (user.loginCount ?? 0) + 1,
      }).where(eq(usersTable.id, user.id));
    } catch {}
  });

  return generateToken(user.id, user.role);
}

async function createOAuthUserWithWallet(
  name: string,
  email: string,
  oauthProvider: string,
  oauthId: string,
  avatarUrl: string | null
) {
  return await db.transaction(async (tx) => {
    const [user] = await tx.insert(usersTable).values({
      name,
      email,
      passwordHash: crypto.randomBytes(32).toString("hex"),
      oauthProvider,
      oauthId,
      avatarUrl,
    }).returning();

    await tx.insert(creditWalletsTable).values({
      userId: user.id,
      balance: 100,
      lifetimePurchased: 100,
      lifetimeUsed: 0,
    });

    const [freePlan] = await tx.select().from(subscriptionPlansTable).where(eq(subscriptionPlansTable.slug, "free"));
    if (freePlan) {
      await tx.insert(userSubscriptionsTable).values({
        userId: user.id,
        planId: freePlan.id,
        status: "active",
        autoRenew: false,
      });
    }
    return user;
  });
}

export default router;
