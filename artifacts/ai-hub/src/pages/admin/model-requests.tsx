import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { CheckCircle, XCircle, Clock, MessageSquare, Key } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

interface ModelRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  requestType: "new_model" | "model_provider" | "app_provider";
  apiEndpoint: string | null;
  providerCostInfo: string | null;
  modelName: string;
  providerName: string | null;
  useCase: string | null;
  usageType: "personal" | "commercial" | null;
  estimatedMonthlyRequests: string | null;
  externalApiKey: string | null;
  appUrl: string | null;
  modelIconBase64: string | null;
  status: "pending" | "approved" | "rejected";
  adminNote: string | null;
  createdAt: string;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-600"><CheckCircle className="w-3 h-3" />承認済み</span>;
  if (status === "rejected") return <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-500"><XCircle className="w-3 h-3" />却下</span>;
  return <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-black/6 text-black/50"><Clock className="w-3 h-3" />審査中</span>;
}

export default function AdminModelRequests() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<ModelRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState<ModelRequest | null>(null);
  const [reviewForm, setReviewForm] = useState({ status: "approved", adminNote: "" });
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

  async function fetchRequests() {
    setLoading(true);
    try {
      const r = await fetch("/api/admin/model-requests", {
        headers: { Authorization: `Bearer ${tk()}` },
      });
      if (r.ok) setRequests(await r.json());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchRequests(); }, []);

  async function handleReview(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewModal) return;
    setSubmitting(true);
    try {
      const r = await fetch(`/api/admin/model-requests/${reviewModal.id}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify(reviewForm),
      });
      if (r.ok) {
        toast({ title: reviewForm.status === "approved" ? "承認しました" : "却下しました" });
        setReviewModal(null);
        await fetchRequests();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = requests.filter(r => filter === "all" || r.status === filter);
  const pendingCount = requests.filter(r => r.status === "pending").length;

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-black">モデル申請</h1>
          <p className="text-sm text-black/40 mt-0.5">ユーザーからのモデル追加リクエスト</p>
        </div>
        {pendingCount > 0 && (
          <span className="bg-black text-white text-xs font-bold px-2.5 py-1 rounded-full">{pendingCount} 件審査中</span>
        )}
      </div>

      <div className="flex gap-2 mb-5">
        {(["all", "pending", "approved", "rejected"] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-xl transition-colors ${filter === f ? "bg-black text-white" : "bg-black/6 text-black/50 hover:bg-black/10"}`}
          >
            {f === "all" ? "すべて" : f === "pending" ? "審査中" : f === "approved" ? "承認済み" : "却下"}
            {f !== "all" && ` (${requests.filter(r => r.status === f).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-sm text-black/30">読み込み中...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-black/8 rounded-2xl text-sm text-black/25">
          申請はありません
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(req => (
            <div key={req.id} className="bg-white border border-black/8 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-start gap-3">
                  {req.modelIconBase64 ? (
                    <img src={req.modelIconBase64} alt={req.modelName} className="w-10 h-10 rounded-xl object-cover border border-black/8 flex-shrink-0 mt-0.5" />
                  ) : req.requestType === "model_provider" ? (
                    <div className="w-10 h-10 rounded-xl border border-black/8 bg-black/4 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-black/25 text-lg font-bold">{req.modelName.charAt(0).toUpperCase()}</span>
                    </div>
                  ) : null}
                <div>
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                    <p className="text-base font-semibold text-black">{req.modelName}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      req.requestType === "model_provider" ? "bg-blue-50 text-blue-600" :
                      req.requestType === "app_provider" ? "bg-purple-50 text-purple-600" :
                      "bg-black/6 text-black/50"
                    }`}>
                      {req.requestType === "model_provider" ? "モデル提供者" : req.requestType === "app_provider" ? "アプリ提供者" : "追加希望"}
                    </span>
                    {req.providerName && (
                      <span className="text-xs bg-black/6 text-black/50 px-2 py-0.5 rounded-full">{req.providerName}</span>
                    )}
                  </div>
                  <p className="text-xs text-black/40">
                    {req.userName} ({req.userEmail}) · {new Date(req.createdAt).toLocaleDateString("ja-JP")}
                  </p>
                </div>
                </div>
                <StatusBadge status={req.status} />
              </div>

              <div className="flex flex-wrap gap-2 mb-3">
                {req.usageType && (
                  <span className={`text-xs px-2.5 py-0.5 rounded-full ${req.usageType === "commercial" ? "bg-blue-50 text-blue-600" : "bg-black/6 text-black/50"}`}>
                    {req.usageType === "commercial" ? "商用利用" : "個人利用"}
                  </span>
                )}
                {req.estimatedMonthlyRequests && (
                  <span className="text-xs bg-black/4 text-black/50 px-2.5 py-0.5 rounded-full">
                    {req.estimatedMonthlyRequests}/月
                  </span>
                )}
              </div>

              {(req.requestType === "model_provider" || req.requestType === "app_provider") && (
                <div className="mb-3 space-y-2">
                  {req.appUrl && (
                    <div className="flex items-center gap-2 bg-purple-50/60 border border-purple-100 rounded-xl px-3 py-2">
                      <span className="text-xs text-purple-500 flex-shrink-0">アプリURL</span>
                      <a href={req.appUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-mono text-purple-600 truncate hover:underline">{req.appUrl}</a>
                    </div>
                  )}
                  {req.apiEndpoint && (
                    <div className="flex items-center gap-2 bg-black/2 rounded-xl px-3 py-2">
                      <span className="text-xs text-black/40 flex-shrink-0">エンドポイント</span>
                      <span className="text-xs font-mono text-black/70 truncate">{req.apiEndpoint}</span>
                    </div>
                  )}
                  {req.externalApiKey && (
                    <div className="flex items-center gap-2 bg-blue-50/50 border border-blue-100 rounded-xl px-3 py-2">
                      <Key className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                      <span className="text-xs text-blue-600 font-mono">
                        {req.externalApiKey.slice(0, 8)}{"•".repeat(Math.min(20, req.externalApiKey.length - 8))}
                      </span>
                      <span className="text-xs text-blue-400 ml-auto">APIキー提供済み</span>
                    </div>
                  )}
                  {req.providerCostInfo && (
                    <div className="flex items-center gap-2 bg-black/2 rounded-xl px-3 py-2">
                      <span className="text-xs text-black/40 flex-shrink-0">希望コスト</span>
                      <span className="text-xs text-black/70">{req.providerCostInfo}</span>
                    </div>
                  )}
                </div>
              )}

              {req.useCase && (
                <div className="flex items-start gap-2 mb-3 bg-black/2 rounded-xl px-3 py-2">
                  <MessageSquare className="w-3.5 h-3.5 text-black/30 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-black/60">{req.useCase}</p>
                </div>
              )}

              {req.adminNote && (
                <p className="text-xs text-black/40 mb-3 italic">メモ: {req.adminNote}</p>
              )}

              {req.status === "pending" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => { setReviewModal(req); setReviewForm({ status: "approved", adminNote: "" }); }}
                    className="flex items-center gap-1.5 text-xs bg-black text-white px-3 py-1.5 rounded-xl hover:bg-black/80 transition-colors"
                  >
                    <CheckCircle className="w-3 h-3" /> 承認
                  </button>
                  <button
                    onClick={() => { setReviewModal(req); setReviewForm({ status: "rejected", adminNote: "" }); }}
                    className="flex items-center gap-1.5 text-xs border border-black/12 text-black/60 px-3 py-1.5 rounded-xl hover:bg-black/4 transition-colors"
                  >
                    <XCircle className="w-3 h-3" /> 却下
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {reviewModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
            <h3 className="text-base font-bold text-black mb-1">
              {reviewForm.status === "approved" ? "承認する" : "却下する"}
            </h3>
            <p className="text-sm text-black/50 mb-5">
              「{reviewModal.modelName}」の申請を{reviewForm.status === "approved" ? "承認" : "却下"}します
            </p>
            <form onSubmit={handleReview} className="space-y-3">
              <div>
                <label className="block text-xs text-black/40 mb-1.5">管理者メモ（任意）</label>
                <textarea
                  placeholder={reviewForm.status === "approved" ? "追加予定時期など..." : "却下理由など..."}
                  value={reviewForm.adminNote}
                  onChange={e => setReviewForm(f => ({ ...f, adminNote: e.target.value }))}
                  rows={3}
                  className="w-full rounded-xl border border-black/12 px-4 py-2.5 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 resize-none"
                />
              </div>
              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setReviewModal(null)}
                  className="px-4 py-2 text-sm text-black/40 hover:text-black transition-colors"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`px-4 py-2 text-sm rounded-xl text-white transition-colors ${
                    reviewForm.status === "approved" ? "bg-black hover:bg-black/80" : "bg-red-500 hover:bg-red-600"
                  }`}
                >
                  {submitting ? "処理中..." : reviewForm.status === "approved" ? "承認する" : "却下する"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
