import { db, integrationProvidersTable } from "@workspace/db";

async function main() {
  const providers = [
    { slug: "google",  name: "Google",  description: "Gmail・カレンダー・Driveなど", authType: "oauth" as const,   scopesJson: JSON.stringify(["gmail","calendar","drive"]), isActive: true },
    { slug: "github",  name: "GitHub",  description: "リポジトリ・Issue・PR操作",    authType: "api_key" as const, scopesJson: JSON.stringify(["repo","issues"]), isActive: true },
    { slug: "slack",   name: "Slack",   description: "メッセージ送信・チャンネル管理", authType: "oauth" as const,   scopesJson: JSON.stringify(["chat:write","channels:read"]), isActive: true },
    { slug: "notion",  name: "Notion",  description: "ページ・データベース操作",      authType: "api_key" as const, scopesJson: JSON.stringify(["pages","databases"]), isActive: true },
    { slug: "discord", name: "Discord", description: "Discordサーバーへの送信",      authType: "api_key" as const, scopesJson: JSON.stringify(["messages"]), isActive: true },
  ];
  for (const p of providers) {
    await db.insert(integrationProvidersTable).values(p)
      .onConflictDoUpdate({ target: integrationProvidersTable.slug, set: { name: p.name, description: p.description, isActive: true } });
    console.log("Upserted:", p.slug);
  }
  console.log("Done.");
  process.exit(0);
}

main().catch(e => { console.error(e); process.exit(1); });
