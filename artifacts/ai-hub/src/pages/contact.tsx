import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Send, CheckCircle2, Loader2, MessageSquare } from "lucide-react";

const CATEGORIES = [
  { value: "general", label: "一般的なお問い合わせ" },
  { value: "billing", label: "お支払い・クレジット" },
  { value: "technical", label: "技術的な問題" },
  { value: "account", label: "アカウント・登録" },
  { value: "feature", label: "機能・要望" },
  { value: "other", label: "その他" },
];

export default function Contact() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: (user as any)?.name || "",
    email: (user as any)?.email || "",
    category: "general",
    subject: "",
    body: "",
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState<number | null>(null);

  function change(k: string, v: string) {
    setForm(f => ({ ...f, [k]: v }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.email || !form.subject || !form.body) {
      toast({ title: "必須項目を入力してください", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          userId: (user as any)?.id || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "送信に失敗しました");
      setTicketId(json.ticketId);
      setSubmitted(true);
    } catch (err: any) {
      toast({ title: "エラー", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div style={{ minHeight: "100vh", background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 20px" }}>
        <div style={{ maxWidth: 480, width: "100%", textAlign: "center" }}>
          <div style={{ width: 64, height: 64, background: "#000", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 24px" }}>
            <CheckCircle2 size={32} color="#fff" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#000", margin: "0 0 8px" }}>お問い合わせを受け付けました</h1>
          {ticketId && (
            <p style={{ fontSize: 13, color: "#999", margin: "0 0 16px" }}>受付番号: <strong style={{ color: "#333" }}>#{ticketId}</strong></p>
          )}
          <p style={{ fontSize: 15, color: "#555", lineHeight: 1.7, margin: "0 0 32px" }}>
            ご入力のメールアドレスに確認メールをお送りしました。<br />
            通常 1〜3 営業日以内にご返答いたします。
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/">
              <button style={{ padding: "11px 24px", background: "#000", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
                トップに戻る
              </button>
            </Link>
            <button
              onClick={() => { setSubmitted(false); setForm(f => ({ ...f, subject: "", body: "" })); }}
              style={{ padding: "11px 24px", background: "#fff", color: "#333", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}
            >
              別のお問い合わせを送る
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#fff", fontFamily: "-apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif" }}>
      {/* Header */}
      <div style={{ borderBottom: "1px solid #ebebeb", padding: "16px 24px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, background: "#fff", zIndex: 10 }}>
        <Link href="/">
          <button style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6, color: "#666", fontSize: 14, padding: "6px 0" }}>
            <ArrowLeft size={16} />
            戻る
          </button>
        </Link>
        <div style={{ flex: 1, textAlign: "center" }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#000" }}>SIN JAPAN AI</span>
        </div>
        <div style={{ width: 60 }} />
      </div>

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "40px 24px 80px" }}>
        {/* Title */}
        <div style={{ marginBottom: 36 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
            <div style={{ width: 44, height: 44, background: "#000", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <MessageSquare size={20} color="#fff" />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: "#000", margin: 0 }}>お問い合わせ</h1>
              <p style={{ fontSize: 13, color: "#999", margin: 0 }}>Contact Us</p>
            </div>
          </div>
          <p style={{ fontSize: 14, color: "#555", lineHeight: 1.75, margin: 0 }}>
            ご質問・ご要望・技術的な問題など、お気軽にお問い合わせください。<br />
            通常 1〜3 営業日以内にご返答いたします。
          </p>
        </div>

        {/* Info cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 32 }}>
          <div style={{ border: "1.5px solid #ebebeb", borderRadius: 12, padding: "16px 18px" }}>
            <div style={{ fontSize: 12, color: "#999", marginBottom: 4 }}>メール</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#000" }}>info@sinjapanai.com</div>
          </div>
          <div style={{ border: "1.5px solid #ebebeb", borderRadius: 12, padding: "16px 18px" }}>
            <div style={{ fontSize: 12, color: "#999", marginBottom: 4 }}>返答時間</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#000" }}>1〜3 営業日</div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#333", display: "block", marginBottom: 6 }}>お名前</label>
              <input
                type="text"
                value={form.name}
                onChange={e => change("name", e.target.value)}
                placeholder="山田 太郎"
                style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: "#000" }}
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: "#333", display: "block", marginBottom: 6 }}>
                メールアドレス <span style={{ color: "#e00" }}>*</span>
              </label>
              <input
                type="email"
                value={form.email}
                onChange={e => change("email", e.target.value)}
                required
                placeholder="example@email.com"
                style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: "#000" }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#333", display: "block", marginBottom: 6 }}>カテゴリ</label>
            <select
              value={form.category}
              onChange={e => change("category", e.target.value)}
              style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: "#000", cursor: "pointer" }}
            >
              {CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#333", display: "block", marginBottom: 6 }}>
              件名 <span style={{ color: "#e00" }}>*</span>
            </label>
            <input
              type="text"
              value={form.subject}
              onChange={e => change("subject", e.target.value)}
              required
              placeholder="お問い合わせの件名を入力してください"
              style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: "#000" }}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#333", display: "block", marginBottom: 6 }}>
              お問い合わせ内容 <span style={{ color: "#e00" }}>*</span>
            </label>
            <textarea
              value={form.body}
              onChange={e => change("body", e.target.value)}
              required
              rows={6}
              placeholder="詳細をご記入ください。再現手順、エラーメッセージ等があればご記載いただけると対応がスムーズです。"
              style={{ width: "100%", padding: "11px 14px", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff", color: "#000", resize: "vertical", fontFamily: "inherit", lineHeight: 1.7 }}
            />
          </div>

          <div style={{ fontSize: 12, color: "#aaa", lineHeight: 1.6 }}>
            送信することで、<Link href="/privacy"><span style={{ color: "#555", textDecoration: "underline", cursor: "pointer" }}>プライバシーポリシー</span></Link>および
            <Link href="/terms"><span style={{ color: "#555", textDecoration: "underline", cursor: "pointer" }}>利用規約</span></Link>に同意したものとみなします。
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "14px 28px", background: loading ? "#999" : "#000", color: "#fff", border: "none", borderRadius: 12,
              fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, transition: "background 0.2s"
            }}
          >
            {loading ? <Loader2 size={18} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={18} />}
            {loading ? "送信中..." : "送信する"}
          </button>
        </form>

        {/* Help link */}
        <div style={{ marginTop: 40, padding: "20px 24px", background: "#f9f9f9", borderRadius: 14, textAlign: "center" }}>
          <p style={{ fontSize: 14, color: "#555", margin: "0 0 12px", lineHeight: 1.65 }}>
            よくある質問はヘルプセンターで解決できるかもしれません。
          </p>
          <Link href="/help">
            <button style={{ padding: "10px 20px", background: "#fff", color: "#000", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              ヘルプセンターを見る
            </button>
          </Link>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
