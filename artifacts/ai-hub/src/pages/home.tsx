import { Link } from "wouter";
import { motion } from "framer-motion";
import { useListModels, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Sparkles, Zap, ArrowRight, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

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
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 overflow-hidden flex items-center justify-center">
        <div 
          className="absolute inset-0 z-0 opacity-50 mix-blend-lighten"
          style={{ 
            backgroundImage: `url(${import.meta.env.BASE_URL}images/hero-bg.png)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-background/0 via-background/60 to-background" />
        
        <div className="relative z-10 container px-4 md:px-6 mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="outline" className="mb-6 border-primary/30 bg-primary/10 text-primary-foreground py-1.5 px-4 backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 mr-2 text-primary" />
              The ultimate multi-model AI platform
            </Badge>
          </motion.div>
          
          <motion.h1 
            className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 max-w-4xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            One subscription. <br />
            <span className="text-gradient">Every powerful AI.</span>
          </motion.h1>
          
          <motion.p 
            className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            Chat with Claude, generate images with Midjourney, create videos with Sora, and build custom agents—all from a single, unified interface.
          </motion.p>
          
          <motion.div 
            className="w-full max-w-2xl relative"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <Input 
              className="w-full pl-12 pr-4 py-6 rounded-2xl bg-card/50 backdrop-blur-xl border-white/10 text-lg shadow-2xl focus-visible:ring-primary"
              placeholder="Search for models, capabilities, or agents..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <section className="container px-4 md:px-6 mx-auto pb-24 flex-1">
        {/* Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar scroll-smooth">
          <Button 
            variant={activeCategory === null ? "default" : "outline"} 
            className={`rounded-full px-6 ${activeCategory === null ? 'shadow-lg shadow-primary/20' : 'bg-card'}`}
            onClick={() => setActiveCategory(null)}
          >
            All Models
          </Button>
          {isLoadingCats ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-24 rounded-full" />
            ))
          ) : (
            categories?.map((cat) => (
              <Button 
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"} 
                className={`rounded-full px-6 whitespace-nowrap ${activeCategory === cat.id ? 'shadow-lg shadow-primary/20' : 'bg-card border-white/5 hover:bg-white/5'}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.name}
              </Button>
            ))
          )}
        </div>

        {/* Models Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isLoadingModels ? (
            Array.from({ length: 8 }).map((_, i) => (
              <Card key={i} className="bg-card border-white/5 overflow-hidden">
                <Skeleton className="h-40 w-full" />
                <CardContent className="p-5">
                  <Skeleton className="h-6 w-3/4 mb-3" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-5/6" />
                </CardContent>
              </Card>
            ))
          ) : models?.length === 0 ? (
            <div className="col-span-full py-20 text-center text-muted-foreground flex flex-col items-center">
              <Search className="w-12 h-12 mb-4 opacity-20" />
              <p>No models found matching your criteria.</p>
            </div>
          ) : (
            models?.map((model, index) => (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
              >
                <Link 
                  href={
                    model.modelType === 'image' ? `/images/${model.id}` : 
                    model.modelType === 'video' ? `/videos/${model.id}` : 
                    `/chat?model=${model.id}`
                  }
                >
                  <Card className="bg-card/40 backdrop-blur-sm border-white/5 overflow-hidden hover-card-effect cursor-pointer group h-full flex flex-col relative">
                    {model.badge && (
                      <div className="absolute top-3 right-3 z-10">
                        <Badge className="bg-primary text-primary-foreground border-0 shadow-lg">
                          {model.badge}
                        </Badge>
                      </div>
                    )}
                    {model.isFeatured && (
                      <div className="absolute top-3 left-3 z-10">
                        <Badge variant="outline" className="bg-black/50 backdrop-blur-md text-amber-400 border-amber-500/30">
                          <Star className="w-3 h-3 mr-1 fill-amber-400" /> Featured
                        </Badge>
                      </div>
                    )}
                    <div className="h-40 bg-muted/30 relative overflow-hidden flex items-center justify-center">
                      {model.thumbnailUrl ? (
                        <img 
                          src={model.thumbnailUrl} 
                          alt={model.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-secondary to-background flex items-center justify-center">
                          <img 
                            src={`${import.meta.env.BASE_URL}images/ai-avatar.png`} 
                            className="w-16 h-16 opacity-50 group-hover:scale-110 transition-transform duration-500"
                            alt="Default" 
                          />
                        </div>
                      )}
                      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-card/80 to-transparent" />
                    </div>
                    <CardContent className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground font-medium">
                        <span className="truncate">{model.provider.name}</span>
                        <span>•</span>
                        <span className="uppercase tracking-wider">{model.modelType}</span>
                      </div>
                      <h3 className="font-display font-bold text-xl mb-2 group-hover:text-primary transition-colors line-clamp-1">{model.name}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
                        {model.description || "A powerful AI model ready to assist you with tasks."}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-auto">
                        {model.tags.slice(0, 3).map(tag => (
                          <Badge key={tag} variant="secondary" className="bg-secondary/50 text-xs font-normal">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                    <CardFooter className="p-5 pt-0 flex items-center justify-between border-t border-white/5 mt-4">
                      <div className="flex items-center text-sm font-medium text-muted-foreground">
                        <Zap className="w-3.5 h-3.5 mr-1 text-primary" />
                        {model.creditCost} credits
                      </div>
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors text-primary">
                        <ArrowRight className="w-4 h-4" />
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
