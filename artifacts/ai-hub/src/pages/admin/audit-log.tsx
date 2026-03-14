import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { FileText, Search, Filter } from "lucide-react";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

const token = () => localStorage.getItem("token");

const ACTION_LABELS: Record<string, string> = {
  user_ban: "ユーザーBAN",
  user_update: "ユーザー更新",
  credit_adjust: "クレジット調整",
  plan_update: "プラン更新",
  settings_update: "設定更新",
  flag_toggle: "フラグ切替",
  login: "ログイン",
};

export default function AdminAuditLog() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = (p = 1) => {
    setLoading(true);
    const q = new URLSearchParams({ page: String(p) });
    if (actionFilter !== "all") q.set("action", actionFilter);
    fetch(`/api/admin/audit-log?${q}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  };
  useEffect(() => { load(page); }, [page, actionFilter]);

  const logs = (data?.logs ?? []).filter((l: any) =>
    !search || l.action?.toLowerCase().includes(search.toLowerCase()) ||
    l.adminId?.includes(search) || l.targetType?.includes(search) ||
    l.targetId?.includes(search)
  );

  const parseMetadata = (json: string) => {
    try { return JSON.parse(json || "{}"); } catch { return {}; }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">監査ログ</h1>
        <p className="text-black/40 text-sm mt-1">管理者操作の全履歴を記録・検索</p>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        <div className="p-4 border-b border-black/8 flex flex-wrap gap-3 items-center">
          <div className="flex gap-2 flex-wrap">
            {["all", "credit_adjust", "user_update", "user_ban", "plan_update", "settings_update", "flag_toggle"].map(v => (
              <button key={v} onClick={() => { setActionFilter(v); setPage(1); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${actionFilter === v ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}>
                {v === "all" ? "すべて" : ACTION_LABELS[v] || v}
              </button>
            ))}
          </div>
          <div className="relative ml-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="アクション・ID検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-48" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">ログがありません</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["日時", "管理者ID", "アクション", "対象種別", "対象ID", "詳細"].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log: any) => {
                  const meta = parseMetadata(log.metadataJson);
                  const hasDetail = Object.keys(meta).length > 0;
                  return (
                    <>
                      <tr key={log.id} className={`border-b border-black/5 hover:bg-black/2 transition-colors ${hasDetail ? "cursor-pointer" : ""}`} onClick={() => hasDetail && setExpanded(expanded === log.id ? null : log.id)}>
                        <td className="px-4 py-3 text-xs text-black/50 whitespace-nowrap">
                          {log.createdAt ? format(new Date(log.createdAt), "MM/dd HH:mm:ss", { locale: ja }) : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-black/50">{log.adminId || "—"}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs font-medium text-black bg-black/5 px-2 py-0.5 rounded-full">
                            {ACTION_LABELS[log.action] || log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-black/50">{log.targetType || "—"}</td>
                        <td className="px-4 py-3 text-xs font-mono text-black/40">{log.targetId || "—"}</td>
                        <td className="px-4 py-3 text-xs text-black/30">
                          {hasDetail ? (expanded === log.id ? "▲ 折りたたむ" : "▼ 詳細") : "—"}
                        </td>
                      </tr>
                      {expanded === log.id && hasDetail && (
                        <tr key={`${log.id}-detail`} className="border-b border-black/5 bg-black/2">
                          <td colSpan={6} className="px-4 py-3">
                            <pre className="text-[10px] font-mono text-black/60 whitespace-pre-wrap overflow-auto max-h-32">
                              {JSON.stringify(meta, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-4 border-t border-black/8 flex items-center gap-3">
          <button onClick={() => { if (page > 1) setPage(p => p - 1); }} disabled={page === 1} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors">前へ</button>
          <span className="text-xs text-black/40">ページ {page} · 計 {data?.total ?? 0}件</span>
          <button onClick={() => setPage(p => p + 1)} disabled={(data?.logs?.length ?? 0) < 100} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors">次へ</button>
        </div>
      </div>
    </AdminLayout>
  );
}
