import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Mail, Sparkles, Copy, Check, Send, RefreshCw, Monitor, Code2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const EMAIL_TYPES = ["新規営業", "フォローアップ", "ニュースレター", "アンケート依頼", "感謝メール", "再アプローチ"];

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

function buildHtml(subject: string, body: string, ps: string, toName: string, company: string) {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title>
<style>
  body{margin:0;padding:0;background:#f5f5f5;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif}
  .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .header{background:#000;padding:24px 32px;display:flex;align-items:center;gap:12px}
  .header-logo{color:#fff;font-weight:900;font-size:16px;letter-spacing:0.04em}
  .body{padding:36px 32px}
  .greeting{font-size:15px;color:#111;margin-bottom:24px;line-height:1.7}
  .content{font-size:14px;color:#333;line-height:1.8;white-space:pre-wrap;margin-bottom:24px}
  .cta{display:inline-block;background:#000;color:#fff;text-decoration:none;padding:12px 28px;border-radius:6px;font-size:14px;font-weight:700;margin-bottom:24px}
  .ps{font-size:13px;color:#888;border-top:1px solid #eee;padding-top:20px;margin-top:8px;font-style:italic}
  .footer{background:#f9f9f9;padding:20px 32px;border-top:1px solid #eee;font-size:11px;color:#aaa;line-height:1.8}
  .footer a{color:#888;text-decoration:none}
  .social{display:flex;gap:10px;margin-top:10px}
  .social-icon{width:28px;height:28px;background:#e5e5e5;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;text-decoration:none;color:#666}
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <div class="header-logo">SIN JAPAN AI</div>
  </div>
  <div class="body">
    <p class="greeting">${toName || "ご担当者"}様<br>いつもお世話になっております。<br>SIN JAPAN AI の担当者でございます。</p>
    <p class="content">${body.replace(/\n/g, "<br>")}</p>
    <a class="cta" href="https://sinjapanai.com">詳細を確認する →</a>
    ${ps ? `<div class="ps">P.S. ${ps}</div>` : ""}
  </div>
  <div class="footer">
    <strong>SIN JAPAN AI LLC</strong><br>
    info@sinjapanai.com · sinjapanai.com<br>
    <div class="social">
      <a class="social-icon" href="#">X</a>
      <a class="social-icon" href="#">in</a>
    </div>
    <br>
    <a href="#">配信停止</a> | <a href="#">プライバシーポリシー</a>
  </div>
</div>
</body>
</html>`;
}

export default function AdminEmailGen() {
  const { toast } = useToast();
  const [form, setForm] = useState({ emailType: "新規営業", targetCompany: "", targetPerson: "", product: "", goal: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<"preview" | "html" | "text">("preview");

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

  const plainText = result ? `件名: ${result.subject}\n\n${result.body}${result.ps ? `\n\nP.S. ${result.ps}` : ""}` : "";
  const htmlCode = result ? buildHtml(result.subject ?? "", result.body ?? "", result.ps ?? "", form.targetPerson, form.targetCompany) : "";

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Mail className="w-5 h-5 text-black/40" /> メール生成・営業</h1>
        <p className="text-black/40 text-sm mt-1">AIによる営業メール・アウトリーチメールの自動生成とHTMLプレビュー</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5">
            <h3 className="text-sm font-semibold text-black mb-4">メール設定</h3>
            <div className="space-y-4">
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
              <button onClick={generate} disabled={loading || !form.product.trim()}
                className="w-full flex items-center justify-center gap-2 bg-black text-white font-medium py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
                {loading ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</> : <><Sparkles className="w-4 h-4" />メール生成</>}
              </button>
            </div>
          </div>

          {history.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-4">
              <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-2">生成履歴</p>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {history.map(h => (
                  <button key={h.id} onClick={() => { setForm({ emailType: h.emailType, targetCompany: h.targetCompany, targetPerson: h.targetPerson, product: h.product, goal: h.goal }); setResult(h.result); }}
                    className="w-full text-left p-2.5 rounded-xl bg-black/2 hover:bg-black/4 transition-colors">
                    <p className="text-xs font-medium text-black">{h.emailType} — {h.targetCompany || "未指定"}</p>
                    <p className="text-[10px] text-black/40 truncate">{h.result.subject}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-3">
          {loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-black/40">メールを生成中...</p>
            </div>
          )}

          {result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
              {/* Toolbar */}
              <div className="px-4 py-3 border-b border-black/6 flex items-center gap-2 flex-wrap">
                <Mail className="w-4 h-4 text-black/30" />
                <span className="text-sm font-semibold text-black">メールプレビュー</span>
                <div className="flex items-center gap-1 ml-auto bg-black/5 rounded-xl p-1">
                  <button onClick={() => setViewMode("preview")}
                    className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-all ${viewMode === "preview" ? "bg-white shadow text-black" : "text-black/40 hover:text-black"}`}>
                    <Monitor className="w-3.5 h-3.5" />プレビュー
                  </button>
                  <button onClick={() => setViewMode("text")}
                    className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-all ${viewMode === "text" ? "bg-white shadow text-black" : "text-black/40 hover:text-black"}`}>
                    <Mail className="w-3.5 h-3.5" />テキスト
                  </button>
                  <button onClick={() => setViewMode("html")}
                    className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg transition-all ${viewMode === "html" ? "bg-white shadow text-black" : "text-black/40 hover:text-black"}`}>
                    <Code2 className="w-3.5 h-3.5" />HTML
                  </button>
                </div>
                <button onClick={generate} className="text-black/30 hover:text-black transition-colors p-1.5"><RefreshCw className="w-3.5 h-3.5" /></button>
              </div>

              {/* Subject bar */}
              <div className="px-4 py-2.5 border-b border-black/4 bg-black/1 flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 text-xs text-black/35 mb-0.5">
                    <span className="font-medium text-black/50 w-8">件名</span>
                    <span className="font-semibold text-black text-sm">{result.subject}</span>
                  </div>
                  <div className="flex items-baseline gap-2 text-xs text-black/35">
                    <span className="font-medium w-8">差出人</span>
                    <span>SIN JAPAN AI &lt;info@sinjapanai.com&gt;</span>
                  </div>
                  {form.targetCompany && (
                    <div className="flex items-baseline gap-2 text-xs text-black/35">
                      <span className="font-medium w-8">宛先</span>
                      <span>{form.targetPerson ? `${form.targetPerson} (${form.targetCompany})` : form.targetCompany}</span>
                    </div>
                  )}
                </div>
                <CopyBtn text={plainText} label="全文コピー" />
              </div>

              {viewMode === "preview" && (
                <div className="bg-gray-50">
                  {/* Gmail-style email render */}
                  <div className="max-w-2xl mx-auto my-4 bg-white rounded-lg overflow-hidden border border-black/6">
                    {/* Email header (brand) */}
                    <div className="bg-black px-8 py-5 flex items-center gap-3">
                      <span className="text-white font-black text-base tracking-tight">SIN JAPAN AI</span>
                    </div>
                    {/* Body */}
                    <div className="px-8 py-7">
                      <p className="text-sm text-black/70 mb-5 leading-relaxed">
                        {form.targetPerson || "ご担当者"}様<br />
                        いつもお世話になっております。<br />
                        SIN JAPAN AI の担当者でございます。
                      </p>
                      <div className="text-sm text-black leading-loose whitespace-pre-wrap mb-6">{result.body}</div>
                      <a href="#" onClick={e => e.preventDefault()} className="inline-block bg-black text-white text-sm font-bold px-6 py-2.5 rounded-lg no-underline">
                        詳細を確認する →
                      </a>
                      {result.ps && (
                        <div className="mt-7 pt-5 border-t border-black/8">
                          <p className="text-sm text-black/50 italic">P.S. {result.ps}</p>
                        </div>
                      )}
                    </div>
                    {/* Footer */}
                    <div className="bg-gray-50 px-8 py-5 border-t border-black/6">
                      <p className="text-xs text-black/30 leading-relaxed">
                        <strong className="text-black/50">SIN JAPAN AI LLC</strong><br />
                        info@sinjapanai.com · sinjapanai.com<br />
                        <a href="#" onClick={e => e.preventDefault()} className="underline hover:text-black/60">配信停止</a> | <a href="#" onClick={e => e.preventDefault()} className="underline hover:text-black/60">プライバシーポリシー</a>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {viewMode === "text" && (
                <div className="p-5">
                  <div className="bg-black/2 rounded-xl p-5 font-mono text-sm text-black/70 whitespace-pre-wrap leading-relaxed max-h-[480px] overflow-y-auto">
                    {plainText}
                  </div>
                </div>
              )}

              {viewMode === "html" && (
                <div className="p-5">
                  <div className="bg-gray-950 rounded-xl p-4 max-h-[480px] overflow-y-auto">
                    <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap break-all leading-relaxed">{htmlCode}</pre>
                  </div>
                  <div className="flex justify-end mt-2">
                    <CopyBtn text={htmlCode} label="HTMLをコピー" />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="px-4 py-3 border-t border-black/6 flex gap-2 flex-wrap">
                <button className="flex items-center gap-1.5 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
                  <Send className="w-3.5 h-3.5" /> テスト送信
                </button>
                <CopyBtn text={viewMode === "html" ? htmlCode : plainText} label={viewMode === "html" ? "HTMLコピー" : "テキストコピー"} />
              </div>
            </div>
          )}

          {!result && !loading && (
            <div className="bg-white border border-black/8 rounded-2xl p-16 text-center">
              <Mail className="w-10 h-10 text-black/10 mx-auto mb-3" />
              <p className="text-sm text-black/30">設定を入力して「メール生成」を押すと<br />HTMLデザインのメールプレビューが表示されます</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
