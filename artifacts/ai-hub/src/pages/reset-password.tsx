import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function ResetPassword() {
  const [, setLocation] = useLocation();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);

  const token = new URLSearchParams(window.location.search).get("token") || "";

  useEffect(() => {
    if (!token) { setTokenValid(false); return; }
    fetch(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => setTokenValid(d.valid))
      .catch(() => setTokenValid(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("パスワードは8文字以上で入力してください"); return; }
    if (password !== confirm) { setError("パスワードが一致しません"); return; }
    setIsPending(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "エラーが発生しました"); return; }
      setDone(true);
      setTimeout(() => setLocation("/login"), 3000);
    } catch {
      setError("通信エラーが発生しました");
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
        {tokenValid === null && (
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-black/30 mx-auto" />
          </div>
        )}

        {tokenValid === false && (
          <div className="text-center">
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-5" />
            <h1 className="text-xl font-bold text-black mb-3">リンクが無効です</h1>
            <p className="text-sm text-black/40 mb-8 leading-relaxed">
              リセットリンクの有効期限が切れているか、<br />
              すでに使用されています。
            </p>
            <Link href="/forgot-password">
              <Button className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium">
                もう一度リクエストする
              </Button>
            </Link>
          </div>
        )}

        {tokenValid === true && !done && (
          <>
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-black mb-2">新しいパスワードを設定</h1>
              <p className="text-sm text-black/40 leading-relaxed">8文字以上のパスワードを入力してください</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <Input
                type="password"
                placeholder="新しいパスワード（8文字以上）"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border-black/15 bg-white text-black placeholder:text-black/30 h-12 px-4 focus-visible:ring-black/20"
              />
              <Input
                type="password"
                placeholder="パスワードを再入力"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-xl border-black/15 bg-white text-black placeholder:text-black/30 h-12 px-4 focus-visible:ring-black/20"
              />
              {error && (
                <p className="text-xs text-red-500 px-1">{error}</p>
              )}
              <Button
                type="submit"
                className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium"
                disabled={isPending}
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "パスワードを変更する"}
              </Button>
            </form>
          </>
        )}

        {done && (
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-black mx-auto mb-5" />
            <h1 className="text-2xl font-bold text-black mb-3">パスワードを変更しました</h1>
            <p className="text-sm text-black/40 mb-8 leading-relaxed">
              新しいパスワードでログインできます。<br />
              まもなくログインページに移動します。
            </p>
            <Link href="/login">
              <Button className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium">
                ログインする
              </Button>
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
}
