import { Link } from "wouter";
import { motion } from "framer-motion";
import { useListModels, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Zap, ArrowRight, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

const modelTypeLabel: Record<string, string> = {
  text: "テキスト",
  image: "画像",
  video: "動画",
  agent: "エージェント",
};

export default function Home() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<number | null>(null);

  const { data: categories, isLoading: isLoadingCats } = useListCategories();
  
  const { data: models, isLoading: isLoadingModels } = useListModels({
    query: {
      queryKey: ["/api/models", { categoryId: activeCategory, search: search || null }]
    }
  });

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)]">
      {/* ヒーローセクション */}
      <section className="relative pt-24 pb-28 overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-white/2 via-transparent to-background" />
        
        <div className="relative z-10 container px-4 md:px-6 mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-6 border border-black/15 bg-black/5 text-black/70 py-1.5 px-4 rounded-full text-sm inline-flex items-center gap-2 backdrop-blur-md">
              <span className="w-1.5 h-1.5 rounded-full bg-black/60 inline-block" />
              マルチモデル AI プラットフォーム
            </div>
          </motion.div>
          
          <motion.h1 
            className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 max-w-4xl text-black"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            ひとつのプランで、<br />
            <span className="text-black/50">すべての AI。</span>
          </motion.h1>
          
          <motion.p 
            className="text-lg md:text-xl text-black/40 mb-10 max-w-2xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            Claude でチャット、画像を生成、動画を作成、カスタムエージェントを構築—すべて一つのインターフェースで。
          </motion.p>
          
          <motion.div 
            className="w-full max-w-2xl relative"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-black/30 w-5 h-5" />
            <Input 
              className="w-full pl-12 pr-4 py-6 rounded-2xl bg-black/5 backdrop-blur-xl border-black/10 text-lg shadow-2xl focus-visible:ring-white/30 placeholder:text-black/25"
              placeholder="モデル、機能、エージェントを検索..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </motion.div>
        </div>
      </section>

      {/* メインコンテンツ */}
      <section className="container px-4 md:px-6 mx-auto pb-24 flex-1">
        {/* カテゴリフィルター */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar scroll-smooth">
          <Button 
            variant={activeCategory === null ? "default" : "outline"} 
            className={`rounded-full px-5 text-sm ${activeCategory === null ? 'bg-black text-foreground hover:bg-black/90' : 'border-black/15 text-black/50 hover:text-black hover:bg-black/5'}`}
            onClick={() => setActiveCategory(null)}
          >
            すべて
          </Button>
          {isLoadingCats ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-20 rounded-full" />
            ))
          ) : (
            categories?.map((cat) => (
              <Button 
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"} 
                className={`rounded-full px-5 whitespace-nowrap text-sm ${activeCategory === cat.id ? 'bg-black text-foreground hover:bg-black/90' : 'border-black/15 text-black/50 hover:text-black hover:bg-black/5'}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.name}
              </Button>
            ))
          )}
        </div>

        {/* モデルグリッド */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {isLoadingModels ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="bg-card border-black/8 overflow-hidden">
                <Skeleton className="h-36 w-full" />
                <CardContent className="p-5">
                  <Skeleton className="h-5 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-5/6" />
                </CardContent>
              </Card>
            ))
          ) : models?.length === 0 ? (
            <div className="col-span-full py-20 text-center text-black/30 flex flex-col items-center">
              <Search className="w-10 h-10 mb-4 opacity-30" />
              <p>該当するモデルが見つかりませんでした。</p>
            </div>
          ) : (
            models?.map((model, index) => (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.04 }}
              >
                <Link 
                  href={
                    model.modelType === 'image' ? `/images/${model.id}` : 
                    model.modelType === 'video' ? `/videos/${model.id}` : 
                    `/chat?model=${model.id}`
                  }
                >
                  <Card className="bg-card/60 border-black/8 overflow-hidden hover-card-effect cursor-pointer group h-full flex flex-col relative">
                    {model.badge && (
                      <div className="absolute top-3 right-3 z-10">
                        <Badge className="bg-black text-foreground border-0 text-xs font-medium">
                          {model.badge}
                        </Badge>
                      </div>
                    )}
                    {model.isFeatured && (
                      <div className="absolute top-3 left-3 z-10">
                        <Badge variant="outline" className="bg-black/60 backdrop-blur-md text-black/70 border-black/20 text-xs">
                          <Star className="w-3 h-3 mr-1 fill-white/70" /> おすすめ
                        </Badge>
                      </div>
                    )}
                    <div className="h-36 bg-black/3 relative overflow-hidden flex items-center justify-center">
                      {model.thumbnailUrl ? (
                        <img 
                          src={model.thumbnailUrl} 
                          alt={model.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 grayscale" 
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-white/5 to-white/2 flex items-center justify-center">
                          <img 
                            src={`${import.meta.env.BASE_URL}images/ai-avatar.png`} 
                            className="w-14 h-14 opacity-20 group-hover:scale-110 transition-transform duration-500 brightness-0 invert"
                            alt="" 
                          />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-card/90 to-transparent" />
                    </div>
                    <CardContent className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-2 text-xs text-black/35 font-medium">
                        <span className="truncate">{model.provider.name}</span>
                        <span>·</span>
                        <span className="uppercase tracking-wider">{modelTypeLabel[model.modelType] ?? model.modelType}</span>
                      </div>
                      <h3 className="font-semibold text-lg mb-2 group-hover:text-black transition-colors line-clamp-1">{model.name}</h3>
                      <p className="text-sm text-black/40 line-clamp-2 mb-4 flex-1">
                        {model.description || "タスクをサポートする強力な AI モデル。"}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-auto">
                        {model.tags.slice(0, 3).map(tag => (
                          <Badge key={tag} variant="secondary" className="bg-black/8 text-black/50 border-0 text-xs font-normal">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                    <CardFooter className="p-5 pt-0 flex items-center justify-between border-t border-black/6 mt-4">
                      <div className="flex items-center text-sm text-black/40">
                        <Zap className="w-3.5 h-3.5 mr-1" />
                        {model.creditCost} クレジット
                      </div>
                      <div className="w-7 h-7 rounded-full border border-black/15 flex items-center justify-center group-hover:bg-black group-hover:border-black group-hover:text-white transition-colors text-black/50">
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </CardFooter>
                  </Card>
                </Link>
              </motion.div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
