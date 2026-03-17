/**
 * Agent Tool Execution Engine
 * 
 * 各インテグレーションのツール定義と実行スタブ。
 * 実際の API 呼び出しは TODO コメントで示す。
 * OAuth/API Key トークンは userIntegration から取得する。
 */

export interface ToolDefinition {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, { type: string; description: string; enum?: string[] }>;
      required: string[];
    };
  };
}

export interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface ToolResult {
  tool_call_id: string;
  content: string;
}

// ── ツール定義カタログ ──────────────────────────────────────────────────

export const TOOL_CATALOG: Record<string, ToolDefinition> = {
  // Google Gmail
  gmail_send: {
    type: "function",
    function: {
      name: "gmail_send",
      description: "Gmail でメールを送信する",
      parameters: {
        type: "object",
        properties: {
          to:      { type: "string",  description: "送信先メールアドレス" },
          subject: { type: "string",  description: "件名" },
          body:    { type: "string",  description: "本文（プレーンテキスト）" },
        },
        required: ["to", "subject", "body"],
      },
    },
  },
  // Google Calendar
  calendar_create_event: {
    type: "function",
    function: {
      name: "calendar_create_event",
      description: "Google カレンダーにイベントを作成する",
      parameters: {
        type: "object",
        properties: {
          title:    { type: "string", description: "イベントタイトル" },
          start:    { type: "string", description: "開始日時 (ISO 8601)" },
          end:      { type: "string", description: "終了日時 (ISO 8601)" },
          location: { type: "string", description: "場所（省略可）" },
        },
        required: ["title", "start", "end"],
      },
    },
  },
  // GitHub
  github_create_issue: {
    type: "function",
    function: {
      name: "github_create_issue",
      description: "GitHub にIssue を作成する",
      parameters: {
        type: "object",
        properties: {
          owner: { type: "string", description: "リポジトリオーナー名" },
          repo:  { type: "string", description: "リポジトリ名" },
          title: { type: "string", description: "Issue タイトル" },
          body:  { type: "string", description: "Issue 本文（Markdown）" },
        },
        required: ["owner", "repo", "title"],
      },
    },
  },
  github_list_issues: {
    type: "function",
    function: {
      name: "github_list_issues",
      description: "GitHub リポジトリの Issue 一覧を取得する",
      parameters: {
        type: "object",
        properties: {
          owner: { type: "string", description: "リポジトリオーナー名" },
          repo:  { type: "string", description: "リポジトリ名" },
          state: { type: "string", description: "状態フィルター", enum: ["open","closed","all"] },
        },
        required: ["owner", "repo"],
      },
    },
  },
  // Slack
  slack_send_message: {
    type: "function",
    function: {
      name: "slack_send_message",
      description: "Slack チャンネルにメッセージを送信する",
      parameters: {
        type: "object",
        properties: {
          channel: { type: "string", description: "チャンネル名または ID (例: #general)" },
          text:    { type: "string", description: "送信するメッセージ" },
        },
        required: ["channel", "text"],
      },
    },
  },
  // Notion
  notion_create_page: {
    type: "function",
    function: {
      name: "notion_create_page",
      description: "Notion にページを作成する",
      parameters: {
        type: "object",
        properties: {
          parent_id: { type: "string", description: "親ページまたはデータベース ID" },
          title:     { type: "string", description: "ページタイトル" },
          content:   { type: "string", description: "ページ本文（Markdown）" },
        },
        required: ["parent_id", "title"],
      },
    },
  },
  // Web Search (統合なしで使える汎用ツール)
  web_search: {
    type: "function",
    function: {
      name: "web_search",
      description: "ウェブ検索を実行して最新情報を取得する",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "検索クエリ" },
        },
        required: ["query"],
      },
    },
  },
};

// ── ツール実行 ──────────────────────────────────────────────────────────

export async function executeTool(
  toolName: string,
  args: Record<string, any>,
  userTokens: Record<string, string | null>  // integration slug -> access token
): Promise<string> {
  try {
    switch (toolName) {
      case "gmail_send": {
        const token = userTokens["google"];
        if (!token) return JSON.stringify({ error: "Google アカウントが接続されていません。エージェントページから接続してください。" });
        // TODO: 実際の Gmail API 呼び出し
        // const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        //   method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        //   body: JSON.stringify({ raw: base64Email })
        // });
        return JSON.stringify({ success: true, message: `${args.to} へのメール「${args.subject}」の送信リクエストを受け付けました（スタブ）。` });
      }

      case "calendar_create_event": {
        const token = userTokens["google"];
        if (!token) return JSON.stringify({ error: "Google アカウントが接続されていません。" });
        // TODO: Google Calendar API
        return JSON.stringify({ success: true, event: { title: args.title, start: args.start, end: args.end, id: "stub_event_" + Date.now() } });
      }

      case "github_create_issue": {
        const token = userTokens["github"];
        if (!token) return JSON.stringify({ error: "GitHub が接続されていません。" });
        // TODO: Real GitHub API
        // const res = await fetch(`https://api.github.com/repos/${args.owner}/${args.repo}/issues`, {
        //   method: "POST", headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
        //   body: JSON.stringify({ title: args.title, body: args.body || "" })
        // });
        // const data = await res.json();
        // return JSON.stringify({ number: data.number, url: data.html_url });
        return JSON.stringify({ success: true, issue: { number: 999, url: `https://github.com/${args.owner}/${args.repo}/issues/999`, title: args.title } });
      }

      case "github_list_issues": {
        const token = userTokens["github"];
        if (!token) return JSON.stringify({ error: "GitHub が接続されていません。" });
        if (token !== "STUB" && token.length > 10) {
          try {
            const res = await fetch(`https://api.github.com/repos/${args.owner}/${args.repo}/issues?state=${args.state || "open"}`, {
              headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
            });
            const data = await res.json() as any[];
            return JSON.stringify(data.slice(0, 5).map((i: any) => ({ number: i.number, title: i.title, state: i.state, url: i.html_url })));
          } catch {}
        }
        return JSON.stringify([{ number: 1, title: "Example Issue", state: "open", url: `https://github.com/${args.owner}/${args.repo}/issues/1` }]);
      }

      case "slack_send_message": {
        const token = userTokens["slack"];
        if (!token) return JSON.stringify({ error: "Slack が接続されていません。" });
        // TODO: Slack Web API
        // await fetch("https://slack.com/api/chat.postMessage", {
        //   method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        //   body: JSON.stringify({ channel: args.channel, text: args.text })
        // });
        return JSON.stringify({ success: true, message: `${args.channel} に「${args.text.slice(0, 50)}...」を送信しました（スタブ）。` });
      }

      case "notion_create_page": {
        const token = userTokens["notion"];
        if (!token) return JSON.stringify({ error: "Notion が接続されていません。" });
        // TODO: Notion API
        return JSON.stringify({ success: true, page: { id: "stub_page_" + Date.now(), title: args.title, url: "https://notion.so/stub" } });
      }

      case "web_search": {
        // TODO: Real web search integration
        return JSON.stringify({ results: [
          { title: `「${args.query}」の検索結果（スタブ）`, url: "https://example.com", snippet: "スタブ検索結果です。本番では実際の検索 API を使用します。" }
        ]});
      }

      default:
        return JSON.stringify({ error: `未知のツール: ${toolName}` });
    }
  } catch (err: any) {
    return JSON.stringify({ error: `ツール実行エラー: ${err.message}` });
  }
}
