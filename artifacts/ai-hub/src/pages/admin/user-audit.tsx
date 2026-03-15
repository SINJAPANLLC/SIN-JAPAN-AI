import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/layout";
import {
  Search, UserCheck, ShieldOff, ShieldCheck, ChevronDown, ChevronUp,
  Monitor, Smartphone, Globe, LogIn, Clock, Activity, CreditCard,
  Users, UserX, Shield, Wifi, RefreshCw, MessageSquare, Image, Video,
  Music, Code, Zap, FileText, MapPin
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";

const tk = () => localStorage.getItem("token");

const REQUEST_TYPE_ICONS: Record<string, any> = {
  chat: MessageSquare,
  image: Image,
  video: Video,
  audio: Music,
  code: Code,
  agent: Zap,
  writing: FileText,
};

const REQUEST_TYPE_LABELS: Record<string, string> = {
  chat: "チャット",
  image: "画像",
  video: "動画",
  audio: "音声",
  code: "コード",
  agent: "エージェント",
  writing: "ライティング",
};

const STATUS_COLORS: Record<string, string> = {
  success: "bg-green-100 text-green-700",
  error: "bg-red-100 text-red-700",
  pending: "bg-yellow-100 text-yellow-700",
};

function parseDevice(ua: string = "") {
  if (!ua) return { icon: Globe, label: "不明" };
  const lower = ua.toLowerCase();
  if (lower.includes("iphone") || lower.includes("android") || lower.includes("mobile")) {
    return { icon: Smartphone, label: getBrowserName(ua) + " (モバイル)" };
  }
  return { icon: Monitor, label: getBrowserName(ua) + " (デスクトップ)" };
}

function getBrowserName(ua: string) {
  if (ua.includes("Chrome") && !ua.includes("Edg")) return "Chrome";
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Safari") && !ua.includes("Chrome")) return "Safari";
  if (ua.includes("Edg")) return "Edge";
  return "ブラウザ";
}

function StatCard({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white border border-black/8 rounded-xl p-4 flex items-center gap-3">
      <div className="w-9 h-9 bg-black/5 rounded-lg flex items-center justify-center shrink-0">
        <Icon className="w-4.5 h-4.5 text-black/50" />
      </div>
      <div>
        <p className="text-xs text-black/40">{label}</p>
        <p className="text-lg font-bold text-black leading-tight">{value}</p>
        {sub && <p className="text-[10px] text-black/30">{sub}</p>}
      </div>
    </div>
  );
}

function UsageBar({ stats }: { stats: Array<{ requestType: string; totalCount: number; totalCredits: string }> }) {
  const total = stats.reduce((s, x) => s + Number(x.totalCount), 0);
  if (total === 0) return <p className="text-xs text-black/30 py-1">利用履歴なし</p>;
  return (
    <div className="space-y-1.5">
      {stats.map(s => {
        const Icon = REQUEST_TYPE_ICONS[s.requestType] ?? Activity;
        const pct = total > 0 ? Math.round((Number(s.totalCount) / total) * 100) : 0;
        return (
          <div key={s.requestType} className="flex items-center gap-2">
            <Icon className="w-3 h-3 text-black/30 shrink-0" />
            <span className="text-[11px] text-black/50 w-16 shrink-0">{REQUEST_TYPE_LABELS[s.requestType] ?? s.requestType}</span>
            <div className="flex-1 bg-black/5 rounded-full h-1.5 overflow-hidden">
              <div className="h-full bg-black/30 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-[11px] text-black/40 w-10 text-right shrink-0">{s.totalCount}回</span>
            <span className="text-[11px] text-black/30 w-14 text-right shrink-0">{Number(s.totalCredits ?? 0).toFixed(1)} cr</span>
          </div>
        );
      })}
    </div>
  );
}

function UserRow({ u, recentLogs, usageStats, onBan }: { u: any; recentLogs: any[]; usageStats: any[]; onBan: (id: number, active: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const device = parseDevice(u.lastLoginDevice ?? "");
  const DeviceIcon = device.icon;
  const userStats = usageStats.filter(s => s.userId === u.id);
  const totalRequests = userStats.reduce((s: number, x: any) => s + Number(x.totalCount), 0);
  const totalCreditsUsed = userStats.reduce((s: number, x: any) => s + Number(x.totalCredits ?? 0), 0);
  const userLogs = recentLogs.filter(l => l.userId === u.id).slice(0, 8);

  return (
    <div className="border-b border-black/5 last:border-0">
      <div
        className="px-5 py-4 hover:bg-black/[0.01] cursor-pointer transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${u.isActive ? "bg-black text-white" : "bg-black/10 text-black/30"}`}>
              {(u.name ?? u.email ?? "?").charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className="font-semibold text-sm text-black">{u.name ?? "（名前なし）"}</p>
                {u.role === "admin" && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-black text-white uppercase tracking-wide">Admin</span>
                )}
                {u.oauthProvider && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold bg-blue-50 text-blue-500 capitalize">{u.oauthProvider}</span>
                )}
                {!u.isActive && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold bg-red-50 text-red-400">無効</span>
                )}
              </div>
              <p className="text-xs text-black/40 truncate">{u.email}</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-5 shrink-0 text-right">
            <div>
              <p className="text-[11px] text-black/30">残高</p>
              <p className="text-xs font-semibold text-black">{(u.balance ?? 0).toLocaleString()} <span className="font-normal text-black/30">cr</span></p>
            </div>
            <div>
              <p className="text-[11px] text-black/30">累計消費</p>
              <p className="text-xs font-semibold text-black">{totalCreditsUsed.toFixed(1)} <span className="font-normal text-black/30">cr</span></p>
            </div>
            <div>
              <p className="text-[11px] text-black/30">リクエスト</p>
              <p className="text-xs font-semibold text-black">{totalRequests.toLocaleString()} <span className="font-normal text-black/30">件</span></p>
            </div>
            {u.lastLoginAt ? (
              <div>
                <p className="text-[11px] text-black/30">最終ログイン</p>
                <p className="text-xs text-black/60">{formatDistanceToNow(new Date(u.lastLoginAt), { locale: ja, addSuffix: true })}</p>
              </div>
            ) : (
              <div>
                <p className="text-[11px] text-black/30">最終ログイン</p>
                <p className="text-xs text-black/30">—</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={e => { e.stopPropagation(); onBan(u.id, u.isActive); }}
              className={`flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-lg border transition-colors ${u.isActive ? "border-red-200 text-red-400 hover:bg-red-50" : "border-black/10 text-black/40 hover:bg-black/5"}`}
            >
              {u.isActive ? <><ShieldOff className="w-3 h-3" />無効化</> : <><ShieldCheck className="w-3 h-3" />有効化</>}
            </button>
            {open ? <ChevronUp className="w-4 h-4 text-black/30" /> : <ChevronDown className="w-4 h-4 text-black/30" />}
          </div>
        </div>
      </div>

      {open && (
        <div className="px-5 pb-5 bg-black/[0.01] border-t border-black/5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-5">
            {/* ログイン情報 */}
            <div>
              <p className="text-[11px] font-semibold text-black/40 uppercase tracking-wider mb-3 flex items-center gap-1.5"><LogIn className="w-3 h-3" /> ログイン情報</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">最終ログイン</p>
                    <p className="text-xs text-black/60">{u.lastLoginAt ? format(new Date(u.lastLoginAt), "yyyy/MM/dd HH:mm:ss", { locale: ja }) : "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">アクセス地域</p>
                    <p className="text-xs text-black/70 font-medium">{u.lastLoginLocation || "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Wifi className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">IPアドレス</p>
                    <p className="text-xs font-mono text-black/50">{u.lastLoginIp || "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <DeviceIcon className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">デバイス</p>
                    <p className="text-xs text-black/60">{u.lastLoginDevice ? device.label : "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <LogIn className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">ログイン回数</p>
                    <p className="text-xs text-black/60">{(u.loginCount ?? 0).toLocaleString()} 回</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CreditCard className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">登録日</p>
                    <p className="text-xs text-black/60">{u.createdAt ? format(new Date(u.createdAt), "yyyy/MM/dd", { locale: ja }) : "—"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Globe className="w-3.5 h-3.5 text-black/25 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] text-black/30">認証方式</p>
                    <p className="text-xs text-black/60 capitalize">{u.oauthProvider ?? "パスワード"}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* クレジット情報 */}
            <div>
              <p className="text-[11px] font-semibold text-black/40 uppercase tracking-wider mb-3 flex items-center gap-1.5"><CreditCard className="w-3 h-3" /> クレジット</p>
              <div className="space-y-2">
                <div>
                  <p className="text-[11px] text-black/30">現在の残高</p>
                  <p className="text-base font-bold text-black">{(u.balance ?? 0).toLocaleString()} <span className="text-xs font-normal text-black/30">クレジット</span></p>
                </div>
                <div>
                  <p className="text-[11px] text-black/30">累計消費</p>
                  <p className="text-sm font-semibold text-black/70">{(u.lifetimeUsed ?? 0).toLocaleString()} cr</p>
                </div>
                <div>
                  <p className="text-[11px] text-black/30">累計購入</p>
                  <p className="text-sm font-semibold text-black/70">{(u.lifetimePurchased ?? 0).toLocaleString()} cr</p>
                </div>
                {(u.lifetimePurchased ?? 0) > 0 && (
                  <div>
                    <p className="text-[11px] text-black/30">消費率</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="flex-1 bg-black/5 rounded-full h-1.5">
                        <div
                          className="h-full bg-black/30 rounded-full"
                          style={{ width: `${Math.min(100, Math.round(((u.lifetimeUsed ?? 0) / (u.lifetimePurchased ?? 1)) * 100))}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-black/40">{Math.min(100, Math.round(((u.lifetimeUsed ?? 0) / (u.lifetimePurchased ?? 1)) * 100))}%</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 利用統計 */}
            <div>
              <p className="text-[11px] font-semibold text-black/40 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Activity className="w-3 h-3" /> 利用統計</p>
              <UsageBar stats={userStats} />
            </div>
          </div>

          {/* 最近のアクティビティ */}
          {userLogs.length > 0 && (
            <div className="mt-5">
              <p className="text-[11px] font-semibold text-black/40 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Activity className="w-3 h-3" /> 最近のリクエスト</p>
              <div className="bg-white border border-black/6 rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-black/5">
                      <th className="text-left text-[10px] font-semibold text-black/30 px-3 py-2 uppercase tracking-wider">種別</th>
                      <th className="text-left text-[10px] font-semibold text-black/30 px-3 py-2 uppercase tracking-wider">ステータス</th>
                      <th className="text-right text-[10px] font-semibold text-black/30 px-3 py-2 uppercase tracking-wider">消費 cr</th>
                      <th className="text-right text-[10px] font-semibold text-black/30 px-3 py-2 uppercase tracking-wider">日時</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userLogs.map((log: any, i: number) => {
                      const Icon = REQUEST_TYPE_ICONS[log.requestType] ?? Activity;
                      return (
                        <tr key={i} className="border-b border-black/4 last:border-0 hover:bg-black/[0.01]">
                          <td className="px-3 py-2">
                            <span className="flex items-center gap-1.5 text-black/60">
                              <Icon className="w-3 h-3" />
                              {REQUEST_TYPE_LABELS[log.requestType] ?? log.requestType}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[log.status] ?? "bg-black/5 text-black/40"}`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right text-black/50 font-mono">{Number(log.creditUsed ?? 0).toFixed(1)}</td>
                          <td className="px-3 py-2 text-right text-black/30">
                            {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { locale: ja, addSuffix: true }) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const FILTERS = [
  { key: "all", label: "すべて", icon: Users },
  { key: "active", label: "有効", icon: UserCheck },
  { key: "inactive", label: "無効", icon: UserX },
  { key: "admin", label: "管理者", icon: Shield },
];

export default function AdminUserAudit() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    const q = new URLSearchParams({ search, page: String(page), status: statusFilter });
    fetch(`/api/admin/user-audit?${q}`, {
      headers: { Authorization: `Bearer ${tk()}` }
    }).then(async r => {
      const ct = r.headers.get("content-type") ?? "";
      if (!ct.includes("application/json")) {
        throw new Error(`Server error: ${r.status}`);
      }
      return r.json();
    }).then(setData).catch(e => console.error("user-audit fetch error:", e)).finally(() => setLoading(false));
  }, [search, page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleBan = async (userId: number, isActive: boolean) => {
    await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    toast({ title: isActive ? "ユーザーを無効化しました" : "ユーザーを有効化しました" });
    load();
  };

  const users = data?.users ?? [];
  const usageStats = data?.usageStats ?? [];
  const recentLogs = data?.recentLogs ?? [];

  return (
    <AdminLayout>
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-black flex items-center gap-2">
            <UserCheck className="w-5 h-5" /> ユーザー監査
          </h1>
          <p className="text-black/40 text-sm mt-1">ログイン記録・IPアドレス・利用統計・アカウント状態を管理</p>
        </div>
        <button onClick={load} className="flex items-center gap-1.5 text-xs text-black/40 hover:text-black border border-black/10 hover:border-black/20 px-3 py-1.5 rounded-lg transition-colors">
          <RefreshCw className="w-3.5 h-3.5" /> 更新
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard icon={Users} label="総ユーザー数" value={(data?.total ?? 0).toLocaleString()} sub="全アカウント" />
        <StatCard icon={UserCheck} label="有効ユーザー" value={(data?.activeCount ?? 0).toLocaleString()} sub="アクティブ" />
        <StatCard icon={UserX} label="無効ユーザー" value={((data?.total ?? 0) - (data?.activeCount ?? 0)).toLocaleString()} sub="BAN済み" />
        <StatCard icon={Shield} label="管理者" value={(data?.adminCount ?? 0).toLocaleString()} sub="Adminロール" />
      </div>

      {/* Filter + Search */}
      <div className="bg-white border border-black/8 rounded-2xl p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex gap-1.5">
          {FILTERS.map(f => {
            const Icon = f.icon;
            return (
              <button
                key={f.key}
                onClick={() => { setStatusFilter(f.key); setPage(1); }}
                className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${statusFilter === f.key ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}
              >
                <Icon className="w-3 h-3" />
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="relative ml-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="名前・メールで検索..."
            className="pl-9 pr-4 py-1.5 text-xs bg-black/3 border border-black/8 rounded-lg focus:outline-none focus:border-black/20 w-52"
          />
        </div>
      </div>

      {/* User List */}
      <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
        <div className="px-5 py-3 border-b border-black/6 flex items-center justify-between">
          <p className="text-xs font-semibold text-black/40">
            {statusFilter === "all" ? "全ユーザー" : FILTERS.find(f => f.key === statusFilter)?.label} — {(data?.total ?? 0).toLocaleString()} 件
          </p>
          <p className="text-xs text-black/30">クリックで詳細表示</p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-black/30">読み込み中...</div>
        ) : users.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-8 h-8 text-black/15 mx-auto mb-3" />
            <p className="text-sm text-black/30">該当するユーザーがいません</p>
          </div>
        ) : (
          <div>
            {users.map((u: any) => (
              <UserRow
                key={u.id}
                u={u}
                recentLogs={recentLogs}
                usageStats={usageStats}
                onBan={handleBan}
              />
            ))}
          </div>
        )}

        {(data?.total ?? 0) > 20 && (
          <div className="px-5 py-3 border-t border-black/6 flex items-center justify-between">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors"
            >前へ</button>
            <span className="text-xs text-black/40">
              {page} / {Math.ceil((data?.total ?? 0) / 20)} ページ
            </span>
            <button
              onClick={() => setPage(p => p + 1)}
              disabled={page >= Math.ceil((data?.total ?? 0) / 20)}
              className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors"
            >次へ</button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
