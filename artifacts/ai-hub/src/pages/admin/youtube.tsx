import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Play, Sparkles, Copy, Check, ChevronDown, ChevronRight, RefreshCw, Clock, Eye, ThumbsUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const STYLES = ["解説系", "ノウハウ系", "エンタメ系", "ニュース系", "Vlog系", "レビュー系"];
const DURATIONS = ["3分", "5分", "10分", "15分", "20分", "30分以上"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="flex items-center gap-1 text-xs text-black/30 hover:text-black transition-colors p-1.5 rounded-lg hover:bg-black/5">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function Section({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-black/8 rounded-xl overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 bg-black/2 hover:bg-black/4 transition-colors">
        <span className="text-sm font-semibold text-black">{title}</span>
        {open ? <ChevronDown className="w-4 h-4 text-black/30" /> : <ChevronRight className="w-4 h-4 text-black/30" />}
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function YouTubeVideoCard({ title, thumbnailText, description, tags, duration, channelName = "SIN JAPAN AI" }: {
  title: string; thumbnailText: string; description: string; tags: string[]; duration: string; channelName?: string;
}) {
  const [selectedTitle, setSelectedTitle] = useState(0);
  const titles = Array.isArray(title) ? title : [title];
  const displayTitle = titles[selectedTitle] ?? titles[0] ?? "";

  return (
    <div className="w-full max-w-xl">
      {/* Thumbnail */}
      <div className="relative bg-gray-900 rounded-xl overflow-hidden" style={{ aspectRatio: "16/9" }}>
        <div className="absolute inset-0 bg-gradient-to-br from-gray-800 via-black to-gray-900" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-white/30 text-xs font-bold tracking-widest mb-3 uppercase">SIN JAPAN AI</p>
          <p className="text-white text-xl font-black leading-tight drop-shadow-lg">{thumbnailText || displayTitle.slice(0, 30)}</p>
        </div>
        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-bold px-1.5 py-0.5 rounded">{duration}</div>
        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/30">
          <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center">
            <Play className="w-6 h-6 text-white fill-white ml-1" />
          </div>
        </div>
      </div>

      {/* Video info */}
      <div className="flex gap-3 mt-3">
        <div className="w-9 h-9 rounded-full bg-black flex items-center justify-center text-white text-xs font-bold flex-shrink-0">SJ</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-black leading-snug mb-1 line-clamp-2">{displayTitle}</h3>
          <p className="text-xs text-black/50">{channelName}</p>
          <div className="flex items-center gap-2 text-xs text-black/40 mt-0.5">
            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> 0回視聴</span>
            <span>·</span>
            <span>今</span>
          </div>
        </div>
        <button className="text-black/30 hover:text-black transition-colors">···</button>
      </div>

      {/* Title variants selector */}
      {Array.isArray(title) && title.length > 1 && (
        <div className="mt-3 flex gap-1.5 flex-wrap">
          {title.map((t: string, i: number) => (
            <button key={i} onClick={() => setSelectedTitle(i)}
              className={`text-xs px-2.5 py-1 rounded-full border transition-all ${selectedTitle === i ? "bg-black text-white border-black" : "border-black/15 text-black/50 hover:border-black/40"}`}>
              タイトル {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Description preview */}
      {description && (
        <div className="mt-3 bg-black/4 rounded-xl p-3">
          <p className="text-xs text-black/50 leading-relaxed line-clamp-3">{description}</p>
        </div>
      )}
    </div>
  );
}

export default function AdminYoutube() {
  const { toast } = useToast();
  const [form, setForm] = useState({ topic: "", audience: "", duration: "10分", style: "解説系" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [activeTitle, setActiveTitle] = useState(0);

  const generate = async () => {
    if (!form.topic.trim()) { toast({ title: "動画テーマを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null); setActiveTitle(0);
    try {
      const res = await fetch("/api/admin/generate/youtube", {
        method: "POST", headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Play className="w-5 h-5 text-black/40" /> Youtube生成・管理</h1>
        <p className="text-black/40 text-sm mt-1">AIによるYouTube動画タイトル・サムネイル・台本・説明文・タグの自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Settings */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold text-black">動画設定</h3>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">動画テーマ / タイトルアイデア</label>
            <textarea value={form.topic} onChange={e => setForm(f => ({ ...f, topic: e.target.value }))} rows={3}
              placeholder="例: ChatGPTを使った業務効率化 最新活用法10選"
              className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">ターゲット視聴者</label>
            <input value={form.audience} onChange={e => setForm(f => ({ ...f, audience: e.target.value }))}
              placeholder="例: ビジネスパーソン、中小企業経営者"
              className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-2 block">動画の長さ</label>
            <div className="grid grid-cols-3 gap-1.5">
              {DURATIONS.map(d => (
                <button key={d} onClick={() => setForm(f => ({ ...f, duration: d }))}
                  className={`text-xs py-1.5 rounded-lg border transition-all ${form.duration === d ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{d}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-2 block">スタイル</label>
            <div className="grid grid-cols-2 gap-1.5">
              {STYLES.map(s => (
                <button key={s} onClick={() => setForm(f => ({ ...f, style: s }))}
                  className={`text-xs py-1.5 rounded-lg border transition-all ${form.style === s ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{s}</button>
              ))}
            </div>
          </div>
          <button onClick={generate} disabled={loading || !form.topic.trim()}
            className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
            {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</> : <><Sparkles className="w-4 h-4" />コンテンツ生成</>}
          </button>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-12 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">YouTubeコンテンツを生成中...</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Video card preview */}
              <div className="bg-white border border-black/8 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-black">動画プレビュー</h3>
                  <button onClick={generate} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                    <RefreshCw className="w-3.5 h-3.5" />再生成
                  </button>
                </div>
                <YouTubeVideoCard
                  title={result.titles ?? result.title ?? form.topic}
                  thumbnailText={result.thumbnail_text ?? ""}
                  description={result.description ?? ""}
                  tags={result.tags ?? []}
                  duration={form.duration}
                />
              </div>

              {/* Titles */}
              <Section title="タイトル案（3案）">
                <div className="space-y-2">
                  {(result.titles ?? []).map((t: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 p-3 bg-black/2 rounded-xl group">
                      <span className="text-xs font-bold text-black/30 w-5">{i + 1}</span>
                      <p className="flex-1 text-sm font-medium text-black">{t}</p>
                      <span className="text-[10px] text-black/30">{t.length}文字</span>
                      <CopyBtn text={t} />
                    </div>
                  ))}
                </div>
              </Section>

              {/* Thumbnail */}
              <Section title="サムネイルテキスト">
                <div className="bg-black rounded-xl p-5 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="text-white font-black text-xl leading-tight">{result.thumbnail_text}</p>
                    <p className="text-white/40 text-xs mt-1">{result.thumbnail_text?.length ?? 0} 文字 · 目安: 10文字以内推奨</p>
                  </div>
                  <div className="text-white/30 hover:text-white transition-colors">
                    <CopyBtn text={result.thumbnail_text ?? ""} />
                  </div>
                </div>
              </Section>

              {/* Script Outline */}
              <Section title="台本アウトライン">
                <ol className="space-y-2">
                  {(result.script_outline ?? []).map((s: string, i: number) => (
                    <li key={i} className="flex gap-3">
                      <span className="shrink-0 w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-bold mt-0.5">{i + 1}</span>
                      <p className="text-sm text-black/70 leading-relaxed flex-1">{s}</p>
                    </li>
                  ))}
                </ol>
              </Section>

              {/* Description & Tags */}
              <Section title="概要欄 & タグ">
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-black/40 uppercase tracking-wider">概要欄</p>
                      <CopyBtn text={result.description ?? ""} />
                    </div>
                    <div className="bg-black/3 rounded-xl p-4 border border-black/6">
                      <p className="text-xs text-black/30 mb-1">SIN JAPAN AI · {result.tags?.slice(0,2).join(" · ") ?? ""}</p>
                      <p className="text-sm text-black/70 whitespace-pre-wrap leading-relaxed">{result.description}</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-2">タグ ({result.tags?.length ?? 0}個)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(result.tags ?? []).map((tag: string, i: number) => (
                        <span key={i} className="text-xs px-2.5 py-1 bg-black/6 rounded-full text-black/60 cursor-pointer hover:bg-black/10 transition-colors">{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </Section>

              {/* Stats tips */}
              <div className="bg-white border border-black/8 rounded-xl p-4">
                <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-3">最適化チェックリスト</p>
                <div className="space-y-2">
                  {[
                    { label: "タイトル文字数", ok: (result.titles?.[0]?.length ?? 0) <= 60, value: `${result.titles?.[0]?.length ?? 0}/60文字` },
                    { label: "メタディスクリプション（概要欄先頭）", ok: (result.description?.length ?? 0) >= 100, value: `${result.description?.length ?? 0}文字` },
                    { label: "タグ数", ok: (result.tags?.length ?? 0) >= 8, value: `${result.tags?.length ?? 0}個（推奨8-15個）` },
                    { label: "サムネイルテキスト", ok: (result.thumbnail_text?.length ?? 0) <= 15, value: `${result.thumbnail_text?.length ?? 0}文字` },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${item.ok ? "bg-green-100 text-green-600" : "bg-amber-100 text-amber-600"}`}>
                        {item.ok ? "✓" : "!"}
                      </span>
                      <span className="text-xs text-black/60 flex-1">{item.label}</span>
                      <span className="text-xs text-black/30">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
              <Play className="w-10 h-10 text-black/10 mx-auto mb-3" />
              <p className="text-sm text-black/30">動画テーマを入力して「コンテンツ生成」を押すと<br />YouTubeスタイルのプレビューが表示されます</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
