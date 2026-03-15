import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { MessageSquare, Search, InboxIcon, Send, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

const token = () => localStorage.getItem("token");

const STATUS_LABEL: Record<string, string> = { open: "未対応", in_progress: "対応中", resolved: "解決済み", closed: "クローズ" };
const STATUS_CLS: Record<string, string> = {
  open: "bg-black text-white", in_progress: "bg-black/20 text-black", resolved: "bg-black/8 text-black/50", closed: "bg-black/5 text-black/30",
};

export default function AdminSupport() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any>(null);
  const [adminNote, setAdminNote] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [sendReply, setSendReply] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
    fetch(`/api/admin/support${q}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  };
  useEffect(load, [statusFilter]);

  const tickets = (data?.tickets ?? []).filter((t: any) =>
    !search || t.email?.toLowerCase().includes(search.toLowerCase()) || t.subject?.toLowerCase().includes(search.toLowerCase())
  );

  const openCount = (data?.tickets ?? []).filter((t: any) => t.status === "open").length;
  const inProgCount = (data?.tickets ?? []).filter((t: any) => t.status === "in_progress").length;

  const handleUpdateStatus = async (id: number, status: string) => {
    setSaving(true);
    try {
      const body: any = { status, ...(adminNote ? { adminNote } : {}) };
      if (sendReply && replyContent.trim()) {
        body.replyEmail = selected.email;
        body.replyContent = replyContent.trim();
      }
      const res = await fetch(`/api/admin/support/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("更新に失敗しました");
      toast({ title: "更新しました", description: sendReply && replyContent.trim() ? "返信メールを送信しました" : undefined });
      setSelected(null); setAdminNote(""); setReplyContent(""); setSendReply(false); load();
    } catch { toast({ title: "エラー", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">サポート管理</h1>
        <p className="text-black/40 text-sm mt-1">ユーザーからの問い合わせに対応</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: "未対応", value: openCount.toString(), cls: "border-black" },
          { label: "対応中", value: inProgCount.toString(), cls: "border-black/20" },
          { label: "解決済み", value: (data?.tickets ?? []).filter((t: any) => t.status === "resolved").length.toString(), cls: "border-black/8" },
          { label: "総数", value: (data?.total ?? 0).toString(), cls: "border-black/8" },
        ].map((c, i) => (
          <div key={i} className={`bg-white border-2 ${c.cls} rounded-2xl p-4`}>
            <div className="text-xs text-black/40 font-medium">{c.label}</div>
            <div className="text-2xl font-bold text-black">{loading ? "—" : c.value}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        <div className="p-4 border-b border-black/8 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            {["all", "open", "in_progress", "resolved", "closed"].map(v => (
              <button key={v} onClick={() => setStatusFilter(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${statusFilter === v ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}>
                {v === "all" ? "すべて" : STATUS_LABEL[v]}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="メール・件名検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-48" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center">
            <InboxIcon className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">チケットがありません</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {tickets.map((t: any) => (
              <div key={t.id} onClick={() => { setSelected(t); setAdminNote(t.adminNote || ""); setReplyContent(""); setSendReply(false); }} className="p-4 hover:bg-black/2 transition-colors cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${STATUS_CLS[t.status] || "bg-black/5 text-black/40"}`}>{STATUS_LABEL[t.status]}</span>
                      <span className="text-xs text-black/40">{t.category}</span>
                      <span className="text-[10px] text-black/30">{t.createdAt ? format(new Date(t.createdAt), "MM/dd HH:mm", { locale: ja }) : ""}</span>
                    </div>
                    <div className="text-sm font-medium text-black">{t.subject}</div>
                    <div className="text-xs text-black/40 mt-0.5">{t.email}</div>
                    <div className="text-xs text-black/50 mt-1 line-clamp-2">{t.body}</div>
                  </div>
                  <span className="text-[10px] text-black/30">#{t.id}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${STATUS_CLS[selected.status]}`}>{STATUS_LABEL[selected.status]}</span>
                  <span className="text-xs text-black/40">#{selected.id} · {selected.category}</span>
                </div>
                <h2 className="text-base font-bold text-black">{selected.subject}</h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Mail className="w-3 h-3 text-black/30" />
                  <p className="text-xs text-black/40">{selected.email} · {selected.createdAt ? format(new Date(selected.createdAt), "yyyy/MM/dd HH:mm", { locale: ja }) : ""}</p>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="text-black/30 hover:text-black transition-colors text-lg leading-none p-1">×</button>
            </div>

            <div className="bg-black/3 rounded-xl p-4 mb-4">
              <p className="text-sm text-black/70 whitespace-pre-wrap">{selected.body}</p>
            </div>

            <div className="mb-4">
              <label className="text-xs font-medium text-black/50 mb-1 block">管理者メモ（内部用・ユーザーには表示されません）</label>
              <textarea value={adminNote} onChange={e => setAdminNote(e.target.value)} rows={2} placeholder="内部メモ" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30 resize-none" />
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer mb-2">
                <input type="checkbox" checked={sendReply} onChange={e => setSendReply(e.target.checked)} className="rounded" />
                <span className="text-xs font-medium text-black/60">返信メールをユーザーに送信する</span>
                <Send className="w-3.5 h-3.5 text-black/40" />
              </label>
              {sendReply && (
                <textarea
                  value={replyContent}
                  onChange={e => setReplyContent(e.target.value)}
                  rows={4}
                  placeholder={`${selected.email} への返信内容を入力...`}
                  className="w-full px-3 py-2 text-sm border border-black rounded-lg focus:outline-none resize-none"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {["in_progress", "resolved", "closed"].map(s => (
                <button key={s} onClick={() => handleUpdateStatus(selected.id, s)} disabled={saving || selected.status === s}
                  className="py-2 text-xs border border-black/10 rounded-lg hover:bg-black/5 disabled:opacity-40 transition-colors">
                  {STATUS_LABEL[s]}に変更
                </button>
              ))}
              <button onClick={() => setSelected(null)} className="py-2 text-xs bg-black text-white rounded-lg hover:bg-black/80 transition-colors">閉じる</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
