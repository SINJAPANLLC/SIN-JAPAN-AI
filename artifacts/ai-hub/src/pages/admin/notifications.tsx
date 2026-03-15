import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { BellRing, Plus, Send, Users, Megaphone, Mail, Smartphone, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

const TYPE_OPTIONS = [
  { value: "banner", label: "バナー通知", icon: Megaphone, desc: "サイト上部に表示" },
  { value: "popup", label: "ポップアップ", icon: Megaphone, desc: "ダイアログで表示" },
  { value: "email", label: "メール配信", icon: Mail, desc: "登録メールへ送信" },
  { value: "push", label: "プッシュ通知", icon: Smartphone, desc: "ブラウザ通知" },
];

const TARGET_OPTIONS = [
  { value: "all", label: "全ユーザー" },
  { value: "free", label: "無料プランのみ" },
  { value: "paid", label: "有料プランのみ" },
  { value: "admin", label: "管理者のみ" },
];

export default function AdminNotifications() {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [sending, setSending] = useState(false);

  const [form, setForm] = useState({
    title: "", content: "", type: "banner", target: "all", scheduledAt: "",
  });

  const load = () => {
    fetch("/api/admin/announcements", { headers: { Authorization: `Bearer ${tk()}` } })
      .then(r => r.json()).then(d => setAnnouncements(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleSend = async () => {
    if (!form.title || !form.content) { toast({ title: "タイトルと内容を入力してください", variant: "destructive" }); return; }
    setSending(true);
    await fetch("/api/admin/announcements", {
      method: "POST",
      headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, isActive: true }),
    });
    toast({ title: "通知を作成しました" });
    setForm({ title: "", content: "", type: "banner", target: "all", scheduledAt: "" });
    setShowForm(false);
    setSending(false);
    load();
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${tk()}` } });
    toast({ title: "削除しました" });
    load();
  };

  const typeLabel = (t: string) => TYPE_OPTIONS.find(o => o.value === t)?.label ?? t;
  const targetLabel = (t: string) => TARGET_OPTIONS.find(o => o.value === t)?.label ?? t;

  return (
    <AdminLayout>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-black flex items-center gap-2"><BellRing className="w-5 h-5" /> 通知管理</h1>
          <p className="text-black/40 text-sm mt-1">プッシュ通知・バナー・メール配信の作成・管理</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 bg-black text-white text-xs font-medium px-4 py-2.5 rounded-xl hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" /> 通知を作成
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <div className="bg-white border border-black/10 rounded-2xl p-6 mb-6">
          <h3 className="text-sm font-semibold text-black mb-4">新規通知作成</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            {/* Type */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">通知タイプ</label>
              <div className="grid grid-cols-2 gap-2">
                {TYPE_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => setForm(f => ({ ...f, type: opt.value }))}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-xs transition-all text-left ${form.type === opt.value ? "border-black bg-black text-white" : "border-black/10 hover:border-black/30 text-black/60"}`}>
                    <opt.icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
            {/* Target */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">配信対象</label>
              <div className="grid grid-cols-2 gap-2">
                {TARGET_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => setForm(f => ({ ...f, target: opt.value }))}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs transition-all ${form.target === opt.value ? "border-black bg-black text-white" : "border-black/10 hover:border-black/30 text-black/60"}`}>
                    <Users className="w-3.5 h-3.5" /> {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-3 mb-4">
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">タイトル</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="通知タイトル"
                className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">内容</label>
              <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                placeholder="通知の本文を入力..." rows={3}
                className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">配信予定日時（空欄で即時）</label>
              <input type="datetime-local" value={form.scheduledAt} onChange={e => setForm(f => ({ ...f, scheduledAt: e.target.value }))}
                className="bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={handleSend} disabled={sending}
              className="flex items-center gap-2 bg-black text-white text-sm font-medium px-5 py-2.5 rounded-xl hover:bg-black/80 disabled:opacity-50 transition-colors">
              <Send className="w-4 h-4" /> {sending ? "送信中..." : "送信する"}
            </button>
            <button onClick={() => setShowForm(false)} className="text-sm text-black/40 hover:text-black px-4 py-2.5 rounded-xl border border-black/10 transition-colors">キャンセル</button>
          </div>
        </div>
      )}

      {/* Notification History */}
      <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-black/6">
          <h3 className="text-sm font-semibold text-black">配信履歴</h3>
        </div>
        {loading ? (
          <div className="py-16 text-center text-black/30 text-sm">読み込み中...</div>
        ) : announcements.length === 0 ? (
          <div className="py-16 text-center text-black/30 text-sm">通知なし</div>
        ) : (
          <div className="divide-y divide-black/4">
            {announcements.map((a: any) => (
              <div key={a.id} className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-black/1">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-black/6 text-black/50 font-medium">{typeLabel(a.type ?? "banner")}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-black/4 text-black/40">{targetLabel(a.target ?? "all")}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.isActive ? "bg-black text-white" : "bg-black/6 text-black/40"}`}>{a.isActive ? "有効" : "無効"}</span>
                  </div>
                  <p className="font-semibold text-sm text-black">{a.title}</p>
                  <p className="text-xs text-black/50 mt-0.5 line-clamp-2">{a.content}</p>
                  <p className="text-xs text-black/30 mt-1">{a.createdAt ? new Date(a.createdAt).toLocaleString("ja-JP") : ""}</p>
                </div>
                <button onClick={() => handleDelete(a.id)} className="text-black/20 hover:text-red-400 transition-colors shrink-0 mt-1">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
