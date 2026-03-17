import { useState, useRef } from "react";
import { AdminLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Edit2, Trash2, Loader2, LayoutGrid, Star, ExternalLink, ImagePlus } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const API_BASE = "/api";

type AppItem = {
  id: number;
  name: string;
  slug: string;
  category: string;
  description: string | null;
  longDescription: string | null;
  url: string | null;
  iconBase64: string | null;
  tags: string | null;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
};

const EMPTY_FORM = {
  name: "",
  slug: "",
  category: "app",
  description: "",
  longDescription: "",
  url: "",
  iconBase64: "",
  tags: "",
  isFeatured: false,
  isPublished: true,
  sortOrder: "0",
};

const CATEGORY_LABELS: Record<string, { label: string; color: string }> = {
  app:  { label: "アプリ", color: "bg-blue-50 text-blue-600 border-blue-100" },
  game: { label: "ゲーム", color: "bg-purple-50 text-purple-600 border-purple-100" },
  tool: { label: "ツール", color: "bg-green-50 text-green-600 border-green-100" },
};

function IconPreview({ b64, name }: { b64: string | null; name: string }) {
  if (b64) return <img src={b64} alt={name} className="w-10 h-10 rounded-xl object-cover border border-black/8" />;
  return (
    <div className="w-10 h-10 rounded-xl bg-black/6 border border-black/8 flex items-center justify-center flex-shrink-0">
      <span className="text-black/30 font-bold text-sm">{name.charAt(0).toUpperCase()}</span>
    </div>
  );
}

