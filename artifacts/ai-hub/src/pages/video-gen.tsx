import { useState } from "react";
import { useListModels, useCreateGenerationJob, useListGenerationJobs } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Video, Sparkles, Clock, Film } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ja } from "date-fns/locale";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";

const statusLabel: Record<string, string> = {
  pending: "待機中",
  processing: "処理中",
  completed: "完了",
  failed: "失敗",
};

const statusColor: Record<string, string> = {
  completed: "bg-black/10 text-black/70",
  failed: "bg-red-100 text-red-500",
  pending: "bg-black/8 text-black/40",
  processing: "bg-black/8 text-black/50",
};

export default function VideoGen() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const [prompt, setPrompt] = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [duration, setDuration] = useState("5");
  const [ratio, setRatio] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: models } = useListModels({ categoryId: undefined, search: undefined, featured: undefined });
  const videoModels = models?.filter(m => m.modelType === "video") ?? [];

  const { data: jobs, refetch: refetchJobs } = useListGenerationJobs({ type: "video" }, {
    query: { enabled: isAuthenticated, refetchInterval: isGenerating ? 3000 : false },
  });

  const createJob = useCreateGenerationJob();

  const handleGenerate = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (!prompt.trim()) { toast({ title: "プロンプトを入力してください", variant: "destructive" }); return; }
    if (!selectedModelId) { toast({ title: "モデルを選択してください", variant: "destructive" }); return; }

    setIsGenerating(true);
    try {
      await createJob.mutateAsync({
        data: {
          type: "video",
          aiModelId: parseInt(selectedModelId),
          prompt,
          params: { duration: parseInt(duration), ratio, resolution },
        },
      });
      toast({ title: "動画生成を開始しました" });
      refetchJobs();
      setPrompt("");
    } catch (e: any) {
      toast({ title: "生成に失敗しました", description: e.message, variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedModel = videoModels.find(m => m.id === parseInt(selectedModelId));

  return (
    <AppSidebarLayout
      headerLeft={
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4 text-black/50" />
          <span className="font-semibold text-sm text-black">動画生成</span>
        </div>
      }
    >
      <div className="flex h-full min-h-0">

        {/* 左：コントロールパネル */}
        <div className="w-72 border-r border-black/6 flex flex-col flex-shrink-0 overflow-y-auto">
          <div className="p-5 space-y-5">

            {/* モデル選択 */}
            <div>
              <Label className="text-xs font-medium mb-3 block text-black/40 uppercase tracking-wider">モデルを選択</Label>
              <div className="space-y-2">
                {videoModels.map(model => (
                  <button
                    key={model.id}
                    onClick={() => setSelectedModelId(String(model.id))}
                    className={`w-full p-3 rounded-xl border text-left transition-all ${
                      selectedModelId === String(model.id)
                        ? "border-black/40 bg-black/6"
                        : "border-black/8 hover:border-black/20"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-medium text-sm text-black">{model.name}</span>
                      {model.badge && (
                        <Badge variant="secondary" className="text-xs bg-black/8 text-black/50 border-0">{model.badge}</Badge>
                      )}
                    </div>
                    <span className="text-xs text-black/35">{model.provider?.name}</span>
                    <div className="mt-1 text-xs text-black/50 font-medium">{model.creditCost} クレジット</div>
                  </button>
                ))}
              </div>
            </div>

            {/* プロンプト */}
            <div>
              <Label className="text-xs font-medium mb-2 block text-black/40 uppercase tracking-wider">動画の説明</Label>
              <Textarea
                placeholder="夕暮れの未来都市を空撮したシネマティックショット..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                rows={4}
                className="resize-none bg-black/5 border-black/10 placeholder:text-black/20 text-sm"
              />
            </div>

            {/* パラメーター */}
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium mb-1.5 block text-black/40">長さ</Label>
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger className="bg-black/5 border-black/10 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 秒</SelectItem>
                    <SelectItem value="5">5 秒</SelectItem>
                    <SelectItem value="10">10 秒</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium mb-1.5 block text-black/40">アスペクト比</Label>
                <Select value={ratio} onValueChange={setRatio}>
                  <SelectTrigger className="bg-black/5 border-black/10 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="16:9">16:9 横長</SelectItem>
                    <SelectItem value="9:16">9:16 縦長</SelectItem>
                    <SelectItem value="1:1">1:1 正方形</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium mb-1.5 block text-black/40">解像度</Label>
                <Select value={resolution} onValueChange={setResolution}>
                  <SelectTrigger className="bg-black/5 border-black/10 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="480p">480p</SelectItem>
                    <SelectItem value="720p">720p</SelectItem>
                    <SelectItem value="1080p">1080p</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim() || !selectedModelId}
              className="w-full h-10 text-sm gap-2 bg-black text-white hover:bg-black/80"
            >
              {isGenerating
                ? <><Loader2 className="w-4 h-4 animate-spin" /> 生成中...</>
                : <><Sparkles className="w-4 h-4" /> 動画を生成{selectedModel ? `（${selectedModel.creditCost} cr）` : ""}</>
              }
            </Button>
          </div>
        </div>

        {/* 右：生成履歴 */}
        <div className="flex-1 p-6 overflow-y-auto">
          <h2 className="text-sm font-semibold mb-4 flex items-center gap-2 text-black/60">
            <Film className="w-4 h-4" /> 生成履歴
          </h2>
          {!isAuthenticated ? (
            <div className="text-center py-12 text-black/30 text-sm">
              ログインすると生成履歴が表示されます
            </div>
          ) : !jobs?.length ? (
            <div className="flex flex-col items-center justify-center min-h-[300px] border border-dashed border-black/8 rounded-2xl text-sm text-black/25">
              <Video className="w-9 h-9 mx-auto mb-3 opacity-30" />
              <p>まだ動画を生成していません</p>
            </div>
          ) : (
            <div className="space-y-2">
              {jobs.map(job => (
                <div key={job.id} className="border border-black/8 rounded-xl p-4 flex items-start gap-4 hover:border-black/15 transition-colors">
                  <div className="w-14 h-10 rounded-lg bg-black/5 flex items-center justify-center flex-shrink-0">
                    <Video className="w-5 h-5 text-black/25" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-black truncate">{job.prompt}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${statusColor[job.status] ?? statusColor.pending}`}>
                        {statusLabel[job.status] ?? job.status}
                      </span>
                      <span className="text-xs text-black/30 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true, locale: ja })}
                      </span>
                      <span className="text-xs text-black/30">{job.creditUsed} cr</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppSidebarLayout>
  );
}
