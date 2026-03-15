import { useState } from "react";
import { AdminLayout } from "@/components/layout";
import { useAdminListModels, useAdminCreateModel, useAdminUpdateModel, useAdminDeleteModel, useListCategories, useListProviders } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, Loader2, Box, Calculator, List } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { getAdminListModelsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const MODEL_CALC_DEFAULT = {
  name: "GPT-4o",
  inputPer1M: 5.00,
  outputPer1M: 15.00,
  avgInputTok: 1500,
  avgOutputTok: 400,
  fxRate: 150,
  marginPct: 60,
};

const modelTypeLabel: Record<string, string> = {
  text: "テキスト", image: "画像", video: "動画", agent: "エージェント",
};

const EMPTY_FORM = { name: "", slug: "", modelKey: "", modelType: "text", categoryId: "", providerId: "", creditCost: "10", isActive: true };

type Tab = "list" | "calculator";

export default function AdminModels() {
  const { data: models, isLoading } = useAdminListModels();
  const { data: categories } = useListCategories();
  const { data: providers } = useListProviders();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useAdminCreateModel();
  const updateMutation = useAdminUpdateModel();
  const deleteMutation = useAdminDeleteModel();

  const [tab, setTab] = useState<Tab>("list");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [mc, setMc] = useState(MODEL_CALC_DEFAULT);

  const costInputYen  = (mc.inputPer1M  / 1_000_000) * mc.avgInputTok  * mc.fxRate;
  const costOutputYen = (mc.outputPer1M / 1_000_000) * mc.avgOutputTok * mc.fxRate;
  const totalCostYen  = costInputYen + costOutputYen;
  const revenueNeeded = mc.marginPct < 100 ? totalCostYen / (1 - mc.marginPct / 100) : totalCostYen * 3;
  const effectiveCrValues = [
    { label: "スターター (¥0.99/CR)", val: 0.99 },
    { label: "プロ (¥0.91/CR)",       val: 0.91 },
    { label: "エンタープライズ (¥0.79/CR)", val: 0.79 },
  ];

  const openCreate = () => {
    setEditingId(null);
    setFormData({ ...EMPTY_FORM });
    setIsDialogOpen(true);
  };

  const openEdit = (model: any) => {
    setEditingId(model.id);
    setFormData({
      name: model.name,
      slug: model.slug,
      modelKey: model.modelKey,
      modelType: model.modelType,
      categoryId: String(model.categoryId ?? ""),
      providerId: String(model.providerId ?? ""),
      creditCost: String(model.creditCost),
      isActive: model.isActive,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // フロントエンドバリデーション
    if (!formData.providerId) {
      toast({ title: "プロバイダーを選択してください", variant: "destructive" });
      return;
    }
    if (!formData.categoryId) {
      toast({ title: "カテゴリーを選択してください", variant: "destructive" });
      return;
    }
    if (!formData.name.trim() || !formData.slug.trim() || !formData.modelKey.trim()) {
      toast({ title: "モデル名・スラッグ・モデルキーは必須です", variant: "destructive" });
      return;
    }

    try {
      const creditCostNum = parseInt(formData.creditCost, 10);
      if (isNaN(creditCostNum) || creditCostNum < 1) {
        toast({ title: "クレジットコストは1以上の整数を入力してください", variant: "destructive" });
        return;
      }
      const payload: any = {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        modelKey: formData.modelKey.trim(),
        modelType: formData.modelType as "text" | "image" | "video" | "agent",
        categoryId: parseInt(formData.categoryId, 10),
        providerId: parseInt(formData.providerId, 10),
        creditCost: creditCostNum,
        isActive: formData.isActive,
      };
      if (editingId !== null) {
        await updateMutation.mutateAsync({ id: editingId, data: payload });
        toast({ title: "モデルを更新しました" });
      } else {
        await createMutation.mutateAsync({
          data: {
            ...payload,
            inputCostPerUnit: 0,
            outputCostPerUnit: 0,
            costUnitType: "request",
            isFeatured: false,
            isNew: true,
            isPopular: false,
            sortOrder: 0,
            tags: [],
          },
        });
        toast({ title: "モデルを作成しました" });
      }
      setIsDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
    } catch (err: any) {
      const msg = err?.data?.error ?? err?.data?.message ?? err?.message ?? "不明なエラーが発生しました";
      toast({ title: "保存に失敗しました", description: msg, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("このモデルを削除しますか？")) {
      await deleteMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getAdminListModelsQueryKey() });
      toast({ title: "モデルを削除しました" });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <AdminLayout>
      {/* ページヘッダー */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Box className="w-5 h-5 text-black/40" /> モデル管理
          </h1>
          <p className="text-black/35 mt-1 text-sm">プラットフォーム上の AI モデルを管理</p>
        </div>
        {tab === "list" && (
          <Button onClick={openCreate} className="bg-black text-white hover:bg-black/85 gap-2 text-sm">
            <Plus className="w-4 h-4" /> モデル追加
          </Button>
        )}
      </div>

      {/* タブ */}
      <div className="flex gap-1 border-b border-black/8 mb-6">
        {([
          { key: "list",       label: "モデル一覧",        Icon: List       },
          { key: "calculator", label: "クレジット単価設定", Icon: Calculator },
        ] as { key: Tab; label: string; Icon: any }[]).map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === key ? "border-black text-black" : "border-transparent text-black/35 hover:text-black/60"
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ── タブ：モデル一覧 ── */}
      {tab === "list" && (
        <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead className="border-b border-black/8 bg-black/2">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-black/30 uppercase tracking-wider">モデル</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-black/30 uppercase tracking-wider">プロバイダー</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-black/30 uppercase tracking-wider">種別</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-black/30 uppercase tracking-wider">コスト</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-black/30 uppercase tracking-wider">状態</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-black/30 uppercase tracking-wider">操作</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-10 text-black/30 text-sm">読み込み中...</td></tr>
              ) : models?.map((model) => (
                <tr key={model.id} className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-medium text-sm text-black">{model.name}</div>
                    <div className="text-xs text-black/25 font-mono">{model.modelKey}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-black/50 whitespace-nowrap">
                    {(model as any).provider?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-xs border-black/15 text-black/40 whitespace-nowrap">
                      {modelTypeLabel[model.modelType] ?? model.modelType}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-sm text-black/60 font-semibold">
                    {model.creditCost} CR
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block text-xs px-2.5 py-0.5 rounded-full whitespace-nowrap font-medium ${
                      model.isActive
                        ? "bg-black/8 text-black/60"
                        : "bg-red-50 text-red-400"
                    }`}>
                      {model.isActive ? "有効" : "無効"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(model)} className="h-7 w-7 text-black/25 hover:text-black hover:bg-black/5">
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(model.id)} className="h-7 w-7 text-red-400/40 hover:text-red-400 hover:bg-red-50">
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── タブ：クレジット単価設定ツール ── */}
      {tab === "calculator" && (
        <div className="space-y-5">
          <div className="bg-white border border-black/8 rounded-2xl p-6">
            <p className="text-xs text-black/40 mb-6">
              モデルの API コストを入力すると「1リクエストあたりに何 CR を消費させるべきか」を自動計算します。
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* 入力パネル */}
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">モデル名</label>
                  <input
                    className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-black/40 bg-black/2"
                    value={mc.name}
                    onChange={e => setMc(p => ({ ...p, name: e.target.value }))}
                    placeholder="例: Claude 4 Sonnet"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">入力 ($/1M tokens)</label>
                    <input type="number" step="0.01" min="0"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.inputPer1M}
                      onChange={e => setMc(p => ({ ...p, inputPer1M: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">出力 ($/1M tokens)</label>
                    <input type="number" step="0.01" min="0"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.outputPer1M}
                      onChange={e => setMc(p => ({ ...p, outputPer1M: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">平均入力トークン</label>
                    <input type="number" step="100" min="0"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.avgInputTok}
                      onChange={e => setMc(p => ({ ...p, avgInputTok: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">平均出力トークン</label>
                    <input type="number" step="100" min="0"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.avgOutputTok}
                      onChange={e => setMc(p => ({ ...p, avgOutputTok: parseInt(e.target.value) || 0 }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">為替レート (¥/USD)</label>
                    <input type="number" step="1" min="100"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.fxRate}
                      onChange={e => setMc(p => ({ ...p, fxRate: parseInt(e.target.value) || 150 }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-black/40 uppercase tracking-wider">目標粗利率 (%)</label>
                    <input type="number" step="5" min="10" max="95"
                      className="mt-2 w-full border border-black/12 rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-black/40 bg-black/2"
                      value={mc.marginPct}
                      onChange={e => setMc(p => ({ ...p, marginPct: parseInt(e.target.value) || 60 }))}
                    />
                  </div>
                </div>

                {/* コスト内訳 */}
                <div className="bg-black/3 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-black/50">
                    <span>入力コスト</span>
                    <span className="font-mono">${(mc.inputPer1M / 1_000_000 * mc.avgInputTok).toFixed(5)} → <strong className="text-black">¥{costInputYen.toFixed(3)}</strong></span>
                  </div>
                  <div className="flex justify-between text-black/50">
                    <span>出力コスト</span>
                    <span className="font-mono">${(mc.outputPer1M / 1_000_000 * mc.avgOutputTok).toFixed(5)} → <strong className="text-black">¥{costOutputYen.toFixed(3)}</strong></span>
                  </div>
                  <div className="h-px bg-black/10" />
                  <div className="flex justify-between font-semibold">
                    <span className="text-black">1リクエストあたり API 原価</span>
                    <span className="text-black font-bold font-mono">¥{totalCostYen.toFixed(3)}</span>
                  </div>
                </div>
              </div>

              {/* 結果パネル */}
              <div className="space-y-4">
                <div className="bg-black rounded-2xl p-6 text-white">
                  <div className="text-xs opacity-50 uppercase tracking-wider mb-1">{mc.name || "モデル"} — 推奨クレジット設定</div>
                  <div className="text-xs opacity-40 mb-5">目標粗利率 {mc.marginPct}% を達成するには</div>
                  <div className="space-y-3">
                    {effectiveCrValues.map(cv => {
                      const minCr  = Math.ceil(totalCostYen / cv.val);
                      const recCr  = Math.ceil(revenueNeeded / cv.val);
                      const margin = recCr > 0 ? ((recCr * cv.val - totalCostYen) / (recCr * cv.val)) * 100 : 0;
                      return (
                        <div key={cv.label} className="bg-white/10 rounded-xl p-4">
                          <div className="text-xs opacity-60 mb-2">{cv.label}</div>
                          <div className="flex items-end gap-3">
                            <div>
                              <div className="text-[11px] opacity-40">最低（損益分岐）</div>
                              <div className="text-xl font-bold">{minCr} CR</div>
                            </div>
                            <div className="text-white/30 text-lg pb-0.5">→</div>
                            <div>
                              <div className="text-[11px] opacity-40">推奨（{mc.marginPct}%利益）</div>
                              <div className="text-3xl font-bold">{recCr} CR</div>
                            </div>
                            <div className={`ml-auto text-sm font-bold px-2.5 py-1 rounded-lg ${
                              margin >= 60 ? "bg-green-500/30 text-green-300"
                              : margin >= 40 ? "bg-amber-500/30 text-amber-300"
                              : "bg-red-500/30 text-red-300"
                            }`}>
                              {margin.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* よく使うモデル参考 */}
                <div className="bg-black/3 rounded-2xl p-5">
                  <div className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-3">よく使うモデルの API 単価（クリックで入力）</div>
                  <div className="space-y-1">
                    {[
                      { name: "GPT-4o",             input: 5.00,  output: 15.00 },
                      { name: "GPT-4.5",             input: 75.00, output: 150.00 },
                      { name: "GPT-4o mini",         input: 0.15,  output: 0.60  },
                      { name: "Claude 3.7 Sonnet",   input: 3.00,  output: 15.00 },
                      { name: "Claude 3.5 Haiku",    input: 0.80,  output: 4.00  },
                      { name: "Gemini 2.5 Pro",      input: 1.25,  output: 10.00 },
                      { name: "Gemini 2.0 Flash",    input: 0.10,  output: 0.40  },
                      { name: "DeepSeek R1",         input: 0.14,  output: 2.19  },
                      { name: "Grok 3",              input: 3.00,  output: 15.00 },
                      { name: "Llama 3.3 70B",       input: 0.59,  output: 0.79  },
                    ].map(m => (
                      <button key={m.name}
                        onClick={() => setMc(p => ({ ...p, name: m.name, inputPer1M: m.input, outputPer1M: m.output }))}
                        className="w-full flex items-center justify-between text-xs p-2.5 rounded-xl hover:bg-black/8 transition-colors text-left"
                      >
                        <span className="font-medium text-black/70">{m.name}</span>
                        <span className="font-mono text-black/35">${m.input} / ${m.output} per 1M</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── モデル追加/編集ダイアログ ── */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-white border-black/10 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">{editingId !== null ? "モデルを編集" : "新規モデルを追加"}</DialogTitle>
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
                    <SelectItem value="agent">エージェント</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-black/40 text-xs">
                  プロバイダー <span className="text-red-400">*</span>
                </Label>
                <Select value={formData.providerId} onValueChange={v => setFormData({...formData, providerId: v})}>
                  <SelectTrigger className={`mt-1 bg-black/5 text-foreground text-sm ${!formData.providerId ? "border-red-300" : "border-black/10"}`}>
                    <SelectValue placeholder="必須" />
                  </SelectTrigger>
                  <SelectContent>
                    {providers?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-black/40 text-xs">
                  カテゴリー <span className="text-red-400">*</span>
                </Label>
                <Select value={formData.categoryId} onValueChange={v => setFormData({...formData, categoryId: v})}>
                  <SelectTrigger className={`mt-1 bg-black/5 text-foreground text-sm ${!formData.categoryId ? "border-red-300" : "border-black/10"}`}>
                    <SelectValue placeholder="必須" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 items-end">
              <div>
                <Label className="text-black/40 text-xs">クレジットコスト (CR)</Label>
                <Input type="number" required value={formData.creditCost} onChange={e => setFormData({...formData, creditCost: e.target.value})} className="mt-1 bg-black/5 border-black/10 text-foreground text-sm" />
              </div>
              <div className="pb-0.5">
                <Label className="text-black/40 text-xs block mb-2">有効</Label>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={v => setFormData({...formData, isActive: v})}
                    className="data-[state=checked]:bg-black"
                  />
                  <span className="text-sm text-black/50">{formData.isActive ? "有効" : "無効"}</span>
                </div>
              </div>
            </div>
            <Button type="submit" className="w-full bg-black text-white hover:bg-black/85 text-sm" disabled={isPending}>
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : editingId !== null ? "更新する" : "モデルを保存"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
