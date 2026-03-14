import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useGetAgent, useListAgents, useListUserIntegrations, useListIntegrationProviders, useCreateConversation, useSendMessage, useListMessages } from "@workspace/api-client-react";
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
      toast({ title: "Failed to send", description: e.message, variant: "destructive" });
      setChatMessages(prev => prev.slice(0, -1));
      setMessage(userMsg);
    } finally {
      setIsSending(false);
    }
  };

  // Agent list if no agent selected
  if (!agentId) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-4 py-12">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Bot className="w-8 h-8 text-primary" />
              AI Agents
            </h1>
            <p className="text-muted-foreground mt-2">Autonomous AI assistants for complex tasks</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents?.map(agent => (
              <button
                key={agent.id}
                onClick={() => navigate(`/agents/${agent.id}`)}
                className="bg-card border border-border rounded-2xl p-6 text-left hover:border-primary/50 transition-all group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <Bot className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex gap-2">
                    {agent.badge && <Badge variant="secondary" className="text-xs">{agent.badge}</Badge>}
                    <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </div>
                </div>
                <h3 className="font-semibold mb-1">{agent.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{agent.description}</p>
                <div className="text-xs text-primary font-medium">{agent.creditCost} credits / message</div>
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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!agent) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Agent not found</div>;
  }

  const requiredIntegrations = agent.requiredIntegrations ?? [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 flex gap-6">
        {/* Left: Agent Info */}
        <div className="w-72 flex-shrink-0 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Bot className="w-5 h-5 text-primary" />
              </div>
              {agent.badge && <Badge variant="secondary">{agent.badge}</Badge>}
            </div>
            <h2 className="font-semibold text-lg mb-2">{agent.name}</h2>
            <p className="text-sm text-muted-foreground">{agent.description}</p>
            <div className="mt-3 pt-3 border-t border-border">
              <span className="text-xs text-muted-foreground">Credit cost: </span>
              <span className="text-xs font-semibold text-primary">{agent.creditCost} / message</span>
            </div>
          </div>

          {/* Integrations */}
          {requiredIntegrations.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5">
              <h3 className="font-medium text-sm mb-3">Required Integrations</h3>
              <div className="space-y-2">
                {requiredIntegrations.map((slug: string) => {
                  const provider = integrationProviders?.find(p => p.slug === slug);
                  const connected = userIntegrations?.find(i => i.provider.slug === slug && i.status === "connected");
                  return (
                    <div key={slug} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                      <div className="flex items-center gap-2">
                        {connected
                          ? <CheckCircle className="w-4 h-4 text-green-400" />
                          : <XCircle className="w-4 h-4 text-muted-foreground" />
                        }
                        <span className="text-sm">{provider?.name ?? slug}</span>
                      </div>
                      {!connected && (
                        <Button size="sm" variant="outline" className="h-7 text-xs">
                          <Link className="w-3 h-3 mr-1" />
                          Connect
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Chat */}
        <div className="flex-1 flex flex-col min-h-[600px]">
          <div className="bg-card border border-border rounded-2xl flex flex-col flex-1">
            {/* Chat Area */}
            <div className="flex-1 p-5 space-y-4 overflow-y-auto min-h-[400px]">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
                    <Sparkles className="w-7 h-7 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Start a conversation with {agent.name}</h3>
                  <p className="text-sm text-muted-foreground">{agent.instructions ?? "Send a message to get started."}</p>
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-muted px-4 py-3 rounded-2xl">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Textarea
                  placeholder={`Give ${agent.name} an instruction...`}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                  rows={2}
                  className="resize-none flex-1"
                />
                <Button onClick={handleSend} disabled={isSending || !message.trim()} size="icon" className="h-full px-4">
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
