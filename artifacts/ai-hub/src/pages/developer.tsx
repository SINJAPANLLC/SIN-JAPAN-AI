import { useState, useEffect } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Copy, Trash2, Plus, Check, Eye, EyeOff, Loader2, ChevronDown, ChevronUp } from "lucide-react";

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

interface ModelRequest {
  id: number;
  requestType: "new_model" | "model_provider" | "app_provider";
  modelName: string;
  providerName: string | null;
  useCase: string | null;
  usageType: "personal" | "commercial" | null;
  estimatedMonthlyRequests: string | null;
  appUrl: string | null;
  apiEndpoint: string | null;
  providerCostInfo: string | null;
  status: "pending" | "approved" | "rejected";
  adminNote: string | null;
  createdAt: string;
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

  const [modelRequests, setModelRequests] = useState<ModelRequest[]>([]);
  const [showModelForm, setShowModelForm] = useState(false);
  const [modelForm, setModelForm] = useState({ requestType: "new_model", modelName: "", providerName: "", usageType: "", estimatedMonthlyRequests: "", useCase: "", appUrl: "", apiEndpoint: "", externalApiKey: "", providerCostInfo: "", modelIconBase64: "" });
  const [submittingModel, setSubmittingModel] = useState(false);
  const [showModelHistory, setShowModelHistory] = useState(false);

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

  async function fetchModelRequests() {
    try {
      const r = await fetch(`${API_BASE}/dev/model-requests`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.ok) setModelRequests(await r.json());
    } catch {}
  }

  useEffect(() => { fetchKeys(); fetchModelRequests(); }, []);

