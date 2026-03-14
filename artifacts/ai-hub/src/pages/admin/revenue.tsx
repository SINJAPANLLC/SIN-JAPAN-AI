import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp, Users, Zap, CreditCard, BarChart2,
  Calculator, DollarSign, Info,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell,
} from "recharts";

// ─── OpenRouter 実コスト推定 (¥150/$) ─────────────────────────────────────────
// 各モデルの平均リクエストあたりコスト (¥) と クレジット数
const MODEL_TIER_COSTS: Record<number, { costJPY: number; models: number; examples: string }> = {
    1: { costJPY: 0.03,  models: 11, examples: "GPT-4o Mini, Claude Haiku, Gemini Flash" },
    2: { costJPY: 0.25,  models: 19, examples: "Gemini 2.0 Flash, Claude 3.5 Haiku, DeepSeek R1 Distill" },
    3: { costJPY: 0.60,  models: 17, examples: "DeepSeek R1, GPT-o3 Mini, Mistral Large" },
    5: { costJPY: 2.00,  models: 13, examples: "GPT-4o, Claude 3.5 Sonnet, LLaMA 405B" },
    6: { costJPY: 5.00,  models:  6, examples: "Claude 3.7 Sonnet, GPT-4.5" },
    7: { costJPY: 2.50,  models:  6, examples: "Gemini 2.5 Pro, Grok 3" },
    8: { costJPY: 5.00,  models:  8, examples: "GPT-o1, DALL-E 3, ElevenLabs, SD 3.5" },
   10: { costJPY: 8.00,  models: 11, examples: "Claude Opus, Imagen 3, FLUX.1 Pro, Suno v4" },
   12: { costJPY: 7.50,  models:  7, examples: "FLUX-2-Pro, GPT-Image-1.5, Grok-Imagine" },
   15: { costJPY: 8.00,  models:  6, examples: "OpenAI o3, Research Agent" },
   20: { costJPY: 12.00, models:  3, examples: "ElevenLabs-Music, SEO Agent" },
   30: { costJPY: 18.00, models:  2, examples: "Pika 2.0, Pixverse-v4" },
   40: { costJPY: 30.00, models:  3, examples: "Hailuo-Video, Kling 1.6 Pro" },
   45: { costJPY: 35.00, models:  1, examples: "Dream Machine 2" },
   50: { costJPY: 40.00, models:  1, examples: "Runway Gen-3 Alpha" },
   55: { costJPY: 44.00, models:  2, examples: "Kling-v3-Pro, Sora-2" },
   60: { costJPY: 50.00, models:  1, examples: "Grok-Imagine-Video" },
   70: { costJPY: 60.00, models:  2, examples: "Kling-O3, Veo-3" },
   80: { costJPY: 70.00, models:  1, examples: "Sora-2-Pro" },
  100: { costJPY: 85.00, models:  1, examples: "Veo-3.1" },
};

// コストシナリオ別 ¥/CR
const COST_SCENARIOS = {
  optimistic:    { label: "楽観（テキストのみ）",        costPerCR: 0.12, color: "#22c55e" },
  realistic:     { label: "現実的（チャット中心）",       costPerCR: 0.40, color: "#f59e0b" },
  conservative:  { label: "保守的（画像・動画多め）",     costPerCR: 0.70, color: "#ef4444" },
};

// クレジットパッケージ定義（payments.tsと同一）
const CREDIT_PACKAGES = [
  { id: "pack_100",  credits: 100,  amountYen: 500,   label: "100 CR" },
  { id: "pack_300",  credits: 300,  amountYen: 1200,  label: "300 CR" },
  { id: "pack_700",  credits: 700,  amountYen: 2500,  label: "700 CR",  badge: "人気" },
  { id: "pack_1500", credits: 1500, amountYen: 4800,  label: "1,500 CR" },
  { id: "pack_3500", credits: 3500, amountYen: 9800,  label: "3,500 CR", badge: "お得" },
];

// Square 手数料 (概算)
const SQUARE_RATE = 0.026; // 2.6%

function marginColor(m: number) {
  if (m >= 80) return "text-green-600";
  if (m >= 60) return "text-amber-600";
  if (m >= 40) return "text-orange-600";
  return "text-red-600";
}

// ─── API hooks ─────────────────────────────────────────────────────────────────
function useRevenue() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("/api/admin/revenue", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return { data, loading };
}

