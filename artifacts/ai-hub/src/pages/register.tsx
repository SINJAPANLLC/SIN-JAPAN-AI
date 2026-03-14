import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Mail, Lock, User as UserIcon, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    try {
      await register({ name, email, password });
    } catch (error) {
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center relative overflow-hidden bg-background">
      <Link href="/" className="absolute top-8 left-8 z-20 flex items-center gap-2 group">
        <img 
          src={`${import.meta.env.BASE_URL}images/logo-mark.png`} 
          alt="AI Hub" 
          className="w-7 h-7 brightness-0"
        />
        <span className="font-bold text-lg tracking-tight text-black">AIHub</span>
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="z-10 w-full max-w-sm px-4 py-12"
      >
        <Card className="border-black/10 bg-card shadow-2xl">
          <CardHeader className="space-y-1 pb-5">
            <CardTitle className="text-2xl font-bold text-center text-black">アカウント作成</CardTitle>
            <CardDescription className="text-center text-black/40 text-sm">
              すべての AI を一か所で利用開始
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-black/60 text-sm">お名前</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                  <Input 
                    id="name" 
                    placeholder="山田 太郎" 
                    required 
                    className="pl-9 bg-black/5 border-black/10 focus-visible:ring-white/30 text-foreground placeholder:text-black/20"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-black/60 text-sm">メールアドレス</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="you@example.com" 
                    required 
                    className="pl-9 bg-black/5 border-black/10 focus-visible:ring-white/30 text-foreground placeholder:text-black/20"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-black/60 text-sm">パスワード</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
                  <Input 
                    id="password" 
                    type="password" 
                    required 
                    className="pl-9 bg-black/5 border-black/10 focus-visible:ring-white/30 text-black"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <Button 
                type="submit" 
                className="w-full bg-black text-foreground hover:bg-black/90 h-10 text-sm font-medium mt-1" 
                disabled={isPending}
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "新規登録"}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex justify-center border-t border-black/6 pt-5">
            <p className="text-sm text-black/35">
              すでにアカウントをお持ちの方は{" "}
              <Link href="/login" className="text-black hover:underline font-medium">
                ログイン
              </Link>
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
}
