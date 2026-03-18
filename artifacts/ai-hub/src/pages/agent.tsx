import { useState, useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { preprocessAIContent, mdComponents } from "@/lib/markdown";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListAgents, useGetCreditWallet,
  useCreateConversation, useSendMessage, useListMessages,
  useListConversations, useUpdateConversation, useDeleteConversation,
  getListConversationsQueryKey, getListMessagesQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare, Search,
  Image, Video, Mic, Code2, LayoutGrid,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, ArrowUp,
  User as UserIcon, ChevronRight, Copy, Check, Share2,
  MoreHorizontal, Pin, Pencil, Trash2,
  Wrench, Link2, Link2Off, ChevronUp, Eye, EyeOff, AlertCircle,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
const API_BASE = "/api";

const NAV_ITEMS = [
  { label: "チャット",     icon: MessageSquare, href: "/chat" },
  { label: "画像",         icon: Image,         href: "/images" },
  { label: "動画",         icon: Video,         href: "/videos" },
  { label: "音声",         icon: Mic,           href: "/audio" },
  { label: "コード",       icon: Code2,         href: "/code" },
  { label: "エージェント", icon: Bot,           href: "/agents" },
  { label: "アプリ",       icon: LayoutGrid,    href: "/apps" },
];

function roleBadge(role?: string) {
  if (role === "admin") return { label: "管理者", cls: "bg-black text-white" };
  if (role === "pro")   return { label: "Pro",    cls: "bg-black/10 text-black" };
  return { label: "無料", cls: "bg-black/8 text-black/50" };
}

// ── Integration hooks ──────────────────────────────────────────────────────

function useListProviders() {
  return useQuery({
    queryKey: ["integrationProviders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/integrations`, { credentials: "include" });
      return res.json();
    },
  });
}

function useUserIntegrations() {
  return useQuery({
    queryKey: ["userIntegrations"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/integrations/user`, { credentials: "include" });
      return res.json();
    },
    staleTime: 30000,
  });
}

function useConnectApiKey(onSuccess: () => void) {
  return useMutation({
    mutationFn: async ({ slug, apiKey }: { slug: string; apiKey: string }) => {
      const res = await fetch(`${API_BASE}/integrations/connect/api-key`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, apiKey }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "接続に失敗しました");
      return res.json();
    },
    onSuccess,
  });
}

function useConnectOAuth(onSuccess: () => void) {
  return useMutation({
    mutationFn: async ({ slug }: { slug: string }) => {
      const res = await fetch(`${API_BASE}/integrations/connect/oauth`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "接続に失敗しました");
      return res.json();
    },
    onSuccess,
  });
}

function useDisconnect(onSuccess: () => void) {
  return useMutation({
    mutationFn: async ({ slug }: { slug: string }) => {
      const res = await fetch(`${API_BASE}/integrations/disconnect`, {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "切断に失敗しました");
      return res.json();
    },
    onSuccess,
  });
}

// ── ToolCallBubble ────────────────────────────────────────────────────────

function ToolCallBubble({ msg }: { msg: any }) {
  const [expanded, setExpanded] = useState(false);

  if (msg.role === "tool") {
    let content = msg.content;
    let parsed: any = null;
    try { parsed = JSON.parse(content); content = parsed.content || content; } catch {}
    let result: any = null;
    try { result = JSON.parse(content); } catch {}
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
        className="w-full pl-8">
        <div className="border border-black/8 rounded-xl bg-black/2 overflow-hidden">
          <button onClick={() => setExpanded(v => !v)}
            className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-black/4 transition-colors">
            <Wrench className="w-3.5 h-3.5 text-black/40 flex-shrink-0" />
            <span className="text-xs font-medium text-black/50">ツール結果</span>
            <div className="ml-auto">{expanded ? <ChevronUp className="w-3 h-3 text-black/30" /> : <ChevronDown className="w-3 h-3 text-black/30" />}</div>
          </button>
          {expanded && (
            <div className="px-3 pb-3">
              <pre className="text-xs text-black/60 whitespace-pre-wrap break-all font-mono bg-black/4 rounded-lg p-2">
                {result ? JSON.stringify(result, null, 2) : content}
              </pre>
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  if (msg.role === "assistant" && msg.content.startsWith("__tool_calls__:")) {
    let calls: any[] = [];
    try { calls = JSON.parse(msg.content.replace("__tool_calls__:", "")); } catch {}
    return (
      <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
        className="w-full pl-8">
        <div className="border border-black/8 rounded-xl bg-black/2 overflow-hidden">
          <button onClick={() => setExpanded(v => !v)}
            className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-black/4 transition-colors">
            <Loader2 className="w-3.5 h-3.5 text-black/40 flex-shrink-0 animate-spin" />
            <span className="text-xs font-medium text-black/50">ツール呼び出し中…</span>
            <div className="flex gap-1 ml-2 flex-wrap">
              {calls.map((c, i) => (
                <span key={i} className="text-[10px] bg-black/8 text-black/50 px-1.5 py-0.5 rounded-full">{c.function?.name}</span>
              ))}
            </div>
            <div className="ml-auto">{expanded ? <ChevronUp className="w-3 h-3 text-black/30" /> : <ChevronDown className="w-3 h-3 text-black/30" />}</div>
          </button>
          {expanded && (
            <div className="px-3 pb-3 space-y-1">
              {calls.map((c, i) => (
                <div key={i} className="text-xs font-mono bg-black/4 rounded-lg p-2">
                  <span className="text-black/60 font-semibold">{c.function?.name}</span>
                  <pre className="text-black/40 whitespace-pre-wrap break-all mt-1">
                    {c.function?.arguments ? JSON.stringify(JSON.parse(c.function.arguments), null, 2) : ""}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    );
  }

  return null;
}

// ── IntegrationPanel ──────────────────────────────────────────────────────

function IntegrationPanel({ agent, onClose }: { agent: any; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: providers = [] } = useListProviders();
  const { data: userIntgs = [] } = useUserIntegrations();
  const [apiKeyInputs, setApiKeyInputs] = useState<Record<string, string>>({});
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["userIntegrations"] });
    setConnecting(null);
    setError(null);
  };
  const connectApiKey = useConnectApiKey(refresh);
  const connectOAuth  = useConnectOAuth(refresh);
  const disconnect    = useDisconnect(refresh);

  const requiredSlugs: string[] = agent.requiredIntegrations ?? [];
  const requiredProviders = providers.filter((p: any) => requiredSlugs.includes(p.slug));
  const connectedMap: Record<string, boolean> = {};
  for (const ui of (Array.isArray(userIntgs) ? userIntgs : [])) {
    if (ui.status === "connected") connectedMap[ui.provider?.slug] = true;
  }

  const handleConnect = async (provider: any) => {
    setConnecting(provider.slug); setError(null);
    try {
      if (provider.authType === "oauth") {
        await connectOAuth.mutateAsync({ slug: provider.slug });
      } else {
        const key = apiKeyInputs[provider.slug]?.trim();
        if (!key) { setError(`${provider.name} の API Key を入力してください`); setConnecting(null); return; }
        await connectApiKey.mutateAsync({ slug: provider.slug, apiKey: key });
        setApiKeyInputs(v => ({ ...v, [provider.slug]: "" }));
      }
    } catch (e: any) { setError(e.message); }
    setConnecting(null);
  };

  const handleDisconnect = async (provider: any) => {
    setConnecting(provider.slug); setError(null);
    try { await disconnect.mutateAsync({ slug: provider.slug }); }
    catch (e: any) { setError(e.message); }
    setConnecting(null);
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
      className="w-72 flex-shrink-0 border-l border-black/6 bg-[#fafafa] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-black/50" />
          <span className="text-sm font-semibold text-black">インテグレーション</span>
        </div>
        <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/8 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-xs text-red-600">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />{error}
          </div>
        )}

        {requiredProviders.length === 0 ? (
          <p className="text-xs text-black/40 text-center py-4">このエージェントはインテグレーションを必要としません。</p>
        ) : (
          <>
            <p className="text-xs text-black/40">このエージェントが使用する外部サービスを接続してください。</p>
            {requiredProviders.map((provider: any) => {
              const isConnected = !!connectedMap[provider.slug];
              const isBusy = connecting === provider.slug;
              return (
                <div key={provider.slug} className="border border-black/8 rounded-xl bg-white p-3 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-black/5 flex items-center justify-center flex-shrink-0">
                        <Link2 className="w-3.5 h-3.5 text-black/40" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-black truncate">{provider.name}</p>
                        <p className="text-[10px] text-black/40">{provider.authType === "oauth" ? "OAuth" : "API Key"}</p>
                      </div>
                    </div>
                    <div className={`flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${isConnected ? "bg-green-50 text-green-600" : "bg-black/6 text-black/40"}`}>
                      {isConnected ? "接続済み" : "未接続"}
                    </div>
                  </div>

                  {provider.description && (
                    <p className="text-[10px] text-black/40">{provider.description}</p>
                  )}

                  {!isConnected && provider.authType === "api_key" && (
                    <div className="relative">
                      <input
                        type={showKey[provider.slug] ? "text" : "password"}
                        placeholder="API Key を入力"
                        value={apiKeyInputs[provider.slug] || ""}
                        onChange={e => setApiKeyInputs(v => ({ ...v, [provider.slug]: e.target.value }))}
                        className="w-full text-xs px-3 py-2 pr-8 border border-black/10 rounded-lg outline-none focus:border-black/30 bg-white font-mono"
                      />
                      <button onClick={() => setShowKey(v => ({ ...v, [provider.slug]: !v[provider.slug] }))}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-black/30 hover:text-black transition-colors">
                        {showKey[provider.slug] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  )}

                  {isConnected ? (
                    <button onClick={() => handleDisconnect(provider)} disabled={isBusy}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-red-500 hover:bg-red-50 border border-red-100 rounded-lg transition-colors disabled:opacity-50">
                      {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Link2Off className="w-3 h-3" />}
                      切断する
                    </button>
                  ) : (
                    <button onClick={() => handleConnect(provider)} disabled={isBusy}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-black bg-black/8 hover:bg-black/12 rounded-lg transition-colors disabled:opacity-50">
                      {isBusy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Link2 className="w-3 h-3" />}
                      {provider.authType === "oauth" ? "OAuth で接続" : "接続する"}
                    </button>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>
    </motion.div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────

export default function AgentPage() {
  const { user, logout, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();

  const [prompt, setPrompt]               = useState("");
  const [convSearch, setConvSearch]       = useState("");
  const [agentSearch, setAgentSearch]     = useState("");
  const [sidebarOpen, setSidebarOpen]     = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen]           = useState(() => { try { return localStorage.getItem("ag_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen]     = useState(() => { try { return localStorage.getItem("ag_hist") !== "0"; } catch { return true; } });
  const [agentListOpen, setAgentListOpen] = useState(() => { try { return localStorage.getItem("ag_list") !== "0"; } catch { return true; } });
  const toggleMenu      = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("ag_menu", n ? "1" : "0"); } catch {} return n; });
  const toggleHistory   = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("ag_hist", n ? "1" : "0"); } catch {} return n; });
  const toggleAgentList = () => setAgentListOpen(v => { const n = !v; try { localStorage.setItem("ag_list", n ? "1" : "0"); } catch {} return n; });

  const [showUserMenu, setShowUserMenu]         = useState(false);
  const [showWelcome, setShowWelcome]           = useState(true);
  const [selectedAgent, setSelectedAgent]       = useState<any>(null);
  const [activeConvId, setActiveConvId]         = useState<number | null>(null);
  const [isRecording, setIsRecording]           = useState(false);
  const [pendingMsg, setPendingMsg]             = useState<string | null>(null);
  const [copiedId, setCopiedId]                 = useState<number | null>(null);
  const [menuOpenId, setMenuOpenId]             = useState<number | null>(null);
  const [renamingId, setRenamingId]             = useState<number | null>(null);
  const [renameValue, setRenameValue]           = useState("");
  const [showIntegPanel, setShowIntegPanel]     = useState(false);

  const scrollRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef     = useRef<HTMLInputElement>(null);
  const recRef      = useRef<any>(null);

  const { data: wallet }   = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: agentList } = useListAgents({});
  const { data: convList }  = useListConversations();
  const { data: messages }  = useListMessages(activeConvId!, {
    query: { enabled: !!activeConvId, staleTime: Infinity, refetchOnWindowFocus: false }
  });
  const createConv   = useCreateConversation();
  const sendMsg      = useSendMessage();
  const updateConv   = useUpdateConversation();
  const deleteConv   = useDeleteConversation();

  const agents         = agentList?.data ?? (Array.isArray(agentList) ? agentList : []);
  const filteredAgents = agentSearch.trim()
    ? agents.filter((a: any) => a.name.toLowerCase().includes(agentSearch.toLowerCase()))
    : agents;

  const allConvs = (convList ?? []).filter((c: any) => c.type === "agent");
  const filteredConvs = (convSearch.trim()
    ? allConvs.filter((c: any) => (c.title || "").toLowerCase().includes(convSearch.toLowerCase()))
    : [...allConvs].sort((a: any, b: any) => (a.isPinned && !b.isPinned ? -1 : !a.isPinned && b.isPinned ? 1 : 0))
  );

  const badge   = roleBadge(user?.role);
  const msgList = messages ?? [];
  const isStreaming = sendMsg.isPending;

  // Split into display messages (user/assistant) and tool-call messages
  const displayMsgList = pendingMsg
    ? (() => { let ex = false; return msgList.filter((m: any) => { if (!ex && m.role === "user" && m.content === pendingMsg) { ex = true; return false; } return true; }); })()
    : msgList;

  // Separate tool call messages from normal messages for inline display
  const toolCallMsgIds = new Set(
    (msgList as any[])
      .filter((m: any) => m.role === "tool" || (m.role === "assistant" && m.content?.startsWith("__tool_calls__:")))
      .map((m: any) => m.id)
  );

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [displayMsgList.length, isStreaming]);

  const handleSelectAgent = (agent: any) => {
    setSelectedAgent(agent); setShowWelcome(false); setActiveConvId(null);
    setPrompt(""); setPendingMsg(null);
    if (agent.requiredIntegrations?.length > 0) setShowIntegPanel(true);
    setTimeout(() => textareaRef.current?.focus(), 100);
  };

  const handleSelectConv = (conv: any) => {
    setActiveConvId(conv.id);
    if (conv.agentId) {
      const a = agents.find((ag: any) => ag.id === conv.agentId);
      if (a) setSelectedAgent(a);
    }
    setShowWelcome(false); setPendingMsg(null);
    queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(conv.id) });
  };

  const handleNewConv = () => {
    setActiveConvId(null); setShowWelcome(true); setSelectedAgent(null);
    setPrompt(""); setPendingMsg(null); setShowIntegPanel(false);
  };

  const handleRenameStart = (id: number, title: string) => { setRenamingId(id); setRenameValue(title || ""); setMenuOpenId(null); };
  const handleRenameSubmit = async (id: number) => {
    if (!renameValue.trim()) return;
    await updateConv.mutateAsync({ id, data: { title: renameValue.trim() } });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    setRenamingId(null);
  };
  const handlePin = async (id: number, isPinned: boolean) => {
    await updateConv.mutateAsync({ id, data: { isPinned: !isPinned } });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    setMenuOpenId(null);
  };
  const handleDelete = async (id: number) => {
    await deleteConv.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    if (activeConvId === id) { setActiveConvId(null); setShowWelcome(true); }
    setMenuOpenId(null);
  };

  const handleCopy = (content: string, id: number) => {
    navigator.clipboard.writeText(content).then(() => { setCopiedId(id); setTimeout(() => setCopiedId(null), 2000); });
  };
  const handleShare = (content: string) => {
    if (navigator.share) { navigator.share({ text: content }).catch(() => {}); }
    else { navigator.clipboard.writeText(content); }
  };

  const handleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    if (isRecording) { recRef.current?.stop(); return; }
    const r = new SR(); r.lang = "ja-JP"; r.interimResults = false;
    recRef.current = r;
    r.onstart = () => setIsRecording(true); r.onend = () => setIsRecording(false); r.onerror = () => setIsRecording(false);
    r.onresult = (e: any) => setPrompt(p => p ? p + " " + e.results[0][0].transcript : e.results[0][0].transcript);
    r.start();
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || !selectedAgent || isStreaming) return;
    const p = prompt.trim(); setPrompt(""); setPendingMsg(p);
    if (textareaRef.current) textareaRef.current.style.height = "24px";
    let convId = activeConvId;
    try {
      if (!convId) {
        const conv = await createConv.mutateAsync({ data: { type: "agent", agentId: selectedAgent.id, title: p.slice(0, 60) } as any });
        convId = conv.id; setActiveConvId(convId);
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      }
      await sendMsg.mutateAsync({ conversationId: convId!, data: { content: p, role: "user" } as any });
      queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(convId!) });
    } catch (e) {
      console.error(e);
    } finally {
      setPendingMsg(null);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const onTxa = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setPrompt(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; };

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <input ref={fileRef} type="file" className="hidden" />

      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Sidebar ── */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={isMobile ? { x: -260 } : { width: 0 }}
            animate={isMobile ? { x: 0 } : { width: 260 }}
            exit={isMobile ? { x: -260 } : { width: 0 }}
            transition={{ duration: 0.2 }}
            style={!isMobile ? { minWidth: 0 } : undefined}
            className={`flex-shrink-0 flex flex-col h-screen bg-[#f9f9f9] border-r border-black/6 overflow-hidden ${isMobile ? "fixed left-0 top-0 z-50 w-[260px]" : ""}`}
          >
            <div className="flex flex-col flex-1 min-w-[260px] overflow-hidden">
              {/* Logo + close */}
              <div className="flex items-center justify-between px-3 pt-4 pb-2">
                <Link href="/"><img src={`${import.meta.env.BASE_URL}images/logo-icon.png`} alt="SIN JAPAN AI" className="h-8 w-auto hover:opacity-70 transition-opacity mix-blend-multiply" /></Link>
                <button onClick={() => setSidebarOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>
              </div>

              {/* New + Search */}
              <div className="px-2 py-1 space-y-1">
                <button onClick={handleNewConv} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium">
                  <PenSquare className="w-4 h-4 flex-shrink-0" />エージェントを選ぶ
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input type="text" placeholder="会話を検索" value={convSearch} onChange={e => setConvSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors" />
                </div>
              </div>

              {/* Menu */}
              <div className="px-2 pt-3 pb-1">
                <button onClick={toggleMenu} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">メニュー</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: menuOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                {menuOpen && NAV_ITEMS.map(item => (
                  <Link key={item.href} href={item.href}>
                    <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${item.href === "/agents" ? "text-black bg-black/6 font-medium" : "text-black/60 hover:text-black hover:bg-black/6"}`}>
                      <item.icon className="w-4 h-4" />{item.label}
                    </button>
                  </Link>
                ))}
              </div>

              {/* Conversation history */}
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button onClick={toggleHistory} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">会話履歴</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                {historyOpen && (
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <div className="space-y-0.5 pr-1">
                      {filteredConvs.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-black/30">{convSearch ? "見つかりません" : "会話履歴はまだありません"}</p>
                      ) : filteredConvs.map((conv: any) => {
                        const isActive = conv.id === activeConvId;
                        const isMenuOpen = menuOpenId === conv.id;
                        const isRenaming = renamingId === conv.id;
                        return (
                          <div key={conv.id} className="relative group">
                            {isRenaming ? (
                              <form onSubmit={e => { e.preventDefault(); handleRenameSubmit(conv.id); }} className="flex items-center gap-1 px-2 py-1">
                                <input autoFocus value={renameValue} onChange={e => setRenameValue(e.target.value)} onKeyDown={e => e.key === "Escape" && setRenamingId(null)}
                                  className="flex-1 min-w-0 text-sm px-2 py-1 rounded-lg border border-black/20 outline-none bg-white text-black" />
                                <button type="submit" onMouseDown={e => e.preventDefault()} className="flex-shrink-0 text-xs px-2 py-1 bg-black text-white rounded-lg">保存</button>
                              </form>
                            ) : (
                              <button onClick={() => { setMenuOpenId(null); handleSelectConv(conv); }}
                                className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${isActive ? "bg-black/10 text-black font-medium" : "text-black/55 hover:text-black hover:bg-black/6"}`}>
                                {conv.isPinned && <Pin className="w-3 h-3 flex-shrink-0 text-black" />}
                                <span className="truncate flex-1">{conv.title || "無題の会話"}</span>
                              </button>
                            )}
                            {!isRenaming && (
                              <button onClick={e => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : conv.id); }}
                                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md transition-colors ${isMenuOpen ? "opacity-100 bg-black/10 text-black" : "opacity-0 group-hover:opacity-100 text-black/40 hover:text-black hover:bg-black/8"}`}>
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isMenuOpen && (
                              <>
                                <div className="fixed inset-0 z-40" onClick={() => setMenuOpenId(null)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                                  className="absolute right-0 top-full mt-0.5 w-40 bg-white border border-black/10 rounded-xl shadow-lg z-50 overflow-hidden py-1">
                                  <button onClick={() => handleRenameStart(conv.id, conv.title || "")} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                    <Pencil className="w-3.5 h-3.5" />リネーム
                                  </button>
                                  <button onClick={() => handlePin(conv.id, conv.isPinned)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                    <Pin className="w-3.5 h-3.5" />{conv.isPinned ? "ピン解除" : "ピン留め"}
                                  </button>
                                  <div className="border-t border-black/6 my-1" />
                                  <button onClick={() => handleDelete(conv.id)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors">
                                    <Trash2 className="w-3.5 h-3.5" />削除
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Agent list */}
              <div className="flex-none px-2 pt-2 pb-1 border-t border-black/6">
                <button onClick={toggleAgentList} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">エージェント</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: agentListOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                {agentListOpen && (
                  <div className="max-h-48 overflow-y-auto">
                    <div className="relative mb-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                      <input type="text" placeholder="エージェントを検索" value={agentSearch} onChange={e => setAgentSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-black/5 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors" />
                    </div>
                    {filteredAgents.length === 0
                      ? <p className="px-3 py-2 text-xs text-black/30">{agentSearch ? "見つかりません" : "エージェントがありません"}</p>
                      : filteredAgents.map((agent: any) => (
                        <button key={agent.id} onClick={() => handleSelectAgent(agent)}
                          className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${agent.id === selectedAgent?.id ? "text-black bg-black/8 font-medium" : "text-black/55 hover:text-black hover:bg-black/6"}`}>
                          <div className="w-5 h-5 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0"><Bot className="w-3 h-3 text-black/40" /></div>
                          <span className="truncate">{agent.name}</span>
                        </button>
                      ))
                    }
                  </div>
                )}
              </div>

              {/* User footer */}
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto relative">
                <button onClick={() => setShowUserMenu(!showUserMenu)} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/6 transition-colors">
                  <Avatar className="w-7 h-7 border border-black/10">
                    <AvatarImage src={user?.avatarUrl || undefined} />
                    <AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0).toUpperCase() || "U"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0 text-left"><p className="text-sm font-medium text-black truncate">{user?.name || "ユーザー"}</p></div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                </button>
                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-2 right-2 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50">
                      {wallet && <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()} クレジット</div>}
                      {[
                        { href: "/profile",  icon: UserIcon,       label: "プロフィール" },
                        { href: "/plans",    icon: CreditCard,     label: "料金プラン" },
                        { href: "/credits",  icon: Zap,            label: "クレジット追加" },
                        { href: "/developer",icon: Code2,          label: "開発者" },
                        { href: "/settings", icon: Settings,       label: "設定" },
                        { href: "/help",     icon: HelpCircle,     label: "ヘルプ" },
                        ...(user?.role === "admin" ? [{ href: "/admin", icon: LayoutDashboard, label: "管理ダッシュボード" }] : []),
                      ].map(i => (
                        <Link key={i.href} href={i.href}>
                          <button onClick={() => setShowUserMenu(false)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                            <i.icon className="w-4 h-4" />{i.label}
                          </button>
                        </Link>
                      ))}
                      <div className="border-t border-black/6" />
                      <button onClick={() => { logout(); setShowUserMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors">
                        <LogOut className="w-4 h-4" />ログアウト
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors">
                <Menu className="w-4 h-4" />
              </button>
            )}
            {selectedAgent ? (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-black/50" />
                </div>
                <span className="font-semibold text-sm">{selectedAgent.name}</span>
                {selectedAgent.description && (
                  <span className="text-xs text-black/30 hidden sm:block">— {selectedAgent.description}</span>
                )}
              </div>
            ) : (
              <span className="font-semibold text-sm text-black/50">エージェントを選択</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {selectedAgent && (
              <button onClick={() => setShowIntegPanel(v => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${showIntegPanel ? "bg-black text-white" : "text-black/50 hover:text-black hover:bg-black/5"}`}>
                <Link2 className="w-3.5 h-3.5" />連携
              </button>
            )}
            {wallet && (
              <Link href="/credits">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors">
                  <Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()}
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-1 min-h-0">
          <div className="flex-1 flex flex-col min-w-0">
            {showWelcome ? (
              /* Welcome screen */
              <div className="flex-1 flex flex-col items-center justify-center px-4">
                <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="text-xl sm:text-3xl font-semibold text-black mb-3 text-center break-keep">
                  どのエージェントと話しますか？
                </motion.h1>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
                  className="text-sm text-black/40 mb-10 text-center">
                  専門エージェントを選んでチャットを始めましょう。
                </motion.p>
                {agents.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
                    className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {agents.slice(0, 6).map((agent: any) => (
                      <button key={agent.id} onClick={() => handleSelectAgent(agent)}
                        className="flex items-center gap-3 px-4 py-4 rounded-2xl border border-black/8 hover:border-black/20 hover:bg-black/3 transition-all text-left group">
                        <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center flex-shrink-0">
                          <Bot className="w-5 h-5 text-black/40" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-black">{agent.name}</p>
                          {agent.description && <p className="text-xs text-black/40 truncate mt-0.5">{agent.description}</p>}
                          {agent.tools?.length > 0 && (
                            <div className="flex items-center gap-1 mt-1">
                              <Wrench className="w-3 h-3 text-black/25" />
                              <span className="text-[10px] text-black/30">{agent.tools.length} ツール</span>
                            </div>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-black/20 group-hover:text-black/40 transition-colors" />
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>
            ) : (
              /* Chat area */
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {displayMsgList.map((msg: any) => {
                      // Tool call bubbles
                      if (msg.role === "tool" || (msg.role === "assistant" && msg.content?.startsWith("__tool_calls__:"))) {
                        return <ToolCallBubble key={msg.id} msg={msg} />;
                      }

                      return (
                        <motion.div key={msg.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                          className={msg.role === "user" ? "flex justify-end" : "w-full"}>
                          {msg.role === "user" ? (
                            <div className="flex flex-col items-end gap-1 max-w-[80%]">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                                <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                                  <AvatarImage src={user?.avatarUrl || undefined} />
                                  <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                                </Avatar>
                              </div>
                              <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed">
                                {msg.content.split("\n").map((line: string, i: number) => (
                                  <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="w-full">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0">
                                  <Bot className="w-3.5 h-3.5 text-black/50" />
                                </div>
                                <span className="text-xs font-medium text-black/50">{selectedAgent?.name || "AI"}</span>
                                <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                              </div>
                              <div className="pl-8 prose prose-sm max-w-none text-black/80">
                                <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                                  {preprocessAIContent(msg.content)}
                                </ReactMarkdown>
                              </div>
                              <div className="pl-8 flex items-center gap-2 mt-2">
                                <button onClick={() => handleCopy(msg.content, msg.id)}
                                  className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors">
                                  {copiedId === msg.id ? <><Check className="w-3 h-3" />コピー済み</> : <><Copy className="w-3 h-3" />コピー</>}
                                </button>
                                <button onClick={() => handleShare(msg.content)}
                                  className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors">
                                  <Share2 className="w-3 h-3" />共有
                                </button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}

                    {/* Pending user message */}
                    {pendingMsg && (
                      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                        <div className="flex flex-col items-end gap-1 max-w-[80%]">
                          <div className="flex items-center gap-1.5">
                            <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                              <AvatarImage src={user?.avatarUrl || undefined} />
                              <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                            </Avatar>
                          </div>
                          <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed">
                            {pendingMsg.split("\n").map((line: string, i: number) => (
                              <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* AI loading dots */}
                    {isStreaming && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0">
                            <Bot className="w-3.5 h-3.5 text-black/50" />
                          </div>
                          <span className="text-xs font-medium text-black/50">{selectedAgent?.name || "AI"}</span>
                          <span className="text-xs text-black/30 animate-pulse">処理中…</span>
                        </div>
                        <div className="pl-8">
                          <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5 w-fit">
                            {[0, 150, 300].map(d => (
                              <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Input bar */}
                <div className="border-t border-black/6 px-4 py-4 bg-white">
                  <div className="max-w-3xl mx-auto">
                    <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
                      <div className="flex items-center gap-2 px-4 py-3">
                        <button onClick={() => fileRef.current?.click()} className="flex-shrink-0 text-black/25 hover:text-black transition-colors">
                          <Plus className="w-5 h-5" />
                        </button>
                        <textarea
                          ref={textareaRef} rows={1} value={prompt} onChange={onTxa} onKeyDown={onKey}
                          placeholder={selectedAgent ? `${selectedAgent.name}にメッセージを送る...` : "エージェントを選択してください"}
                          className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto"
                          style={{ height: "24px" }}
                        />
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button onClick={handleMic}
                            className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"}`}>
                            <Mic className="w-4 h-4" />
                          </button>
                          <button onClick={handleSubmit} disabled={!prompt.trim() || !selectedAgent || isStreaming}
                            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${prompt.trim() && selectedAgent ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"}`}>
                            {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="text-center text-xs text-black/20 mt-2 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Integration side panel */}
          <AnimatePresence>
            {showIntegPanel && selectedAgent && !showWelcome && (
              <IntegrationPanel agent={selectedAgent} onClose={() => setShowIntegPanel(false)} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
