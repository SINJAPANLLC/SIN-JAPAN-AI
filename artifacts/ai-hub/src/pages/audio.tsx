import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListModels, useGetCreditWallet,
  useListGenerationJobs, useCreateGenerationJob,
  getListGenerationJobsQueryKey,
} from "@workspace/api-client-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare, Search,
  Image, Video, Mic,  Code2, LayoutGrid,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, ArrowUp, Download,
  User as UserIcon, Music, Volume2, MoreHorizontal, Trash2, Pin, PinOff, Pencil, Share2, Check,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";
import { ModelPickerPanel, ModelSelectorButton } from "@/components/model-picker-panel";

const providerBrand: Record<string, { bg: string; label: string }> = {
  openai: { bg: "#000", label: "OAI" }, elevenlabs: { bg: "#f97316", label: "EL" },
  google: { bg: "#4285f4", label: "G" }, anthropic: { bg: "#c96442", label: "ANT" },
};
function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const brand = providerBrand[model.provider?.slug ?? ""];
  const rawThumb = model.thumbnailUrl ?? "";
  const iconSrc = rawThumb ? (rawThumb.startsWith("http") ? rawThumb : import.meta.env.BASE_URL + rawThumb.replace(/^\/+/, "")) : null;
  if (iconSrc && !imgFailed) return <img src={iconSrc} alt={model.name} className="w-full h-full object-contain p-1" onError={() => setImgFailed(true)} />;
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
  { label: "アプリ",       icon: LayoutGrid,    href: "/apps" },
];

