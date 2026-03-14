import { useState } from "react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/language-context";

export default function ForgotPassword() {
  const { lang } = useLanguage();
  const [email, setEmail] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsPending(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "エラーが発生しました");
        return;
      }
      setSent(true);
    } catch {
      setError("通信エラーが発生しました。しばらく後にお試しください。");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-white px-4">
      <Link href="/" className="absolute top-8 left-8">
        <img
          src={`${import.meta.env.BASE_URL}images/logo.jpg`}
          alt="SIN JAPAN AI"
          className="h-7 w-auto mix-blend-multiply hover:opacity-70 transition-opacity"
        />
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        {sent ? (
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-black mx-auto mb-5" />
            <h1 className="text-2xl font-bold text-black mb-3">メールを送信しました</h1>
            <p className="text-sm text-black/40 mb-8 leading-relaxed">
              <span className="text-black font-medium">{email}</span> に<br />
              パスワード再設定用のリンクを送りました。<br />
              メールをご確認ください。<br />
              <span className="text-black/30 text-xs">（迷惑メールフォルダもご確認ください）</span>
            </p>
            <Link href="/login">
              <Button className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium">
                ログインに戻る
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-black mb-2">パスワードを忘れた方</h1>
              <p className="text-sm text-black/40 leading-relaxed">
                ご登録のメールアドレスを入力してください。<br />
                パスワード再設定用のリンクをお送りします。
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <Input
                type="email"
                placeholder="メールアドレス"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border-black/15 bg-white text-black placeholder:text/30 h-12 px-4 focus-visible:ring-black/20"
              />
              {error && (
                <p className="text-xs text-red-500 px-1">{error}</p>
              )}
              <Button
                type="submit"
                className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium"
                disabled={isPending}
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "送信する"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <Link href="/login" className="inline-flex items-center gap-1.5 text-xs text-black/40 hover:text-black transition-colors">
                <ArrowLeft className="w-3.5 h-3.5" />
                ログインに戻る
              </Link>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
