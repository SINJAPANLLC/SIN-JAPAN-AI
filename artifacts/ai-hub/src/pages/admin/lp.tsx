import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { LayoutTemplate, Sparkles, Copy, Check, Star, HelpCircle, Monitor, Code2, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="p-1.5 text-black/30 hover:text-black transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

function LpVisualPreview({ result, product, cta }: { result: any; product: string; cta: string }) {
  return (
    <div className="bg-white border border-black/10 rounded-2xl overflow-hidden">
      {/* Nav */}
      <div className="border-b border-black/8 px-8 py-3 flex items-center justify-between">
        <span className="font-black text-sm tracking-tight text-black">{product.slice(0, 20) || "YOUR BRAND"}</span>
        <div className="flex items-center gap-4">
          <span className="text-xs text-black/40">機能</span>
          <span className="text-xs text-black/40">価格</span>
          <span className="text-xs text-black/40">会社概要</span>
          <button className="bg-black text-white text-xs px-3 py-1.5 rounded-full font-medium">{cta}</button>
        </div>
      </div>

      {/* Hero */}
      <div className="bg-black px-8 py-16 text-center">
        <p className="text-white/40 text-xs font-bold tracking-widest uppercase mb-4">✦ Powered by AI</p>
        <h1 className="text-white text-3xl font-black leading-tight max-w-lg mx-auto mb-5">
          {result.hero?.headline}
        </h1>
        <p className="text-white/60 text-sm leading-relaxed max-w-md mx-auto mb-8">
          {result.hero?.subheadline}
        </p>
        <div className="flex items-center justify-center gap-3">
          <button className="bg-white text-black text-sm font-bold px-8 py-3 rounded-full hover:bg-white/90 transition-colors">
            {result.hero?.cta || cta}
          </button>
          <button className="text-white/60 text-sm hover:text-white transition-colors">詳細を見る →</button>
        </div>
        <p className="text-white/25 text-[11px] mt-4">クレジットカード不要 · 30日間無料トライアル</p>
      </div>

      {/* Social proof bar */}
      <div className="bg-black/4 border-y border-black/6 px-8 py-4 flex items-center justify-center gap-8">
        {["導入企業 500社+", "ユーザー数 10,000+", "★ 4.9/5 (380件の評価)"].map((item, i) => (
          <div key={i} className="text-center">
            <p className="text-xs font-bold text-black/50">{item}</p>
          </div>
        ))}
      </div>

      {/* Features */}
      {result.features?.length > 0 && (
        <div className="px-8 py-12">
          <p className="text-[10px] font-bold text-black/30 tracking-widest uppercase text-center mb-2">機能・メリット</p>
          <h2 className="text-xl font-black text-black text-center mb-8">なぜ選ばれるのか</h2>
          <div className="grid grid-cols-3 gap-4">
            {result.features.slice(0, 6).map((f: any, i: number) => (
              <div key={i} className="p-4 border border-black/8 rounded-xl hover:border-black/20 transition-colors">
                <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white text-sm font-bold mb-3">
                  {String(i + 1).padStart(2, "0")}
                </div>
                <p className="text-sm font-bold text-black mb-1.5">{f.title}</p>
                <p className="text-xs text-black/50 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Testimonials */}
      {result.testimonials?.length > 0 && (
        <div className="bg-black/2 border-y border-black/6 px-8 py-12">
          <p className="text-[10px] font-bold text-black/30 tracking-widest uppercase text-center mb-2">お客様の声</p>
          <h2 className="text-xl font-black text-black text-center mb-8">ユーザーが語る成果</h2>
          <div className="grid grid-cols-3 gap-4">
            {result.testimonials.slice(0, 3).map((t: any, i: number) => (
              <div key={i} className="bg-white p-5 rounded-xl border border-black/8">
                <div className="flex mb-3">
                  {[1,2,3,4,5].map(s => <Star key={s} className="w-3.5 h-3.5 fill-black text-black" />)}
                </div>
                <p className="text-sm text-black/70 italic leading-relaxed mb-4">「{t.text}」</p>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-black/10 flex items-center justify-center text-[11px] font-bold text-black/40">
                    {t.name?.charAt(0) ?? "U"}
                  </div>
                  <p className="text-xs font-semibold text-black/50">{t.name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FAQ */}
      {result.faq?.length > 0 && (
        <div className="px-8 py-12 max-w-2xl mx-auto w-full">
          <p className="text-[10px] font-bold text-black/30 tracking-widest uppercase text-center mb-2">FAQ</p>
          <h2 className="text-xl font-black text-black text-center mb-8">よくある質問</h2>
          <div className="space-y-3">
            {result.faq.slice(0, 5).map((f: any, i: number) => (
              <div key={i} className="border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 flex items-start gap-3 bg-black/1">
                  <HelpCircle className="w-4 h-4 text-black/30 mt-0.5 shrink-0" />
                  <p className="text-sm font-semibold text-black">{f.q}</p>
                </div>
                <div className="px-5 py-3 bg-white">
                  <p className="text-sm text-black/60 leading-relaxed ml-7">{f.a}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Final CTA */}
      {result.finalCta && (
        <div className="bg-black px-8 py-14 text-center">
          <h2 className="text-2xl font-black text-white mb-4">{result.finalCta?.headline}</h2>
          <button className="bg-white text-black text-sm font-black px-10 py-3.5 rounded-full hover:bg-white/90 transition-colors">
            {result.finalCta?.cta}
          </button>
          <p className="text-white/25 text-[11px] mt-4">今すぐ無料で始める · クレジットカード不要</p>
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-black/8 px-8 py-6 flex items-center justify-between">
        <span className="text-xs font-black text-black/40">{product.slice(0, 20) || "YOUR BRAND"}</span>
        <div className="flex gap-4 text-[11px] text-black/30">
          <a href="#" onClick={e => e.preventDefault()} className="hover:text-black transition-colors">プライバシーポリシー</a>
          <a href="#" onClick={e => e.preventDefault()} className="hover:text-black transition-colors">利用規約</a>
          <a href="#" onClick={e => e.preventDefault()} className="hover:text-black transition-colors">お問い合わせ</a>
        </div>
      </div>
    </div>
  );
}

export default function AdminLp() {
  const { toast } = useToast();
  const [form, setForm] = useState({ product: "", targetCustomer: "", usp: "", price: "", cta: "今すぐ始める" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [viewMode, setViewMode] = useState<"visual" | "sections">("visual");

  const upd = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));

  const generate = async () => {
    if (!form.product.trim() || !form.targetCustomer.trim()) {
      toast({ title: "商品名とターゲット顧客を入力してください", variant: "destructive" }); return;
    }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/lp", {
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
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><LayoutTemplate className="w-5 h-5 text-black/40" /> LP生成・投稿</h1>
        <p className="text-black/40 text-sm mt-1">AIによるランディングページコピーの自動生成とビジュアルプレビュー</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit space-y-4">
          <h3 className="text-sm font-semibold text-black">LP設定</h3>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">商品・サービス名</label>
            <input value={form.product} onChange={e => upd("product", e.target.value)}
              placeholder="例: SIN JAPAN AI — マルチモデルAIハブ"
              className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">ターゲット顧客</label>
            <textarea value={form.targetCustomer} onChange={e => upd("targetCustomer", e.target.value)} rows={2}
              placeholder="例: マーケター・コンサルタント・IT担当者。AIを業務に活用したい30-50代のビジネスパーソン。"
              className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">USP（独自の強み・差別化）</label>
            <textarea value={form.usp} onChange={e => upd("usp", e.target.value)} rows={3}
              placeholder={"例:\n• 30以上のAIモデルを1つのプラットフォームで\n• 日本語完全対応\n• クレジット制で使った分だけ課金"}
              className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">価格帯</label>
            <input value={form.price} onChange={e => upd("price", e.target.value)}
              placeholder="例: 月額980円〜 / 初月無料" className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <div>
            <label className="text-xs font-medium text-black/50 mb-1 block">CTAボタンテキスト</label>
            <input value={form.cta} onChange={e => upd("cta", e.target.value)}
              placeholder="例: 今すぐ無料で始める" className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
          </div>
          <button onClick={generate} disabled={loading || !form.product.trim()}
            className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
            {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</> : <><Sparkles className="w-4 h-4" />LPを生成</>}
          </button>
        </div>

        {/* Preview */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">LPコピーを生成中...</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Mode switcher */}
              <div className="bg-white border border-black/8 rounded-2xl p-1.5 flex gap-1">
                <button onClick={() => setViewMode("visual")}
                  className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-2 rounded-xl font-medium transition-all ${viewMode === "visual" ? "bg-black text-white" : "text-black/50 hover:text-black hover:bg-black/5"}`}>
                  <Monitor className="w-3.5 h-3.5" />ビジュアルプレビュー
                </button>
                <button onClick={() => setViewMode("sections")}
                  className={`flex-1 flex items-center justify-center gap-1.5 text-xs py-2 rounded-xl font-medium transition-all ${viewMode === "sections" ? "bg-black text-white" : "text-black/50 hover:text-black hover:bg-black/5"}`}>
                  <Code2 className="w-3.5 h-3.5" />セクション一覧
                </button>
                <button onClick={generate} className="px-3 text-xs text-black/30 hover:text-black transition-colors">
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              {viewMode === "visual" && (
                <LpVisualPreview result={result} product={form.product} cta={form.cta} />
              )}

              {viewMode === "sections" && (
                <div className="space-y-4">
                  {/* Hero */}
                  <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                    <div className="px-4 py-3 bg-black/2 border-b border-black/6 flex items-center justify-between">
                      <span className="text-sm font-semibold text-black">🎯 ヒーローセクション</span>
                      <CopyBtn text={`${result.hero?.headline}\n${result.hero?.subheadline}\n\n[${result.hero?.cta}]`} />
                    </div>
                    <div className="p-4 bg-black rounded-b-2xl text-white">
                      <p className="text-xl font-black mb-2 leading-tight">{result.hero?.headline}</p>
                      <p className="text-white/60 text-sm leading-relaxed mb-4">{result.hero?.subheadline}</p>
                      <button className="bg-white text-black text-sm font-bold px-6 py-2 rounded-full">{result.hero?.cta}</button>
                    </div>
                  </div>

                  {result.features?.length > 0 && (
                    <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-black/2 border-b border-black/6"><span className="text-sm font-semibold text-black">✨ 機能・メリット ({result.features.length}件)</span></div>
                      <div className="p-4 space-y-2">
                        {result.features.map((f: any, i: number) => (
                          <div key={i} className="flex gap-3 p-3 bg-black/2 rounded-xl">
                            <span className="text-xs font-bold text-black/30 mt-0.5 w-5 shrink-0">0{i + 1}</span>
                            <div><p className="text-sm font-semibold text-black">{f.title}</p><p className="text-xs text-black/50 mt-0.5">{f.desc}</p></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.testimonials?.length > 0 && (
                    <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-black/2 border-b border-black/6"><span className="text-sm font-semibold text-black">⭐ お客様の声 ({result.testimonials.length}件)</span></div>
                      <div className="p-4 space-y-3">
                        {result.testimonials.map((t: any, i: number) => (
                          <div key={i} className="p-4 bg-black/2 rounded-xl">
                            <div className="flex items-center gap-1 mb-2">{[1,2,3,4,5].map(s => <Star key={s} className="w-3.5 h-3.5 fill-black text-black" />)}</div>
                            <p className="text-sm text-black/70 italic mb-2">「{t.text}」</p>
                            <p className="text-xs font-semibold text-black/50">— {t.name}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.faq?.length > 0 && (
                    <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-black/2 border-b border-black/6"><span className="text-sm font-semibold text-black">❓ よくある質問 ({result.faq.length}件)</span></div>
                      <div className="p-4 space-y-2">
                        {result.faq.map((f: any, i: number) => (
                          <div key={i} className="p-3 bg-black/2 rounded-xl">
                            <p className="text-sm font-semibold text-black mb-1 flex gap-2"><HelpCircle className="w-4 h-4 shrink-0 text-black/40" />{f.q}</p>
                            <p className="text-xs text-black/60 ml-6 leading-relaxed">{f.a}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.finalCta && (
                    <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-black/2 border-b border-black/6"><span className="text-sm font-semibold text-black">🚀 最終CTA</span></div>
                      <div className="p-5 bg-black rounded-b-2xl text-center">
                        <p className="text-base font-black text-white mb-4">{result.finalCta?.headline}</p>
                        <div className="inline-block bg-white text-black text-sm font-bold px-8 py-3 rounded-full">{result.finalCta?.cta}</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
              <LayoutTemplate className="w-10 h-10 text-black/10 mx-auto mb-3" />
              <p className="text-sm text-black/30">設定を入力して「LPを生成」を押すと<br />ビジュアルLPプレビューが表示されます</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
