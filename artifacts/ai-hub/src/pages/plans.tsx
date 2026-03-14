import { useListPlans, useGetCurrentSubscription } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Zap, Star, Building2, Sparkles } from "lucide-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { SquarePaymentModal } from "@/components/square-payment-modal";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

const planIcons: Record<string, any> = {
  free: Zap,
  starter: Sparkles,
  pro: Star,
  enterprise: Building2,
};

const planFeatures = (plan: any) => [
  { label: "AI モデルとチャット", enabled: true },
  { label: "画像生成", enabled: plan.canUseImages },
  { label: "動画生成", enabled: plan.canUseVideos },
  { label: "AI エージェント", enabled: plan.canUseAgents },
  { label: "優先サポート", enabled: plan.slug === "enterprise" },
  ...(plan.maxRequestsPerDay
    ? [{ label: `${plan.maxRequestsPerDay} リクエスト / 日`, enabled: true }]
    : [{ label: "無制限リクエスト", enabled: true }]
  ),
];

interface PaymentConfig {
  applicationId: string;
  locationId: string;
  squareJsUrl: string;
  isConfigured: boolean;
}

export default function Plans() {
  const { isAuthenticated } = useAuth();
  const { data: plans } = useListPlans();
  const { data: currentSub } = useGetCurrentSubscription({ query: { enabled: isAuthenticated } });
  const queryClient = useQueryClient();

  const [squareConfig, setSquareConfig] = useState<PaymentConfig | null>(null);
  const [modal, setModal] = useState<{
    open: boolean;
    planId: number;
    amountYen: number;
    credits: number;
    label: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/payments/config")
      .then(r => r.json())
      .then(setSquareConfig)
      .catch(() => {});
  }, []);

  const handleUpgrade = (plan: any) => {
    if (!isAuthenticated) { window.location.href = "/login"; return; }
    if (plan.monthlyPrice === 0) return;
    setModal({
      open: true,
      planId: plan.id,
      amountYen: Math.round(plan.monthlyPrice),
      credits: plan.includedCredits,
      label: `${plan.name} プラン — ¥${Math.round(plan.monthlyPrice).toLocaleString()}/月`,
    });
  };

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/subscriptions/current"] });
    queryClient.invalidateQueries({ queryKey: ["/api/credits/wallet"] });
  };

  return (
    <AppSidebarLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-3">シンプルな料金体系</h1>
          <p className="text-black/40 text-lg">無料で始めて、成長に合わせてスケール。</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans?.map(plan => {
            const Icon = planIcons[plan.slug] ?? Zap;
            const isCurrentPlan = currentSub?.plan?.slug === plan.slug;
            const isPro = plan.slug === "pro";

            return (
              <div
                key={plan.id}
                className={`relative bg-card rounded-2xl border p-6 flex flex-col ${isPro ? "border-black/30" : "border-black/8"}`}
              >
                {isPro && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-black text-white px-3 py-0.5 text-xs font-medium">人気</Badge>
                  </div>
                )}
                <div className="mb-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${isPro ? "bg-black/15" : "bg-black/6"}`}>
                    <Icon className={`w-4 h-4 ${isPro ? "text-black" : "text-black/30"}`} />
                  </div>
                  <h3 className="font-bold text-base text-black">{plan.name}</h3>
                  <p className="text-xs text-black/35 mt-1">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-bold text-black">
                      {plan.monthlyPrice === 0 ? "無料" : `¥${Math.round(plan.monthlyPrice).toLocaleString()}`}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-black/30 mb-1 text-sm">/月</span>}
                  </div>
                  <div className={`inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-lg ${isPro ? "bg-black/10" : "bg-black/5"}`}>
                    <Zap className={`w-3 h-3 ${isPro ? "text-black" : "text-black/40"}`} />
                    <span className={`text-sm font-bold ${isPro ? "text-black" : "text-black/60"}`}>
                      {plan.includedCredits.toLocaleString()} CR
                    </span>
                    <span className={`text-xs ${isPro ? "text-black/50" : "text-black/30"}`}>/月</span>
                  </div>
                </div>

                <ul className="space-y-2 mb-6 flex-1">
                  {planFeatures(plan).map((f, i) => (
                    <li key={i} className={`flex items-center gap-2 text-xs ${f.enabled ? "text-black/70" : "text-black/20"}`}>
                      <CheckCircle className={`w-3.5 h-3.5 flex-shrink-0 ${f.enabled ? "text-black/50" : "text-black/15"}`} />
                      {f.label}
                    </li>
                  ))}
                </ul>

                <Button
                  onClick={() => handleUpgrade(plan)}
                  disabled={isCurrentPlan || plan.monthlyPrice === 0}
                  className={`w-full text-sm font-medium ${
                    isCurrentPlan
                      ? "bg-black/8 text-black/40 cursor-default"
                      : plan.monthlyPrice === 0
                      ? "bg-black/6 text-black/40 cursor-default"
                      : "bg-black text-white hover:bg-black/80"
                  }`}
                >
                  {isCurrentPlan ? "現在のプラン" : plan.monthlyPrice === 0 ? "無料プラン" : "アップグレード"}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="mt-10 border border-black/8 rounded-2xl p-8 text-center">
          <h3 className="font-bold text-lg mb-2 text-black">大規模利用・カスタムプランをご希望の場合</h3>
          <p className="text-sm text-black/40 mb-4">専用インフラ・SLA・請求書払いに対応します。</p>
          <a href="mailto:info@sinjapanai.com">
            <Button variant="outline" className="border-black/20 text-black hover:bg-black/5">
              お問い合わせ
            </Button>
          </a>
        </div>

        {modal && squareConfig && (
          <SquarePaymentModal
            isOpen={modal.open}
            onClose={() => setModal(null)}
            onSuccess={() => { handleSuccess(); setModal(null); }}
            config={squareConfig}
            paymentType="subscription"
            planId={modal.planId}
            amountYen={modal.amountYen}
            credits={modal.credits}
            label={modal.label}
          />
        )}
      </div>
    </AppSidebarLayout>
  );
}
