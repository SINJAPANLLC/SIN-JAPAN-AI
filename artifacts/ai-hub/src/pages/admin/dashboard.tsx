import { useState, useEffect } from "react";
import { useAdminGetStats } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Box, MessageSquare, Zap, Activity, TrendingUp } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

function useAdminActivity() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("/api/admin/activity", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return { data, loading };
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useAdminGetStats();
  const { data: activity, loading: actLoading } = useAdminActivity();

  if (isLoading) {
    return <AdminLayout><div className="text-black/30 text-sm">読み込み中...</div></AdminLayout>;
  }
  if (!stats) return null;

  const cards = [
    { title: "総ユーザー数",   value: stats.totalUsers,                      icon: Users,        sub: `有効: ${stats.activeUsers}` },
    { title: "有効モデル数",   value: stats.totalModels,                     icon: Box,          sub: `エージェント: ${stats.totalAgents}` },
    { title: "会話数",         value: stats.totalConversations.toLocaleString(), icon: MessageSquare, sub: `メッセージ: ${stats.totalMessages.toLocaleString()}` },
    { title: "使用クレジット", value: stats.totalCreditsUsed.toLocaleString(),   icon: Zap,          sub: `生成ジョブ: ${stats.totalGenerationJobs}` },
  ];

  return (
    <AdminLayout>
      <div className="mb-7">
        <h1 className="text-xl font-bold text-black">プラットフォーム概要</h1>
        <p className="text-black/35 mt-1 text-sm">主要指標とアクティビティ</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* アクティビティチャート */}
        <Card className="lg:col-span-2 bg-white border-black/8">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              リクエスト数（14日間）
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            {actLoading ? (
              <div className="h-full flex items-center justify-center text-black/25 text-sm">読み込み中...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activity} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradRequests" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#000" stopOpacity={0.10} />
                      <stop offset="95%" stopColor="#000" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }}
                    itemStyle={{ color: 'rgba(0,0,0,0.7)' }}
                    formatter={(v: any) => [v, 'リクエスト']}
                  />
                  <Area type="monotone" dataKey="requests" stroke="rgba(0,0,0,0.5)" strokeWidth={2} fillOpacity={1} fill="url(#gradRequests)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 最近の利用 */}
        <Card className="bg-white border-black/8">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              最近の利用
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.recentUsage.slice(0, 6).map((log: any) => (
                <div key={log.id} className="flex items-center justify-between border-b border-black/5 pb-2.5 last:border-0 last:pb-0">
                  <div>
                    <p className="font-medium text-black/70 text-xs truncate max-w-[130px]">{log.model?.name || "不明なモデル"}</p>
                    <p className="text-[10px] text-black/30 uppercase">{log.requestType}</p>
                  </div>
                  <span className="font-mono text-xs text-black/40 bg-black/5 px-2 py-0.5 rounded-full">{log.creditUsed} cr</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* クレジット使用チャート */}
      {activity.length > 0 && (
        <Card className="mt-4 bg-white border-black/8">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-black/60 flex items-center gap-2">
              <Zap className="w-4 h-4" />
              クレジット消費（14日間）
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="label" stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="rgba(0,0,0,0.15)" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#fff', borderColor: 'rgba(0,0,0,0.1)', borderRadius: '8px', fontSize: '12px' }}
                  itemStyle={{ color: 'rgba(0,0,0,0.7)' }}
                  formatter={(v: any) => [v, 'クレジット']}
                />
                <Bar dataKey="credits" fill="rgba(0,0,0,0.12)" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </AdminLayout>
  );
}
