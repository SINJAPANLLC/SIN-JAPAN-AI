import { useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useListModels, useCreateGenerationJob, useListGenerationJobs } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ImageIcon, Wand2, Download, Loader2, ImagePlus } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { useQueryClient } from "@tanstack/react-query";
import { getListGenerationJobsQueryKey } from "@workspace/api-client-react";

const statusLabel: Record<string, string> = {
  pending: "待機中",
  processing: "処理中",
  completed: "完了",
  failed: "失敗",
};

export default function ImageGen() {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState("1:1");

  const queryClient = useQueryClient();

  const { data: models } = useListModels({ query: { queryKey: ["/api/models", { type: 'image' }] } });
  const imageModels = models?.filter(m => m.modelType === 'image') || [];
  
  if (imageModels.length > 0 && !selectedModelId) {
    setSelectedModelId(imageModels[0].id.toString());
  }

  const { data: history } = useListGenerationJobs({ query: { queryKey: ["/api/generation", { type: 'image' }] } });
  const imageHistory = history?.filter(j => j.type === 'image') || [];

  const generateMutation = useCreateGenerationJob();

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || !selectedModelId) return;

    try {
      await generateMutation.mutateAsync({
        data: {
          type: "image",
          aiModelId: parseInt(selectedModelId, 10),
          prompt,
          negativePrompt: negativePrompt || null,
          params: { aspectRatio }
        }
      });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: 'image' }) });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <AppLayout>
      <div className="container mx-auto px-4 md:px-6 py-8 flex flex-col lg:flex-row gap-8 min-h-[calc(100vh-4rem)]">
        
        {/* 左：コントロールパネル */}
        <div className="w-full lg:w-80 flex flex-col gap-5">
          <div>
            <h1 className="text-2xl font-bold mb-1 flex items-center gap-2 text-black">
              <ImageIcon className="w-6 h-6 text-black/50" />
              画像生成
            </h1>
            <p className="text-black/35 text-sm">テキストから画像を生成</p>
          </div>

          <div className="bg-card border border-black/8 rounded-2xl p-5 space-y-5">
            <form onSubmit={handleGenerate} className="space-y-5">
              
              <div className="space-y-1.5">
                <Label className="text-xs text-black/40 uppercase tracking-wider">モデル</Label>
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                  <SelectTrigger className="bg-black/5 border-black/10 text-foreground text-sm">
                    <SelectValue placeholder="モデルを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {imageModels.map(model => (
                      <SelectItem key={model.id} value={model.id.toString()}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-1.5">
                <Label className="text-xs text-black/40 uppercase tracking-wider">アスペクト比</Label>
                <Select value={aspectRatio} onValueChange={setAspectRatio}>
                  <SelectTrigger className="bg-black/5 border-black/10 text-foreground text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1:1">1:1 正方形</SelectItem>
                    <SelectItem value="16:9">16:9 横長</SelectItem>
                    <SelectItem value="9:16">9:16 縦長</SelectItem>
                    <SelectItem value="4:3">4:3</SelectItem>
                    <SelectItem value="3:2">3:2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-black/40 uppercase tracking-wider">プロンプト</Label>
                <Textarea 
                  placeholder="美しい富士山の夕焼け、写真リアリズム、4K 超高解像度..." 
                  className="resize-none min-h-[120px] bg-black/5 border-black/10 text-foreground placeholder:text-black/20 focus-visible:ring-white/20 text-sm"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-black/40 uppercase tracking-wider">ネガティブプロンプト（任意）</Label>
                <Textarea 
                  placeholder="ぼかし、低品質、アニメ..." 
                  className="resize-none min-h-[72px] bg-black/5 border-black/10 text-foreground placeholder:text-black/20 focus-visible:ring-white/20 text-sm"
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                />
              </div>

              <Button 
                type="submit" 
                className="w-full gap-2 bg-black text-foreground hover:bg-black/90 h-10 text-sm"
                disabled={generateMutation.isPending || !prompt.trim() || !selectedModelId}
              >
                {generateMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> 生成中...</>
                ) : (
                  <><Wand2 className="w-4 h-4" /> 画像を生成</>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* 右：結果エリア */}
        <div className="flex-1">
          {generateMutation.isPending ? (
            <div className="h-full flex flex-col items-center justify-center min-h-[400px]">
              <div className="w-14 h-14 rounded-2xl border border-black/10 flex items-center justify-center mb-4">
                <Loader2 className="w-7 h-7 animate-spin text-black/30" />
              </div>
              <p className="text-black/35 text-sm">画像を生成中...</p>
            </div>
          ) : imageHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center min-h-[400px] border border-dashed border-black/8 rounded-2xl">
              <ImagePlus className="w-11 h-11 mb-4 text-black/15" />
              <h3 className="font-semibold text-black/30 text-sm mb-1">まだ画像がありません</h3>
              <p className="text-xs text-black/20">プロンプトを入力して画像を生成してください</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {imageHistory.map((job, i) => (
                <motion.div 
                  key={job.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative group aspect-square rounded-xl overflow-hidden border border-black/8 bg-black/3"
                >
                  {job.resultUrl ? (
                    <img src={job.resultUrl} alt={job.prompt} className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-black/3">
                      <ImageIcon className="w-8 h-8 text-black/15 mb-2" />
                      <span className="text-xs text-black/25">{statusLabel[job.status] ?? job.status}</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
                    <p className="text-xs text-black/70 line-clamp-2 mb-2">{job.prompt}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-black/35">{format(new Date(job.createdAt), 'M月d日', { locale: ja })}</span>
                      {job.resultUrl && (
                        <a href={job.resultUrl} download className="flex items-center gap-1 text-xs text-black/60 hover:text-black">
                          <Download className="w-3 h-3" />
                          保存
                        </a>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
