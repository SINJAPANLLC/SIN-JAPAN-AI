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
  Download, ZoomIn, User as UserIcon, MoreHorizontal, Trash2,
  Pin, PinOff, Pencil, Share2, Check,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";
import { ModelPickerPanel, ModelSelectorButton } from "@/components/model-picker-panel";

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
  const [lightboxUrl, setLightboxUrl]     = useState<string | null>(null);
  const [jobMenuId, setJobMenuId]         = useState<number | null>(null);
  const [renamingJobId, setRenamingJobId] = useState<number | null>(null);
  const [renameText, setRenameText]       = useState("");
  const [copiedJobId, setCopiedJobId]     = useState<number | null>(null);
  const [pinnedJobIds, setPinnedJobIds]   = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("pinned_images") || "[]")); } catch { return new Set(); }
  });
  const [customTitles, setCustomTitles]   = useState<Record<number, string>>(() => {
    try { return JSON.parse(localStorage.getItem("image_titles") || "{}"); } catch { return {}; }
  });
  const [isRecording, setIsRecording]     = useState(false);
  const [showWelcome, setShowWelcome]     = useState(true);
  /* 現在のセッションID（chat.tsxのconversationIdに相当） */
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => String(Date.now()));
  const hasSubmittedRef = useRef(false);
  /* チャットモード（true=画像生成 / false=AIテキスト会話） */
  const [isImageMode, setIsImageMode]     = useState(true);
  const [isChatPending, setIsChatPending] = useState(false);
  const [chatMessages, setChatMessages]   = useState<{id: string; role: "user"|"assistant"; content: string; timestamp: number}[]>([]);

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

  /* jobIDからセッションIDを取得するユーティリティ */
  const getJobSession = (jobId: number): string => {
    try { return localStorage.getItem(`imgJob_ses_${jobId}`) || `solo_${jobId}`; } catch { return `solo_${jobId}`; }
  };

  /* 全セッションをグループ化（chat.tsx と同様にアクティブも含めて全件表示） */
  const sidebarSessions = (() => {
    // 全job（currentSessionIdも含む）
    const pastJobs = imageJobs;

    // セッションIDでグループ化
    const sessionMap = new Map<string, typeof imageJobs>();
    for (const job of pastJobs) {
      const sid = getJobSession(job.id);
      if (!sessionMap.has(sid)) sessionMap.set(sid, []);
      sessionMap.get(sid)!.push(job);
    }

    let groups = Array.from(sessionMap.entries()).map(([sid, jobs]) => ({
      sessionId: sid,
      jobs: jobs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    }));

    // 検索フィルタ
    if (histSearch.trim()) {
      groups = groups.filter(g => g.jobs.some(j =>
        (customTitles[j.id] || j.prompt).toLowerCase().includes(histSearch.toLowerCase())
      ));
    }

    // ピン留めを上に、他は新しい順（最新jobのcreatedAtで判定）
    return groups.sort((a, b) => {
      const ap = pinnedJobIds.has(a.jobs[0].id) ? 0 : 1;
      const bp = pinnedJobIds.has(b.jobs[0].id) ? 0 : 1;
      if (ap !== bp) return ap - bp;
      const at = new Date(a.jobs[a.jobs.length - 1].createdAt).getTime();
      const bt = new Date(b.jobs[b.jobs.length - 1].createdAt).getTime();
      return bt - at;
    });
  })();

  /* 現在のセッションのjob */
  const sessionJobs = imageJobs.filter(j => getJobSession(j.id) === currentSessionId);

  /* セッション内のjobがある/送信済み/生成中 → 会話ビュー */
  useEffect(() => {
    if (sessionJobs.length > 0 || generateMutation.isPending || hasSubmittedRef.current) {
      setShowWelcome(false);
    } else {
      setShowWelcome(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionJobs.length, generateMutation.isPending]);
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

  /* セッション切替時にchatMessagesをlocalStorageから読み込む */
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`imgChat_${currentSessionId}`);
      setChatMessages(stored ? JSON.parse(stored) : []);
    } catch { setChatMessages([]); }
  }, [currentSessionId]);

  /* chatMessagesをスクロール末尾に追随 */
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages.length, isChatPending]);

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
    hasSubmittedRef.current = true;
    setShowWelcome(false);
    if (textareaRef.current) textareaRef.current.style.height = "24px";
    try {
      const job = await generateMutation.mutateAsync({
        data: {
          type: "image",
          aiModelId: parseInt(selectedModelId, 10),
          prompt: p,
        } as any,
      }) as any;
      /* jobとセッションIDを紐付けて保存 */
      if (job?.id) {
        try { localStorage.setItem(`imgJob_ses_${job.id}`, currentSessionId); } catch {}
      }
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
    } catch (err) {
      console.error(err);
    }
  };

  /* AIテキストチャット送信 */
  const saveChatMessages = (msgs: typeof chatMessages) => {
    try { localStorage.setItem(`imgChat_${currentSessionId}`, JSON.stringify(msgs)); } catch {}
  };

  const handleChatSubmit = async () => {
    const text = prompt.trim();
    if (!text || isChatPending) return;
    setPrompt("");
    hasSubmittedRef.current = true;
    setShowWelcome(false);
    if (textareaRef.current) textareaRef.current.style.height = "24px";

    const userMsg = { id: crypto.randomUUID(), role: "user" as const, content: text, timestamp: Date.now() };
    const next = [...chatMessages, userMsg];
    setChatMessages(next);
    saveChatMessages(next);
    setIsChatPending(true);

    try {
      const token = localStorage.getItem("token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["authorization"] = `Bearer ${token}`;
      const apiMessages = [
        /* 現セッションの画像生成プロンプトをコンテキストとして付与 */
        ...sessionJobs.slice().reverse().map(j => ({
          role: "user" as const,
          content: `（画像生成: "${j.prompt}"）`,
        })),
        ...next.map(m => ({ role: m.role, content: m.content })),
      ];
      const res = await fetch("/api/generation/ai-chat", {
        method: "POST", headers,
        body: JSON.stringify({ messages: apiMessages }),
      });
      const data = await res.json();
      const aiMsg = { id: crypto.randomUUID(), role: "assistant" as const, content: data.content || "応答を取得できませんでした", timestamp: Date.now() };
      const updated = [...next, aiMsg];
      setChatMessages(updated);
      saveChatMessages(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setIsChatPending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      if (isImageMode) handleSubmit(); else handleChatSubmit();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
  };

  const deleteJob = async (id: number) => {
    setJobMenuId(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["authorization"] = `Bearer ${token}`;
      await fetch(`/api/generation/${id}`, { method: "DELETE", credentials: "include", headers });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
    } catch (err) { console.error(err); }
  };

  const togglePin = (jobId: number) => {
    setPinnedJobIds(prev => {
      const next = new Set(prev);
      next.has(jobId) ? next.delete(jobId) : next.add(jobId);
      try { localStorage.setItem("pinned_images", JSON.stringify([...next])); } catch {}
      return next;
    });
    setJobMenuId(null);
  };

  const startRename = (job: any) => {
    setRenameText(customTitles[job.id] || job.prompt);
    setRenamingJobId(job.id);
    setJobMenuId(null);
  };

  const saveRename = (jobId: number) => {
    if (renameText.trim()) {
      setCustomTitles(prev => {
        const next = { ...prev, [jobId]: renameText.trim() };
        try { localStorage.setItem("image_titles", JSON.stringify(next)); } catch {}
        return next;
      });
    }
    setRenamingJobId(null);
  };

  const shareImage = async (url: string, jobId: number) => {
    try {
      if (navigator.share && url.startsWith("http")) {
        await navigator.share({ url, title: "SIN JAPAN AI 生成画像" });
      } else {
        await navigator.clipboard.writeText(url);
        setCopiedJobId(jobId);
        setTimeout(() => setCopiedJobId(null), 2000);
      }
    } catch {}
  };

  /* ── 共通インプットボックス（chat.tsx と同一構造） ── */
  const canSendImage = isImageMode && !!prompt.trim() && !!selectedModelId && !generateMutation.isPending;
  const canSendChat  = !isImageMode && !!prompt.trim() && !isChatPending;
  const canSend = isImageMode ? canSendImage : canSendChat;

  const inputBox = (
    <div className="w-full">
      {/* モード切替タブ */}
      <div className="flex items-center gap-1 mb-2">
        <button
          onClick={() => setIsImageMode(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            isImageMode ? "bg-black text-white" : "text-black/40 hover:text-black hover:bg-black/6"
          }`}
        >
          <Image className="w-3.5 h-3.5" />
          画像生成
        </button>
        <button
          onClick={() => setIsImageMode(false)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            !isImageMode ? "bg-black text-white" : "text-black/40 hover:text-black hover:bg-black/6"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          AIと話す
        </button>
      </div>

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
            placeholder={isImageMode ? "どんな画像を作りますか？" : "AIに何でも聞いてください..."}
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
              onClick={isImageMode ? handleSubmit : handleChatSubmit}
              disabled={!canSend}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                canSend ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"
              }`}
            >
              {(generateMutation.isPending || isChatPending)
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
    <div className="flex h-screen bg-white overflow-hidden">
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
                  onClick={() => {
                    setPrompt("");
                    hasSubmittedRef.current = false;
                    setShowWelcome(true);
                    setCurrentSessionId(String(Date.now()));
                    setTimeout(() => textareaRef.current?.focus(), 50);
                  }}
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
                  <div className="space-y-0.5 pr-1" onClick={() => setJobMenuId(null)}>
                    {sidebarSessions.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-black/30">
                        {histSearch ? "見つかりません" : "まだ画像がありません"}
                      </div>
                    ) : (
                      sidebarSessions.map(session => {
                        const firstJob = session.jobs[0]; /* 最古 = 最初のプロンプト */
                        const thumbJob = session.jobs.slice().reverse().find(j => j.resultUrls?.[0]);
                        const isMenuOpen = jobMenuId === firstJob.id;
                        const isRenaming = renamingJobId === firstJob.id;
                        const title = customTitles[firstJob.id] || firstJob.prompt;
                        const count = session.jobs.length;
                        const isActive = session.sessionId === currentSessionId;
                        return (
                          <div key={session.sessionId} className="relative group">
                            {isRenaming ? (
                              <form
                                onSubmit={e => { e.preventDefault(); saveRename(firstJob.id); }}
                                className="flex items-center gap-1 px-2 py-1"
                              >
                                <input
                                  autoFocus
                                  value={renameText}
                                  onChange={e => setRenameText(e.target.value)}
                                  onKeyDown={e => e.key === "Escape" && setRenamingJobId(null)}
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
                                onClick={() => {
                                  setJobMenuId(null);
                                  hasSubmittedRef.current = true;
                                  setShowWelcome(false);
                                  setCurrentSessionId(session.sessionId);
                                }}
                                className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors pr-8 ${isActive ? "bg-black/8 text-black" : "text-black/55 hover:text-black hover:bg-black/6"}`}
                              >
                                {pinnedJobIds.has(firstJob.id) && <Pin className="w-3 h-3 flex-shrink-0 text-black" />}
                                {thumbJob?.resultUrls?.[0] ? (
                                  <img src={thumbJob.resultUrls[0]} alt="" className="w-5 h-5 rounded object-cover flex-shrink-0 border border-black/8" />
                                ) : (
                                  <Image className="w-3.5 h-3.5 flex-shrink-0 opacity-40" />
                                )}
                                <span className="truncate flex-1">{title}</span>
                                {count > 1 && (
                                  <span className="flex-shrink-0 text-[10px] bg-black/8 text-black/40 rounded-full px-1.5 py-0.5 mr-1">{count}</span>
                                )}
                              </button>
                            )}

                            {/* 3点ボタン */}
                            {!isRenaming && (
                              <button
                                onClick={e => { e.stopPropagation(); setJobMenuId(isMenuOpen ? null : firstJob.id); }}
                                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md transition-colors ${
                                  isMenuOpen
                                    ? "opacity-100 bg-black/10 text-black"
                                    : "opacity-0 group-hover:opacity-100 text-black/40 hover:text-black hover:bg-black/8"
                                }`}
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* ドロップダウン */}
                            {isMenuOpen && (
                              <>
                                <div className="fixed inset-0 z-40" onClick={() => setJobMenuId(null)} />
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  className="absolute right-0 top-full mt-0.5 w-44 bg-white border border-black/10 rounded-xl shadow-lg z-50 overflow-hidden py-1"
                                >
                                  <button
                                    onClick={() => startRename(firstJob)}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                    名前を変更
                                  </button>
                                  <button
                                    onClick={() => togglePin(firstJob.id)}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors"
                                  >
                                    {pinnedJobIds.has(firstJob.id) ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                                    {pinnedJobIds.has(firstJob.id) ? "ピン留め解除" : "ピン留め"}
                                  </button>
                                  <div className="h-px bg-black/8 mx-2 my-1" />
                                  <button
                                    onClick={async () => {
                                      setJobMenuId(null);
                                      for (const j of session.jobs) await deleteJob(j.id);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    削除{count > 1 ? `（${count}枚）` : ""}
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
            <ModelPickerPanel
              models={imageModels}
              selectedModelId={selectedModelId}
              onSelect={setSelectedModelId}
              onClose={() => setShowModelPanel(false)}
              title="画像モデルを選択"
            />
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
            <ModelSelectorButton
              model={selectedModel}
              onClick={() => { setShowModelPanel(true); setModelSearch(""); }}
              placeholder="モデルを選択"
            />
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
              /* ── 会話ビュー ── */
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {/* 画像ジョブとテキストチャットを時系列で統合表示 */}
                    {[
                      ...sessionJobs.slice().reverse().map(job => ({ type: "job" as const, time: new Date(job.createdAt).getTime(), job })),
                      ...chatMessages.map(m => ({ type: "chat" as const, time: m.timestamp, message: m })),
                    ].sort((a, b) => a.time - b.time).map(item => {
                      if (item.type === "chat") {
                        const m = item.message;
                        return (
                          <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                            {m.role === "user" ? (
                              <div className="flex justify-end">
                                <div className="flex flex-col items-end gap-1 max-w-[80%]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs text-black/25">{format(new Date(m.timestamp), "H:mm", { locale: ja })}</span>
                                    <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                                      <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                                    </Avatar>
                                  </div>
                                  <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed bg-black/8 text-black/80">{m.content}</div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2 w-full">
                                <div className="flex items-center gap-1.5">
                                  <Bot className="w-4 h-4 text-black/30" />
                                  <span className="text-xs font-medium text-black/40">AI アシスタント</span>
                                  <span className="text-xs text-black/25">{format(new Date(m.timestamp), "H:mm", { locale: ja })}</span>
                                </div>
                                <div className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm bg-black/5 border border-black/8 text-black/80 whitespace-pre-wrap leading-relaxed max-w-[80%]">
                                  {m.content}
                                </div>
                              </div>
                            )}
                          </motion.div>
                        );
                      }
                      const job = item.job;
                      return (
                      <motion.div key={job.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                        {/* ユーザーバブル（右） */}
                        <div className="flex justify-end">
                          <div className="flex flex-col items-end gap-1 max-w-[80%]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-black/25">{format(new Date(job.createdAt), "H:mm", { locale: ja })}</span>
                              <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                                <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                              </Avatar>
                            </div>
                            <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed bg-black/8 text-black/80">
                              {job.prompt}
                            </div>
                          </div>
                        </div>

                        {/* AI応答（左） */}
                        <div className="flex flex-col gap-2 w-full">
                          {(() => {
                            const jobModel = job.model ?? selectedModel;
                            const iconSrc = jobModel?.thumbnailUrl
                              ? (jobModel.thumbnailUrl.startsWith("http") ? jobModel.thumbnailUrl : `/${jobModel.thumbnailUrl}`)
                              : null;
                            return (
                              <div className="flex items-center gap-1.5">
                                {iconSrc && <img src={iconSrc} alt="" className="w-4 h-4 rounded object-cover" />}
                                <span className="text-xs font-medium text-black/40">{jobModel?.name || "AI"}</span>
                                <span className="text-xs text-black/25">{format(new Date(job.createdAt), "H:mm", { locale: ja })}</span>
                              </div>
                            );
                          })()}
                          <div className="flex flex-col gap-1 min-w-0 items-start">
                            {job.status === "pending" || job.status === "processing" ? (
                              <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">
                                {[0, 150, 300].map(d => (
                                  <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />
                                ))}
                              </div>
                            ) : job.status === "failed" ? (
                              <div className="py-2 text-sm text-red-400">
                                生成に失敗しました
                              </div>
                            ) : job.resultUrls?.[0] ? (
                              (job.resultUrls[0].startsWith("http") || job.resultUrls[0].startsWith("data:image")) ? (
                                <div className="space-y-2">
                                  <div
                                    className="relative group cursor-pointer rounded-2xl overflow-hidden border border-black/8 inline-block"
                                    onClick={() => setLightboxUrl(job.resultUrls![0])}
                                  >
                                    <img
                                      src={job.resultUrls[0]}
                                      alt={job.prompt}
                                      className="max-w-[320px] max-h-[320px] object-cover block"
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
                                    <button
                                      onClick={e => { e.stopPropagation(); shareImage(job.resultUrls![0], job.id); }}
                                      className="flex items-center gap-1 hover:text-black/60 transition-colors"
                                    >
                                      {copiedJobId === job.id
                                        ? <><Check className="w-3 h-3 text-green-500" /> <span className="text-green-500">コピー済み</span></>
                                        : <><Share2 className="w-3 h-3" /> 共有</>
                                      }
                                    </button>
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
                      );
                    })}

                    {generateMutation.isPending && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                        <div className="flex justify-end">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-black/25">{format(new Date(), "H:mm", { locale: ja })}</span>
                            <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0">
                              <AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                            </Avatar>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 w-full">
                          <div className="flex items-center gap-1.5">
                            {selectedModel?.thumbnailUrl && (
                              <img src={selectedModel.thumbnailUrl.startsWith("http") ? selectedModel.thumbnailUrl : `/${selectedModel.thumbnailUrl}`} alt="" className="w-4 h-4 rounded object-cover" />
                            )}
                            <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                            <span className="text-xs text-black/25">{format(new Date(), "H:mm", { locale: ja })}</span>
                          </div>
                          <div className="flex items-center gap-1.5 py-1">
                            {[0, 150, 300].map(d => (
                              <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />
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

        </div>
      </div>

      {/* ── ライトボックス ── */}
      <AnimatePresence>
        {lightboxUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setLightboxUrl(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl max-h-full"
              onClick={e => e.stopPropagation()}
            >
              <img
                src={lightboxUrl}
                alt=""
                className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
              />
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <a
                  href={lightboxUrl}
                  download
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                  onClick={e => e.stopPropagation()}
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setLightboxUrl(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
