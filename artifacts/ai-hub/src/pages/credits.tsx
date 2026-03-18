import { useGetCreditWallet, useListCreditTransactions } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Zap, ArrowDownLeft, ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { SquarePaymentModal } from "@/components/square-payment-modal";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

const txTypeLabel: Record<string, string> = {
  purchase: "購入",
  grant: "付与",
  use: "使用",
  usage: "使用",
  bonus: "ボーナス",
  refund: "返金",
  adjustment: "調整",
};

interface CreditPackage {
  id: string;
  credits: number;
  amountYen: number;
  label: string;
  badge?: string;
}

interface PaymentConfig {
  applicationId: string;
  locationId: string;
  squareJsUrl: string;
  isConfigured: boolean;
}

export default function Credits() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: transactions } = useListCreditTransactions({ query: { enabled: isAuthenticated } });

  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [squareConfig, setSquareConfig] = useState<PaymentConfig | null>(null);
  const [modal, setModal] = useState<{ open: boolean; pkg: CreditPackage } | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    fetch("/api/payments/config").then(r => r.json()).then(setSquareConfig).catch(() => {});
    fetch("/api/payments/credit-packages").then(r => r.json()).then(setPackages).catch(() => {});
  }, []);

  if (!isAuthenticated) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-sm text-black/50 mb-4">クレジットを確認するにはログインが必要です</p>
            <button
              onClick={() => navigate("/login")}
              className="px-5 py-2.5 bg-black text-white text-sm rounded-xl hover:bg-black/85 transition-colors"
            >
              ログイン
            </button>
          </div>
        </div>
      </AppSidebarLayout>
    );
  }

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/credits/wallet"] });
    queryClient.invalidateQueries({ queryKey: ["/api/credits/transactions"] });
  };

  return (
    <AppSidebarLayout>
      <div className="max-w-lg mx-auto px-4 py-10">

        {/* 残高 */}
        <div className="text-center mb-10">
          <p className="text-xs text-black/35 uppercase tracking-widest mb-2">残高</p>
          <div className="flex items-center justify-center gap-2">
            <Zap className="w-5 h-5 text-black/40" />
            <span className="text-5xl font-bold text-black tabular-nums">
              {(wallet?.balance ?? 0).toLocaleString()}
            </span>
          </div>
          <p className="text-xs text-black/30 mt-2">クレジット</p>
        </div>

        {/* 購入パッケージ */}
        <div className="mb-3">
          <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">クレジットを追加</p>
          <div className="space-y-2">
            {packages.map(pkg => {
              const perCredit = (pkg.amountYen / pkg.credits).toFixed(1);
              return (
                <button
                  key={pkg.id}
                  onClick={() => setModal({ open: true, pkg })}
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-xl border border-black/10 hover:border-black/25 hover:bg-black/2 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-black/35" />
                      <span className="text-base font-semibold text-black tabular-nums">
                        {pkg.credits.toLocaleString()}
                      </span>
                      <span className="text-xs text-black/35">CR</span>
                    </div>
                    {pkg.badge && (
                      <span className="text-[10px] font-bold bg-black text-white px-1.5 py-0.5 rounded-full">
                        {pkg.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-black/30">¥{perCredit}/CR</span>
                    <span className="text-sm font-semibold text-black">
                      ¥{pkg.amountYen.toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* サブスク誘導 */}
        <div className="flex items-center gap-3 px-4 py-3 bg-black/3 rounded-xl mb-8">
          <p className="text-xs text-black/50 flex-1 min-w-0">
            サブスクなら <strong className="text-black/70">最大 54% お得</strong>
          </p>
          <a href="/plans" className="text-xs font-medium text-black hover:underline underline-offset-2 flex-shrink-0 whitespace-nowrap">
            プランを見る →
          </a>
        </div>

        {/* 取引履歴（折りたたみ） */}
        <button
          onClick={() => setShowHistory(v => !v)}
          className="w-full flex items-center justify-between py-2 text-xs font-semibold text-black/35 uppercase tracking-widest hover:text-black/60 transition-colors"
        >
          <span>取引履歴</span>
          {showHistory
            ? <ChevronUp className="w-3.5 h-3.5" />
            : <ChevronDown className="w-3.5 h-3.5" />
          }
        </button>

        {showHistory && (
          <div className="mt-2 space-y-1.5">
            {!transactions?.length ? (
              <p className="text-center py-8 text-xs text-black/25">取引履歴はありません</p>
            ) : (
              transactions.map((tx: any) => (
                <div key={tx.id} className="flex items-center gap-3 px-4 py-3 rounded-xl border border-black/6">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tx.amount > 0 ? "bg-black/8" : "bg-red-50"
                  }`}>
                    {tx.amount > 0
                      ? <ArrowDownLeft className="w-3.5 h-3.5 text-black/50" />
                      : <ArrowUpRight className="w-3.5 h-3.5 text-red-400" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-black font-medium">
                      {txTypeLabel[tx.type] ?? tx.type}
                      {tx.note && <span className="text-black/30 font-normal ml-1.5 text-xs">{tx.note}</span>}
                    </p>
                    <p className="text-xs text-black/25">
                      {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true, locale: ja })}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-sm font-semibold ${tx.amount > 0 ? "text-black" : "text-red-500"}`}>
                      {tx.amount > 0 ? "+" : ""}{tx.amount.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-black/25">残 {tx.balanceAfter.toLocaleString()}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

      </div>

      {modal && squareConfig && (
        <SquarePaymentModal
          isOpen={modal.open}
          onClose={() => setModal(null)}
          onSuccess={() => { handleSuccess(); setModal(null); }}
          config={squareConfig}
          paymentType="credit_purchase"
          packageId={modal.pkg.id}
          amountYen={modal.pkg.amountYen}
          credits={modal.pkg.credits}
          label={modal.pkg.label}
        />
      )}
    </AppSidebarLayout>
  );
}
