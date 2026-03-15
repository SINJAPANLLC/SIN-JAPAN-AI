import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { ImageIcon, CheckCircle, XCircle, Clock, Loader } from "lucide-react";

const tk = () => localStorage.getItem("token");
const COLORS = ["#000", "#404040", "#707070", "#a0a0a0"];

function statusLabel(s: string) {
  if (s === "completed") return { label: "完了", cls: "bg-black/8 text-black/60", icon: <CheckCircle className="w-3 h-3" /> };
  if (s === "failed") return { label: "失敗", cls: "bg-red-50 text-red-500", icon: <XCircle className="w-3 h-3" /> };
  if (s === "processing") return { label: "処理中", cls: "bg-blue-50 text-blue-500", icon: <Loader className="w-3 h-3 animate-spin" /> };
  return { label: "待機中", cls: "bg-black/4 text-black/40", icon: <Clock className="w-3 h-3" /> };
}

export default function AdminImageGen() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/gen-jobs?type=image", { headers: { Authorization: `Bearer ${tk()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const stats = data?.stats ?? [];
  const jobs = data?.jobs ?? [];
  const modelUsage = (data?.modelUsage ?? []).map((m: any) => ({ name: m.name ?? "不明", value: Number(m.value) }));

  const statMap: Record<string, number> = {};
  stats.forEach((s: any) => { statMap[s.status] = Number(s.cnt); });
  const total = Object.values(statMap).reduce((a, b) => a + b, 0);
  const successRate = total > 0 ? Math.round((statMap.completed ?? 0) / total * 100) : 0;

  const kpis = [
    { label: "総ジョブ数", value: data?.total ?? 0, sub: "全期間" },
    { label: "完了", value: statMap.completed ?? 0, sub: "件" },
    { label: "失敗", value: statMap.failed ?? 0, sub: "件" },
    { label: "成功率", value: `${successRate}%`, sub: "" },
  ];

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <ImageIcon className="w-5 h-5" /> 画像生成 — ジョブ管理
        </h1>
        <p className="text-black/40 text-sm mt-1">ユーザーの画像生成ジョブ・モデル使用状況・ステータス管理</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((k, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-xl p-5">
            <p className="text-xs text-black/40 mb-2">{k.label}</p>
            <p className="text-2xl font-bold text-black">{typeof k.value === "number" ? k.value.toLocaleString() : k.value}<span className="text-sm font-normal text-black/40 ml-1">{k.sub}</span></p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white border border-black/8 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-black/6"><h3 className="text-sm font-semibold text-black">直近ジョブ一覧</h3></div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/6 bg-black/2">
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">ユーザー</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">モデル</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">プロンプト</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">ステータス</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">日時</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-black/30 text-sm">ジョブなし</td></tr>
              ) : jobs.map((j: any) => {
                const st = statusLabel(j.status);
                return (
                  <tr key={j.id} className="border-b border-black/4 last:border-0 hover:bg-black/1">
                    <td className="px-5 py-3 text-xs">
                      <p className="font-medium text-black">{j.user?.name ?? "—"}</p>
                      <p className="text-black/35">{j.user?.email}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-black/60">{j.model?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-xs text-black/60 max-w-[180px] truncate">{j.prompt ?? "—"}</td>
                    <td className="px-5 py-3">
                      <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full w-fit ${st.cls}`}>{st.icon}{st.label}</span>
                    </td>
                    <td className="px-5 py-3 text-xs text-black/40">{j.createdAt ? new Date(j.createdAt).toLocaleDateString("ja-JP") : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-black/8 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-black mb-4">モデル別使用数</h3>
          {modelUsage.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={modelUsage} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" nameKey="name">
                  {modelUsage.map((_: any, idx: number) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-black/25 text-sm">データなし</div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
