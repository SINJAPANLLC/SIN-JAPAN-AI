import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Edit2, Trash2, Loader2, GripVertical, ExternalLink, Navigation } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const API_BASE = "/api";

type MenuItem = {
  id: number;
  label: string;
  emoji: string;
  href: string;
  sortOrder: number;
  isEnabled: boolean;
  openInNewTab: boolean;
  createdAt: string;
};

const EMPTY_FORM = {
  label: "",
  emoji: "🔗",
  href: "",
  sortOrder: "0",
  isEnabled: true,
  openInNewTab: false,
};

const EMOJI_PRESETS = [
  "🔗", "🏠", "📝", "🎯", "💡", "📊", "🚀", "🛒", "📞", "💬",
  "🎨", "🔧", "📚", "🌐", "🎵", "📸", "🎬", "💼", "🔍", "⭐",
  "📱", "💻", "🤖", "🎮", "📅", "📌", "🔔", "💰", "🌟", "✨",
];

export default function AdminMenu() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: items = [], isLoading } = useQuery<MenuItem[]>({
    queryKey: ["admin-menu-items"],
    queryFn: async () => {
      const r = await fetch(`${API_BASE}/admin/menu-items`, { credentials: "include" });
      if (!r.ok) throw new Error("Failed to fetch");
      return r.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof EMPTY_FORM) => {
      const r = await fetch(`${API_BASE}/admin/menu-items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...data, sortOrder: parseInt(data.sortOrder) || 0 }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error || "Failed"); }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      setDialogOpen(false);
      toast({ title: "作成しました" });
    },
    onError: (e: Error) => toast({ title: "エラー", description: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<typeof EMPTY_FORM> }) => {
      const r = await fetch(`${API_BASE}/admin/menu-items/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...data, sortOrder: parseInt(data.sortOrder ?? "0") || 0 }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error || "Failed"); }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      setDialogOpen(false);
      toast({ title: "更新しました" });
    },
    onError: (e: Error) => toast({ title: "エラー", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const r = await fetch(`${API_BASE}/admin/menu-items/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-menu-items"] });
      setDeleteConfirm(null);
      toast({ title: "削除しました" });
    },
    onError: () => toast({ title: "エラー", variant: "destructive" }),
  });

  const toggleEnabled = (item: MenuItem) => {
    updateMutation.mutate({ id: item.id, data: { isEnabled: !item.isEnabled } as any });
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setDialogOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setForm({
      label: item.label,
      emoji: item.emoji,
      href: item.href,
      sortOrder: String(item.sortOrder),
      isEnabled: item.isEnabled,
      openInNewTab: item.openInNewTab,
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (editing) {
      updateMutation.mutate({ id: editing.id, data: form as any });
    } else {
      createMutation.mutate(form);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AdminLayout>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Navigation className="w-6 h-6" /> メニュー管理
            </h1>
            <p className="text-sm text-black/40 mt-1">
              ユーザーサイドバーに表示されるカスタムメニュー項目を管理します
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2 bg-black text-white hover:bg-black/85">
            <Plus className="w-4 h-4" /> 追加
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-black/30" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-black/30">
            <Navigation className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm">メニュー項目がありません</p>
            <p className="text-xs mt-1">「追加」ボタンで最初の項目を作成してください</p>
          </div>
        ) : (
          <div className="space-y-2">
            {items
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
              .map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 bg-white border border-black/8 rounded-xl px-4 py-3 hover:border-black/20 transition-colors"
                >
                  <GripVertical className="w-4 h-4 text-black/20 flex-shrink-0" />
                  <span className="text-xl flex-shrink-0 w-8 text-center">{item.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{item.label}</span>
                      {!item.isEnabled && (
                        <Badge variant="outline" className="text-[10px] text-black/40 border-black/20">非表示</Badge>
                      )}
                      {item.openInNewTab && (
                        <Badge variant="outline" className="text-[10px] text-black/40 border-black/20 gap-0.5">
                          <ExternalLink className="w-2.5 h-2.5" />新規タブ
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-black/40 truncate mt-0.5">{item.href}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-black/40 flex-shrink-0 mr-2">
                    順位 {item.sortOrder}
                  </div>
                  <Switch
                    checked={item.isEnabled}
                    onCheckedChange={() => toggleEnabled(item)}
                    className="flex-shrink-0"
                  />
                  <button
                    onClick={() => openEdit(item)}
                    className="p-1.5 text-black/40 hover:text-black hover:bg-black/5 rounded-md transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(item.id)}
                    className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        )}

        <p className="text-xs text-black/30 mt-6">
          有効にしたメニュー項目は、全ユーザーのサイドバーに「その他」セクションとして表示されます。
        </p>
      </div>

      {/* 作成/編集ダイアログ */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "メニュー項目を編集" : "メニュー項目を追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">絵文字アイコン</Label>
              <div className="flex flex-wrap gap-1.5 p-3 border border-black/10 rounded-xl bg-black/2">
                {EMOJI_PRESETS.map(e => (
                  <button
                    key={e}
                    onClick={() => setForm(f => ({ ...f, emoji: e }))}
                    className={`w-8 h-8 flex items-center justify-center text-lg rounded-lg transition-colors ${
                      form.emoji === e ? "bg-black/10 ring-1 ring-black/20" : "hover:bg-black/5"
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <Input
                placeholder="カスタム絵文字を直接入力"
                value={form.emoji}
                onChange={e => setForm(f => ({ ...f, emoji: e.target.value }))}
                className="text-center text-lg"
                maxLength={4}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">ラベル *</Label>
              <Input
                placeholder="例: 公式サイト"
                value={form.label}
                onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">URL *</Label>
              <Input
                placeholder="例: https://sinjapanai.com"
                value={form.href}
                onChange={e => setForm(f => ({ ...f, href: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">表示順</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.sortOrder}
                  onChange={e => setForm(f => ({ ...f, sortOrder: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">新規タブで開く</Label>
                <div className="flex items-center h-10">
                  <Switch
                    checked={form.openInNewTab}
                    onCheckedChange={v => setForm(f => ({ ...f, openInNewTab: v }))}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <Label className="text-xs font-semibold text-black/40 uppercase tracking-widest">表示する</Label>
              <Switch
                checked={form.isEnabled}
                onCheckedChange={v => setForm(f => ({ ...f, isEnabled: v }))}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDialogOpen(false)}
                disabled={isPending}
              >
                キャンセル
              </Button>
              <Button
                className="flex-1 bg-black text-white hover:bg-black/85"
                onClick={handleSubmit}
                disabled={isPending || !form.label.trim() || !form.href.trim()}
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : editing ? "更新" : "追加"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 削除確認ダイアログ */}
      <Dialog open={deleteConfirm !== null} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>削除の確認</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-black/60 py-2">このメニュー項目を削除しますか？この操作は元に戻せません。</p>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setDeleteConfirm(null)}>
              キャンセル
            </Button>
            <Button
              className="flex-1 bg-red-500 text-white hover:bg-red-600"
              onClick={() => deleteConfirm !== null && deleteMutation.mutate(deleteConfirm)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "削除"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
