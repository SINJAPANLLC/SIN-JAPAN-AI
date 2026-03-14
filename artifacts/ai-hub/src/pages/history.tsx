import { useListUsageLogs } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Activity, MessageSquare, Image, Video, Bot, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";

const requestTypeIcon = (type: string) => {
  if (type === "chat") return <MessageSquare className="w-4 h-4" />;
  if (type === "image") return <Image className="w-4 h-4" />;
  if (type === "video") return <Video className="w-4 h-4" />;
  return <Bot className="w-4 h-4" />;
};

const requestTypeLabel: Record<string, string> = {
  chat: "チャット",
  image: "画像",
  video: "動画",
  agent: "エージェント",
};

const statusLabel: Record<string, string> = {
  success: "成功",
  failed: "失敗",
  pending: "処理中",
};

const statusColor: Record<string, string> = {
  success: "text-black/60 bg-black/8",
  failed: "text-red-400 bg-red-500/10",
  pending: "text-black/40 bg-black/5",
};

export default function History() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const { data: logs } = useListUsageLogs(undefined, { query: { enabled: isAuthenticated } });

  if (!isAuthenticated) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <h2 className="text-lg font-semibold mb-3 text-black">利用履歴を確認するにはログインが必要です</h2>
            <Button onClick={() => navigate("/login")} className="bg-black text-foreground hover:bg-black/90">ログイン</Button>
          </div>
        </div>
      </AppSidebarLayout>
    );
  }

  return (
    <AppSidebarLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <Activity className="w-6 h-6 text-black/60" />
            利用履歴
          </h1>
          <p className="text-black/35 mt-1 text-sm">すべての AI リクエストの記録</p>
        </div>

        {!logs?.length ? (
          <div className="text-center py-20 text-black/25 border border-dashed border-black/8 rounded-2xl">
            <Activity className="w-11 h-11 mx-auto mb-4 opacity-25" />
            <h3 className="font-medium mb-2 text-black/35 text-sm">利用履歴なし</h3>
            <p className="text-xs mb-4">AI モデルを使い始めると履歴が表示されます</p>
            <Button className="bg-black text-foreground hover:bg-black/90 text-sm" onClick={() => navigate("/")}>モデルを探す</Button>
          </div>
        ) : (
          <div className="bg-card border border-black/8 rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-black/8">
                <tr className="text-left">
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">種別</th>
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">モデル</th>
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">クレジット</th>
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">遅延</th>
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">状態</th>
                  <th className="px-4 py-3 text-xs font-medium text-black/30 uppercase tracking-wider">日時</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-black/5 last:border-0 hover:bg-black/2 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-black/40">
                        {requestTypeIcon(log.requestType)}
                        <span className="text-sm">{requestTypeLabel[log.requestType] ?? log.requestType}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-black/60">{(log as any).model?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-sm font-medium text-black">{log.creditUsed}</td>
                    <td className="px-4 py-3 text-sm text-black/35">
                      {log.latencyMs ? `${log.latencyMs}ms` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${statusColor[log.status] ?? statusColor.pending}`}>
                        {statusLabel[log.status] ?? log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-black/25 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true, locale: ja })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppSidebarLayout>
  );
}
