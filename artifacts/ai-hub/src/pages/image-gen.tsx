import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useListModels, useCreateGenerationJob, useListGenerationJobs, getListGenerationJobsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import {
  ImageIcon, ArrowUp, Download, Loader2, X, ChevronDown,
  Wand2, ImagePlus, ZoomIn
} from "lucide-react";

const ASPECT_OPTIONS = [
  { value: "1:1",  label: "1:1" },
  { value: "16:9", label: "16:9" },
  { value: "9:16", label: "9:16" },
  { value: "4:3",  label: "4:3" },
  { value: "3:2",  label: "3:2" },
];

export default function ImageGen() {
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [showOptions, setShowOptions] = useState(false);
  const [previewJob, setPreviewJob] = useState<number | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();

  const { data: models } = useListModels({ query: { queryKey: ["/api/models", { type: "image" }] } });
  const imageModels = models?.filter(m => m.modelType === "image") || [];

  if (imageModels.length > 0 && !selectedModelId) {
    setSelectedModelId(imageModels[0].id.toString());
  }

  const { data: history, isLoading } = useListGenerationJobs({
    query: { queryKey: ["/api/generation", { type: "image" }] }
  });
  const imageJobs = history?.filter(j => j.type === "image") || [];

  const generateMutation = useCreateGenerationJob();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [imageJobs.length]);

  useEffect(() => {
    const hasProcessing = imageJobs.some(j => j.status === "pending" || j.status === "processing");
    if (hasProcessing) {
      const t = setInterval(() => {
        queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
      }, 3000);
      return () => clearInterval(t);
    }
  }, [imageJobs, queryClient]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || !selectedModelId || generateMutation.isPending) return;
    const p = prompt.trim();
    setPrompt("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    try {
      const job = await generateMutation.mutateAsync({
        data: {
          type: "image",
          aiModelId: parseInt(selectedModelId, 10),
          prompt: p,
          negativePrompt: negativePrompt || null,
          params: { aspectRatio },
        },
      });
      queryClient.invalidateQueries({ queryKey: getListGenerationJobsQueryKey({ type: "image" }) });
      if (job?.id) setPreviewJob(job.id);
    } catch (err) {
      console.error(err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  };

  const selectedJob = previewJob
    ? imageJobs.find(j => j.id === previewJob)
    : imageJobs.find(j => j.resultUrl);

  const selectedModel = imageModels.find(m => m.id.toString() === selectedModelId);

  return (
    <AppSidebarLayout
      headerLeft={
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-black/40" />
          <span className="text-sm font-medium text-black/70">画像生成</span>
        </div>
      }
    >
      <div className="flex h-full min-h-0 overflow-hidden">

        {/* ── メイン会話エリア ── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">

          {/* メッセージリスト */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-5 h-5 animate-spin text-black/20" />
              </div>
            ) : imageJobs.length === 0 && !generateMutation.isPending ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <div className="w-14 h-14 rounded-2xl border border-black/8 flex items-center justify-center">
                  <ImagePlus className="w-7 h-7 text-black/20" />
                </div>
                <p className="text-sm text-black/30">プロンプトを入力して画像を生成してください</p>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto w-full space-y-6">
                {imageJobs.slice().reverse().map(job => (
                  <div key={job.id} className="space-y-3">
                    {/* ユーザープロンプト（右） */}
                    <div className="flex justify-end">
                      <div className="max-w-[75%] bg-black text-white text-sm rounded-2xl rounded-tr-sm px-4 py-3 leading-relaxed">
                        {job.prompt}
                      </div>
                    </div>

                    {/* AI レスポンス（左） */}
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Wand2 className="w-3.5 h-3.5 text-black/40" />
                      </div>
                      <div className="flex-1">
                        {job.status === "pending" || job.status === "processing" ? (
                          <div className="flex items-center gap-2 py-2">
                            <Loader2 className="w-4 h-4 animate-spin text-black/30" />
                            <span className="text-sm text-black/40">生成中...</span>
                          </div>
                        ) : job.status === "failed" ? (
                          <p className="text-sm text-red-400 py-2">生成に失敗しました。もう一度お試しください。</p>
                        ) : job.resultUrl ? (
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-2"
                          >
                            <p className="text-sm text-black/50">画像を生成しました</p>
                            <div
                              className="relative group cursor-pointer rounded-xl overflow-hidden border border-black/8 inline-block"
                              onClick={() => setPreviewJob(previewJob === job.id ? null : job.id)}
                            >
                              <img
                                src={job.resultUrl}
                                alt={job.prompt}
                                className="max-w-[240px] max-h-[240px] object-cover block"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                                <ZoomIn className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-black/30">
                              <span>{format(new Date(job.createdAt), "M月d日 HH:mm", { locale: ja })}</span>
                              <a
                                href={job.resultUrl}
                                download
                                className="flex items-center gap-1 hover:text-black/60 transition-colors"
                                onClick={e => e.stopPropagation()}
                              >
                                <Download className="w-3 h-3" /> 保存
                              </a>
                            </div>
                          </motion.div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}

                {/* 送信中の仮メッセージ */}
                {generateMutation.isPending && (
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <div className="max-w-[75%] bg-black text-white text-sm rounded-2xl rounded-tr-sm px-4 py-3 opacity-60">
                        {prompt || "生成中..."}
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-7 h-7 rounded-full bg-black/8 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Wand2 className="w-3.5 h-3.5 text-black/40" />
                      </div>
                      <div className="flex items-center gap-2 py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-black/30" />
                        <span className="text-sm text-black/40">生成中...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── 入力エリア ── */}
          <div className="px-4 pb-5 pt-2 flex-shrink-0">
            <div className="max-w-2xl mx-auto">
              {/* オプション行 */}
              <AnimatePresence>
                {showOptions && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-wrap gap-2 mb-3 px-1">
                      {/* モデル選択 */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-black/35">モデル:</span>
                        <select
                          value={selectedModelId}
                          onChange={e => setSelectedModelId(e.target.value)}
                          className="text-xs bg-black/5 border border-black/8 rounded-lg px-2 py-1 text-black/70 focus:outline-none"
                        >
                          {imageModels.map(m => (
                            <option key={m.id} value={m.id.toString()}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                      {/* アスペクト比 */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-black/35">比率:</span>
                        <div className="flex gap-1">
                          {ASPECT_OPTIONS.map(opt => (
                            <button
                              key={opt.value}
                              onClick={() => setAspectRatio(opt.value)}
                              className={`text-xs px-2 py-0.5 rounded-md transition-colors ${
                                aspectRatio === opt.value
                                  ? "bg-black text-white"
                                  : "bg-black/5 text-black/50 hover:bg-black/10"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* ネガティブプロンプト */}
                      <div className="w-full mt-1">
                        <input
                          type="text"
                          placeholder="ネガティブプロンプト（任意）"
                          value={negativePrompt}
                          onChange={e => setNegativePrompt(e.target.value)}
                          className="w-full text-xs bg-black/5 border border-black/8 rounded-lg px-3 py-1.5 text-black/70 placeholder:text-black/25 focus:outline-none focus:border-black/20"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* テキストエリア */}
              <div className="relative border border-black/10 rounded-2xl bg-white shadow-sm focus-within:border-black/25 transition-colors">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  placeholder="画像のプロンプトを入力..."
                  value={prompt}
                  onChange={handleTextareaChange}
                  onKeyDown={handleKeyDown}
                  className="w-full resize-none bg-transparent px-4 pt-3.5 pb-12 text-sm placeholder:text-black/25 focus:outline-none leading-relaxed max-h-40 overflow-y-auto"
                />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
                  {/* オプション切替 */}
                  <button
                    onClick={() => setShowOptions(v => !v)}
                    className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition-colors ${
                      showOptions ? "bg-black/8 text-black/60" : "text-black/30 hover:text-black/50 hover:bg-black/5"
                    }`}
                  >
                    <ChevronDown className={`w-3 h-3 transition-transform ${showOptions ? "rotate-180" : ""}`} />
                    オプション
                    {selectedModel && (
                      <span className="ml-1 text-black/25">{selectedModel.name}</span>
                    )}
                    <span className="text-black/25">· {aspectRatio}</span>
                  </button>

                  {/* 送信ボタン */}
                  <button
                    onClick={() => handleSubmit()}
                    disabled={!prompt.trim() || !selectedModelId || generateMutation.isPending}
                    className="w-8 h-8 rounded-full bg-black flex items-center justify-center disabled:opacity-25 hover:bg-black/80 transition-colors"
                  >
                    {generateMutation.isPending
                      ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                      : <ArrowUp className="w-4 h-4 text-white" />
                    }
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── 右パネル：プレビュー ── */}
        <AnimatePresence>
          {selectedJob && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 360, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="border-l border-black/6 flex flex-col flex-shrink-0 overflow-hidden bg-white"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-black/6">
                <span className="text-xs font-medium text-black/50">プレビュー</span>
                <button
                  onClick={() => setPreviewJob(null)}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-black/30 hover:text-black hover:bg-black/5 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                {selectedJob.status === "pending" || selectedJob.status === "processing" ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 min-h-[200px]">
                    <Loader2 className="w-8 h-8 animate-spin text-black/20" />
                    <p className="text-xs text-black/30">生成中...</p>
                  </div>
                ) : selectedJob.resultUrl ? (
                  <>
                    <img
                      src={selectedJob.resultUrl}
                      alt={selectedJob.prompt}
                      className="w-full rounded-xl border border-black/8 object-cover"
                    />
                    <div className="space-y-2">
                      <p className="text-xs text-black/50 leading-relaxed">{selectedJob.prompt}</p>
                      <div className="flex items-center gap-2 text-xs text-black/30">
                        <span>{format(new Date(selectedJob.createdAt), "M月d日 HH:mm", { locale: ja })}</span>
                      </div>
                      <a
                        href={selectedJob.resultUrl}
                        download
                        className="flex items-center justify-center gap-1.5 w-full text-xs bg-black text-white py-2 rounded-lg hover:bg-black/80 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" /> ダウンロード
                      </a>
                    </div>
                  </>
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppSidebarLayout>
  );
}
