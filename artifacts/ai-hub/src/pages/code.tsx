import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { preprocessAIContent, mdComponents } from "@/lib/markdown";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListModels, useGetCreditWallet,
  useListConversations, useCreateConversation,
  useSendMessage, useListMessages,
  useGetConversation,
  useUpdateConversation, useDeleteConversation,
  getListConversationsQueryKey, getListMessagesQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare, Search,
  Image, Video, Mic, Code2,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, X, ArrowUp,
  User as UserIcon, Download, Copy, Play, Monitor, RefreshCw,
  Check, Share2, MoreHorizontal, Pin, PinOff, Pencil, Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { ModelPickerPanel, ModelSelectorButton } from "@/components/model-picker-panel";
import { useQueryClient } from "@tanstack/react-query";

const providerBrand: Record<string, { bg: string; label: string }> = {
  openai: { bg: "#000", label: "OAI" }, anthropic: { bg: "#c96442", label: "ANT" },
  google: { bg: "#4285f4", label: "G" }, deepseek: { bg: "#4f6ef7", label: "DS" },
  mistral: { bg: "#ff7000", label: "MST" }, xai: { bg: "#000", label: "X" },
  meta: { bg: "#0866ff", label: "MT" }, perplexity: { bg: "#20808d", label: "PPX" },
  alibaba: { bg: "#ff6a00", label: "QB" },
};
function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const brand = providerBrand[model.provider?.slug ?? ""];
  const iconSrc = model.thumbnailUrl ? (model.thumbnailUrl.startsWith("http") ? model.thumbnailUrl : import.meta.env.BASE_URL + model.thumbnailUrl) : null;
  if (iconSrc && !imgFailed) return <img src={iconSrc} alt={model.name} className="w-full h-full object-cover mix-blend-multiply" onError={() => setImgFailed(true)} />;
  if (brand) return <div className="w-full h-full flex items-center justify-center" style={{ background: brand.bg }}><span className="text-white font-bold" style={{ fontSize: brand.label.length > 2 ? "10px" : "13px" }}>{brand.label}</span></div>;
  return <div className="w-full h-full flex items-center justify-center bg-black/6"><span className="text-sm font-bold text-black/40">{model.name.charAt(0).toUpperCase()}</span></div>;
}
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
  { label: "コード",       icon: Code2,         href: "/code" },
  { label: "エージェント", icon: Bot,           href: "/agents" },
];

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

interface CodeBlock { lang: string; code: string; }
function extractCodeBlocks(content: string): CodeBlock[] {
  const regex = /```(\w*)\n?([\s\S]*?)```/g;
  const blocks: CodeBlock[] = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    const code = match[2].trim();
    if (code) blocks.push({ lang: (match[1] || "text").toLowerCase(), code });
  }
  return blocks;
}
function canPreview(lang: string) {
  return ["html", "htm", "svg"].includes(lang);
}
const LANG_COLORS: Record<string, string> = {
  javascript: "#f7df1e", js: "#f7df1e", typescript: "#3178c6", ts: "#3178c6",
  python: "#3572a5", py: "#3572a5", html: "#e44d26", htm: "#e44d26",
  css: "#264de4", sql: "#e38c00", json: "#292929", bash: "#4eaa25",
  sh: "#4eaa25", go: "#00add8", rust: "#dea584", java: "#b07219",
  cpp: "#f34b7d", c: "#555555", ruby: "#701516", php: "#4f5d95",
  svg: "#ff9900", text: "#888",
};

