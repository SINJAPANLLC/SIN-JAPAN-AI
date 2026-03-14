import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Receipt, Search, TrendingUp, CheckCircle, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

const fmt = (v: number) => `¥${v.toLocaleString()}`;
const token = () => localStorage.getItem("token");

const STATUS_LABEL: Record<string, string> = { completed: "完了", pending: "処理中", failed: "失敗", refunded: "返金" };
const TYPE_LABEL: Record<string, string> = { subscription: "サブスク", credit_purchase: "クレジット" };
const STATUS_CLS: Record<string, string> = {
  completed: "bg-black/8 text-black",
  pending: "bg-black/5 text-black/50",
  failed: "bg-black/8 text-black/50",
  refunded: "bg-black/5 text-black/40",
};

export default function AdminBilling() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const q = new URLSearchParams();
    if (type !== "all") q.set("type", type);
    if (status !== "all") q.set("status", status);
    fetch(`/api/admin/billing?${q}`, { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, [type, status]);

  const transactions = (data?.transactions ?? []).filter((t: any) =>
    !search || t.userEmail?.toLowerCase().includes(search.toLowerCase()) || t.userName?.toLowerCase().includes(search.toLowerCase()) || t.squarePaymentId?.includes(search)
  );

  const totalRevenue = transactions.filter((t: any) => t.status === "completed").reduce((s: number, t: any) => s + t.amountYen, 0);
  const successCount = transactions.filter((t: any) => t.status === "completed").length;
  const successRate = transactions.length > 0 ? Math.round((successCount / transactions.length) * 100) : 0;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">課金・取引履歴</h1>
        <p className="text-black/40 text-sm mt-1">全ての決済トランザクションを確認・管理</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "表示期間の収益", value: fmt(totalRevenue), icon: TrendingUp },
          { label: "取引件数", value: transactions.length.toString(), icon: Receipt },
          { label: "成功率", value: `${successRate}%`, icon: CheckCircle },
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
            {["all", "subscription", "credit_purchase"].map(v => (
              <button key={v} onClick={() => setType(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${type === v ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}>
                {v === "all" ? "すべて" : TYPE_LABEL[v]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {["all", "completed", "pending", "failed", "refunded"].map(v => (
              <button key={v} onClick={() => setStatus(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${status === v ? "bg-black text-white" : "text-black/50 hover:bg-black/5"}`}>
                {v === "all" ? "全状態" : STATUS_LABEL[v]}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-black/30" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="メール・名前・ID検索" className="pl-8 pr-3 py-1.5 text-xs border border-black/10 rounded-lg bg-white focus:outline-none focus:border-black/30 w-48" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-black/30">読み込み中...</div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center">
            <AlertCircle className="w-8 h-8 text-black/20 mx-auto mb-3" />
            <p className="text-sm text-black/40">取引データがありません</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/8">
                  {["日時", "ユーザー", "種別", "金額", "状態", "Square ID"].map(h => (
                    <th key={h} className="text-left text-[10px] font-semibold text-black/30 uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transactions.map((t: any) => (
                  <tr key={t.id} className="border-b border-black/5 hover:bg-black/2 transition-colors">
                    <td className="px-4 py-3 text-xs text-black/50 whitespace-nowrap">
                      {t.createdAt ? format(new Date(t.createdAt), "MM/dd HH:mm", { locale: ja }) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-black">{t.userName || "—"}</div>
                      <div className="text-[10px] text-black/40">{t.userEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-black">{TYPE_LABEL[t.type] || t.type}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-black">{fmt(t.amountYen)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${STATUS_CLS[t.status] || "bg-black/5 text-black/40"}`}>
                        {STATUS_LABEL[t.status] || t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[10px] text-black/30 font-mono">{t.squarePaymentId?.slice(0, 12) || "—"}</td>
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
