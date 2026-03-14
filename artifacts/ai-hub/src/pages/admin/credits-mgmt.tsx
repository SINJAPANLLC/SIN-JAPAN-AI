import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Zap, Plus, Search, TrendingDown, TrendingUp, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const token = () => localStorage.getItem("token");

export default function AdminCreditsMgmt() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showGrant, setShowGrant] = useState(false);
  const [grantEmail, setGrantEmail] = useState("");
  const [grantAmount, setGrantAmount] = useState("100");
  const [grantNote, setGrantNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/wallets", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const wallets = (data?.wallets ?? []).filter((w: any) =>
    !search || w.userEmail?.toLowerCase().includes(search.toLowerCase()) || w.userName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalBalance = wallets.reduce((s: number, w: any) => s + (w.balance || 0), 0);
  const totalUsed = wallets.reduce((s: number, w: any) => s + (w.lifetimeUsed || 0), 0);

  const handleGrant = async () => {
    if (!grantEmail || !grantAmount) return;
    setSaving(true);
    try {
      const r = await fetch("/api/admin/credits/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ email: grantEmail, amount: parseInt(grantAmount), note: grantNote || "管理者による手動付与" }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      toast({ title: "クレジット付与完了", description: `${grantEmail} に ${grantAmount}CR を付与しました` });
      setShowGrant(false); setGrantEmail(""); setGrantAmount("100"); setGrantNote("");
      load();
    } catch (e: any) {
      toast({ title: "エラー", description: e.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-black">クレジット管理</h1>
          <p className="text-black/40 text-sm mt-1">ユーザーのクレジット残高を管理・手動付与</p>
        </div>
        <button onClick={() => setShowGrant(true)} className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" />クレジット付与
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "総残高合計", value: `${totalBalance.toLocaleString()} CR`, icon: Zap },
          { label: "累計消費合計", value: `${totalUsed.toLocaleString()} CR`, icon: TrendingDown },
          { label: "ウォレット数", value: (data?.total ?? 0).toString(), icon: Users },
        ].map((c, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center flex-shrink-0">
              <c.icon className="w-5 h-5 text-black/50" />
            </div>
            <div>
              <div className="text-xs text-black/40 font-medium">{c.label}</div>
              <div className="text-xl font-bold text-black">{loading ? "—" : c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-black/8 rounded-2xl">
        <div className="p-4 border-b border-black/8 flex items-center gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="名前・メール検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-full" />
          </div>
        </div>
        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["ユーザー", "残高", "累計購入", "累計消費", "最終更新", ""].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {wallets.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-10 text-center text-sm text-black/30">データがありません</td></tr>
                ) : wallets.map((w: any) => (
                  <tr key={w.userId} className="border-b border-black/5 hover:bg-black/2 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-black">{w.userName || "—"}</div>
                      <div className="text-[10px] text-black/40">{w.userEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-black">{(w.balance || 0).toLocaleString()} CR</td>
                    <td className="px-4 py-3 text-xs text-black/60">{(w.lifetimePurchased || 0).toLocaleString()} CR</td>
                    <td className="px-4 py-3 text-xs text-black/60">{(w.lifetimeUsed || 0).toLocaleString()} CR</td>
                    <td className="px-4 py-3 text-xs text-black/40">
                      {w.updatedAt ? new Date(w.updatedAt).toLocaleDateString("ja-JP") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => { setGrantEmail(w.userEmail); setShowGrant(true); }} className="text-xs text-black/40 hover:text-black hover:bg-black/5 px-2 py-1 rounded transition-colors">付与</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showGrant && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h2 className="text-base font-bold text-black mb-4">クレジット付与</h2>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">ユーザーのメールアドレス</label>
                <input value={grantEmail} onChange={e => setGrantEmail(e.target.value)} placeholder="user@example.com" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">付与クレジット数</label>
                <input value={grantAmount} onChange={e => setGrantAmount(e.target.value)} type="number" min="1" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">メモ（任意）</label>
                <input value={grantNote} onChange={e => setGrantNote(e.target.value)} placeholder="付与理由" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setShowGrant(false)} className="flex-1 py-2 text-sm border border-black/10 rounded-lg hover:bg-black/5 transition-colors">キャンセル</button>
              <button onClick={handleGrant} disabled={saving} className="flex-1 py-2 text-sm bg-black text-white rounded-lg hover:bg-black/80 transition-colors disabled:opacity-50">
                {saving ? "処理中..." : "付与する"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
