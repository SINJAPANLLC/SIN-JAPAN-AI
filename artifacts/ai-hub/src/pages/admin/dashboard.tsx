import { useAdminGetStats } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Box, MessageSquare, Zap, Activity } from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from "recharts";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useAdminGetStats();

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="text-white/30 text-sm">読み込み中...</div>
      </AdminLayout>
    );
  }

  if (!stats) return null;

  const cards = [
    { title: "総ユーザー数", value: stats.totalUsers, icon: Users },
    { title: "有効モデル数", value: stats.totalModels, icon: Box },
    { title: "会話数", value: stats.totalConversations, icon: MessageSquare },
    { title: "使用クレジット", value: stats.totalCreditsUsed.toLocaleString(), icon: Zap },
  ];

  const chartData = [
    { name: '月', value: 400 },
    { name: '火', value: 300 },
    { name: '水', value: 550 },
    { name: '木', value: 450 },
    { name: '金', value: 700 },
    { name: '土', value: 650 },
    { name: '日', value: 800 },
  ];

  return (
    <AdminLayout>
      <div className="mb-7">
        <h1 className="text-xl font-bold text-white">プラットフォーム概要</h1>
        <p className="text-white/35 mt-1 text-sm">主要指標とアクティビティ</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {cards.map((card, i) => (
          <Card key={i} className="bg-card border-white/8">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-medium text-white/40 uppercase tracking-wider">{card.title}</CardTitle>
              <card.icon className="w-4 h-4 text-white/25" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{card.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 bg-card border-white/8">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-white/60 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              アクティビティ（7日間）
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="rgba(255,255,255,0.2)" stopOpacity={1}/>
                    <stop offset="95%" stopColor="rgba(255,255,255,0.02)" stopOpacity={1}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.2)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(0 0% 9%)', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '12px' }}
                  itemStyle={{ color: 'rgba(255,255,255,0.7)' }}
                />
                <Area type="monotone" dataKey="value" stroke="rgba(255,255,255,0.5)" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-card border-white/8">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-white/60">最近の利用</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentUsage.slice(0, 5).map((log) => (
                <div key={log.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-3 last:border-0">
                  <div>
                    <p className="font-medium text-white/70 text-xs">{log.model?.name || "不明なモデル"}</p>
                    <p className="text-xs text-white/30 uppercase">{log.requestType}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-white/50 text-xs">{log.creditUsed} cr</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