function speakText(text: string) {
  if (window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP"; u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

type ChatMsg = { role: string; content: string; ts: number; jobId?: number };

export default function AudioGen() {
  const { user, logout, isAuthenticated } = useAuth();
  const [prompt, setPrompt]               = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [showModelPanel, setShowModelPanel]   = useState(false);
  const [modelSearch, setModelSearch]     = useState("");
  const [sidebarOpen, setSidebarOpen]     = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [menuOpen, setMenuOpen]           = useState(() => { try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; } });
  const [historyOpen, setHistoryOpen]     = useState(() => { try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; } });
  const toggleMenu    = () => setMenuOpen(v => { const n = !v; try { localStorage.setItem("sb_menu",    n ? "1" : "0"); } catch {} return n; });
  const toggleHistory = () => setHistoryOpen(v => { const n = !v; try { localStorage.setItem("sb_history", n ? "1" : "0"); } catch {} return n; });
  const [showUserMenu, setShowUserMenu]   = useState(false);
  const [histSearch, setHistSearch]       = useState("");
  const [showWelcome, setShowWelcome]     = useState(true);
  const [isRecording, setIsRecording]     = useState(false);
  const [chatMessages, setChatMessages]   = useState<ChatMsg[]>([]);
  const [isChatPending, setIsChatPending] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => crypto.randomUUID());
  const [jobMenuId, setJobMenuId]         = useState<number | null>(null);
  const [renamingJobId, setRenamingJobId] = useState<number | null>(null);
  const [renameText, setRenameText]       = useState("");
  const [copiedJobId, setCopiedJobId]     = useState<number | null>(null);
  const [pinnedJobIds, setPinnedJobIds]   = useState<Set<number>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem("pinned_audios") || "[]")); } catch { return new Set(); }
  });
  const [customTitles, setCustomTitles]   = useState<Record<number, string>>(() => {
    try { return JSON.parse(localStorage.getItem("audio_titles") || "{}"); } catch { return {}; }
  });
  const scrollRef    = useRef<HTMLDivElement>(null);
  const textareaRef  = useRef<HTMLTextAreaElement>(null);
  const fileRef      = useRef<HTMLInputElement>(null);
  const recRef       = useRef<any>(null);
  const queryClient  = useQueryClient();

  const { data: models }  = useListModels({});
  const { data: wallet }  = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: history } = useListGenerationJobs({ type: "audio" });
  const genMutation       = useCreateGenerationJob();

  const audioModels    = (models ?? []).filter((m: any) => m.modelType === "audio");
  const audioJobs      = (history ?? []) as any[];
  const selectedModel  = audioModels.find((m: any) => m.id.toString() === selectedModelId);
  const filteredModels = modelSearch.trim() ? audioModels.filter((m: any) => m.name.toLowerCase().includes(modelSearch.toLowerCase())) : audioModels;
  const badge = roleBadge(user?.role);
  const isMobile = useIsMobile();

  /* localStorage helpers */
  const getJobSession = (jobId: number): string => {
    try { return localStorage.getItem(`audJob_ses_${jobId}`) || `solo_${jobId}`; } catch { return `solo_${jobId}`; }
  };
  const saveChatMessages = (sid: string, msgs: ChatMsg[]) => {
    try { localStorage.setItem(`audChat_${sid}`, JSON.stringify(msgs)); } catch {}
  };
  const getSessionTitle = (sessionId: string, firstJobId: number, fallback: string): string => {
    if (customTitles[firstJobId]) return customTitles[firstJobId];
    try {
      const msgs: ChatMsg[] = JSON.parse(localStorage.getItem(`audChat_${sessionId}`) || "[]");
      const firstUser = msgs.find(m => m.role === "user");
      if (firstUser?.content) return firstUser.content;
    } catch {}
    return fallback;
  };

  const deleteJob = async (id: number) => {
    setJobMenuId(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const headers: Record<string, string> = {};
      if (token) headers["authorization"] = `Bearer ${token}`;
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      await fetch(`${baseUrl}/api/generation/${id}`, { method: "DELETE", credentials: "include", headers });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "audio" }) });
    } catch (err) { console.error(err); }
  };

  const togglePin = (jobId: number) => {
    setPinnedJobIds(prev => {
      const next = new Set(prev);
      next.has(jobId) ? next.delete(jobId) : next.add(jobId);
      try { localStorage.setItem("pinned_audios", JSON.stringify([...next])); } catch {}
      return next;
    });
    setJobMenuId(null);
  };

  const startRename = (job: any) => {
    setRenameText(getSessionTitle(getJobSession(job.id), job.id, job.prompt));
    setRenamingJobId(job.id);
    setJobMenuId(null);
  };

  const saveRename = (jobId: number) => {
    if (renameText.trim()) {
      setCustomTitles(prev => {
        const next = { ...prev, [jobId]: renameText.trim() };
        try { localStorage.setItem("audio_titles", JSON.stringify(next)); } catch {}
        return next;
      });
    }
    setRenamingJobId(null);
  };

  const shareMedia = async (url: string, jobId: number) => {
    try {
      if (navigator.share && url.startsWith("http")) {
        await navigator.share({ url, title: "SIN JAPAN AI 生成音声" });
      } else {
        await navigator.clipboard.writeText(url);
        setCopiedJobId(jobId);
        setTimeout(() => setCopiedJobId(null), 2000);
      }
    } catch {}
  };

  /* 現在セッションのジョブ */
  const currentJobs = audioJobs.filter((j: any) => getJobSession(j.id) === currentSessionId);

  /* セッショングループ（サイドバー用） */
  const sidebarSessions = (() => {
    const sessionMap = new Map<string, any[]>();
    for (const job of audioJobs) {
      const sid = getJobSession(job.id);
      if (!sessionMap.has(sid)) sessionMap.set(sid, []);
      sessionMap.get(sid)!.push(job);
    }
    let groups = Array.from(sessionMap.entries()).map(([sid, jobs]) => ({
      sessionId: sid,
      jobs: jobs.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    }));
    if (histSearch.trim()) {
      groups = groups.filter(g => {
        const fj = g.jobs[0];
        const title = getSessionTitle(g.sessionId, fj.id, fj.prompt);
        return title.toLowerCase().includes(histSearch.toLowerCase());
      });
    }
    return groups.sort((a, b) => {
      const at = new Date(a.jobs[a.jobs.length - 1].createdAt).getTime();
      const bt = new Date(b.jobs[b.jobs.length - 1].createdAt).getTime();
      return bt - at;
    });
  })();

  useEffect(() => { if (audioModels.length > 0 && !selectedModelId) setSelectedModelId(audioModels[0].id.toString()); }, [audioModels.length]);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [chatMessages.length, currentJobs.length]);
  useEffect(() => {
    const busy = audioJobs.some((j: any) => j.status === "pending" || j.status === "processing");
    if (!busy) return;
    const t = setInterval(() => queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "audio" }) }), 3000);
    return () => clearInterval(t);
  }, [audioJobs, queryClient]);

  const startNewSession = () => {
    const newId = crypto.randomUUID();
    setCurrentSessionId(newId);
    setChatMessages([]);
    setPrompt("");
    setShowWelcome(true);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const loadSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
    try {
      const msgs: ChatMsg[] = JSON.parse(localStorage.getItem(`audChat_${sessionId}`) || "[]");
      setChatMessages(msgs);
    } catch { setChatMessages([]); }
    setShowWelcome(false);
    if (isMobile) setSidebarOpen(false);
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
    if (!prompt.trim() || !selectedModelId || isChatPending || genMutation.isPending) return;
    const userText = prompt.trim();
    setPrompt("");
    setShowWelcome(false);
    if (textareaRef.current) textareaRef.current.style.height = "24px";

    const newMsg: ChatMsg = { role: "user", content: userText, ts: Date.now() };
    const nextMsgs = [...chatMessages, newMsg];
    setChatMessages(nextMsgs);
    saveChatMessages(currentSessionId, nextMsgs);

    setIsChatPending(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const token = (() => { try { return localStorage.getItem("token"); } catch { return null; } })();
      const res = await fetch(`${baseUrl}/api/generation/ai-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: nextMsgs.map(m => ({ role: m.role, content: m.content })), type: "audio" }),
      });
      const data = await res.json();
      const aiMsg: ChatMsg = { role: "assistant", content: data.content || "", ts: Date.now() };
      const withAi = [...nextMsgs, aiMsg];
      setChatMessages(withAi);
      saveChatMessages(currentSessionId, withAi);

      if (data.imagePrompt) {
        const jobData: any = await genMutation.mutateAsync({ data: { type: "audio", aiModelId: parseInt(selectedModelId, 10), prompt: data.imagePrompt } as any });
        if (jobData?.id) {
          try { localStorage.setItem(`audJob_ses_${jobData.id}`, currentSessionId); } catch {}
          const withJobId = withAi.map((m, idx) => idx === withAi.length - 1 ? { ...m, jobId: jobData.id } : m);
          setChatMessages(withJobId);
          saveChatMessages(currentSessionId, withJobId);
        }
        queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "audio" }) });
      }
    } catch (e) {
      console.error(e);
      const errMsg: ChatMsg = { role: "assistant", content: "エラーが発生しました。もう一度お試しください。", ts: Date.now() };
      const withErr = [...nextMsgs, errMsg];
      setChatMessages(withErr);
      saveChatMessages(currentSessionId, withErr);
    } finally {
      setIsChatPending(false);
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const onTxa = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setPrompt(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; };

  const inputBox = (
    <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => fileRef.current?.click()} className="flex-shrink-0 text-black/25 hover:text-black transition-colors"><Plus className="w-5 h-5" /></button>
        <textarea ref={textareaRef} rows={1} placeholder="どんな音声をつくりたいか教えてください..." value={prompt} onChange={onTxa} onKeyDown={onKey}
          className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto" style={{ height: "24px" }} />
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={handleMic} className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"}`}><Mic className="w-4 h-4" /></button>
          <button onClick={handleSubmit} disabled={!prompt.trim() || !selectedModelId || isChatPending || genMutation.isPending}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${prompt.trim() && selectedModelId ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"}`}>
            {(isChatPending || genMutation.isPending) ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <input ref={fileRef} type="file" accept="audio/*" className="hidden" />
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
                <button onClick={startNewSession}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium">
                  <PenSquare className="w-4 h-4" />新しい音声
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
                    <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${item.href === "/audio" ? "text-black bg-black/6 font-medium" : "text-black/60 hover:text-black hover:bg-black/6"}`}>
                      <item.icon className="w-4 h-4" />{item.label}
                    </button>
                  </Link>
                ))}
              </div>
              <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                <button onClick={toggleHistory} className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 transition-colors mb-0.5 flex-shrink-0">
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">音声履歴</span>
                  <ChevronDown className="w-4 h-4 text-black/50" style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }} />
                </button>
                <div className={`flex-1 min-h-0 overflow-y-auto ${!historyOpen ? "hidden" : ""}`}>
                  <div className="space-y-0.5 pr-1" onClick={() => setJobMenuId(null)}>
                  {sidebarSessions.length === 0
                    ? <p className="px-3 py-2 text-xs text-black/30">{histSearch ? "見つかりません" : "まだ音声がありません"}</p>
                    : sidebarSessions.map(session => {
                        const firstJob = session.jobs[0];
                        const title = getSessionTitle(session.sessionId, firstJob.id, firstJob.prompt);
                        const isActive = session.sessionId === currentSessionId;
                        const isMenuOpen = jobMenuId === firstJob.id;
                        const isRenaming = renamingJobId === firstJob.id;
                        const count = session.jobs.length;
                        return (
                          <div key={session.sessionId} className="relative group">
                            {isRenaming ? (
                              <form onSubmit={e => { e.preventDefault(); saveRename(firstJob.id); }} className="flex items-center gap-1 px-2 py-1">
                                <input autoFocus value={renameText} onChange={e => setRenameText(e.target.value)} onKeyDown={e => e.key === "Escape" && setRenamingJobId(null)}
                                  className="flex-1 min-w-0 text-sm px-2 py-1 rounded-lg border border-black/20 outline-none bg-white text-black" />
                                <button type="submit" onMouseDown={e => e.preventDefault()} className="flex-shrink-0 text-xs px-2 py-1 bg-black text-white rounded-lg whitespace-nowrap">保存</button>
                              </form>
                            ) : (
                              <button onClick={() => { setJobMenuId(null); loadSession(session.sessionId); }}
                                className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors pr-8 ${isActive ? "text-black bg-black/8 font-medium" : "text-black/55 hover:text-black hover:bg-black/6"}`}>
                                {pinnedJobIds.has(firstJob.id) && <Pin className="w-3 h-3 flex-shrink-0 text-black" />}
                                <Music className="w-3.5 h-3.5 flex-shrink-0 opacity-40" />
                                <span className="truncate flex-1">{title}</span>
                                {count > 1 && <span className="flex-shrink-0 text-[10px] bg-black/8 text-black/40 rounded-full px-1.5 py-0.5 mr-1">{count}</span>}
                              </button>
                            )}
                            {!isRenaming && (
                              <button onClick={e => { e.stopPropagation(); setJobMenuId(isMenuOpen ? null : firstJob.id); }}
                                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md transition-colors ${isMenuOpen ? "opacity-100 bg-black/10 text-black" : "opacity-0 group-hover:opacity-100 text-black/40 hover:text-black hover:bg-black/8"}`}>
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {isMenuOpen && (
                              <>
                                <div className="fixed inset-0 z-40" onClick={() => setJobMenuId(null)} />
                                <motion.div initial={{ opacity: 0, scale: 0.95, y: -4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                                  className="absolute right-0 top-full mt-0.5 w-44 bg-white border border-black/10 rounded-xl shadow-lg z-50 overflow-hidden py-1">
                                  <button onClick={() => startRename(firstJob)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                    <Pencil className="w-3.5 h-3.5" />名前を変更
                                  </button>
                                  <button onClick={() => togglePin(firstJob.id)} className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-black/70 hover:text-black hover:bg-black/5 transition-colors">
                                    {pinnedJobIds.has(firstJob.id) ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                                    {pinnedJobIds.has(firstJob.id) ? "ピン留め解除" : "ピン留め"}
                                  </button>
                                  <div className="h-px bg-black/8 mx-2 my-1" />
                                  <button onClick={async () => { setJobMenuId(null); for (const j of session.jobs) await deleteJob(j.id); }}
                                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 transition-colors">
                                    <Trash2 className="w-3.5 h-3.5" />削除{count > 1 ? `（${count}件）` : ""}
                                  </button>
                                </motion.div>
                              </>
                            )}
                          </div>
                        );
                      })
                  }
                </div>
              </div>
            </div>
            <div className="flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 mt-auto relative">
                <button onClick={() => setShowUserMenu(!showUserMenu)} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-black/6 transition-colors">
                  <Avatar className="w-7 h-7 border border-black/10"><AvatarImage src={user?.avatarUrl || undefined} /><AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0).toUpperCase() || "U"}</AvatarFallback></Avatar>
                  <div className="flex-1 min-w-0 text-left"><p className="text-sm font-medium text-black truncate">{user?.name || "ユーザー"}</p></div>
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${badge.cls}`}>{badge.label}</span>
                </button>
                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-2 right-2 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50">
                      {wallet && <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()} クレジット</div>}
                      {[{ href: "/profile", icon: UserIcon, label: "プロフィール" }, { href: "/plans", icon: CreditCard, label: "料金プラン" }, { href: "/credits", icon: Zap, label: "クレジット追加" },
                          { href: "/developer", icon: Code2, label: "開発者" }, { href: "/settings", icon: Settings, label: "設定" },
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
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 bg-white relative">
        <AnimatePresence>
          {showModelPanel && (
            <ModelPickerPanel models={audioModels} selectedModelId={selectedModelId} onSelect={setSelectedModelId} onClose={() => setShowModelPanel(false)} title="音声モデルを選択" />
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && <button onClick={() => setSidebarOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>}
            <ModelSelectorButton model={selectedModel} onClick={() => { setShowModelPanel(true); setModelSearch(""); }} placeholder="モデルを選択" />
          </div>
          {wallet && <Link href="/credits"><button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()}</button></Link>}
        </div>

        <div className="flex-1 flex flex-col min-h-0">
          {showWelcome ? (
            <div className="flex-1 flex flex-col items-center justify-center px-4">
              <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xl sm:text-3xl font-semibold text-black mb-10 text-center break-keep">どんな音声をつくりますか？</motion.h1>
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="w-full max-w-2xl">
                {inputBox}
                <p className="text-center text-xs text-black/20 mt-3 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p>
              </motion.div>
            </div>
          ) : (
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto">
                <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                  {/* チャットメッセージ */}
                  {chatMessages.map((msg, i) => {
                    if (msg.role === "user") {
                      return (
                        <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end">
                          <div className="flex flex-col items-end gap-1 max-w-[80%]">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-black/25">{format(new Date(msg.ts), "H:mm", { locale: ja })}</span>
                              <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0"><AvatarImage src={user?.avatarUrl || undefined} /><AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback></Avatar>
                            </div>
                            <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed">{msg.content}</div>
                          </div>
                        </motion.div>
                      );
                    }
                    /* AI メッセージ */
                    return (
                      <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded overflow-hidden flex-shrink-0 border border-black/8">
                            {selectedModel ? <ModelIcon model={selectedModel} /> : <div className="w-full h-full bg-black/6 flex items-center justify-center"><Mic className="w-3 h-3 text-black/30" /></div>}
                          </div>
                          <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                          <span className="text-xs text-black/20">{format(new Date(msg.ts), "H:mm", { locale: ja })}</span>
                        </div>
                        {msg.content && <div className="text-sm text-black/80 leading-relaxed whitespace-pre-wrap max-w-2xl">{msg.content}</div>}
                        {/* このAIメッセージに紐付いたジョブを表示 */}
                        {msg.jobId !== undefined && currentJobs.filter((j: any) => j.id === msg.jobId).map((job: any) => (
                          <motion.div key={job.id} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                            {job.status === "pending" || job.status === "processing"
                              ? <div className="flex items-center gap-1.5 py-1">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
                              : job.status === "failed"
                              ? <div className="bg-red-50 border border-red-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-red-500 max-w-xs"><div className="font-medium">生成に失敗しました</div></div>
                              : job.resultUrls?.[0]
                              ? (job.resultUrls[0].startsWith("http") || job.resultUrls[0].startsWith("data:audio"))
                                ? <div className="space-y-2">
                                    <audio src={job.resultUrls[0]} controls className="w-full max-w-sm" />
                                    <div className="flex items-center gap-3 text-xs text-black/30">
                                      <a href={job.resultUrls[0]} download className="flex items-center gap-1 hover:text-black/60 transition-colors"><Download className="w-3 h-3" />保存</a>
                                      <button onClick={() => shareMedia(job.resultUrls![0], job.id)} className="flex items-center gap-1 hover:text-black/60 transition-colors">
                                        {copiedJobId === job.id ? <><Check className="w-3 h-3 text-green-500" /><span className="text-green-500">コピー済み</span></> : <><Share2 className="w-3 h-3" />共有</>}
                                      </button>
                                    </div>
                                  </div>
                                : <div className="flex flex-col gap-2">
                                    <div className="text-sm text-black/80 whitespace-pre-wrap leading-relaxed max-w-2xl">{job.resultUrls[0]}</div>
                                    <div className="flex items-center gap-3">
                                      <button onClick={() => speakText(job.resultUrls[0])} className="flex items-center gap-1 text-xs text-black/35 hover:text-black/70 transition-colors">
                                        <Volume2 className="w-3 h-3" /> ブラウザで再生
                                      </button>
                                      <a href={`data:text/plain,${encodeURIComponent(job.resultUrls[0])}`} download={`ナレーション_${job.id}.txt`} className="flex items-center gap-1 text-xs text-black/35 hover:text-black/70 transition-colors">
                                        <Download className="w-3 h-3" /> .txtで保存
                                      </a>
                                    </div>
                                  </div>
                              : null
                            }
                          </motion.div>
                        ))}
                      </motion.div>
                    );
                  })}
                  {/* チャット履歴なし（旧ジョブ）のフォールバック表示 */}
                  {chatMessages.length === 0 && currentJobs.map((job: any) => (
                    <motion.div key={job.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                      <div className="flex justify-end">
                        <div className="flex flex-col items-end gap-1 max-w-[80%]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-black/25">{format(new Date(job.createdAt), "H:mm", { locale: ja })}</span>
                            <Avatar className="w-5 h-5 border border-black/10 flex-shrink-0"><AvatarImage src={user?.avatarUrl || undefined} /><AvatarFallback className="bg-black/8 text-black text-[9px] font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback></Avatar>
                          </div>
                          <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm bg-black/8 text-black/80 leading-relaxed">{job.prompt}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded overflow-hidden flex-shrink-0 border border-black/8">
                          {selectedModel ? <ModelIcon model={selectedModel} /> : <div className="w-full h-full bg-black/6 flex items-center justify-center"><Mic className="w-3 h-3 text-black/30" /></div>}
                        </div>
                        <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                      </div>
                      {job.status === "pending" || job.status === "processing"
                        ? <div className="flex items-center gap-1.5 py-1">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
                        : job.status === "failed"
                        ? <div className="bg-red-50 border border-red-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-red-500 max-w-xs"><div className="font-medium">生成に失敗しました</div></div>
                        : job.resultUrls?.[0]
                        ? (job.resultUrls[0].startsWith("http") || job.resultUrls[0].startsWith("data:audio"))
                          ? <div className="space-y-2">
                              <audio src={job.resultUrls[0]} controls className="w-full max-w-sm" />
                              <div className="flex items-center gap-3 text-xs text-black/30">
                                <a href={job.resultUrls[0]} download className="flex items-center gap-1 hover:text-black/60 transition-colors"><Download className="w-3 h-3" />保存</a>
                                <button onClick={() => shareMedia(job.resultUrls![0], job.id)} className="flex items-center gap-1 hover:text-black/60 transition-colors">
                                  {copiedJobId === job.id ? <><Check className="w-3 h-3 text-green-500" /><span className="text-green-500">コピー済み</span></> : <><Share2 className="w-3 h-3" />共有</>}
                                </button>
                              </div>
                            </div>
                          : <div className="flex flex-col gap-2">
                              <div className="text-sm text-black/80 whitespace-pre-wrap leading-relaxed max-w-2xl">{job.resultUrls[0]}</div>
                              <div className="flex items-center gap-3">
                                <button onClick={() => speakText(job.resultUrls[0])} className="flex items-center gap-1 text-xs text-black/35 hover:text-black/70 transition-colors"><Volume2 className="w-3 h-3" /> ブラウザで再生</button>
                                <a href={`data:text/plain,${encodeURIComponent(job.resultUrls[0])}`} download={`ナレーション_${job.id}.txt`} className="flex items-center gap-1 text-xs text-black/35 hover:text-black/70 transition-colors"><Download className="w-3 h-3" /> .txtで保存</a>
                              </div>
                            </div>
                        : null
                      }
                    </motion.div>
                  ))}
                  {/* 送信中スピナー */}
                  {isChatPending && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-5 h-5 rounded overflow-hidden flex-shrink-0 border border-black/8">
                          {selectedModel ? <ModelIcon model={selectedModel} /> : <div className="w-full h-full bg-black/6 flex items-center justify-center"><Mic className="w-3 h-3 text-black/30" /></div>}
                        </div>
                        <span className="text-xs font-medium text-black/40">{selectedModel?.name || "AI"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 py-1">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/30 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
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
  );
}
