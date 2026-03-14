import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Package, Edit2, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const token = () => localStorage.getItem("token");
const fmt = (v: number) => `¥${v.toLocaleString()}`;

export default function AdminPlansAdmin() {
  const { toast } = useToast();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/plans", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setPlans).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const r = await fetch(`/api/admin/plans/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({
          name: editing.name,
          description: editing.description,
          monthlyPrice: parseFloat(editing.monthlyPrice),
          includedCredits: parseInt(editing.includedCredits),
          maxRequestsPerDay: editing.maxRequestsPerDay ? parseInt(editing.maxRequestsPerDay) : null,
          canUseAgents: editing.canUseAgents,
          canUseImages: editing.canUseImages,
          canUseVideos: editing.canUseVideos,
          isActive: editing.isActive,
        }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      toast({ title: "保存完了", description: `${editing.name} を更新しました` });
      setEditing(null);
      load();
    } catch (e: any) {
      toast({ title: "エラー", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  if (loading) return <AdminLayout><div className="text-black/30 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">プラン管理</h1>
        <p className="text-black/40 text-sm mt-1">サブスクリプションプランの価格・内容を編集</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((plan) => (
          <div key={plan.id} className={`bg-white border rounded-2xl p-5 ${!plan.isActive ? "opacity-50" : "border-black/8"}`}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-1">{plan.slug}</div>
                <div className="text-base font-bold text-black">{plan.name}</div>
              </div>
              <button onClick={() => setEditing({ ...plan })} className="p-1.5 text-black/30 hover:text-black hover:bg-black/5 rounded-lg transition-colors">
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-2xl font-bold text-black mb-1">{fmt(plan.monthlyPrice)}<span className="text-sm font-normal text-black/40">/月</span></div>
            <div className="text-xs text-black/50 mb-3">{plan.includedCredits.toLocaleString()} CR 付与</div>
            <div className="space-y-1 text-xs text-black/50">
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${plan.canUseImages ? "bg-black" : "bg-black/15"}`} />
                画像生成
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${plan.canUseVideos ? "bg-black" : "bg-black/15"}`} />
                動画生成
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${plan.canUseAgents ? "bg-black" : "bg-black/15"}`} />
                エージェント
              </div>
            </div>
            {!plan.isActive && <div className="mt-3 text-[10px] text-black/30 bg-black/5 rounded-lg px-2 py-1 text-center">非公開</div>}
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-bold text-black mb-5">プラン編集: {editing.slug}</h2>
            <div className="space-y-4">
              {[
                { label: "プラン名", key: "name", type: "text" },
                { label: "説明", key: "description", type: "text" },
                { label: "月額価格 (円)", key: "monthlyPrice", type: "number" },
                { label: "付与クレジット数", key: "includedCredits", type: "number" },
                { label: "1日最大リクエスト数", key: "maxRequestsPerDay", type: "number" },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="text-xs font-medium text-black/50 mb-1 block">{label}</label>
                  <input
                    type={type} value={editing[key] ?? ""}
                    onChange={e => setEditing((p: any) => ({ ...p, [key]: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30"
                  />
                </div>
              ))}
              <div className="space-y-2">
                {[
                  { label: "画像生成を許可", key: "canUseImages" },
                  { label: "動画生成を許可", key: "canUseVideos" },
                  { label: "エージェントを許可", key: "canUseAgents" },
                  { label: "公開中", key: "isActive" },
                ].map(({ label, key }) => (
                  <label key={key} className="flex items-center gap-3 cursor-pointer">
                    <div className={`w-8 h-4.5 rounded-full transition-colors relative ${editing[key] ? "bg-black" : "bg-black/15"}`} onClick={() => setEditing((p: any) => ({ ...p, [key]: !p[key] }))}>
                      <div className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full shadow transition-all ${editing[key] ? "left-4" : "left-0.5"}`} />
                    </div>
                    <span className="text-sm text-black">{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <button onClick={() => setEditing(null)} className="flex-1 py-2 text-sm border border-black/10 rounded-lg hover:bg-black/5 transition-colors">キャンセル</button>
              <button onClick={handleSave} disabled={saving} className="flex-1 py-2 text-sm bg-black text-white rounded-lg hover:bg-black/80 transition-colors disabled:opacity-50">
                {saving ? "保存中..." : "保存"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
