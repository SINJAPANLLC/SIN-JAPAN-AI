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

  if (user?.role !== "admin") { navigate("/"); return null; }

  const { data: agents } = useAdminListAgents();
  const createAgent = useAdminCreateAgent();
  const updateAgent = useAdminUpdateAgent();
  const deleteAgent = useAdminDeleteAgent();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ slug: "", name: "", description: "", instructions: "", creditCost: "1", isActive: true, isFeatured: false });

  const openCreate = () => { setEditing(null); setForm({ slug: "", name: "", description: "", instructions: "", creditCost: "1", isActive: true, isFeatured: false }); setModalOpen(true); };
  const openEdit = (a: any) => { setEditing(a); setForm({ slug: a.slug, name: a.name, description: a.description ?? "", instructions: a.instructions ?? "", creditCost: String(a.creditCost), isActive: a.isActive, isFeatured: a.isFeatured }); setModalOpen(true); };

  const handleSubmit = async () => {
    try {
      const data: any = { ...form, creditCost: parseInt(form.creditCost) };
      if (editing) {
        await updateAgent.mutateAsync({ id: editing.id, data });
        toast({ title: "エージェントを更新しました" });
      } else {
        await createAgent.mutateAsync({ data });
        toast({ title: "エージェントを作成しました" });
      }
      queryClient.invalidateQueries();
      setModalOpen(false);
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("このエージェントを削除しますか？")) return;
    try {
      await deleteAgent.mutateAsync({ id });
      queryClient.invalidateQueries();
      toast({ title: "エージェントを削除しました" });
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Bot className="w-5 h-5 text-black/40" /> エージェント管理</h1>
          <p className="text-black/35 mt-1 text-sm">AI エージェントの作成・編集・削除</p>
        </div>
        <Button onClick={openCreate} className="bg-black text-foreground hover:bg-black/90 text-sm gap-2">
          <Plus className="w-4 h-4" /> 新規作成
        </Button>
      </div>

      <div className="bg-card border border-black/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-black/8">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">エージェント名</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">クレジット</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">状態</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody>
            {agents?.map(agent => (
              <tr key={agent.id} className="border-b border-black/5 last:border-0 hover:bg-black/2">
                <td className="px-4 py-3">
                  <div className="font-medium text-sm text-black">{agent.name}</div>
                  <div className="text-xs text-black/30 font-mono">{agent.slug}</div>
                </td>
                <td className="px-4 py-3 text-sm text-black/50">{agent.creditCost} / メッセージ</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {agent.isActive ? (
                      <Badge className="text-xs bg-black/8 text-black/50 border-0">有効</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs bg-red-500/10 text-red-400 border-0">無効</Badge>
                    )}
                    {agent.isFeatured && <Badge className="text-xs bg-black/10 text-black/60 border-0">おすすめ</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-black/30 hover:text-black hover:bg-black/5" onClick={() => openEdit(agent)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-red-400/50 hover:text-red-400 hover:bg-red-500/10" onClick={() => handleDelete(agent.id)}>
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
        <DialogContent className="bg-card border-black/10 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">{editing ? "エージェントを編集" : "エージェントを新規作成"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-black/40 text-xs">名前</Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
              </div>
              <div>
                <Label className="text-black/40 text-xs">スラッグ</Label>
                <Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm font-mono" />
              </div>
            </div>
            <div>
              <Label className="text-black/40 text-xs">概要</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} className="mt-1 resize-none bg-black/5 border-black/10 text-foreground text-sm" />
            </div>
            <div>
              <Label className="text-black/40 text-xs">指示（システムプロンプト）</Label>
              <Textarea value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} rows={3} className="mt-1 resize-none bg-black/5 border-black/10 text-foreground text-sm" />
            </div>
            <div>
              <Label className="text-black/40 text-xs">クレジット / メッセージ</Label>
              <Input type="number" value={form.creditCost} onChange={e => setForm(f => ({ ...f, creditCost: e.target.value }))} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-black/40 text-xs">有効</Label>
              <Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} className="data-[state=checked]:bg-black" />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-black/40 text-xs">おすすめ</Label>
              <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} className="data-[state=checked]:bg-black" />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" className="border-black/15 text-black/40 hover:text-black text-sm" onClick={() => setModalOpen(false)}>キャンセル</Button>
              <Button className="bg-black text-foreground hover:bg-black/90 text-sm" onClick={handleSubmit}>
                {editing ? "更新" : "作成"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
