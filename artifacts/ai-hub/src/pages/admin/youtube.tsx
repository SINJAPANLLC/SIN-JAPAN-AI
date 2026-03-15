import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Play, Sparkles, Copy, Check, ChevronDown, ChevronRight, BookmarkPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const STYLES = ["解説系", "ノウハウ系", "エンタメ系", "ニュース系", "Vlog系", "レビュー系"];
const DURATIONS = ["3分", "5分", "10分", "15分", "20分", "30分以上"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return <button onClick={copy} className="text-black/30 hover:text-black transition-colors p-1.5">{copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}</button>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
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

export default function AdminYoutube() {
  const { toast } = useToast();
  const [form, setForm] = useState({ topic: "", audience: "", duration: "10分", style: "解説系" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const generate = async () => {
    if (!form.topic.trim()) { toast({ title: "動画テーマを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/youtube", {
        method: "POST", headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Play className="w-5 h-5" /> Youtube生成・管理</h1>
        <p className="text-black/40 text-sm mt-1">AIによるYouTube動画タイトル・台本・説明文・タグの自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Settings */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit">
          <h3 className="text-sm font-semibold text-black mb-4">動画設定</h3>
          <div className="space-y-4">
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
            <button onClick={generate} disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
              <Sparkles className="w-4 h-4" /> {loading ? "生成中..." : "コンテンツ生成"}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-12 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">AIがコンテンツを生成中...</p>
            </div>
          )}
          {result && !loading && (
            <>
              {/* Titles */}
              <Section title="タイトル案（3案）">
                <div className="space-y-2">
                  {(result.titles ?? []).map((t: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 p-3 bg-black/2 rounded-xl">
                      <span className="text-xs font-bold text-black/30 w-4">{i + 1}</span>
                      <p className="flex-1 text-sm font-medium text-black">{t}</p>
                      <CopyBtn text={t} />
                    </div>
                  ))}
                </div>
              </Section>
              {/* Thumbnail */}
              <Section title="サムネイルテキスト">
                <div className="flex items-center justify-between p-4 bg-black rounded-xl">
                  <p className="text-white font-bold text-lg">{result.thumbnail_text}</p>
                  <CopyBtn text={result.thumbnail_text ?? ""} />
                </div>
              </Section>
              {/* Script Outline */}
              <Section title="台本アウトライン">
                <ol className="space-y-2">
                  {(result.script_outline ?? []).map((s: string, i: number) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="shrink-0 w-6 h-6 rounded-full bg-black text-white text-xs flex items-center justify-center font-bold">{i + 1}</span>
                      <p className="text-black/70 leading-relaxed">{s}</p>
                    </li>
                  ))}
                </ol>
              </Section>
              {/* Description & Tags */}
              <Section title="概要欄 & タグ">
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-medium text-black/40">概要欄</p>
                      <CopyBtn text={result.description ?? ""} />
                    </div>
                    <p className="text-sm text-black/70 bg-black/2 rounded-xl p-3 whitespace-pre-wrap leading-relaxed">{result.description}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-black/40 mb-2">タグ</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(result.tags ?? []).map((tag: string, i: number) => (
                        <span key={i} className="text-xs px-2.5 py-1 bg-black/6 rounded-full text-black/60">{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </Section>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
