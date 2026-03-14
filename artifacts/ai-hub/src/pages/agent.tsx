import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetAgent, useListAgents, useListUserIntegrations, useListIntegrationProviders, useCreateConversation, useSendMessage } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, Loader2, Link, CheckCircle, XCircle, Sparkles, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function AgentPage() {
  const [match, params] = useRoute("/agents/:id");
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const agentId = params?.id ? parseInt(params.id) : undefined;

  const { data: agent, isLoading: agentLoading } = useGetAgent(agentId!, {
    query: { enabled: !!agentId }
  });
  const { data: agents } = useListAgents({}, { query: { enabled: !agentId } });
  const { data: userIntegrations } = useListUserIntegrations({ query: { enabled: isAuthenticated } });
  const { data: integrationProviders } = useListIntegrationProviders();

  const [conversationId, setConversationId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);

  const createConversation = useCreateConversation();
  const sendMessage = useSendMessage();

  const handleSend = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (!message.trim() || !agent) return;

    setIsSending(true);
    const userMsg = message;
    setMessage("");
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);

    try {
      let convId = conversationId;
      if (!convId) {
        const conv = await createConversation.mutateAsync({
          data: { type: "agent", agentId: agent.id }
        });
        convId = conv.id;
        setConversationId(convId);
      }

      const result = await sendMessage.mutateAsync({
        conversationId: convId,
        data: { content: userMsg }
      });
      setChatMessages(prev => [...prev, { role: "assistant", content: result.assistantMessage.content }]);
    } catch (e: any) {
      toast({ title: "送信に失敗しました", description: e.message, variant: "destructive" });
      setChatMessages(prev => prev.slice(0, -1));
      setMessage(userMsg);
    } finally {
      setIsSending(false);
    }
  };

  if (!agentId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <Bot className="w-6 h-6 text-black/60" />
              AI エージェント
            </h1>
            <p className="text-black/35 mt-1 text-sm">複雑なタスクを自律的に実行する AI</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents?.map(agent => (
              <button
                key={agent.id}
                onClick={() => navigate(`/agents/${agent.id}`)}
                className="bg-card border border-black/8 rounded-2xl p-5 text-left hover:border-black/20 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 bg-black/6 rounded-xl flex items-center justify-center">
                    <Bot className="w-4 h-4 text-black/50" />
                  </div>
                  <div className="flex gap-2">
                    {agent.badge && <Badge variant="secondary" className="text-xs bg-black/8 text-black/50 border-0">{agent.badge}</Badge>}
                    <ChevronRight className="w-4 h-4 text-black/25 group-hover:text-black/60 transition-colors" />
                  </div>
                </div>
                <h3 className="font-semibold text-sm mb-1 text-black">{agent.name}</h3>
                <p className="text-xs text-black/35 line-clamp-2 mb-3">{agent.description}</p>
                <div className="text-xs text-black/40 font-medium">{agent.creditCost} クレジット / メッセージ</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (agentLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-black/30" />
      </div>
    );
  }

  if (!agent) {
    return <div className="min-h-screen flex items-center justify-center text-black/30">エージェントが見つかりません</div>;
  }

  const requiredIntegrations = agent.requiredIntegrations ?? [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex gap-5">
        {/* 左：エージェント情報 */}
        <div className="w-64 flex-shrink-0 space-y-4">
          <div className="bg-card border border-black/8 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-black/6 rounded-xl flex items-center justify-center">
                <Bot className="w-4 h-4 text-black/50" />
              </div>
              {agent.badge && <Badge variant="secondary" className="text-xs bg-black/8 text-black/50 border-0">{agent.badge}</Badge>}
            </div>
            <h2 className="font-semibold text-base mb-2 text-black">{agent.name}</h2>
            <p className="text-xs text-black/40">{agent.description}</p>
            <div className="mt-3 pt-3 border-t border-black/8">
              <span className="text-xs text-black/30">コスト： </span>
              <span className="text-xs font-semibold text-black/60">{agent.creditCost} / メッセージ</span>
            </div>
          </div>

          {requiredIntegrations.length > 0 && (
            <div className="bg-card border border-black/8 rounded-2xl p-5">
              <h3 className="font-medium text-xs mb-3 text-black/50 uppercase tracking-wider">必要な連携</h3>
              <div className="space-y-2">
                {requiredIntegrations.map((slug: string) => {
                  const provider = integrationProviders?.find(p => p.slug === slug);
                  const connected = userIntegrations?.find(i => i.provider.slug === slug && i.status === "connected");
                  return (
                    <div key={slug} className="flex items-center justify-between py-2 border-b border-black/6 last:border-0">
                      <div className="flex items-center gap-2">
                        {connected
                          ? <CheckCircle className="w-3.5 h-3.5 text-black/60" />
                          : <XCircle className="w-3.5 h-3.5 text-black/25" />
                        }
                        <span className="text-xs text-black/50">{provider?.name ?? slug}</span>
                      </div>
                      {!connected && (
                        <Button size="sm" variant="outline" className="h-6 text-xs border-black/15 text-black/40 hover:text-black hover:bg-black/5">
                          連携
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 右：チャット */}
        <div className="flex-1 flex flex-col min-h-[600px]">
          <div className="bg-card border border-black/8 rounded-2xl flex flex-col flex-1">
            <div className="flex-1 p-5 space-y-4 overflow-y-auto min-h-[400px]">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-12 h-12 bg-black/5 border border-black/10 rounded-2xl flex items-center justify-center mb-4">
                    <Sparkles className="w-6 h-6 text-black/30" />
                  </div>
                  <h3 className="font-semibold mb-2 text-foreground text-sm">{agent.name} との会話を開始</h3>
                  <p className="text-xs text-black/35">{agent.instructions ?? "メッセージを送信してください。"}</p>
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${
                      msg.role === "user"
                        ? "bg-black text-black"
                        : "bg-black/6 border border-black/8 text-black/80"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-black/6 border border-black/8 px-4 py-3 rounded-2xl flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-black/8">
              <div className="flex gap-2">
                <Textarea
                  placeholder={`${agent.name} に指示を送る...`}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                  rows={2}
                  className="resize-none flex-1 bg-black/5 border-black/10 text-foreground placeholder:text-black/20 focus-visible:ring-white/20 text-sm"
                />
                <Button onClick={handleSend} disabled={isSending || !message.trim()} size="icon" className="h-full px-4 bg-black text-foreground hover:bg-black/90">
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
