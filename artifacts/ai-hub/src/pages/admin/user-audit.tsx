import { useState, useEffect, useCallback } from "react";
import { AdminLayout } from "@/components/layout";
import { Search, UserCheck, ShieldOff, ShieldCheck, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

export default function AdminUserAudit() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/admin/user-audit?search=${encodeURIComponent(search)}&page=${page}`, {
      headers: { Authorization: `Bearer ${tk()}` }
    }).then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, [search, page]);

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
  const recentLogs = data?.recentLogs ?? [];

  const getRecentActivity = (userId: number) => {
    const userLogs = recentLogs.filter((l: any) => l.userId === userId).slice(0, 3);
    return userLogs;
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <UserCheck className="w-5 h-5" /> ユーザー監査
        </h1>
        <p className="text-black/40 text-sm mt-1">ユーザーの行動履歴・アカウント状態・不審アクティビティ確認</p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-black/30" />
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="名前・メールアドレスで検索..."
          className="w-full max-w-md pl-10 pr-4 py-2.5 bg-white border border-black/10 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-black/20"
        />
      </div>

      {/* Users List */}
      <div className="bg-white border border-black/8 rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-black/6 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-black">ユーザー一覧</h3>
          <span className="text-xs text-black/40">全 {(data?.total ?? 0).toLocaleString()} 件</span>
        </div>
        {loading ? (
          <div className="py-16 text-center text-black/30 text-sm">読み込み中...</div>
        ) : (
          <div className="divide-y divide-black/4">
            {users.length === 0 ? (
              <div className="py-16 text-center text-black/30 text-sm">ユーザーなし</div>
            ) : users.map((u: any) => {
              const activity = getRecentActivity(u.id);
              return (
                <div key={u.id} className="px-5 py-4 hover:bg-black/1 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${u.isActive ? "bg-black text-white" : "bg-black/10 text-black/40"}`}>
                        {(u.name ?? u.email ?? "?").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm text-black">{u.name ?? "（名前なし）"}</p>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${u.role === "admin" ? "bg-black text-white" : "bg-black/6 text-black/40"}`}>
                            {u.role === "admin" ? "管理者" : "一般"}
                          </span>
                          {!u.isActive && <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold bg-red-50 text-red-500">無効</span>}
                        </div>
                        <p className="text-xs text-black/40">{u.email}</p>
                        <p className="text-xs text-black/30 mt-0.5">登録: {u.createdAt ? new Date(u.createdAt).toLocaleDateString("ja-JP") : "—"} ｜ 残高: {(u.balance ?? 0).toLocaleString()} cr ｜ 累計消費: {(u.lifetimeUsed ?? 0).toLocaleString()} cr</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {activity.length > 0 && (
                        <div className="hidden md:flex items-center gap-1 text-xs text-black/30">
                          <Activity className="w-3 h-3" />
                          <span>最近: {activity.map((a: any) => a.type).join(", ")}</span>
                        </div>
                      )}
                      <button
                        onClick={() => handleBan(u.id, u.isActive)}
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${u.isActive ? "border-red-200 text-red-500 hover:bg-red-50" : "border-black/10 text-black/50 hover:bg-black/5"}`}
                      >
                        {u.isActive ? <><ShieldOff className="w-3.5 h-3.5" />無効化</> : <><ShieldCheck className="w-3.5 h-3.5" />有効化</>}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {/* Pagination */}
        {data?.total > 20 && (
          <div className="px-5 py-3 border-t border-black/6 flex items-center justify-between">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg">前へ</button>
            <span className="text-xs text-black/40">{page} / {Math.ceil(data.total / 20)}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(data.total / 20)} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg">次へ</button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
