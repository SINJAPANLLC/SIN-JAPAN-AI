import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Zap } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useGetCreditWallet } from "@workspace/api-client-react";

interface PageLayoutProps {
  children: ReactNode;
}

const PAGE_TITLES: Record<string, string> = {
  "/profile":   "プロフィール",
  "/credits":   "クレジット",
  "/plans":     "料金プラン",
  "/settings":  "設定",
  "/help":      "ヘルプ",
};

export function PageLayout({ children }: PageLayoutProps) {
  const { isAuthenticated } = useAuth();
  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const [location] = useLocation();

  const title = PAGE_TITLES[location] ?? "";

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="flex items-center justify-between px-4 py-3 border-b border-black/6 bg-white sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Link href="/chat">
            <button className="w-8 h-8 flex items-center justify-center rounded-lg text-black/35 hover:text-black hover:bg-black/6 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </button>
          </Link>
          {title && (
            <span className="text-sm font-semibold text-black">{title}</span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {wallet && (
            <Link href="/credits">
              <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors">
                <Zap className="w-3.5 h-3.5" />
                <span className="font-mono">{wallet.balance.toLocaleString()}</span>
              </button>
            </Link>
          )}
          <Link href="/chat">
            <img
              src={`${import.meta.env.BASE_URL}images/logo-icon.png`}
              alt="SIN JAPAN AI"
              className="h-7 w-auto hover:opacity-70 transition-opacity mix-blend-multiply"
            />
          </Link>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}
