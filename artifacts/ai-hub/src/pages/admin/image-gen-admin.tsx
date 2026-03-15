import { useState, useRef, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import {
  ImageIcon, Sparkles, Download, Copy, Check, Trash2,
  ZoomIn, RefreshCw, Settings2, ChevronDown,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  useListModels, useCreateGenerationJob,
  useListGenerationJobs, getListGenerationJobsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STYLES = ["フォトリアリスティック", "アニメ・イラスト", "3Dレンダリング", "水彩画", "油絵", "ミニマル", "シネマティック", "ドキュメンタリー"];
const RATIOS = [
  { label: "1:1 正方形", value: "1:1", w: 1024, h: 1024 },
  { label: "16:9 横長", value: "16:9", w: 1792, h: 1024 },
  { label: "9:16 縦長", value: "9:16", w: 1024, h: 1792 },
  { label: "4:3 標準", value: "4:3", w: 1024, h: 768 },
];
const QUALITIES = ["standard", "hd"];

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="p-1.5 text-black/30 hover:text-black transition-colors">
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

export default function AdminImageGen() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [style, setStyle] = useState("フォトリアリスティック");
  const [ratio, setRatio] = useState(RATIOS[0]);
  const [quality, setQuality] = useState("standard");
  const [count, setCount] = useState(1);
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [showSettings, setShowSettings] = useState(false);
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  const { data: modelsData } = useListModels({ query: { queryKey: ["/api/models", { type: "image" }] } });
  const { data: history } = useListGenerationJobs({ type: "image" });
  const genMutation = useCreateGenerationJob();

  const imageModels = (modelsData?.models ?? []).filter((m: any) => m.category === "image");

  useEffect(() => {
    if (imageModels.length > 0 && !selectedModelId) {
      setSelectedModelId(imageModels[0].id);
    }
  }, [imageModels.length]);

  const selectedModel = imageModels.find((m: any) => m.id === selectedModelId) ?? imageModels[0];

  const handleGenerate = async () => {
    if (!prompt.trim()) { toast({ title: "プロンプトを入力してください", variant: "destructive" }); return; }
    const fullPrompt = `${style !== "フォトリアリスティック" ? `[${style}] ` : ""}${prompt}`;
    try {
      await genMutation.mutateAsync({
        modelId: selectedModelId || (imageModels[0]?.id ?? ""),
        prompt: fullPrompt,
        type: "image",
        parameters: { quality, width: ratio.w, height: ratio.h, count, negativePrompt },
      });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
    } catch {
      toast({ title: "生成に失敗しました", variant: "destructive" });
    }
  };

  const completedJobs = (history?.jobs ?? []).filter((j: any) => j.status === "completed" && j.resultUrls?.[0]?.startsWith("http"));
  const pendingJobs = (history?.jobs ?? []).filter((j: any) => j.status === "pending" || j.status === "processing");

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><ImageIcon className="w-5 h-5 text-black/40" /> 画像生成</h1>
        <p className="text-black/40 text-sm mt-1">AIによる高品質画像の直接生成</p>
      </div>

      {zoomImg && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-8" onClick={() => setZoomImg(null)}>
          <img src={zoomImg} alt="" className="max-w-full max-h-full rounded-2xl object-contain" />
          <button className="absolute top-4 right-4 text-white/60 hover:text-white text-2xl" onClick={() => setZoomImg(null)}>✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Settings panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-black">生成設定</h3>

            {/* Prompt */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">プロンプト</label>
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={4}
                placeholder="例: A cinematic shot of Tokyo at night, neon lights reflecting on wet streets, 8k photography"
                className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>

            {/* Style */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">スタイル</label>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLES.map(s => (
                  <button key={s} onClick={() => setStyle(s)}
                    className={`text-xs py-1.5 px-2 rounded-lg border transition-all text-left ${style === s ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{s}</button>
                ))}
              </div>
            </div>

            {/* Ratio */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">アスペクト比</label>
              <div className="grid grid-cols-2 gap-1.5">
                {RATIOS.map(r => (
                  <button key={r.value} onClick={() => setRatio(r)}
                    className={`text-xs py-1.5 rounded-lg border transition-all ${ratio.value === r.value ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Advanced settings */}
            <button onClick={() => setShowSettings(!showSettings)}
              className="w-full flex items-center justify-between text-xs text-black/40 hover:text-black transition-colors py-1">
              <span className="flex items-center gap-1.5"><Settings2 className="w-3.5 h-3.5" />詳細設定</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSettings ? "rotate-180" : ""}`} />
            </button>

            {showSettings && (
              <div className="space-y-3 border-t border-black/6 pt-3">
                <div>
                  <label className="text-xs font-medium text-black/50 mb-1 block">ネガティブプロンプト</label>
                  <input value={negativePrompt} onChange={e => setNegativePrompt(e.target.value)}
                    placeholder="例: blurry, low quality, distorted"
                    className="w-full bg-black/4 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-black/20" />
                </div>
                <div>
                  <label className="text-xs font-medium text-black/50 mb-2 block">品質</label>
                  <div className="flex gap-1.5">
                    {QUALITIES.map(q => (
                      <button key={q} onClick={() => setQuality(q)}
                        className={`text-xs px-3 py-1.5 rounded-lg border flex-1 transition-all ${quality === q ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>
                        {q === "standard" ? "標準" : "HD"}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-black/50 mb-1 block">生成枚数: {count}枚</label>
                  <input type="range" min={1} max={4} value={count} onChange={e => setCount(Number(e.target.value))} className="w-full accent-black" />
                </div>
                {imageModels.length > 0 && (
                  <div>
                    <label className="text-xs font-medium text-black/50 mb-1 block">モデル</label>
                    <select value={selectedModelId} onChange={e => setSelectedModelId(e.target.value)}
                      className="w-full bg-black/4 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-black/20">
                      {imageModels.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                )}
              </div>
            )}

            <button onClick={handleGenerate} disabled={genMutation.isPending || !prompt.trim()}
              className="w-full flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl text-sm font-medium hover:bg-black/80 disabled:opacity-40 transition-colors">
              {genMutation.isPending
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成中...</>
                : <><Sparkles className="w-4 h-4" />画像を生成</>
              }
            </button>

            {selectedModel && (
              <p className="text-[10px] text-black/25 text-center">
                {selectedModel.name} · {ratio.w}×{ratio.h}px · {quality === "hd" ? "HD" : "標準"}
              </p>
            )}
          </div>
        </div>

        {/* Gallery */}
        <div className="lg:col-span-3 space-y-4">
          {/* Pending jobs */}
          {pendingJobs.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-4">
              <p className="text-xs font-semibold text-black/40 uppercase tracking-wider mb-3">生成中 ({pendingJobs.length})</p>
              <div className="grid grid-cols-2 gap-3">
                {pendingJobs.map((j: any) => (
                  <div key={j.id} className="aspect-square bg-black/4 rounded-xl flex flex-col items-center justify-center gap-2 border border-black/6">
                    <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin" />
                    <p className="text-xs text-black/30 text-center px-3 line-clamp-2">{j.prompt}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generated images */}
          {completedJobs.length > 0 ? (
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-black">生成済み画像</h3>
                <p className="text-xs text-black/30">{completedJobs.length}枚</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {completedJobs.map((j: any) => (
                  <div key={j.id} className="group relative">
                    <div className="aspect-square overflow-hidden rounded-xl border border-black/8 bg-black/4">
                      <img
                        src={j.resultUrls[0]}
                        alt={j.prompt}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                        onClick={() => setZoomImg(j.resultUrls[0])}
                      />
                    </div>
                    {/* Overlay */}
                    <div className="absolute inset-0 rounded-xl bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="flex gap-2">
                        <button onClick={() => setZoomImg(j.resultUrls[0])}
                          className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-white/90 transition-colors shadow-md">
                          <ZoomIn className="w-4 h-4 text-black" />
                        </button>
                        <a href={j.resultUrls[0]} download={`image_${j.id}.png`}
                          className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-white/90 transition-colors shadow-md">
                          <Download className="w-4 h-4 text-black" />
                        </a>
                        <button onClick={() => { setPrompt(j.prompt ?? ""); }}
                          className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-white/90 transition-colors shadow-md">
                          <RefreshCw className="w-4 h-4 text-black" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-black/40 mt-1.5 truncate px-0.5">{j.prompt}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            !genMutation.isPending && pendingJobs.length === 0 && (
              <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
                <ImageIcon className="w-12 h-12 text-black/10 mx-auto mb-4" />
                <p className="text-sm text-black/30 mb-1">プロンプトを入力して「画像を生成」を押してください</p>
                <p className="text-xs text-black/20">DALL-E, Stable Diffusion, Flux などに対応</p>
              </div>
            )
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
