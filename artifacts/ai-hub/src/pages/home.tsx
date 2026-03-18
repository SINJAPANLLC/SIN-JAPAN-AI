import { Redirect } from "wouter";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useListModels, useListCategories } from "@workspace/api-client-react";
import { Search, ChevronRight, ArrowUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { usePublicSettings } from "@/hooks/use-public-settings";
import { useLanguage } from "@/contexts/language-context";

const categoryOrder = ["models", "images", "videos", "audio", "code", "agents"];
const HIDDEN_CATEGORIES = ["writing"];

const categoryPath: Record<string, string> = {
  models:  "/chat",
  images:  "/images",
  videos:  "/videos",
  audio:   "/audio",
  writing: "/writing",
  code:    "/code",
  agents:  "/agents",
};

const FALLBACK_ICON = `${import.meta.env.BASE_URL}images/model-fallback.jpg`;

const COMPANY_ORDER = [
  "OpenAI", "Anthropic", "Google", "xAI", "Meta", "DeepSeek", "Mistral",
  "Amazon", "Cohere", "Perplexity", "NVIDIA", "Alibaba", "01.AI", "Moonshot",
  "Black Forest Labs", "Stability AI", "Ideogram", "Recraft",
  "Kling AI", "MiniMax", "Luma AI", "LTX Video",
  "ElevenLabs", "Suno", "Unreal Speech", "Cartesia",
  "Other",
];

function getCompany(model: any): string {
  const key = (model.modelKey || model.model_key || "").toLowerCase();
  // Prefix-based checks first (most reliable)
  if (key.startsWith("openai/")) return "OpenAI";
  if (key.startsWith("anthropic/")) return "Anthropic";
  if (key.startsWith("google/")) return "Google";
  if (key.startsWith("x-ai/")) return "xAI";
  if (key.startsWith("deepseek/")) return "DeepSeek";
  if (key.startsWith("nvidia/")) return "NVIDIA";
  if (key.startsWith("mistralai/")) return "Mistral";
  if (key.startsWith("amazon/")) return "Amazon";
  if (key.startsWith("cohere/")) return "Cohere";
  if (key.startsWith("perplexity/")) return "Perplexity";
  if (key.startsWith("meta-llama/")) return "Meta";
  if (key.startsWith("qwen/") || key.startsWith("alibaba/")) return "Alibaba";
  if (key.startsWith("01-ai/")) return "01.AI";
  if (key.startsWith("moonshot/")) return "Moonshot";
  if (key.startsWith("el:")) return "ElevenLabs";
  if (key.startsWith("venice:")) return "Venice.ai";
  // Fal.ai models
  if (key.startsWith("fal:fal-ai/flux")) return "Black Forest Labs";
  if (key.startsWith("fal:fal-ai/recraft")) return "Recraft";
  if (key.startsWith("fal:fal-ai/stable-diffusion")) return "Stability AI";
  if (key.startsWith("fal:fal-ai/ideogram")) return "Ideogram";
  if (key.startsWith("fal:fal-ai/kling")) return "Kling AI";
  if (key.startsWith("fal:fal-ai/minimax") || key.startsWith("fal:fal-ai/hailuo")) return "MiniMax";
  if (key.startsWith("fal:fal-ai/luma")) return "Luma AI";
  if (key.startsWith("fal:fal-ai/ltx")) return "LTX Video";
  if (key.startsWith("fal:fal-ai/wan")) return "Alibaba";
  // Keyword fallbacks
  if (key.includes("gpt") || key.includes("o1-") || key.includes("o3-") || key.includes("o4-")) return "OpenAI";
  if (key.includes("claude")) return "Anthropic";
  if (key.includes("gemini") || key.includes("palm")) return "Google";
  if (key.includes("grok")) return "xAI";
  if (key.includes("deepseek")) return "DeepSeek";
  if (key.includes("mistral") || key.includes("mixtral")) return "Mistral";
  if (key.includes("nova") && !key.includes("gemini")) return "Amazon";
  if (key.includes("command")) return "Cohere";
  if (key.includes("sonar")) return "Perplexity";
  if (key.includes("llama") || key.includes("meta")) return "Meta";
  if (key.includes("qwen") || key.includes("wan")) return "Alibaba";
  if (key.includes("kimi")) return "Moonshot";
  if (key.includes("suno")) return "Suno";
  if (key.includes("unrealspeech")) return "Unreal Speech";
  if (key.includes("cartesia")) return "Cartesia";
  if (key.includes("elevenlabs")) return "ElevenLabs";

  const thumb = (model.thumbnailUrl || model.thumbnail_url || "");
  if (thumb.includes("openai")) return "OpenAI";
  if (thumb.includes("anthropic")) return "Anthropic";
  if (thumb.includes("google")) return "Google";
  if (thumb.includes("xai")) return "xAI";
  if (thumb.includes("meta")) return "Meta";
  if (thumb.includes("deepseek")) return "DeepSeek";
  if (thumb.includes("mistral")) return "Mistral";
  if (thumb.includes("amazon")) return "Amazon";
  if (thumb.includes("cohere")) return "Cohere";
  if (thumb.includes("perplexity")) return "Perplexity";
  if (thumb.includes("elevenlabs")) return "ElevenLabs";
  if (thumb.includes("blackforestlabs")) return "Black Forest Labs";
  if (thumb.includes("stability")) return "Stability AI";
  if (thumb.includes("ideogram")) return "Ideogram";
  if (thumb.includes("klingai")) return "Kling AI";
  if (thumb.includes("minimaxi")) return "MiniMax";
  if (thumb.includes("lumalabs")) return "Luma AI";
  if (thumb.includes("alibaba")) return "Alibaba";
  if (thumb.includes("venice")) return "Venice.ai";
  if (thumb.includes("fal")) return "Fal.ai";

  return "Other";
}

function toSrc(url: string): string {
  if (!url) return FALLBACK_ICON;
  if (url.startsWith("http")) return url;
  const clean = url.replace(/^\/+/, "");
  return import.meta.env.BASE_URL + clean;
}

function getCompanyLogo(models: any[]): string {
  const m = models.find(m => m.thumbnailUrl || m.thumbnail_url);
  if (!m) return FALLBACK_ICON;
  const url = m.thumbnailUrl || m.thumbnail_url || "";
  return toSrc(url);
}

function AppIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const thumbUrl = model.thumbnailUrl || model.thumbnail_url || "";
  const rawSrc = (thumbUrl && !imgFailed) ? thumbUrl : FALLBACK_ICON;
  const src = toSrc(rawSrc);

  if (!fallbackFailed) {
    return (
      <img
        src={src}
        alt={model.name}
        className="w-full h-full object-contain p-1"
        onError={() => {
          if (thumbUrl && !imgFailed) setImgFailed(true);
          else setFallbackFailed(true);
        }}
      />
    );
  }

  const initial = model.name.replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-white">
      <span className="text-base font-bold text-black/30 select-none">{initial}</span>
    </div>
  );
}

