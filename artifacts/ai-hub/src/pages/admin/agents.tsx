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
        toast({ title: "Agent updated" });
      } else {
        await createAgent.mutateAsync({ data });
        toast({ title: "Agent created" });
      }
      queryClient.invalidateQueries();
      setModalOpen(false);
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this agent?")) return;
    try {
      await deleteAgent.mutateAsync({ id });
      queryClient.invalidateQueries();
      toast({ title: "Agent deleted" });
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Bot className="w-6 h-6 text-primary" /> Agents</h1>
            <p className="text-muted-foreground mt-1">Manage AI agents</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate("/admin")}>← Dashboard</Button>
            <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" /> Add Agent</Button>
          </div>
        </div>

        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Credits</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Featured</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {agents?.map(agent => (
                <tr key={agent.id} className="border-b border-border last:border-0 hover:bg-muted/10">
                  <td className="px-4 py-3">
                    <div className="font-medium text-sm">{agent.name}</div>
                    <div className="text-xs text-muted-foreground">{agent.slug}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-primary font-medium">{agent.creditCost}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${agent.isActive ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                      {agent.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {agent.isFeatured && <Badge variant="secondary">Featured</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(agent)}><Pencil className="w-4 h-4" /></Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(agent.id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>{editing ? "Edit Agent" : "Add Agent"}</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Slug</Label><Input value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} className="mt-1" /></div>
                <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="mt-1" /></div>
              </div>
              <div><Label>Description</Label><Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="mt-1" /></div>
              <div><Label>Instructions</Label><Textarea value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} rows={3} className="mt-1 resize-none" /></div>
              <div><Label>Credit Cost</Label><Input type="number" value={form.creditCost} onChange={e => setForm(f => ({ ...f, creditCost: e.target.value }))} className="mt-1" /></div>
              <div className="flex gap-4">
                <div className="flex items-center gap-2"><Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} /><Label>Active</Label></div>
                <div className="flex items-center gap-2"><Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} /><Label>Featured</Label></div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
                <Button onClick={handleSubmit}>{editing ? "Save" : "Create"}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
