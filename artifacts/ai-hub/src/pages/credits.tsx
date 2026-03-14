import { useGetCreditWallet, useListCreditTransactions, useListPlans } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, ArrowDownLeft, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";

const txTypeLabel: Record<string, string> = {
  purchase: "購入",
  usage: "使用",
  bonus: "ボーナス",
  refund: "返金",
  adjustment: "調整",
};

export default function Credits() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: transactions } = useListCreditTransactions({ query: { enabled: isAuthenticated } });
  const { data: plans } = useListPlans();

  if (!isAuthenticated) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-lg font-semibold mb-3 text-black">クレジットを確認するにはログインが必要です</h2>
            <Button onClick={() => navigate("/login")} className="bg-black text-foreground hover:bg-black/90">ログイン</Button>
          </div>
        </div>
      </AppSidebarLayout>
    );
  }

  return (
    <AppSidebarLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <Zap className="w-6 h-6 text-black/60" />
            クレジット
          </h1>
          <p className="text-black/35 mt-1 text-sm">AI Hub クレジットの管理</p>
        </div>

        {/* ウォレット統計 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-card border border-black/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-black/40">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">残高</span>
            </div>
            <div className="text-4xl font-bold text-black">{(wallet?.balance ?? 0).toLocaleString()}</div>
            <div className="text-xs text-black/30 mt-1">利用可能クレジット</div>
          </div>
          <div className="bg-card border border-black/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-black/40">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">累計獲得</span>
            </div>
            <div className="text-4xl font-bold text-black">{(wallet?.lifetimePurchased ?? 0).toLocaleString()}</div>
            <div className="text-xs text-black/30 mt-1">合計獲得クレジット</div>
          </div>
          <div className="bg-card border border-black/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-black/40">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">累計使用</span>
            </div>
            <div className="text-4xl font-bold text-black">{(wallet?.lifetimeUsed ?? 0).toLocaleString()}</div>
            <div className="text-xs text-black/30 mt-1">合計使用クレジット</div>
          </div>
        </div>

        {/* クレジット追加 */}
        <div className="bg-card border border-black/8 rounded-2xl p-6 mb-8">
          <h2 className="font-semibold text-base mb-1 flex items-center gap-2 text-black">
            <Zap className="w-4 h-4 text-black/50" />
            クレジットを追加
          </h2>
          <p className="text-xs text-black/35 mb-4">プランをアップグレードして毎月クレジットを獲得</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {plans?.map(plan => (
              <div key={plan.id} className="border border-black/8 rounded-xl p-4 text-center hover:border-black/20 transition-all">
                <div className="font-semibold text-sm mb-1 text-black">{plan.name}</div>
                <div className="text-2xl font-bold text-black mb-1">{(plan.includedCredits ?? 0).toLocaleString()}</div>
                <div className="text-xs text-black/30 mb-3">クレジット / 月</div>
                <div className="text-sm font-medium mb-3 text-black/60">
                  {plan.monthlyPrice === 0 ? "無料" : `¥${(plan.monthlyPrice * 150).toLocaleString()}/月`}
                </div>
                <Button size="sm" className={`w-full text-xs ${plan.slug === "free" ? "bg-black/8 text-black/50 hover:bg-black/12" : "bg-black text-white hover:bg-black/80"}`}>
                  {plan.slug === "free" ? "現在のプラン" : "アップグレード"}
                </Button>
              </div>
            ))}
          </div>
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
              {transactions.map(tx => (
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
    </AppSidebarLayout>
  );
}
