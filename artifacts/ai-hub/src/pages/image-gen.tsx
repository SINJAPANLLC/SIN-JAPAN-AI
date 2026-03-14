import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useListModels, useCreateGenerationJob, useListGenerationJobs, getListGenerationJobsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import {
  ImageIcon, ArrowUp, Download, Loader2, X,
  Wand2, ZoomIn, ChevronDown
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
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const modelDropdownRef = useRef<HTMLDivElement>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const queryClient = useQueryClient();

  const { data: models } = useListModels({ query: { queryKey: ["/api/models", { type: "image" }] } });
  const imageModels = models?.filter(m => m.modelType === "image") || [];

  if (imageModels.length > 0 && !selectedModelId) {
    setSelectedModelId(imageModels[0].id.toString());
  }

  const { data: history } = useListGenerationJobs({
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

  const handleSubmit = async () => {
    if (!prompt.trim() || !selectedModelId || generateMutation.isPending) return;
    const p = prompt.trim();
    setPrompt("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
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
    : null;

  const selectedModel = imageModels.find(m => m.id.toString() === selectedModelId);
  const isNewSession = imageJobs.length === 0 && !generateMutation.isPending;

  // クリック外でモデルドロップダウンを閉じる
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target as Node)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* ── ヘッダー用モデルピッカー ── */
  const modelPicker = (
    <div ref={modelDropdownRef} className="relative">
      <button
        onClick={() => setShowModelDropdown(v => !v)}
        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-black/6 transition-colors group"
      >
        <span className="font-semibold text-sm text-black">
          {selectedModel?.name ?? "モデルを選択"}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-all ${showModelDropdown ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {showModelDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.12 }}
            className="absolute left-0 top-full mt-1 w-56 bg-white border border-black/10 rounded-xl shadow-lg overflow-hidden z-50"
          >
            <div className="px-3 py-2 border-b border-black/6">
              <p className="text-xs text-black/40 font-medium">画像モデル</p>
            </div>
            <div className="py-1 max-h-60 overflow-y-auto">
              {imageModels.length === 0 ? (
                <p className="text-xs text-black/30 px-3 py-2">モデルが見つかりません</p>
              ) : (
                imageModels.map(model => (
                  <button
                    key={model.id}
                    onClick={() => { setSelectedModelId(model.id.toString()); setShowModelDropdown(false); }}
                    className={`w-full text-left flex items-center gap-2 px-3 py-2 text-sm transition-colors ${
                      model.id.toString() === selectedModelId
                        ? "bg-black/6 text-black font-medium"
                        : "text-black/70 hover:bg-black/4 hover:text-black"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-black/30 flex-shrink-0" />
                    {model.name}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  /* ── 共通入力 UI ── */
  const inputBox = (
    <div className="w-full">
      <AnimatePresence>
        {showOptions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-2"
          >
            <div className="flex flex-wrap gap-2 px-1 pb-1">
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
              <div className="w-full">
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

      <div className="relative border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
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
          <button
            onClick={() => setShowOptions(v => !v)}
            className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg transition-colors ${
              showOptions ? "bg-black/8 text-black/60" : "text-black/30 hover:text-black/50 hover:bg-black/5"
            }`}
          >
            <ChevronDown className={`w-3 h-3 transition-transform ${showOptions ? "rotate-180" : ""}`} />
            オプション
            <span className="text-black/25">· {aspectRatio}</span>
          </button>
          <button
            onClick={handleSubmit}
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
  );

  return (
    <AppSidebarLayout headerLeft={modelPicker}>
      <div className="flex h-full min-h-0 overflow-hidden">

        {/* ── メインエリア ── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">

          {isNewSession ? (
            /* ── 初期：中央にテキストボックス ── */
            <div className="flex-1 flex flex-col items-center justify-center px-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mb-6 flex flex-col items-center gap-2"
              >
                <div className="w-12 h-12 rounded-2xl border border-black/8 flex items-center justify-center mb-2">
                  <Wand2 className="w-6 h-6 text-black/30" />
                </div>
                <h1 className="text-2xl font-semibold text-black">どんな画像を生成しますか？</h1>
                <p className="text-sm text-black/30">プロンプトを入力して AI に画像を生成させましょう</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="w-full max-w-2xl"
              >
                {inputBox}
                <p className="text-center text-xs text-black/20 mt-3">
                  SIN JAPAN AI は誤情報を含む場合があります。重要な情報は必ず確認してください。
                </p>
              </motion.div>
            </div>
          ) : (
            /* ── 生成後：会話 + 下固定入力 ── */
            <>
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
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
                            <p className="text-sm text-red-400 py-2">生成に失敗しました。</p>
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

                  {/* 生成中の仮メッセージ */}
                  {generateMutation.isPending && (
                    <div className="space-y-3">
                      <div className="flex justify-end">
                        <div className="max-w-[75%] bg-black text-white text-sm rounded-2xl rounded-tr-sm px-4 py-3 opacity-60">
                          生成中...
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
              </div>

              {/* 下固定入力 */}
              <div className="px-4 pb-5 pt-2 flex-shrink-0">
                <div className="max-w-2xl mx-auto">
                  {inputBox}
                </div>
              </div>
            </>
          )}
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
