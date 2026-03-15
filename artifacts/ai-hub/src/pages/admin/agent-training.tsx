import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { BookOpen, Save, X, MessageSquare, Sparkles, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const tk = () => localStorage.getItem("token");

export default function AdminAgentTraining() {
  const { toast } = useToast();
  const [agents, setAgents] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [editPrompt, setEditPrompt] = useState("");
  const [testInput, setTestInput] = useState("");
  const [testOutput, setTestOutput] = useState("");
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // 管理者エンドポイントを使用（無効エージェントも含む全件取得）
    fetch("/api/admin/agents", { headers: { Authorization: `Bearer ${tk()}` } })
      .then(r => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then(d => setAgents(Array.isArray(d) ? d : d.agents ?? []))
      .catch(() => toast({ title: "エージェント一覧の取得に失敗しました", variant: "destructive" }));
  }, []);

  const selectAgent = (agent: any) => {
    setSelected(agent);
    setEditPrompt(agent.systemPrompt ?? "");
    setTestOutput("");
    setTestInput("");
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/agents/${selected.id}/prompt`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ systemPrompt: editPrompt }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `エラー ${res.status}`);
      }
      toast({ title: "システムプロンプトを保存しました" });
      setAgents(prev => prev.map(a => a.id === selected.id ? { ...a, systemPrompt: editPrompt } : a));
      setSelected((s: any) => s ? { ...s, systemPrompt: editPrompt } : s);
    } catch (err: any) {
      toast({ title: "保存に失敗しました", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testInput.trim() || !selected) return;
    setTesting(true);
    setTestOutput("");
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ agentId: selected.id, title: "テスト" }),
      });
      if (!res.ok) throw new Error("会話の作成に失敗しました");
      const conv = await res.json();
      const msgRes = await fetch(`/api/conversations/${conv.id}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${tk()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ content: testInput }),
      });
      if (!msgRes.ok) throw new Error("メッセージ送信に失敗しました");
      const msg = await msgRes.json();
      setTestOutput(msg.assistantMessage?.content ?? msg.content ?? "（レスポンスなし）");
    } catch (err: any) {
      setTestOutput(`エラー: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-black/40" /> エージェント学習管理
        </h1>
        <p className="text-black/40 text-sm mt-1">システムプロンプトの編集・テスト・バージョン管理</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* エージェント一覧 */}
        <div className="bg-white border border-black/8 rounded-xl overflow-hidden h-fit">
          <div className="px-4 py-3 border-b border-black/6">
            <p className="text-sm font-semibold text-black">エージェント一覧</p>
            <p className="text-xs text-black/35 mt-0.5">無効を含む全件</p>
          </div>
          <div className="divide-y divide-black/4">
            {agents.length === 0 ? (
              <div className="px-4 py-8 text-center text-black/30 text-sm">エージェントなし</div>
            ) : agents.map(a => (
              <button key={a.id} onClick={() => selectAgent(a)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-black/2 transition-colors ${selected?.id === a.id ? "bg-black/4" : ""}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${a.isActive ? "bg-black" : "bg-black/20"}`}>
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-black truncate">{a.name}</p>
                    {!a.isActive && <span className="text-[10px] text-red-400 bg-red-50 px-1.5 py-0.5 rounded-full shrink-0">無効</span>}
                  </div>
                  <p className="text-xs text-black/40 truncate">
                    {a.systemPrompt ? `${a.systemPrompt.slice(0, 40)}...` : "プロンプト未設定"}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-black/20 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* 編集パネル */}
        <div className="lg:col-span-2">
          {!selected ? (
            <div className="bg-white border border-black/8 rounded-xl p-16 text-center text-black/30 text-sm">
              左からエージェントを選択してください
            </div>
          ) : (
            <div className="space-y-4">
              {/* システムプロンプト編集 */}
              <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-black">{selected.name}</p>
                    <p className="text-xs text-black/40">システムプロンプト編集</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelected(null)}
                      className="p-1.5 text-black/30 hover:text-black rounded-lg hover:bg-black/5 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="flex items-center gap-1.5 bg-black text-white text-xs font-medium px-3.5 py-1.5 rounded-lg hover:bg-black/80 disabled:opacity-50 transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" /> {saving ? "保存中..." : "保存"}
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <textarea
                    value={editPrompt}
                    onChange={e => setEditPrompt(e.target.value)}
                    placeholder="システムプロンプトを入力してください..."
                    rows={10}
                    className="w-full text-sm bg-black/2 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-1 focus:ring-black/20 font-mono leading-relaxed"
                  />
                  <div className="flex justify-between mt-2">
                    <span className="text-xs text-black/30">{editPrompt.length} 文字</span>
                    <span className={`text-xs ${editPrompt !== (selected.systemPrompt ?? "") ? "text-black font-medium" : "text-black/30"}`}>
                      {editPrompt !== (selected.systemPrompt ?? "") ? "未保存の変更あり" : "保存済み"}
                    </span>
                  </div>
                </div>
              </div>

              {/* テストパネル */}
              <div className="bg-white border border-black/8 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/6 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-black/40" />
                  <p className="text-sm font-semibold text-black">プロンプトテスト</p>
                  <span className="text-xs text-black/30 ml-auto">保存済みプロンプトで実行されます</span>
                </div>
                <div className="p-4 space-y-3">
                  <div>
                    <label className="text-xs text-black/40 mb-1 block">テスト入力</label>
                    <textarea
                      value={testInput}
                      onChange={e => setTestInput(e.target.value)}
                      placeholder="テストメッセージを入力..."
                      rows={3}
                      className="w-full text-sm bg-black/2 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-1 focus:ring-black/20"
                    />
                  </div>
                  <button
                    onClick={handleTest}
                    disabled={testing || !testInput.trim()}
                    className="flex items-center gap-2 bg-black text-white text-xs font-medium px-4 py-2 rounded-lg hover:bg-black/80 disabled:opacity-50 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {testing ? "テスト中..." : "テスト実行"}
                  </button>
                  {testOutput && (
                    <div>
                      <label className="text-xs text-black/40 mb-1 block">エージェントの応答</label>
                      <div className="bg-black/2 rounded-xl px-4 py-3 text-sm text-black whitespace-pre-wrap leading-relaxed">
                        {testOutput}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
