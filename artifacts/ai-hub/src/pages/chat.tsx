import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListConversations,
  useGetConversation,
  useListMessages,
  useSendMessage,
  useCreateConversation,
  useListModels,
  useGetCreditWallet,
  getListMessagesQueryKey,
  getListConversationsQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Bot, Plus, MessageSquare, Loader2, PenSquare,
  Search, Image, Video, Mic, FileText, Code2,
  User as UserIcon, Zap,
  LayoutDashboard, LogOut, CreditCard, Settings, HelpCircle, Menu,
  ChevronDown, X, ArrowUp, Paperclip, Copy, Share2, Check
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";
import { ModelPickerPanel, ModelSelectorButton } from "@/components/model-picker-panel";

const providerBrand: Record<string, { bg: string; label: string }> = {
  "openai":           { bg: "#000000", label: "OAI" },
  "anthropic":        { bg: "#c96442", label: "ANT" },
  "google":           { bg: "#4285f4", label: "G"   },
  "deepseek":         { bg: "#4f6ef7", label: "DS"  },
  "mistral":          { bg: "#ff7000", label: "MST" },
  "xai":              { bg: "#000000", label: "X"   },
  "meta":             { bg: "#0866ff", label: "MT"  },
  "microsoft":        { bg: "#00a4ef", label: "MSF" },
  "github":           { bg: "#24292e", label: "GH"  },
  "perplexity":       { bg: "#20808d", label: "PPX" },
  "cohere":           { bg: "#1a7f3c", label: "CO"  },
  "alibaba":          { bg: "#ff6a00", label: "QB"  },
};

function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = model.provider?.slug ?? "";
  const brand = providerBrand[slug];
  const iconSrc = model.thumbnailUrl ? (model.thumbnailUrl.startsWith("http") ? model.thumbnailUrl : import.meta.env.BASE_URL + model.thumbnailUrl) : null;
  if (iconSrc && !imgFailed) {
    return (
      <img src={iconSrc} alt={model.name}
        className="w-full h-full object-cover mix-blend-multiply"
        onError={() => setImgFailed(true)} />
    );
  }
  if (brand) {
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ background: brand.bg }}>
        <span className="text-white font-bold select-none"
          style={{ fontSize: brand.label.length > 2 ? "10px" : "13px" }}>{brand.label}</span>
      </div>
    );
  }
  const initial = model.name.replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-black/6">
      <span className="text-sm font-bold text-black/40 select-none">{initial}</span>
    </div>
  );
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

