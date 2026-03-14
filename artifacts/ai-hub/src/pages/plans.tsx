import { useListPlans, useGetCurrentSubscription } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Zap, Star, Building2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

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

export default function Plans() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { data: plans } = useListPlans();
  const { data: currentSub } = useGetCurrentSubscription({ query: { enabled: isAuthenticated } });

  const handleUpgrade = (planSlug: string) => {
    toast({ title: "近日公開！", description: "お支払い機能は近日中に提供予定です。" });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-3">シンプルな料金体系</h1>
          <p className="text-white/40 text-lg">無料で始めて、成長に合わせてスケール。</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans?.map(plan => {
            const Icon = planIcons[plan.slug] ?? Zap;
            const isCurrentPlan = currentSub?.plan?.slug === plan.slug;
            const isPro = plan.slug === "pro";

            return (
              <div
                key={plan.id}
                className={`relative bg-card rounded-2xl border p-6 flex flex-col ${isPro ? "border-white/30" : "border-white/8"}`}
              >
                {isPro && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-white text-black px-3 py-0.5 text-xs font-medium">人気</Badge>
                  </div>
                )}
                <div className="mb-4">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${isPro ? "bg-white/15" : "bg-white/6"}`}>
                    <Icon className={`w-4 h-4 ${isPro ? "text-white" : "text-white/40"}`} />
                  </div>
                  <h3 className="font-bold text-base text-white">{plan.name}</h3>
                  <p className="text-xs text-white/35 mt-1">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-end gap-1">
                    <span className="text-3xl font-bold text-white">
                      {plan.monthlyPrice === 0 ? "無料" : `¥${(plan.monthlyPrice * 150).toLocaleString()}`}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-white/30 mb-1 text-sm">/月</span>}
                  </div>
                  <div className="text-xs text-white/50 font-medium mt-1">
                    {plan.includedCredits.toLocaleString()} クレジット / 月
                  </div>
                </div>

                <div className="space-y-2 mb-6 flex-1">
                  {planFeatures(plan).map((feature, i) => (
                    <div key={i} className={`flex items-center gap-2 text-xs ${feature.enabled ? "text-white/60" : "text-white/20"}`}>
                      <CheckCircle className={`w-3.5 h-3.5 flex-shrink-0 ${feature.enabled ? "text-white/50" : "text-white/15"}`} />
                      {feature.label}
                    </div>
                  ))}
                </div>

                <Button
                  className={`w-full text-sm ${isPro ? "bg-white text-black hover:bg-white/90" : isCurrentPlan ? "bg-white/8 text-white/40" : "bg-white/10 text-white hover:bg-white/15"}`}
                  disabled={isCurrentPlan}
                  onClick={() => !isCurrentPlan && handleUpgrade(plan.slug)}
                >
                  {isCurrentPlan ? "現在のプラン" : plan.monthlyPrice === 0 ? "無料で始める" : "アップグレード"}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-10 text-xs text-white/25">
          すべてのプランに 24 時間稼働保証・API アクセス・データプライバシーが含まれます。いつでもキャンセル可能。
        </div>
      </div>
    </div>
  );
}
