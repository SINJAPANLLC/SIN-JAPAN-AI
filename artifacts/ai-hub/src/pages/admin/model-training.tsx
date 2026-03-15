import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { GraduationCap, Plus, Play, CheckCircle, XCircle, Clock, Loader, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");
const LS_KEY = "admin_training_jobs_v1";

interface TrainingJob {
  id: string; modelId: number; modelName: string; objective: string;
  epochs: number; status: "待機中" | "学習中" | "完了" | "失敗"; createdAt: string;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { cls: string; icon: React.ReactNode }> = {
    "完了": { cls: "bg-black/8 text-black/60", icon: <CheckCircle className="w-3 h-3" /> },
    "失敗": { cls: "bg-red-50 text-red-500", icon: <XCircle className="w-3 h-3" /> },
    "学習中": { cls: "bg-blue-50 text-blue-500", icon: <Loader className="w-3 h-3 animate-spin" /> },
    "待機中": { cls: "bg-black/4 text-black/40", icon: <Clock className="w-3 h-3" /> },
  };
  const s = map[status] ?? { cls: "bg-black/4 text-black/40", icon: <Clock className="w-3 h-3" /> };
  return <span className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full w-fit ${s.cls}`}>{s.icon}{status}</span>;
}

export default function AdminModelTraining() {
  const { toast } = useToast();
  const [models, setModels] = useState<any[]>([]);
  const [jobs, setJobs] = useState<TrainingJob[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ modelId: "", objective: "", epochs: "3", dataset: "" });

  useEffect(() => {
    fetch("/api/admin/models", { headers: { Authorization: `Bearer ${tk()}` } })
      .then(r => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then(d => setModels(Array.isArray(d) ? d : d.models ?? []))
      .catch(() => toast({ title: "モデル一覧の取得に失敗しました", variant: "destructive" }));
    try {
      const saved = localStorage.getItem(LS_KEY);
      if (saved) setJobs(JSON.parse(saved));
    } catch { /* ignore */ }
  }, []);

  const saveJobs = (j: TrainingJob[]) => { setJobs(j); localStorage.setItem(LS_KEY, JSON.stringify(j)); };

  const handleCreate = () => {
    if (!form.modelId || !form.objective) { toast({ title: "モデルと学習目標を入力してください", variant: "destructive" }); return; }
    const model = models.find(m => String(m.id) === form.modelId);
    const newJob: TrainingJob = {
      id: Math.random().toString(36).slice(2),
      modelId: Number(form.modelId), modelName: model?.name ?? "不明",
      objective: form.objective, epochs: Number(form.epochs),
      status: "待機中", createdAt: new Date().toISOString(),
    };
    saveJobs([newJob, ...jobs]);
    setForm({ modelId: "", objective: "", epochs: "3", dataset: "" });
    setShowModal(false);
    toast({ title: "学習ジョブを登録しました" });
  };

  const toggleStatus = (id: string) => {
    const statuses: TrainingJob["status"][] = ["待機中", "学習中", "完了", "失敗"];
    const updated = jobs.map(j => {
      if (j.id !== id) return j;
      const idx = statuses.indexOf(j.status);
      return { ...j, status: statuses[(idx + 1) % statuses.length] };
    });
    saveJobs(updated);
  };

  const deleteJob = (id: string) => saveJobs(jobs.filter(j => j.id !== id));

  return (
    <AdminLayout>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-black flex items-center gap-2"><GraduationCap className="w-5 h-5" /> モデル学習管理</h1>
          <p className="text-black/40 text-sm mt-1">AIモデルのファインチューニング・学習ジョブ管理</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-1.5 bg-black text-white text-xs font-medium px-4 py-2.5 rounded-xl hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" /> 学習ジョブ作成
        </button>
      </div>

      {/* Models Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {[
          { label: "登録モデル数", value: models.length },
          { label: "学習ジョブ数", value: jobs.length },
          { label: "学習中", value: jobs.filter(j => j.status === "学習中").length },
          { label: "完了ジョブ", value: jobs.filter(j => j.status === "完了").length },
        ].map((k, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-xl p-4">
            <p className="text-xs text-black/40 mb-1">{k.label}</p>
            <p className="text-2xl font-bold text-black">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Jobs List */}
      <div className="bg-white border border-black/8 rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-black/6"><h3 className="text-sm font-semibold text-black">学習ジョブ一覧</h3></div>
        {jobs.length === 0 ? (
          <div className="py-16 text-center text-black/30 text-sm">学習ジョブなし — 「学習ジョブ作成」から開始してください</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/6 bg-black/2">
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">モデル</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">学習目標</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">エポック数</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">ステータス</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">作成日時</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {jobs.map(j => (
                <tr key={j.id} className="border-b border-black/4 last:border-0 hover:bg-black/1">
                  <td className="px-5 py-3 font-medium text-black text-sm">{j.modelName}</td>
                  <td className="px-5 py-3 text-black/60 max-w-[200px] truncate">{j.objective}</td>
                  <td className="px-5 py-3 text-black/60">{j.epochs} epoch</td>
                  <td className="px-5 py-3">
                    <button onClick={() => toggleStatus(j.id)}><StatusBadge status={j.status} /></button>
                  </td>
                  <td className="px-5 py-3 text-xs text-black/40">{new Date(j.createdAt).toLocaleDateString("ja-JP")}</td>
                  <td className="px-5 py-3">
                    <div className="flex gap-2">
                      {j.status === "待機中" && (
                        <button onClick={() => toggleStatus(j.id)} className="text-black/30 hover:text-black transition-colors"><Play className="w-4 h-4" /></button>
                      )}
                      <button onClick={() => deleteJob(j.id)} className="text-black/20 hover:text-red-400 transition-colors"><X className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Models Reference */}
      <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-black/6"><h3 className="text-sm font-semibold text-black">登録モデル一覧</h3></div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/6 bg-black/2">
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">モデル名</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">モデルキー</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">クレジットコスト</th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-black/40">状態</th>
            </tr>
          </thead>
          <tbody>
            {models.slice(0, 10).map((m: any) => (
              <tr key={m.id} className="border-b border-black/4 last:border-0 hover:bg-black/1">
                <td className="px-5 py-3 font-medium text-black">{m.name}</td>
                <td className="px-5 py-3 text-xs text-black/40 font-mono">{m.modelKey ?? "—"}</td>
                <td className="px-5 py-3 text-black/60">{m.creditCost ?? 0} cr</td>
                <td className="px-5 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${m.isActive ? "bg-black text-white" : "bg-black/6 text-black/40"}`}>{m.isActive ? "有効" : "無効"}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-black">学習ジョブ作成</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-black/40" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">ベースモデル</label>
                <select value={form.modelId} onChange={e => setForm(f => ({ ...f, modelId: e.target.value }))}
                  className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none">
                  <option value="">選択してください</option>
                  {models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">学習目標</label>
                <input value={form.objective} onChange={e => setForm(f => ({ ...f, objective: e.target.value }))}
                  placeholder="例: 日本語レスポンスの精度向上"
                  className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm focus:outline-none" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">エポック数: {form.epochs}</label>
                <input type="range" min="1" max="10" value={form.epochs} onChange={e => setForm(f => ({ ...f, epochs: e.target.value }))}
                  className="w-full accent-black" />
              </div>
              <div>
                <label className="text-xs font-medium text-black/50 mb-1 block">データセット説明</label>
                <textarea value={form.dataset} onChange={e => setForm(f => ({ ...f, dataset: e.target.value }))}
                  placeholder="使用するトレーニングデータの概要..." rows={3}
                  className="w-full bg-black/4 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={handleCreate} className="flex-1 bg-black text-white text-sm font-medium py-2.5 rounded-xl hover:bg-black/80 transition-colors">登録する</button>
              <button onClick={() => setShowModal(false)} className="px-4 py-2.5 border border-black/10 text-sm text-black/50 rounded-xl hover:border-black/30 transition-colors">キャンセル</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
