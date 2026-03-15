import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Search, Sparkles, Copy, Check, ChevronRight, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const SITE_TYPES = ["ブログ", "コーポレートサイト", "ECサイト", "サービスLP", "ニュースメディア"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return <button onClick={copy} className="p-1 text-black/30 hover:text-black transition-colors">{copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}</button>;
}

export default function AdminSeo() {
  const { toast } = useToast();
  const [keyword, setKeyword] = useState("");
  const [subKeywords, setSubKeywords] = useState("");
  const [siteType, setSiteType] = useState("ブログ");
  const [wordCount, setWordCount] = useState(2000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showArticle, setShowArticle] = useState(false);

  const generate = async () => {
    if (!keyword.trim()) { toast({ title: "メインキーワードを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null); setShowArticle(false);
    try {
      const res = await fetch("/api/admin/generate/seo", {
        method: "POST", headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, secondaryKeywords: subKeywords.split(/[,、\n]/).map(s => s.trim()).filter(Boolean), siteType, wordCount }),
      });
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Search className="w-5 h-5" /> SEO記事生成・投稿</h1>
        <p className="text-black/40 text-sm mt-1">AIによるSEO最適化記事の自動生成・メタ情報・記事構成設計</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit">
          <h3 className="text-sm font-semibold text-black mb-4">記事設定</h3>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">メインキーワード</label>
              <input value={keyword} onChange={e => setKeyword(e.target.value)}
                placeholder="例: AIツール おすすめ 2026"
                className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">サブキーワード（カンマ区切り）</label>
              <textarea value={subKeywords} onChange={e => setSubKeywords(e.target.value)} rows={3}
                placeholder="例: 無料, 比較, 初心者向け, 使い方"
                className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">サイト種別</label>
              <div className="space-y-1.5">
                {SITE_TYPES.map(t => (
                  <button key={t} onClick={() => setSiteType(t)}
                    className={`w-full text-left text-xs px-3 py-2 rounded-xl border transition-all ${siteType === t ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">目標文字数: {wordCount.toLocaleString()}文字</label>
              <input type="range" min={500} max={5000} step={500} value={wordCount} onChange={e => setWordCount(Number(e.target.value))} className="w-full accent-black" />
            </div>
            <button onClick={generate} disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
              <Sparkles className="w-4 h-4" /> {loading ? "生成中..." : "記事を生成"}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-12 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">SEO記事を生成中... ({wordCount.toLocaleString()}文字)</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Meta */}
              <div className="bg-white border border-black/8 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-black mb-4">メタ情報</h3>
                <div className="space-y-3">
                  <div className="p-3 bg-black/2 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-black/40">メタタイトル</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs ${result.metaTitle?.length > 60 ? "text-red-500" : "text-black/30"}`}>{result.metaTitle?.length ?? 0}文字</span>
                        <CopyBtn text={result.metaTitle ?? ""} />
                      </div>
                    </div>
                    <p className="text-sm font-medium text-blue-600 underline">{result.metaTitle}</p>
                  </div>
                  <div className="p-3 bg-black/2 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-black/40">メタディスクリプション</p>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs ${result.metaDescription?.length > 120 ? "text-red-500" : "text-black/30"}`}>{result.metaDescription?.length ?? 0}文字</span>
                        <CopyBtn text={result.metaDescription ?? ""} />
                      </div>
                    </div>
                    <p className="text-sm text-black/60">{result.metaDescription}</p>
                  </div>
                </div>
              </div>

              {/* Outline */}
              <div className="bg-white border border-black/8 rounded-2xl p-5">
                <h3 className="text-sm font-semibold text-black mb-4">記事構成</h3>
                <div className="mb-3 p-3 bg-black/4 rounded-xl flex items-center justify-between">
                  <p className="text-sm font-bold text-black">H1: {result.h1}</p>
                  <CopyBtn text={result.h1 ?? ""} />
                </div>
                <div className="space-y-2">
                  {(result.outline ?? []).map((section: any, i: number) => (
                    <div key={i} className="p-3 bg-black/2 rounded-xl">
                      <p className="text-sm font-semibold text-black mb-1.5 flex items-center gap-1">
                        <ChevronRight className="w-3.5 h-3.5 text-black/40" /> H2: {section.h2}
                      </p>
                      {section.h3s?.map((h3: string, j: number) => (
                        <p key={j} className="text-xs text-black/50 ml-4 py-0.5">── H3: {h3}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              {/* Article */}
              <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                <button onClick={() => setShowArticle(!showArticle)}
                  className="w-full flex items-center justify-between px-5 py-4 border-b border-black/6 hover:bg-black/1 transition-colors">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-black/40" />
                    <span className="text-sm font-semibold text-black">記事本文</span>
                    <span className="text-xs text-black/30">{result.article?.length?.toLocaleString() ?? 0}文字</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CopyBtn text={result.article ?? ""} />
                    {showArticle ? <ChevronRight className="w-4 h-4 text-black/30 rotate-90" /> : <ChevronRight className="w-4 h-4 text-black/30" />}
                  </div>
                </button>
                {showArticle && (
                  <div className="p-5 max-h-96 overflow-y-auto">
                    <div className="text-sm text-black/70 leading-relaxed whitespace-pre-wrap">{result.article}</div>
                  </div>
                )}
              </div>
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center text-black/30 text-sm">
              キーワードを入力して「記事を生成」を押してください
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
