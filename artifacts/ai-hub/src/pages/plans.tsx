import { useListPlans, useGetCurrentSubscription } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Check } from "lucide-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { SquarePaymentModal } from "@/components/square-payment-modal";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

interface PaymentConfig {
  applicationId: string;
  locationId: string;
  squareJsUrl: string;
  isConfigured: boolean;
}

function planFeatures(plan: any): string[] {
  const features: string[] = [];
  features.push(`月${plan.includedCredits.toLocaleString()} CR 付与`);
  features.push("AIチャット・コード生成");
  if (plan.canUseImages) features.push("画像生成");
  if (plan.canUseVideos) features.push("動画生成");
  if (plan.canUseAgents) features.push("AIエージェント");
  if (plan.maxRequestsPerDay) features.push(`${plan.maxRequestsPerDay}リクエスト/日`);
  else features.push("無制限リクエスト");
  if (plan.slug === "enterprise") features.push("優先サポート・SLA");
  return features;
}

export default function Plans() {
  const { isAuthenticated } = useAuth();
  const { data: plans } = useListPlans();
  const { data: currentSub } = useGetCurrentSubscription({ query: { enabled: isAuthenticated } });
  const queryClient = useQueryClient();

  const [squareConfig, setSquareConfig] = useState<PaymentConfig | null>(null);
  const [modal, setModal] = useState<{
    open: boolean; planId: number; amountYen: number; credits: number; label: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/payments/config").then(r => r.json()).then(setSquareConfig).catch(() => {});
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

  const currentPlanSlug = currentSub?.plan?.slug ?? "free";

  return (
    <AppSidebarLayout>
      <div className="max-w-xl mx-auto px-4 py-10">

        <div className="text-center mb-10">
          <h1 className="text-2xl font-bold text-black mb-1.5">料金プラン</h1>
          <p className="text-sm text-black/40">無料から始めて、必要に応じてアップグレード</p>
        </div>

        <div className="space-y-3">
          {plans?.map(plan => {
            const isCurrent = currentPlanSlug === plan.slug;
            const isPro = plan.slug === "pro";
            const isFree = plan.monthlyPrice === 0;
            const features = planFeatures(plan);

            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-5 transition-all ${
                  isCurrent
                    ? "border-black/30 bg-black/2"
                    : isPro
                    ? "border-black/20"
                    : "border-black/8"
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <h2 className="text-base font-bold text-black">{plan.name}</h2>
                      {isPro && !isCurrent && (
                        <span className="text-[10px] font-bold bg-black text-white px-1.5 py-0.5 rounded-full">人気</span>
                      )}
                      {isCurrent && (
                        <span className="text-[10px] font-semibold bg-black/8 text-black/50 px-1.5 py-0.5 rounded-full">現在のプラン</span>
                      )}
                    </div>
                    <p className="text-xs text-black/35">{plan.description}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xl font-bold text-black leading-none">
                      {isFree ? "無料" : `¥${Math.round(plan.monthlyPrice).toLocaleString()}`}
                    </p>
                    {!isFree && <p className="text-xs text-black/30 mt-0.5">/月</p>}
                  </div>
                </div>

                <ul className="space-y-1.5 mb-4">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-black/60">
                      <Check className="w-3.5 h-3.5 flex-shrink-0 text-black/35" />
                      {f}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handleUpgrade(plan)}
                  disabled={isCurrent || isFree}
                  className={`w-full py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isCurrent
                      ? "bg-black/6 text-black/30 cursor-default"
                      : isFree
                      ? "bg-black/4 text-black/30 cursor-default"
                      : "bg-black text-white hover:bg-black/85"
                  }`}
                >
                  {isCurrent ? "現在のプラン" : isFree ? "無料で利用中" : "このプランにする"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-6 text-center border-t border-black/6 pt-6">
          <p className="text-sm text-black/50 mb-3">大規模利用・カスタムプランをご希望の場合</p>
          <a
            href="mailto:info@sinjapanai.com"
            className="inline-block text-sm font-medium text-black underline underline-offset-2 hover:opacity-60 transition-opacity"
          >
            お問い合わせ
          </a>
        </div>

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
    </AppSidebarLayout>
  );
}
