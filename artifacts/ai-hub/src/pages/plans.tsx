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

const planColors: Record<string, string> = {
  free: "border-border",
  starter: "border-blue-500/50",
  pro: "border-primary",
  enterprise: "border-purple-500/50",
};

export default function Plans() {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { data: plans } = useListPlans();
  const { data: currentSub } = useGetCurrentSubscription({ query: { enabled: isAuthenticated } });

  const handleUpgrade = (planSlug: string) => {
    // TODO: Integrate with payment provider (Stripe etc.)
    toast({ title: "Coming soon!", description: "Payment integration will be available soon." });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-3">Simple, Transparent Pricing</h1>
          <p className="text-muted-foreground text-lg">Get started for free. Scale as you grow.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans?.map(plan => {
            const Icon = planIcons[plan.slug] ?? Zap;
            const isCurrentPlan = currentSub?.plan?.slug === plan.slug;
            const isPro = plan.slug === "pro";

            return (
              <div
                key={plan.id}
                className={`relative bg-card rounded-2xl border-2 p-6 flex flex-col ${planColors[plan.slug] ?? "border-border"} ${isPro ? "shadow-lg shadow-primary/10" : ""}`}
              >
                {isPro && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground px-3 py-1">Most Popular</Badge>
                  </div>
                )}
                <div className="mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${isPro ? "bg-primary/20" : "bg-muted"}`}>
                    <Icon className={`w-5 h-5 ${isPro ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <h3 className="font-bold text-lg">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>
                </div>

                <div className="mb-6">
                  <div className="flex items-end gap-1">
                    <span className="text-4xl font-bold">
                      {plan.monthlyPrice === 0 ? "Free" : `$${plan.monthlyPrice}`}
                    </span>
                    {plan.monthlyPrice > 0 && <span className="text-muted-foreground mb-1">/mo</span>}
                  </div>
                  <div className="text-sm text-primary font-medium mt-1">
                    {plan.includedCredits.toLocaleString()} credits / month
                  </div>
                </div>

                <div className="space-y-2 mb-6 flex-1">
                  {[
                    { label: "Chat with AI Models", enabled: true },
                    { label: "Image Generation", enabled: plan.canUseImages },
                    { label: "Video Generation", enabled: plan.canUseVideos },
                    { label: "AI Agents", enabled: plan.canUseAgents },
                    { label: "Priority Support", enabled: plan.slug === "enterprise" },
                    ...(plan.maxRequestsPerDay ? [{ label: `${plan.maxRequestsPerDay} req/day`, enabled: true }] : [{ label: "Unlimited requests", enabled: true }]),
                  ].map((feature, i) => (
                    <div key={i} className={`flex items-center gap-2 text-sm ${feature.enabled ? "text-foreground" : "text-muted-foreground/50"}`}>
                      <CheckCircle className={`w-4 h-4 flex-shrink-0 ${feature.enabled ? "text-green-400" : "text-muted-foreground/30"}`} />
                      {feature.label}
                    </div>
                  ))}
                </div>

                <Button
                  className="w-full"
                  variant={isPro ? "default" : isCurrentPlan ? "outline" : "secondary"}
                  disabled={isCurrentPlan}
                  onClick={() => !isCurrentPlan && handleUpgrade(plan.slug)}
                >
                  {isCurrentPlan ? "Current Plan" : plan.monthlyPrice === 0 ? "Get Started" : "Upgrade"}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-10 text-sm text-muted-foreground">
          All plans include 24/7 uptime, API access, and data privacy. Cancel anytime.
        </div>
      </div>
    </div>
  );
}
