import { Redirect } from "wouter";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useListModels, useListCategories } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Search, ChevronRight, ArrowUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";

const providerBrand: Record<string, { bg: string; fg: string; label: string }> = {
  "openai":           { bg: "#000000", fg: "#ffffff", label: "OAI" },
  "anthropic":        { bg: "#c96442", fg: "#ffffff", label: "ANT" },
  "google":           { bg: "#4285f4", fg: "#ffffff", label: "G"   },
  "deepseek":         { bg: "#4f6ef7", fg: "#ffffff", label: "DS"  },
  "mistral":          { bg: "#ff7000", fg: "#ffffff", label: "MST" },
  "stability":        { bg: "#7c3aed", fg: "#ffffff", label: "SAI" },
  "black-forest-labs":{ bg: "#166534", fg: "#ffffff", label: "BFL" },
  "runway":           { bg: "#111111", fg: "#ffffff", label: "RW"  },
  "kling":            { bg: "#e11d48", fg: "#ffffff", label: "KLG" },
  "pika":             { bg: "#6d28d9", fg: "#ffffff", label: "PKA" },
  "xai":              { bg: "#000000", fg: "#ffffff", label: "X"   },
  "meta":             { bg: "#0866ff", fg: "#ffffff", label: "MT"  },
  "cohere":           { bg: "#1a7f3c", fg: "#ffffff", label: "CO"  },
  "alibaba":          { bg: "#ff6a00", fg: "#ffffff", label: "QB"  },
  "elevenlabs":       { bg: "#111111", fg: "#ffffff", label: "E11" },
  "hailuo":           { bg: "#6366f1", fg: "#ffffff", label: "HL"  },
  "cartesia":         { bg: "#0ea5e9", fg: "#ffffff", label: "CA"  },
  "unrealspeech":     { bg: "#8b5cf6", fg: "#ffffff", label: "US"  },
  "pixverse":         { bg: "#f43f5e", fg: "#ffffff", label: "PV"  },
  "ideogram":         { bg: "#0f172a", fg: "#ffffff", label: "IDG" },
  "luma":             { bg: "#18181b", fg: "#ffffff", label: "LMA" },
  "minimax":          { bg: "#7c3aed", fg: "#ffffff", label: "MM"  },
  "nano-banana":      { bg: "#d97706", fg: "#ffffff", label: "NB"  },
  "github":           { bg: "#24292e", fg: "#ffffff", label: "GH"  },
  "perplexity":       { bg: "#20808d", fg: "#ffffff", label: "PPX" },
  "jasper":           { bg: "#5027a3", fg: "#ffffff", label: "JSP" },
  "writesonic":       { bg: "#6c47ff", fg: "#ffffff", label: "WS"  },
  "microsoft":        { bg: "#00a4ef", fg: "#ffffff", label: "MSF" },
};

const categoryLabel: Record<string, string> = {
  models:  "チャット",
  images:  "画像",
  videos:  "動画",
  audio:   "音声",
  writing: "文章",
  code:    "コード",
  agents:  "エージェント",
};

const categoryOrder = ["models", "images", "videos", "audio", "writing", "code", "agents"];

const categoryPath: Record<string, string> = {
  models:  "/chat",
  images:  "/images",
  videos:  "/videos",
  audio:   "/chat",
  writing: "/chat",
  code:    "/chat",
  agents:  "/agents",
};

function AppIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const slug = model.provider?.slug ?? "";
  const brand = providerBrand[slug];

  if (model.thumbnailUrl && !imgFailed) {
    return (
      <img
        src={model.thumbnailUrl}
        alt={model.name}
        className="w-full h-full object-cover"
        onError={() => setImgFailed(true)}
      />
    );
  }

  if (brand) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-white">
        <span
          className="font-bold select-none tracking-tight"
          style={{ color: brand.bg, fontSize: brand.label.length > 2 ? "11px" : "14px" }}
        >
          {brand.label}
        </span>
      </div>
    );
  }

  const initial = model.name.replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-white">
      <span className="text-base font-bold text-black/30 select-none">{initial}</span>
    </div>
  );
}

