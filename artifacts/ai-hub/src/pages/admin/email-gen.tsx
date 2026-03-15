import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Mail, Sparkles, Copy, Check, Send, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const EMAIL_TYPES = ["新規営業", "フォローアップ", "ニュースレター", "アンケート依頼", "感謝メール", "再アプローチ"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return <button onClick={copy} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">{copied ? <><Check className="w-3.5 h-3.5 text-green-500" />コピー済み</> : <><Copy className="w-3.5 h-3.5" />コピー</>}</button>;
}

export default function AdminEmailGen() {
  const { toast } = useToast();
  const [form, setForm] = useState({ emailType: "新規営業", targetCompany: "", targetPerson: "", product: "", goal: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const generate = async () => {
    if (!form.product.trim()) { toast({ title: "提案内容を入力してください", variant: "destructive" }); return; }
    setLoading(true); setResult(null);
    try {
      const res = await fetch("/api/admin/generate/email", {
        method: "POST", headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      setResult(data);
      setHistory(h => [{ ...form, result: data, id: Date.now() }, ...h].slice(0, 10));
    } catch { toast({ title: "生成に失敗しました", variant: "destructive" }); }
    setLoading(false);
  };

  const fullEmail = result ? `件名: ${result.subject}\n\n${result.body}${result.ps ? `\n\nP.S. ${result.ps}` : ""}` : "";

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Mail className="w-5 h-5" /> メール生成・営業</h1>
        <p className="text-black/40 text-sm mt-1">AIによる営業メール・ステップメール・アウトリーチメールの自動生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-black mb-4">メール設定</h3>
            <div className="space-y-4">
              {/* Email Type */}
              <div>
                <label className="text-xs font-medium text-black/50 mb-2 block">メール種別</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {EMAIL_TYPES.map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, emailType: t }))}
                      className={`text-xs py-2 rounded-xl border transition-all ${form.emailType === t ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{t}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">送付先企業名</label>
                <input value={form.targetCompany} onChange={e => setForm(f => ({ ...f, targetCompany: e.target.value }))}
                  placeholder="例: 株式会社〇〇" className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">担当者名</label>
                <input value={form.targetPerson} onChange={e => setForm(f => ({ ...f, targetPerson: e.target.value }))}
                  placeholder="例: 田中様" className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">提案内容・サービス</label>
                <textarea value={form.product} onChange={e => setForm(f => ({ ...f, product: e.target.value }))} rows={3}
                  placeholder="例: AI活用によるコスト削減支援サービス。月額〇〇円から..."
                  className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">このメールの目的</label>
                <input value={form.goal} onChange={e => setForm(f => ({ ...f, goal: e.target.value }))}
                  placeholder="例: 初回打ち合わせのアポを獲得する" className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
              </div>
              <button onClick={generate} disabled={loading}
                className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-3 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
                <Sparkles className="w-4 h-4" /> {loading ? "生成中..." : "メール生成"}
              </button>
            </div>
          </div>

          {/* History */}
          {history.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-4">
              <p className="text-xs font-semibold text-black/40 mb-2">生成履歴</p>
              <div className="space-y-1.5">
                {history.map(h => (
                  <button key={h.id} onClick={() => { setForm({ emailType: h.emailType, targetCompany: h.targetCompany, targetPerson: h.targetPerson, product: h.product, goal: h.goal }); setResult(h.result); }}
                    className="w-full text-left p-2.5 rounded-xl bg-black/2 hover:bg-black/4 transition-colors">
                    <p className="text-xs font-medium text-black">{h.emailType} — {h.targetCompany || "未指定"}</p>
                    <p className="text-xs text-black/40 truncate">{h.result.subject}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-3">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-12 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">メールを生成中...</p>
            </div>
          )}
          {result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
              {/* Email Header */}
              <div className="px-5 py-4 border-b border-black/6 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-black/40" />
                  <span className="text-sm font-semibold text-black">メールプレビュー</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={generate} className="text-black/30 hover:text-black transition-colors p-1.5"><RefreshCw className="w-3.5 h-3.5" /></button>
                  <CopyBtn text={fullEmail} />
                </div>
              </div>
              {/* Subject */}
              <div className="px-5 py-3 border-b border-black/4 bg-black/1">
                <p className="text-xs text-black/40 mb-0.5">件名</p>
                <p className="text-sm font-semibold text-black">{result.subject}</p>
              </div>
              {/* Body */}
              <div className="px-5 py-5">
                <p className="text-sm text-black leading-relaxed whitespace-pre-wrap">{result.body}</p>
                {result.ps && (
                  <div className="mt-5 pt-4 border-t border-black/6">
                    <p className="text-sm text-black/60 italic">P.S. {result.ps}</p>
                  </div>
                )}
              </div>
              {/* Actions */}
              <div className="px-5 py-4 border-t border-black/6 flex gap-3">
                <button className="flex items-center gap-1.5 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
                  <Send className="w-3.5 h-3.5" /> テスト送信
                </button>
                <CopyBtn text={fullEmail} />
              </div>
            </div>
          )}
          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center text-black/30 text-sm">
              設定を入力して「メール生成」を押してください
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
