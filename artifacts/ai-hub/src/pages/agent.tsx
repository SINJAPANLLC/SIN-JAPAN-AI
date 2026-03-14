import { useState, useRef, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetAgent, useListAgents, useListUserIntegrations,
  useListIntegrationProviders, useCreateConversation, useSendMessage
} from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bot, Send, Loader2, CheckCircle, XCircle,
  Sparkles, ChevronRight, Mic, Plus
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { motion } from "framer-motion";

export default function AgentPage() {
  const [match, params] = useRoute("/agents/:id");
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();

  const agentId = params?.id ? parseInt(params.id) : undefined;

  const { data: agent, isLoading: agentLoading } = useGetAgent(agentId!, {
    query: { enabled: !!agentId },
  });
  const { data: agents } = useListAgents({}, { query: { enabled: !agentId } });
  const { data: userIntegrations } = useListUserIntegrations({ query: { enabled: isAuthenticated } });
  const { data: integrationProviders } = useListIntegrationProviders();

  const [conversationId, setConversationId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  const createConversation = useCreateConversation();
  const sendMessage = useSendMessage();

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [chatMessages, isSending]);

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
          data: { type: "agent", agentId: agent.id },
        });
        convId = conv.id;
        setConversationId(convId);
      }
      const result = await sendMessage.mutateAsync({
        conversationId: convId,
        data: { content: userMsg },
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  /* ── エージェント一覧 ── */
  if (!agentId) {
    return (
      <AppSidebarLayout
        headerLeft={
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-black/50" />
            <span className="font-semibold text-sm text-black">AI エージェント</span>
          </div>
        }
      >
        <div className="p-6">
          <p className="text-black/40 text-sm mb-6">複雑なタスクを自律的に実行する AI</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents?.map(agent => (
              <button
                key={agent.id}
                onClick={() => navigate(`/agents/${agent.id}`)}
                className="border border-black/8 rounded-2xl p-5 text-left hover:border-black/20 transition-all group bg-white"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 bg-black/6 rounded-xl flex items-center justify-center">
                    <Bot className="w-4 h-4 text-black/50" />
                  </div>
                  <div className="flex gap-2">
                    {agent.badge && (
                      <Badge variant="secondary" className="text-xs bg-black/8 text-black/50 border-0">{agent.badge}</Badge>
                    )}
                    <ChevronRight className="w-4 h-4 text-black/25 group-hover:text-black/60 transition-colors" />
                  </div>
                </div>
                <h3 className="font-semibold text-sm mb-1 text-black">{agent.name}</h3>
                <p className="text-xs text-black/35 line-clamp-2 mb-3">{agent.description}</p>
                <div className="text-xs text-black/40 font-medium">{agent.creditCost} cr / メッセージ</div>
              </button>
            ))}
          </div>
        </div>
      </AppSidebarLayout>
    );
  }

  if (agentLoading) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-black/20" />
        </div>
      </AppSidebarLayout>
    );
  }

  if (!agent) {
    return (
      <AppSidebarLayout>
        <div className="flex items-center justify-center h-full text-black/30 text-sm">
          エージェントが見つかりません
        </div>
      </AppSidebarLayout>
    );
  }

  const requiredIntegrations = agent.requiredIntegrations ?? [];

  /* ── エージェントチャット ── */
  return (
    <AppSidebarLayout
      headerLeft={
        <div className="flex items-center gap-1.5">
          <Bot className="w-4 h-4 text-black/40" />
          <span className="font-semibold text-sm text-black">{agent.name}</span>
          {agent.badge && (
            <Badge variant="secondary" className="text-[10px] bg-black/8 text-black/50 border-0">{agent.badge}</Badge>
          )}
        </div>
      }
    >
      <div className="flex h-full min-h-0">

        {/* 左：エージェント情報 */}
        <div className="w-64 border-r border-black/6 flex flex-col flex-shrink-0 overflow-y-auto">
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-black/6 rounded-xl flex items-center justify-center flex-shrink-0">
                <Bot className="w-5 h-5 text-black/50" />
              </div>
              <div>
                <h2 className="font-semibold text-sm text-black">{agent.name}</h2>
                <p className="text-xs text-black/40">{agent.creditCost} cr / メッセージ</p>
              </div>
            </div>
            <p className="text-xs text-black/50 leading-relaxed">{agent.description}</p>

            {requiredIntegrations.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold text-black/30 uppercase tracking-wider mb-2">必要な連携</p>
                <div className="space-y-1.5">
                  {requiredIntegrations.map((slug: string) => {
                    const provider = integrationProviders?.find(p => p.slug === slug);
                    const connected = userIntegrations?.find(i => i.provider.slug === slug && i.status === "connected");
                    return (
                      <div key={slug} className="flex items-center justify-between py-1.5 border-b border-black/6 last:border-0">
                        <div className="flex items-center gap-1.5">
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
        </div>

        {/* 右：チャットエリア */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto">
            {chatMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-12 h-12 bg-black/5 border border-black/10 rounded-2xl flex items-center justify-center mb-4">
                    <Sparkles className="w-6 h-6 text-black/30" />
                  </div>
                  <h3 className="font-semibold mb-2 text-black text-base">{agent.name} との会話を開始</h3>
                  <p className="text-xs text-black/35 max-w-xs">{agent.instructions ?? "メッセージを送信してください。"}</p>
                </motion.div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
                {chatMessages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0">
                      <AvatarFallback className={msg.role === "user" ? "bg-black/10 text-black text-xs font-bold" : "bg-black/6"}>
                        {msg.role === "user" ? "U" : <Bot className="w-4 h-4 text-black/40" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`flex flex-col gap-1 min-w-0 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                      <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed select-text ${
                        msg.role === "user"
                          ? "bg-black text-white rounded-tr-sm"
                          : "bg-black/5 border border-black/8 text-black/80 rounded-tl-sm"
                      }`}>
                        {msg.content.split("\n").map((line, i) => (
                          <p key={i} className="mb-1 last:mb-0">{line || "\u00A0"}</p>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ))}

                {isSending && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                    <Avatar className="w-7 h-7 border border-black/10">
                      <AvatarFallback className="bg-black/6">
                        <Bot className="w-4 h-4 text-black/40" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">
                      {[0, 150, 300].map(d => (
                        <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </div>

          {/* Input */}
          <div className="border-t border-black/6 px-4 py-4">
            <div className="max-w-3xl mx-auto">
              <div className="relative flex items-end gap-2 border border-black/12 rounded-2xl bg-white px-4 py-3 focus-within:border-black/25 focus-within:shadow-md transition-all">
                <button className="flex-shrink-0 text-black/25 hover:text-black transition-colors mb-0.5">
                  <Plus className="w-5 h-5" />
                </button>
                <textarea
                  rows={1}
                  value={message}
                  onChange={e => {
                    setMessage(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={`${agent.name} に指示を送る...`}
                  className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto select-text"
                  style={{ height: "24px" }}
                />
                <div className="flex items-center gap-1 flex-shrink-0 mb-0.5">
                  <button className="w-8 h-8 flex items-center justify-center rounded-full text-black/25 hover:text-black hover:bg-black/5 transition-colors">
                    <Mic className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleSend}
                    disabled={!message.trim() || isSending}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                      message.trim() ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"
                    }`}
                  >
                    {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <p className="text-center text-xs text-black/20 mt-2">
                SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
              </p>
            </div>
          </div>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
