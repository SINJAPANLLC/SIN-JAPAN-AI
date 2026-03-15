import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Bell, Plus, Trash2, ToggleLeft, ToggleRight, Megaphone, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const token = () => localStorage.getItem("token");
const TYPE_LABEL: Record<string, string> = { banner: "バナー", popup: "ポップアップ", email: "メール配信" };
const TYPE_CLS: Record<string, string> = { banner: "bg-black/8 text-black", popup: "bg-black text-white", email: "bg-black/5 text-black/60" };

const EMPTY = { title: "", body: "", type: "banner", targetPlan: "", startsAt: "", endsAt: "", ctaUrl: "", ctaText: "" };

export default function AdminAnnouncements() {
  const { toast } = useToast();
  const [anns, setAnns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/announcements", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setAnns).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleCreate = async () => {
    if (!form.title || !form.body) return;
    if (form.type === "email" && !confirm(`このお知らせを${form.targetPlan ? `「${form.targetPlan}」プランの` : "全"}ユーザーにメール配信します。よろしいですか？`)) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({
          ...form,
          targetPlan: form.targetPlan || null,
          startsAt: form.startsAt || null,
          endsAt: form.endsAt || null,
          ctaUrl: form.ctaUrl || null,
          ctaText: form.ctaText || null,
        }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      const json = await r.json();
      toast({
        title: "お知らせを作成しました",
        description: json.emailQueued ? "メール配信をキューに追加しました" : undefined,
      });
      setShowCreate(false); setForm({ ...EMPTY }); load();
    } catch (e: any) { toast({ title: "エラー", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleToggle = async (ann: any) => {
    await fetch(`/api/admin/announcements/${ann.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ isActive: !ann.isActive }),
    });
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このお知らせを削除しますか？")) return;
    await fetch(`/api/admin/announcements/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    toast({ title: "削除しました" }); load();
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-black">お知らせ配信</h1>
          <p className="text-black/40 text-sm mt-1">バナー・ポップアップ・メールでユーザーに通知</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" />お知らせ作成
        </button>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : anns.length === 0 ? (
          <div className="p-12 text-center">
            <Megaphone className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">お知らせがまだありません</p>
            <p className="text-xs text-black/30 mt-1">「お知らせ作成」から追加してください</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {anns.map((ann: any) => (
              <div key={ann.id} className={`p-4 flex items-start gap-4 hover:bg-black/2 transition-colors ${!ann.isActive ? "opacity-50" : ""}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${TYPE_CLS[ann.type] || "bg-black/5 text-black/40"}`}>{TYPE_LABEL[ann.type]}</span>
                    {ann.targetPlan && <span className="text-[10px] text-black/40 bg-black/5 px-2 py-0.5 rounded-full">{ann.targetPlan}</span>}
                    <span className="text-[10px] text-black/30">{ann.createdAt ? format(new Date(ann.createdAt), "yyyy/MM/dd HH:mm") : ""}</span>
                  </div>
                  <div className="text-sm font-semibold text-black">{ann.title}</div>
                  <div className="text-xs text-black/50 mt-0.5 line-clamp-2">{ann.body}</div>
                  {(ann.startsAt || ann.endsAt) && (
                    <div className="text-[10px] text-black/30 mt-1">
                      {ann.startsAt ? `${format(new Date(ann.startsAt), "MM/dd")} 〜` : "〜"} {ann.endsAt ? format(new Date(ann.endsAt), "MM/dd") : ""}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {ann.type !== "email" && (
                    <button onClick={() => handleToggle(ann)} className="text-black/40 hover:text-black transition-colors">
                      {ann.isActive ? <ToggleRight className="w-5 h-5 text-black" /> : <ToggleLeft className="w-5 h-5" />}
                    </button>
                  )}
                  <button onClick={() => handleDelete(ann.id)} className="p-1 text-black/20 hover:text-black transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-bold text-black mb-5">お知らせ作成</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">タイトル</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="お知らせのタイトル" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">本文</label>
                <textarea value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="お知らせの内容..." rows={4} className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30 resize-none" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">配信方法</label>
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30 bg-white">
                  <option value="banner">バナー（画面上部に表示）</option>
                  <option value="popup">ポップアップ（モーダル表示）</option>
                  <option value="email">メール配信（ユーザーに一斉送信）</option>
                </select>
                {form.type === "email" && (
                  <div className="mt-2 flex items-start gap-2 p-2 bg-black/3 rounded-lg">
                    <Mail className="w-3.5 h-3.5 text-black/40 mt-0.5 flex-shrink-0" />
                    <p className="text-[11px] text-black/50 leading-snug">作成時に対象ユーザー全員にメールを送信します。後からキャンセルはできません。</p>
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">対象プラン (任意・空=全員)</label>
                <input value={form.targetPlan} onChange={e => setForm(p => ({ ...p, targetPlan: e.target.value }))} placeholder="pro, enterprise など" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              {form.type !== "banner" && (
                <>
                  <div>
                    <label className="text-xs font-medium text-black/50 mb-1 block">CTAボタンURL (任意)</label>
                    <input value={form.ctaUrl} onChange={e => setForm(p => ({ ...p, ctaUrl: e.target.value }))} placeholder="https://sinjapanai.com/..." className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-black/50 mb-1 block">CTAボタンテキスト (任意)</label>
                    <input value={form.ctaText} onChange={e => setForm(p => ({ ...p, ctaText: e.target.value }))} placeholder="詳細を確認する" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
                  </div>
                </>
              )}
              {form.type !== "email" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-black/50 mb-1 block">開始日 (任意)</label>
                    <input value={form.startsAt} onChange={e => setForm(p => ({ ...p, startsAt: e.target.value }))} type="date" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-black/50 mb-1 block">終了日 (任意)</label>
                    <input value={form.endsAt} onChange={e => setForm(p => ({ ...p, endsAt: e.target.value }))} type="date" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => { setShowCreate(false); setForm({ ...EMPTY }); }} className="flex-1 py-2 text-sm border border-black/10 rounded-lg hover:bg-black/5 transition-colors">キャンセル</button>
              <button onClick={handleCreate} disabled={saving} className="flex-1 py-2 text-sm bg-black text-white rounded-lg hover:bg-black/80 transition-colors disabled:opacity-50">
                {saving ? "作成中..." : form.type === "email" ? "作成して配信" : "作成"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
