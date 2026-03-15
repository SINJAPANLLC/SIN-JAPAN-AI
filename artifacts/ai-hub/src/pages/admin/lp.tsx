import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { LayoutTemplate, Sparkles, Copy, Check, Star, HelpCircle, ChevronDown, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return <button onClick={copy} className="p-1.5 text-black/30 hover:text-black transition-colors">{copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}</button>;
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

export default function AdminLp() {
  const { toast } = useToast();
  const [form, setForm] = useState({ product: "", targetCustomer: "", usp: "", price: "", cta: "今すぐ始める" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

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
      setResult(await res.json());
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><LayoutTemplate className="w-5 h-5" /> LP生成・投稿</h1>
        <p className="text-black/40 text-sm mt-1">AIによるランディングページコピー・セクション構成の自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-2xl p-5 h-fit">
          <h3 className="text-sm font-semibold text-black mb-4">LP設定</h3>
          <div className="space-y-4">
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
                placeholder="例: &#10;• 30以上のAIモデルを1つのプラットフォームで&#10;• 日本語完全対応&#10;• クレジット制で使った分だけ課金"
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
            <button onClick={generate} disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
              <Sparkles className="w-4 h-4" /> {loading ? "生成中..." : "LPコピーを生成"}
            </button>
          </div>
        </div>

        {/* Result */}
        <div className="lg:col-span-3 space-y-4">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-12 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">LPコピーを生成中...</p>
            </div>
          )}

          {result && !loading && (
            <>
              {/* Hero */}
              <Section title="🎯 ヒーローセクション">
                <div className="bg-black rounded-xl p-6 text-white mb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-2xl font-black leading-tight mb-2">{result.hero?.headline}</p>
                      <p className="text-white/70 text-sm leading-relaxed">{result.hero?.subheadline}</p>
                      <div className="mt-4 inline-block bg-white text-black text-sm font-bold px-6 py-2.5 rounded-full">{result.hero?.cta}</div>
                    </div>
                    <CopyBtn text={`${result.hero?.headline}\n${result.hero?.subheadline}\n\n[${result.hero?.cta}]`} />
                  </div>
                </div>
              </Section>

              {/* Features */}
              {result.features?.length > 0 && (
                <Section title="✨ 特徴・メリット">
                  <div className="grid grid-cols-1 gap-2">
                    {result.features.map((f: any, i: number) => (
                      <div key={i} className="flex gap-3 p-3 bg-black/2 rounded-xl">
                        <span className="text-black font-bold text-sm shrink-0">0{i + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-black">{f.title}</p>
                          <p className="text-xs text-black/55 mt-0.5">{f.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* Testimonials */}
              {result.testimonials?.length > 0 && (
                <Section title="⭐ お客様の声">
                  <div className="space-y-2">
                    {result.testimonials.map((t: any, i: number) => (
                      <div key={i} className="p-4 bg-black/2 rounded-xl">
                        <div className="flex items-center gap-1 mb-2">
                          {[1,2,3,4,5].map(s => <Star key={s} className="w-3.5 h-3.5 fill-black text-black" />)}
                        </div>
                        <p className="text-sm text-black/70 italic mb-2">「{t.text}」</p>
                        <p className="text-xs font-semibold text-black/50">— {t.name}</p>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* FAQ */}
              {result.faq?.length > 0 && (
                <Section title="❓ よくある質問">
                  <div className="space-y-2">
                    {result.faq.map((f: any, i: number) => (
                      <div key={i} className="p-3 bg-black/2 rounded-xl">
                        <p className="text-sm font-semibold text-black mb-1 flex gap-2"><HelpCircle className="w-4 h-4 shrink-0 text-black/40" />{f.q}</p>
                        <p className="text-xs text-black/60 ml-6">{f.a}</p>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {/* Final CTA */}
              {result.finalCta && (
                <Section title="🚀 最終CTA">
                  <div className="bg-black/4 rounded-xl p-5 text-center">
                    <p className="text-base font-bold text-black mb-3">{result.finalCta?.headline}</p>
                    <div className="inline-block bg-black text-white text-sm font-bold px-8 py-3 rounded-full">{result.finalCta?.cta}</div>
                  </div>
                </Section>
              )}
            </>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center text-black/30 text-sm">
              設定を入力して「LPコピーを生成」を押してください
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
