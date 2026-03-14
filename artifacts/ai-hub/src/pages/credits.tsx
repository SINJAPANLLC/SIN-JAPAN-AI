import { useGetCreditWallet, useListCreditTransactions, useListPlans } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Coins, TrendingUp, ShoppingCart, ArrowUpRight, ArrowDownLeft, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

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
          <h2 className="text-xl font-semibold mb-3">Sign in to manage credits</h2>
          <Button onClick={() => navigate("/login")}>Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Coins className="w-8 h-8 text-primary" />
            Credits
          </h1>
          <p className="text-muted-foreground mt-2">Manage your AI Hub credits</p>
        </div>

        {/* Wallet Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-primary">
              <Coins className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Balance</span>
            </div>
            <div className="text-4xl font-bold text-foreground">{wallet?.balance ?? 0}</div>
            <div className="text-sm text-muted-foreground mt-1">credits available</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-green-400">
              <TrendingUp className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Purchased</span>
            </div>
            <div className="text-4xl font-bold text-foreground">{wallet?.lifetimePurchased ?? 0}</div>
            <div className="text-sm text-muted-foreground mt-1">total credits earned</div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-2 text-orange-400">
              <Zap className="w-4 h-4" />
              <span className="text-xs font-medium uppercase tracking-wider">Used</span>
            </div>
            <div className="text-4xl font-bold text-foreground">{wallet?.lifetimeUsed ?? 0}</div>
            <div className="text-sm text-muted-foreground mt-1">total credits consumed</div>
          </div>
        </div>

        {/* Buy Credits */}
        <div className="bg-card border border-border rounded-2xl p-6 mb-8">
          <h2 className="font-semibold text-lg mb-1 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            Get More Credits
          </h2>
          <p className="text-sm text-muted-foreground mb-4">Upgrade your plan to get more credits each month</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {plans?.map(plan => (
              <div key={plan.id} className="border border-border rounded-xl p-4 text-center hover:border-primary/50 transition-all">
                <div className="font-semibold text-sm mb-1">{plan.name}</div>
                <div className="text-2xl font-bold text-primary mb-1">{plan.includedCredits}</div>
                <div className="text-xs text-muted-foreground mb-3">credits / month</div>
                <div className="text-sm font-medium mb-3">
                  {plan.monthlyPrice === 0 ? "Free" : `$${plan.monthlyPrice}/mo`}
                </div>
                <Button size="sm" className="w-full text-xs" variant={plan.slug === "free" ? "outline" : "default"}>
                  {plan.slug === "free" ? "Current" : "Upgrade"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Transaction History */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Transaction History</h2>
          {!transactions?.length ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-2xl">
              <Coins className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>No transactions yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map(tx => (
                <div key={tx.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tx.amount > 0 ? "bg-green-500/10" : "bg-red-500/10"
                  }`}>
                    {tx.amount > 0
                      ? <ArrowDownLeft className="w-4 h-4 text-green-400" />
                      : <ArrowUpRight className="w-4 h-4 text-red-400" />
                    }
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium capitalize">{tx.type}</span>
                      {tx.note && <span className="text-xs text-muted-foreground">— {tx.note}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                  <div className={`font-semibold ${tx.amount > 0 ? "text-green-400" : "text-red-400"}`}>
                    {tx.amount > 0 ? "+" : ""}{tx.amount}
                  </div>
                  <div className="text-xs text-muted-foreground w-16 text-right">
                    {tx.balanceAfter} left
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
