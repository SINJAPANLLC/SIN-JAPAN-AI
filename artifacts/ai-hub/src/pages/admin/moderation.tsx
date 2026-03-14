import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Shield, Eye, Search, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

const token = () => localStorage.getItem("token");

export default function AdminModeration() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  const load = (p = 1) => {
    setLoading(true);
    fetch(`/api/admin/moderation?page=${p}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  };
  useEffect(() => { load(page); }, [page]);

  const messages = (data?.messages ?? []).filter((m: any) =>
    !search || m.userEmail?.toLowerCase().includes(search.toLowerCase()) ||
    m.userName?.toLowerCase().includes(search.toLowerCase()) ||
    m.content?.toLowerCase().includes(search.toLowerCase())
  );

  const handleBan = async (userId: number, userName: string) => {
    if (!confirm(`${userName} をBANしますか？`)) return;
    try {
      await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ isActive: false }),
      });
      toast({ title: `${userName} をBANしました` }); load(page);
    } catch { toast({ title: "エラー", variant: "destructive" }); }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">コンテンツ監査</h1>
        <p className="text-black/40 text-sm mt-1">ユーザーのメッセージ履歴を確認・対応</p>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        <div className="p-4 border-b border-black/8 flex items-center gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="ユーザー・コンテンツ検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-full" />
          </div>
          <span className="text-xs text-black/30 ml-auto">最新50件</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : messages.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">メッセージが見つかりません</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {messages.map((m: any) => (
              <div key={m.id} className="p-4 hover:bg-black/2 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold text-black">{m.userName || m.userEmail || "不明"}</span>
                      <span className="text-[10px] text-black/30">{m.createdAt ? format(new Date(m.createdAt), "MM/dd HH:mm", { locale: ja }) : ""}</span>
                      <span className="text-[10px] text-black/20">会話 #{m.conversationId}</span>
                    </div>
                    <p className={`text-sm text-black/70 ${expanded === m.id ? "" : "line-clamp-2"}`}>{m.content}</p>
                    {m.content?.length > 120 && (
                      <button onClick={() => setExpanded(expanded === m.id ? null : m.id)} className="text-[10px] text-black/40 hover:text-black mt-1 transition-colors">
                        {expanded === m.id ? "折りたたむ" : "もっと見る"}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {m.userId && (
                      <button onClick={() => handleBan(m.userId, m.userName || m.userEmail)} className="text-xs text-black/30 hover:text-black hover:bg-black/5 px-2 py-1 rounded transition-colors flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />BAN
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 border-t border-black/8 flex items-center gap-3">
          <button onClick={() => { if (page > 1) { setPage(p => p - 1); } }} disabled={page === 1} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors">前へ</button>
          <span className="text-xs text-black/40">ページ {page}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={(data?.messages?.length ?? 0) < 50} className="text-xs text-black/40 hover:text-black disabled:opacity-30 px-3 py-1.5 border border-black/10 rounded-lg transition-colors">次へ</button>
        </div>
      </div>
    </AdminLayout>
  );
}
