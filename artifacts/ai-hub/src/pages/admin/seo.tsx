import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Search, Sparkles, Copy, Check, ChevronRight, FileText, Globe, Eye, Clock, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const SITE_TYPES = ["ブログ", "コーポレートサイト", "ECサイト", "サービスLP", "ニュースメディア"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="flex items-center gap-1 text-xs text-black/30 hover:text-black transition-colors p-1">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function GoogleSerpPreview({ metaTitle, metaDescription, keyword }: { metaTitle: string; metaDescription: string; keyword: string }) {
  const url = `sinjapanai.com/column/${keyword.replace(/\s+/g, "-").toLowerCase()}`;
  const titleOver = (metaTitle?.length ?? 0) > 60;
  const descOver = (metaDescription?.length ?? 0) > 160;
  return (
    <div className="bg-white rounded-xl border border-black/8 p-5">
      <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-4 flex items-center gap-1.5"><Globe className="w-3.5 h-3.5" />Google検索 プレビュー</p>
      <div className="max-w-lg">
        <p className="text-xs text-black/30 mb-1">{url}</p>
        <h3 className={`text-lg font-normal mb-1 leading-snug ${titleOver ? "text-amber-600" : "text-[#1a0dab]"}`}>
          {metaTitle?.slice(0, 70)}{(metaTitle?.length ?? 0) > 70 ? "..." : ""}
        </h3>
        <p className={`text-sm leading-relaxed ${descOver ? "text-amber-600" : "text-[#4d5156]"}`}>
          {metaDescription?.slice(0, 165)}{(metaDescription?.length ?? 0) > 165 ? "..." : ""}
        </p>
        <div className="flex gap-4 mt-2 text-[11px]">
          <span className={`flex items-center gap-1 ${titleOver ? "text-amber-500" : "text-black/30"}`}>
            タイトル {metaTitle?.length ?? 0}/60文字 {titleOver ? "⚠" : "✓"}
          </span>
          <span className={`flex items-center gap-1 ${descOver ? "text-amber-500" : "text-black/30"}`}>
            説明文 {metaDescription?.length ?? 0}/160文字 {descOver ? "⚠" : "✓"}
          </span>
        </div>
      </div>
    </div>
  );
}

function ArticlePreview({ article, h1, outline, keyword, wordCount, siteType }: {
  article: string; h1: string; outline: any[]; keyword: string; wordCount: number; siteType: string;
}) {
  const readMinutes = Math.max(1, Math.ceil(wordCount / 500));
  const today = new Date().toLocaleDateString("ja-JP", { year: "numeric", month: "long", day: "numeric" });

  function renderArticle(text: string) {
    if (!text) return null;
    const lines = text.split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("# ")) return <h1 key={i} className="text-2xl font-black text-black mt-8 mb-4 leading-tight border-b-2 border-black pb-3">{line.slice(2)}</h1>;
      if (line.startsWith("## ")) return <h2 key={i} className="text-xl font-bold text-black mt-8 mb-3 leading-snug">{line.slice(3)}</h2>;
      if (line.startsWith("### ")) return <h3 key={i} className="text-base font-bold text-black mt-6 mb-2">{line.slice(4)}</h3>;
      if (line.startsWith("- ") || line.startsWith("* ")) return <li key={i} className="text-sm text-black/75 leading-relaxed ml-4 mb-1">{line.slice(2)}</li>;
      if (line.match(/^\d+\. /)) return <li key={i} className="text-sm text-black/75 leading-relaxed ml-4 mb-1 list-decimal">{line.replace(/^\d+\. /, "")}</li>;
      if (line.startsWith("**") && line.endsWith("**")) return <p key={i} className="text-sm font-bold text-black my-2">{line.slice(2, -2)}</p>;
      if (line === "") return <div key={i} className="my-2" />;
      return <p key={i} className="text-sm text-black/75 leading-relaxed mb-3">{line}</p>;
    });
  }

  return (
    <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
      {/* Article header */}
      <div className="px-6 pt-6 pb-4 border-b border-black/6">
        <div className="flex items-center gap-2 text-xs text-black/30 mb-3">
          <span className="bg-black/6 text-black/50 px-2.5 py-1 rounded-full font-medium">{siteType}</span>
          <span>·</span>
          <span>{today}</span>
          <span>·</span>
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{readMinutes}分で読める</span>
          <span>·</span>
          <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{wordCount.toLocaleString()}文字</span>
        </div>
        <h1 className="text-2xl font-black text-black leading-tight mb-3">{h1}</h1>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-black flex items-center justify-center text-white text-xs font-bold">SJ</div>
          <div>
            <p className="text-xs font-semibold text-black">SIN JAPAN AI 編集部</p>
            <p className="text-[10px] text-black/40">SIN JAPAN AI LLC</p>
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs text-black/30">
            <span className="flex items-center gap-1"><Eye className="w-3 h-3" />0 PV</span>
          </div>
        </div>
        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {keyword.split(/\s+/).map((k, i) => (
            <span key={i} className="text-xs text-black/50 bg-black/5 px-2.5 py-0.5 rounded-full hover:bg-black/10 cursor-pointer transition-colors">#{k}</span>
          ))}
        </div>
      </div>

      {/* Table of contents */}
      {outline.length > 0 && (
        <div className="mx-6 my-4 bg-black/2 rounded-xl p-4 border border-black/6">
          <p className="text-xs font-bold text-black/50 mb-2 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" />目次</p>
          <ol className="space-y-1.5">
            {outline.map((section: any, i: number) => (
              <li key={i}>
                <a href="#" onClick={e => e.preventDefault()} className="text-xs text-black/60 hover:text-black transition-colors flex items-start gap-1.5">
                  <span className="font-bold text-black/30 shrink-0">{i + 1}.</span>
                  <span>{section.h2}</span>
                </a>
                {section.h3s?.map((h3: string, j: number) => (
                  <a key={j} href="#" onClick={e => e.preventDefault()} className="text-xs text-black/40 hover:text-black transition-colors flex items-start gap-1.5 ml-4 mt-0.5">
                    <span className="shrink-0">—</span><span>{h3}</span>
                  </a>
                ))}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Article body */}
      <div className="px-6 pb-6 max-h-[600px] overflow-y-auto">
        {article ? (
          <div className="prose-sm prose-black max-w-none">
            {renderArticle(article)}
          </div>
        ) : (
          outline.length > 0 && (
            <div className="space-y-6">
              {outline.map((section: any, i: number) => (
                <div key={i}>
                  <h2 className="text-xl font-bold text-black mt-8 mb-3 leading-snug">{section.h2}</h2>
                  {section.h3s?.map((h3: string, j: number) => (
                    <div key={j}>
                      <h3 className="text-base font-bold text-black mt-4 mb-2">{h3}</h3>
                      <div className="space-y-1.5">
                        {[0,1,2].map(k => <div key={k} className="h-3 bg-black/5 rounded-full w-full" />)}
                        <div className="h-3 bg-black/5 rounded-full w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default function AdminSeo() {
  const { toast } = useToast();
  const [keyword, setKeyword] = useState("");
  const [subKeywords, setSubKeywords] = useState("");
  const [siteType, setSiteType] = useState("ブログ");
  const [wordCount, setWordCount] = useState(2000);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"preview" | "structure" | "meta">("preview");

  const generate = async () => {
    if (!keyword.trim()) { toast({ title: "メインキーワードを入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/seo", {
        method: "POST", headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ keyword, secondaryKeywords: subKeywords.split(/[,、\n]/).map(s => s.trim()).filter(Boolean), siteType, wordCount }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Search className="w-5 h-5 text-black/40" /> SEO記事生成・投稿</h1>
        <p className="text-black/40 text-sm mt-1">AIによるSEO最適化記事・コラムページの自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold text-black">記事設定</h3>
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
            <div className="flex justify-between text-[10px] text-black/25 mt-0.5"><span>500</span><span>5,000</span></div>
          </div>
          <button onClick={generate} disabled={loading || !keyword.trim()}
            className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
            {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中 ({wordCount.toLocaleString()}文字)...</> : <><Sparkles className="w-4 h-4" />記事を生成</>}
          </button>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">SEO記事を生成中... ({wordCount.toLocaleString()}文字)</p>
              <p className="text-xs text-black/25 mt-1">長文の場合は30秒ほどかかります</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Tab switcher */}
              <div className="bg-white border border-black/8 rounded-2xl p-1.5 flex gap-1">
                {[
                  { id: "preview", label: "📄 コラム記事プレビュー" },
                  { id: "structure", label: "🏗 記事構成" },
                  { id: "meta", label: "🔍 SEOメタ" },
                ].map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 text-xs py-2 rounded-xl font-medium transition-all ${activeTab === tab.id ? "bg-black text-white" : "text-black/50 hover:text-black hover:bg-black/5"}`}>
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === "preview" && (
                <ArticlePreview
                  article={result.article ?? ""}
                  h1={result.h1 ?? keyword}
                  outline={result.outline ?? []}
                  keyword={keyword}
                  wordCount={wordCount}
                  siteType={siteType}
                />
              )}

              {activeTab === "structure" && (
                <div className="bg-white border border-black/8 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-black">記事構成・アウトライン</h3>
                    <CopyBtn text={result.article ?? ""} />
                  </div>
                  <div className="p-3 bg-black rounded-xl flex items-center justify-between">
                    <p className="text-white font-bold text-sm">H1: {result.h1}</p>
                    <CopyBtn text={result.h1 ?? ""} />
                  </div>
                  <div className="space-y-2">
                    {(result.outline ?? []).map((section: any, i: number) => (
                      <div key={i} className="p-3 bg-black/3 rounded-xl border border-black/6">
                        <p className="text-sm font-semibold text-black mb-2 flex items-center gap-1.5">
                          <ChevronRight className="w-3.5 h-3.5 text-black/40" />
                          H2: {section.h2}
                        </p>
                        {section.h3s?.map((h3: string, j: number) => (
                          <p key={j} className="text-xs text-black/50 ml-5 py-0.5">── H3: {h3}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className="bg-black/3 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-black/40 uppercase tracking-wider">記事本文 ({result.article?.length?.toLocaleString() ?? 0}文字)</p>
                      <CopyBtn text={result.article ?? ""} />
                    </div>
                    <p className="text-xs text-black/50 leading-relaxed line-clamp-4">{result.article?.slice(0, 200)}...</p>
                  </div>
                </div>
              )}

              {activeTab === "meta" && (
                <div className="space-y-4">
                  <GoogleSerpPreview
                    metaTitle={result.metaTitle ?? ""}
                    metaDescription={result.metaDescription ?? ""}
                    keyword={keyword}
                  />
                  <div className="bg-white border border-black/8 rounded-2xl p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-black">メタ情報詳細</h3>
                    <div className="p-3 bg-black/3 rounded-xl">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs text-black/40">メタタイトル</p>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${(result.metaTitle?.length ?? 0) > 60 ? "text-amber-500" : "text-green-500"}`}>{result.metaTitle?.length ?? 0}/60文字</span>
                          <CopyBtn text={result.metaTitle ?? ""} />
                        </div>
                      </div>
                      <p className="text-sm text-[#1a0dab] underline">{result.metaTitle}</p>
                    </div>
                    <div className="p-3 bg-black/3 rounded-xl">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs text-black/40">メタディスクリプション</p>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${(result.metaDescription?.length ?? 0) > 160 ? "text-amber-500" : "text-green-500"}`}>{result.metaDescription?.length ?? 0}/160文字</span>
                          <CopyBtn text={result.metaDescription ?? ""} />
                        </div>
                      </div>
                      <p className="text-sm text-[#4d5156] leading-relaxed">{result.metaDescription}</p>
                    </div>
                    {/* SEO Score */}
                    <div className="p-4 bg-black rounded-xl">
                      <p className="text-xs font-semibold text-white/50 mb-3">SEOスコア</p>
                      <div className="space-y-2">
                        {[
                          { label: "タイトル最適化", ok: (result.metaTitle?.length ?? 0) >= 30 && (result.metaTitle?.length ?? 0) <= 60 },
                          { label: "説明文最適化", ok: (result.metaDescription?.length ?? 0) >= 80 && (result.metaDescription?.length ?? 0) <= 160 },
                          { label: "H1タグ設定", ok: Boolean(result.h1) },
                          { label: "記事構成（H2）", ok: (result.outline?.length ?? 0) >= 3 },
                          { label: "記事文字数", ok: (result.article?.length ?? 0) >= 1000 },
                          { label: "キーワード含有", ok: result.h1?.includes(keyword.split(" ")[0]) ?? false },
                        ].map((item, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className={`text-xs ${item.ok ? "text-green-400" : "text-red-400"}`}>{item.ok ? "✓" : "✗"}</span>
                            <span className="text-xs text-white/60">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
              <Search className="w-10 h-10 text-black/10 mx-auto mb-3" />
              <p className="text-sm text-black/30">キーワードを入力して「記事を生成」を押すと<br />SEO最適化されたコラム記事が生成されます</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
