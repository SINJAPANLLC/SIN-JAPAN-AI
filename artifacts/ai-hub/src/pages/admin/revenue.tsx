import { useState, useEffect, useMemo } from "react";
import { AdminLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  TrendingUp, Users, Zap, CreditCard, BarChart2,
  Calculator, Info, Smartphone, Globe, DollarSign,
} from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell, ComposedChart, Line, Legend,
} from "recharts";

// ─── 定数 ─────────────────────────────────────────────────────────────────────

// プラットフォーム手数料
const PLATFORMS = {
  apple: {
    name: "App Store (iOS)",
    icon: "🍎",
    color: "#374151",
    rate: 0.30,          // 通常レート
    rateSMB: 0.15,       // Small Business (<¥150M/年)
    rateSub2: 0.15,      // サブスク 2年目以降
    notes: ["通常: 30%", "Small Bizプログラム(<¥150M/年): 15%", "サブスク2年目以降: 15%"],
  },
  google: {
    name: "Google Play (Android)",
    icon: "▶",
    color: "#6b7280",
    rate: 0.30,
    rateSMB: 0.15,       // 最初の¥150Mは15%
    rateSub2: 0.15,      // サブスク2年目以降
    notes: ["通常: 30%", "年間¥150M以下の収益: 15%", "サブスク2年目以降: 15%"],
  },
  web: {
    name: "Web (Square)",
    icon: "🌐",
    color: "#9ca3af",
    rate: 0.0325,        // Square Japan オンライン決済
    rateSMB: 0.0325,
    rateSub2: 0.0325,
    notes: ["国内オンライン決済: 3.25%", "Apple/Google手数料なし", "年間¥150M以下でも変わらず"],
  },
};

// プラン定義
const PLAN_DEFS = [
  { slug: "free",       name: "無料",             price: 0,     credits: 100,   key: "free"       as const },
  { slug: "starter",    name: "スターター",       price: 1500,  credits: 1000,  key: "starter"    as const },
  { slug: "pro",        name: "プロ",             price: 4500,  credits: 5000,  key: "pro"        as const },
  { slug: "enterprise", name: "エンタープライズ", price: 15000, credits: 20000, key: "enterprise" as const },
];

// クレジットパッケージ
const CREDIT_PACKAGES = [
  { id: "pack_100",  credits: 100,  amountYen: 500   },
  { id: "pack_300",  credits: 300,  amountYen: 1200  },
  { id: "pack_700",  credits: 700,  amountYen: 2500  },
  { id: "pack_1500", credits: 1500, amountYen: 4800  },
  { id: "pack_3500", credits: 3500, amountYen: 9800  },
];

// API原価シナリオ (¥/CR)
const COST_SCENARIOS = {
  optimistic:   { label: "楽観 (テキスト中心)",    costPerCR: 0.12, color: "#16a34a" },
  realistic:    { label: "現実的 (チャット+画像)",  costPerCR: 0.40, color: "#d97706" },
  conservative: { label: "保守的 (動画・高額多用)", costPerCR: 0.70, color: "#dc2626" },
};

// モデルティア原価表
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
   50: { costJPY: 40.00, models:  1, examples: "Runway Gen-3 Alpha" },
   55: { costJPY: 44.00, models:  2, examples: "Kling-v3-Pro, Sora-2" },
   70: { costJPY: 60.00, models:  2, examples: "Kling-O3, Veo-3" },
  100: { costJPY: 85.00, models:  1, examples: "Veo-3.1" },
};

function marginColor(m: number) {
  if (m >= 70) return "text-green-600";
  if (m >= 50) return "text-amber-600";
  if (m >= 30) return "text-orange-600";
  return "text-red-600";
}
function marginBg(m: number) {
  if (m >= 70) return "bg-green-50 border-green-200 text-green-800";
  if (m >= 50) return "bg-amber-50 border-amber-200 text-amber-800";
  if (m >= 30) return "bg-orange-50 border-orange-200 text-orange-800";
  return "bg-red-50 border-red-200 text-red-800";
}

function fmt(n: number) { return `¥${Math.round(n).toLocaleString()}`; }
function pct(n: number) { return `${n.toFixed(1)}%`; }

// ─── API hook ─────────────────────────────────────────────────────────────────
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
const TABS = ["収益概要", "シミュレーター", "プラットフォーム比較", "キャッシュフロー", "コスト分析"] as const;
type Tab = typeof TABS[number];