function roleBadge(role?: string) {
  if (role === "admin") return { label: "管理者", cls: "bg-black text-white" };
  if (role === "pro")   return { label: "Pro",    cls: "bg-black/10 text-black" };
  return { label: "無料", cls: "bg-black/8 text-black/50" };
}

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function Chat() {
  const { user, logout, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const conversationIdParam = params.get("id");
  const activeConversationId = conversationIdParam ? parseInt(conversationIdParam, 10) : null;
  const requestedModelId = params.get("model");

  const [input, setInput] = useState("");
  const [convSearch, setConvSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen] = useState(() => { try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen] = useState(() => { try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; } });
  const toggleMenu = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("sb_menu", n ? "1" : "0"); } catch {} return n; });
  const toggleHistory = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("sb_history", n ? "1" : "0"); } catch {} return n; });
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showModelPanel, setShowModelPanel] = useState(false);
  const [modelSearch, setModelSearch] = useState("");
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pendingUserMsg, setPendingUserMsg] = useState<string | null>(null);

  const handleCopy = (content: string, id: number) => {
    navigator.clipboard.writeText(content).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleShare = (content: string) => {
    if (navigator.share) {
      navigator.share({ text: content }).catch(() => {});
    } else {
      navigator.clipboard.writeText(content);
    }
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const dragCounterRef = useRef(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachedFiles(prev => [...prev, ...files]);
    e.target.value = "";
  };

  const removeFile = (idx: number) => setAttachedFiles(prev => prev.filter((_, i) => i !== idx));

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    dragCounterRef.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) setIsDragging(false);
  };
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    setIsDragging(false);
    dragCounterRef.current = 0;
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) setAttachedFiles(prev => [...prev, ...files]);
  };
  const dropHandlers = { onDragEnter: handleDragEnter, onDragLeave: handleDragLeave, onDragOver: handleDragOver, onDrop: handleDrop };

  const handleMicClick = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      alert("このブラウザは音声入力に対応していません。");
      return;
    }
    if (isRecording) {
      recognitionRef.current?.stop();
      return;
    }
    const rec = new SR();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    rec.onstart = () => setIsRecording(true);
    rec.onend = () => setIsRecording(false);
    rec.onerror = () => setIsRecording(false);
    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setInput(prev => prev ? prev + " " + transcript : transcript);
      setTimeout(() => inputRef.current?.focus(), 50);
    };
    rec.start();
  };
  const queryClient = useQueryClient();

  const { data: conversations, isLoading: isLoadingConvos } = useListConversations();
  const { data: activeConversation } = useGetConversation(
    activeConversationId as number,
    { query: { enabled: !!activeConversationId } }
  );
  const { data: messages, isLoading: isLoadingMessages } = useListMessages(
    activeConversationId as number,
    { query: { enabled: !!activeConversationId } }
  );
  const { data: allModels } = useListModels({ query: { queryKey: ["/api/models"] } });
  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });

  const availableModels = allModels?.filter(m => m.modelType === "text" || m.modelType === "agent") || [];

  const filteredPickerModels = availableModels.filter(m =>
    !modelSearch.trim() ||
    m.name.toLowerCase().includes(modelSearch.toLowerCase()) ||
    (m as any).provider?.name?.toLowerCase().includes(modelSearch.toLowerCase())
  );

  const [selectedModelId, setSelectedModelId] = useState<string>("");

  useEffect(() => {
    if (activeConversation?.aiModelId) {
      setSelectedModelId(activeConversation.aiModelId.toString());
    } else if (requestedModelId) {
      setSelectedModelId(requestedModelId);
    } else if (availableModels.length > 0 && !selectedModelId) {
      const gpt4o = availableModels.find(m => m.name === "GPT-4o") ?? availableModels[0];
      setSelectedModelId(gpt4o.id.toString());
    }
  }, [activeConversation, availableModels, requestedModelId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const createConvoMutation = useCreateConversation();
  const sendMessageMutation = useSendMessage();

  const handleNewChat = () => {
    setLocation("/chat");
    setInput("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || sendMessageMutation.isPending) return;

    let cid = activeConversationId;

    if (!cid) {
      if (!selectedModelId) return;
      const convo = await createConvoMutation.mutateAsync({
        data: {
          type: "model",
          aiModelId: parseInt(selectedModelId, 10),
          title: input.slice(0, 40),
        },
      });
      cid = convo.id;
      setLocation(`/chat?id=${convo.id}`);
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    }

    const currentInput = input;
    setInput("");
    setPendingUserMsg(currentInput);
    if (inputRef.current) {
      inputRef.current.style.height = "24px";
    }

    try {
      await sendMessageMutation.mutateAsync({
        conversationId: cid,
        data: { content: currentInput },
      });
      queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(cid) });
    } catch {
      setInput(currentInput);
    } finally {
      setPendingUserMsg(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const currentModel = availableModels.find(m => m.id.toString() === selectedModelId);
  const badge = roleBadge(user?.role);
  const isMobile = useIsMobile();

  const filteredConvos = conversations?.filter(c =>
    !convSearch.trim() ||
    c.title?.toLowerCase().includes(convSearch.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden select-none">
      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} />

      {/* ── SIDEBAR ── */}
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={isMobile ? { x: -260 } : { width: 0 }}
            animate={isMobile ? { x: 0 } : { width: 260 }}
            exit={isMobile ? { x: -260 } : { width: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className={`flex-shrink-0 flex flex-col h-screen bg-[#f9f9f9] border-r border-black/6 overflow-hidden ${isMobile ? "fixed left-0 top-0 z-50 w-[260px]" : ""}`}
            style={!isMobile ? { minWidth: 0 } : undefined}
          >
            <div className="flex flex-col flex-1 min-w-[260px] overflow-hidden">
              {/* Top: logo + toggle */}
              <div className="flex items-center justify-between px-3 pt-4 pb-2">
                <Link href="/">
                  <img
                    src={`${import.meta.env.BASE_URL}images/logo-icon.png`}
                    alt="SIN JAPAN AI"
                    className="h-8 w-auto hover:opacity-70 transition-opacity mix-blend-multiply"
                  />
                </Link>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>

              {/* New chat + Search */}
              <div className="px-2 py-1 space-y-1">
                <button
                  onClick={handleNewChat}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium"
                >
                  <PenSquare className="w-4 h-4 flex-shrink-0" />
                  新しいチャット
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="チャットを検索"
                    value={convSearch}
                    onChange={e => setConvSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 border-0 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors"
                  />
                </div>
              </div>

              {/* Nav items */}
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
                  <Link key={item.href + item.label} href={item.href}>
                    <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-black/60 hover:text-black hover:bg-black/6 transition-colors">
                      <item.icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </button>
                  </Link>
                ))}
              </div>

              {/* Conversations */}
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button
                  onClick={toggleHistory}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0"
                >
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">チャット履歴</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                {historyOpen && <div className="flex-1 min-h-0 overflow-y-auto">
                  <div className="space-y-0.5 pr-1">
                    {isLoadingConvos ? (
                      <div className="px-3 py-2 text-xs text-black/30">読み込み中...</div>
                    ) : filteredConvos?.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-black/30">
                        {convSearch ? "見つかりません" : "チャット履歴はまだありません"}
                      </div>
                    ) : (
                      filteredConvos?.map(convo => {
                        const isActive = convo.id === activeConversationId;
                        return (
                          <button
                            key={convo.id}
                            onClick={() => setLocation(`/chat?id=${convo.id}`)}
                            className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors truncate ${
                              isActive
                                ? "bg-black/10 text-black font-medium"
                                : "text-black/55 hover:text-black hover:bg-black/6"
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                            <span className="truncate">{convo.title || "無題のチャット"}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>}
              </div>

              {/* User profile */}
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto">
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/6 transition-colors"
                  >
                    <Avatar className="w-7 h-7 border border-black/10">
                      <AvatarImage src={user?.avatarUrl || undefined} />
                      <AvatarFallback className="bg-black/10 text-black text-xs font-bold">
                        {user?.name?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-medium text-black truncate">{user?.name || "ユーザー"}</p>
                    </div>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </button>

                  <AnimatePresence>
                    {showUserMenu && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="absolute bottom-full left-0 right-0 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50"
                      >
                        {wallet && (
                          <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50">
                            <Zap className="w-3.5 h-3.5" />
                            <span>{wallet.balance.toLocaleString()} クレジット</span>
                          </div>
                        )}
                        {[
                          { href: "/profile",  icon: UserIcon,        label: "プロフィール" },
                          { href: "/credits",  icon: Zap,             label: "クレジット" },
                          { href: "/plans",    icon: CreditCard,      label: "料金プラン" },
                          { href: "/settings", icon: Settings, label: "設定" },
                          { href: "/help",     icon: HelpCircle,  label: "ヘルプ" },
                          ...(user?.role === "admin" ? [{ href: "/admin", icon: LayoutDashboard, label: "管理ダッシュボード" }] : []),
                        ].map(item => (
                          <Link key={item.href} href={item.href}>
                            <button
                              onClick={() => setShowUserMenu(false)}
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"
                            >
                              <item.icon className="w-4 h-4" />
                              {item.label}
                            </button>
                          </Link>
                        ))}
                        <div className="border-t border-black/6" />
                        <button
                          onClick={() => { logout(); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          ログアウト
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── MAIN AREA ── */}
      <div className="flex-1 flex flex-col min-w-0 bg-white relative">

        <AnimatePresence>
          {showModelPanel && (
            <ModelPickerPanel
              models={availableModels}
              selectedModelId={selectedModelId}
              onSelect={setSelectedModelId}
              onClose={() => setShowModelPanel(false)}
              title="チャットモデルを選択"
            />
          )}
        </AnimatePresence>

        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}

            {!activeConversationId ? (
              <ModelSelectorButton
                model={currentModel}
                onClick={() => { setShowModelPanel(true); setModelSearch(""); }}
                placeholder="モデルを選択"
              />
            ) : (
              <div className="flex items-center gap-1.5 px-1 text-sm font-semibold text-black">
                {activeConversation?.model?.name || "AI アシスタント"}
              </div>
            )}
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-1">
            {wallet && (
              <Link href="/credits">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors">
                  <Zap className="w-3.5 h-3.5" />
                  <span className="font-mono">{wallet.balance.toLocaleString()}</span>
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* Message area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          {!activeConversationId ? (
            /* ── Welcome screen ── */
            <div className="h-full flex flex-col items-center justify-center px-4">
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="text-xl sm:text-3xl font-semibold text-black mb-10 text-center break-keep"
              >
                お手伝いできることはありますか？
              </motion.h1>

              {/* Input */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="w-full max-w-2xl"
              >
                <div
                  {...dropHandlers}
                  className={`border rounded-2xl bg-white shadow-sm transition-all overflow-hidden ${
                    isDragging
                      ? "border-black/40 shadow-md ring-2 ring-black/10"
                      : "border-black/12 focus-within:border-black/25 focus-within:shadow-md"
                  }`}
                >
                  {isDragging && (
                    <div className="flex items-center justify-center gap-2 py-3 text-sm text-black/40 border-b border-dashed border-black/15">
                      <Paperclip className="w-4 h-4" />
                      <span>ここにドロップしてファイルを添付</span>
                    </div>
                  )}
                  {/* File chips */}
                  {attachedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 px-4 pt-3 pb-1">
                      {attachedFiles.map((f, i) => (
                        <div key={i} className="flex items-center gap-1.5 bg-black/6 rounded-lg px-2.5 py-1 text-xs text-black/60">
                          <Paperclip className="w-3 h-3 flex-shrink-0" />
                          <span className="max-w-[120px] truncate">{f.name}</span>
                          <button onClick={() => removeFile(i)} className="text-black/30 hover:text-black ml-0.5">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 px-4 py-3">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-shrink-0 text-black/25 hover:text-black transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                    <textarea
                      ref={inputRef}
                      rows={1}
                      value={input}
                      onChange={e => {
                        setInput(e.target.value);
                        e.target.style.height = "auto";
                        e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder="質問してみましょう"
                      disabled={!selectedModelId}
                      className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto"
                      style={{ height: "24px" }}
                    />
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={handleMicClick}
                        className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
                          isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"
                        }`}
                      >
                        <Mic className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleSend()}
                        disabled={!input.trim() || sendMessageMutation.isPending || !selectedModelId}
                        className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                          input.trim() && selectedModelId
                            ? "bg-black text-white hover:bg-black/80"
                            : "bg-black/8 text-black/25 cursor-not-allowed"
                        }`}
                      >
                        {sendMessageMutation.isPending
                          ? <Loader2 className="w-4 h-4 animate-spin" />
                          : <ArrowUp className="w-4 h-4" />
                        }
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-center text-xs text-black/20 mt-3 break-keep">
                  SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
                </p>
              </motion.div>
            </div>
          ) : isLoadingMessages ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 animate-spin text-black/20" />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
              {messages?.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`${msg.role === "user" ? "flex justify-end" : "w-full"}`}
                >
                  {msg.role === "user" ? (
                    /* ユーザーメッセージ：右寄せ・吹き出しなし */
                    <div className="flex flex-col items-end gap-1 max-w-[80%]">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                        <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                          <AvatarImage src={user?.avatarUrl || undefined} />
                          <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">
                            {user?.name?.charAt(0) || "U"}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed select-text">
                        {msg.content.split("\n").map((line, i) => (
                          <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* AIメッセージ：バブルなし、フル幅テキスト */
                    <div className="flex flex-col gap-2 w-full">
                      <div className="flex items-center gap-1.5">
                        {activeConversation?.model?.thumbnailUrl && (
                          <img src={`/${activeConversation.model.thumbnailUrl}`} alt="" className="w-4 h-4 rounded object-cover" />
                        )}
                        <span className="text-xs font-medium text-black/40">
                          {activeConversation?.model?.name || "AI"}
                        </span>
                        <span className="text-xs text-black/25">{format(new Date(msg.createdAt), "H:mm", { locale: ja })}</span>
                      </div>
                      <div className="text-sm text-black/85 leading-[1.8] select-text prose prose-sm max-w-none prose-p:my-3 prose-p:leading-[1.8] prose-headings:mt-5 prose-headings:mb-2.5 prose-headings:font-semibold prose-li:my-1 prose-ul:my-3 prose-ol:my-3 prose-code:bg-black/6 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs prose-code:font-mono prose-pre:bg-black/5 prose-pre:rounded-xl prose-pre:p-4 prose-pre:overflow-x-auto prose-blockquote:border-l-2 prose-blockquote:border-black/20 prose-blockquote:pl-4 prose-blockquote:text-black/60 prose-strong:font-semibold prose-strong:text-black prose-a:text-black prose-a:underline prose-hr:border-black/10 prose-table:text-sm prose-hr:my-4">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <button
                          onClick={() => handleCopy(msg.content, msg.id)}
                          className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors"
                        >
                          {copiedId === msg.id
                            ? <><Check className="w-3 h-3 text-green-600" /><span className="text-green-600">コピー済み</span></>
                            : <><Copy className="w-3 h-3" />コピー</>
                          }
                        </button>
                        <button
                          onClick={() => handleShare(msg.content)}
                          className="flex items-center gap-1 text-xs text-black/25 hover:text-black/60 transition-colors"
                        >
                          <Share2 className="w-3 h-3" />共有
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}

              {pendingUserMsg && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-end"
                >
                  <div className="flex flex-col items-end gap-1 max-w-[80%]">
                    <div className="flex items-center gap-1.5">
                      <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                        <AvatarImage src={user?.avatarUrl || undefined} />
                        <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">
                          {user?.name?.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                    </div>
                    <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed">
                      {pendingUserMsg.split("\n").map((line, i) => (
                        <p key={i} className="mb-0.5 last:mb-0">{line || "\u00A0"}</p>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {sendMessageMutation.isPending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
                  <div className="flex items-center gap-1.5 mb-2">
                    {activeConversation?.model?.thumbnailUrl && (
                      <img src={`/${activeConversation.model.thumbnailUrl}`} alt="" className="w-4 h-4 rounded object-cover" />
                    )}
                    <span className="text-xs font-medium text-black/40">{activeConversation?.model?.name || "AI"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 py-1">
                    {[0, 150, 300].map(d => (
                      <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                    ))}
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>

        {/* Input bar (when in a conversation) */}
        {activeConversationId && (
          <div className="border-t border-black/6 px-4 py-4 bg-white">
            <div className="max-w-3xl mx-auto">
              <div
                  {...dropHandlers}
                  className={`border rounded-2xl bg-white transition-all overflow-hidden ${
                    isDragging
                      ? "border-black/40 shadow-md ring-2 ring-black/10"
                      : "border-black/12 focus-within:border-black/25 focus-within:shadow-md"
                  }`}
                >
                  {isDragging && (
                    <div className="flex items-center justify-center gap-2 py-3 text-sm text-black/40 border-b border-dashed border-black/15">
                      <Paperclip className="w-4 h-4" />
                      <span>ここにドロップしてファイルを添付</span>
                    </div>
                  )}
                {/* File chips */}
                {attachedFiles.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 px-4 pt-3 pb-1">
                    {attachedFiles.map((f, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-black/6 rounded-lg px-2.5 py-1 text-xs text-black/60">
                        <Paperclip className="w-3 h-3 flex-shrink-0" />
                        <span className="max-w-[120px] truncate">{f.name}</span>
                        <button onClick={() => removeFile(i)} className="text-black/30 hover:text-black ml-0.5">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2 px-4 py-3">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-shrink-0 text-black/25 hover:text-black transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={e => {
                      setInput(e.target.value);
                      e.target.style.height = "auto";
                      e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="メッセージを入力..."
                    className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto select-text"
                    style={{ height: "24px" }}
                  />
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={handleMicClick}
                      className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
                        isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleSend()}
                      disabled={!input.trim() || sendMessageMutation.isPending}
                      className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                        input.trim()
                          ? "bg-black text-white hover:bg-black/80"
                          : "bg-black/8 text-black/25 cursor-not-allowed"
                      }`}
                    >
                      {sendMessageMutation.isPending
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <ArrowUp className="w-4 h-4" />
                      }
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-center text-xs text-black/20 mt-2 break-keep">
                SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
