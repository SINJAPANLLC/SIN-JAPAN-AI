import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListModels,
  useGetCreditWallet,
  useListGenerationJobs,
  useCreateGenerationJob,
  getListGenerationJobsQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare,
  Search, Image, Video, Mic, FileText, Code2,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, X, ArrowUp,
  Download, ZoomIn, User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";

/* ── プロバイダーブランドカラー ── */
const providerBrand: Record<string, { bg: string; label: string }> = {
  openai:      { bg: "#000000", label: "OAI" },
  anthropic:   { bg: "#c96442", label: "ANT" },
  google:      { bg: "#4285f4", label: "G"   },
  deepseek:    { bg: "#4f6ef7", label: "DS"  },
  mistral:     { bg: "#ff7000", label: "MST" },
  xai:         { bg: "#000000", label: "X"   },
  meta:        { bg: "#0866ff", label: "MT"  },
  stability:   { bg: "#7c3aed", label: "SA"  },
  midjourney:  { bg: "#000000", label: "MJ"  },
  replicate:   { bg: "#000000", label: "REP" },
  black_forest_labs: { bg: "#18181b", label: "BFL" },
};

function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = model.provider?.slug ?? "";
  const brand = providerBrand[slug];
  const iconSrc = model.thumbnailUrl ? (model.thumbnailUrl.startsWith("http") ? model.thumbnailUrl : import.meta.env.BASE_URL + model.thumbnailUrl) : null;
  if (iconSrc && !imgFailed) {
    return <img src={iconSrc} alt={model.name} className="w-full h-full object-cover mix-blend-multiply" onError={() => setImgFailed(true)} />;
  }
  if (brand) {
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ background: brand.bg }}>
        <span className="text-white font-bold select-none" style={{ fontSize: brand.label.length > 2 ? "10px" : "13px" }}>{brand.label}</span>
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


