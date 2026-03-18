import { useState, useEffect, useCallback } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { ExternalLink, Search, LayoutGrid, Star, Gamepad2, Wrench, AppWindow, Clock, PenSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const HISTORY_KEY = "app_history";
const MAX_HISTORY = 20;

function loadHistory(): AppItem[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
}
function saveHistory(items: AppItem[]) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY))); } catch {}
}
function addToHistory(app: AppItem) {
  const prev = loadHistory().filter(a => a.id !== app.id);
  saveHistory([app, ...prev]);
}

const API_BASE = "/api";

interface AppItem {
  id: number;
  name: string;
  description: string | null;
  longDescription: string | null;
  url: string | null;
  iconBase64: string | null;
  category: string;
  tags: string | null;
  isFeatured: boolean;
  source: "admin" | "developer";
  providerName?: string | null;
}

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ElementType }> = {
  all:  { label: "すべて",   icon: LayoutGrid },
  app:  { label: "アプリ",   icon: AppWindow  },
  game: { label: "ゲーム",   icon: Gamepad2   },
  tool: { label: "ツール",   icon: Wrench     },
};

function AppCard({ app, onClick, onOpen }: { app: AppItem; onClick: () => void; onOpen?: () => void }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      className="group relative flex flex-col rounded-2xl border border-black/8 bg-white p-5 hover:border-black/20 hover:shadow-md transition-all cursor-pointer"
    >
      {app.isFeatured && (
        <div className="absolute top-3 right-3 flex items-center gap-0.5 text-[10px] font-semibold text-yellow-500 bg-yellow-50 border border-yellow-100 px-1.5 py-0.5 rounded-full">
          <Star className="w-2.5 h-2.5" />おすすめ
        </div>
      )}
      <div className="flex items-center gap-3 mb-3">
        {app.iconBase64 ? (
          <img src={app.iconBase64} alt={app.name} className="w-12 h-12 rounded-xl object-cover border border-black/8 flex-shrink-0" />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-black/8 to-black/4 border border-black/8 flex items-center justify-center flex-shrink-0">
            <span className="text-black/30 text-xl font-bold">{app.name.charAt(0).toUpperCase()}</span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-black truncate">{app.name}</p>
          {app.tags && (
            <div className="flex gap-1 mt-0.5 flex-wrap">
              {app.tags.split(",").slice(0, 2).map(tag => (
                <span key={tag} className="text-[10px] text-black/35 bg-black/4 px-1.5 py-0.5 rounded-full">{tag.trim()}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {app.description && (
        <p className="text-xs text-black/50 leading-relaxed mb-4 flex-1 line-clamp-2">{app.description}</p>
      )}

      <div className="mt-auto pt-2">
        {app.url ? (
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => { e.stopPropagation(); onOpen?.(); }}
            className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-black text-white text-xs font-medium py-2 hover:bg-black/80 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            開く
          </a>
        ) : (
          <div className="text-center text-xs text-black/25 py-2">近日公開</div>
        )}
      </div>
    </motion.div>
  );
}

function AppDetailPanelInner({ app, onClose }: { app: AppItem; onClose: () => void }) {
  const catLabel: Record<string, string> = { app: "アプリ", game: "ゲーム", tool: "ツール" };
  return (
    <>
      <div className="flex items-center justify-between px-4 py-3 border-b border-black/6 flex-shrink-0">
        <span className="text-sm font-semibold text-black">詳細</span>
        <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/8 transition-colors text-lg">×</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex flex-col items-center text-center gap-2 pt-2">
          {app.iconBase64 ? (
            <img src={app.iconBase64} alt={app.name} className="w-20 h-20 rounded-2xl object-cover border border-black/8" />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-black/6 border border-black/8 flex items-center justify-center">
              <span className="text-black/25 text-3xl font-bold">{app.name.charAt(0).toUpperCase()}</span>
            </div>
          )}
          <div>
            <p className="font-semibold text-base">{app.name}</p>
            <span className="text-xs text-black/40">{catLabel[app.category] ?? app.category}</span>
          </div>
        </div>

        {app.description && (
          <div>
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-1">概要</p>
            <p className="text-xs text-black/60 leading-relaxed">{app.description}</p>
          </div>
        )}

        {app.longDescription && (
          <div>
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-1">詳細</p>
            <p className="text-xs text-black/60 leading-relaxed whitespace-pre-wrap">{app.longDescription}</p>
          </div>
        )}

        {app.tags && (
          <div>
            <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-1.5">タグ</p>
            <div className="flex flex-wrap gap-1">
              {app.tags.split(",").map(tag => (
                <span key={tag} className="text-[10px] text-black/50 bg-black/6 px-2 py-0.5 rounded-full">{tag.trim()}</span>
              ))}
            </div>
          </div>
        )}

        {app.url && (
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-black text-white text-sm font-medium py-2.5 hover:bg-black/80 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            アプリを開く
          </a>
        )}
      </div>
    </>
  );
}

function AppDetailPanel({ app, onClose }: { app: AppItem; onClose: () => void }) {
  return (
    <>
      {/* デスクトップ: サイドパネル */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 20 }}
        className="hidden md:flex w-72 flex-shrink-0 border-l border-black/6 bg-[#fafafa] flex-col overflow-hidden"
      >
        <AppDetailPanelInner app={app} onClose={onClose} />
      </motion.div>

      {/* モバイル: ボトムシート */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="md:hidden fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl flex flex-col max-h-[80vh] overflow-hidden shadow-2xl"
      >
        <div className="w-10 h-1 bg-black/15 rounded-full mx-auto mt-3 mb-1 flex-shrink-0" />
        <AppDetailPanelInner app={app} onClose={onClose} />
      </motion.div>
    </>
  );
}

export default function AppsPage() {
  const { user } = useAuth();
  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedApp, setSelectedApp] = useState<AppItem | null>(null);
  const [history, setHistory] = useState<AppItem[]>(loadHistory);
  const [sidebarSearch, setSidebarSearch] = useState("");

  const handleOpen = useCallback((app: AppItem) => {
    addToHistory(app);
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/apps`)
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setApps(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = apps.filter(a => {
    const matchCat = category === "all" || a.category === category;
    const matchQ = !query.trim() ||
      a.name.toLowerCase().includes(query.toLowerCase()) ||
      (a.description || "").toLowerCase().includes(query.toLowerCase()) ||
      (a.tags || "").toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  const featured = filtered.filter(a => a.isFeatured);
  const normal   = filtered.filter(a => !a.isFeatured);

  const filteredHistory = sidebarSearch.trim()
    ? history.filter(a =>
        a.name.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
        (a.description || "").toLowerCase().includes(sidebarSearch.toLowerCase())
      )
    : history;

  const topSlot = (
    <div className="space-y-1">
      <button
        onClick={() => { window.scrollTo(0, 0); document.querySelector<HTMLInputElement>('input[placeholder="検索..."]')?.focus(); }}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-black/70 hover:text-black hover:bg-black/6 transition-colors font-medium"
      >
        <PenSquare className="w-4 h-4 flex-shrink-0" />
        アプリを選ぶ
      </button>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/25 pointer-events-none" />
        <input
          type="text"
          placeholder="アプリを検索"
          value={sidebarSearch}
          onChange={e => setSidebarSearch(e.target.value)}
          className="w-full pl-8 pr-3 py-2 rounded-xl text-sm bg-black/5 border-0 outline-none placeholder:text-black/30 text-black focus:bg-black/8 transition-colors"
        />
      </div>
    </div>
  );

  const historySlot = (
    <>
      <div className="flex items-center justify-between px-3 py-1.5 mb-0.5 flex-shrink-0 mt-2">
        <span className="text-[10px] font-bold text-black/50 uppercase tracking-wider">アプリ履歴</span>
        {history.length > 0 && (
          <button
            onClick={() => { saveHistory([]); setHistory([]); }}
            className="text-[10px] text-black/30 hover:text-black transition-colors"
          >
            クリア
          </button>
        )}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="space-y-0.5 pr-1">
          {filteredHistory.length === 0 ? (
            <div className="px-3 py-2 text-xs text-black/30">
              {sidebarSearch ? "見つかりません" : "アプリ履歴はまだありません"}
            </div>
          ) : (
            filteredHistory.map(app => (
              <a
                key={app.id}
                href={app.url || "#"}
                target={app.url ? "_blank" : undefined}
                rel="noopener noreferrer"
                onClick={() => handleOpen(app)}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-black/55 hover:text-black hover:bg-black/6 transition-colors"
              >
                {app.iconBase64 ? (
                  <img src={app.iconBase64} alt={app.name} className="w-5 h-5 rounded-md object-cover flex-shrink-0" />
                ) : (
                  <div className="w-5 h-5 rounded-md bg-black/8 flex items-center justify-center flex-shrink-0">
                    <span className="text-[9px] font-bold text-black/30">{app.name.charAt(0)}</span>
                  </div>
                )}
                <span className="truncate">{app.name}</span>
                <Clock className="w-3 h-3 flex-shrink-0 opacity-30 ml-auto" />
              </a>
            ))
          )}
        </div>
      </div>
    </>
  );

  return (
    <AppSidebarLayout topSlot={topSlot} historySlot={historySlot}>
      <div className="flex h-[calc(100vh-0px)] overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 py-10">
            {/* ヘッダー */}
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-black mb-1">アプリ</h1>
              <p className="text-sm text-black/40">SIN JAPAN AIが提供するAIアプリ・ゲーム・ツール</p>
            </div>

            {/* 検索 */}
            <div className="relative mb-5">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-black/25" />
              <input
                type="text"
                placeholder="検索..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="w-full rounded-xl border border-black/12 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
              />
            </div>

            {/* カテゴリタブ */}
            <div className="flex gap-2 mb-7 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-1">
              {Object.entries(CATEGORY_CONFIG).map(([key, { label, icon: Icon }]) => (
                <button
                  key={key}
                  onClick={() => setCategory(key)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap flex-shrink-0 transition-colors ${
                    category === key ? "bg-black text-white" : "bg-black/6 text-black/60 hover:bg-black/10"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                  <span className="opacity-60">
                    {key === "all" ? apps.length : apps.filter(a => a.category === key).length}
                  </span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="rounded-2xl border border-black/8 bg-black/2 h-44 animate-pulse" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-2xl bg-black/4 flex items-center justify-center mb-4">
                  <LayoutGrid className="w-8 h-8 text-black/20" />
                </div>
                <p className="text-sm font-medium text-black/40 mb-1">
                  {query ? "該当するアイテムが見つかりません" : "まだアイテムがありません"}
                </p>
                {query && (
                  <p className="text-xs text-black/25">別のキーワードで検索してみてください</p>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {featured.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                      <Star className="w-3 h-3 text-yellow-500" /> おすすめ
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <AnimatePresence>
                        {featured.map(app => (
                          <AppCard key={app.id} app={app} onClick={() => setSelectedApp(selectedApp?.id === app.id ? null : app)} onOpen={() => handleOpen(app)} />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
                {normal.length > 0 && (
                  <div>
                    {featured.length > 0 && (
                      <p className="text-[10px] font-semibold text-black/40 uppercase tracking-widest mb-3">すべて</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <AnimatePresence>
                        {normal.map(app => (
                          <AppCard key={app.id} app={app} onClick={() => setSelectedApp(selectedApp?.id === app.id ? null : app)} onOpen={() => handleOpen(app)} />
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <AnimatePresence>
          {selectedApp && (
            <AppDetailPanel app={selectedApp} onClose={() => setSelectedApp(null)} />
          )}
        </AnimatePresence>
      </div>
    </AppSidebarLayout>
  );
}
