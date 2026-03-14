import { useListUsageLogs } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Activity, MessageSquare, Image, Video, Bot, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const requestTypeIcon = (type: string) => {
  if (type === "chat") return <MessageSquare className="w-4 h-4" />;
  if (type === "image") return <Image className="w-4 h-4" />;
  if (type === "video") return <Video className="w-4 h-4" />;
  return <Bot className="w-4 h-4" />;
};

const statusColor = (status: string) => {
  if (status === "success") return "text-green-400 bg-green-500/10";
  if (status === "failed") return "text-red-400 bg-red-500/10";
  return "text-yellow-400 bg-yellow-500/10";
};

export default function History() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();

  const { data: logs } = useListUsageLogs(undefined, { query: { enabled: isAuthenticated } });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-3">Sign in to view usage history</h2>
          <Button onClick={() => navigate("/login")}>Sign In</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Activity className="w-8 h-8 text-primary" />
            Usage History
          </h1>
          <p className="text-muted-foreground mt-2">Track all your AI interactions</p>
        </div>

        {!logs?.length ? (
          <div className="text-center py-20 text-muted-foreground border border-dashed border-border rounded-2xl">
            <Activity className="w-12 h-12 mx-auto mb-4 opacity-40" />
            <h3 className="font-medium mb-2">No usage yet</h3>
            <p className="text-sm">Start using AI models to see your history here</p>
            <Button className="mt-4" onClick={() => navigate("/")}>Explore Models</Button>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-border">
                <tr className="text-left">
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Type</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Model</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Credits</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Latency</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Status</th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground uppercase">Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        {requestTypeIcon(log.requestType)}
                        <span className="text-sm capitalize">{log.requestType}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{(log as any).model?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-sm font-medium text-primary">{log.creditUsed}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {log.latencyMs ? `${log.latencyMs}ms` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${statusColor(log.status)}`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
