import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { ToggleLeft, ToggleRight, Plus, Trash2, Settings2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const token = () => localStorage.getItem("token");
const EMPTY = { key: "", name: "", description: "", isEnabled: false };

export default function AdminFeatureFlags() {
  const { toast } = useToast();
  const [flags, setFlags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<number | null>(null);

  const load = () => {
    fetch("/api/admin/feature-flags", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(d => setFlags(Array.isArray(d) ? d : (d.flags ?? []))).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleToggle = async (flag: any) => {
    setToggling(flag.id);
    try {
      await fetch(`/api/admin/feature-flags/${flag.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ isEnabled: !flag.isEnabled }),
      });
      load();
    } catch { toast({ title: "エラー", variant: "destructive" }); }
    finally { setToggling(null); }
  };

  const handleCreate = async () => {
    if (!form.key || !form.name) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/feature-flags", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      toast({ title: "フラグを作成しました" });
      setShowCreate(false); setForm({ ...EMPTY }); load();
    } catch (e: any) { toast({ title: "エラー", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このフラグを削除しますか？")) return;
    await fetch(`/api/admin/feature-flags/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    toast({ title: "削除しました" }); load();
  };

  const enabledCount = flags.filter(f => f.isEnabled).length;

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-black">機能フラグ</h1>
          <p className="text-black/40 text-sm mt-1">機能の有効/無効をリアルタイムで切り替え</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-black/40">{enabledCount}/{flags.length} 有効</span>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
            <Plus className="w-3.5 h-3.5" />フラグ作成
          </button>
        </div>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : flags.length === 0 ? (
          <div className="p-12 text-center">
            <Settings2 className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">機能フラグがまだありません</p>
          </div>
        ) : (
          <div className="divide-y divide-black/5">
            {flags.map((flag: any) => (
              <div key={flag.id} className="p-4 flex items-center gap-4 hover:bg-black/2 transition-colors">
                <button
                  onClick={() => handleToggle(flag)}
                  disabled={toggling === flag.id}
                  className="flex-shrink-0 transition-colors disabled:opacity-50"
                >
                  {flag.isEnabled
                    ? <ToggleRight className="w-8 h-8 text-black" />
                    : <ToggleLeft className="w-8 h-8 text-black/25" />
                  }
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-black">{flag.name}</span>
                    <span className="font-mono text-[10px] text-black/30 bg-black/5 px-1.5 py-0.5 rounded">{flag.key}</span>
                  </div>
                  {flag.description && <p className="text-xs text-black/40 mt-0.5">{flag.description}</p>}
                  <p className="text-[10px] text-black/20 mt-0.5">
                    更新: {flag.updatedAt ? format(new Date(flag.updatedAt), "yyyy/MM/dd HH:mm") : "—"}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${flag.isEnabled ? "bg-black text-white" : "bg-black/8 text-black/40"}`}>
                    {flag.isEnabled ? "有効" : "無効"}
                  </span>
                  <button onClick={() => handleDelete(flag.id)} className="p-1 text-black/20 hover:text-black transition-colors">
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
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-base font-bold text-black mb-5">機能フラグ作成</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">キー (英数字_ハイフン)</label>
                <input value={form.key} onChange={e => setForm(p => ({ ...p, key: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "_") }))} placeholder="new_feature_flag" className="w-full px-3 py-2 text-sm font-mono border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">表示名</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="新機能名" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">説明 (任意)</label>
                <input value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="この機能の説明" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <label className="flex items-center gap-3 cursor-pointer pt-1">
                <div className={`w-9 h-5 rounded-full transition-colors relative ${form.isEnabled ? "bg-black" : "bg-black/15"}`} onClick={() => setForm(p => ({ ...p, isEnabled: !p.isEnabled }))}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${form.isEnabled ? "left-4" : "left-0.5"}`} />
                </div>
                <span className="text-sm text-black">作成後すぐに有効化</span>
              </label>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => { setShowCreate(false); setForm({ ...EMPTY }); }} className="flex-1 py-2 text-sm border border-black/10 rounded-lg hover:bg-black/5 transition-colors">キャンセル</button>
              <button onClick={handleCreate} disabled={saving} className="flex-1 py-2 text-sm bg-black text-white rounded-lg hover:bg-black/80 transition-colors disabled:opacity-50">
                {saving ? "作成中..." : "作成"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
