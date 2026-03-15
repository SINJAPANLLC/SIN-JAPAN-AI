import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Hash, Sparkles, Copy, Check, BookmarkPlus, Trash2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const LS_KEY = "admin_sns_history_v1";

const PLATFORMS = [
  { id: "x",         label: "X (Twitter)",  charLimit: 280 },
  { id: "instagram", label: "Instagram",    charLimit: 2200 },
  { id: "facebook",  label: "Facebook",     charLimit: 63206 },
  { id: "linkedin",  label: "LinkedIn",     charLimit: 3000 },
  { id: "tiktok",    label: "TikTok",       charLimit: 2200 },
];
const TONES = ["プロフェッショナル", "カジュアル", "フレンドリー", "ユーモラス", "緊急感"];

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
      {label ?? (copied ? "コピー済み" : "コピー")}
    </button>
  );
}

function XPreview({ post, hashtags }: { post: string; hashtags: string[] }) {
  const charCount = post.length + hashtags.join(" ").length + (hashtags.length ? 1 : 0);
  return (
    <div className="bg-white rounded-2xl border border-black/15 p-4 max-w-lg shadow-sm w-full">
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-full bg-black flex-shrink-0 flex items-center justify-center text-sm font-bold text-white">SJ</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <span className="font-bold text-sm text-black">SIN JAPAN AI</span>
            <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 22 22" fill="#1d9bf0"><path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"/></svg>
            <span className="text-sm text-black/40">@sinjapanai · 今</span>
          </div>
          <p className="text-sm text-black leading-relaxed mb-3 whitespace-pre-wrap">
            {post}{hashtags.length > 0 && " "}{hashtags.map((h, i) => <span key={i} className="text-[#1d9bf0]">{h}{i < hashtags.length - 1 ? " " : ""}</span>)}
          </p>
          <div className="flex items-center justify-between text-black/30 text-xs">
            <button className="flex items-center gap-1 hover:text-[#1d9bf0] p-1.5 rounded-full hover:bg-[#1d9bf0]/10 transition-colors">💬 <span>0</span></button>
            <button className="flex items-center gap-1 hover:text-green-500 p-1.5 rounded-full hover:bg-green-500/10 transition-colors">🔄 <span>0</span></button>
            <button className="flex items-center gap-1 hover:text-pink-500 p-1.5 rounded-full hover:bg-pink-500/10 transition-colors">🤍 <span>0</span></button>
            <button className="flex items-center gap-1 hover:text-[#1d9bf0] p-1.5 rounded-full hover:bg-[#1d9bf0]/10 transition-colors">📊 <span>0</span></button>
          </div>
          <p className="text-[10px] text-black/20 mt-1.5 text-right">{charCount} / 280 文字</p>
        </div>
      </div>
    </div>
  );
}

