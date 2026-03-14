import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Users, TrendingUp, BarChart2 } from "lucide-react";

const token = () => localStorage.getItem("token");
const COLORS = ["#000000", "#404040", "#707070", "#a0a0a0", "#d0d0d0"];

export default function AdminSegments() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/segments", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const planDist: any[] = data?.planDistribution ?? [];
  const signups: any[] = (data?.monthlySignups?.rows ?? data?.monthlySignups ?? []).map((r: any) => ({
    month: String(r.month).slice(5),
    signups: Number(r.signups),
  }));

  const total = planDist.reduce((s: number, p: any) => s + (p.value || 0), 0);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">セグメント分析</h1>
        <p className="text-black/40 text-sm mt-1">ユーザー分布・登録トレンド・プラン内訳</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "アクティブユーザー", value: (data?.totalActiveUsers ?? 0).toLocaleString(), icon: Users },
          { label: "有料プランユーザー", value: planDist.reduce((s: number, p: any) => s + p.value, 0).toLocaleString(), icon: TrendingUp },
          { label: "今月の登録数", value: (signups[signups.length - 1]?.signups ?? 0).toString(), icon: BarChart2 },
        ].map((c, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center flex-shrink-0">
              <c.icon className="w-5 h-5 text-black/50" />
            </div>
            <div>
              <div className="text-xs text-black/40 font-medium">{c.label}</div>
              <div className="text-xl font-bold text-black">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-black/8 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-black mb-1">プラン別ユーザー分布</h3>
          <p className="text-xs text-black/40 mb-5">アクティブサブスク内訳</p>
          {planDist.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm text-black/30">データなし</div>
          ) : (
            <div className="flex gap-6 items-center">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={planDist} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" paddingAngle={2}>
                    {planDist.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {planDist.map((p: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="text-xs text-black/70">{p.name}</span>
                    <span className="text-xs font-semibold text-black ml-auto pl-4">{p.value}</span>
                    <span className="text-[10px] text-black/30">({total > 0 ? Math.round((p.value / total) * 100) : 0}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white border border-black/8 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-black mb-1">月別新規登録数</h3>
          <p className="text-xs text-black/40 mb-5">過去12ヶ月の登録トレンド</p>
          {signups.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm text-black/30">データなし</div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={signups} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="month" stroke="rgba(0,0,0,0.12)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(0,0,0,0.12)" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: 8, fontSize: 11 }} />
                <Bar dataKey="signups" name="登録数" fill="#000" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {planDist.length > 0 && (
        <div className="mt-5 bg-white border border-black/8 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-black mb-4">プラン別詳細</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["プラン", "ユーザー数", "構成比"].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {planDist.map((p: any, i: number) => (
                  <tr key={i} className="border-b border-black/5">
                    <td className="px-4 py-3 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                      <span className="text-sm font-medium text-black">{p.name}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-black">{p.value.toLocaleString()} 人</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-black/8 rounded-full max-w-24">
                          <div className="h-full bg-black rounded-full" style={{ width: `${total > 0 ? (p.value / total) * 100 : 0}%` }} />
                        </div>
                        <span className="text-xs text-black/50">{total > 0 ? Math.round((p.value / total) * 100) : 0}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