export default function ImageGen() {
  const { user, logout, isAuthenticated } = useAuth();

  /* ── State ── */
  const [prompt, setPrompt]               = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [showModelPanel, setShowModelPanel] = useState(false);
  const [modelSearch, setModelSearch]     = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen] = useState(() => { try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen] = useState(() => { try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; } });
  const toggleMenu = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("sb_menu", n ? "1" : "0"); } catch {} return n; });
  const toggleHistory = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("sb_history", n ? "1" : "0"); } catch {} return n; });
  const [showUserMenu, setShowUserMenu]   = useState(false);
  const [histSearch, setHistSearch]       = useState("");
  const [previewJob, setPreviewJob]       = useState<number | null>(null);
  const [isRecording, setIsRecording]     = useState(false);
  const [showWelcome, setShowWelcome]     = useState(true);

  /* ── Refs ── */
  const scrollRef    = useRef<HTMLDivElement>(null);
  const textareaRef  = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const queryClient  = useQueryClient();

  /* ── API ── */
  const { data: models }  = useListModels({ query: { queryKey: ["/api/models", { type: "image" }] } });
  const { data: wallet }  = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: history } = useListGenerationJobs({ type: "image" });
  const generateMutation  = useCreateGenerationJob();

  const imageModels  = models?.filter(m => m.modelType === "image") || [];
  const imageJobs    = history || [];
  const selectedModel = imageModels.find(m => m.id.toString() === selectedModelId);

  const filteredModels = modelSearch.trim()
    ? imageModels.filter(m => m.name.toLowerCase().includes(modelSearch.toLowerCase()))
    : imageModels;

  const filteredHistory = histSearch.trim()
    ? imageJobs.filter(j => j.prompt.toLowerCase().includes(histSearch.toLowerCase()))
    : imageJobs;

  /* 履歴が空ならウェルカム画面に固定 */
  useEffect(() => {
    if (imageJobs.length === 0 && !generateMutation.isPending) setShowWelcome(true);
  }, [imageJobs.length, generateMutation.isPending]);
  const badge = roleBadge(user?.role);
  const isMobile = useIsMobile();

  /* ── Effects ── */
  useEffect(() => {
    if (imageModels.length > 0 && !selectedModelId) {
      setSelectedModelId(imageModels[0].id.toString());
    }
  }, [imageModels.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [imageJobs.length, generateMutation.isPending]);

  /* Auto-poll pending jobs */
  useEffect(() => {
    const hasProcessing = imageJobs.some(j => j.status === "pending" || j.status === "processing");
    if (!hasProcessing) return;
    const t = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
    }, 3000);
    return () => clearInterval(t);
  }, [imageJobs, queryClient]);

  /* ── Handlers ── */
  const handleMicClick = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("このブラウザは音声入力に対応していません。"); return; }
    if (isRecording) { recognitionRef.current?.stop(); return; }
    const rec = new SR();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;
    rec.onstart  = () => setIsRecording(true);
    rec.onend    = () => setIsRecording(false);
    rec.onerror  = () => setIsRecording(false);
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setPrompt(prev => prev ? prev + " " + t : t);
      setTimeout(() => textareaRef.current?.focus(), 50);
    };
    rec.start();
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || !selectedModelId || generateMutation.isPending) return;
    const p = prompt.trim();
    setPrompt("");
    setShowWelcome(false);
    if (textareaRef.current) textareaRef.current.style.height = "24px";
    try {
      await generateMutation.mutateAsync({
        data: {
          type: "image",
          aiModelId: parseInt(selectedModelId, 10),
          prompt: p,
        } as any,
      });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
  };

  /* ── 共通インプットボックス（chat.tsx と同一構造） ── */
  const inputBox = (
    <div className="w-full">
      <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          {/* + ボタン（ファイルアップロード） */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-shrink-0 text-black/25 hover:text-black transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>

          {/* テキストエリア */}
          <textarea
            ref={textareaRef}
            rows={1}
            placeholder="メッセージを入力..."
            value={prompt}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto"
            style={{ height: "24px" }}
          />

          {/* 右ボタン群 */}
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
              onClick={handleSubmit}
              disabled={!prompt.trim() || !selectedModelId || generateMutation.isPending}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                prompt.trim() && selectedModelId
                  ? "bg-black text-white hover:bg-black/80"
                  : "bg-black/8 text-black/25 cursor-not-allowed"
              }`}
            >
              {generateMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <ArrowUp className="w-4 h-4" />
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden select-none">
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" />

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
              {/* ロゴ + トグル */}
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

              {/* 新しい画像 + 検索 */}
              <div className="px-2 py-1 space-y-1">
                <button
                  onClick={() => { setPrompt(""); setShowWelcome(true); setTimeout(() => textareaRef.current?.focus(), 50); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium"
                >
                  <PenSquare className="w-4 h-4 flex-shrink-0" />
                  新しい画像
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="履歴を検索"
                    value={histSearch}
                    onChange={e => setHistSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 border-0 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors"
                  />
                </div>
              </div>

              {/* ナビ */}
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

              {/* 履歴 */}
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button
                  onClick={toggleHistory}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0"
                >
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">画像履歴</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                <div className={`flex-1 min-h-0 overflow-y-auto ${!historyOpen ? 'hidden' : ''}`}>
                  <div className="space-y-0.5 pr-1">
                    {filteredHistory.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-black/30">
                        {histSearch ? "見つかりません" : "まだ画像がありません"}
                      </div>
                    ) : (
                      filteredHistory.map(job => (
                        <button
                          key={job.id}
                          onClick={() => { setShowWelcome(false); setPreviewJob(previewJob === job.id ? null : job.id); }}
                          className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors truncate ${
                            previewJob === job.id
                              ? "bg-black/10 text-black font-medium"
                              : "text-black/55 hover:text-black hover:bg-black/6"
                          }`}
                        >
                          {job.resultUrls?.[0] ? (
                            <img
                              src={job.resultUrls[0]}
                              alt=""
                              className="w-6 h-6 rounded object-cover flex-shrink-0 border border-black/8"
                            />
                          ) : (
                            <Image className="w-3.5 h-3.5 flex-shrink-0 opacity-40" />
                          )}
                          <span className="truncate">{job.prompt}</span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* ユーザープロフィール */}
              <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto">
                <div className="relative">
                  <button
                    onClick={() => setShowUserMenu(!showUserMenu)}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/6 transition-colors"
                  >
                    <Avatar className="w-7 h-7 border border-black/10">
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
                          { href: "/profile", icon: UserIcon,       label: "プロフィール" },
                          { href: "/credits", icon: Zap,            label: "クレジット" },
                          { href: "/plans",   icon: CreditCard,     label: "料金プラン" },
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

        {/* ── モデル選択パネル（全画面、chat.tsx と同一） ── */}
        <AnimatePresence>
          {showModelPanel && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-white z-30 flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-3 border-b border-black/6 flex-shrink-0">
                <h2 className="font-semibold text-sm text-black">画像モデルを選択</h2>
                <button
                  onClick={() => setShowModelPanel(false)}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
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
              <div className="flex-1 overflow-y-auto px-6 pb-8">
                {filteredModels.length === 0 ? (
                  <div className="py-20 text-center text-black/30 flex flex-col items-center">
                    <Search className="w-8 h-8 mb-3 opacity-30" />
                    <p className="text-sm">該当するモデルが見つかりませんでした。</p>
                  </div>
                ) : (
                  <div className="pt-2">
                    {!modelSearch.trim() && (
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-semibold text-black">画像</h3>
                        <span className="text-xs text-black/30">{imageModels.length} モデル</span>
                      </div>
                    )}
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-x-4 gap-y-6">
                      {filteredModels.map(model => {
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

        {/* ── トップバー（chat.tsx と同一） ── */}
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
            <button
              onClick={() => { setShowModelPanel(true); setModelSearch(""); }}
              className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-black/6 transition-colors group"
            >
              <span className="font-semibold text-sm text-black">
                {selectedModel?.name ?? "モデルを選択"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-colors" />
            </button>
          </div>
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

        {/* ── コンテンツ + 入力エリア ── */}
        <div className="flex flex-1 min-h-0">
          {/* メイン会話エリア */}
          <div className="flex-1 flex flex-col min-w-0">
            {showWelcome ? (
              /* ── ウェルカム画面（chat.tsx と同一） ── */
              <div className="flex-1 flex flex-col items-center justify-center px-4">
                <motion.h1
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="text-xl sm:text-3xl font-semibold text-black mb-10 text-center break-keep"
                >
                  どんな画像をつくりますか？
                </motion.h1>
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.1 }}
                  className="w-full max-w-2xl"
                >
                  {inputBox}
                  <p className="text-center text-xs text-black/20 mt-3 break-keep">
                    SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
                  </p>
                </motion.div>
              </div>
            ) : (
              /* ── 会話ビュー（chat.tsx と同一） ── */
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {imageJobs.slice().reverse().map(job => (
                      <motion.div key={job.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                        {/* ユーザーバブル（右） */}
                        <div className="flex gap-3 flex-row-reverse">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0">
                            <AvatarFallback className="bg-black/10 text-black text-xs font-bold">
                              {user?.name?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col gap-1 min-w-0 items-end">
                            <div className="flex items-baseline gap-2 mx-1">
                              <span className="text-xs font-medium text-black/50">あなた</span>
                              <span className="text-xs text-black/25">
                                {format(new Date(job.createdAt), "H:mm", { locale: ja })}
                              </span>
                            </div>
                            <div className="rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed bg-black text-white">
                              {job.prompt}
                            </div>
                          </div>
                        </div>

                        {/* AIバブル（左） */}
                        <div className="flex gap-3">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0">
                            <AvatarFallback className="bg-black/6">
                              <Bot className="w-4 h-4 text-black/40" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col gap-1 min-w-0 items-start">
                            <div className="flex items-baseline gap-2 mx-1">
                              <span className="text-xs font-medium text-black/50">{selectedModel?.name || "AI"}</span>
                            </div>
                            {job.status === "pending" || job.status === "processing" ? (
                              <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">
                                {[0, 150, 300].map(d => (
                                  <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                                ))}
                              </div>
                            ) : job.status === "failed" ? (
                              <div className="bg-red-50 border border-red-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-red-400">
                                生成に失敗しました。
                              </div>
                            ) : job.resultUrls?.[0] ? (
                              (job.resultUrls[0].startsWith("http") || job.resultUrls[0].startsWith("data:image")) ? (
                                <div className="space-y-2">
                                  <div
                                    className="relative group cursor-pointer rounded-2xl overflow-hidden border border-black/8 inline-block"
                                    onClick={() => setPreviewJob(previewJob === job.id ? null : job.id)}
                                  >
                                    <img
                                      src={job.resultUrls[0]}
                                      alt={job.prompt}
                                      className="max-w-[300px] max-h-[300px] object-cover block"
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                      <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 text-xs text-black/30 px-1">
                                    <a
                                      href={job.resultUrls[0]}
                                      download
                                      className="flex items-center gap-1 hover:text-black/60 transition-colors"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <Download className="w-3 h-3" /> 保存
                                    </a>
                                  </div>
                                </div>
                              ) : (
                                <div className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm bg-black/5 border border-black/8 text-black/80 whitespace-pre-wrap leading-relaxed max-w-[80vw]">
                                  {job.resultUrls[0]}
                                </div>
                              )
                            ) : null}
                          </div>
                        </div>
                      </motion.div>
                    ))}

                    {generateMutation.isPending && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                        <div className="flex gap-3 flex-row-reverse">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0">
                            <AvatarFallback className="bg-black/10 text-black text-xs font-bold">
                              {user?.name?.charAt(0) || "U"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed bg-black text-white opacity-60">
                            生成中...
                          </div>
                        </div>
                        <div className="flex gap-3">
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
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* 入力バー（会話時、chat.tsx と同一） */}
                <div className="border-t border-black/6 px-4 py-4 bg-white">
                  <div className="max-w-3xl mx-auto">
                    {inputBox}
                    <p className="text-center text-xs text-black/20 mt-2 break-keep">
                      SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── 右パネル：プレビュー（サイドに表示） ── */}
          <AnimatePresence>
            {previewJob && imageJobs.find(j => j.id === previewJob)?.resultUrls?.[0] && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 320, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="border-l border-black/6 flex flex-col flex-shrink-0 overflow-hidden bg-white"
              >
                {(() => {
                  const job = imageJobs.find(j => j.id === previewJob)!;
                  return (
                    <>
                      <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
                        <span className="text-xs font-medium text-black/50">プレビュー</span>
                        <button
                          onClick={() => setPreviewJob(null)}
                          className="w-6 h-6 rounded-md flex items-center justify-center text-black/30 hover:text-black hover:bg-black/5 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                        {(job.resultUrls![0].startsWith("http") || job.resultUrls![0].startsWith("data:image")) ? (
                          <>
                            <img
                              src={job.resultUrls![0]}
                              alt={job.prompt}
                              className="w-full rounded-xl border border-black/8 object-cover"
                            />
                            <div className="space-y-2">
                              <p className="text-xs text-black/50 leading-relaxed">{job.prompt}</p>
                              <div className="text-xs text-black/30">
                                {format(new Date(job.createdAt), "M月d日 HH:mm", { locale: ja })}
                              </div>
                              <a
                                href={job.resultUrls![0]}
                                download
                                className="flex items-center justify-center gap-1.5 w-full text-xs bg-black text-white py-2 rounded-lg hover:bg-black/80 transition-colors"
                              >
                                <Download className="w-3.5 h-3.5" /> ダウンロード
                              </a>
                            </div>
                          </>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-xs font-medium text-black/50">{job.prompt}</p>
                            <div className="text-xs text-black/30 mb-2">
                              {format(new Date(job.createdAt), "M月d日 HH:mm", { locale: ja })}
                            </div>
                            <div className="text-sm text-black/80 whitespace-pre-wrap leading-relaxed bg-black/5 rounded-xl p-3">
                              {job.resultUrls![0]}
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  );
                })()}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
