import { useState } from "react";
import { useAdminListAgents, useAdminCreateAgent, useAdminUpdateAgent, useAdminDeleteAgent } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Bot, Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout";

export default function AdminAgents() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // ── 全hookを条件分岐より先に呼ぶ（Rules of Hooks） ──
  const { data: agents } = useAdminListAgents();
  const createAgent = useAdminCreateAgent();
  const updateAgent = useAdminUpdateAgent();
  const deleteAgent = useAdminDeleteAgent();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    slug: "", name: "", description: "", instructions: "",
    creditCost: "1", isActive: true, isFeatured: false,
  });

  // admin 権限チェック（hook の後）
  if (user !== undefined && user?.role !== "admin") {
    navigate("/");
    return null;
  }

  const openCreate = () => {
    setEditing(null);
    setForm({ slug: "", name: "", description: "", instructions: "", creditCost: "1", isActive: true, isFeatured: false });
    setModalOpen(true);
  };

  const openEdit = (a: any) => {
    setEditing(a);
    setForm({
      slug: a.slug,
      name: a.name,
      description: a.description ?? "",
      instructions: a.instructions ?? "",
      creditCost: String(a.creditCost),
      isActive: a.isActive,
      isFeatured: a.isFeatured,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      toast({ title: "名前とスラッグは必須です", variant: "destructive" });
      return;
    }
    try {
      const data: any = { ...form, creditCost: parseInt(form.creditCost) || 1 };
      if (editing) {
        await updateAgent.mutateAsync({ id: editing.id, data });
        toast({ title: "エージェントを更新しました" });
      } else {
        await createAgent.mutateAsync({ data });
        toast({ title: "エージェントを作成しました" });
      }
      queryClient.invalidateQueries();
      setModalOpen(false);
    } catch (err: any) {
      const msg = err?.data?.error ?? err?.data?.message ?? err?.message ?? "不明なエラーが発生しました";
      toast({ title: "保存に失敗しました", description: msg, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このエージェントを削除しますか？")) return;
    try {
      await deleteAgent.mutateAsync({ id });
      queryClient.invalidateQueries();
      toast({ title: "エージェントを削除しました" });
    } catch (err: any) {
      const msg = err?.data?.error ?? err?.data?.message ?? err?.message ?? "不明なエラーが発生しました";
      toast({ title: "削除に失敗しました", description: msg, variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Bot className="w-5 h-5 text-black/40" /> エージェント管理
          </h1>
          <p className="text-black/35 mt-1 text-sm">AI エージェントの作成・編集・削除</p>
        </div>
        <Button onClick={openCreate} className="bg-black text-white hover:bg-black/85 text-sm gap-2">
          <Plus className="w-4 h-4" /> 新規作成
        </Button>
      </div>

      <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-black/8 bg-black/2">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-black/30 uppercase tracking-wider">エージェント名</th>
              <th className="px-4 py-3 text-center text-xs font-semibold text-black/30 uppercase tracking-wider">クレジット</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-black/30 uppercase tracking-wider">状態</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-black/30 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody>
            {!agents || agents.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-10 text-black/30 text-sm">
                  エージェントなし — 「新規作成」から追加してください
                </td>
              </tr>
            ) : agents.map(agent => (
              <tr key={agent.id} className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]">
                <td className="px-4 py-3">
                  <div className="font-medium text-sm text-black">{agent.name}</div>
                  <div className="text-xs text-black/30 font-mono">{agent.slug}</div>
                </td>
                <td className="px-4 py-3 text-center text-sm text-black/50 font-mono font-semibold">
                  {agent.creditCost} CR
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {agent.isActive ? (
                      <Badge className="text-xs bg-black/8 text-black/50 border-0 whitespace-nowrap">有効</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs bg-red-50 text-red-400 border-0 whitespace-nowrap">無効</Badge>
                    )}
                    {agent.isFeatured && (
                      <Badge className="text-xs bg-black/10 text-black/60 border-0 whitespace-nowrap">おすすめ</Badge>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-black/30 hover:text-black hover:bg-black/5" onClick={() => openEdit(agent)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400/50 hover:text-red-400 hover:bg-red-50" onClick={() => handleDelete(agent.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="bg-white border-black/10 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editing ? "エージェントを編集" : "エージェントを新規作成"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-black/40 text-xs">名前 <span className="text-red-400">*</span></Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="mt-1 bg-black/5 border-black/10 text-foreground text-sm"
                  placeholder="例: リサーチアシスタント"
                />
              </div>
              <div>
                <Label className="text-black/40 text-xs">スラッグ <span className="text-red-400">*</span></Label>
                <Input
                  value={form.slug}
                  onChange={e => setForm(f => ({ ...f, slug: e.target.value }))}
                  className="mt-1 bg-black/5 border-black/10 text-foreground text-sm font-mono"
                  placeholder="例: research-agent"
                />
              </div>
            </div>
            <div>
              <Label className="text-black/40 text-xs">概要</Label>
              <Textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                rows={2}
                className="mt-1 resize-none bg-black/5 border-black/10 text-foreground text-sm"
                placeholder="エージェントの説明..."
              />
            </div>
            <div>
              <Label className="text-black/40 text-xs">指示（システムプロンプト）</Label>
              <Textarea
                value={form.instructions}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                rows={3}
                className="mt-1 resize-none bg-black/5 border-black/10 text-foreground text-sm font-mono"
                placeholder="あなたは〇〇の専門家です..."
              />
            </div>
            <div>
              <Label className="text-black/40 text-xs">クレジット / メッセージ</Label>
              <Input
                type="number"
                min={1}
                value={form.creditCost}
                onChange={e => setForm(f => ({ ...f, creditCost: e.target.value }))}
                className="mt-1 bg-black/5 border-black/10 text-foreground text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between bg-black/3 rounded-xl px-4 py-3">
                <Label className="text-black/50 text-sm">有効</Label>
                <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} className="data-[state=checked]:bg-black" />
              </div>
              <div className="flex items-center justify-between bg-black/3 rounded-xl px-4 py-3">
                <Label className="text-black/50 text-sm">おすすめ</Label>
                <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} className="data-[state=checked]:bg-black" />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" className="border-black/15 text-black/40 hover:text-black text-sm" onClick={() => setModalOpen(false)}>
                キャンセル
              </Button>
              <Button
                className="bg-black text-white hover:bg-black/85 text-sm"
                onClick={handleSubmit}
                disabled={createAgent.isPending || updateAgent.isPending}
              >
                {editing ? "更新" : "作成"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