function LandingPage() {
  const [search, setSearch] = useState("");

  const { data: categories, isLoading: isLoadingCats } = useListCategories();
  const { data: allModels, isLoading: isLoadingModels } = useListModels({
    query: { queryKey: ["/api/models"] }
  });

  const filtered = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return allModels?.filter(m =>
      m.name.toLowerCase().includes(q) ||
      m.description?.toLowerCase().includes(q) ||
      m.tags?.some((t: string) => t.toLowerCase().includes(q))
    );
  }, [search, allModels]);

  const modelsByCategory = useMemo(() => {
    const map: Record<number, typeof allModels> = {};
    categories?.forEach(cat => {
      map[cat.id] = allModels?.filter(m => (m as any).categoryId === cat.id) ?? [];
    });
    return map;
  }, [categories, allModels]);

  const isLoading = isLoadingCats || isLoadingModels;

  function modelHref(model: any) {
    if (model.modelType === "image") return `/images/${model.id}`;
    if (model.modelType === "video") return `/videos/${model.id}`;
    return `/chat?model=${model.id}`;
  }

  return (
    <AppLayout>
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      <section className="relative pt-20 pb-14 overflow-hidden flex items-center justify-center">
        <div className="relative z-10 container px-4 md:px-6 mx-auto flex flex-col items-center text-center">
          <motion.h1
            className="text-5xl md:text-7xl font-bold tracking-tighter mb-5 max-w-4xl text-black"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
          >
            SIN JAPAN AI で<br />
            <span className="text-black/50">すべての AI がつかえる。</span>
          </motion.h1>

          <motion.p
            className="text-base md:text-lg text-black/40 mb-8 max-w-xl leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            ChatGPT・Claude・Gemini・Grok etc…<br />
            チャット、画像生成、動画生成、AIエージェントまで。<br />
            すべてを一つのインターフェースで。
          </motion.p>

          <motion.div
            className="flex gap-3 mb-8"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <a
              href="#"
              className="flex items-center gap-3 bg-black text-white rounded-xl px-5 py-3 hover:bg-black/85 transition-colors select-none"
            >
              <svg viewBox="0 0 814 1000" className="w-6 h-6 fill-white flex-shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76 0-103.7 40.8-165.9 40.8s-105-37.5-150.2-93.6C46.5 763.9-.1 663 0 560.2c0-191.1 124.3-292.5 247.2-292.5 66.3 0 121.4 44.3 163.3 44.3 39.6 0 103.3-46.8 175.3-46.8 28.3 0 130.5 2.6 198.5 99.8zm-234-181.3c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/>
              </svg>
              <div className="text-left leading-none">
                <p className="text-[10px] text-white/70 font-normal">Download on the</p>
                <p className="text-[17px] font-semibold tracking-tight">App Store</p>
              </div>
            </a>
            <a
              href="#"
              className="flex items-center gap-3 bg-black text-white rounded-xl px-5 py-3 hover:bg-black/85 transition-colors select-none"
            >
              <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white flex-shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M3.18 23.76c.37.2.8.22 1.2.04l11.53-6.66-2.5-2.5-10.23 9.12zM.5 1.4C.19 1.81 0 2.37 0 3.07v17.86c0 .7.19 1.26.5 1.67l.09.08 10-10v-.24L.59 1.32.5 1.4zm15.7 13.48l-3.34-3.34V11.3l3.34-3.34 3.78 2.18c1.08.61 1.08 1.62 0 2.23l-3.78 2.51zM4.38.24l11.53 6.66-2.5 2.5L3.18.28C2.78.1 2.35.12 1.98.32l2.4-.08z"/>
              </svg>
              <div className="text-left leading-none">
                <p className="text-[10px] text-white/70 font-normal">GET IT ON</p>
                <p className="text-[17px] font-semibold tracking-tight">Google Play</p>
              </div>
            </a>
          </motion.div>

          <motion.h2
            className="text-lg md:text-xl font-semibold tracking-tight mb-4 text-black"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            何を検索しましょうか？
          </motion.h2>

          <motion.div
            className="w-full max-w-2xl relative"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div className="relative rounded-2xl border border-black/12 bg-white shadow-sm overflow-hidden">
              <Input
                className="w-full px-5 pt-4 pb-12 text-base border-0 shadow-none focus-visible:ring-0 bg-transparent placeholder:text-black/30 resize-none min-h-[80px]"
                placeholder="チャット、画像生成、動画生成、エージェントを検索..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="absolute bottom-3 right-3">
                <button
                  className="w-8 h-8 rounded-full bg-black flex items-center justify-center hover:bg-black/80 transition-colors"
                  tabIndex={-1}
                >
                  <ArrowUp className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      <section className="container px-4 md:px-6 mx-auto pb-24 flex-1">
        {filtered !== null ? (
          <div>
            <p className="text-sm text-black/40 mb-6">
              「{search}」の検索結果 — {filtered.length} 件
            </p>
            {filtered.length === 0 ? (
              <div className="py-20 text-center text-black/30 flex flex-col items-center">
                <Search className="w-8 h-8 mb-3 opacity-30" />
                <p>該当するモデルが見つかりませんでした。</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-x-4 gap-y-6">
                {filtered.map((model) => (
                  <Link key={model.id} href={modelHref(model)}>
                    <div className="flex flex-col items-center gap-1.5 cursor-pointer group">
                      <div className="w-16 h-16 rounded-[18px] overflow-hidden border border-black/8 group-hover:scale-105 transition-transform duration-200 shadow-sm">
                        <AppIcon model={model} />
                      </div>
                      <span className="text-[11px] text-center text-black/55 line-clamp-2 leading-tight w-full group-hover:text-black transition-colors">
                        {model.name}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ) : isLoading ? (
          <div className="space-y-10">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i}>
                <div className="flex justify-between items-center mb-4">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <div className="flex gap-5">
                  {Array.from({ length: 8 }).map((_, j) => (
                    <div key={j} className="flex flex-col items-center gap-2 w-16 flex-shrink-0">
                      <Skeleton className="w-16 h-16 rounded-[18px]" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {(categories ?? [])
              .slice()
              .sort((a, b) => {
                const ai = categoryOrder.indexOf(a.slug);
                const bi = categoryOrder.indexOf(b.slug);
                return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
              })
              .map((cat, catIndex) => {
              const catModels = modelsByCategory[cat.id] ?? [];
              if (catModels.length === 0) return null;
              const label = categoryLabel[cat.slug] ?? cat.name;
              const path  = categoryPath[cat.slug]  ?? "/";

              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: catIndex * 0.08 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-semibold text-black">{label}</h2>
                    <Link href={path}>
                      <span className="text-sm text-black/40 hover:text-black transition-colors flex items-center gap-0.5 cursor-pointer">
                        全てを見る <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  </div>

                  <div className="flex gap-5 overflow-x-auto pb-2 no-scrollbar -mx-1 px-1">
                    {catModels.map((model) => (
                      <Link key={model.id} href={modelHref(model)}>
                        <div className="flex flex-col items-center gap-1.5 w-[68px] flex-shrink-0 cursor-pointer group">
                          <div className="w-[68px] h-[68px] rounded-[16px] overflow-hidden border border-black/8 group-hover:scale-105 transition-transform duration-200 shadow-sm bg-white">
                            <AppIcon model={model} />
                          </div>
                          <span className="text-[11px] text-center text-black/55 line-clamp-2 leading-tight w-full group-hover:text-black transition-colors">
                            {model.name}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  <div className="mt-10 border-b border-black/6" />
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
    </AppLayout>
  );
}

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) return <Redirect to="/chat" />;
  return <LandingPage />;
}
