import { useState, useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListAgents, useGetCreditWallet,
  useCreateConversation, useSendMessage, useListMessages,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare, Search,
  Image, Video, Mic, FileText, Code2,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, X, ArrowUp,
  User as UserIcon, ChevronRight,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
function roleBadge(role?: string) {
  if (role === "admin") return { label: "管理者", cls: "bg-black text-white" };
  if (role === "pro")   return { label: "Pro",    cls: "bg-black/10 text-black" };
  return { label: "無料", cls: "bg-black/8 text-black/50" };
}
const NAV_ITEMS = [
  { label: "チャット",     icon: MessageSquare, href: "/chat" },
  { label: "画像",         icon: Image,         href: "/images" },
  { label: "動画",         icon: Video,         href: "/videos" },
  { label: "音声",         icon: Mic,           href: "/audio" },
  { label: "文章",         icon: FileText,       href: "/writing" },
  { label: "コード",       icon: Code2,         href: "/code" },
  { label: "エージェント", icon: Bot,           href: "/agents" },
];

export default function AgentPage() {
  const { user, logout, isAuthenticated } = useAuth();
  const [prompt, setPrompt]           = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen] = useState(() => { try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen] = useState(() => { try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; } });
  const toggleMenu = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("sb_menu", n ? "1" : "0"); } catch {} return n; });
  const toggleHistory = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("sb_history", n ? "1" : "0"); } catch {} return n; });
  const isMobile = useIsMobile();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [agentSearch, setAgentSearch] = useState("");
  const [showWelcome, setShowWelcome] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<any>(null);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [pendingMsg, setPendingMsg]   = useState<string | null>(null);
  const scrollRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef     = useRef<HTMLInputElement>(null);
  const recRef      = useRef<any>(null);

  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: agentList } = useListAgents({});
  const { data: messages, refetch: refetchMessages } = useListMessages(activeConvId!, { query: { enabled: !!activeConvId } });
  const createConv = useCreateConversation();
  const sendMsg    = useSendMessage();

  const agents         = agentList?.data ?? (Array.isArray(agentList) ? agentList : []);
  const filteredAgents = agentSearch.trim() ? agents.filter((a: any) => a.name.toLowerCase().includes(agentSearch.toLowerCase())) : agents;
  const badge = roleBadge(user?.role);
  const msgList = messages ?? [];
  const isStreaming = sendMsg.isPending;

  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [msgList.length, isStreaming]);

  const handleSelectAgent = (agent: any) => {
    setSelectedAgent(agent); setShowWelcome(false); setActiveConvId(null); setPrompt("");
    setTimeout(() => textareaRef.current?.focus(), 100);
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
    try {
      let convId = activeConvId;
      if (!convId) {
        const conv = await createConv.mutateAsync({ data: { agentId: selectedAgent.id, title: p.slice(0, 60) } as any });
        convId = conv.id; setActiveConvId(convId);
      }
      await sendMsg.mutateAsync({ conversationId: convId!, data: { content: p, role: "user" } as any });
      setPendingMsg(null); await refetchMessages();
    } catch (e) { console.error(e); setPendingMsg(null); }
  };
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const onTxa = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setPrompt(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; };

  const inputBox = (
    <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => fileRef.current?.click()} className="flex-shrink-0 text-black/25 hover:text-black transition-colors"><Plus className="w-5 h-5" /></button>
        <textarea ref={textareaRef} rows={1} placeholder={selectedAgent ? `${selectedAgent.name}にメッセージを送る...` : "エージェントを選択してください"} value={prompt} onChange={onTxa} onKeyDown={onKey}
          className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto" style={{ height: "24px" }} />
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={handleMic} className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"}`}><Mic className="w-4 h-4" /></button>
          <button onClick={handleSubmit} disabled={!prompt.trim() || !selectedAgent || isStreaming}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${prompt.trim() && selectedAgent ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"}`}>
            {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <input ref={fileRef} type="file" className="hidden" />
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside initial={isMobile ? { x: -260 } : { width: 0 }} animate={isMobile ? { x: 0 } : { width: 260 }} exit={isMobile ? { x: -260 } : { width: 0 }} transition={{ duration: 0.2 }}
            style={!isMobile ? { minWidth: 0 } : undefined}
            className={`flex-shrink-0 flex flex-col h-screen bg-[#f9f9f9] border-r border-black/6 overflow-hidden ${isMobile ? "fixed left-0 top-0 z-50 w-[260px]" : ""}`}>
            <div className="flex flex-col flex-1 min-w-[260px] overflow-hidden">
              <div className="flex items-center justify-between px-3 pt-4 pb-2">
                <Link href="/"><img src={`${import.meta.env.BASE_URL}images/logo-icon.png`} alt="SIN JAPAN AI" className="h-8 w-auto hover:opacity-70 transition-opacity mix-blend-multiply" /></Link>
                <button onClick={() => setSidebarOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>
              </div>
              <div className="px-2 py-1 space-y-1">
                <button onClick={() => { setPrompt(""); setShowWelcome(true); setSelectedAgent(null); setActiveConvId(null); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium">
                  <PenSquare className="w-4 h-4" />エージェント一覧
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input type="text" placeholder="エージェントを検索" value={agentSearch} onChange={e => setAgentSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors" />
                </div>
              </div>
              <div className="px-2 pt-3 pb-1">
                <button
                  onClick={toggleMenu}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5"
                >
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">メニュー</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: menuOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                {menuOpen && NAV_ITEMS.map(item => (
                  <Link key={item.href} href={item.href}>
                    <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${item.href === "/agents" ? "text-black bg-black/6 font-medium" : "text-black/60 hover:text-black hover:bg-black/6"}`}>
                      <item.icon className="w-4 h-4" />{item.label}
                    </button>
                  </Link>
                ))}
              </div>
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button
                  onClick={toggleHistory}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0"
                >
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">エージェント</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                <div className={`flex-1 min-h-0 overflow-y-auto ${!historyOpen ? 'hidden' : ''}`}>
                  {filteredAgents.length === 0
                    ? <p className="px-3 py-2 text-xs text-black/30">{agentSearch ? "見つかりません" : "エージェントがありません"}</p>
                    : filteredAgents.map((agent: any) => (
                      <button key={agent.id} onClick={() => handleSelectAgent(agent)}
                        className={`w-full text-left flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors ${agent.id === selectedAgent?.id ? "text-black bg-black/8 font-medium" : "text-black/55 hover:text-black hover:bg-black/6"}`}>
                        <div className="w-6 h-6 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0"><Bot className="w-3.5 h-3.5 text-black/40" /></div>
                        <span className="truncate">{agent.name}</span>
                      </button>
                    ))
                  }
                </div>
              </div>
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto relative">
                <button onClick={() => setShowUserMenu(!showUserMenu)} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/6 transition-colors">
                  <Avatar className="w-7 h-7 border border-black/10"><AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0).toUpperCase() || "U"}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0 text-left"><p className="text-sm font-medium text-black truncate">{user?.name || "ユーザー"}</p></div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                </button>
                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-2 right-2 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50">
                      {wallet && <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()} クレジット</div>}
                      {[{ href: "/profile", icon: UserIcon, label: "プロフィール" }, { href: "/credits", icon: Zap, label: "クレジット" }, { href: "/plans", icon: CreditCard, label: "料金プラン" }, { href: "/settings", icon: Settings, label: "設定" },
                          { href: "/help",     icon: HelpCircle,  label: "ヘルプ" }, ...(user?.role === "admin" ? [{ href: "/admin", icon: LayoutDashboard, label: "管理ダッシュボード" }] : [])].map(i => (
                        <Link key={i.href} href={i.href}><button onClick={() => setShowUserMenu(false)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"><i.icon className="w-4 h-4" />{i.label}</button></Link>
                      ))}
                      <div className="border-t border-black/6" />
                      <button onClick={() => { logout(); setShowUserMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"><LogOut className="w-4 h-4" />ログアウト</button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 bg-white">
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && <button onClick={() => setSidebarOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>}
            {selectedAgent
              ? <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-black/8 flex items-center justify-center"><Bot className="w-4 h-4 text-black/40" /></div>
                  <span className="font-semibold text-sm">{selectedAgent.name}</span>
                  {selectedAgent.description && <span className="text-xs text-black/30 hidden sm:block">— {selectedAgent.description}</span>}
                </div>
              : <span className="font-semibold text-sm text-black/50">エージェントを選択</span>
            }
          </div>
          {wallet && <Link href="/credits"><button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()}</button></Link>}
        </div>

        <div className="flex flex-1 min-h-0">
          <div className="flex-1 flex flex-col min-w-0">
            {showWelcome ? (
              <div className="flex-1 flex flex-col items-center justify-center px-4">
                <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xl sm:text-3xl font-semibold text-black mb-3 text-center break-keep">どのエージェントと話しますか？</motion.h1>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-sm text-black/40 mb-10 text-center">左のサイドバーからエージェントを選んでください。</motion.p>
                {agents.length > 0 && (
                  <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {agents.slice(0, 6).map((agent: any) => (
                      <button key={agent.id} onClick={() => handleSelectAgent(agent)}
                        className="flex items-center gap-3 px-4 py-4 rounded-2xl border border-black/8 hover:border-black/20 hover:bg-black/3 transition-all text-left group">
                        <div className="w-10 h-10 rounded-xl bg-black/5 flex items-center justify-center flex-shrink-0"><Bot className="w-5 h-5 text-black/40" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-black">{agent.name}</p>
                          {agent.description && <p className="text-xs text-black/40 truncate mt-0.5">{agent.description}</p>}
                        </div>
                        <ChevronRight className="w-4 h-4 text-black/20 group-hover:text-black/40 transition-colors" />
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {msgList.map((msg: any) => (
                      <motion.div key={msg.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                        <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0">
                          {msg.role === "user"
                            ? <AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                            : <AvatarFallback className="bg-black/6"><Bot className="w-4 h-4 text-black/40" /></AvatarFallback>}
                        </Avatar>
                        <div className={`flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"} max-w-[80%]`}>
                          <div className="flex items-baseline gap-2 mx-1">
                            <span className="text-xs font-medium text-black/50">{msg.role === "user" ? "あなた" : selectedAgent?.name || "AI"}</span>
                            <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                          </div>
                          {msg.role === "user"
                            ? <div className="rounded-2xl rounded-tr-sm px-4 py-3 text-sm bg-black text-white">{msg.content}</div>
                            : <div className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm bg-black/5 border border-black/8 text-black whitespace-pre-wrap">{msg.content}</div>
                          }
                        </div>
                      </motion.div>
                    ))}
                    {pendingMsg && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                        <div className="flex gap-3 flex-row-reverse">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0"><AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback></Avatar>
                          <div className="rounded-2xl rounded-tr-sm px-4 py-3 text-sm bg-black text-white">{pendingMsg}</div>
                        </div>
                        <div className="flex gap-3">
                          <Avatar className="w-7 h-7 border border-black/10"><AvatarFallback className="bg-black/6"><Bot className="w-4 h-4 text-black/40" /></AvatarFallback></Avatar>
                          <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
                <div className="border-t border-black/6 px-4 py-4 bg-white">
                  <div className="max-w-3xl mx-auto">{inputBox}<p className="text-center text-xs text-black/20 mt-2 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
