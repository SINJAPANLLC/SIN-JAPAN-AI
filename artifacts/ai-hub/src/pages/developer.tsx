import { useState, useEffect } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Copy, Trash2, Plus, Check, Eye, EyeOff, Loader2 } from "lucide-react";

const API_BASE = "/api";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="text-black/30 hover:text-black transition-colors"
      title="コピー"
    >
      {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

interface ApiKey {
  id: number;
  keyPrefix: string;
  name: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

interface NewKey extends ApiKey {
  rawKey: string;
}

export default function Developer() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [newKey, setNewKey] = useState<NewKey | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  async function fetchKeys() {
    setLoading(true);
    try {
      const r = await fetch(`${API_BASE}/dev/keys`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) setKeys(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchKeys(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const r = await fetch(`${API_BASE}/dev/keys`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName || "デフォルト" }),
      });
      if (!r.ok) {
        const err = await r.json();
        toast({ title: err.error || "作成に失敗しました", variant: "destructive" });
        return;
      }
      const created: NewKey = await r.json();
      setNewKey(created);
      setNewKeyName("");
      setShowCreateForm(false);
      setShowRaw(true);
      await fetchKeys();
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: number) {
    setDeletingId(id);
    try {
      const r = await fetch(`${API_BASE}/dev/keys/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) {
        setKeys(prev => prev.filter(k => k.id !== id));
        toast({ title: "APIキーを削除しました" });
      }
    } finally {
      setDeletingId(null);
    }
  }

  const baseUrl = typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.hostname}`
    : "https://api.sinjapanai.com";

  return (
    <AppSidebarLayout>
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="mb-10">
          <h1 className="text-2xl font-bold text-black mb-1.5">開発者</h1>
          <p className="text-sm text-black/40">APIキーを使って外部アプリからAIモデルを呼び出せます</p>
        </div>

        <div className="space-y-8">
          {/* 新しいキーの表示（発行直後のみ） */}
          {newKey && (
            <div className="rounded-2xl border border-black/15 p-5 bg-black/2">
              <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-3">
                APIキーが発行されました — 今だけ表示されます
              </p>
              <div className="flex items-center gap-2 bg-white border border-black/10 rounded-xl px-4 py-3 font-mono text-sm">
                <span className="flex-1 break-all text-black/80">
                  {showRaw ? newKey.rawKey : newKey.rawKey.slice(0, 16) + "•".repeat(40)}
                </span>
                <button onClick={() => setShowRaw(v => !v)} className="text-black/30 hover:text-black transition-colors flex-shrink-0">
                  {showRaw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <CopyButton text={newKey.rawKey} />
              </div>
              <p className="text-xs text-black/35 mt-2">
                このキーは再表示できません。安全な場所に保存してください。
              </p>
              <button
                onClick={() => setNewKey(null)}
                className="mt-3 text-xs text-black/40 hover:text-black transition-colors"
              >
                閉じる
              </button>
            </div>
          )}

          {/* APIキー一覧 */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-black/40 uppercase tracking-widest">APIキー</p>
              <button
                onClick={() => setShowCreateForm(v => !v)}
                className="flex items-center gap-1.5 text-xs font-medium text-black border border-black/15 rounded-xl px-3 py-1.5 hover:bg-black/4 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                新しいキー
              </button>
            </div>

            {showCreateForm && (
              <form onSubmit={handleCreate} className="mb-3 flex gap-2">
                <input
                  type="text"
                  placeholder="キー名（任意）"
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  className="flex-1 rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-1.5 bg-black text-white text-sm px-4 py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors"
                >
                  {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  発行
                </button>
              </form>
            )}

            {loading ? (
              <div className="py-8 text-center text-xs text-black/30">読み込み中...</div>
            ) : keys.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-black/8 rounded-2xl text-xs text-black/25">
                APIキーはまだありません
              </div>
            ) : (
              <div className="space-y-2">
                {keys.map(k => (
                  <div key={k.id} className="flex items-center gap-3 px-4 py-3 border border-black/8 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-black">{k.name}</p>
                      <p className="text-xs text-black/35 font-mono mt-0.5">{k.keyPrefix}</p>
                    </div>
                    <div className="text-right flex-shrink-0 text-xs text-black/30">
                      {k.lastUsedAt
                        ? `最終: ${new Date(k.lastUsedAt).toLocaleDateString("ja-JP")}`
                        : "未使用"}
                    </div>
                    <button
                      onClick={() => handleDelete(k.id)}
                      disabled={deletingId === k.id}
                      className="text-black/20 hover:text-red-400 transition-colors flex-shrink-0"
                    >
                      {deletingId === k.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Trash2 className="w-4 h-4" />
                      }
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* クイックスタート */}
          <section>
            <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">クイックスタート</p>
            <div className="rounded-2xl border border-black/8 overflow-hidden">
              <div className="px-5 py-3 border-b border-black/6 bg-black/2 flex items-center justify-between">
                <span className="text-xs font-medium text-black/50">curl — チャット</span>
              </div>
              <div className="bg-[#0d0d0d] p-4 font-mono text-xs text-white/70 space-y-0.5 overflow-x-auto relative">
                <CopyButton text={`curl ${baseUrl}/v1/chat/completions \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"model":"openai/gpt-4o-mini","messages":[{"role":"user","content":"こんにちは"}]}'`} />
                <p><span className="text-white/35">curl</span> {baseUrl}<span className="text-green-400">/v1/chat/completions</span> \</p>
                <p>  -H <span className="text-yellow-300">"Authorization: Bearer YOUR_API_KEY"</span> \</p>
                <p>  -H <span className="text-yellow-300">"Content-Type: application/json"</span> \</p>
                <p>  -d <span className="text-blue-300">'&#123;"model":"openai/gpt-4o-mini","messages":[&#123;"role":"user","content":"こんにちは"&#125;]&#125;'</span></p>
              </div>
            </div>
          </section>

          {/* エンドポイント一覧 */}
          <section>
            <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">エンドポイント</p>
            <div className="rounded-2xl border border-black/8 overflow-hidden">
              {[
                { method: "POST", path: "/v1/chat/completions", desc: "チャット補完（OpenAI互換）" },
                { method: "GET",  path: "/v1/models",           desc: "利用可能なモデル一覧" },
              ].map((ep, i, arr) => (
                <div key={ep.path} className={`flex items-center gap-4 px-5 py-3.5 ${i < arr.length - 1 ? "border-b border-black/6" : ""}`}>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded font-mono ${ep.method === "POST" ? "bg-blue-50 text-blue-600" : "bg-green-50 text-green-600"}`}>
                    {ep.method}
                  </span>
                  <code className="text-xs text-black/70 flex-1">{ep.path}</code>
                  <span className="text-xs text-black/35">{ep.desc}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-black/30 mt-3">
              ベースURL: <code className="font-mono">{baseUrl}</code>
            </p>
          </section>

          {/* クレジット課金の説明 */}
          <section>
            <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">課金について</p>
            <div className="rounded-2xl border border-black/8 px-5 py-4 space-y-2">
              {[
                "APIリクエストごとにモデルのクレジットコストが消費されます",
                "クレジット残高が不足すると 402 エラーが返ります",
                "消費履歴はクレジットページの取引履歴で確認できます",
              ].map((t, i) => (
                <p key={i} className="text-sm text-black/60 flex items-start gap-2">
                  <span className="text-black/20 mt-0.5 flex-shrink-0">•</span>
                  {t}
                </p>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