export default function CodePage() {
  const { user, logout, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const convIdParam = params.get("id");
  const activeConvId = convIdParam ? parseInt(convIdParam, 10) : null;

  const [prompt, setPrompt]           = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [showModelPanel, setShowModelPanel]   = useState(false);
  const [modelSearch, setModelSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen] = useState(() => { try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen] = useState(() => { try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; } });
  const toggleMenu = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("sb_menu", n ? "1" : "0"); } catch {} return n; });
  const toggleHistory = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("sb_history", n ? "1" : "0"); } catch {} return n; });
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [histSearch, setHistSearch]   = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [pendingMsg, setPendingMsg]   = useState<string | null>(null);

  // Sidebar context menu
  const [menuOpenId, setMenuOpenId]   = useState<number | null>(null);
  const [renamingId, setRenamingId]   = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");

  // Message actions
  const [copiedMsgId, setCopiedMsgId] = useState<number | null>(null);

  const [previewBlocks, setPreviewBlocks] = useState<CodeBlock[]>([]);
  const [mobileTab, setMobileTab] = useState<"chat" | "editor">("chat");
  const [activeBlockIdx, setActiveBlockIdx] = useState(0);
  const [devTab, setDevTab] = useState<"code" | "preview">("code");
  const [copied, setCopied] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);

  const scrollRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef     = useRef<HTMLInputElement>(null);
  const recRef      = useRef<any>(null);
  const queryClient = useQueryClient();

  const { data: models }  = useListModels({});
  const { data: wallet }  = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: convList, isLoading: isLoadingConvos } = useListConversations({ page: 1, pageSize: 100 });
  const { data: activeConv } = useGetConversation(activeConvId as number, { query: { enabled: !!activeConvId } });
  const { data: messages, isLoading: isLoadingMessages } = useListMessages(activeConvId as number, { query: { enabled: !!activeConvId } });
  const createConv   = useCreateConversation();
  const sendMsg      = useSendMessage();
  const updateConv   = useUpdateConversation();
  const deleteConv   = useDeleteConversation();

  const textModels     = (models ?? []).filter((m: any) => m.modelType === "text");
  const convs          = convList?.data ?? [];
  const selectedModel  = textModels.find((m: any) => m.id.toString() === selectedModelId);
  const filteredConvs  = histSearch.trim()
    ? convs.filter((c: any) => (c.title || "").toLowerCase().includes(histSearch.toLowerCase()))
    : [...convs].sort((a: any, b: any) => (a.isPinned && !b.isPinned ? -1 : !a.isPinned && b.isPinned ? 1 : 0));
  const badge = roleBadge(user?.role);
  const isMobile = useIsMobile();
  const msgList = messages ?? [];
  const isStreaming = sendMsg.isPending;
  const activeBlock = previewBlocks[activeBlockIdx] ?? null;

  useEffect(() => {
    if (textModels.length > 0 && !selectedModelId) {
      const gpt4o = textModels.find((m: any) => m.name === "GPT-4o") ?? textModels[0];
      setSelectedModelId(gpt4o.id.toString());
    }
  }, [textModels.length]);

  useEffect(() => {
    if (activeConv?.aiModelId) setSelectedModelId(activeConv.aiModelId.toString());
  }, [activeConv]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [msgList.length, isStreaming]);

  useEffect(() => {
    const aiMsgs = msgList.filter((m: any) => m.role === "assistant");
    if (aiMsgs.length === 0) { setPreviewBlocks([]); return; }
    const last = aiMsgs[aiMsgs.length - 1];
    const blocks = extractCodeBlocks(last.content);
    if (blocks.length > 0) {
      setPreviewBlocks(blocks);
      setActiveBlockIdx(0);
      setDevTab("code");
    }
  }, [msgList.length]);

  // Sidebar handlers
  const handleRenameStart = (id: number, title: string) => {
    setRenamingId(id); setRenameValue(title || ""); setMenuOpenId(null);
  };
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
    if (activeConvId === id) setLocation("/code");
    setMenuOpenId(null);
  };

  // Message handlers
  const handleCopyMsg = (content: string, id: number) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    });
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
    if (!prompt.trim() || !selectedModelId || isStreaming) return;
    const p = prompt.trim(); setPrompt(""); setPendingMsg(p);
    if (textareaRef.current) textareaRef.current.style.height = "24px";
    try {
      let cid = activeConvId;
      if (!cid) {
        const conv = await createConv.mutateAsync({ data: { type: "code", aiModelId: parseInt(selectedModelId, 10), title: p.slice(0, 60) } as any });
        cid = conv.id;
        setLocation(`/code?id=${conv.id}`);
        queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      }
      await sendMsg.mutateAsync({ conversationId: cid!, data: { content: p, role: "user" } as any });
      setPendingMsg(null);
      queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(cid!) });
    } catch (e) { console.error(e); setPendingMsg(null); }
  };
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const onTxa = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setPrompt(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; };

  const handleCopy = useCallback(() => {
    if (!activeBlock) return;
    navigator.clipboard.writeText(activeBlock.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [activeBlock]);

  const inputBox = (
    <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => fileRef.current?.click()} className="flex-shrink-0 text-black/25 hover:text-black transition-colors"><Plus className="w-5 h-5" /></button>
        <textarea ref={textareaRef} rows={1} placeholder="どんなコードを書きますか？" value={prompt} onChange={onTxa} onKeyDown={onKey}
          className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto" style={{ height: "24px" }} />
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={handleMic} className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"}`}><Mic className="w-4 h-4" /></button>
          <button onClick={handleSubmit} disabled={!prompt.trim() || !selectedModelId || isStreaming}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${prompt.trim() && selectedModelId ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"}`}>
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
          <motion.aside initial={isMobile ? { x: -260 } : { width: 0 }} animate={isMobile ? { x: 0 } : { width: 260 }} exit={isMobile ? { x: -260 } : { width: 0 }} transition={{ duration: 0.2, ease: "easeInOut" }}
            style={!isMobile ? { minWidth: 0 } : undefined}
            className={`flex-shrink-0 flex flex-col h-screen bg-[#f9f9f9] border-r border-black/6 overflow-hidden ${isMobile ? "fixed left-0 top-0 z-50 w-[260px]" : ""}`}>
            <div className="flex flex-col flex-1 min-w-[260px] overflow-hidden">
              <div className="flex items-center justify-between px-3 pt-4 pb-2">
                <Link href="/"><img src={`${import.meta.env.BASE_URL}images/logo-icon.png`} alt="SIN JAPAN AI" className="h-8 w-auto hover:opacity-70 transition-opacity mix-blend-multiply" /></Link>
                <button onClick={() => setSidebarOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>
              </div>
              <div className="px-2 py-1 space-y-1">
                <button onClick={() => { setLocation("/code"); setPrompt(""); setTimeout(() => textareaRef.current?.focus(), 50); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium">
                  <PenSquare className="w-4 h-4 flex-shrink-0" />新しいコード
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input type="text" placeholder="履歴を検索" value={histSearch} onChange={e => setHistSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors" />
                </div>
              </div>
              <div className="px-2 pt-3 pb-1">
                <button onClick={toggleMenu} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">メニュー</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: menuOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                {menuOpen && NAV_ITEMS.map(item => (
                  <Link key={item.href} href={item.href}>
                    <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${item.href === "/code" ? "text-black bg-black/6 font-medium" : "text-black/60 hover:text-black hover:bg-black/6"}`}>
                      <item.icon className="w-4 h-4" />{item.label}
                    </button>
                  </Link>
                ))}
              </div>
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button onClick={toggleHistory} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">コード履歴</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                {historyOpen && (
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <div className="space-y-0.5 pr-1">
                      {isLoadingConvos ? (
                        <div className="px-3 py-2 text-xs text-black/30">読み込み中...</div>
                      ) : filteredConvs.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-black/30">
                          {histSearch ? "見つかりません" : "まだコードがありません"}
                        </div>
                      ) : (
                        filteredConvs.map((c: any) => {
                          const isActive = c.id === activeConvId;
                          const isMenuOpen = menuOpenId === c.id;
                          const isRenaming = renamingId === c.id;
                          return (
                            <div key={c.id} className="relative group">
                              {isRenaming ? (
                                <form onSubmit={e => { e.preventDefault(); handleRenameSubmit(c.id); }} className="flex items-center gap-1 px-2 py-1">
                                  <input autoFocus value={renameValue} onChange={e => setRenameValue(e.target.value)} onKeyDown={e => e.key === "Escape" && setRenamingId(null)}
                                    className="flex-1 min-w-0 text-sm px-2 py-1 rounded-lg border border-black/20 outline-none bg-white text-black" />
                                  <button type="submit" onMouseDown={e => e.preventDefault()} className="flex-shrink-0 text-xs px-2 py-1 bg-black text-white rounded-lg whitespace-nowrap">保存</button>
                                </form>
                              ) : (
                                <button onClick={() => { setMenuOpenId(null); setLocation(`/code?id=${c.id}`); }}
                                  className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${isActive ? "bg-black/10 text-black font-medium" : "text-black/55 hover:text-black hover:bg-black/6"}`}>
                                  {c.isPinned && <Pin className="w-3 h-3 flex-shrink-0 text-black" />}
                                  <span className="truncate flex-1">{c.title || "（タイトルなし）"}</span>
                                </button>
                              )}
                              {!isRenaming && (
                                <button onClick={e => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : c.id); }}
                                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md transition-colors ${isMenuOpen ? "opacity-100 bg-black/10 text-black" : "opacity-0 group-hover:opacity-100 text-black/40 hover:text-black hover:bg-black/8"}`}>
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {isMenuOpen && (
                                <>
                                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpenId(null)} />
                                  <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                                    className="absolute right-0 top-full mt-0.5 w-40 bg-white border border-black/10 rounded-xl shadow-lg z-50 overflow-hidden py-1">
                                    <button onClick={() => handleRenameStart(c.id, c.title || "")} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                      <Pencil className="w-3.5 h-3.5" />名前を変更
                                    </button>
                                    <button onClick={() => handlePin(c.id, c.isPinned)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                      {c.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                                      {c.isPinned ? "ピン留め解除" : "ピン留め"}
                                    </button>
                                    <div className="h-px bg-black/8 mx-2 my-1" />
                                    <button onClick={() => handleDelete(c.id)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors">
                                      <Trash2 className="w-3.5 h-3.5" />削除
                                    </button>
                                  </motion.div>
                                </>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto">
                <div className="relative">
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
                        className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50">
                        {wallet && <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()} クレジット</div>}
                        {[{ href: "/profile", icon: UserIcon, label: "プロフィール" }, { href: "/credits", icon: Zap, label: "クレジット" }, { href: "/plans", icon: CreditCard, label: "料金プラン" }, { href: "/settings", icon: Settings, label: "設定" },
                          { href: "/help", icon: HelpCircle, label: "ヘルプ" }, ...(user?.role === "admin" ? [{ href: "/admin", icon: LayoutDashboard, label: "管理ダッシュボード" }] : [])].map(i => (
                          <Link key={i.href} href={i.href}><button onClick={() => setShowUserMenu(false)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"><i.icon className="w-4 h-4" />{i.label}</button></Link>
                        ))}
                        <div className="border-t border-black/6" />
                        <button onClick={() => { logout(); setShowUserMenu(false); }} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"><LogOut className="w-4 h-4" />ログアウト</button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── メインエリア ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-white relative overflow-hidden">

        <AnimatePresence>
          {showModelPanel && (
            <ModelPickerPanel
              models={textModels}
              selectedModelId={selectedModelId}
              onSelect={setSelectedModelId}
              onClose={() => setShowModelPanel(false)}
              title="コードモデルを選択"
            />
          )}
        </AnimatePresence>

        {/* トップバー */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6 flex-shrink-0">
          <div className="flex items-center gap-2">
            {!sidebarOpen && <button onClick={() => setSidebarOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>}
            {!activeConvId ? (
              <ModelSelectorButton model={selectedModel} onClick={() => { setShowModelPanel(true); setModelSearch(""); }} placeholder="モデルを選択" />
            ) : (
              <div className="flex items-center gap-1.5 px-1 text-sm font-semibold text-black">
                {activeConv?.model?.name || selectedModel?.name || "コードアシスタント"}
              </div>
            )}
          </div>
          {wallet && <Link href="/credits"><button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors"><Zap className="w-3.5 h-3.5" /><span className="font-mono">{wallet.balance.toLocaleString()}</span></button></Link>}
        </div>

        {/* モバイルタブバー */}
        {isMobile && previewBlocks.length > 0 && (
          <div className="flex border-b border-black/8 flex-shrink-0">
            <button onClick={() => setMobileTab("chat")} className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mobileTab === "chat" ? "border-b-2 border-black text-black" : "text-black/40"}`}>チャット</button>
            <button onClick={() => setMobileTab("editor")} className={`flex-1 py-2.5 text-sm font-medium transition-colors ${mobileTab === "editor" ? "border-b-2 border-black text-black" : "text-black/40"}`}>エディタ</button>
          </div>
        )}

        {/* 本体：チャット + 開発パネル */}
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── 左：チャット ── */}
          <div className={`flex flex-col min-h-0 min-w-0 transition-all duration-300 ${isMobile ? (previewBlocks.length > 0 && mobileTab === "editor" ? "hidden" : "flex-1") : (previewBlocks.length > 0 ? "w-[42%]" : "flex-1")}`}>
            {!activeConvId ? (
              /* ウェルカム画面 */
              <div className="flex-1 flex flex-col items-center justify-center px-4">
                <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xl sm:text-3xl font-semibold text-black mb-10 text-center break-keep">どんなコードを書きますか？</motion.h1>
                <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="w-full max-w-2xl">
                  {inputBox}
                  <p className="text-center text-xs text-black/20 mt-3 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p>
                </motion.div>
              </div>
            ) : isLoadingMessages ? (
              <div className="flex items-center justify-center flex-1">
                <Loader2 className="w-6 h-6 animate-spin text-black/20" />
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {msgList.map((msg: any) => {
                      const blocks = msg.role === "assistant" ? extractCodeBlocks(msg.content) : [];
                      return (
                        <motion.div key={msg.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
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
                              <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed select-text">
                                {msg.content.split("\n").map((line: string, i: number) => (
                                  <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-2 w-full">
                              <div className="flex items-center gap-1.5">
                                <div className="w-4 h-4 rounded overflow-hidden flex-shrink-0 border border-black/8">
                                  {selectedModel ? <ModelIcon model={selectedModel} /> : <div className="w-full h-full bg-black/6 flex items-center justify-center"><Code2 className="w-3 h-3 text-black/30" /></div>}
                                </div>
                                <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                                <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                              </div>
                              {blocks.length > 0 ? (
                                <>
                                  {msg.content.replace(/```[\s\S]*?```/g, "").trim() && (
                                    <div className="select-text min-w-0 w-full">
                                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{preprocessAIContent(msg.content.replace(/```[\s\S]*?```/g, "").trim())}</ReactMarkdown>
                                    </div>
                                  )}
                                  {blocks.map((b, i) => (
                                    <button key={i} onClick={() => { setPreviewBlocks(blocks); setActiveBlockIdx(i); setDevTab("code"); }}
                                      className="w-full text-left rounded-xl border border-black/10 overflow-hidden hover:border-black/25 transition-colors group">
                                      <div className="flex items-center gap-2 px-3 py-1.5 bg-black/4 border-b border-black/6">
                                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: LANG_COLORS[b.lang] ?? "#888" }} />
                                        <span className="text-[11px] font-mono font-medium text-black/40">{b.lang}</span>
                                        <span className="ml-auto text-[10px] text-black/25 group-hover:text-black/50 transition-colors">クリックで開く →</span>
                                      </div>
                                      <pre className="px-3 py-2 text-[11px] font-mono text-black/70 bg-[#f8f8f8] overflow-hidden" style={{ maxHeight: 72, WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)" }}>
                                        {b.code}
                                      </pre>
                                    </button>
                                  ))}
                                </>
                              ) : (
                                <div className="select-text min-w-0 w-full">
                                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{preprocessAIContent(msg.content)}</ReactMarkdown>
                                </div>
                              )}
                              <div className="flex items-center gap-3 mt-0.5">
                                <button onClick={() => handleCopyMsg(msg.content, msg.id)} className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors">
                                  {copiedMsgId === msg.id ? <><Check className="w-3 h-3 text-green-600" /><span className="text-green-600">コピー済み</span></> : <><Copy className="w-3 h-3" />コピー</>}
                                </button>
                                <button onClick={() => handleShare(msg.content)} className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors">
                                  <Share2 className="w-3 h-3" />共有
                                </button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}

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
                            {pendingMsg.split("\n").map((line: string, i: number) => <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>)}
                          </div>
                        </div>
                      </motion.div>
                    )}
                    {pendingMsg && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                        <div className="flex items-center gap-1.5 mb-2">
                          <div className="w-4 h-4 rounded overflow-hidden flex-shrink-0 border border-black/8">
                            {selectedModel ? <ModelIcon model={selectedModel} /> : <div className="w-full h-full bg-black/6 flex items-center justify-center"><Code2 className="w-3 h-3 text-black/30" /></div>}
                          </div>
                          <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                        </div>
                        <div className="flex items-center gap-1.5 py-1">
                          {[0, 150, 300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
                <div className="border-t border-black/6 px-4 py-4 bg-white flex-shrink-0">
                  <div className="max-w-3xl mx-auto">
                    {inputBox}
                    <p className="text-center text-xs text-black/20 mt-2 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── 右：開発パネル ── */}
          <AnimatePresence>
            {previewBlocks.length > 0 && (!isMobile || mobileTab === "editor") && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: isMobile ? "100%" : "58%", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", damping: 28, stiffness: 200 }}
                className="flex flex-col h-full border-l border-black/8 bg-[#1e1e1e] overflow-hidden flex-shrink-0"
              >
                <div className="flex items-center gap-0 px-3 py-0 border-b border-white/8 flex-shrink-0 bg-[#252526]">
                  <div className="flex items-center flex-1 min-w-0 overflow-x-auto">
                    {previewBlocks.map((b, i) => (
                      <button key={i} onClick={() => { setActiveBlockIdx(i); setDevTab("code"); }}
                        className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-mono border-r border-white/8 whitespace-nowrap transition-colors flex-shrink-0 ${activeBlockIdx === i ? "bg-[#1e1e1e] text-white border-t-2 border-t-[#007acc]" : "text-white/40 hover:text-white/70 hover:bg-white/5"}`}>
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: LANG_COLORS[b.lang] ?? "#888" }} />
                        {b.lang === "html" || b.lang === "htm" ? "index.html" : b.lang === "css" ? "style.css" : b.lang === "javascript" || b.lang === "js" ? "script.js" : b.lang === "typescript" || b.lang === "ts" ? "index.ts" : b.lang === "python" || b.lang === "py" ? "main.py" : `code.${b.lang}`}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 pl-2 flex-shrink-0">
                    {activeBlock && canPreview(activeBlock.lang) && (
                      <button onClick={() => setDevTab(t => t === "preview" ? "code" : "preview")}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs transition-colors ${devTab === "preview" ? "bg-[#007acc] text-white" : "text-white/50 hover:text-white hover:bg-white/8"}`}>
                        <Monitor className="w-3 h-3" />プレビュー
                      </button>
                    )}
                    {devTab === "preview" && (
                      <button onClick={() => setPreviewKey(k => k + 1)} className="w-7 h-7 flex items-center justify-center rounded-md text-white/40 hover:text-white hover:bg-white/8 transition-colors" title="再読み込み">
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={handleCopy} className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-white/50 hover:text-white hover:bg-white/8 transition-colors">
                      {copied ? <><Check className="w-3 h-3 text-green-400" /><span className="text-green-400">コピー済み</span></> : <><Copy className="w-3 h-3" />コピー</>}
                    </button>
                    <button onClick={() => activeBlock && downloadText(activeBlock.code, activeBlock.lang === "html" ? "index.html" : activeBlock.lang === "python" || activeBlock.lang === "py" ? "main.py" : `code.${activeBlock.lang}`)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs text-white/50 hover:text-white hover:bg-white/8 transition-colors">
                      <Download className="w-3 h-3" />保存
                    </button>
                    <button onClick={() => setPreviewBlocks([])} className="w-7 h-7 flex items-center justify-center rounded-md text-white/30 hover:text-white hover:bg-white/8 transition-colors ml-1">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 min-h-0 overflow-hidden">
                  {activeBlock && (
                    devTab === "preview" && canPreview(activeBlock.lang) ? (
                      <iframe key={previewKey} srcDoc={activeBlock.code} sandbox="allow-scripts allow-same-origin" className="w-full h-full bg-white border-0" title="プレビュー" />
                    ) : (
                      <div className="h-full overflow-auto">
                        <table className="w-full border-collapse text-xs font-mono leading-5 select-text" style={{ fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace" }}>
                          <tbody>
                            {activeBlock.code.split("\n").map((line, i) => (
                              <tr key={i} className="hover:bg-white/[0.03] transition-colors">
                                <td className="pl-4 pr-4 text-right text-white/20 select-none w-10 flex-shrink-0 align-top pt-0.5" style={{ minWidth: 44 }}>{i + 1}</td>
                                <td className="pl-2 pr-6 text-[#d4d4d4] whitespace-pre align-top pt-0.5">{line || " "}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                  )}
                </div>
                <div className="flex items-center gap-4 px-4 py-1.5 bg-[#007acc] flex-shrink-0">
                  <span className="text-xs text-white/80 font-mono">{activeBlock ? activeBlock.lang.toUpperCase() : ""}</span>
                  <span className="text-xs text-white/60 font-mono">{activeBlock ? `${activeBlock.code.split("\n").length} 行` : ""}</span>
                  <span className="text-xs text-white/60 font-mono ml-auto">SIN JAPAN AI コードエディタ</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
