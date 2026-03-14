import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Tag, Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const token = () => localStorage.getItem("token");

const TYPE_LABEL: Record<string, string> = { percent: "割引率(%)", fixed_yen: "固定割引(¥)", credits: "クレジット" };

const EMPTY_FORM = { code: "", discountType: "percent", discountValue: "10", targetPlan: "", maxUses: "", expiresAt: "", note: "" };

export default function AdminCoupons() {
  const { toast } = useToast();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/coupons", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setCoupons).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleCreate = async () => {
    if (!form.code || !form.discountValue) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({
          code: form.code,
          discountType: form.discountType,
          discountValue: parseFloat(form.discountValue),
          targetPlan: form.targetPlan || null,
          maxUses: form.maxUses ? parseInt(form.maxUses) : null,
          expiresAt: form.expiresAt || null,
          note: form.note || null,
        }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      toast({ title: "クーポン作成完了" });
      setShowCreate(false); setForm({ ...EMPTY_FORM }); load();
    } catch (e: any) { toast({ title: "エラー", description: e.message, variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleToggle = async (coupon: any) => {
    await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ isActive: !coupon.isActive }),
    });
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このクーポンを削除しますか？")) return;
    await fetch(`/api/admin/coupons/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token()}` } });
    toast({ title: "削除しました" }); load();
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-black">クーポン管理</h1>
          <p className="text-black/40 text-sm mt-1">割引コードの作成・管理</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" />クーポン作成
        </button>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : coupons.length === 0 ? (
          <div className="p-12 text-center">
            <Tag className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">クーポンがまだありません</p>
            <p className="text-xs text-black/30 mt-1">「クーポン作成」から追加してください</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["コード", "種別", "値", "使用/上限", "対象プラン", "有効期限", "状態", ""].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {coupons.map((c: any) => (
                  <tr key={c.id} className="border-b border-black/5 hover:bg-black/2 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-black">{c.code}</td>
                    <td className="px-4 py-3 text-xs text-black/60">{TYPE_LABEL[c.discountType]}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-black">
                      {c.discountType === "percent" ? `${c.discountValue}%` : c.discountType === "fixed_yen" ? `¥${c.discountValue}` : `${c.discountValue}CR`}
                    </td>
                    <td className="px-4 py-3 text-xs text-black/60">{c.usedCount}/{c.maxUses ?? "∞"}</td>
                    <td className="px-4 py-3 text-xs text-black/50">{c.targetPlan || "全プラン"}</td>
                    <td className="px-4 py-3 text-xs text-black/40">{c.expiresAt ? format(new Date(c.expiresAt), "yyyy/MM/dd") : "無期限"}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleToggle(c)} className="flex items-center gap-1 text-xs text-black/50 hover:text-black transition-colors">
                        {c.isActive ? <ToggleRight className="w-4 h-4 text-black" /> : <ToggleLeft className="w-4 h-4" />}
                        {c.isActive ? "有効" : "無効"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDelete(c.id)} className="p-1 text-black/20 hover:text-black transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-base font-bold text-black mb-5">クーポン作成</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">クーポンコード</label>
                <input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="SUMMER20" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30 font-mono uppercase" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">割引種別</label>
                <select value={form.discountType} onChange={e => setForm(p => ({ ...p, discountType: e.target.value }))} className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30 bg-white">
                  <option value="percent">割引率 (%)</option>
                  <option value="fixed_yen">固定割引 (¥)</option>
                  <option value="credits">クレジット付与</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">値</label>
                <input value={form.discountValue} onChange={e => setForm(p => ({ ...p, discountValue: e.target.value }))} type="number" min="0" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              {[
                { label: "対象プラン (任意)", key: "targetPlan", placeholder: "starter, pro など" },
                { label: "最大使用回数 (空=無制限)", key: "maxUses", placeholder: "例: 100" },
                { label: "メモ (任意)", key: "note", placeholder: "キャンペーン名など" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-black/50 mb-1 block">{label}</label>
                  <input value={(form as any)[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))} placeholder={placeholder} className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
                </div>
              ))}
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">有効期限 (任意)</label>
                <input value={form.expiresAt} onChange={e => setForm(p => ({ ...p, expiresAt: e.target.value }))} type="date" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => { setShowCreate(false); setForm({ ...EMPTY_FORM }); }} className="flex-1 py-2 text-sm border border-black/10 rounded-lg hover:bg-black/5 transition-colors">キャンセル</button>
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