function CompanyBlock({ company, models, modelHref }: { company: string; models: any[]; modelHref: (m: any) => string }) {
  const logoSrc = getCompanyLogo(models);

  return (
    <div className="flex-shrink-0 flex flex-col gap-2.5">
      <div className="flex items-center gap-1.5">
        <div className="w-4 h-4 rounded-[5px] overflow-hidden border border-black/8 bg-white flex-shrink-0">
          <img
            src={logoSrc}
            alt={company}
            className="w-full h-full object-contain p-[2px]"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        </div>
        <span className="text-[10px] font-semibold text-black/40 whitespace-nowrap">{company}</span>
      </div>
      <div className="flex gap-2">
        {models.map((model) => (
          <Link key={model.id} href={modelHref(model)}>
            <div className="flex flex-col items-center gap-1 w-[56px] flex-shrink-0 cursor-pointer group">
              <div className="w-[56px] h-[56px] rounded-[13px] overflow-hidden border border-black/8 group-hover:scale-105 transition-transform duration-200 shadow-sm bg-white">
                <AppIcon model={model} />
              </div>
              <span className="text-[9px] text-center text-black/45 line-clamp-2 leading-tight w-full group-hover:text-black transition-colors">
                {model.name}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function LandingPage() {
  const [search, setSearch] = useState("");
  const { data: publicSettings } = usePublicSettings();
  const { t } = useLanguage();

  const categoryLabel: Record<string, string> = {
    models:  t.cat_chat,
    images:  t.cat_images,
    videos:  t.cat_videos,
    audio:   t.cat_audio,
    writing: t.cat_writing,
    code:    t.cat_code,
    agents:  t.cat_agents,
  };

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
      m.tags?.some((tag: string) => tag.toLowerCase().includes(q))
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

  function groupByCompany(models: any[]): Record<string, any[]> {
    const groups: Record<string, any[]> = {};
    for (const m of models) {
      const company = getCompany(m);
      if (!groups[company]) groups[company] = [];
      groups[company].push(m);
    }
    return groups;
  }

  return (
    <AppLayout>
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      <section className="relative pt-20 pb-14 overflow-hidden flex items-center justify-center">
        <div className="relative z-10 container px-4 md:px-6 mx-auto flex flex-col items-center text-center">
          <motion.h1
            className="text-[1.75rem] sm:text-5xl md:text-7xl font-bold tracking-tighter mb-10 max-w-4xl text-black leading-tight break-keep text-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.05 }}
          >
            {t.hero_title1}<br />
            <span className="text-black/50">{t.hero_title2}</span>
          </motion.h1>

          <motion.p
            className="text-sm md:text-lg text-black/40 mb-12 max-w-xl leading-relaxed break-keep"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            {t.hero_subtitle}
          </motion.p>

          <motion.div
            className="flex gap-5 mb-12"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <a
              href={publicSettings?.link_app_store || "#"}
              target={publicSettings?.link_app_store ? "_blank" : undefined}
              rel="noopener noreferrer"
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
              href={publicSettings?.link_google_play || "#"}
              target={publicSettings?.link_google_play ? "_blank" : undefined}
              rel="noopener noreferrer"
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
            className="text-lg md:text-xl font-semibold tracking-tight mb-5 text-black"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            {t.search_heading}
          </motion.h2>

          <motion.div
            className="w-full max-w-2xl relative"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div className="rounded-2xl border border-black/12 bg-white shadow-sm flex items-center px-5 py-4 gap-3">
              <input
                className="flex-1 text-base border-0 outline-none bg-transparent placeholder:text-black/30"
                placeholder={t.search_placeholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                className="w-8 h-8 rounded-full bg-black flex items-center justify-center hover:bg-black/80 transition-colors flex-shrink-0"
                tabIndex={-1}
              >
                <ArrowUp className="w-4 h-4 text-white" />
              </button>
            </div>
          </motion.div>

        </div>
      </section>

      <section className="container px-4 md:px-6 mx-auto pb-24 flex-1">
        {filtered !== null ? (
          <div>
            <p className="text-sm text-black/40 mb-6">
              {t.search_results.replace("{q}", search).replace("{n}", String(filtered.length))}
            </p>
            {filtered.length === 0 ? (
              <div className="py-20 text-center text-black/30 flex flex-col items-center">
                <Search className="w-8 h-8 mb-3 opacity-30" />
                <p>{t.no_results}</p>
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
                <div className="space-y-4">
                  {Array.from({ length: 2 }).map((_, j) => (
                    <div key={j}>
                      <Skeleton className="h-3 w-20 mb-2" />
                      <div className="flex gap-4">
                        {Array.from({ length: 6 }).map((_, k) => (
                          <div key={k} className="flex flex-col items-center gap-2 w-[60px] flex-shrink-0">
                            <Skeleton className="w-[60px] h-[60px] rounded-[14px]" />
                            <Skeleton className="h-2.5 w-10" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {(categories ?? [])
              .filter(cat => !HIDDEN_CATEGORIES.includes(cat.slug))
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
              const groups = groupByCompany(catModels);
              const sortedCompanies = COMPANY_ORDER.filter(c => groups[c]).concat(
                Object.keys(groups).filter(c => !COMPANY_ORDER.includes(c)).sort()
              );

              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: catIndex * 0.08 }}
                >
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-base font-semibold text-black">{label}</h2>
                    <Link href={path}>
                      <span className="text-sm text-black/40 hover:text-black transition-colors flex items-center gap-0.5 cursor-pointer">
                        {t.see_all} <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  </div>

                  <div className="flex gap-6 overflow-x-auto pb-3 no-scrollbar -mx-1 px-1">
                    {sortedCompanies.map((company) => (
                      <CompanyBlock
                        key={company}
                        company={company}
                        models={groups[company]}
                        modelHref={modelHref}
                      />
                    ))}
                  </div>

                  <div className="mt-8 border-b border-black/6" />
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