function InstagramPreview({ post, hashtags }: { post: string; hashtags: string[] }) {
  return (
    <div className="bg-white rounded-2xl border border-black/15 max-w-sm overflow-hidden shadow-sm w-full">
      <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-black/6">
        <div className="w-8 h-8 rounded-full p-0.5 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600">
          <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-white text-xs font-bold">SJ</div>
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-black">sinjapanai</p>
          <p className="text-[10px] text-black/40">SIN JAPAN AI LLC</p>
        </div>
        <button className="text-xs font-semibold text-[#0095f6]">フォロー</button>
        <span className="text-black/30 text-lg">···</span>
      </div>
      <div className="aspect-square bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center relative">
        <div className="text-center px-6">
          <p className="text-white/40 text-[10px] font-bold tracking-widest mb-3 uppercase">SIN JAPAN AI</p>
          <p className="text-white text-base font-bold leading-snug text-center">{post.slice(0, 60)}{post.length > 60 ? "..." : ""}</p>
          <p className="text-white/50 text-xs mt-3">{hashtags.slice(0, 3).join(" ")}</p>
        </div>
        <div className="absolute bottom-3 right-3 flex gap-1.5">
          {[0,1,2].map(i => <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === 0 ? "bg-white" : "bg-white/40"}`} />)}
        </div>
      </div>
      <div className="px-3 py-2.5">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <span className="text-2xl cursor-pointer">🤍</span>
            <span className="text-2xl cursor-pointer">💬</span>
            <span className="text-2xl cursor-pointer">📤</span>
          </div>
          <span className="text-2xl cursor-pointer">🔖</span>
        </div>
        <p className="text-xs font-semibold text-black mb-1">いいね 0件</p>
        <p className="text-xs text-black leading-relaxed line-clamp-3">
          <span className="font-semibold">sinjapanai</span>{" "}
          {post.slice(0, 100)}{post.length > 100 ? "..." : ""}
          {hashtags.length > 0 && <span className="text-[#00376b]"> {hashtags.join(" ")}</span>}
        </p>
        <p className="text-[10px] text-black/30 mt-1.5">今</p>
      </div>
    </div>
  );
}

function FacebookPreview({ post, hashtags }: { post: string; hashtags: string[] }) {
  return (
    <div className="bg-white rounded-2xl border border-black/15 max-w-lg overflow-hidden shadow-sm w-full">
      <div className="px-4 py-3 flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-full bg-[#1877f2] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">SJ</div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-black">SIN JAPAN AI</p>
          <div className="flex items-center gap-1 text-[11px] text-black/40">
            <span>今</span><span>·</span><span title="公開">🌐</span>
          </div>
        </div>
        <button className="text-xs text-[#1877f2] font-semibold bg-[#e7f3ff] px-3 py-1.5 rounded-lg">+ フォロー</button>
        <span className="text-black/30 text-lg">···</span>
      </div>
      <div className="px-4 pb-3">
        <p className="text-sm text-black leading-relaxed whitespace-pre-wrap">
          {post}{hashtags.length > 0 && <span className="text-[#1877f2]"> {hashtags.join(" ")}</span>}
        </p>
      </div>
      <div className="px-4 py-2 border-t border-black/6">
        <div className="flex items-center justify-between text-xs text-black/40 mb-2">
          <span>👍❤️😆 0</span><span>コメント 0件 · シェア 0件</span>
        </div>
        <div className="flex items-center justify-around border-t border-black/6 pt-2">
          {["👍 いいね！", "💬 コメント", "↗ シェア"].map(b => (
            <button key={b} className="flex items-center gap-1.5 text-xs font-semibold text-black/50 hover:bg-black/5 px-4 py-1.5 rounded-lg transition-colors">{b}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function LinkedInPreview({ post, hashtags }: { post: string; hashtags: string[] }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = post.length > 200;
  const displayText = (!isLong || expanded) ? post : post.slice(0, 200) + "...";
  return (
    <div className="bg-white rounded-2xl border border-black/15 max-w-lg overflow-hidden shadow-sm w-full">
      <div className="px-4 py-3 flex items-start gap-2.5">
        <div className="w-12 h-12 rounded-xl bg-[#0a66c2] flex items-center justify-center text-white font-bold text-base flex-shrink-0">SJ</div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-black leading-tight">SIN JAPAN AI</p>
          <p className="text-[11px] text-black/50 leading-tight">AI Technology · SIN JAPAN AI LLC</p>
          <p className="text-[11px] text-black/35">今 · 🌐</p>
        </div>
        <button className="text-xs text-[#0a66c2] font-semibold border border-[#0a66c2] px-3 py-1 rounded-full mt-1 hover:bg-[#0a66c2]/5 transition-colors">+ フォロー</button>
      </div>
      <div className="px-4 pb-3">
        <p className="text-sm text-black leading-relaxed whitespace-pre-wrap">
          {displayText}
          {hashtags.length > 0 && <span className="text-[#0a66c2]"> {hashtags.join(" ")}</span>}
        </p>
        {isLong && (
          <button onClick={() => setExpanded(!expanded)} className="text-xs font-semibold text-black/50 hover:text-black mt-1 transition-colors">
            {expanded ? "折りたたむ" : "続きを読む"}
          </button>
        )}
      </div>
      <div className="px-4 py-2 border-t border-black/6">
        <div className="flex items-center gap-1 text-[10px] text-black/35 mb-2">👍❤️💡 0件 · コメント 0件</div>
        <div className="flex items-center gap-0.5 text-xs text-black/50 overflow-x-auto">
          {["👍 いいね", "🙌 称賛", "💡 勉強になる", "💬 コメント", "🔁 リポスト", "📤 送信"].map(b => (
            <button key={b} className="flex items-center gap-1 hover:bg-black/5 px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors">{b}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function TikTokPreview({ post, hashtags }: { post: string; hashtags: string[] }) {
  return (
    <div className="relative bg-black rounded-2xl overflow-hidden shadow-xl w-52" style={{ height: 380 }}>
      <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/90" />
      <div className="absolute top-0 left-0 right-0 flex justify-between items-center px-4 pt-5">
        <span className="text-white/70 text-xs">← 戻る</span>
        <div className="flex gap-4">
          <span className="text-white/60 text-xs">フォロー中</span>
          <span className="text-white text-xs font-semibold border-b-2 border-white pb-0.5">おすすめ</span>
        </div>
        <span className="text-white/70 text-xs">🔍</span>
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-16 h-16 rounded-full border-2 border-white/20 flex items-center justify-center">
          <div className="w-0 h-0 border-l-[18px] border-l-white/60 border-y-[11px] border-y-transparent ml-1" />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-3 flex items-end gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="w-6 h-6 rounded-full bg-white/20 border border-white/40 flex-shrink-0" />
            <span className="text-white text-xs font-semibold">@sinjapanai</span>
            <span className="text-white text-[10px] bg-[#fe2c55] px-1.5 py-0.5 rounded-sm font-semibold">フォロー</span>
          </div>
          <p className="text-white text-xs leading-relaxed mb-1">{post.slice(0, 80)}{post.length > 80 ? "..." : ""}</p>
          <p className="text-white/70 text-[11px] font-semibold">{hashtags.slice(0, 4).join(" ")}</p>
          <div className="flex items-center gap-1 mt-2">
            <span className="text-white text-[10px] opacity-50 truncate">🎵 オリジナルサウンド · SIN JAPAN AI</span>
          </div>
        </div>
        <div className="flex flex-col items-center gap-3 text-white flex-shrink-0">
          {[["❤️","0"],["💬","0"],["🔗","0"],["➤","0"]].map(([icon, count], i) => (
            <div key={i} className="flex flex-col items-center gap-0.5">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm">{icon}</div>
              <span className="text-[10px] opacity-70">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminSns() {
  const { toast } = useToast();
  const [platformId, setPlatformId] = useState("x");
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("プロフェッショナル");
  const [hashCount, setHashCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]"); } catch { return []; }
  });

  const platform = PLATFORMS.find(p => p.id === platformId) ?? PLATFORMS[0];

  const generate = async () => {
    if (!topic.trim()) { toast({ title: "トピックを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/sns", {
        method: "POST",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ platform: platform.label, topic, tone, hashtagCount: hashCount, charLimit: platform.charLimit }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  const saveToHistory = () => {
    if (!result) return;
    const entry = { id: Date.now(), platform: platform.label, platformId, topic, tone, result, createdAt: new Date().toISOString() };
    const next = [entry, ...history].slice(0, 20);
    setHistory(next); localStorage.setItem(LS_KEY, JSON.stringify(next));
    toast({ title: "ライブラリに保存しました" });
  };

  const fullText = result ? `${result.post ?? ""} ${(result.hashtags ?? []).join(" ")}`.trim() : "";

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Hash className="w-5 h-5 text-black/40" /> SNS生成・管理</h1>
        <p className="text-black/40 text-sm mt-1">AIによるSNS投稿文・ハッシュタグの自動生成とプラットフォーム別プレビュー</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-black mb-4">生成設定</h3>
            <div className="mb-4">
              <label className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-2 block">プラットフォーム</label>
              <div className="flex flex-wrap gap-1.5">
                {PLATFORMS.map(p => (
                  <button key={p.id} onClick={() => setPlatformId(p.id)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all ${platformId === p.id ? "bg-black text-white border-black" : "border-black/15 text-black/50 hover:border-black/40"}`}>
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-black/30 mt-1.5">上限: {platform.charLimit.toLocaleString()}文字</p>
            </div>
            <div className="mb-4">
              <label className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-1.5 block">投稿トピック</label>
              <textarea value={topic} onChange={e => setTopic(e.target.value)} rows={3}
                placeholder="例: AIツールを使って業務効率を3倍にした事例"
                className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div className="mb-4">
              <label className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-2 block">トーン</label>
              <div className="grid grid-cols-3 gap-1.5">
                {TONES.map(t => (
                  <button key={t} onClick={() => setTone(t)}
                    className={`text-xs py-1.5 rounded-xl border transition-all ${tone === t ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div className="mb-5">
              <label className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-1.5 block">ハッシュタグ数: {hashCount}個</label>
              <input type="range" min={1} max={15} value={hashCount} onChange={e => setHashCount(Number(e.target.value))} className="w-full accent-black" />
            </div>
            <button onClick={generate} disabled={loading || !topic.trim()}
              className="w-full flex items-center justify-center gap-2 bg-black text-white py-2.5 rounded-xl text-sm font-medium hover:bg-black/80 disabled:opacity-40 transition-colors">
              {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</> : <><Sparkles className="w-4 h-4" />投稿を生成</>}
            </button>
          </div>

          {history.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-4">
              <h3 className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-3">保存済み ({history.length})</h3>
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {history.map(h => (
                  <div key={h.id} className="flex items-center gap-2 p-2.5 bg-black/2 rounded-xl">
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-medium text-black/40">{h.platform} · {h.tone}</p>
                      <p className="text-xs text-black truncate">{h.result.post?.slice(0, 50)}...</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button onClick={() => { setPlatformId(h.platformId ?? "x"); setResult(h.result); }} className="text-xs text-black/40 hover:text-black px-2 py-1 rounded-lg border border-black/10">使う</button>
                      <button onClick={() => { const n = history.filter(x => x.id !== h.id); setHistory(n); localStorage.setItem(LS_KEY, JSON.stringify(n)); }} className="text-black/20 hover:text-red-400 p-1 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">{platform.label}向け投稿を生成中...</p>
            </div>
          )}

          {result && !loading && (
            <>
              <div className="bg-white border border-black/8 rounded-2xl p-3 flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-black/30 uppercase tracking-wider">{platform.label} プレビュー</span>
                <div className="flex items-center gap-2 ml-auto flex-wrap">
                  <CopyBtn text={fullText} label="全文コピー" />
                  <button onClick={saveToHistory} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                    <BookmarkPlus className="w-3.5 h-3.5" />保存
                  </button>
                  <button onClick={generate} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                    <RefreshCw className="w-3.5 h-3.5" />再生成
                  </button>
                </div>
              </div>

              <div className={`flex justify-center items-center p-6 rounded-2xl ${platformId === "tiktok" ? "bg-gray-900" : "bg-black/3"}`}>
                {platformId === "x"         && <XPreview         post={result.post ?? ""} hashtags={result.hashtags ?? []} />}
                {platformId === "instagram" && <InstagramPreview  post={result.post ?? ""} hashtags={result.hashtags ?? []} />}
                {platformId === "facebook"  && <FacebookPreview   post={result.post ?? ""} hashtags={result.hashtags ?? []} />}
                {platformId === "linkedin"  && <LinkedInPreview   post={result.post ?? ""} hashtags={result.hashtags ?? []} />}
                {platformId === "tiktok"    && <TikTokPreview     post={result.post ?? ""} hashtags={result.hashtags ?? []} />}
              </div>

              {result.engagement_tips?.length > 0 && (
                <div className="bg-white border border-black/8 rounded-2xl p-4">
                  <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-3">エンゲージメントのヒント</p>
                  <ul className="space-y-2">
                    {result.engagement_tips.map((tip: string, i: number) => (
                      <li key={i} className="flex gap-2 text-sm text-black/60"><span className="text-black font-bold shrink-0">•</span>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="bg-white border border-black/8 rounded-2xl p-4">
                <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-2">他のプラットフォームで確認</p>
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORMS.filter(p => p.id !== platformId).map(p => (
                    <button key={p.id} onClick={() => setPlatformId(p.id)}
                      className="text-xs px-3 py-1.5 rounded-full border border-black/15 text-black/50 hover:bg-black hover:text-white hover:border-black transition-all">
                      {p.label}で見る
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
              <Hash className="w-10 h-10 text-black/10 mx-auto mb-3" />
              <p className="text-sm text-black/30">トピックを入力して「投稿を生成」を押すと<br />プラットフォーム別プレビューが表示されます</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
