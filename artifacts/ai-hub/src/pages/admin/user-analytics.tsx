import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Users, TrendingUp, UserPlus, CreditCard, Search } from "lucide-react";

const tk = () => localStorage.getItem("token");
const COLORS = ["#000", "#404040", "#707070", "#a0a0a0", "#c0c0c0"];

export default function AdminUserAnalytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/user-analytics", { headers: { Authorization: `Bearer ${tk()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const signups = (data?.dailySignups ?? []).map((r: any) => ({ day: String(r.day).slice(5), signups: Number(r.signups) }));
  const planDist = (data?.planDist ?? []).map((p: any) => ({ name: p.plan ?? "無料", value: Number(p.value) }));
  const topUsers = data?.topUsers ?? [];
  const paidRatio = data?.totalUsers > 0 ? Math.round((planDist.reduce((s: number, p: any) => s + p.value, 0) / data.totalUsers) * 100) : 0;

  const kpis = [
    { label: "総ユーザー数", value: (data?.totalUsers ?? 0).toLocaleString(), icon: Users, suffix: "人" },
    { label: "アクティブユーザー", value: (data?.activeUsers ?? 0).toLocaleString(), icon: TrendingUp, suffix: "人" },
    { label: "今月新規登録", value: (data?.newThisMonth ?? 0).toLocaleString(), icon: UserPlus, suffix: "人" },
    { label: "有料会員比率", value: paidRatio.toString(), icon: CreditCard, suffix: "%" },
  ];

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">ユーザー分析</h1>
        <p className="text-black/40 text-sm mt-1">登録・アクティビティ・プラン分布の詳細分析</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((k, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-black/40 font-medium">{k.label}</span>
              <k.icon className="w-4 h-4 text-black/25" />
            </div>
            <p className="text-2xl font-bold text-black">{k.value}<span className="text-sm font-normal text-black/40 ml-1">{k.suffix}</span></p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Daily Signups Chart */}
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-black mb-4">直近14日間 — 新規登録者数</h3>
          {signups.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={signups} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#999" }} />
                <YAxis tick={{ fontSize: 11, fill: "#999" }} allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
                <Bar dataKey="signups" fill="#000" radius={[4, 4, 0, 0]} name="登録者数" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-black/25 text-sm">データなし</div>
          )}
        </div>

        {/* Plan Distribution Pie */}
        <div className="bg-white border border-black/8 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-black mb-4">プラン別ユーザー分布</h3>
          {planDist.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={planDist} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" nameKey="name">
                  {planDist.map((_: any, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #e5e7eb" }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-black/25 text-sm">データなし</div>
          )}
        </div>
      </div>

      {/* Top Users Table */}
      <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-black/6 flex items-center gap-2">
          <Search className="w-4 h-4 text-black/30" />
          <h3 className="text-sm font-semibold text-black">クレジット消費 TOP 10</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/6 bg-black/2">
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">#</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">ユーザー</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">役割</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-black/40">残高</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-black/40">累計消費</th>
            </tr>
          </thead>
          <tbody>
            {topUsers.length === 0 ? (
              <tr><td colSpan={5} className="px-5 py-10 text-center text-black/30 text-sm">データなし</td></tr>
            ) : topUsers.map((u: any, i: number) => (
              <tr key={u.id} className="border-b border-black/4 last:border-0 hover:bg-black/1">
                <td className="px-5 py-3 text-xs font-bold text-black/30">{i + 1}</td>
                <td className="px-5 py-3">
                  <p className="font-medium text-black">{u.name ?? "—"}</p>
                  <p className="text-xs text-black/40">{u.email}</p>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === "admin" ? "bg-black text-white" : "bg-black/6 text-black/50"}`}>{u.role === "admin" ? "管理者" : "一般"}</span>
                </td>
                <td className="px-5 py-3 text-right font-medium text-black">{(u.balance ?? 0).toLocaleString()}</td>
                <td className="px-5 py-3 text-right text-black/60">{(u.lifetimeUsed ?? 0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
