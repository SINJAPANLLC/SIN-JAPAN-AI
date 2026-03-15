import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Hash, Sparkles, Copy, Check, BookmarkPlus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const LS_KEY = "admin_sns_history_v1";

const PLATFORMS = ["X (Twitter)", "Instagram", "Facebook", "LinkedIn", "TikTok"];
const TONES = ["プロフェッショナル", "カジュアル", "フレンドリー", "ユーモラス", "緊急感"];

function useCopy(text: string) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return { copied, copy };
}

export default function AdminSns() {
  const { toast } = useToast();
  const [platform, setPlatform] = useState("X (Twitter)");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("プロフェッショナル");
  const [hashCount, setHashCount] = useState(5);
  const [charLimit, setCharLimit] = useState(280);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]"); } catch { return []; }
  });

  const generate = async () => {
    if (!topic.trim()) { toast({ title: "トピックを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/sns", {
        method: "POST",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ platform, topic, tone, hashtagCount: hashCount, charLimit }),
      });
      const data = await res.json();
      setResult(data);
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  const saveToHistory = () => {
    if (!result) return;
    const entry = { id: Date.now(), platform, topic, tone, result, createdAt: new Date().toISOString() };
    const next = [entry, ...history].slice(0, 20);
    setHistory(next); localStorage.setItem(LS_KEY, JSON.stringify(next));
    toast({ title: "ライブラリに保存しました" });
  };

  const deleteHistory = (id: number) => {
    const next = history.filter(h => h.id !== id);
    setHistory(next); localStorage.setItem(LS_KEY, JSON.stringify(next));
  };

  function CopyBtn({ text }: { text: string }) {
    const { copied, copy } = useCopy(text);
    return <button onClick={copy} className="text-black/30 hover:text-black transition-colors">{copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}</button>;
  }

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Hash className="w-5 h-5" /> SNS生成・管理</h1>
        <p className="text-black/40 text-sm mt-1">AIによるSNS投稿文・ハッシュタグの自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Form */}
        <div className="space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-black mb-4">生成設定</h3>

            {/* Platform */}
            <div className="mb-4">
              <label className="text-xs font-medium text-black/50 mb-2 block">プラットフォーム</label>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map(p => (
                  <button key={p} onClick={() => { setPlatform(p); setCharLimit(p.includes("X") ? 280 : p === "LinkedIn" ? 700 : 2200); }}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all ${platform === p ? "bg-black text-white border-black" : "border-black/15 text-black/50 hover:border-black/40"}`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic */}
            <div className="mb-4">
              <label className="text-xs font-medium text-black/50 mb-1 block">投稿トピック</label>
              <textarea value={topic} onChange={e => setTopic(e.target.value)} rows={3}
                placeholder="例: AI技術を活用したビジネス改革について、最新事例を交えて..."
                className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>

            {/* Tone */}
            <div className="mb-4">
              <label className="text-xs font-medium text-black/50 mb-2 block">トーン</label>
              <div className="flex flex-wrap gap-2">
                {TONES.map(t => (
                  <button key={t} onClick={() => setTone(t)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all ${tone === t ? "bg-black text-white border-black" : "border-black/15 text-black/50 hover:border-black/40"}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Settings */}
            <div className="grid grid-cols-2 gap-4 mb-5">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">ハッシュタグ数: {hashCount}</label>
                <input type="range" min={0} max={10} value={hashCount} onChange={e => setHashCount(Number(e.target.value))} className="w-full accent-black" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">文字数上限: {charLimit}</label>
                <input type="range" min={50} max={5000} step={50} value={charLimit} onChange={e => setCharLimit(Number(e.target.value))} className="w-full accent-black" />
              </div>
            </div>

            <button onClick={generate} disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
              <Sparkles className="w-4 h-4" /> {loading ? "生成中..." : "投稿文を生成"}
            </button>
          </div>
        </div>

        {/* Result */}
        <div className="space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-8 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">AIが投稿文を生成中...</p>
            </div>
          )}

          {result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-black">生成結果 — {platform}</h3>
                <div className="flex gap-2">
                  <button onClick={saveToHistory} className="flex items-center gap-1.5 text-xs text-black/50 hover:text-black border border-black/10 px-3 py-1.5 rounded-lg transition-colors">
                    <BookmarkPlus className="w-3.5 h-3.5" /> 保存
                  </button>
                  <CopyBtn text={`${result.post ?? ""}\n\n${(result.hashtags ?? []).join(" ")}`} />
                </div>
              </div>

              {/* Post */}
              <div className="bg-black/2 rounded-xl p-4 mb-4">
                <p className="text-sm text-black leading-relaxed whitespace-pre-wrap">{result.post}</p>
                <p className="mt-3 text-sm text-black/50 flex flex-wrap gap-1">
                  {(result.hashtags ?? []).map((h: string, i: number) => <span key={i} className="text-blue-600">{h}</span>)}
                </p>
                <p className="text-xs text-black/25 mt-2 text-right">{(result.post ?? "").length + (result.hashtags ?? []).join(" ").length} 文字</p>
              </div>

              {/* Engagement Tips */}
              {result.engagement_tips?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-black/40 mb-2">エンゲージメント向上のヒント</p>
                  <ul className="space-y-1">
                    {result.engagement_tips.map((tip: string, i: number) => (
                      <li key={i} className="text-xs text-black/60 flex gap-2"><span className="text-black font-bold">•</span>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* History */}
          {history.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-black mb-3">ライブラリ</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {history.map(h => (
                  <div key={h.id} className="flex items-start gap-2 p-3 bg-black/2 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-black/60 mb-0.5">{h.platform} — {h.tone}</p>
                      <p className="text-xs text-black truncate">{h.result.post?.slice(0, 80)}...</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => setResult(h.result)} className="text-xs text-black/40 hover:text-black px-2 py-1 rounded-lg border border-black/10">使う</button>
                      <button onClick={() => deleteHistory(h.id)} className="text-black/20 hover:text-red-400 p-1 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
