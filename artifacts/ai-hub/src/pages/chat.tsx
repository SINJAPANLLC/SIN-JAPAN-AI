import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { 
  useListConversations, 
  useGetConversation, 
  useListMessages, 
  useSendMessage,
  useCreateConversation,
  useListModels
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, Bot, User, Plus, MessageSquare, Menu, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AppLayout } from "@/components/layout";
import { useQueryClient } from "@tanstack/react-query";
import { getListMessagesQueryKey, getListConversationsQueryKey } from "@workspace/api-client-react";

export default function Chat() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const conversationIdParam = params.get('id');
  const activeConversationId = conversationIdParam ? parseInt(conversationIdParam, 10) : null;
  const requestedModelId = params.get('model');

  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Queries
  const { data: conversations, isLoading: isLoadingConvos } = useListConversations();
  const { data: activeConversation } = useGetConversation(activeConversationId as number, { query: { enabled: !!activeConversationId } });
  const { data: messages, isLoading: isLoadingMessages } = useListMessages(activeConversationId as number, { query: { enabled: !!activeConversationId } });
  const { data: textModels } = useListModels({ query: { queryKey: ["/api/models", { type: 'text' }] } }); // Simplification, assume backend handles type filter or we filter client side
  
  // Filter for text models only
  const availableModels = textModels?.filter(m => m.modelType === 'text' || m.modelType === 'agent') || [];
  
  const [selectedModelId, setSelectedModelId] = useState<string>("");

  useEffect(() => {
    if (activeConversation?.aiModelId) {
      setSelectedModelId(activeConversation.aiModelId.toString());
    } else if (requestedModelId) {
      setSelectedModelId(requestedModelId);
    } else if (availableModels.length > 0 && !selectedModelId) {
      setSelectedModelId(availableModels[0].id.toString());
    }
  }, [activeConversation, availableModels, requestedModelId]);

  // Mutations
  const createConvoMutation = useCreateConversation();
  const sendMessageMutation = useSendMessage();

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sendMessageMutation.isPending]);

  const handleNewChat = async () => {
    if (!selectedModelId) return;
    try {
      const convo = await createConvoMutation.mutateAsync({
        data: {
          type: "model",
          aiModelId: parseInt(selectedModelId, 10),
          title: "New Conversation"
        }
      });
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      setLocation(`/chat?id=${convo.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || sendMessageMutation.isPending) return;

    let cid = activeConversationId;
    
    // Create convo first if none active
    if (!cid) {
      if (!selectedModelId) return;
      const convo = await createConvoMutation.mutateAsync({
        data: {
          type: "model",
          aiModelId: parseInt(selectedModelId, 10),
          title: input.slice(0, 30) + "..."
        }
      });
      cid = convo.id;
      setLocation(`/chat?id=${convo.id}`);
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
    }

    const currentInput = input;
    setInput("");

    try {
      await sendMessageMutation.mutateAsync({
        conversationId: cid,
        data: { content: currentInput }
      });
      queryClient.invalidateQueries({ queryKey: getListMessagesQueryKey(cid) });
    } catch (err) {
      console.error(err);
      setInput(currentInput); // Restore on fail
    }
  };

  const currentModel = availableModels.find(m => m.id.toString() === selectedModelId);

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-4rem)] bg-background relative overflow-hidden">
        {/* Sidebar */}
        <AnimatePresence initial={false}>
          {isSidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-r border-border/50 bg-card/30 flex flex-col flex-shrink-0 relative z-20"
            >
              <div className="p-4 border-b border-border/50">
                <Button 
                  onClick={handleNewChat}
                  className="w-full justify-start gap-2 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20"
                >
                  <Plus className="w-4 h-4" />
                  New Chat
                </Button>
              </div>
              <ScrollArea className="flex-1 p-3">
                <div className="space-y-1">
                  {isLoadingConvos ? (
                    <div className="p-4 text-center text-muted-foreground text-sm">Loading...</div>
                  ) : conversations?.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground text-sm">No recent chats</div>
                  ) : (
                    conversations?.map((convo) => (
                      <Button
                        key={convo.id}
                        variant={convo.id === activeConversationId ? "secondary" : "ghost"}
                        className={`w-full justify-start font-normal text-left truncate ${convo.id === activeConversationId ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                        onClick={() => setLocation(`/chat?id=${convo.id}`)}
                      >
                        <MessageSquare className="w-4 h-4 mr-2 flex-shrink-0 opacity-70" />
                        <span className="truncate">{convo.title || "Untitled Chat"}</span>
                      </Button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-background/50 relative">
          
          {/* Chat Header */}
          <header className="h-14 border-b border-border/50 flex items-center justify-between px-4 bg-background/80 backdrop-blur-md z-10">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="md:hidden">
                <Menu className="w-5 h-5" />
              </Button>
              {!activeConversationId ? (
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                  <SelectTrigger className="w-[200px] border-none bg-transparent shadow-none font-semibold text-base focus:ring-0 px-0">
                    <SelectValue placeholder="Select a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModels.map(model => (
                      <SelectItem key={model.id} value={model.id.toString()}>
                        <div className="flex items-center gap-2">
                          {model.provider.name}: {model.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="font-semibold flex items-center gap-2">
                  <Bot className="w-5 h-5 text-primary" />
                  {activeConversation?.model?.name || "AI Assistant"}
                </div>
              )}
            </div>
            {currentModel && (
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-full border border-white/5">
                <Sparkles className="w-3 h-3 text-primary" />
                Cost: {currentModel.creditCost} credits/msg
              </div>
            )}
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth">
            {!activeConversationId ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6 border border-primary/20 shadow-lg shadow-primary/5">
                  <Bot className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-2xl font-display font-bold mb-2">How can I help you today?</h2>
                <p className="text-muted-foreground mb-8">Select a model from the dropdown and start typing to begin a new conversation.</p>
                <div className="grid grid-cols-2 gap-3 w-full">
                  <Button variant="outline" className="h-auto py-3 px-4 justify-start text-left bg-card hover:bg-secondary/50 border-white/5" onClick={() => setInput("Explain quantum computing in simple terms.")}>
                    <span className="truncate">Explain quantum computing...</span>
                  </Button>
                  <Button variant="outline" className="h-auto py-3 px-4 justify-start text-left bg-card hover:bg-secondary/50 border-white/5" onClick={() => setInput("Write a Python script to scrape a website.")}>
                    <span className="truncate">Write a Python script...</span>
                  </Button>
                </div>
              </div>
            ) : isLoadingMessages ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-primary opacity-50" />
              </div>
            ) : (
              messages?.map((msg, idx) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-4 max-w-4xl mx-auto ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar className={`w-8 h-8 mt-1 border border-white/10 shadow-sm ${msg.role === 'user' ? '' : 'bg-primary/20'}`}>
                    {msg.role === 'user' ? (
                      <>
                        <AvatarImage src={user?.avatarUrl || undefined} />
                        <AvatarFallback className="bg-secondary">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                      </>
                    ) : (
                      <>
                        {activeConversation?.model?.thumbnailUrl ? (
                          <AvatarImage src={activeConversation.model.thumbnailUrl} />
                        ) : (
                          <AvatarFallback className="bg-primary/10 text-primary"><Bot className="w-5 h-5" /></AvatarFallback>
                        )}
                      </>
                    )}
                  </Avatar>
                  <div className={`flex flex-col gap-1 min-w-0 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-baseline gap-2 mx-1">
                      <span className="text-sm font-medium">{msg.role === 'user' ? 'You' : activeConversation?.model?.name || 'AI'}</span>
                      <span className="text-xs text-muted-foreground">{format(new Date(msg.createdAt), 'h:mm a')}</span>
                    </div>
                    <div 
                      className={`prose prose-invert prose-p:leading-relaxed prose-pre:bg-secondary/50 prose-pre:border prose-pre:border-white/10 max-w-none rounded-2xl px-5 py-3.5 shadow-sm ${
                        msg.role === 'user' 
                          ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                          : 'bg-card border border-white/5 rounded-tl-sm'
                      }`}
                    >
                      {/* Very basic markdown rendering for raw text, in real app use react-markdown */}
                      {msg.content.split('\n').map((line, i) => (
                        <p key={i} className="mb-1 last:mb-0">{line || '\u00A0'}</p>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
            
            {/* Loading Indicator for AI response */}
            {sendMessageMutation.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4 max-w-4xl mx-auto">
                <Avatar className="w-8 h-8 mt-1 border border-white/10 bg-primary/20">
                   <AvatarFallback className="bg-primary/10 text-primary"><Bot className="w-5 h-5" /></AvatarFallback>
                </Avatar>
                <div className="bg-card border border-white/5 rounded-2xl rounded-tl-sm px-5 py-4 flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-primary/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </motion.div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-border/50">
            <div className="max-w-4xl mx-auto relative">
              <form onSubmit={handleSend} className="relative flex items-end gap-2 bg-card border border-border/50 rounded-2xl p-2 shadow-sm focus-within:ring-1 focus-within:ring-primary/50 focus-within:border-primary/50 transition-all">
                <Input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0 text-base py-3 min-h-[44px]"
                  disabled={sendMessageMutation.isPending || (!activeConversationId && !selectedModelId)}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className={`rounded-xl h-11 w-11 shrink-0 ${input.trim() ? 'bg-primary text-white shadow-lg shadow-primary/25' : 'bg-secondary text-muted-foreground'}`}
                  disabled={!input.trim() || sendMessageMutation.isPending || (!activeConversationId && !selectedModelId)}
                >
                  {sendMessageMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </Button>
              </form>
              <div className="text-center mt-2 text-xs text-muted-foreground">
                AI Hub can make mistakes. Consider verifying important information.
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </AppLayout>
  );
}