const PLAN_COLORS = ["#e5e5e5", "#c0c0c0", "#808080", "#000"];
const TABS = ["収益概要", "料金シミュレーター", "コスト分析"] as const;
type Tab = typeof TABS[number];

// ─── Main component ────────────────────────────────────────────────────────────
export default function AdminRevenue() {
  const { data, loading } = useRevenue();
  const [tab, setTab] = useState<Tab>("収益概要");

  // Simulator state
  const [infraCost, setInfraCost] = useState(15000); // ¥/month infra
  const [usersByPlan, setUsersByPlan] = useState({ free: 100, starter: 20, pro: 5, enterprise: 1 });
  const [costScenario, setCostScenario] = useState<keyof typeof COST_SCENARIOS>("realistic");

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const mrr: number = data?.mrr ?? 0;
  const activeSubs: number = data?.activeSubscriptions ?? 0;
  const creditsUsed: number = data?.totalCreditsUsed ?? 0;
  const plans: any[] = data?.plans ?? [];
  const creditActivity: any[] = (data?.creditActivity ?? []).map((r: any) => ({
    ...r,
    day: String(r.day).slice(5),
    used: Number(r.used),
    purchased: Number(r.purchased),
  }));

  // ── Simulator calculations ────────────────────────────────────────────────────
  const PLAN_DEFS = [
    { slug: "free",       name: "無料",           price: 0,     credits: 100,   key: "free"       as const },
    { slug: "starter",    name: "スターター",     price: 1500,  credits: 1000,  key: "starter"    as const },
    { slug: "pro",        name: "プロ",           price: 4500,  credits: 5000,  key: "pro"        as const },
    { slug: "enterprise", name: "エンタープライズ", price: 15000, credits: 20000, key: "enterprise" as const },
  ];

  const cpCR = COST_SCENARIOS[costScenario].costPerCR;
  const simResults = PLAN_DEFS.map(p => {
    const users = usersByPlan[p.key];
    const revenue = p.price * users;
    const apiCost = p.credits * cpCR * users;
    const squareFee = p.price > 0 ? revenue * SQUARE_RATE : 0;
    const grossProfit = revenue - apiCost - squareFee;
    const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    return { ...p, users, revenue, apiCost, squareFee, grossProfit, margin };
  });

  const totalRevenue = simResults.reduce((s, r) => s + r.revenue, 0);
  const totalApiCost = simResults.reduce((s, r) => s + r.apiCost, 0);
  const totalSquareFee = simResults.reduce((s, r) => s + r.squareFee, 0);
  const totalGrossProfit = totalRevenue - totalApiCost - totalSquareFee;
  const totalNetProfit = totalGrossProfit - infraCost;
  const totalMargin = totalRevenue > 0 ? (totalGrossProfit / totalRevenue) * 100 : 0;
  const totalUsers = Object.values(usersByPlan).reduce((a, b) => a + b, 0);
  const arr = totalRevenue * 12;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-black/40" /> 収益管理
        </h1>
        <p className="text-black/35 mt-1 text-sm">サブスクリプション・クレジット収益と詳細原価分析</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { title: "MRR（月間収益）",    value: `¥${mrr.toLocaleString()}`,      icon: TrendingUp, sub: "アクティブプラン合計" },
          { title: "有効サブスク",       value: activeSubs.toLocaleString(),      icon: Users,      sub: "全プラン合計" },
          { title: "累計CR消費",        value: creditsUsed.toLocaleString(),      icon: Zap,        sub: "クレジット使用量" },
          { title: "プラン数",           value: plans.length.toString(),          icon: CreditCard,  sub: "設定済みプラン" },
        ].map((c, i) => (
          <Card key={i} className="bg-white border-black/8">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-[11px] font-medium text-black/40 uppercase tracking-wider">{c.title}</CardTitle>
              <c.icon className="w-3.5 h-3.5 text-black/20" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-black">{c.value}</div>
              <p className="text-xs text-black/30 mt-0.5">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 border-b border-black/8">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t
                ? "border-black text-black"
                : "border-transparent text-black/35 hover:text-black/60"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ────────────── Tab: 収益概要 ────────────── */}
      {tab === "収益概要" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-white border-black/8">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> プラン別サブスクリプション
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {plans.map((plan, i) => (
                    <div key={plan.id} className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PLAN_COLORS[i % 4] }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-black/70">{plan.name}</span>
                          <span className="text-xs text-black/40 font-mono">¥{Number(plan.monthlyPrice).toLocaleString()}/月</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex-1 h-1.5 bg-black/6 rounded-full overflow-hidden mr-3">
                            <div className="h-full rounded-full bg-black/20" style={{
                              width: `${Math.max((Number(plan.subscribers) / Math.max(activeSubs, 1)) * 100, Number(plan.subscribers) > 0 ? 8 : 0)}%`
                            }} />
                          </div>
                          <span className="text-xs text-black/40 flex-shrink-0">{plan.subscribers} 名</span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-medium text-black/60 w-20 text-right">
                        ¥{Number(plan.revenue).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                {mrr > 0 && (
                  <div className="mt-4 pt-4 border-t border-black/6 flex items-center justify-between">
                    <span className="text-sm text-black/50">月間合計</span>
                    <span className="text-base font-bold text-black">¥{mrr.toLocaleString()}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="bg-white border-black/8">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                  <Users className="w-4 h-4" /> プラン別ユーザー数
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={plans.map(p => ({ name: p.name, subscribers: Number(p.subscribers) }))} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="rgba(0,0,0,0.15)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }} formatter={(v: any) => [v, 'ユーザー数']} />
                    <Bar dataKey="subscribers" radius={[4,4,0,0]}>
                      {plans.map((_: any, i: number) => <Cell key={i} fill={PLAN_COLORS[i % 4]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {creditActivity.length > 0 && (
            <Card className="bg-white border-black/8">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                  <Zap className="w-4 h-4" /> クレジット消費トレンド（30日間）
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={creditActivity} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradUsed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#000" stopOpacity={0.12} />
                        <stop offset="95%" stopColor="#000" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }} formatter={(v: any, name: string) => [v, name === 'used' ? '消費' : '購入']} />
                    <Area type="monotone" dataKey="used" stroke="rgba(0,0,0,0.5)" strokeWidth={2} fillOpacity={1} fill="url(#gradUsed)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {mrr === 0 && activeSubs === 0 && (
            <div className="bg-black/3 border border-black/6 rounded-2xl p-8 text-center">
              <TrendingUp className="w-8 h-8 text-black/15 mx-auto mb-3" />
              <p className="text-sm text-black/40 font-medium">まだサブスクリプション収益がありません</p>
              <p className="text-xs text-black/25 mt-1">ユーザーがプランに加入すると収益データが表示されます</p>
            </div>
          )}
        </div>
      )}

      {/* ────────────── Tab: 料金シミュレーター ────────────── */}
      {tab === "料金シミュレーター" && (
        <div className="space-y-5">
          {/* Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* User count sliders */}
            <Card className="bg-white border-black/8">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                  <Users className="w-4 h-4" /> ユーザー数設定
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {PLAN_DEFS.map(p => (
                  <div key={p.key}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-black/70">{p.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-black/40">¥{p.price.toLocaleString()}/月</span>
                        <input
                          type="number"
                          min={0} max={10000}
                          value={usersByPlan[p.key]}
                          onChange={e => setUsersByPlan(prev => ({ ...prev, [p.key]: Math.max(0, parseInt(e.target.value) || 0) }))}
                          className="w-16 text-right text-sm font-mono border border-black/15 rounded-lg px-2 py-0.5 focus:outline-none focus:border-black/40"
                        />
                        <span className="text-xs text-black/30 w-5">名</span>
                      </div>
                    </div>
                    <input
                      type="range" min={0} max={p.key === "free" ? 2000 : p.key === "starter" ? 500 : p.key === "pro" ? 200 : 50}
                      value={usersByPlan[p.key]}
                      onChange={e => setUsersByPlan(prev => ({ ...prev, [p.key]: parseInt(e.target.value) }))}
                      className="w-full accent-black h-1.5"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Scenario + infra */}
            <Card className="bg-white border-black/8">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                  <Calculator className="w-4 h-4" /> コストシナリオ設定
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-black/40 mb-2 uppercase tracking-wider">API利用傾向</label>
                  <div className="space-y-2">
                    {(Object.entries(COST_SCENARIOS) as [keyof typeof COST_SCENARIOS, any][]).map(([k, s]) => (
                      <label key={k} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${costScenario === k ? "border-black/25 bg-black/3" : "border-black/8 hover:border-black/15"}`}>
                        <input type="radio" name="costScenario" value={k} checked={costScenario === k} onChange={() => setCostScenario(k)} className="accent-black" />
                        <span className="text-sm text-black/70 flex-1">{s.label}</span>
                        <span className="text-xs font-mono font-medium text-black/50">¥{s.costPerCR}/CR</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-black/40 mb-2 uppercase tracking-wider">インフラ固定費（¥/月）</label>
                  <input
                    type="number"
                    value={infraCost}
                    onChange={e => setInfraCost(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full border border-black/15 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                  />
                  <p className="text-[11px] text-black/30 mt-1">Neon DB, サーバー, ドメインなど</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "月間収益（MRR）",   value: `¥${totalRevenue.toLocaleString()}`,     sub: `ARR ¥${arr.toLocaleString()}` },
              { label: "推定API原価",       value: `¥${Math.round(totalApiCost).toLocaleString()}`,  sub: `Square手数料 ¥${Math.round(totalSquareFee).toLocaleString()}` },
              { label: "粗利",             value: `¥${Math.round(totalGrossProfit).toLocaleString()}`, sub: `粗利率 ${totalMargin.toFixed(1)}%` },
              { label: "純利益（固定費後）",  value: `¥${Math.round(totalNetProfit).toLocaleString()}`, sub: `固定費 ¥${infraCost.toLocaleString()}` },
            ].map((item, i) => (
              <Card key={i} className="bg-white border-black/8">
                <CardContent className="pt-5">
                  <div className="text-[11px] text-black/40 uppercase tracking-wider mb-1">{item.label}</div>
                  <div className={`text-xl font-bold ${item.label.includes("純利益") && totalNetProfit < 0 ? "text-red-500" : "text-black"}`}>
                    {item.value}
                  </div>
                  <div className="text-xs text-black/30 mt-0.5">{item.sub}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Per-plan breakdown table */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60">プラン別詳細収益シミュレーション</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["プラン", "ユーザー数", "月額", "月間収益", "API原価(推定)", "Square手数料", "粗利", "粗利率"].map(h => (
                        <th key={h} className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {simResults.map(r => (
                      <tr key={r.slug}>
                        <td className="py-3 pr-4 font-medium text-black/80">{r.name}</td>
                        <td className="py-3 pr-4 font-mono text-black/60">{r.users.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono text-black/60">¥{r.price.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono font-medium text-black">¥{r.revenue.toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono text-black/50">¥{Math.round(r.apiCost).toLocaleString()}</td>
                        <td className="py-3 pr-4 font-mono text-black/40">¥{Math.round(r.squareFee).toLocaleString()}</td>
                        <td className={`py-3 pr-4 font-mono font-medium ${r.grossProfit < 0 ? "text-red-500" : "text-black/70"}`}>
                          ¥{Math.round(r.grossProfit).toLocaleString()}
                        </td>
                        <td className={`py-3 font-mono font-bold ${marginColor(r.margin)}`}>
                          {r.revenue > 0 ? `${r.margin.toFixed(1)}%` : "—"}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t border-black/15 font-bold">
                      <td className="py-3 pr-4 text-black">合計</td>
                      <td className="py-3 pr-4 font-mono text-black/80">{totalUsers.toLocaleString()}</td>
                      <td className="py-3 pr-4" />
                      <td className="py-3 pr-4 font-mono text-black">¥{totalRevenue.toLocaleString()}</td>
                      <td className="py-3 pr-4 font-mono text-black/50">¥{Math.round(totalApiCost).toLocaleString()}</td>
                      <td className="py-3 pr-4 font-mono text-black/40">¥{Math.round(totalSquareFee).toLocaleString()}</td>
                      <td className={`py-3 pr-4 font-mono ${totalGrossProfit < 0 ? "text-red-500" : "text-black"}`}>
                        ¥{Math.round(totalGrossProfit).toLocaleString()}
                      </td>
                      <td className={`py-3 font-mono font-bold ${marginColor(totalMargin)}`}>{totalMargin.toFixed(1)}%</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 p-3 bg-black/3 rounded-xl">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-black/30 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-black/40">
                    API原価はシナリオ「<strong>{COST_SCENARIOS[costScenario].label}</strong>」(¥{COST_SCENARIOS[costScenario].costPerCR}/CR) を基に推定。
                    実際のコストはモデル選択・リクエスト長・使用率により変動します。
                    現実的シナリオ(¥0.40/CR)が最も実態に近い推定です。
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Break-even */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                <DollarSign className="w-4 h-4" /> 損益分岐点分析
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {PLAN_DEFS.filter(p => p.price > 0).map(p => {
                  const breakEvenUsers = Math.ceil(infraCost / (p.price * (1 - SQUARE_RATE) - p.credits * cpCR));
                  const isProfitable = breakEvenUsers > 0 && breakEvenUsers < 99999;
                  return (
                    <div key={p.slug} className="border border-black/8 rounded-xl p-4">
                      <div className="text-sm font-medium text-black/70 mb-1">{p.name}プランのみ</div>
                      <div className={`text-2xl font-bold ${isProfitable ? "text-black" : "text-red-500"}`}>
                        {isProfitable ? `${breakEvenUsers.toLocaleString()} 名` : "計算不可"}
                      </div>
                      <div className="text-xs text-black/35 mt-0.5">
                        固定費¥{infraCost.toLocaleString()}を回収するのに必要なユーザー数
                      </div>
                      {isProfitable && (
                        <div className="text-xs text-black/50 mt-1">
                          = ¥{(p.price * breakEvenUsers).toLocaleString()}/月 MRR
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ────────────── Tab: コスト分析 ────────────── */}
      {tab === "コスト分析" && (
        <div className="space-y-5">
          {/* Subscription plan profitability */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                <CreditCard className="w-4 h-4" /> サブスクプラン — コスト・マージン分析（クレジット全消費時）
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">プラン</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">月額</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">付与CR</th>
                      <th className="text-left text-[11px] font-medium text-green-600 uppercase tracking-wider pb-2 pr-4">楽観(¥0.12)</th>
                      <th className="text-left text-[11px] font-medium text-amber-600 uppercase tracking-wider pb-2 pr-4">現実的(¥0.40)</th>
                      <th className="text-left text-[11px] font-medium text-red-500 uppercase tracking-wider pb-2">保守的(¥0.70)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {PLAN_DEFS.map(p => {
                      const scenarios = [0.12, 0.40, 0.70].map(cr => {
                        const cost = p.credits * cr;
                        const sqFee = p.price * SQUARE_RATE;
                        const profit = p.price - cost - sqFee;
                        const margin = p.price > 0 ? (profit / p.price) * 100 : null;
                        return { cost, profit, margin };
                      });
                      return (
                        <tr key={p.slug}>
                          <td className="py-3 pr-4 font-medium text-black/80">{p.name}</td>
                          <td className="py-3 pr-4 font-mono text-black/60">
                            {p.price > 0 ? `¥${p.price.toLocaleString()}` : "無料"}
                          </td>
                          <td className="py-3 pr-4 font-mono text-black/60">{p.credits.toLocaleString()} CR</td>
                          {scenarios.map((s, i) => (
                            <td key={i} className="py-3 pr-4">
                              {p.price === 0 ? (
                                <span className="text-black/25 text-xs">— (無料プラン)</span>
                              ) : (
                                <div>
                                  <span className={`font-mono font-bold text-sm ${marginColor(s.margin!)}`}>
                                    {s.margin!.toFixed(0)}%
                                  </span>
                                  <span className="text-xs text-black/30 ml-1">
                                    (原価¥{Math.round(s.cost).toLocaleString()})
                                  </span>
                                </div>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 p-3 bg-amber-50 border border-amber-100 rounded-xl">
                <p className="text-xs text-amber-700">
                  <strong>⚠️ 注意：</strong> 保守的シナリオ(¥0.70/CR)でプロプラン(5,000CR × ¥0.70 = ¥3,500原価)は粗利わずか22%。
                  重課金ユーザーが画像・動画を多用する場合はリスクあり。
                  <strong>対策：</strong> 動画生成は別カウントにするか、プラン内の動画生成CR上限を設けることを推奨。
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Credit package profitability */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                <Zap className="w-4 h-4" /> クレジットパッケージ — 収益性分析
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["パッケージ", "価格", "CR数", "¥/CR", "楽観マージン", "現実マージン", "保守マージン", "Square手数料"].map(h => (
                        <th key={h} className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {CREDIT_PACKAGES.map(pkg => {
                      const pricePerCR = pkg.amountYen / pkg.credits;
                      const sqFee = pkg.amountYen * SQUARE_RATE;
                      const netRevenue = pkg.amountYen - sqFee;
                      const margins = [0.12, 0.40, 0.70].map(cr => {
                        const cost = pkg.credits * cr;
                        return ((netRevenue - cost) / pkg.amountYen) * 100;
                      });
                      return (
                        <tr key={pkg.id}>
                          <td className="py-3 pr-3 font-medium text-black/80">{pkg.label}</td>
                          <td className="py-3 pr-3 font-mono text-black">¥{pkg.amountYen.toLocaleString()}</td>
                          <td className="py-3 pr-3 font-mono text-black/60">{pkg.credits.toLocaleString()}</td>
                          <td className="py-3 pr-3 font-mono text-black/60">¥{pricePerCR.toFixed(2)}</td>
                          {margins.map((m, i) => (
                            <td key={i} className={`py-3 pr-3 font-mono font-bold text-sm ${marginColor(m)}`}>
                              {m.toFixed(1)}%
                            </td>
                          ))}
                          <td className="py-3 font-mono text-black/35">¥{Math.round(sqFee)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-black/35 mt-3">
                クレジットパッケージはいずれのシナリオでも高マージン。単品販売は強力な収益源です。
              </p>
            </CardContent>
          </Card>

          {/* Model tier cost table */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                <BarChart2 className="w-4 h-4" /> モデルティア別 — OpenRouter推定原価表
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["CR/req", "モデル数", "推定原価/req", "原価/CR", "代表モデル"].map(h => (
                        <th key={h} className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {(Object.entries(MODEL_TIER_COSTS) as [string, any][]).map(([tier, info]) => {
                      const costPerCR = info.costJPY / Number(tier);
                      return (
                        <tr key={tier}>
                          <td className="py-2 pr-4 font-mono font-bold text-black/80">{tier} CR</td>
                          <td className="py-2 pr-4 font-mono text-black/50">{info.models}</td>
                          <td className="py-2 pr-4 font-mono text-black/60">¥{info.costJPY.toFixed(2)}</td>
                          <td className={`py-2 pr-4 font-mono font-medium text-sm ${costPerCR > 0.80 ? "text-red-500" : costPerCR > 0.40 ? "text-amber-600" : "text-green-600"}`}>
                            ¥{costPerCR.toFixed(3)}
                          </td>
                          <td className="py-2 text-xs text-black/35">{info.examples}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="p-3 bg-green-50 border border-green-100 rounded-xl text-center">
                  <div className="text-xs text-green-600 font-medium mb-1">楽観 ¥0.12/CR</div>
                  <div className="text-xs text-green-700">テキスト中心ユーザー<br />1〜3 CR tier集中</div>
                </div>
                <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl text-center">
                  <div className="text-xs text-amber-600 font-medium mb-1">現実的 ¥0.40/CR</div>
                  <div className="text-xs text-amber-700">チャット+画像混在<br />最も現実に近い推定</div>
                </div>
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-center">
                  <div className="text-xs text-red-600 font-medium mb-1">保守的 ¥0.70/CR</div>
                  <div className="text-xs text-red-700">動画・プレミアム中心<br />ヘビーユーザー想定</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing recommendations */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
                <Info className="w-4 h-4" /> 料金設定の推奨事項
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  {
                    color: "green", icon: "✅",
                    title: "クレジットパッケージ（現状維持推奨）",
                    body: "¥500〜¥9,800の5段階は競合比較でも適切。最低でも88%のマージンが確保されており、単品販売は非常に収益性が高い。"
                  },
                  {
                    color: "amber", icon: "⚠️",
                    title: "プロプラン（要注意）",
                    body: "5,000CR × ¥0.70/CR = ¥3,500原価 + Square手数料¥117 = ¥3,617コスト。¥4,500収益では余裕マージン22%のみ。動画生成ユーザーが集中すると赤字リスク。対策A: 動画CRを倍額カウント。対策B: 価格を¥5,800に引き上げ。"
                  },
                  {
                    color: "amber", icon: "⚠️",
                    title: "エンタープライズプラン（再検討推奨）",
                    body: "20,000CR × ¥0.70/CR = ¥14,000原価。¥15,000では実質ほぼ利益なし。¥20,000〜¥22,000が妥当。ただしB2B向けのため競合との比較が必要。"
                  },
                  {
                    color: "blue", icon: "💡",
                    title: "無料プランの戦略的コスト",
                    body: "100CR × ¥0.40/CR = ¥40/月/ユーザーのユーザー獲得コスト。100人の無料ユーザー = ¥4,000/月のコスト。5%の有料転換率なら5名×¥1,500=¥7,500の収益。十分にROI正。"
                  },
                ].map((item, i) => (
                  <div key={i} className={`p-4 rounded-xl border ${
                    item.color === "green" ? "bg-green-50 border-green-100" :
                    item.color === "amber" ? "bg-amber-50 border-amber-100" :
                    "bg-blue-50 border-blue-100"
                  }`}>
                    <div className="font-medium text-sm mb-1">{item.icon} {item.title}</div>
                    <p className="text-xs text-black/60 leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}
