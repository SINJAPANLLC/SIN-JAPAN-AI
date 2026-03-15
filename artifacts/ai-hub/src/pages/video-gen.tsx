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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Bot, Plus, Loader2, PenSquare, Search,
  Image, Video, Mic, FileText, Code2,
  MessageSquare, Zap, LayoutDashboard, LogOut, CreditCard,
  Settings, HelpCircle, Menu, ChevronDown, X, ArrowUp, Download,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQueryClient } from "@tanstack/react-query";

const providerBrand: Record<string, { bg: string; label: string }> = {
  openai: { bg: "#000", label: "OAI" }, anthropic: { bg: "#c96442", label: "ANT" },
  google: { bg: "#4285f4", label: "G" }, runway: { bg: "#0f0f0f", label: "RW" },
  pika: { bg: "#6c47ff", label: "PK" }, sora: { bg: "#000", label: "SRA" },
};
function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = model.provider?.slug ?? "";
  const brand = providerBrand[slug];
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
  { label: "文章",         icon: FileText,       href: "/writing" },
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

export default function VideoGen() {
  const { user, logout, isAuthenticated } = useAuth();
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
  const [showWelcome, setShowWelcome] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const scrollRef   = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef     = useRef<HTMLInputElement>(null);
  const recRef      = useRef<any>(null);
  const queryClient = useQueryClient();

  const { data: models }  = useListModels({});
  const { data: wallet }  = useGetCreditWallet({ query: { enabled: isAuthenticated } });
  const { data: history } = useListGenerationJobs({ type: "video" });
  const genMutation       = useCreateGenerationJob();

  const videoModels    = (models ?? []).filter((m: any) => m.modelType === "video");
  const videoJobs      = history ?? [];
  const selectedModel  = videoModels.find((m: any) => m.id.toString() === selectedModelId);
  const filteredModels = modelSearch.trim() ? videoModels.filter((m: any) => m.name.toLowerCase().includes(modelSearch.toLowerCase())) : videoModels;
  const filteredHist   = histSearch.trim() ? videoJobs.filter((j: any) => j.prompt.toLowerCase().includes(histSearch.toLowerCase())) : videoJobs;
  const badge = roleBadge(user?.role);
  const isMobile = useIsMobile();

  useEffect(() => { if (videoModels.length > 0 && !selectedModelId) setSelectedModelId(videoModels[0].id.toString()); }, [videoModels.length]);
  useEffect(() => { if (videoJobs.length === 0 && !genMutation.isPending) setShowWelcome(true); }, [videoJobs.length, genMutation.isPending]);
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [videoJobs.length]);
  useEffect(() => {
    const busy = videoJobs.some((j: any) => j.status === "pending" || j.status === "processing");
    if (!busy) return;
    const t = setInterval(() => queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "video" }) }), 3000);
    return () => clearInterval(t);
  }, [videoJobs, queryClient]);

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
    if (!prompt.trim() || !selectedModelId || genMutation.isPending) return;
    const p = prompt.trim(); setPrompt(""); setShowWelcome(false);
    if (textareaRef.current) textareaRef.current.style.height = "24px";
    try {
      await genMutation.mutateAsync({ data: { type: "video", aiModelId: parseInt(selectedModelId, 10), prompt: p } as any });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "video" }) });
    } catch (e) { console.error(e); }
  };
  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const onTxa = (e: React.ChangeEvent<HTMLTextAreaElement>) => { setPrompt(e.target.value); e.target.style.height = "auto"; e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px"; };

  const inputBox = (
    <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => fileRef.current?.click()} className="flex-shrink-0 text-black/25 hover:text-black transition-colors"><Plus className="w-5 h-5" /></button>
        <textarea ref={textareaRef} rows={1} placeholder="動画の内容を入力..." value={prompt} onChange={onTxa} onKeyDown={onKey}
          className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto" style={{ height: "24px" }} />
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={handleMic} className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${isRecording ? "text-red-500 bg-red-50 animate-pulse" : "text-black/25 hover:text-black hover:bg-black/5"}`}><Mic className="w-4 h-4" /></button>
          <button onClick={handleSubmit} disabled={!prompt.trim() || !selectedModelId || genMutation.isPending}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${prompt.trim() && selectedModelId ? "bg-black text-white hover:bg-black/80" : "bg-black/8 text-black/25 cursor-not-allowed"}`}>
            {genMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <input ref={fileRef} type="file" accept="video/*" className="hidden" />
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
                <button onClick={() => { setPrompt(""); setShowWelcome(true); setTimeout(() => textareaRef.current?.focus(), 50); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium">
                  <PenSquare className="w-4 h-4" />新しい動画
                </button>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
                  <input type="text" placeholder="履歴を検索" value={histSearch} onChange={e => setHistSearch(e.target.value)}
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
                    <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${item.href === "/videos" ? "text-black bg-black/6 font-medium" : "text-black/60 hover:text-black hover:bg-black/6"}`}>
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
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">動画履歴</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                <div className={`flex-1 min-h-0 overflow-y-auto ${!historyOpen ? 'hidden' : ''}`}>
                  {filteredHist.length === 0
                    ? <p className="px-3 py-2 text-xs text-black/30">{histSearch ? "見つかりません" : "まだ動画がありません"}</p>
                    : filteredHist.map((job: any) => (
                      <button key={job.id} onClick={() => setShowWelcome(false)}
                        className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-black/55 hover:text-black hover:bg-black/6 transition-colors truncate">
                        <Video className="w-3.5 h-3.5 flex-shrink-0 opacity-40" /><span className="truncate">{job.prompt}</span>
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

      <div className="flex-1 flex flex-col min-w-0 bg-white relative">
        <AnimatePresence>
          {showModelPanel && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-white z-30 flex flex-col">
              <div className="flex items-center justify-between px-6 py-3 border-b border-black/6">
                <h2 className="font-semibold text-sm">動画モデルを選択</h2>
                <button onClick={() => setShowModelPanel(false)} className="w-7 h-7 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6"><X className="w-4 h-4" /></button>
              </div>
              <div className="px-6 py-4">
                <div className="flex items-center gap-3 border border-black/12 rounded-2xl px-4 py-3 focus-within:border-black/25 transition-all">
                  <Search className="w-4 h-4 text-black/30" />
                  <input autoFocus value={modelSearch} onChange={e => setModelSearch(e.target.value)} placeholder="モデルを検索..." className="flex-1 text-sm bg-transparent outline-none placeholder:text-black/30" />
                  {modelSearch && <button onClick={() => setModelSearch("")} className="text-black/25 hover:text-black"><X className="w-3.5 h-3.5" /></button>}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-6 pb-8">
                {filteredModels.length === 0
                  ? <div className="py-20 text-center text-black/30"><Video className="w-8 h-8 mx-auto mb-3 opacity-30" /><p className="text-sm">モデルが見つかりませんでした。</p></div>
                  : <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-x-4 gap-y-6 pt-2">
                      {filteredModels.map((model: any) => {
                        const sel = model.id.toString() === selectedModelId;
                        return (
                          <button key={model.id} onClick={() => { setSelectedModelId(model.id.toString()); setShowModelPanel(false); }} className="flex flex-col items-center gap-1.5 group">
                            <div className={`w-[68px] h-[68px] rounded-[16px] overflow-hidden border shadow-sm transition-all ${sel ? "border-black/40 ring-2 ring-black/20 scale-105" : "border-black/8 group-hover:scale-105"}`}><ModelIcon model={model} /></div>
                            <span className={`text-[11px] text-center line-clamp-2 leading-tight w-full ${sel ? "text-black font-semibold" : "text-black/55 group-hover:text-black"}`}>{model.name}</span>
                          </button>
                        );
                      })}
                    </div>
                }
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
          <div className="flex items-center gap-2">
            {!sidebarOpen && <button onClick={() => setSidebarOpen(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"><Menu className="w-4 h-4" /></button>}
            <button onClick={() => { setShowModelPanel(true); setModelSearch(""); }} className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-black/6 transition-colors group">
              <span className="font-semibold text-sm">{selectedModel?.name ?? "モデルを選択"}</span>
              <ChevronDown className="w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-colors" />
            </button>
          </div>
          {wallet && <Link href="/credits"><button className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-black/50 hover:text-black hover:bg-black/5 transition-colors"><Zap className="w-3.5 h-3.5" />{wallet.balance.toLocaleString()}</button></Link>}
        </div>

        <div className="flex flex-1 min-h-0">
          <div className="flex-1 flex flex-col min-w-0">
            {videoModels.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-4 gap-6">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-5 max-w-sm text-center">
                  <div className="w-16 h-16 rounded-2xl bg-black/5 flex items-center justify-center">
                    <Video className="w-8 h-8 text-black/25" />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold text-black mb-2">動画生成は準備中です</h2>
                    <p className="text-sm text-black/45 leading-relaxed">
                      動画生成モデル（Sora、Runway、Kling など）は現在統合作業中です。<br />
                      もうしばらくお待ちください。
                    </p>
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 bg-black/5 rounded-full">
                    <div className="w-1.5 h-1.5 rounded-full bg-black/30 animate-pulse" />
                    <span className="text-xs text-black/40 font-medium">Coming Soon</span>
                  </div>
                </motion.div>
              </div>
            ) : showWelcome ? (
              <div className="flex-1 flex flex-col items-center justify-center px-4">
                <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-xl sm:text-3xl font-semibold text-black mb-10 text-center break-keep">どんな動画をつくりますか？</motion.h1>
                <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="w-full max-w-2xl">
                  {inputBox}
                  <p className="text-center text-xs text-black/20 mt-3 break-keep">SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。</p>
                </motion.div>
              </div>
            ) : (
              <>
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                  <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
                    {videoJobs.slice().reverse().map((job: any) => (
                      <motion.div key={job.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                        <div className="flex gap-3 flex-row-reverse">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0"><AvatarFallback className="bg-black/10 text-xs font-bold">{user?.name?.charAt(0) || "U"}</AvatarFallback></Avatar>
                          <div className="flex flex-col gap-1 items-end">
                            <div className="flex items-baseline gap-2 mx-1"><span className="text-xs font-medium text-black/50">あなた</span><span className="text-xs text-black/25">{format(new Date(job.createdAt), "H:mm", { locale: ja })}</span></div>
                            <div className="rounded-2xl rounded-tr-sm px-4 py-3 text-sm bg-black text-white">{job.prompt}</div>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <Avatar className="w-7 h-7 mt-0.5 border border-black/10 flex-shrink-0"><AvatarFallback className="bg-black/6"><Bot className="w-4 h-4 text-black/40" /></AvatarFallback></Avatar>
                          <div className="flex flex-col gap-1">
                            <span className="text-xs font-medium text-black/50 mx-1">{selectedModel?.name || "AI"}</span>
                            {job.status === "pending" || job.status === "processing"
                              ? <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
                              : job.status === "failed"
                              ? <div className="bg-red-50 border border-red-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-red-400">生成に失敗しました。</div>
                              : job.resultUrls?.[0]
                              ? job.resultUrls[0].startsWith("http")
                                ? <div className="space-y-2"><video src={job.resultUrls[0]} controls className="max-w-sm rounded-2xl border border-black/8" /><a href={job.resultUrls[0]} download className="flex items-center gap-1 text-xs text-black/30 hover:text-black/60 px-1"><Download className="w-3 h-3" />保存</a></div>
                                : <div className="flex flex-col gap-2">
                                    <div className="bg-black/4 border border-black/8 rounded-2xl rounded-tl-sm px-5 py-4 text-sm text-black/80 whitespace-pre-wrap leading-relaxed max-w-2xl">{job.resultUrls[0]}</div>
                                    <button onClick={() => downloadText(job.resultUrls[0], `動画シナリオ_${job.id}.txt`)} className="self-start flex items-center gap-1 text-xs text-black/35 hover:text-black/70 px-1 transition-colors">
                                      <Download className="w-3 h-3" /> スクリプトを保存
                                    </button>
                                  </div>
                              : null
                            }
                          </div>
                        </div>
                      </motion.div>
                    ))}
                    {genMutation.isPending && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                        <Avatar className="w-7 h-7 border border-black/10"><AvatarFallback className="bg-black/6"><Bot className="w-4 h-4 text-black/40" /></AvatarFallback></Avatar>
                        <div className="bg-black/5 border border-black/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">{[0,150,300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-black/25 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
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
