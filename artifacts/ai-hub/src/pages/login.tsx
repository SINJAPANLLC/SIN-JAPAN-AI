import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
      <path d="M14.982 9.67c-.02-2.018 1.647-2.993 1.722-3.04-0.94-1.374-2.398-1.562-2.915-1.58-1.24-.125-2.42.731-3.047.731-.627 0-1.595-.714-2.62-.695-1.343.02-2.587.784-3.278 1.987-1.398 2.427-.359 6.022.999 7.99.666.961 1.46 2.04 2.504 2.001 1.007-.04 1.388-.648 2.607-.648 1.22 0 1.563.648 2.626.627 1.083-.02 1.767-.978 2.425-1.944.766-1.115 1.082-2.194 1.1-2.249-.023-.012-2.1-.807-2.123-3.18zM12.99 3.44c.553-.67.926-1.599.824-2.525-.797.033-1.762.531-2.333 1.2-.512.59-.959 1.533-.839 2.437.888.068 1.795-.452 2.348-1.112z"/>
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M0 0h8.571v8.571H0z" fill="#F25022"/>
      <path d="M9.429 0H18v8.571H9.429z" fill="#7FBA00"/>
      <path d="M0 9.429h8.571V18H0z" fill="#00A4EF"/>
      <path d="M9.429 9.429H18V18H9.429z" fill="#FFB900"/>
    </svg>
  );
}

export default function Login() {
  const { login } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"email" | "password">("email");
  const [isPending, setIsPending] = useState(false);

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "email") {
      setStep("password");
      return;
    }
    setIsPending(true);
    try {
      await login({ email, password });
    } catch {
    } finally {
      setIsPending(false);
    }
  };

  const handleSocial = (provider: string) => {
    toast({ title: `${provider}ログインは近日公開予定です` });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-white px-4">
      <Link href="/" className="absolute top-4 left-4 md:left-6">
        <img
          src={`${import.meta.env.BASE_URL}images/logo.jpg`}
          alt="SIN JAPAN AI"
          className="h-8 w-auto mix-blend-multiply hover:opacity-70 transition-opacity"
        />
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-black">{t.login_title}</h1>
        </div>

        <div className="space-y-3 mb-6">
          <button
            onClick={() => handleSocial("Google")}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-black/12 bg-white hover:bg-black/3 transition-colors text-sm text-black font-medium"
          >
            <GoogleIcon />
            {t.continue_google}
          </button>
          <button
            onClick={() => handleSocial("Apple")}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-black/12 bg-white hover:bg-black/3 transition-colors text-sm text-black font-medium"
          >
            <AppleIcon />
            {t.continue_apple}
          </button>
          <button
            onClick={() => handleSocial("Microsoft")}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-black/12 bg-white hover:bg-black/3 transition-colors text-sm text-black font-medium"
          >
            <MicrosoftIcon />
            {t.continue_microsoft}
          </button>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 h-px bg-black/8" />
          <span className="text-xs text-black/30">{t.or}</span>
          <div className="flex-1 h-px bg-black/8" />
        </div>

        <form onSubmit={handleContinue} className="space-y-3">
          <div>
            <Input
              type="email"
              placeholder={t.email_placeholder}
              required
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (step === "password") setStep("email"); }}
              className="w-full rounded-xl border-black/15 bg-white text-black placeholder:text-black/30 h-12 px-4 focus-visible:ring-black/20"
            />
          </div>
          {step === "password" && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
              <Input
                type="password"
                placeholder={t.password_placeholder}
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border-black/15 bg-white text-black placeholder:text-black/30 h-12 px-4 focus-visible:ring-black/20"
              />
            </motion.div>
          )}
          <Button
            type="submit"
            className="w-full bg-black text-white hover:bg-black/80 h-12 rounded-xl text-sm font-medium"
            disabled={isPending}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : t.continue_btn}
          </Button>
        </form>

        <p className="text-center text-xs text-black/30 mt-6">
          {t.no_account}{" "}
          <Link href="/register" className="text-black hover:underline font-medium">
            {t.sign_up}
          </Link>
        </p>

        <p className="text-center text-xs text-black/40 mt-4">
          <Link href="/forgot-password" className="hover:text-black transition-colors">
            {t.forgot_password}
          </Link>
        </p>

        <p className="text-center text-xs text-black/25 mt-4">
          <Link href="/terms" className="hover:underline">{t.terms}</Link>
          {" "}|{" "}
          <Link href="/privacy" className="hover:underline">{t.privacy}</Link>
        </p>
      </motion.div>
    </div>
  );
}
