import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Users, Zap, CreditCard, BarChart2 } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, Cell } from "recharts";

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

export default function AdminRevenue() {
  const { data, loading } = useRevenue();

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

  const cards = [
    { title: "月間収益（MRR）",     value: `¥${mrr.toLocaleString()}`,         icon: TrendingUp, sub: "アクティブプランの合計" },
    { title: "有効サブスクリプション", value: activeSubs.toLocaleString(),       icon: Users,      sub: `全プラン合計` },
    { title: "総クレジット消費",     value: creditsUsed.toLocaleString(),        icon: Zap,        sub: "累計クレジット使用量" },
    { title: "プラン数",            value: plans.length.toString(),             icon: CreditCard,  sub: "設定済みプラン" },
  ];

  return (
    <AdminLayout>
      <div className="mb-7">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-black/40" /> 収益管理
        </h1>
        <p className="text-black/35 mt-1 text-sm">サブスクリプションとクレジットの収益状況</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {cards.map((card, i) => (
          <Card key={i} className="bg-white border-black/8">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-black/40 uppercase tracking-wider">{card.title}</CardTitle>
              <card.icon className="w-4 h-4 text-black/25" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-black">{card.value}</div>
              <p className="text-xs text-black/30 mt-1">{card.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* プラン別収益 */}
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
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: PLAN_COLORS[i % PLAN_COLORS.length] }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-black/70">{plan.name}</span>
                      <span className="text-xs text-black/40 font-mono">¥{Number(plan.monthlyPrice).toLocaleString()}/月</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex-1 h-1.5 bg-black/6 rounded-full overflow-hidden mr-3">
                        <div className="h-full rounded-full bg-black/20" style={{ width: `${Math.max((Number(plan.subscribers) / Math.max(activeSubs, 1)) * 100, Number(plan.subscribers) > 0 ? 8 : 0)}%` }} />
                      </div>
                      <span className="text-xs text-black/40 flex-shrink-0">{plan.subscribers} 名</span>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-medium text-black/60 flex-shrink-0 w-20 text-right">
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

        {/* プラン別サブスクリプション棒グラフ */}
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
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }}
                  formatter={(v: any) => [v, 'ユーザー数']}
                />
                <Bar dataKey="subscribers" radius={[4,4,0,0]}>
                  {plans.map((_: any, i: number) => (
                    <Cell key={i} fill={PLAN_COLORS[i % PLAN_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* クレジット消費トレンド */}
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
                    <stop offset="5%"  stopColor="#000" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#000" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }}
                  formatter={(v: any, name: string) => [v, name === 'used' ? '消費' : '購入']}
                />
                <Area type="monotone" dataKey="used" stroke="rgba(0,0,0,0.5)" strokeWidth={2} fillOpacity={1} fill="url(#gradUsed)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 収益0の場合のメッセージ */}
      {mrr === 0 && activeSubs === 0 && (
        <div className="mt-4 bg-black/3 border border-black/6 rounded-2xl p-8 text-center">
          <TrendingUp className="w-8 h-8 text-black/15 mx-auto mb-3" />
          <p className="text-sm text-black/40 font-medium">まだサブスクリプション収益がありません</p>
          <p className="text-xs text-black/25 mt-1">ユーザーがプランに加入すると、ここに収益データが表示されます</p>
        </div>
      )}
    </AdminLayout>
  );
}
