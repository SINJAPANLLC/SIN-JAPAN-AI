import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { RefreshCw, Search, Users, TrendingUp, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

const token = () => localStorage.getItem("token");
const fmt = (v: number) => `¥${v.toLocaleString()}`;

const STATUS_LABEL: Record<string, string> = { active: "有効", expired: "期限切れ", canceled: "解約", trialing: "トライアル" };
const STATUS_CLS: Record<string, string> = {
  active: "bg-black text-white", expired: "bg-black/8 text-black/40",
  canceled: "bg-black/8 text-black/30", trialing: "bg-black/8 text-black/60",
};

export default function AdminSubscriptions() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState<number | null>(null);

  const load = () => {
    const q = status !== "all" ? `?status=${status}` : "";
    fetch(`/api/admin/subscriptions${q}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  };
  useEffect(load, [status]);

  const subs = (data?.subscriptions ?? []).filter((s: any) =>
    !search || s.userEmail?.toLowerCase().includes(search.toLowerCase()) || s.userName?.toLowerCase().includes(search.toLowerCase())
  );

  const active = subs.filter((s: any) => s.status === "active").length;
  const mrr = subs.filter((s: any) => s.status === "active").reduce((acc: number, s: any) => acc + Number(s.planPrice || 0), 0);

  const handleCancel = async (id: number) => {
    try {
      await fetch(`/api/admin/subscriptions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ status: "canceled", autoRenew: false }),
      });
      toast({ title: "解約完了" });
      load();
    } catch { toast({ title: "エラー", variant: "destructive" }); }
    setActionId(null);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">サブスク管理</h1>
        <p className="text-black/40 text-sm mt-1">全サブスクリプションの状態確認・管理</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "アクティブ数", value: active.toString(), icon: Users },
          { label: "表示中のMRR", value: fmt(mrr), icon: TrendingUp },
          { label: "総件数", value: (data?.total ?? 0).toString(), icon: RefreshCw },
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
        <div className="p-4 border-b border-black/8 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2">
            {["all", "active", "trialing", "canceled", "expired"].map(v => (
              <button key={v} onClick={() => setStatus(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${status === v ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}>
                {v === "all" ? "すべて" : STATUS_LABEL[v]}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="名前・メール検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-48" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["ユーザー", "プラン", "金額", "開始日", "有効期限", "状態", "自動更新", ""].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {subs.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-black/30">データがありません</td></tr>
                ) : subs.map((s: any) => (
                  <tr key={s.id} className="border-b border-black/5 hover:bg-black/2 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-black">{s.userName || "—"}</div>
                      <div className="text-[10px] text-black/40">{s.userEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-black">{s.planName || "—"}</td>
                    <td className="px-4 py-3 text-xs text-black">{fmt(Number(s.planPrice || 0))}</td>
                    <td className="px-4 py-3 text-xs text-black/50">{s.startedAt ? format(new Date(s.startedAt), "MM/dd/yy", { locale: ja }) : "—"}</td>
                    <td className="px-4 py-3 text-xs text-black/50">{s.expiresAt ? format(new Date(s.expiresAt), "MM/dd/yy", { locale: ja }) : "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${STATUS_CLS[s.status] || "bg-black/5 text-black/40"}`}>{STATUS_LABEL[s.status] || s.status}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-black/40">{s.autoRenew ? "有効" : "無効"}</td>
                    <td className="px-4 py-3">
                      {s.status === "active" && (
                        actionId === s.id ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-black/50">確認？</span>
                            <button onClick={() => handleCancel(s.id)} className="text-[10px] text-black hover:underline">解約</button>
                            <button onClick={() => setActionId(null)} className="text-[10px] text-black/40 hover:underline">戻る</button>
                          </div>
                        ) : (
                          <button onClick={() => setActionId(s.id)} className="text-xs text-black/30 hover:text-black hover:bg-black/5 px-2 py-1 rounded transition-colors">解約</button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
