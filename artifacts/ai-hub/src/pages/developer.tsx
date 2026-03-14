import { useState } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Copy, RefreshCw, Plus, Code2, Cpu, ChevronRight, Check } from "lucide-react";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={handleCopy} className="text-black/30 hover:text-black transition-colors">
      {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

const AVAILABLE_MODELS = [
  { name: "GPT-4o", provider: "OpenAI", type: "テキスト", status: "利用可能" },
  { name: "Claude 3.7 Sonnet", provider: "Anthropic", type: "テキスト", status: "利用可能" },
  { name: "Gemini 2.5 Pro", provider: "Google", type: "テキスト", status: "利用可能" },
  { name: "DALL-E 3", provider: "OpenAI", type: "画像", status: "利用可能" },
  { name: "FLUX.1 Pro", provider: "Black Forest Labs", type: "画像", status: "利用可能" },
  { name: "Sora-2", provider: "OpenAI", type: "動画", status: "申請中" },
  { name: "ElevenLabs v3", provider: "ElevenLabs", type: "音声", status: "利用可能" },
];

export default function Developer() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [apiKey] = useState("sk-sinja-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx");
  const [showKey, setShowKey] = useState(false);
  const [requestModel, setRequestModel] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const displayKey = showKey ? apiKey : apiKey.slice(0, 12) + "••••••••••••••••••••••••••••••••";

  const handleRegenerate = () => {
    toast({ title: "APIキーを再発行しました", description: "以前のキーは無効になります" });
  };

  const handleModelRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestModel.trim()) return;
    setIsSubmitting(true);
    await new Promise((r) => setTimeout(r, 1000));
    setIsSubmitting(false);
    setRequestModel("");
    setRequestNote("");
    toast({ title: "申請を受け付けました", description: "審査後にご連絡いたします" });
  };

  return (
    <AppSidebarLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center gap-3 mb-2">
          <Code2 className="w-6 h-6 text-black" />
          <h1 className="text-2xl font-bold text-black">開発者</h1>
        </div>
        <p className="text-sm text-black/40 mb-10">APIキーの管理とモデル申請ができます。</p>

        <div className="space-y-10">
          {/* APIキー */}
          <section>
            <h2 className="text-base font-semibold text-black mb-5">APIキー</h2>
            <div className="rounded-2xl border border-black/8 p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1 flex items-center gap-3 bg-black/3 rounded-xl px-4 py-3 font-mono text-sm text-black/70 overflow-hidden">
                  <span className="flex-1 truncate">{displayKey}</span>
                  <CopyButton text={apiKey} />
                </div>
                <button
                  onClick={() => setShowKey((v) => !v)}
                  className="text-xs text-black/40 hover:text-black transition-colors flex-shrink-0 border border-black/12 rounded-lg px-3 py-2"
                >
                  {showKey ? "隠す" : "表示"}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <p className="text-xs text-black/40">作成日：2024年1月1日</p>
                  <p className="text-xs text-black/40 mt-0.5">最終使用：3日前</p>
                </div>
                <button
                  onClick={handleRegenerate}
                  className="flex items-center gap-1.5 text-sm text-black/50 hover:text-black transition-colors border border-black/12 rounded-xl px-4 py-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  再発行
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-black/8 p-5">
              <p className="text-sm font-medium text-black mb-3">クイックスタート</p>
              <div className="bg-black rounded-xl p-4 font-mono text-xs text-white/80 space-y-1 overflow-x-auto">
                <p><span className="text-white/40">curl</span> https://api.sinjapan.jp/v1/chat/completions \</p>
                <p>  -H <span className="text-green-400">"Authorization: Bearer {showKey ? apiKey : "sk-sinja-..."}"</span> \</p>
                <p>  -H <span className="text-green-400">"Content-Type: application/json"</span> \</p>
                <p>  -d <span className="text-yellow-400">'&#123;"model":"gpt-4o","messages":[&#123;"role":"user","content":"こんにちは"&#125;]&#125;'</span></p>
              </div>
            </div>
          </section>

          {/* 利用可能なモデル */}
          <section>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-semibold text-black">利用可能なモデル</h2>
              <span className="text-xs text-black/40">{AVAILABLE_MODELS.filter(m => m.status === "利用可能").length} / {AVAILABLE_MODELS.length} モデル</span>
            </div>
            <div className="rounded-2xl border border-black/8 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-black/6 bg-black/2">
                    <th className="text-left px-5 py-3 text-xs text-black/40 font-medium">モデル名</th>
                    <th className="text-left px-5 py-3 text-xs text-black/40 font-medium">プロバイダー</th>
                    <th className="text-left px-5 py-3 text-xs text-black/40 font-medium">タイプ</th>
                    <th className="text-left px-5 py-3 text-xs text-black/40 font-medium">ステータス</th>
                  </tr>
                </thead>
                <tbody>
                  {AVAILABLE_MODELS.map((m, i) => (
                    <tr key={i} className="border-b border-black/6 last:border-0">
                      <td className="px-5 py-3 font-medium text-black">{m.name}</td>
                      <td className="px-5 py-3 text-black/50">{m.provider}</td>
                      <td className="px-5 py-3">
                        <span className="text-xs bg-black/5 text-black/60 px-2 py-0.5 rounded-full">{m.type}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          m.status === "利用可能"
                            ? "bg-green-50 text-green-600"
                            : "bg-yellow-50 text-yellow-600"
                        }`}>
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* モデル申請 */}
          <section>
            <div className="flex items-center gap-2 mb-5">
              <Cpu className="w-4 h-4 text-black/40" />
              <h2 className="text-base font-semibold text-black">モデルを申請する</h2>
            </div>
            <div className="rounded-2xl border border-black/8 p-6">
              <p className="text-sm text-black/50 mb-5 leading-relaxed">
                追加したいAIモデルがあれば申請してください。審査後、利用可能になり次第ご連絡します。
              </p>
              <form onSubmit={handleModelRequest} className="space-y-3">
                <input
                  type="text"
                  placeholder="モデル名（例：Claude 4 Opus）"
                  value={requestModel}
                  onChange={(e) => setRequestModel(e.target.value)}
                  required
                  className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                />
                <textarea
                  placeholder="利用用途・備考（任意）"
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-black text-white text-sm px-5 py-2.5 rounded-xl hover:bg-black/80 transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    {isSubmitting ? "送信中..." : "申請する"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
