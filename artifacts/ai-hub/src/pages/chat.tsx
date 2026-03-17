import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import type { Components } from "react-markdown";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListConversations,
  useGetConversation,
  useListMessages,
  useSendMessage,
  useCreateConversation,
  useUpdateConversation,
  useDeleteConversation,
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
  ChevronDown, X, ArrowUp, Paperclip, Copy, Share2, Check,
  MoreHorizontal, Pin, PinOff, Pencil, Trash2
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

function preprocessAIContent(text: string): string {
  const lines = text.split("\n");
  const result: string[] = [];
  let inCodeBlock = false;

  for (const line of lines) {
    const trimmed = line.trimEnd();

    if (trimmed.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      result.push(line);
      continue;
    }
    if (inCodeBlock || trimmed.startsWith("    ") || trimmed.startsWith("\t")) {
      result.push(line);
      continue;
    }

    // 文字ごとに処理し、**bold** の内側では改行しない
    let out = "";
    let i = 0;
    let boldOpen = 0;

    while (i < trimmed.length) {
      if (trimmed[i] === "*" && trimmed[i + 1] === "*") {
        boldOpen++;
        out += "**";
        i += 2;
        continue;
      }
      const ch = trimmed[i];
      if ((ch === "。" || ch === "！" || ch === "？") && boldOpen % 2 === 0) {
        out += ch;
        const next = trimmed[i + 1];
        if (next && !"」』)）".includes(next)) {
          out += "\n\n";
        }
      } else {
        out += ch;
      }
      i++;
    }

    result.push(out);
  }
  return result.join("\n");
}

const mdComponents: Components = {
  p: ({ children }) => <p className="mb-3 last:mb-0 leading-7 text-black/85">{children}</p>,
  h1: ({ children }) => <h1 className="text-lg font-bold mt-6 mb-3 text-black border-b border-black/10 pb-1">{children}</h1>,
  h2: ({ children }) => <h2 className="text-base font-bold mt-5 mb-2 text-black">{children}</h2>,
  h3: ({ children }) => <h3 className="text-sm font-semibold mt-4 mb-1.5 text-black">{children}</h3>,
  ul: ({ children }) => <ul className="mb-3 ml-4 space-y-1 list-disc list-outside">{children}</ul>,
  ol: ({ children }) => <ol className="mb-3 ml-4 space-y-1 list-decimal list-outside">{children}</ol>,
  li: ({ children }) => <li className="leading-7 text-black/85 pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-black">{children}</strong>,
  em: ({ children }) => <em className="italic text-black/80">{children}</em>,
  a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-black underline underline-offset-2 hover:opacity-70 transition-opacity">{children}</a>,
  blockquote: ({ children }) => <blockquote className="border-l-[3px] border-black/20 pl-4 my-3 text-black/60 italic">{children}</blockquote>,
  hr: () => <hr className="my-5 border-black/10" />,
  code: ({ children, className }) => {
    const isBlock = className?.includes("language-");
    if (isBlock) return <code className={className}>{children}</code>;
    return <code className="bg-black/6 text-black/80 px-1.5 py-0.5 rounded text-[0.8em] font-mono">{children}</code>;
  },
  pre: ({ children }) => (
    <pre className="bg-black/5 border border-black/8 rounded-xl p-4 overflow-x-auto my-3 text-xs font-mono leading-6 text-black/80">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto my-3">
      <table className="min-w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-black/5">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 text-left font-semibold text-black border border-black/10 text-xs">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 text-black/80 border border-black/10">{children}</td>,
};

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
  const [menuOpenId, setMenuOpenId] = useState<number | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const updateConvoMutation = useUpdateConversation();
  const deleteConvoMutation = useDeleteConversation();

  const handleRenameStart = (id: number, currentTitle: string) => {
    setRenamingId(id);
    setRenameValue(currentTitle || "");
    setMenuOpenId(null);
  };

  const handleRenameSubmit = async (id: number) => {
    if (!renameValue.trim()) return;
    await updateConvoMutation.mutateAsync({ id, data: { title: renameValue.trim() } });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    setRenamingId(null);
  };

  const handlePin = async (id: number, isPinned: boolean) => {
    await updateConvoMutation.mutateAsync({ id, data: { isPinned: !isPinned } });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    setMenuOpenId(null);
  };

  const handleDelete = async (id: number) => {
    await deleteConvoMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    if (activeConversationId === id) setLocation("/chat");
    setMenuOpenId(null);
  };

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
  ).sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return 0;
  });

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
                        const isMenuOpen = menuOpenId === convo.id;
                        const isRenaming = renamingId === convo.id;
                        return (
                          <div key={convo.id} className="relative group">
                            {isRenaming ? (
                              <form
                                onSubmit={e => { e.preventDefault(); handleRenameSubmit(convo.id); }}
                                className="flex items-center gap-1 px-2 py-1"
                              >
                                <input
                                  autoFocus
                                  value={renameValue}
                                  onChange={e => setRenameValue(e.target.value)}
                                  onKeyDown={e => e.key === "Escape" && setRenamingId(null)}
                                  className="flex-1 min-w-0 text-sm px-2 py-1 rounded-lg border border-black/20 outline-none bg-white text-black"
                                />
                                <button
                                  type="submit"
                                  onMouseDown={e => e.preventDefault()}
                                  className="flex-shrink-0 text-xs px-2 py-1 bg-black text-white rounded-lg whitespace-nowrap"
                                >
                                  保存
                                </button>
                              </form>
                            ) : (
                              <button
                                onClick={() => { setMenuOpenId(null); setLocation(`/chat?id=${convo.id}`); }}
                                className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${
                                  isActive
                                    ? "bg-black/10 text-black font-medium"
                                    : "text-black/55 hover:text-black hover:bg-black/6"
                                }`}
                              >
                                {convo.isPinned && <Pin className="w-3 h-3 flex-shrink-0 text-black" />}
                                <span className="truncate flex-1">{convo.title || "無題のチャット"}</span>
                              </button>
                            )}

                            {/* 3-dot menu button */}
                            {!isRenaming && (
                              <button
                                onClick={e => { e.stopPropagation(); setMenuOpenId(isMenuOpen ? null : convo.id); }}
                                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md transition-colors ${
                                  isMenuOpen
                                    ? "opacity-100 bg-black/10 text-black"
                                    : "opacity-0 group-hover:opacity-100 text-black/40 hover:text-black hover:bg-black/8"
                                }`}
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Dropdown menu */}
                            {isMenuOpen && (
                              <>
                                <div className="fixed inset-0 z-40" onClick={() => setMenuOpenId(null)} />
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  className="absolute right-0 top-full mt-0.5 w-40 bg-white border border-black/10 rounded-xl shadow-lg z-50 overflow-hidden py-1"
                                >
                                  <button
                                    onClick={() => handleRenameStart(convo.id, convo.title || "")}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    名前を変更
                                  </button>
                                  <button
                                    onClick={() => handlePin(convo.id, convo.isPinned)}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"
                                  >
                                    {convo.isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                                    {convo.isPinned ? "ピン留め解除" : "ピン留め"}
                                  </button>
                                  <div className="h-px bg-black/8 mx-2 my-1" />
                                  <button
                                    onClick={() => handleDelete(convo.id)}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    削除
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </div>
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
                      <div className="select-text min-w-0 w-full">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                          {preprocessAIContent(msg.content)}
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
