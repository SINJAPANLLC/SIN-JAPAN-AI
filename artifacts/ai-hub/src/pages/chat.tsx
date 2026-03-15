import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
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
  ChevronDown, X, ArrowUp, Paperclip, Copy, Check
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);
  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 text-xs text-black/30 hover:text-black/60 px-1.5 py-1 rounded-lg hover:bg-black/5 transition-colors"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{copied ? "コピー済み" : "コピー"}</span>
    </button>
  );
}

function CodeBlock({ language, value }: { language: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [value]);
  return (
    <div className="my-3 rounded-xl overflow-hidden border border-black/10">
      <div className="flex items-center justify-between px-4 py-2 bg-black/5 border-b border-black/8">
        <span className="text-xs font-mono text-black/40">{language || "code"}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-black/40 hover:text-black/70 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
          {copied ? "コピー済み" : "コピー"}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={oneLight}
        customStyle={{ margin: 0, borderRadius: 0, fontSize: "0.8rem", background: "#fafafa", padding: "1rem" }}
        showLineNumbers={value.split("\n").length > 5}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
}

function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="prose prose-sm max-w-none text-black/85 leading-relaxed select-text
      [&_p]:mb-2 [&_p:last-child]:mb-0
      [&_ul]:my-2 [&_ul]:pl-5 [&_ul]:space-y-1 [&_li]:text-black/80
      [&_ol]:my-2 [&_ol]:pl-5 [&_ol]:space-y-1
      [&_h1]:text-base [&_h1]:font-bold [&_h1]:mt-3 [&_h1]:mb-1
      [&_h2]:text-sm [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1
      [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-2 [&_h3]:mb-1
      [&_strong]:font-semibold [&_strong]:text-black
      [&_em]:italic [&_em]:text-black/70
      [&_blockquote]:border-l-2 [&_blockquote]:border-black/20 [&_blockquote]:pl-3 [&_blockquote]:text-black/50 [&_blockquote]:my-2
      [&_hr]:border-black/10 [&_hr]:my-3
      [&_a]:text-blue-600 [&_a]:underline [&_a]:hover:text-blue-800
      [&_table]:w-full [&_table]:text-xs [&_table]:border-collapse [&_table]:my-2
      [&_th]:border [&_th]:border-black/15 [&_th]:px-2 [&_th]:py-1 [&_th]:bg-black/5 [&_th]:font-semibold [&_th]:text-left
      [&_td]:border [&_td]:border-black/10 [&_td]:px-2 [&_td]:py-1
      [&_code]:bg-black/8 [&_code]:rounded [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_code]:font-mono [&_code]:text-black/80
    ">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }: any) {
            const match = /language-(\w+)/.exec(className || "");
            const isBlock = !props.inline;
            if (isBlock) {
              return (
                <CodeBlock
                  language={match ? match[1] : ""}
                  value={String(children).replace(/\n$/, "")}
                />
              );
            }
            return <code className={className} {...props}>{children}</code>;
          },
          pre({ children }: any) {
            return <>{children}</>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachedFiles(prev => [...prev, ...files]);
    e.target.value = "";
  };

  const removeFile = (idx: number) => setAttachedFiles(prev => prev.filter((_, i) => i !== idx));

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
      setSelectedModelId(availableModels[0].id.toString());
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
    if (inputRef.current) inputRef.current.style.height = "24px";

    try {
      await sendMessageMutation.mutateAsync({
        conversationId: cid,
        data: { content: currentInput },
      });
      queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(cid) });
    } catch {
      setInput(currentInput);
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
    <div className="flex h-screen bg-[#f5f5f3] overflow-hidden select-none">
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
            className={`flex-shrink-0 flex flex-col h-screen bg-[#171717] border-r border-white/5 overflow-hidden ${isMobile ? "fixed left-0 top-0 z-50 w-[260px]" : ""}`}
            style={!isMobile ? { minWidth: 0 } : undefined}
          >
            <div className="flex flex-col flex-1 min-w-[260px] overflow-hidden">
              {/* Top: logo + toggle */}
              <div className="flex items-center justify-between px-3 pt-4 pb-2">
                <Link href="/">
                  <img
                    src={`${import.meta.env.BASE_URL}images/logo-icon.png`}
                    alt="SIN JAPAN AI"
                    className="h-8 w-auto hover:opacity-70 transition-opacity brightness-0 invert"
                  />
                </Link>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg text-white/40 hover:text-white hover:bg-white/8 transition-colors"
                >
                  <Menu className="w-4 h-4" />
                </button>
              </div>

              {/* New chat + Search */}
              <div className="px-2 py-1 space-y-1">
                <button
                  onClick={handleNewChat}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-white/70 hover:text-white hover:bg-white/8 transition-colors font-medium"
                >
                  <PenSquare className="w-4 h-4 flex-shrink-0" />
                  新しいチャット
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/25 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="チャットを検索"
                    value={convSearch}
                    onChange={e => setConvSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-white/6 border-0 outline-none placeholder:text-white/25 text-white focus:bg-white/10 transition-colors"
                  />
                </div>
              </div>

              {/* Nav items */}
              <div className="px-2 pt-3 pb-1">
                <button
                  onClick={toggleMenu}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-white/6 transition-colors mb-0.5"
                >
                  <span className="text-[10px] font-bold text-white/35 uppercase tracking-wider">メニュー</span>
                  <ChevronDown
                    className="w-4 h-4 text-white/35"
                    style={{ transform: menuOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                {menuOpen && NAV_ITEMS.map(item => (
                  <Link key={item.href + item.label} href={item.href}>
                    <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-white/55 hover:text-white hover:bg-white/8 transition-colors">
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
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-white/6 transition-colors mb-0.5 flex-shrink-0"
                >
                  <span className="text-[10px] font-bold text-white/35 uppercase tracking-wider">チャット履歴</span>
                  <ChevronDown
                    className="w-4 h-4 text-white/35"
                    style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                {historyOpen && <div className="flex-1 min-h-0 overflow-y-auto">
                  <div className="space-y-0.5 pr-1">
                    {isLoadingConvos ? (
                      <div className="px-3 py-2 text-xs text-white/30">読み込み中...</div>
                    ) : filteredConvos?.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-white/30">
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
                                ? "bg-white/12 text-white font-medium"
                                : "text-white/50 hover:text-white hover:bg-white/6"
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
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-white/8 mt-auto">
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-white/8 transition-colors"
                  >
                    <Avatar className="w-7 h-7 border border-white/15">
                      <AvatarImage src={user?.avatarUrl || undefined} />
                      <AvatarFallback className="bg-white/15 text-white text-xs font-bold">
                        {user?.name?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-sm font-medium text-white truncate">{user?.name || "ユーザー"}</p>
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
                        className="absolute bottom-full left-0 right-0 mb-1 bg-[#252525] border border-white/10 rounded-xl shadow-xl overflow-hidden z-50"
                      >
                        {wallet && (
                          <div className="px-3 py-2 border-b border-white/8 flex items-center gap-2 text-xs text-white/40">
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
                              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-white/60 hover:text-white hover:bg-white/8 transition-colors"
                            >
                              <item.icon className="w-4 h-4" />
                              {item.label}
                            </button>
                          </Link>
                        ))}
                        <div className="border-t border-white/8" />
                        <button
                          onClick={() => { logout(); setShowUserMenu(false); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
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
      <div className="flex-1 flex flex-col min-w-0 bg-white relative rounded-tl-2xl rounded-bl-2xl overflow-hidden shadow-[-4px_0_16px_rgba(0,0,0,0.06)]">

        {/* ── MODEL PICKER (LP スタイル) ── */}
        <AnimatePresence>
          {showModelPanel && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-white z-30 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-3 border-b border-black/6 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <h2 className="font-semibold text-sm text-black">チャットモデルを選択</h2>
                </div>
                <button
                  onClick={() => setShowModelPanel(false)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search bar — LP スタイル */}
              <div className="px-6 py-4 flex-shrink-0">
                <div className="flex items-center gap-3 border border-black/12 rounded-2xl bg-white shadow-sm px-4 py-3 focus-within:border-black/25 focus-within:shadow-md transition-all">
                  <Search className="w-4 h-4 text-black/30 flex-shrink-0" />
                  <input
                    autoFocus
                    value={modelSearch}
                    onChange={e => setModelSearch(e.target.value)}
                    placeholder="モデルを検索..."
                    className="flex-1 text-sm bg-transparent outline-none text-black placeholder:text-black/30"
                  />
                  {modelSearch && (
                    <button onClick={() => setModelSearch("")} className="text-black/25 hover:text-black transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Model grid — LP スタイルアイコン */}
              <div className="flex-1 overflow-y-auto px-6 pb-8">
                {modelSearch.trim() ? (
                  /* 検索結果: フラットグリッド */
                  filteredPickerModels.length === 0 ? (
                    <div className="py-20 text-center text-black/30 flex flex-col items-center">
                      <Search className="w-8 h-8 mb-3 opacity-30" />
                      <p className="text-sm">該当するモデルが見つかりませんでした。</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-x-4 gap-y-6 pt-2">
                      {filteredPickerModels.map(model => {
                        const isSelected = model.id.toString() === selectedModelId;
                        return (
                          <button
                            key={model.id}
                            onClick={() => { setSelectedModelId(model.id.toString()); setShowModelPanel(false); }}
                            className="flex flex-col items-center gap-1.5 cursor-pointer group"
                          >
                            <div className={`w-[68px] h-[68px] rounded-[16px] overflow-hidden border transition-all duration-200 shadow-sm ${
                              isSelected ? "border-black/40 ring-2 ring-black/20 scale-105" : "border-black/8 group-hover:scale-105"
                            }`}>
                              <ModelIcon model={model} />
                            </div>
                            <span className={`text-[11px] text-center line-clamp-2 leading-tight w-full transition-colors ${
                              isSelected ? "text-black font-semibold" : "text-black/55 group-hover:text-black"
                            }`}>{model.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : (
                  /* 通常表示: 縦スクロールグリッド */
                  <div className="pt-2">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-base font-semibold text-black">チャット</h3>
                      <span className="text-xs text-black/30">{availableModels.length} モデル</span>
                    </div>
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-x-4 gap-y-6">
                      {availableModels.map(model => {
                        const isSelected = model.id.toString() === selectedModelId;
                        return (
                          <button
                            key={model.id}
                            onClick={() => { setSelectedModelId(model.id.toString()); setShowModelPanel(false); }}
                            className="flex flex-col items-center gap-1.5 cursor-pointer group"
                          >
                            <div className={`w-[68px] h-[68px] rounded-[16px] overflow-hidden border bg-white transition-all duration-200 shadow-sm ${
                              isSelected ? "border-black/40 ring-2 ring-black/20 scale-105" : "border-black/8 group-hover:scale-105"
                            }`}>
                              <ModelIcon model={model} />
                            </div>
                            <span className={`text-[11px] text-center line-clamp-2 leading-tight w-full transition-colors ${
                              isSelected ? "text-black font-semibold" : "text-black/55 group-hover:text-black"
                            }`}>{model.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-black/6 bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-black/35 hover:text-black hover:bg-black/5 transition-colors"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}

            {/* Model selector button */}
            {!activeConversationId ? (
              <button
                onClick={() => { setShowModelPanel(true); setModelSearch(""); }}
                className="flex items-center gap-1.5 pl-1 pr-2.5 py-1.5 rounded-lg hover:bg-black/5 transition-colors group"
              >
                <div className="w-5 h-5 rounded-md bg-black flex items-center justify-center mr-0.5">
                  <Bot className="w-3 h-3 text-white" />
                </div>
                <span className="font-semibold text-sm text-black">
                  {currentModel?.name ?? "モデルを選択"}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-colors" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5 px-1">
                <div className="w-5 h-5 rounded-md bg-black flex items-center justify-center">
                  <Bot className="w-3 h-3 text-white" />
                </div>
                <span className="text-sm font-semibold text-black">
                  {activeConversation?.model?.name || "AI アシスタント"}
                </span>
              </div>
            )}
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-1">
            {wallet && (
              <Link href="/credits">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-black/40 hover:text-black hover:bg-black/5 transition-colors">
                  <Zap className="w-3.5 h-3.5" />
                  <span className="font-mono">{wallet.balance.toLocaleString()}</span>
                  <span className="text-black/30">cr</span>
                </button>
              </Link>
            )}
          </div>
        </div>

        {/* Message area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto bg-[#fafafa]">
          {!activeConversationId ? (
            /* ── Welcome screen ── */
            <div className="h-full flex flex-col items-center justify-center px-4 pb-8 bg-[#fafafa]">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mb-8 text-center"
              >
                <div className="w-12 h-12 rounded-2xl bg-black flex items-center justify-center mx-auto mb-4">
                  <Bot className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-black mb-2 break-keep">
                  お手伝いできることはありますか？
                </h1>
                <p className="text-sm text-black/40 break-keep">
                  {currentModel ? `${currentModel.name} と話しています` : "モデルを選んで始めましょう"}
                </p>
              </motion.div>

              {/* Suggestion chips */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.08 }}
                className="flex flex-wrap gap-2 justify-center mb-6 max-w-xl"
              >
                {[
                  "旅行プランを立てて",
                  "コードのレビューをして",
                  "メールの文章を書いて",
                  "アイデアをブレインストームして",
                  "データを分析して",
                  "英語を日本語に翻訳して",
                ].map(chip => (
                  <button
                    key={chip}
                    onClick={() => setInput(chip)}
                    className="px-3 py-1.5 rounded-full border border-black/12 text-sm text-black/60 hover:text-black hover:border-black/25 hover:bg-black/3 transition-all"
                  >
                    {chip}
                  </button>
                ))}
              </motion.div>

              {/* Input */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.14 }}
                className="w-full max-w-2xl"
              >
                <div className="border border-black/15 rounded-2xl bg-white shadow-md focus-within:border-black/30 focus-within:shadow-lg transition-all overflow-hidden">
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
            <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
              {messages?.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                >
                  {/* Avatar */}
                  <div className="flex-shrink-0 mt-1">
                    {msg.role === "user" ? (
                      <Avatar className="w-8 h-8 border border-black/10">
                        <AvatarImage src={user?.avatarUrl || undefined} />
                        <AvatarFallback className="bg-black text-white text-xs font-bold">
                          {user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center">
                        <Bot className="w-4 h-4 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Bubble */}
                  <div className={`flex flex-col gap-1.5 min-w-0 max-w-[80%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-xs font-semibold text-black/60">
                        {msg.role === "user" ? (user?.name || "あなた") : (activeConversation?.model?.name || "AI")}
                      </span>
                      <span className="text-xs text-black/25">
                        {format(new Date(msg.createdAt), "H:mm", { locale: ja })}
                      </span>
                    </div>

                    {msg.role === "user" ? (
                      <div className="bg-black text-white rounded-2xl rounded-tr-md px-4 py-3 text-sm leading-relaxed select-text whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="bg-white border border-black/10 rounded-2xl rounded-tl-md px-4 py-3 shadow-sm w-full">
                        <MarkdownMessage content={msg.content} />
                      </div>
                    )}

                    {msg.role === "assistant" && (
                      <div className="flex items-center gap-0.5 px-1">
                        <CopyButton text={msg.content} />
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {sendMessageMutation.isPending && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-black/60 px-1">
                      {activeConversation?.model?.name || "AI"}
                    </span>
                    <div className="bg-white border border-black/10 rounded-2xl rounded-tl-md px-5 py-4 shadow-sm flex items-center gap-1.5">
                      {[0, 150, 300].map(d => (
                        <div key={d} className="w-2 h-2 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </div>

        {/* Input bar (when in a conversation) */}
        {activeConversationId && (
          <div className="border-t border-black/6 px-4 py-4 bg-white/95 backdrop-blur-sm">
            <div className="max-w-3xl mx-auto">
              <div className="border border-black/12 rounded-2xl bg-white shadow-md focus-within:border-black/25 focus-within:shadow-lg transition-all overflow-hidden">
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
