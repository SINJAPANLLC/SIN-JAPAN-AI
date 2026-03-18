import { useState, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  MessageSquare, Image, Video, Mic, Code2, Bot, LayoutGrid,
  PenSquare, Search, Menu, User as UserIcon, Zap,
  LayoutDashboard, LogOut, CreditCard, Settings, HelpCircle,
  ChevronDown, ExternalLink
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import { useListConversations, useGetCreditWallet } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

type DynamicMenuItem = {
  id: number;
  label: string;
  emoji: string;
  href: string;
  openInNewTab: boolean;
  sortOrder: number;
};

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

interface AppSidebarLayoutProps {
  children: ReactNode;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  historySlot?: ReactNode;
  topSlot?: ReactNode;
}

export function AppSidebarLayout({ children, headerLeft, headerRight, historySlot, topSlot }: AppSidebarLayoutProps) {
  const { user, logout, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== "undefined" ? window.innerWidth >= 768 : true);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [convSearch, setConvSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(() => {
    try { return localStorage.getItem("sb_menu") !== "0"; } catch { return true; }
  });
  const [historyOpen, setHistoryOpen] = useState(() => {
    try { return localStorage.getItem("sb_history") !== "0"; } catch { return true; }
  });

  const toggleMenu = () => setMenuOpen(v => {
    const next = !v;
    try { localStorage.setItem("sb_menu", next ? "1" : "0"); } catch {}
    return next;
  });
  const toggleHistory = () => setHistoryOpen(v => {
    const next = !v;
    try { localStorage.setItem("sb_history", next ? "1" : "0"); } catch {}
    return next;
  });

  const { data: conversations, isLoading: isLoadingConvos } = useListConversations();
  const { data: dynamicMenuItems = [] } = useQuery<DynamicMenuItem[]>({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/menu-items`);
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 60_000,
  });
  const { data: wallet } = useGetCreditWallet({ query: { enabled: isAuthenticated } });

  const filteredConvos = conversations?.filter(c =>
    !convSearch.trim() || c.title?.toLowerCase().includes(convSearch.toLowerCase())
  );

  const isMobile = useIsMobile();
  const badge = roleBadge(user?.role);

  return (
    <div className="flex h-screen bg-white overflow-hidden">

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
            <div className="flex flex-col min-w-[260px] overflow-hidden" style={{ height: "100%" }}>

              <div className="flex items-center justify-between px-3 pt-4 pb-2 flex-shrink-0">
                <Link href="/chat">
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

              {topSlot ? (
                <div className="px-2 py-1 flex-shrink-0">
                  {topSlot}
                </div>
              ) : !historySlot && (
                <div className="px-2 py-1 space-y-1 flex-shrink-0">
                  <button
                    onClick={() => setLocation("/chat")}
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
              )}

              <div className="px-2 pt-3 pb-1 flex-shrink-0">
                <button
                  onClick={toggleMenu}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 active:bg-black/12 transition-colors mb-0.5 cursor-pointer"
                >
                  <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">メニュー</span>
                  <ChevronDown
                    className="w-4 h-4 text-black/50"
                    style={{ transform: menuOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                  />
                </button>
                {menuOpen && (
                  <div>
                    {NAV_ITEMS.map(item => {
                      const isActive = location === item.href || location.startsWith(item.href + "/");
                      return (
                        <Link key={item.href + item.label} href={item.href}>
                          <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${
                            isActive
                              ? "bg-black/10 text-black font-medium"
                              : "text-black/60 hover:text-black hover:bg-black/6"
                          }`}>
                            <item.icon className="w-4 h-4 flex-shrink-0" />
                            {item.label}
                          </button>
                        </Link>
                      );
                    })}
                    {dynamicMenuItems.length > 0 && (
                      <>
                        <div className="mx-3 my-1.5 border-t border-black/8" />
                        {dynamicMenuItems
                          .slice()
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map(item => (
                            item.openInNewTab ? (
                              <a
                                key={item.id}
                                href={item.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors text-black/60 hover:text-black hover:bg-black/6"
                              >
                                <span className="text-base w-4 h-4 flex items-center justify-center flex-shrink-0 leading-none">{item.emoji}</span>
                                <span className="flex-1">{item.label}</span>
                                <ExternalLink className="w-3 h-3 opacity-40 flex-shrink-0" />
                              </a>
                            ) : (
                              <Link key={item.id} href={item.href}>
                                <button className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-colors ${
                                  location === item.href || location.startsWith(item.href + "/")
                                    ? "bg-black/10 text-black font-medium"
                                    : "text-black/60 hover:text-black hover:bg-black/6"
                                }`}>
                                  <span className="text-base w-4 h-4 flex items-center justify-center flex-shrink-0 leading-none">{item.emoji}</span>
                                  {item.label}
                                </button>
                              </Link>
                            )
                          ))}
                      </>
                    )}
                  </div>
                )}
              </div>

              {historySlot ? (
                <div className="flex-1 min-h-0 overflow-hidden flex flex-col pt-3 px-2">
                  {historySlot}
                </div>
              ) : (
                <div className={`${historyOpen ? "flex-1 min-h-0" : "flex-none"} overflow-hidden flex flex-col pt-3 px-2`}>
                  <button
                    onClick={toggleHistory}
                    className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-black/8 active:bg-black/12 transition-colors mb-0.5 flex-shrink-0 cursor-pointer"
                  >
                    <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">チャット履歴</span>
                    <ChevronDown
                      className="w-4 h-4 text-black/50"
                      style={{ transform: historyOpen ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.2s" }}
                    />
                  </button>
                  {historyOpen && (
                    <div className="flex-1 min-h-0 overflow-y-auto">
                      <div className="space-y-0.5 pr-1">
                        {isLoadingConvos ? (
                          <div className="px-3 py-2 text-xs text-black/30">読み込み中...</div>
                        ) : filteredConvos?.length === 0 ? (
                          <div className="px-3 py-2 text-xs text-black/30">
                            {convSearch ? "見つかりません" : "チャット履歴はまだありません"}
                          </div>
                        ) : (
                          filteredConvos?.map((convo: any) => (
                            <button
                              key={convo.id}
                              onClick={() => setLocation(`/chat?id=${convo.id}`)}
                              className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-black/55 hover:text-black hover:bg-black/6 transition-colors"
                            >
                              <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 opacity-50" />
                              <span className="truncate">{convo.title || "無題のチャット"}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-auto flex-shrink-0 px-2 pb-3 pt-2 border-t border-black/6 relative">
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
                      className="absolute bottom-full left-2 right-2 mb-1 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50"
                    >
                      {wallet && (
                        <div className="px-3 py-2 border-b border-black/6 flex items-center gap-2 text-xs text-black/50">
                          <Zap className="w-3.5 h-3.5" />
                          <span>{wallet.balance.toLocaleString()} クレジット</span>
                        </div>
                      )}
                      {[
                        { href: "/profile",    icon: UserIcon,       label: "プロフィール" },
                        { href: "/plans",      icon: CreditCard,    label: "料金プラン" },
                        { href: "/credits",    icon: Zap,           label: "クレジット追加" },
                        { href: "/developer",  icon: Code2,         label: "開発者" },
                        { href: "/settings",   icon: Settings,      label: "設定" },
                        { href: "/help",       icon: HelpCircle,    label: "ヘルプ" },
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
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-w-0 bg-white">
        <div className="flex items-center justify-between px-4 py-3 border-b border-black/6 flex-shrink-0">
          <div className="flex items-center gap-2">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
            {headerLeft}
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
            {headerRight}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
