import { useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { useListModels, useCreateGenerationJob, useListGenerationJobs } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { ImageIcon, Wand2, Download, Loader2, ImagePlus } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { useQueryClient } from "@tanstack/react-query";
import { getListGenerationJobsQueryKey } from "@workspace/api-client-react";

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

  const { data: history, isLoading: isHistoryLoading } = useListGenerationJobs({ query: { queryKey: ["/api/generation", { type: 'image' }] } });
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

  const currentJob = generateMutation.isPending;

  return (
    <AppLayout>
      <div className="container mx-auto px-4 md:px-6 py-8 flex flex-col lg:flex-row gap-8 min-h-[calc(100vh-4rem)]">
        
        {/* Left Col - Studio Controls */}
        <div className="w-full lg:w-1/3 flex flex-col gap-6">
          <div>
            <h1 className="text-3xl font-display font-bold mb-2 flex items-center gap-2">
              <ImageIcon className="w-8 h-8 text-primary" />
              Image Studio
            </h1>
            <p className="text-muted-foreground">Transform your ideas into stunning visuals.</p>
          </div>

          <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-xl">
            <CardContent className="p-6 space-y-6">
              <form onSubmit={handleGenerate} className="space-y-6">
                
                <div className="space-y-2">
                  <Label>Model</Label>
                  <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                    <SelectTrigger className="bg-background border-white/10 h-11">
                      <SelectValue placeholder="Select image model" />
                    </SelectTrigger>
                    <SelectContent>
                      {imageModels.map(model => (
                        <SelectItem key={model.id} value={model.id.toString()}>
                          {model.provider.name} - {model.name} ({model.creditCost} cr)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Prompt</Label>
                  <Textarea 
                    placeholder="Describe the image you want to see..."
                    className="min-h-[120px] bg-background border-white/10 resize-none text-base p-3 focus-visible:ring-primary"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-muted-foreground">Negative Prompt (Optional)</Label>
                  <Input 
                    placeholder="Things to avoid (e.g., blurry, text, distortion)"
                    className="bg-background border-white/10 h-11"
                    value={negativePrompt}
                    onChange={(e) => setNegativePrompt(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Aspect Ratio</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {['1:1', '4:3', '3:4', '16:9'].map(ratio => (
                      <Button
                        key={ratio}
                        type="button"
                        variant={aspectRatio === ratio ? "secondary" : "outline"}
                        className={`h-12 border-white/10 ${aspectRatio === ratio ? 'bg-primary/20 text-primary border-primary/30' : 'bg-background hover:bg-white/5'}`}
                        onClick={() => setAspectRatio(ratio)}
                      >
                        {ratio}
                      </Button>
                    ))}
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white shadow-lg shadow-primary/25 border-0 text-lg font-medium"
                  disabled={currentJob || !prompt.trim() || !selectedModelId}
                >
                  {currentJob ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-5 h-5 mr-2" />
                      Generate Image
                    </>
                  )}
                </Button>

              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Col - Results & History */}
        <div className="w-full lg:w-2/3 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold font-display">Recent Generations</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 auto-rows-max">
            {/* Show pending job placeholder if generating */}
            {currentJob && (
              <Card className="bg-card border-white/5 overflow-hidden aspect-square flex flex-col items-center justify-center relative">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 to-transparent animate-pulse" />
                <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                <p className="text-sm font-medium text-primary">Conjuring pixels...</p>
              </Card>
            )}

            {isHistoryLoading && !currentJob ? (
              <div className="col-span-full py-20 text-center text-muted-foreground flex items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : imageHistory.length === 0 && !currentJob ? (
               <div className="col-span-full py-24 text-center text-muted-foreground flex flex-col items-center justify-center bg-card/20 rounded-2xl border border-dashed border-white/5">
                 <ImagePlus className="w-12 h-12 mb-4 opacity-20" />
                 <p>Your studio is empty. Generate your first image!</p>
               </div>
            ) : (
              imageHistory.map((job, idx) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                >
                  <Card className="bg-card border-white/5 overflow-hidden group">
                    <div className="aspect-square bg-black relative">
                      {job.status === 'completed' && job.resultUrls && job.resultUrls.length > 0 ? (
                        <>
                          <img 
                            src={job.resultUrls[0]} 
                            alt={job.prompt} 
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                            <Button size="icon" variant="secondary" className="rounded-full shadow-xl" onClick={() => window.open(job.resultUrls[0], '_blank')}>
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </>
                      ) : job.status === 'failed' ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-destructive bg-destructive/10 p-4 text-center">
                          <p className="font-medium mb-1">Generation Failed</p>
                          <p className="text-xs opacity-80">{job.errorMessage || "Unknown error"}</p>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-muted/20">
                          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mb-2" />
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">{job.status}</p>
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <p className="text-sm font-medium line-clamp-2 mb-2 leading-snug" title={job.prompt}>
                        {job.prompt}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{job.model?.name || "Model"}</span>
                        <span>{format(new Date(job.createdAt), 'MMM d, h:mm a')}</span>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
