import { useState, useEffect } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { ExternalLink, Search, LayoutGrid } from "lucide-react";

const API_BASE = "/api";

interface App {
  id: number;
  name: string;
  providerName: string | null;
  description: string | null;
  appUrl: string | null;
  iconBase64: string | null;
  createdAt: string;
}

function AppCard({ app }: { app: App }) {
  return (
    <div className="group flex flex-col rounded-2xl border border-black/8 bg-white p-5 hover:border-black/20 hover:shadow-sm transition-all">
      <div className="flex items-start gap-3 mb-3">
        {app.iconBase64 ? (
          <img
            src={app.iconBase64}
            alt={app.name}
            className="w-12 h-12 rounded-xl object-cover border border-black/8 flex-shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-black/6 border border-black/8 flex items-center justify-center flex-shrink-0">
            <span className="text-black/30 text-xl font-bold">
              {app.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-black truncate">{app.name}</p>
          {app.providerName && (
            <p className="text-xs text-black/35 truncate">{app.providerName}</p>
          )}
        </div>
      </div>

      {app.description && (
        <p className="text-xs text-black/50 leading-relaxed mb-4 flex-1 line-clamp-3">
          {app.description}
        </p>
      )}

      <div className="mt-auto pt-3">
        {app.appUrl ? (
          <a
            href={app.appUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-black text-white text-xs font-medium py-2 hover:bg-black/80 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            開く
          </a>
        ) : (
          <div className="text-center text-xs text-black/30 py-2">
            近日公開
          </div>
        )}
      </div>
    </div>
  );
}

export default function AppsPage() {
  const { user } = useAuth();
  const [apps, setApps] = useState<App[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/apps`)
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setApps(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = apps.filter(a =>
    a.name.toLowerCase().includes(query.toLowerCase()) ||
    (a.providerName || "").toLowerCase().includes(query.toLowerCase()) ||
    (a.description || "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AppSidebarLayout user={user}>
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-black mb-1">アプリ</h1>
          <p className="text-sm text-black/40">SIN JAPAN AIが提供するAIアプリ一覧</p>
        </div>

        {/* 検索 */}
        <div className="relative mb-6">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-black/25" />
          <input
            type="text"
            placeholder="アプリを検索..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full rounded-xl border border-black/12 pl-10 pr-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25"
          />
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
              {query ? "該当するアプリが見つかりません" : "まだアプリがありません"}
            </p>
            <p className="text-xs text-black/25">
              {query ? "別のキーワードで検索してみてください" : "アプリの掲載申請は開発者ページから行えます"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(app => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </div>
    </AppSidebarLayout>
  );
}
