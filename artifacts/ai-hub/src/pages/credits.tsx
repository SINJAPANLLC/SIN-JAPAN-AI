import { useGetCreditWallet, useListCreditTransactions } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRight, ArrowDownLeft, Zap, ShoppingCart } from "lucide-react";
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

  useEffect(() => {
    fetch("/api/payments/config").then(r => r.json()).then(setSquareConfig).catch(() => {});
    fetch("/api/payments/credit-packages").then(r => r.json()).then(setPackages).catch(() => {});
  }, []);

  if (!isAuthenticated) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-lg font-semibold mb-3 text-black">クレジットを確認するにはログインが必要です</h2>
            <Button onClick={() => navigate("/login")} className="bg-black text-white hover:bg-black/85">ログイン</Button>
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
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <Zap className="w-6 h-6 text-black/60" />
            クレジット
          </h1>
          <p className="text-black/35 mt-1 text-sm">SIN JAPAN AI クレジットの管理</p>
        </div>

        {/* ウォレット統計 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {[
            { label: "残高", val: wallet?.balance ?? 0, sub: "利用可能クレジット" },
            { label: "累計獲得", val: wallet?.lifetimePurchased ?? 0, sub: "合計獲得クレジット" },
            { label: "累計使用", val: wallet?.lifetimeUsed ?? 0, sub: "合計使用クレジット" },
          ].map(({ label, val, sub }) => (
            <div key={label} className="bg-card border border-black/8 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2 text-black/40">
                <Zap className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
              </div>
              <div className="text-4xl font-bold text-black">{val.toLocaleString()}</div>
              <div className="text-xs text-black/30 mt-1">{sub}</div>
            </div>
          ))}
        </div>

        {/* クレジット購入パッケージ */}
        <div className="bg-card border border-black/8 rounded-2xl p-6 mb-8">
          <div className="flex items-center gap-2 mb-1">
            <ShoppingCart className="w-4 h-4 text-black/50" />
            <h2 className="font-semibold text-base text-black">クレジットを購入</h2>
          </div>
          <p className="text-xs text-black/35 mb-5">
            クレジットはチャット・画像・動画生成などに使用されます。
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {packages.map(pkg => {
              const perCredit = (pkg.amountYen / pkg.credits).toFixed(1);
              return (
                <div
                  key={pkg.id}
                  className="relative border border-black/8 rounded-xl p-4 text-center hover:border-black/20 transition-all flex flex-col"
                >
                  {pkg.badge && (
                    <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-0">
                      {pkg.badge}
                    </Badge>
                  )}
                  <div className="text-2xl font-bold text-black mb-0.5">{pkg.credits.toLocaleString()}</div>
                  <div className="text-xs text-black/30 mb-2">CR</div>
                  <div className="text-xs text-black/35 mb-3">¥{perCredit}/CR</div>
                  <div className="text-sm font-semibold text-black mb-3">¥{pkg.amountYen.toLocaleString()}</div>
                  <Button
                    size="sm"
                    onClick={() => setModal({ open: true, pkg })}
                    className="w-full text-xs bg-black text-white hover:bg-black/80 mt-auto"
                  >
                    購入
                  </Button>
                </div>
              );
            })}
          </div>

          {/* サブスク比較バナー */}
          <div className="mt-4 flex items-center justify-between gap-3 bg-black/3 rounded-xl px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-3.5 h-3.5 text-black/40 flex-shrink-0" />
              <span className="text-xs text-black/50">
                サブスクなら <strong className="text-black/70">¥0.91/CR</strong>〜。パッケージより最大
                <strong className="text-black/70"> 54% お得</strong>。
              </span>
            </div>
            <a href="/plans" className="flex-shrink-0 text-xs font-medium text-black underline-offset-2 hover:underline whitespace-nowrap">
              プランを見る →
            </a>
          </div>

          <p className="text-[11px] text-black/25 mt-3 flex items-center gap-1">
            <span>🔒</span>
            Square で安全に処理。Apple・Google の決済手数料なし。
          </p>
        </div>

        {/* 取引履歴 */}
        <div>
          <h2 className="text-base font-semibold mb-4 text-black/70">取引履歴</h2>
          {!transactions?.length ? (
            <div className="text-center py-12 text-black/25 border border-dashed border-black/8 rounded-2xl text-sm">
              <Zap className="w-9 h-9 mx-auto mb-3 opacity-30" />
              <p>取引履歴はありません</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx: any) => (
                <div key={tx.id} className="bg-card border border-black/8 rounded-xl p-4 flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tx.amount > 0 ? "bg-black/10" : "bg-red-500/10"
                  }`}>
                    {tx.amount > 0
                      ? <ArrowDownLeft className="w-4 h-4 text-black/60" />
                      : <ArrowUpRight className="w-4 h-4 text-red-400" />
                    }
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground capitalize">{txTypeLabel[tx.type] ?? tx.type}</span>
                      {tx.note && <span className="text-xs text-black/30">— {tx.note}</span>}
                    </div>
                    <div className="text-xs text-black/25">
                      {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true, locale: ja })}
                    </div>
                  </div>
                  <div className={`font-semibold text-sm ${tx.amount > 0 ? "text-foreground" : "text-red-500"}`}>
                    {tx.amount > 0 ? "+" : ""}{tx.amount.toLocaleString()}
                  </div>
                  <div className="text-xs text-black/25 w-16 text-right">
                    残 {tx.balanceAfter.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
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