export default function AdminApps() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AppItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [filterCat, setFilterCat] = useState("all");
  const fileRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: items = [], isLoading } = useQuery<AppItem[]>({
    queryKey: ["admin-app-items"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/admin/app-items`, { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof EMPTY_FORM) => {
      const r = await fetch(`${API_BASE}/admin/app-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...data, sortOrder: parseInt(data.sortOrder) || 0 }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error || "Failed"); }
      return r.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-app-items"] }); setDialogOpen(false); toast({ title: "作成しました" }); },
    onError: (e: Error) => toast({ title: "エラー", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const r = await fetch(`${API_BASE}/admin/app-items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error || "Failed"); }
      return r.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-app-items"] }); setDialogOpen(false); toast({ title: "更新しました" }); },
    onError: (e: Error) => toast({ title: "エラー", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`${API_BASE}/admin/app-items/${id}`, { method: "DELETE", credentials: "include" });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-app-items"] }); setDeleteConfirm(null); toast({ title: "削除しました" }); },
  });

  const openCreate = () => { setEditing(null); setForm({ ...EMPTY_FORM }); setDialogOpen(true); };
  const openEdit = (item: AppItem) => {
    setEditing(item);
    setForm({
      name: item.name, slug: item.slug, category: item.category,
      description: item.description || "", longDescription: item.longDescription || "",
      url: item.url || "", iconBase64: item.iconBase64 || "",
      tags: item.tags || "", isFeatured: item.isFeatured,
      isPublished: item.isPublished, sortOrder: String(item.sortOrder),
    });
    setDialogOpen(true);
  };

  const handleIconFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 512 * 1024) { toast({ title: "ファイルサイズ上限は512KBです", variant: "destructive" }); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setForm(f => ({ ...f, iconBase64: ev.target?.result as string || "" }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    const data = { ...form, sortOrder: parseInt(form.sortOrder) || 0 };
    if (editing) updateMutation.mutate({ id: editing.id, data });
    else createMutation.mutate(form);
  };

  const togglePublished = (item: AppItem) => updateMutation.mutate({ id: item.id, data: { isPublished: !item.isPublished } });

  const filtered = filterCat === "all" ? items : items.filter(i => i.category === filterCat);
  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <LayoutGrid className="w-6 h-6" /> アプリ・ゲーム管理
            </h1>
            <p className="text-sm text-black/40 mt-1">アプリページに掲載するコンテンツを管理します</p>
          </div>
          <Button onClick={openCreate} className="gap-2 bg-black text-white hover:bg-black/85">
            <Plus className="w-4 h-4" /> 追加
          </Button>
        </div>

        <div className="flex gap-2 mb-6">
          {[{ key: "all", label: "すべて" }, { key: "app", label: "アプリ" }, { key: "game", label: "ゲーム" }, { key: "tool", label: "ツール" }].map(cat => (
            <button
              key={cat.key}
              onClick={() => setFilterCat(cat.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${filterCat === cat.key ? "bg-black text-white" : "bg-black/6 text-black/60 hover:bg-black/10"}`}
            >
              {cat.label}
              <span className="ml-1 text-[10px] opacity-60">
                {cat.key === "all" ? items.length : items.filter(i => i.category === cat.key).length}
              </span>
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-black/30" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-black/30">
            <LayoutGrid className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">まだアイテムがありません</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(item => {
              const cat = CATEGORY_LABELS[item.category] ?? { label: item.category, color: "bg-black/6 text-black/50" };
              return (
                <div key={item.id} className="flex items-center gap-3 bg-white border border-black/8 rounded-xl px-4 py-3 hover:border-black/20 transition-colors">
                  <IconPreview b64={item.iconBase64} name={item.name} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm">{item.name}</span>
                      <Badge variant="outline" className={`text-[10px] border ${cat.color}`}>{cat.label}</Badge>
                      {item.isFeatured && <Badge variant="outline" className="text-[10px] border-yellow-200 bg-yellow-50 text-yellow-600 gap-0.5"><Star className="w-2.5 h-2.5" />おすすめ</Badge>}
                      {!item.isPublished && <Badge variant="outline" className="text-[10px] text-black/40 border-black/15">非公開</Badge>}
                    </div>
                    {item.description && <p className="text-xs text-black/40 truncate mt-0.5">{item.description}</p>}
                    {item.url && <p className="text-xs text-black/30 truncate">{item.url}</p>}
                  </div>
                  <Switch checked={item.isPublished} onCheckedChange={() => togglePublished(item)} className="flex-shrink-0" />
                  <button onClick={() => openEdit(item)} className="p-1.5 text-black/40 hover:text-black hover:bg-black/5 rounded-md transition-colors">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setDeleteConfirm(item.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "アイテムを編集" : "アイテムを追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="flex gap-3 items-end">
              <div className="flex-shrink-0">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">アイコン</Label>
                <div
                  onClick={() => fileRef.current?.click()}
                  className="mt-1.5 w-16 h-16 rounded-xl border-2 border-dashed border-black/15 flex flex-col items-center justify-center cursor-pointer hover:border-black/30 hover:bg-black/2 transition-colors overflow-hidden"
                >
                  {form.iconBase64 ? (
                    <img src={form.iconBase64} alt="icon" className="w-full h-full object-cover" />
                  ) : (
                    <ImagePlus className="w-5 h-5 text-black/20" />
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleIconFile} />
              </div>
              <div className="flex-1 space-y-1.5">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">名前 *</Label>
                <Input placeholder="例: SIN Chat App" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">カテゴリ</Label>
                <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="app">アプリ</SelectItem>
                    <SelectItem value="game">ゲーム</SelectItem>
                    <SelectItem value="tool">ツール</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">表示順</Label>
                <Input type="number" placeholder="0" value={form.sortOrder} onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">URL</Label>
              <Input placeholder="https://..." value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">短い説明</Label>
              <Input placeholder="一行で説明してください" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} maxLength={120} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">詳細説明</Label>
              <Textarea placeholder="詳しい説明（任意）" value={form.longDescription} onChange={e => setForm(f => ({ ...f, longDescription: e.target.value }))} rows={3} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">タグ（カンマ区切り）</Label>
              <Input placeholder="例: AI, チャット, 生産性" value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} />
            </div>

            <div className="flex gap-6 pt-1">
              <div className="flex items-center gap-2">
                <Switch checked={form.isFeatured} onCheckedChange={v => setForm(f => ({ ...f, isFeatured: v }))} />
                <Label className="text-sm">おすすめ</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={form.isPublished} onCheckedChange={v => setForm(f => ({ ...f, isPublished: v }))} />
                <Label className="text-sm">公開する</Label>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setDialogOpen(false)} disabled={isPending}>キャンセル</Button>
              <Button className="flex-1 bg-black text-white hover:bg-black/85" onClick={handleSubmit} disabled={isPending || !form.name.trim()}>
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? "更新" : "追加"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteConfirm !== null} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>削除の確認</DialogTitle></DialogHeader>
          <p className="text-sm text-black/60 py-2">このアイテムを削除しますか？この操作は元に戻せません。</p>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>キャンセル</Button>
            <Button className="flex-1 bg-red-500 text-white hover:bg-red-600" onClick={() => deleteConfirm !== null && deleteMutation.mutate(deleteConfirm)} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "削除"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
