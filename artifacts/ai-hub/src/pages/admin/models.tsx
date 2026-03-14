import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { useAdminListModels, useAdminCreateModel, useAdminDeleteModel, useListCategories, useListProviders } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, Loader2, Box } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQueryClient } from "@tanstack/react-query";
import { getAdminListModelsQueryKey } from "@workspace/api-client-react";

const modelTypeLabel: Record<string, string> = {
  text: "テキスト",
  image: "画像",
  video: "動画",
  agent: "エージェント",
};

export default function AdminModels() {
  const { data: models, isLoading } = useAdminListModels();
  const { data: categories } = useListCategories();
  const { data: providers } = useListProviders();
  const queryClient = useQueryClient();

  const createMutation = useAdminCreateModel();
  const deleteMutation = useAdminDeleteModel();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    modelKey: "",
    modelType: "text",
    categoryId: "",
    providerId: "",
    creditCost: "10",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        data: {
          name: formData.name,
          slug: formData.slug,
          modelKey: formData.modelKey,
          modelType: formData.modelType as "text"|"image"|"video"|"agent",
          categoryId: parseInt(formData.categoryId, 10),
          providerId: parseInt(formData.providerId, 10),
          creditCost: parseInt(formData.creditCost, 10),
          inputCostPerUnit: 0,
          outputCostPerUnit: 0,
          costUnitType: "request",
          isActive: true,
          isFeatured: false,
          isNew: true,
          isPopular: false,
          sortOrder: 0,
          tags: []
        }
      });
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("このモデルを削除しますか？")) {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-7">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Box className="w-5 h-5 text-black/40" /> モデル管理</h1>
          <p className="text-black/35 mt-1 text-sm">プラットフォーム上の AI モデルを管理</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-black text-foreground hover:bg-black/90 gap-2 text-sm">
              <Plus className="w-4 h-4" /> モデル追加
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-black/10 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-foreground">新規モデルを追加</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-black/40 text-xs">モデル名</Label>
                  <Input required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
                </div>
                <div>
                  <Label className="text-black/40 text-xs">スラッグ</Label>
                  <Input required value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm font-mono" />
                </div>
              </div>
              
              <div>
                <Label className="text-black/40 text-xs">モデルキー（API 識別子）</Label>
                <Input required value={formData.modelKey} onChange={e => setFormData({...formData, modelKey: e.target.value})} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm font-mono" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-black/40 text-xs">種別</Label>
                  <Select value={formData.modelType} onValueChange={v => setFormData({...formData, modelType: v})}>
                    <SelectTrigger className="mt-1 bg-black/5 border-black/10 text-foreground text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">テキスト</SelectItem>
                      <SelectItem value="image">画像</SelectItem>
                      <SelectItem value="video">動画</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-black/40 text-xs">プロバイダー</Label>
                  <Select value={formData.providerId} onValueChange={v => setFormData({...formData, providerId: v})}>
                    <SelectTrigger className="mt-1 bg-black/5 border-black/10 text-foreground text-sm"><SelectValue placeholder="選択" /></SelectTrigger>
                    <SelectContent>
                      {providers?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-black/40 text-xs">カテゴリー</Label>
                  <Select value={formData.categoryId} onValueChange={v => setFormData({...formData, categoryId: v})}>
                    <SelectTrigger className="mt-1 bg-black/5 border-black/10 text-foreground text-sm"><SelectValue placeholder="選択" /></SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-black/40 text-xs">クレジットコスト</Label>
                <Input type="number" required value={formData.creditCost} onChange={e => setFormData({...formData, creditCost: e.target.value})} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
              </div>

              <Button type="submit" className="w-full bg-black text-foreground hover:bg-black/90 text-sm" disabled={createMutation.isPending}>
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "モデルを保存"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-card border border-black/8 rounded-2xl overflow-hidden">
        <table className="w-full">
          <thead className="border-b border-black/8">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">モデル</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">プロバイダー</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">種別</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">コスト</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-black/30 uppercase tracking-wider">状態</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-black/30 uppercase tracking-wider">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="text-center py-8 text-black/30 text-sm">読み込み中...</td></tr>
            ) : models?.map((model) => (
              <tr key={model.id} className="border-b border-black/5 last:border-0 hover:bg-black/2">
                <td className="px-4 py-3">
                  <div className="font-medium text-sm text-black">{model.name}</div>
                  <div className="text-xs text-black/25 font-mono">{model.modelKey}</div>
                </td>
                <td className="px-4 py-3 text-sm text-black/50">{model.provider.name}</td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className="text-xs border-black/15 text-black/40">
                    {modelTypeLabel[model.modelType] ?? model.modelType}
                  </Badge>
                </td>
                <td className="px-4 py-3 font-mono text-sm text-black/50">{model.creditCost}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-1 rounded-full ${model.isActive ? "bg-black/8 text-black/60" : "bg-red-500/10 text-red-400"}`}>
                    {model.isActive ? "有効" : "無効"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-black/25 hover:text-black hover:bg-black/5">
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(model.id)} className="h-7 w-7 text-red-400/40 hover:text-red-400 hover:bg-red-500/10">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