// ─── Main ──────────────────────────────────────────────────────────────────────
export default function AdminRevenue() {
  const { data, loading } = useRevenue();
  const [tab, setTab] = useState<Tab>("シミュレーター");

  // Simulator state
  const [infraCost, setInfraCost] = useState(15000);
  const [usersByPlan, setUsersByPlan] = useState({ free: 200, starter: 30, pro: 8, enterprise: 1 });
  const [costScenario, setCostScenario] = useState<keyof typeof COST_SCENARIOS>("realistic");
  const [platformSplit, setPlatformSplit] = useState({ apple: 30, google: 25, web: 45 }); // %
  const [useSmallBiz, setUseSmallBiz] = useState(true); // Small Business Program

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const mrr: number = data?.mrr ?? 0;
  const activeSubs: number = data?.activeSubscriptions ?? 0;
  const creditsUsed: number = data?.totalCreditsUsed ?? 0;
  const plans: any[] = data?.plans ?? [];
  const creditActivity: any[] = (data?.creditActivity ?? []).map((r: any) => ({
    ...r, day: String(r.day).slice(5), used: Number(r.used), purchased: Number(r.purchased),
  }));

  // ── Helper: calc effective platform fee ───────────────────────────────────────
  const effectiveFee = (platform: keyof typeof PLATFORMS, isYear2 = false) => {
    const p = PLATFORMS[platform];
    if (platform === "web") return p.rate;
    if (isYear2) return p.rateSub2;
    return useSmallBiz ? p.rateSMB : p.rate;
  };

  // ── Simulator core calculation ────────────────────────────────────────────────
  const cpCR = COST_SCENARIOS[costScenario].costPerCR;
  const totalUserCount = Object.values(usersByPlan).reduce((a, b) => a + b, 0);

  // Per-plan, per-platform breakdown
  const simDetail = PLAN_DEFS.map(p => {
    const users = usersByPlan[p.key];
    const grossRevenue = p.price * users;
    const apiCost = p.credits * cpCR * users;

    const platforms = (Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
      const pShare = platformSplit[pk] / 100;
      const pUsers = users * pShare;
      const pGross = p.price * pUsers;
      const fee = effectiveFee(pk);
      const pFee = pGross * fee;
      const pNet = pGross - pFee - (apiCost * pShare);
      const margin = pGross > 0 ? (pNet / pGross) * 100 : 0;
      return { platform: pk, users: pUsers, gross: pGross, fee: pFee, feeRate: fee, net: pNet, margin };
    });

    const totalFees = platforms.reduce((s, pf) => s + pf.fee, 0);
    const netRevenue = grossRevenue - totalFees - apiCost;
    const margin = grossRevenue > 0 ? (netRevenue / grossRevenue) * 100 : 0;
    return { ...p, users, grossRevenue, apiCost, totalFees, netRevenue, margin, platforms };
  });

  const totalGross = simDetail.reduce((s, r) => s + r.grossRevenue, 0);
  const totalFees = simDetail.reduce((s, r) => s + r.totalFees, 0);
  const totalApiCost = simDetail.reduce((s, r) => s + r.apiCost, 0);
  const totalNet = totalGross - totalFees - totalApiCost;
  const totalNetAfterInfra = totalNet - infraCost;
  const totalMargin = totalGross > 0 ? (totalNet / totalGross) * 100 : 0;

  // ── Cash flow projection (12 months) ─────────────────────────────────────────
  const growthRate = 0.08; // 8% month-over-month user growth
  const cashFlowData = Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const growthMul = Math.pow(1 + growthRate, i);
    const mGross = totalGross * growthMul;
    const mFees = totalFees * growthMul;
    const mApi = totalApiCost * growthMul;
    const mNet = mGross - mFees - mApi - infraCost;
    return {
      month: `${month}月`,
      gross: Math.round(mGross),
      platformFees: Math.round(mFees),
      apiCost: Math.round(mApi),
      infraCost,
      net: Math.round(mNet),
    };
  });
  const cumulative = cashFlowData.reduce<{ month: string; cumNet: number; net: number }[]>((acc, row) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].cumNet : 0;
    acc.push({ month: row.month, cumNet: prev + row.net, net: row.net });
    return acc;
  }, []);

  // ── Platform comparison for plan ─────────────────────────────────────────────
  const planPlatformTable = PLAN_DEFS.filter(p => p.price > 0).map(p => {
    return {
      ...p,
      platforms: (Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
        const fee = effectiveFee(pk);
        const feeAmt = p.price * fee;
        const apiAmt = p.credits * cpCR;
        const netProfit = p.price - feeAmt - apiAmt;
        const margin = ((netProfit) / p.price) * 100;
        const fee2 = effectiveFee(pk, true);
        const feeAmt2 = p.price * fee2;
        const net2 = p.price - feeAmt2 - apiAmt;
        const margin2 = (net2 / p.price) * 100;
        return { platform: pk, feeRate: fee, feeAmt, apiAmt, netProfit, margin, margin2, feeRate2: fee2, feeAmt2, net2 };
      }),
    };
  });

  return (
    <AdminLayout>
      <div className="mb-5">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-black/40" /> 収益管理 — 詳細財務分析
        </h1>
        <p className="text-black/35 mt-0.5 text-sm">Apple・Google・Web 手数料 / API原価 / 利益 / キャッシュフロー</p>
      </div>

      {/* KPI bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { title: "MRR（実績）",   value: fmt(mrr),              icon: TrendingUp, sub: "ライブデータ" },
          { title: "有効サブスク",   value: activeSubs.toString(), icon: Users,      sub: "全プラン合計" },
          { title: "累計CR消費",    value: creditsUsed.toLocaleString(), icon: Zap, sub: "クレジット使用量" },
          { title: "設定プラン",     value: plans.length.toString(), icon: CreditCard, sub: "アクティブプラン" },
        ].map((c, i) => (
          <Card key={i} className="bg-white border-black/8">
            <CardHeader className="flex flex-row items-center justify-between pb-1.5">
              <CardTitle className="text-[10px] font-medium text-black/35 uppercase tracking-wider">{c.title}</CardTitle>
              <c.icon className="w-3.5 h-3.5 text-black/20" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-black">{c.value}</div>
              <p className="text-xs text-black/25 mt-0.5">{c.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-0.5 mb-5 border-b border-black/8 overflow-x-auto">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors -mb-px ${
              tab === t ? "border-black text-black" : "border-transparent text-black/35 hover:text-black/60"
            }`}
          >{t}</button>
        ))}
      </div>

      {/* ════════════════ Tab: 収益概要 ════════════════ */}
      {tab === "収益概要" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="bg-white border-black/8">
              <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><CreditCard className="w-4 h-4" />プラン別サブスクリプション</CardTitle></CardHeader>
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
                            <div className="h-full rounded-full bg-black/20" style={{ width: `${Math.max((Number(plan.subscribers)/Math.max(activeSubs,1))*100, Number(plan.subscribers)>0?8:0)}%` }} />
                          </div>
                          <span className="text-xs text-black/40 flex-shrink-0">{plan.subscribers} 名</span>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-medium text-black/60 w-20 text-right">¥{Number(plan.revenue).toLocaleString()}</span>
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
              <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><Users className="w-4 h-4" />プラン別ユーザー数</CardTitle></CardHeader>
              <CardContent className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={plans.map(p => ({ name: p.name, subscribers: Number(p.subscribers) }))} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="rgba(0,0,0,0.15)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor:'#fff', borderColor:'rgba(0,0,0,0.1)', borderRadius:'8px', fontSize:'12px' }} formatter={(v:any)=>[v,'ユーザー数']} />
                    <Bar dataKey="subscribers" radius={[4,4,0,0]}>
                      {plans.map((_:any,i:number)=><Cell key={i} fill={PLAN_COLORS[i%4]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
          {creditActivity.length > 0 && (
            <Card className="bg-white border-black/8">
              <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><Zap className="w-4 h-4" />クレジット消費トレンド（30日間）</CardTitle></CardHeader>
              <CardContent className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={creditActivity} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                    <defs><linearGradient id="gu" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#000" stopOpacity={0.12} /><stop offset="95%" stopColor="#000" stopOpacity={0.01} /></linearGradient></defs>
                    <XAxis dataKey="day" stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor:'#fff', borderColor:'rgba(0,0,0,0.1)', borderRadius:'8px', fontSize:'12px' }} formatter={(v:any,name:string)=>[v,name==='used'?'消費':'購入']} />
                    <Area type="monotone" dataKey="used" stroke="rgba(0,0,0,0.5)" strokeWidth={2} fillOpacity={1} fill="url(#gu)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
          {mrr === 0 && (
            <div className="bg-black/3 border border-black/6 rounded-2xl p-8 text-center">
              <TrendingUp className="w-8 h-8 text-black/15 mx-auto mb-3" />
              <p className="text-sm text-black/40 font-medium">まだサブスクリプション収益がありません</p>
              <p className="text-xs text-black/25 mt-1">ユーザーがプランに加入すると収益データが表示されます</p>
            </div>
          )}
        </div>
      )}

      {/* ════════════════ Tab: シミュレーター ════════════════ */}
      {tab === "シミュレーター" && (
        <div className="space-y-5">
          {/* Controls row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* User counts */}
            <Card className="bg-white border-black/8 lg:col-span-1">
              <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><Users className="w-4 h-4" />ユーザー数</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {PLAN_DEFS.map(p => (
                  <div key={p.key}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-black/60">{p.name}</span>
                      <div className="flex items-center gap-1">
                        <input type="number" min={0} max={10000} value={usersByPlan[p.key]}
                          onChange={e => setUsersByPlan(prev => ({ ...prev, [p.key]: Math.max(0, parseInt(e.target.value)||0) }))}
                          className="w-14 text-right text-xs font-mono border border-black/15 rounded-lg px-2 py-0.5 focus:outline-none focus:border-black/40" />
                        <span className="text-xs text-black/30">名</span>
                      </div>
                    </div>
                    <input type="range" min={0} max={p.key==="free"?2000:p.key==="starter"?500:p.key==="pro"?200:50}
                      value={usersByPlan[p.key]}
                      onChange={e => setUsersByPlan(prev => ({ ...prev, [p.key]: parseInt(e.target.value) }))}
                      className="w-full accent-black h-1 cursor-pointer" />
                    <div className="text-[10px] text-black/25 mt-0.5">¥{p.price.toLocaleString()}/月 × {usersByPlan[p.key]}名 = {fmt(p.price * usersByPlan[p.key])}</div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Platform split + scenario */}
            <Card className="bg-white border-black/8 lg:col-span-2">
              <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><Smartphone className="w-4 h-4" />プラットフォーム比率 & コストシナリオ</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Platform sliders */}
                  <div>
                    <div className="text-xs font-medium text-black/40 uppercase tracking-wider mb-3">プラットフォーム比率（合計100%）</div>
                    {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                      const p = PLATFORMS[pk];
                      return (
                        <div key={pk} className="mb-3">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm">{p.icon} {p.name.split(" ")[0]}</span>
                            <span className="text-sm font-mono font-medium text-black/70">{platformSplit[pk]}%</span>
                          </div>
                          <input type="range" min={0} max={100} value={platformSplit[pk]}
                            onChange={e => {
                              const val = parseInt(e.target.value);
                              const others = (Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).filter(k => k !== pk);
                              const remaining = 100 - val;
                              const total = platformSplit[others[0]] + platformSplit[others[1]];
                              setPlatformSplit(prev => ({
                                ...prev, [pk]: val,
                                [others[0]]: total > 0 ? Math.round((prev[others[0]] / total) * remaining) : Math.round(remaining/2),
                                [others[1]]: total > 0 ? remaining - Math.round((prev[others[0]] / total) * remaining) : remaining - Math.round(remaining/2),
                              }));
                            }}
                            className="w-full accent-black h-1 cursor-pointer" />
                          <div className="text-[10px] text-black/30 mt-0.5">手数料 {(effectiveFee(pk) * 100).toFixed(2)}%</div>
                        </div>
                      );
                    })}
                    {/* Platform split visual bar */}
                    <div className="flex h-3 rounded-full overflow-hidden mt-1">
                      <div className="bg-gray-800 transition-all" style={{ width: `${platformSplit.apple}%` }} title="Apple" />
                      <div className="bg-gray-500 transition-all" style={{ width: `${platformSplit.google}%` }} title="Google" />
                      <div className="bg-gray-300 transition-all" style={{ width: `${platformSplit.web}%` }} title="Web" />
                    </div>
                    <div className="flex text-[10px] text-black/35 mt-1 justify-between">
                      <span>🍎 {platformSplit.apple}%</span>
                      <span>▶ {platformSplit.google}%</span>
                      <span>🌐 {platformSplit.web}%</span>
                    </div>
                    <label className="flex items-center gap-2 mt-3 cursor-pointer">
                      <input type="checkbox" checked={useSmallBiz} onChange={e => setUseSmallBiz(e.target.checked)} className="accent-black" />
                      <span className="text-xs text-black/60">Small Bizプログラム適用（Apple/Google 15%）</span>
                    </label>
                  </div>

                  {/* Cost scenario */}
                  <div>
                    <div className="text-xs font-medium text-black/40 uppercase tracking-wider mb-3">API利用シナリオ</div>
                    {(Object.entries(COST_SCENARIOS) as [keyof typeof COST_SCENARIOS, any][]).map(([k, s]) => (
                      <label key={k} className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all mb-2 ${costScenario===k ? "border-black/25 bg-black/3" : "border-black/8"}`}>
                        <input type="radio" name="cs" value={k} checked={costScenario===k} onChange={() => setCostScenario(k)} className="accent-black" />
                        <span className="text-xs text-black/70 flex-1">{s.label}</span>
                        <span className="text-xs font-mono font-semibold" style={{ color: s.color }}>¥{s.costPerCR}/CR</span>
                      </label>
                    ))}
                    <div className="mt-3">
                      <div className="text-xs font-medium text-black/40 uppercase tracking-wider mb-1.5">インフラ固定費 (¥/月)</div>
                      <input type="number" value={infraCost} onChange={e => setInfraCost(Math.max(0, parseInt(e.target.value)||0))}
                        className="w-full border border-black/15 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40" />
                      <p className="text-[10px] text-black/25 mt-1">Neon DB・ドメイン・サーバーなど</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: "月間売上（MRR）", value: fmt(totalGross), sub: `ARR ${fmt(totalGross*12)}` },
              { label: "プラットフォーム手数料", value: fmt(totalFees), sub: `${pct(totalGross>0?totalFees/totalGross*100:0)}` },
              { label: "API原価（推定）", value: fmt(totalApiCost), sub: `¥${cpCR}/CR` },
              { label: "粗利益", value: fmt(totalNet), sub: `粗利率 ${pct(totalMargin)}` },
              { label: "純利益（固定費後）", value: fmt(totalNetAfterInfra), sub: `固定費 ${fmt(infraCost)}/月` },
            ].map((item, i) => (
              <Card key={i} className="bg-white border-black/8">
                <CardContent className="pt-4">
                  <div className="text-[10px] text-black/35 uppercase tracking-wider mb-1">{item.label}</div>
                  <div className={`text-lg font-bold ${item.label.includes("純利益") && totalNetAfterInfra<0 ? "text-red-500" : "text-black"}`}>{item.value}</div>
                  <div className="text-xs text-black/30 mt-0.5">{item.sub}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Per-plan breakdown */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60">プラン別 — 手数料・原価・利益内訳</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["プラン","ユーザー","月額","MRR","🍎手数料","▶手数料","🌐手数料","API原価","粗利","粗利率"].map(h => (
                        <th key={h} className="text-left text-[10px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {simDetail.map(r => {
                      const appleFee = r.platforms.find(p=>p.platform==="apple")!.fee;
                      const googleFee = r.platforms.find(p=>p.platform==="google")!.fee;
                      const webFee = r.platforms.find(p=>p.platform==="web")!.fee;
                      return (
                        <tr key={r.slug}>
                          <td className="py-2.5 pr-3 font-medium text-black/80 text-xs">{r.name}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-black/50">{r.users}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-black/50">{r.price>0?fmt(r.price):"無料"}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-black">{fmt(r.grossRevenue)}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-gray-500">{fmt(appleFee)}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-gray-400">{fmt(googleFee)}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-gray-300">{fmt(webFee)}</td>
                          <td className="py-2.5 pr-3 font-mono text-xs text-amber-600">{fmt(r.apiCost)}</td>
                          <td className={`py-2.5 pr-3 font-mono text-xs font-semibold ${r.netRevenue<0?"text-red-500":"text-black/70"}`}>{fmt(r.netRevenue)}</td>
                          <td className={`py-2.5 font-mono text-xs font-bold ${marginColor(r.margin)}`}>{r.grossRevenue>0?pct(r.margin):"—"}</td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 border-black/15 font-bold text-xs">
                      <td className="py-2.5 pr-3 text-black">合計</td>
                      <td className="py-2.5 pr-3 font-mono text-black/70">{totalUserCount}</td>
                      <td className="py-2.5 pr-3" />
                      <td className="py-2.5 pr-3 font-mono text-black">{fmt(totalGross)}</td>
                      <td colSpan={3} className="py-2.5 pr-3 font-mono text-gray-500">手数料計: {fmt(totalFees)}</td>
                      <td className="py-2.5 pr-3 font-mono text-amber-600">{fmt(totalApiCost)}</td>
                      <td className={`py-2.5 pr-3 font-mono ${totalNet<0?"text-red-500":"text-black"}`}>{fmt(totalNet)}</td>
                      <td className={`py-2.5 font-mono font-bold ${marginColor(totalMargin)}`}>{pct(totalMargin)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ════════════════ Tab: プラットフォーム比較 ════════════════ */}
      {tab === "プラットフォーム比較" && (
        <div className="space-y-5">
          {/* Platform fee overview cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
              const p = PLATFORMS[pk];
              const fee = effectiveFee(pk);
              return (
                <Card key={pk} className="bg-white border-black/8">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-bold text-black flex items-center gap-2">
                      <span className="text-2xl">{p.icon}</span> {p.name.split(" ")[0]}
                    </CardTitle>
                    <p className="text-xs text-black/40">{p.name}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-black mb-1">{(fee*100).toFixed(2)}%</div>
                    <div className="text-xs text-black/40 mb-3">実効手数料レート</div>
                    <ul className="space-y-1">
                      {p.notes.map((n, i) => (
                        <li key={i} className="text-xs text-black/50 flex items-start gap-1.5">
                          <span className="text-black/25 mt-0.5">•</span>{n}
                        </li>
                      ))}
                    </ul>
                    {pk !== "web" && (
                      <div className={`mt-3 px-3 py-2 rounded-xl text-xs ${useSmallBiz ? "bg-green-50 text-green-700 border border-green-100" : "bg-amber-50 text-amber-700 border border-amber-100"}`}>
                        Small Biz: {useSmallBiz ? "✅ 適用中（15%）" : "⬜ 未適用（30%）"}
                      </div>
                    )}
                    {pk === "web" && (
                      <div className="mt-3 px-3 py-2 rounded-xl text-xs bg-green-50 text-green-700 border border-green-100">
                        ✅ Apple/Googleの10倍以上有利
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Per plan, per platform profitability */}
          <Card className="bg-white border-black/8">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-black/60">プラン × プラットフォーム — 利益率比較表</CardTitle>
              <p className="text-xs text-black/35 mt-0.5">シナリオ: {COST_SCENARIOS[costScenario].label} (¥{cpCR}/CR)</p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">プラン</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">月額</th>
                      {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => (
                        <th key={pk} colSpan={2} className="text-center text-[11px] font-medium text-black/30 uppercase tracking-wider pb-2 px-2 border-l border-black/6">
                          {PLATFORMS[pk].icon} {PLATFORMS[pk].name.split(" ")[0]}
                        </th>
                      ))}
                    </tr>
                    <tr className="border-b border-black/6">
                      <th colSpan={2} />
                      {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => (
                        <>
                          <th key={`${pk}-1`} className="text-[10px] text-black/25 pb-1.5 pr-1 border-l border-black/6 text-center">1年目</th>
                          <th key={`${pk}-2`} className="text-[10px] text-black/25 pb-1.5 pl-1 pr-4 text-center">2年目+</th>
                        </>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {planPlatformTable.map(plan => (
                      <tr key={plan.slug}>
                        <td className="py-3 pr-4 font-medium text-black/80">{plan.name}</td>
                        <td className="py-3 pr-4 font-mono text-black/60 text-sm">¥{plan.price.toLocaleString()}</td>
                        {plan.platforms.map(pp => (
                          <>
                            <td key={`${plan.slug}-${pp.platform}-1`} className="py-3 pr-1 text-center border-l border-black/6">
                              <div className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold border ${marginBg(pp.margin)}`}>
                                {pct(pp.margin)}
                              </div>
                              <div className="text-[10px] text-black/30 mt-0.5">{fmt(pp.netProfit)}</div>
                            </td>
                            <td key={`${plan.slug}-${pp.platform}-2`} className="py-3 pl-1 pr-4 text-center">
                              <div className={`inline-block px-2 py-0.5 rounded-lg text-xs font-bold border ${marginBg(pp.margin2)}`}>
                                {pct(pp.margin2)}
                              </div>
                              <div className="text-[10px] text-black/30 mt-0.5">{fmt(pp.net2)}</div>
                            </td>
                          </>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 p-3 bg-black/3 rounded-xl flex items-start gap-2">
                <Info className="w-4 h-4 text-black/30 flex-shrink-0 mt-0.5" />
                <div className="text-xs text-black/50">
                  <strong>Web決済が圧倒的に有利。</strong> Apple/Googleは30%（Small Biz適用で15%）を持っていかれるのに対し、Square Webは3.25%のみ。
                  Webユーザー比率を高めることが収益最大化の鍵です。<br />
                  2年目以降のサブスク継続ユーザーはApple/Googleも15%に下がり収益改善します。
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Credit package platform comparison */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60">クレジットパッケージ × プラットフォーム — 実収益</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">パッケージ</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">定価</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">API原価</th>
                      {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => (
                        <th key={pk} className="text-center text-[11px] font-medium text-black/30 uppercase pb-2 px-3 border-l border-black/6">
                          {PLATFORMS[pk].icon}手数料後利益
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {CREDIT_PACKAGES.map(pkg => {
                      const apiCost = pkg.credits * cpCR;
                      return (
                        <tr key={pkg.id}>
                          <td className="py-2.5 pr-4 font-medium text-black/70 text-xs">{pkg.credits.toLocaleString()} CR</td>
                          <td className="py-2.5 pr-4 font-mono text-xs text-black">¥{pkg.amountYen.toLocaleString()}</td>
                          <td className="py-2.5 pr-4 font-mono text-xs text-amber-600">{fmt(apiCost)}</td>
                          {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                            const fee = effectiveFee(pk);
                            const feeAmt = pkg.amountYen * fee;
                            const profit = pkg.amountYen - feeAmt - apiCost;
                            const margin = (profit / pkg.amountYen) * 100;
                            return (
                              <td key={pk} className="py-2.5 px-3 text-center border-l border-black/6">
                                <div className={`font-mono text-xs font-bold ${marginColor(margin)}`}>{fmt(profit)}</div>
                                <div className={`text-[10px] ${marginColor(margin)}`}>{pct(margin)}</div>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ════════════════ Tab: キャッシュフロー ════════════════ */}
      {tab === "キャッシュフロー" && (
        <div className="space-y-5">
          <div className="p-4 bg-black/3 rounded-xl border border-black/6 text-xs text-black/50 flex items-start gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-black/30" />
            <span>月8%のユーザー成長率を仮定した12ヶ月予測。シミュレーターの設定（ユーザー数・プラットフォーム比率・コストシナリオ・インフラ費用）が反映されます。</span>
          </div>

          {/* Stacked area chart */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><TrendingUp className="w-4 h-4" />月間収支推移（12ヶ月）</CardTitle></CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={cashFlowData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="rgba(0,0,0,0.15)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `¥${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ backgroundColor:'#fff', borderColor:'rgba(0,0,0,0.1)', borderRadius:'8px', fontSize:'11px' }}
                    formatter={(v:any, name:string) => [fmt(v), name==="gross"?"売上":name==="platformFees"?"P/F手数料":name==="apiCost"?"API原価":name==="infraCost"?"固定費":"純利益"]} />
                  <Legend formatter={(v:string)=>({gross:"売上",platformFees:"P/F手数料",apiCost:"API原価",net:"純利益"}[v]||v)} />
                  <Bar dataKey="gross" fill="#e5e7eb" radius={[2,2,0,0]} />
                  <Bar dataKey="platformFees" fill="#9ca3af" radius={[2,2,0,0]} />
                  <Bar dataKey="apiCost" fill="#fcd34d" radius={[2,2,0,0]} />
                  <Line type="monotone" dataKey="net" stroke="#000" strokeWidth={2.5} dot={{ fill: "#000", r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Cumulative chart */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><DollarSign className="w-4 h-4" />累積キャッシュフロー（12ヶ月）</CardTitle></CardHeader>
            <CardContent className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cumulative} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gcf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#000" stopOpacity={0.12} />
                      <stop offset="95%" stopColor="#000" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="rgba(0,0,0,0.15)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `¥${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ backgroundColor:'#fff', borderColor:'rgba(0,0,0,0.1)', borderRadius:'8px', fontSize:'11px' }}
                    formatter={(v:any) => [fmt(v as number), "累積純利益"]} />
                  <Area type="monotone" dataKey="cumNet" stroke="#000" strokeWidth={2} fillOpacity={1} fill="url(#gcf)" dot={{ fill: "#000", r: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Monthly cash flow table */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60">月次キャッシュフロー詳細</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["月", "総売上", "P/F手数料", "API原価", "固定費", "純利益", "累積"].map(h => (
                        <th key={h} className="text-left text-[10px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-3">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {cashFlowData.map((row, i) => {
                      const cum = cumulative[i].cumNet;
                      return (
                        <tr key={row.month}>
                          <td className="py-2 pr-3 font-medium text-black/70">{row.month}</td>
                          <td className="py-2 pr-3 font-mono text-black">{fmt(row.gross)}</td>
                          <td className="py-2 pr-3 font-mono text-gray-400">{fmt(row.platformFees)}</td>
                          <td className="py-2 pr-3 font-mono text-amber-600">{fmt(row.apiCost)}</td>
                          <td className="py-2 pr-3 font-mono text-black/40">{fmt(row.infraCost)}</td>
                          <td className={`py-2 pr-3 font-mono font-semibold ${row.net<0?"text-red-500":"text-black"}`}>{fmt(row.net)}</td>
                          <td className={`py-2 font-mono font-bold ${cum<0?"text-red-500":"text-green-600"}`}>{fmt(cum)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-black/15">
                      <td className="py-2 pr-3 font-bold text-black text-xs">12ヶ月計</td>
                      <td className="py-2 pr-3 font-mono font-bold text-black text-xs">{fmt(cashFlowData.reduce((s,r)=>s+r.gross,0))}</td>
                      <td className="py-2 pr-3 font-mono text-gray-400 text-xs">{fmt(cashFlowData.reduce((s,r)=>s+r.platformFees,0))}</td>
                      <td className="py-2 pr-3 font-mono text-amber-600 text-xs">{fmt(cashFlowData.reduce((s,r)=>s+r.apiCost,0))}</td>
                      <td className="py-2 pr-3 font-mono text-black/40 text-xs">{fmt(infraCost*12)}</td>
                      <td className="py-2 pr-3 font-mono font-bold text-xs">{fmt(cashFlowData.reduce((s,r)=>s+r.net,0))}</td>
                      <td className={`py-2 font-mono font-bold text-xs ${cumulative[11].cumNet<0?"text-red-500":"text-green-600"}`}>{fmt(cumulative[11].cumNet)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ════════════════ Tab: コスト分析 ════════════════ */}
      {tab === "コスト分析" && (
        <div className="space-y-5">
          {/* Plan margin at 3 scenarios */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60">サブスクプラン — 原価・マージン分析（CR全消費時）</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-black/8">
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">プラン</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">月額</th>
                      <th className="text-left text-[11px] font-medium text-black/30 uppercase pb-2 pr-4">付与CR</th>
                      <th className="text-left text-[11px] font-medium text-green-600 uppercase pb-2 pr-4">楽観¥0.12</th>
                      <th className="text-left text-[11px] font-medium text-amber-600 uppercase pb-2 pr-4">現実¥0.40</th>
                      <th className="text-left text-[11px] font-medium text-red-500 uppercase pb-2">保守¥0.70</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {PLAN_DEFS.map(p => {
                      const scenarios = [0.12, 0.40, 0.70].map(cr => {
                        const fee = (p.price * effectiveFee("web")); // Webベースで計算
                        const cost = p.credits * cr;
                        const profit = p.price - fee - cost;
                        const margin = p.price > 0 ? (profit / p.price) * 100 : null;
                        return { cost, profit, margin };
                      });
                      return (
                        <tr key={p.slug}>
                          <td className="py-3 pr-4 font-medium text-black/80">{p.name}</td>
                          <td className="py-3 pr-4 font-mono text-black/60">{p.price>0?`¥${p.price.toLocaleString()}`:"無料"}</td>
                          <td className="py-3 pr-4 font-mono text-black/60">{p.credits.toLocaleString()} CR</td>
                          {scenarios.map((s, i) => (
                            <td key={i} className="py-3 pr-4">
                              {p.price === 0 ? <span className="text-black/25 text-xs">—</span> : (
                                <div>
                                  <span className={`font-mono font-bold text-sm ${marginColor(s.margin!)}`}>{s.margin!.toFixed(0)}%</span>
                                  <span className="text-xs text-black/30 ml-1">(原価{fmt(s.cost)})</span>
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
                <p className="text-xs text-amber-700"><strong>⚠️ プロプランのリスク：</strong> 保守シナリオ(¥0.70/CR)では5,000CR × ¥0.70 = ¥3,500原価 + Square¥146 = ¥4,500収益に対しマージンわずか19%。動画ヘビーユーザー集中時は赤字リスクあり。プロは¥5,800〜¥6,000を推奨。</p>
              </div>
            </CardContent>
          </Card>

          {/* Model tier cost */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><BarChart2 className="w-4 h-4" />モデルティア別 OpenRouter推定原価表（126モデル）</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-black/8">
                      {["CR/req","モデル数","推定原価/req","原価/CR","代表モデル"].map(h => (
                        <th key={h} className="text-left text-[10px] font-medium text-black/30 uppercase tracking-wider pb-2 pr-4">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/4">
                    {(Object.entries(MODEL_TIER_COSTS) as [string, any][]).map(([tier, info]) => {
                      const costPerCR = info.costJPY / Number(tier);
                      return (
                        <tr key={tier}>
                          <td className="py-1.5 pr-4 font-mono font-bold text-black/80">{tier} CR</td>
                          <td className="py-1.5 pr-4 font-mono text-black/50">{info.models}</td>
                          <td className="py-1.5 pr-4 font-mono text-black/60">¥{info.costJPY.toFixed(2)}</td>
                          <td className={`py-1.5 pr-4 font-mono font-medium ${costPerCR>0.80?"text-red-500":costPerCR>0.40?"text-amber-600":"text-green-600"}`}>
                            ¥{costPerCR.toFixed(3)}
                          </td>
                          <td className="py-1.5 text-black/35">{info.examples}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card className="bg-white border-black/8">
            <CardHeader><CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2"><Info className="w-4 h-4" />料金設定の推奨事項</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { color: "green", icon: "✅", title: "Web決済を優先（Square 3.25% vs Apple/Google 15〜30%）",
                    body: "WebユーザーはApple/Google手数料が一切かかりません。SNS広告・LP・メールなどWebからの流入を増やすことが最大の収益改善策です。Web比率45%→70%に上げるだけでP/F手数料が約30%削減できます。" },
                  { color: "green", icon: "✅", title: "クレジットパッケージ（現状維持推奨）",
                    body: "¥500〜¥9,800の5段階はどのシナリオでも高マージン（Web 88〜94%）。単品販売でサブスクよりも高い収益性を確保できています。" },
                  { color: "amber", icon: "⚠️", title: "プロプラン — 値上げを推奨（¥4,500→¥5,800〜¥6,000）",
                    body: "5,000CR × ¥0.70 = ¥3,500原価。Apple/Googleでは追加で30%手数料 = ¥1,350。¥4,500では赤字(-¥350)。Web専用なら現状OK。Apple/Google展開を見込むなら¥5,800以上が安全圏。" },
                  { color: "amber", icon: "⚠️", title: "エンタープライズ — 値上げを推奨（¥15,000→¥20,000〜¥22,000）",
                    body: "20,000CR × ¥0.70 = ¥14,000原価。Apple/Google 15% = ¥2,250。¥15,000では赤字リスク。¥20,000なら現実シナリオで55%マージン確保可能。" },
                  { color: "blue", icon: "💡", title: "サブスク継続率の向上 = 手数料削減",
                    body: "Apple/GoogleはサブスクX年目以降15%に下がります（最初の12ヶ月は30%）。解約率を下げて継続ユーザーを増やすことで、自動的に手数料コストが半減します。" },
                ].map((item, i) => (
                  <div key={i} className={`p-4 rounded-xl border ${item.color==="green"?"bg-green-50 border-green-100":item.color==="amber"?"bg-amber-50 border-amber-100":"bg-blue-50 border-blue-100"}`}>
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
