import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import {
  useListModels, useCreateGenerationJob,
  useListGenerationJobs, getListGenerationJobsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import {
  ArrowUp, Download, Loader2, X, Wand2, ZoomIn,
  ChevronDown, Search, SlidersHorizontal, Plus, Mic
} from "lucide-react";

/* ── プロバイダーブランドカラー (chat.tsx と同じ) ── */
const providerBrand: Record<string, { bg: string; label: string }> = {
  openai:      { bg: "#000000", label: "OAI" },
  anthropic:   { bg: "#c96442", label: "ANT" },
  google:      { bg: "#4285f4", label: "G"   },
  deepseek:    { bg: "#4f6ef7", label: "DS"  },
  mistral:     { bg: "#ff7000", label: "MST" },
  stability:   { bg: "#7c3aed", label: "SA"  },
  midjourney:  { bg: "#000000", label: "MJ"  },
  dalle:       { bg: "#000000", label: "DL"  },
};

function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = model.provider?.slug ?? "";
  const brand = providerBrand[slug];
  if (model.thumbnailUrl && !imgFailed) {
    return (
      <img src={model.thumbnailUrl} alt={model.name}
        className="w-full h-full object-cover"
        onError={() => setImgFailed(true)} />
    );
  }
  if (brand) {
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ background: brand.bg }}>
        <span className="text-white font-bold select-none"
          style={{ fontSize: brand.label.length > 2 ? "10px" : "13px" }}>
          {brand.label}
        </span>
      </div>
    );
  }
  const initial = model.name.replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-black/6">
      <span className="text-sm font-bold text-black/40 select-none">{initial}</span>
    </div>
  );
}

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
  const [showModelPanel, setShowModelPanel] = useState(false);
  const [modelSearch, setModelSearch] = useState("");

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data: models } = useListModels({ query: { queryKey: ["/api/models", { type: "image" }] } });
  const imageModels = models?.filter(m => m.modelType === "image") || [];

  if (imageModels.length > 0 && !selectedModelId) {
    setSelectedModelId(imageModels[0].id.toString());
  }

  const filteredModels = modelSearch.trim()
    ? imageModels.filter(m => m.name.toLowerCase().includes(modelSearch.toLowerCase()))
    : imageModels;

  const { data: history } = useListGenerationJobs({
    query: { queryKey: ["/api/generation", { type: "image" }] }
  });
  const imageJobs = history?.filter(j => j.type === "image") || [];

  const generateMutation = useCreateGenerationJob();

  const selectedModel = imageModels.find(m => m.id.toString() === selectedModelId);
  const isNewSession = imageJobs.length === 0 && !generateMutation.isPending;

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
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
  };

  const selectedJob = previewJob ? imageJobs.find(j => j.id === previewJob) : null;

  /* ── 共通入力 UI (chat.tsx と同じ inline 構造) ── */
  const inputBox = (
    <div className="w-full">
      {/* オプション展開パネル（上に展開） */}
      <AnimatePresence>
        {showOptions && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="border border-black/12 rounded-2xl bg-white shadow-sm mb-2 px-4 py-3 flex flex-wrap gap-3 items-center">
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-black/35">アスペクト比:</span>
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
              <input
                type="text"
                placeholder="ネガティブプロンプト（任意）"
                value={negativePrompt}
                onChange={e => setNegativePrompt(e.target.value)}
                className="flex-1 min-w-[160px] text-xs bg-black/5 rounded-lg px-3 py-1.5 text-black/70 placeholder:text-black/25 focus:outline-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* メイン入力ボックス — chat.tsx と同じ inline flex 構造 */}
      <div className="border border-black/12 rounded-2xl bg-white shadow-sm focus-within:border-black/25 focus-within:shadow-md transition-all overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3">
          {/* + ボタン（ファイルアップロード） */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex-shrink-0 text-black/25 hover:text-black transition-colors"
          >
            <Plus className="w-5 h-5" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" />

          {/* テキストエリア */}
          <textarea
            ref={textareaRef}
            rows={1}
            placeholder="メッセージを入力..."
            value={prompt}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            className="flex-1 resize-none outline-none text-sm text-black placeholder:text-black/30 bg-transparent leading-relaxed min-h-[24px] max-h-[180px] overflow-y-auto"
            style={{ height: "24px" }}
          />

          {/* 右側ボタン群 */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => setShowOptions(v => !v)}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors ${
                showOptions ? "text-black bg-black/8" : "text-black/25 hover:text-black hover:bg-black/5"
              }`}
              title="オプション"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 flex items-center justify-center rounded-full text-black/25 hover:text-black hover:bg-black/5 transition-colors">
              <Mic className="w-4 h-4" />
            </button>
            <button
              onClick={handleSubmit}
              disabled={!prompt.trim() || !selectedModelId || generateMutation.isPending}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition-all ${
                prompt.trim() && selectedModelId
                  ? "bg-black text-white hover:bg-black/80"
                  : "bg-black/8 text-black/25 cursor-not-allowed"
              }`}
            >
              {generateMutation.isPending
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <ArrowUp className="w-4 h-4" />
              }
            </button>
          </div>
        </div>

      </div>
    </div>
  );

  return (
    <AppSidebarLayout
      headerLeft={
        <button
          onClick={() => { setShowModelPanel(true); setModelSearch(""); }}
          className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg hover:bg-black/6 transition-colors group"
        >
          <span className="font-semibold text-sm text-black">
            {selectedModel?.name ?? "モデルを選択"}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-colors" />
        </button>
      }
    >
      <div className="flex h-full min-h-0 overflow-hidden">

        {/* ── メインエリア ── */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">

          {/* ── モデル選択パネル (chat.tsx と同じ全画面スタイル) ── */}
          <AnimatePresence>
            {showModelPanel && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="absolute inset-0 bg-white z-30 flex flex-col"
              >
                {/* ヘッダー */}
                <div className="flex items-center justify-between px-6 py-3 border-b border-black/6 flex-shrink-0">
                  <h2 className="font-semibold text-sm text-black">画像モデルを選択</h2>
                  <button
                    onClick={() => setShowModelPanel(false)}
                    className="w-7 h-7 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 検索バー */}
                <div className="px-6 py-4 flex-shrink-0">
                  <div className="flex items-center gap-3 border border-black/12 rounded-2xl bg-white shadow-sm px-4 py-3 focus-within:border-black/25 focus-within:shadow-md transition-all">
                    <Search className="w-4 h-4 text-black/30 flex-shrink-0" />
                    <input
                      autoFocus
                      value={modelSearch}
                      onChange={e => setModelSearch(e.target.value)}
                      placeholder="モデルを検索..."
                      className="flex-1 text-sm bg-transparent outline-none text-black placeholder:text-black/30"
                    />
                    {modelSearch && (
                      <button onClick={() => setModelSearch("")} className="text-black/25 hover:text-black transition-colors">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* モデルグリッド */}
                <div className="flex-1 overflow-y-auto px-6 pb-8">
                  {filteredModels.length === 0 ? (
                    <div className="py-20 text-center text-black/30 flex flex-col items-center">
                      <Search className="w-8 h-8 mb-3 opacity-30" />
                      <p className="text-sm">該当するモデルが見つかりませんでした。</p>
                    </div>
                  ) : (
                    <div className="pt-2">
                      {!modelSearch.trim() && (
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-base font-semibold text-black">画像</h3>
                          <span className="text-xs text-black/30">{imageModels.length} モデル</span>
                        </div>
                      )}
                      <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-x-4 gap-y-6">
                        {filteredModels.map(model => {
                          const isSelected = model.id.toString() === selectedModelId;
                          return (
                            <button
                              key={model.id}
                              onClick={() => { setSelectedModelId(model.id.toString()); setShowModelPanel(false); }}
                              className="flex flex-col items-center gap-1.5 cursor-pointer group"
                            >
                              <div className={`w-[68px] h-[68px] rounded-[16px] overflow-hidden border bg-white transition-all duration-200 shadow-sm ${
                                isSelected
                                  ? "border-black/40 ring-2 ring-black/20 scale-105"
                                  : "border-black/8 group-hover:scale-105"
                              }`}>
                                <ModelIcon model={model} />
                              </div>
                              <span className={`text-[11px] text-center line-clamp-2 leading-tight w-full transition-colors ${
                                isSelected ? "text-black font-semibold" : "text-black/55 group-hover:text-black"
                              }`}>{model.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {isNewSession ? (
            /* ── 初期：中央にテキストボックス ── */
            <div className="flex-1 flex flex-col items-center justify-center px-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mb-6 flex flex-col items-center gap-2"
              >
                <h1 className="text-2xl font-semibold text-black">どんな画像をつくりますか？</h1>
                <p className="text-sm text-black/30">AIと会話して画像を生成しましょう</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.1 }}
                className="w-full max-w-2xl relative"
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
                      <div className="flex justify-end">
                        <div className="max-w-[75%] bg-black text-white text-sm rounded-2xl rounded-tr-sm px-4 py-3 leading-relaxed">
                          {job.prompt}
                        </div>
                      </div>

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

              <div className="px-4 pb-5 pt-2 flex-shrink-0">
                <div className="max-w-2xl mx-auto relative">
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
                      <div className="text-xs text-black/30">
                        {format(new Date(selectedJob.createdAt), "M月d日 HH:mm", { locale: ja })}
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
