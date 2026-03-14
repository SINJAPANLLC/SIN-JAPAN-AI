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
    query: { enabled: isAuthenticated, refetchInterval: isGenerating ? 3000 : false }
  });

  const createJob = useCreateGenerationJob();

  const handleGenerate = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (!prompt.trim()) { toast({ title: "Please enter a prompt", variant: "destructive" }); return; }
    if (!selectedModelId) { toast({ title: "Please select a model", variant: "destructive" }); return; }

    setIsGenerating(true);
    try {
      await createJob.mutateAsync({
        data: {
          type: "video",
          aiModelId: parseInt(selectedModelId),
          prompt,
          params: { duration: parseInt(duration), ratio, resolution },
        }
      });
      toast({ title: "Video generation started!" });
      refetchJobs();
      setPrompt("");
    } catch (e: any) {
      toast({ title: "Generation failed", description: e.message, variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  const selectedModel = videoModels.find(m => m.id === parseInt(selectedModelId));

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Video className="w-8 h-8 text-primary" />
            Video Generation
          </h1>
          <p className="text-muted-foreground mt-2">Transform your ideas into stunning AI videos</p>
        </div>

        {/* Generation Form */}
        <div className="bg-card border border-border rounded-2xl p-6 mb-8 space-y-6">
          {/* Model Selection */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Select Video Model</Label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {videoModels.map(model => (
                <button
                  key={model.id}
                  onClick={() => setSelectedModelId(String(model.id))}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    selectedModelId === String(model.id)
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm">{model.name}</span>
                    {model.badge && <Badge variant="secondary" className="text-xs">{model.badge}</Badge>}
                  </div>
                  <span className="text-xs text-muted-foreground">{model.provider?.name}</span>
                  <div className="mt-2 text-xs text-primary font-medium">{model.creditCost} credits</div>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt */}
          <div>
            <Label htmlFor="video-prompt" className="text-sm font-medium mb-2 block">Describe your video</Label>
            <Textarea
              id="video-prompt"
              placeholder="A cinematic shot of a futuristic city at sunset, drone perspective, 4K quality..."
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Params Row */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Duration</Label>
              <Select value={duration} onValueChange={setDuration}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 seconds</SelectItem>
                  <SelectItem value="5">5 seconds</SelectItem>
                  <SelectItem value="10">10 seconds</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium mb-2 block">Aspect Ratio</Label>
              <Select value={ratio} onValueChange={setRatio}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="16:9">16:9 Landscape</SelectItem>
                  <SelectItem value="9:16">9:16 Portrait</SelectItem>
                  <SelectItem value="1:1">1:1 Square</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium mb-2 block">Resolution</Label>
              <Select value={resolution} onValueChange={setResolution}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="480p">480p</SelectItem>
                  <SelectItem value="720p">720p</SelectItem>
                  <SelectItem value="1080p">1080p</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim() || !selectedModelId}
            className="w-full h-12 text-base gap-2"
          >
            {isGenerating ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Generating Video...</>
            ) : (
              <><Sparkles className="w-5 h-5" /> Generate Video {selectedModel ? `(${selectedModel.creditCost} credits)` : ""}</>
            )}
          </Button>
        </div>

        {/* Generation History */}
        <div>
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Film className="w-5 h-5" /> History
          </h2>
          {!isAuthenticated ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>Sign in to view your generation history</p>
            </div>
          ) : !jobs?.length ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-2xl">
              <Video className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p>No videos generated yet. Create your first video above!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {jobs.map(job => (
                <div key={job.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4">
                  <div className="w-16 h-12 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0">
                    <Video className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{job.prompt}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        job.status === "completed" ? "bg-green-500/10 text-green-400" :
                        job.status === "failed" ? "bg-red-500/10 text-red-400" :
                        "bg-yellow-500/10 text-yellow-400"
                      }`}>{job.status}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
                      </span>
                      <span className="text-xs text-muted-foreground">{job.creditUsed} credits</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
