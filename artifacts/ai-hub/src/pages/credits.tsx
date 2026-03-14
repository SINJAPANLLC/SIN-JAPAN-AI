import { useGetCreditWallet, useListCreditTransactions, useListPlans } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Coins, TrendingUp, ShoppingCart, ArrowUpRight, ArrowDownLeft, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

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
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-lg font-semibold mb-3 text-white">クレジットを確認するにはログインが必要です</h2>
          <Button onClick={() => navigate("/login")} className="bg-white text-black hover:bg-white/90">ログイン</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Coins className="w-6 h-6 text-white/60" />
            クレジット
          </h1>
          <p className="text-white/35 mt-1 text-sm">AI Hub クレジットの管理</p>
        </div>

        {/* ウォレット統計 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-card border border-white/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-white/40">
              <Coins className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">残高</span>
            </div>
            <div className="text-4xl font-bold text-white">{wallet?.balance ?? 0}</div>
            <div className="text-xs text-white/30 mt-1">利用可能クレジット</div>
          </div>
          <div className="bg-card border border-white/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-white/40">
              <TrendingUp className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">累計獲得</span>
            </div>
            <div className="text-4xl font-bold text-white">{wallet?.lifetimePurchased ?? 0}</div>
            <div className="text-xs text-white/30 mt-1">合計獲得クレジット</div>
          </div>
          <div className="bg-card border border-white/8 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-white/40">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">累計使用</span>
            </div>
            <div className="text-4xl font-bold text-white">{wallet?.lifetimeUsed ?? 0}</div>
            <div className="text-xs text-white/30 mt-1">合計使用クレジット</div>
          </div>
        </div>

        {/* クレジット追加 */}
        <div className="bg-card border border-white/8 rounded-2xl p-6 mb-8">
          <h2 className="font-semibold text-base mb-1 flex items-center gap-2 text-white">
            <ShoppingCart className="w-4 h-4 text-white/50" />
            クレジットを追加
          </h2>
          <p className="text-xs text-white/35 mb-4">プランをアップグレードして毎月クレジットを獲得</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {plans?.map(plan => (
              <div key={plan.id} className="border border-white/8 rounded-xl p-4 text-center hover:border-white/20 transition-all">
                <div className="font-semibold text-sm mb-1 text-white">{plan.name}</div>
                <div className="text-2xl font-bold text-white mb-1">{plan.includedCredits}</div>
                <div className="text-xs text-white/30 mb-3">クレジット / 月</div>
                <div className="text-sm font-medium mb-3 text-white/60">
                  {plan.monthlyPrice === 0 ? "無料" : `¥${(plan.monthlyPrice * 150).toLocaleString()}/月`}
                </div>
                <Button size="sm" className={`w-full text-xs ${plan.slug === "free" ? "bg-white/8 text-white/40 hover:bg-white/12" : "bg-white text-black hover:bg-white/90"}`}>
                  {plan.slug === "free" ? "現在のプラン" : "アップグレード"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* 取引履歴 */}
        <div>
          <h2 className="text-base font-semibold mb-4 text-white/70">取引履歴</h2>
          {!transactions?.length ? (
            <div className="text-center py-12 text-white/25 border border-dashed border-white/8 rounded-2xl text-sm">
              <Coins className="w-9 h-9 mx-auto mb-3 opacity-30" />
              <p>取引履歴はありません</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map(tx => (
                <div key={tx.id} className="bg-card border border-white/8 rounded-xl p-4 flex items-center gap-4">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tx.amount > 0 ? "bg-white/10" : "bg-red-500/10"
                  }`}>
                    {tx.amount > 0
                      ? <ArrowDownLeft className="w-4 h-4 text-white/60" />
                      : <ArrowUpRight className="w-4 h-4 text-red-400" />
                    }
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white capitalize">{txTypeLabel[tx.type] ?? tx.type}</span>
                      {tx.note && <span className="text-xs text-white/30">— {tx.note}</span>}
                    </div>
                    <div className="text-xs text-white/25">
                      {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true, locale: ja })}
                    </div>
                  </div>
                  <div className={`font-semibold text-sm ${tx.amount > 0 ? "text-white" : "text-red-400"}`}>
                    {tx.amount > 0 ? "+" : ""}{tx.amount}
                  </div>
                  <div className="text-xs text-white/25 w-16 text-right">
                    残 {tx.balanceAfter}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
