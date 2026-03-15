import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import {
  Video, Sparkles, Download, RefreshCw,
  Settings2, ChevronDown, Play, FileText,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  useListModels, useCreateGenerationJob,
  useListGenerationJobs, getListGenerationJobsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const STYLES = ["シネマティック", "アニメ・CGI", "ドキュメンタリー", "Vlog", "ウェビナー", "プロモーション映像"];
const DURATIONS = ["5秒", "10秒", "15秒", "30秒"];
const RATIOS = [
  { label: "16:9 横長（YouTube）", value: "16:9" },
  { label: "9:16 縦長（TikTok/Reels）", value: "9:16" },
  { label: "1:1 正方形（Instagram）", value: "1:1" },
];

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function AdminVideoGen() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("シネマティック");
  const [duration, setDuration] = useState("10秒");
  const [ratio, setRatio] = useState("16:9");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [showSettings, setShowSettings] = useState(false);

  const { data: modelsData } = useListModels({ query: { queryKey: ["/api/models", { type: "video" }] } });
  const { data: history } = useListGenerationJobs({ type: "video" });
  const genMutation = useCreateGenerationJob();

  const videoModels = (modelsData?.models ?? []).filter((m: any) => m.category === "video");

  useEffect(() => {
    if (videoModels.length > 0 && !selectedModelId) {
      setSelectedModelId(videoModels[0].id);
    }
  }, [videoModels.length]);

  const selectedModel = videoModels.find((m: any) => m.id === selectedModelId) ?? videoModels[0];

  const handleGenerate = async () => {
    if (!prompt.trim()) { toast({ title: "プロンプトを入力してください", variant: "destructive" }); return; }
    const fullPrompt = `[${style}] [${duration}] [${ratio}] ${prompt}`;
    try {
      await genMutation.mutateAsync({
        modelId: selectedModelId || (videoModels[0]?.id ?? ""),
        prompt: fullPrompt,
        type: "video",
        parameters: { duration, aspectRatio: ratio, style },
      });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "video" }) });
      toast({ title: "動画生成を開始しました", description: "完了まで数分かかる場合があります" });
    } catch {
      toast({ title: "生成に失敗しました", variant: "destructive" });
    }
  };

  const allJobs = history?.jobs ?? [];
  const completedJobs = allJobs.filter((j: any) => j.status === "completed");
  const pendingJobs = allJobs.filter((j: any) => j.status === "pending" || j.status === "processing");

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black flex items-center gap-2"><Video className="w-5 h-5 text-black/40" /> 動画生成</h1>
        <p className="text-black/40 text-sm mt-1">AIによる動画コンテンツの直接生成</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Settings */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-black/8 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-semibold text-black">生成設定</h3>

            {/* Prompt */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-1 block">動画プロンプト</label>
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={4}
                placeholder="例: A drone shot over Tokyo skyline at golden hour, cinematic movement, 4K quality"
                className="w-full bg-black/4 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>

            {/* Style */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">スタイル</label>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLES.map(s => (
                  <button key={s} onClick={() => setStyle(s)}
                    className={`text-xs py-1.5 rounded-lg border transition-all ${style === s ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{s}</button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">動画の長さ</label>
              <div className="grid grid-cols-4 gap-1.5">
                {DURATIONS.map(d => (
                  <button key={d} onClick={() => setDuration(d)}
                    className={`text-xs py-1.5 rounded-lg border transition-all ${duration === d ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>{d}</button>
                ))}
              </div>
            </div>

            {/* Ratio */}
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">アスペクト比</label>
              <div className="space-y-1.5">
                {RATIOS.map(r => (
                  <button key={r.value} onClick={() => setRatio(r.value)}
                    className={`w-full text-left text-xs px-3 py-2 rounded-lg border transition-all ${ratio === r.value ? "bg-black text-white border-black" : "border-black/10 text-black/50 hover:border-black/30"}`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Advanced */}
            <button onClick={() => setShowSettings(!showSettings)}
              className="w-full flex items-center justify-between text-xs text-black/40 hover:text-black transition-colors py-1">
              <span className="flex items-center gap-1.5"><Settings2 className="w-3.5 h-3.5" />詳細設定</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSettings ? "rotate-180" : ""}`} />
            </button>

            {showSettings && videoModels.length > 0 && (
              <div className="border-t border-black/6 pt-3">
                <label className="text-xs font-medium text-black/50 mb-1 block">モデル</label>
                <select value={selectedModelId} onChange={e => setSelectedModelId(e.target.value)}
                  className="w-full bg-black/4 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-black/20">
                  {videoModels.map((m: any) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            )}

            <button onClick={handleGenerate} disabled={genMutation.isPending || !prompt.trim()}
              className="w-full flex items-center justify-center gap-2 bg-black text-white py-3 rounded-xl text-sm font-medium hover:bg-black/80 disabled:opacity-40 transition-colors">
              {genMutation.isPending
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />生成リクエスト送信中...</>
                : <><Sparkles className="w-4 h-4" />動画を生成</>
              }
            </button>

            <div className="bg-black/4 rounded-xl p-3 text-xs text-black/40 leading-relaxed">
              <p className="font-semibold text-black/50 mb-1">⚠ 注意事項</p>
              <ul className="space-y-0.5">
                <li>• 動画生成には数分〜数十分かかります</li>
                <li>• 生成中はページを開いたままにしてください</li>
                <li>• モデルによって出力フォーマットが異なります</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="lg:col-span-3 space-y-4">
          {/* Pending */}
          {pendingJobs.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <p className="text-sm font-semibold text-black mb-3">生成中 ({pendingJobs.length}件)</p>
              <div className="space-y-2">
                {pendingJobs.map((j: any) => (
                  <div key={j.id} className="flex items-center gap-3 p-3 bg-black/3 rounded-xl border border-black/6">
                    <div className="w-5 h-5 border-2 border-black/20 border-t-black rounded-full animate-spin flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-black/60 truncate">{j.prompt}</p>
                      <p className="text-[10px] text-black/30">{j.status === "processing" ? "レンダリング中..." : "キュー待機中..."}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed */}
          {completedJobs.length > 0 ? (
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-black">生成済み動画</h3>
                <p className="text-xs text-black/30">{completedJobs.length}件</p>
              </div>
              <div className="space-y-4">
                {completedJobs.map((j: any) => {
                  const isVideo = j.resultUrls?.[0]?.startsWith("http");
                  const isScript = j.resultUrls?.[0] && !j.resultUrls[0].startsWith("http");
                  return (
                    <div key={j.id} className="border border-black/8 rounded-xl overflow-hidden">
                      {isVideo ? (
                        <video src={j.resultUrls[0]} controls className="w-full rounded-t-xl bg-black" style={{ maxHeight: 320 }} />
                      ) : isScript ? (
                        <div className="bg-black/4 p-4 rounded-t-xl">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="w-4 h-4 text-black/40" />
                            <span className="text-xs font-semibold text-black/50">生成されたスクリプト</span>
                          </div>
                          <p className="text-sm text-black/70 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">{j.resultUrls[0]}</p>
                        </div>
                      ) : (
                        <div className="bg-black/4 p-8 flex items-center justify-center rounded-t-xl">
                          <div className="text-center text-black/30"><Video className="w-8 h-8 mx-auto mb-2 opacity-30" /><p className="text-xs">処理完了</p></div>
                        </div>
                      )}
                      <div className="px-4 py-3 flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-black/50 truncate">{j.prompt}</p>
                          <p className="text-[10px] text-black/30">{j.createdAt ? new Date(j.createdAt).toLocaleDateString("ja-JP") : ""}</p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {isVideo && (
                            <a href={j.resultUrls[0]} download className="flex items-center gap-1 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                              <Download className="w-3.5 h-3.5" />保存
                            </a>
                          )}
                          {isScript && (
                            <button onClick={() => downloadText(j.resultUrls[0], `script_${j.id}.txt`)}
                              className="flex items-center gap-1 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                              <Download className="w-3.5 h-3.5" />スクリプト保存
                            </button>
                          )}
                          <button onClick={() => setPrompt(j.prompt ?? "")}
                            className="flex items-center gap-1 text-xs text-black/40 hover:text-black border border-black/10 px-2.5 py-1.5 rounded-lg transition-colors">
                            <RefreshCw className="w-3.5 h-3.5" />再生成
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            !genMutation.isPending && pendingJobs.length === 0 && (
              <div className="bg-white border border-black/8 rounded-2xl p-20 text-center">
                <Video className="w-12 h-12 text-black/10 mx-auto mb-4" />
                <p className="text-sm text-black/30 mb-1">プロンプトを入力して「動画を生成」を押してください</p>
                <p className="text-xs text-black/20">Runway, Sora, Pika などのモデルに対応</p>
              </div>
            )
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