  async function handleModelRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!modelForm.modelName.trim()) return;
    setSubmittingModel(true);
    try {
      const r = await fetch(`${API_BASE}/dev/model-requests`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(modelForm),
      });
      if (!r.ok) {
        const err = await r.json();
        toast({ title: err.error || "申請に失敗しました", variant: "destructive" });
        return;
      }
      toast({ title: "モデル申請を受け付けました", description: "審査後にご連絡します" });
      setModelForm({ requestType: "new_model", modelName: "", providerName: "", usageType: "", estimatedMonthlyRequests: "", useCase: "", appUrl: "", apiEndpoint: "", externalApiKey: "", providerCostInfo: "", modelIconBase64: "" });
      setShowModelForm(false);
      setShowModelHistory(true);
      await fetchModelRequests();
    } finally {
      setSubmittingModel(false);
    }
  }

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

          {/* モデル申請 */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-black/40 uppercase tracking-widest">モデル申請</p>
              <button
                onClick={() => setShowModelForm(v => !v)}
                className="flex items-center gap-1.5 text-xs font-medium text-black border border-black/15 rounded-xl px-3 py-1.5 hover:bg-black/4 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                申請する
              </button>
            </div>

            <p className="text-sm text-black/50 mb-4">
              利用したいモデル・アプリの追加申請、または自分が開発したモデルやアプリをSIN JAPAN AIで販売する申請ができます。
            </p>

            {showModelForm && (
              <form onSubmit={handleModelRequest} className="rounded-2xl border border-black/8 p-5 mb-4 space-y-4">
                {/* 申請タイプ選択 */}
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: "new_model", label: "モデル追加を希望", sub: "既存サービスのモデルを追加してほしい" },
                    { value: "model_provider", label: "自分のモデルを提供", sub: "開発したモデルをSIN JAPAN AIで販売" },
                    { value: "app_provider", label: "自分のアプリを提供", sub: "開発したアプリをSIN JAPAN AIに掲載" },
                  ] as const).map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setModelForm(f => ({ ...f, requestType: opt.value }))}
                      className={`flex flex-col items-start px-3 py-3 rounded-xl border text-left transition-colors ${
                        modelForm.requestType === opt.value
                          ? "border-black bg-black text-white"
                          : "border-black/12 text-black hover:border-black/30"
                      }`}
                    >
                      <span className="text-xs font-semibold">{opt.label}</span>
                      <span className={`text-xs mt-0.5 leading-snug ${modelForm.requestType === opt.value ? "text-white/55" : "text-black/35"}`}>
                        {opt.sub}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  {/* 共通：名前 */}
                  <div>
                    <label className="block text-xs text-black/40 mb-1.5">
                      {modelForm.requestType === "app_provider" ? "アプリ名" : "モデル名"} <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder={
                        modelForm.requestType === "model_provider" ? "例: MyModel-v2, FinanceGPT..." :
                        modelForm.requestType === "app_provider" ? "例: PDF Summarizer, Voice Translator..." :
                        "例: Claude 4 Opus, GPT-5..."
                      }
                      value={modelForm.modelName}
                      onChange={e => setModelForm(f => ({ ...f, modelName: e.target.value }))}
                      required
                      className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                    />
                  </div>

                  {/* パターン1：モデル追加希望 */}
                  {modelForm.requestType === "new_model" && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-black/40 mb-1.5">プロバイダー</label>
                          <input
                            type="text"
                            placeholder="例: Anthropic, Meta..."
                            value={modelForm.providerName}
                            onChange={e => setModelForm(f => ({ ...f, providerName: e.target.value }))}
                            className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-black/40 mb-1.5">利用種別 <span className="text-red-400">*</span></label>
                          <select
                            value={modelForm.usageType}
                            onChange={e => setModelForm(f => ({ ...f, usageType: e.target.value }))}
                            required
                            className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors bg-white text-black/70"
                          >
                            <option value="">選択...</option>
                            <option value="personal">個人利用</option>
                            <option value="commercial">商用利用</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">想定月間リクエスト数 <span className="text-red-400">*</span></label>
                        <select
                          value={modelForm.estimatedMonthlyRequests}
                          onChange={e => setModelForm(f => ({ ...f, estimatedMonthlyRequests: e.target.value }))}
                          required
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors bg-white text-black/70"
                        >
                          <option value="">選択...</option>
                          <option value="~1,000">〜1,000回/月</option>
                          <option value="1,000~10,000">1,000〜10,000回/月</option>
                          <option value="10,000~100,000">10,000〜100,000回/月</option>
                          <option value="100,000+">100,000回以上/月</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">利用用途</label>
                        <textarea
                          placeholder="どんなアプリ・サービスで使いたいか..."
                          value={modelForm.useCase}
                          onChange={e => setModelForm(f => ({ ...f, useCase: e.target.value }))}
                          rows={2}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 resize-none"
                        />
                      </div>
                    </>
                  )}

                  {/* パターン2：モデル提供者 */}
                  {modelForm.requestType === "model_provider" && (
                    <>
                      <div className="rounded-xl bg-black/3 px-4 py-3 text-xs text-black/50 space-y-1">
                        <p className="font-medium text-black/60">提供の流れ</p>
                        <p>あなたのモデルAPIをSIN JAPAN AIに接続 → SIN JAPAN AIがユーザーに販売 → 利用量に応じてお支払い</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">開発者・会社名</label>
                        <input
                          type="text"
                          placeholder="例: Your Company Inc."
                          value={modelForm.providerName}
                          onChange={e => setModelForm(f => ({ ...f, providerName: e.target.value }))}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">APIエンドポイント <span className="text-red-400">*</span></label>
                        <input
                          type="url"
                          placeholder="https://api.yourmodel.com/v1/chat/completions"
                          value={modelForm.apiEndpoint}
                          onChange={e => setModelForm(f => ({ ...f, apiEndpoint: e.target.value }))}
                          required
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 font-mono text-xs"
                        />
                        <p className="text-xs text-black/30 mt-1">OpenAI互換フォーマット推奨</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">APIキー <span className="text-red-400">*</span></label>
                        <input
                          type="password"
                          placeholder="SIN JAPAN AIがあなたのAPIを呼び出す際に使用するキー"
                          value={modelForm.externalApiKey}
                          onChange={e => setModelForm(f => ({ ...f, externalApiKey: e.target.value }))}
                          required
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 font-mono"
                        />
                        <p className="text-xs text-black/30 mt-1">安全に暗号化して保存します</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">希望APIコスト（円換算・1リクエストあたり） <span className="text-red-400">*</span></label>
                        <div className="flex gap-2 items-center">
                          <span className="text-sm text-black/40 pl-1">¥</span>
                          <input
                            type="text"
                            placeholder="例: 0.3円/1Kトークン、1円/リクエスト など"
                            value={modelForm.providerCostInfo}
                            onChange={e => setModelForm(f => ({ ...f, providerCostInfo: e.target.value }))}
                            required
                            className="flex-1 rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                          />
                        </div>
                        <p className="text-xs text-black/30 mt-1">SIN JAPAN AIからお支払いする金額の目安（円換算で記入ください）</p>
                      </div>

                    </>
                  )}

                  {/* パターン3：アプリ提供者 */}
                  {modelForm.requestType === "app_provider" && (
                    <>
                      <div className="rounded-xl bg-black/3 px-4 py-3 text-xs text-black/50 space-y-1">
                        <p className="font-medium text-black/60">提供の流れ</p>
                        <p>あなたのアプリをSIN JAPAN AIに掲載 → SIN JAPAN AIがユーザーに紹介・販売 → 利用量に応じてお支払い</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">開発者・会社名</label>
                        <input
                          type="text"
                          placeholder="例: Your Company Inc."
                          value={modelForm.providerName}
                          onChange={e => setModelForm(f => ({ ...f, providerName: e.target.value }))}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">アプリURL（UIがある場合）</label>
                        <input
                          type="url"
                          placeholder="https://your-app.com"
                          value={modelForm.appUrl}
                          onChange={e => setModelForm(f => ({ ...f, appUrl: e.target.value }))}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 font-mono text-xs"
                        />
                        <p className="text-xs text-black/30 mt-1">iframe埋め込みまたはリンクとして掲載します</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">APIエンドポイント（APIがある場合）</label>
                        <input
                          type="url"
                          placeholder="https://api.your-app.com/v1/..."
                          value={modelForm.apiEndpoint}
                          onChange={e => setModelForm(f => ({ ...f, apiEndpoint: e.target.value }))}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">APIキー（APIがある場合）</label>
                        <input
                          type="password"
                          placeholder="SIN JAPAN AIがAPIを呼び出す際に使用するキー"
                          value={modelForm.externalApiKey}
                          onChange={e => setModelForm(f => ({ ...f, externalApiKey: e.target.value }))}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 font-mono"
                        />
                        <p className="text-xs text-black/30 mt-1">安全に暗号化して保存します</p>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">希望コスト（円換算・任意）</label>
                        <div className="flex gap-2 items-center">
                          <span className="text-sm text-black/40 pl-1">¥</span>
                          <input
                            type="text"
                            placeholder="例: 1円/リクエスト、月額固定500円 など"
                            value={modelForm.providerCostInfo}
                            onChange={e => setModelForm(f => ({ ...f, providerCostInfo: e.target.value }))}
                            className="flex-1 rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
                          />
                        </div>
                        <p className="text-xs text-black/30 mt-1">未定の場合は相談欄に記入ください</p>
                      </div>
                    </>
                  )}

                  {/* 共通：アイコン・説明（提供者タイプのみ） */}
                  {(modelForm.requestType === "model_provider" || modelForm.requestType === "app_provider") && (
                    <>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">アイコン（任意）</label>
                        <div className="flex items-center gap-3">
                          {modelForm.modelIconBase64 ? (
                            <div className="relative">
                              <img
                                src={modelForm.modelIconBase64}
                                alt="アイコン"
                                className="w-14 h-14 rounded-xl object-cover border border-black/10"
                              />
                              <button
                                type="button"
                                onClick={() => setModelForm(f => ({ ...f, modelIconBase64: "" }))}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-black text-white rounded-full text-xs flex items-center justify-center hover:bg-black/70"
                              >
                                ×
                              </button>
                            </div>
                          ) : (
                            <label className="w-14 h-14 rounded-xl border-2 border-dashed border-black/15 flex flex-col items-center justify-center cursor-pointer hover:border-black/30 transition-colors group">
                              <span className="text-black/25 text-xs group-hover:text-black/40">
                                <svg className="w-5 h-5 mx-auto mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                画像
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={e => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  if (file.size > 512 * 1024) {
                                    alert("画像は512KB以下にしてください");
                                    return;
                                  }
                                  const reader = new FileReader();
                                  reader.onload = ev => {
                                    setModelForm(f => ({ ...f, modelIconBase64: ev.target?.result as string }));
                                  };
                                  reader.readAsDataURL(file);
                                }}
                              />
                            </label>
                          )}
                          <div className="text-xs text-black/35 space-y-0.5">
                            <p>PNG / JPG / SVG</p>
                            <p>推奨: 64×64px 以上</p>
                            <p>最大: 512KB</p>
                          </div>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-black/40 mb-1.5">
                          {modelForm.requestType === "app_provider" ? "アプリの説明・特徴" : "モデルの説明・特徴"}
                        </label>
                        <textarea
                          placeholder={modelForm.requestType === "app_provider" ? "アプリの機能、対象ユーザー、特徴など..." : "モデルの得意分野、対応言語、精度など..."}
                          value={modelForm.useCase}
                          onChange={e => setModelForm(f => ({ ...f, useCase: e.target.value }))}
                          rows={3}
                          className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 resize-none"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowModelForm(false)}
                    className="px-4 py-2 text-sm text-black/40 hover:text-black transition-colors"
                  >
                    キャンセル
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submittingModel ||
                      !modelForm.modelName.trim() ||
                      (modelForm.requestType === "new_model" && (!modelForm.usageType || !modelForm.estimatedMonthlyRequests)) ||
                      (modelForm.requestType === "model_provider" && (!modelForm.apiEndpoint.trim() || !modelForm.externalApiKey.trim() || !modelForm.providerCostInfo.trim()))
                    }
                    className="flex items-center gap-1.5 bg-black text-white text-sm px-4 py-2 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors"
                  >
                    {submittingModel && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    申請する
                  </button>
                </div>
              </form>
            )}

            {modelRequests.length > 0 && (
              <button
                onClick={() => setShowModelHistory(v => !v)}
                className="w-full flex items-center justify-between py-2 text-xs font-medium text-black/35 hover:text-black/60 transition-colors"
              >
                <span>申請履歴 ({modelRequests.length}件)</span>
                {showModelHistory ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            )}

            {showModelHistory && modelRequests.length > 0 && (
              <div className="mt-2 space-y-2">
                {modelRequests.map(req => (
                  <div key={req.id} className="flex items-start gap-3 px-4 py-3 border border-black/6 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-sm font-medium text-black">{req.modelName}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                          req.requestType === "model_provider"
                            ? "bg-blue-50 text-blue-500"
                            : "bg-black/5 text-black/40"
                        }`}>
                          {req.requestType === "model_provider" ? "モデル提供" : "追加申請"}
                        </span>
                      </div>
                      {req.providerName && <p className="text-xs text-black/40">{req.providerName}</p>}
                      {req.adminNote && (
                        <p className="text-xs text-black/50 mt-1 bg-black/3 rounded-lg px-2 py-1">{req.adminNote}</p>
                      )}
                    </div>
                    <span className={`flex-shrink-0 text-xs px-2 py-0.5 rounded-full ${
                      req.status === "approved" ? "bg-green-50 text-green-600" :
                      req.status === "rejected" ? "bg-red-50 text-red-500" :
                      "bg-black/6 text-black/40"
                    }`}>
                      {req.status === "approved" ? "承認" : req.status === "rejected" ? "却下" : "審査中"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

        </div>
      </div>
    </AppSidebarLayout>
  );
}
