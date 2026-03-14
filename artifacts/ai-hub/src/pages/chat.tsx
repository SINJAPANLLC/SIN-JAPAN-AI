import { useState, useEffect, useRef } from "react";
import { useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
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
import { Send, Bot, Plus, MessageSquare, Menu, Loader2 } from "lucide-react";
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

  const { data: conversations, isLoading: isLoadingConvos } = useListConversations();
  const { data: activeConversation } = useGetConversation(activeConversationId as number, { query: { enabled: !!activeConversationId } });
  const { data: messages, isLoading: isLoadingMessages } = useListMessages(activeConversationId as number, { query: { enabled: !!activeConversationId } });
  const { data: textModels } = useListModels({ query: { queryKey: ["/api/models", { type: 'text' }] } });
  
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

  const createConvoMutation = useCreateConversation();
  const sendMessageMutation = useSendMessage();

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
          title: "新しい会話"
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
      setInput(currentInput);
    }
  };

  const currentModel = availableModels.find(m => m.id.toString() === selectedModelId);

  return (
    <AppLayout>
      <div className="flex h-[calc(100vh-4rem)] bg-background relative overflow-hidden">
        {/* サイドバー */}
        <AnimatePresence initial={false}>
          {isSidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 256, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="border-r border-white/8 bg-white/2 flex flex-col flex-shrink-0 relative z-20"
            >
              <div className="p-3 border-b border-white/8">
                <Button 
                  onClick={handleNewChat}
                  variant="outline"
                  className="w-full justify-start gap-2 border-white/15 text-white/60 hover:text-white hover:bg-white/5 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  新しいチャット
                </Button>
              </div>
              <ScrollArea className="flex-1 p-2">
                <div className="space-y-0.5">
                  {isLoadingConvos ? (
                    <div className="p-4 text-center text-white/30 text-sm">読み込み中...</div>
                  ) : conversations?.length === 0 ? (
                    <div className="p-4 text-center text-white/30 text-sm">チャット履歴なし</div>
                  ) : (
                    conversations?.map((convo) => (
                      <Button
                        key={convo.id}
                        variant={convo.id === activeConversationId ? "secondary" : "ghost"}
                        className={`w-full justify-start font-normal text-left truncate text-sm ${convo.id === activeConversationId ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white hover:bg-white/5'}`}
                        onClick={() => setLocation(`/chat?id=${convo.id}`)}
                      >
                        <MessageSquare className="w-4 h-4 mr-2 flex-shrink-0 opacity-60" />
                        <span className="truncate">{convo.title || "無題のチャット"}</span>
                      </Button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* チャットエリア */}
        <div className="flex-1 flex flex-col min-w-0 relative">
          
          {/* ヘッダー */}
          <header className="h-13 border-b border-white/8 flex items-center justify-between px-4 bg-background/80 backdrop-blur-md z-10">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="text-white/40 hover:text-white hover:bg-white/5">
                <Menu className="w-5 h-5" />
              </Button>
              {!activeConversationId ? (
                <Select value={selectedModelId} onValueChange={setSelectedModelId}>
                  <SelectTrigger className="w-[200px] border-none bg-transparent shadow-none font-semibold text-sm focus:ring-0 px-0 text-white">
                    <SelectValue placeholder="モデルを選択" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModels.map(model => (
                      <SelectItem key={model.id} value={model.id.toString()}>
                        {model.provider.name}: {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="font-semibold flex items-center gap-2 text-sm text-white">
                  <Bot className="w-4 h-4 text-white/50" />
                  {activeConversation?.model?.name || "AI アシスタント"}
                </div>
              )}
            </div>
            {currentModel && (
              <div className="text-xs text-white/30 flex items-center gap-1.5 bg-white/5 px-2.5 py-1 rounded-full border border-white/8">
                {currentModel.creditCost} クレジット / メッセージ
              </div>
            )}
          </header>

          {/* メッセージ */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 scroll-smooth">
            {!activeConversationId ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-5">
                  <Bot className="w-8 h-8 text-white/30" />
                </div>
                <h2 className="text-xl font-semibold mb-2 text-white">今日は何をお手伝いしますか？</h2>
                <p className="text-white/35 text-sm mb-7">モデルを選択してメッセージを入力してください。</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                  <Button variant="outline" className="h-auto py-3 px-4 justify-start text-left border-white/10 bg-white/3 hover:bg-white/6 text-white/50 hover:text-white text-sm" onClick={() => setInput("量子コンピュータをわかりやすく説明してください。")}>
                    量子コンピュータを説明して...
                  </Button>
                  <Button variant="outline" className="h-auto py-3 px-4 justify-start text-left border-white/10 bg-white/3 hover:bg-white/6 text-white/50 hover:text-white text-sm" onClick={() => setInput("Webスクレイピング用のPythonスクリプトを書いてください。")}>
                    Python スクリプトを書いて...
                  </Button>
                </div>
              </div>
            ) : isLoadingMessages ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-7 h-7 animate-spin text-white/20" />
              </div>
            ) : (
              messages?.map((msg, idx) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-3 max-w-3xl mx-auto ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar className={`w-7 h-7 mt-1 border border-white/10 flex-shrink-0 ${msg.role === 'user' ? '' : 'bg-white/5'}`}>
                    {msg.role === 'user' ? (
                      <>
                        <AvatarImage src={user?.avatarUrl || undefined} />
                        <AvatarFallback className="bg-white/10 text-white text-xs">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                      </>
                    ) : (
                      <>
                        {activeConversation?.model?.thumbnailUrl ? (
                          <AvatarImage src={activeConversation.model.thumbnailUrl} />
                        ) : (
                          <AvatarFallback className="bg-white/8 text-white/50"><Bot className="w-4 h-4" /></AvatarFallback>
                        )}
                      </>
                    )}
                  </Avatar>
                  <div className={`flex flex-col gap-1 min-w-0 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className="flex items-baseline gap-2 mx-1">
                      <span className="text-xs font-medium text-white/50">{msg.role === 'user' ? 'あなた' : activeConversation?.model?.name || 'AI'}</span>
                      <span className="text-xs text-white/25">{format(new Date(msg.createdAt), 'H:mm', { locale: ja })}</span>
                    </div>
                    <div 
                      className={`max-w-none rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-white text-black rounded-tr-sm' 
                          : 'bg-white/6 border border-white/8 text-white/80 rounded-tl-sm'
                      }`}
                    >
                      {msg.content.split('\n').map((line, i) => (
                        <p key={i} className="mb-1 last:mb-0">{line || '\u00A0'}</p>
                      ))}
                    </div>
                  </div>
                </motion.div>
              ))
            )}
            
            {sendMessageMutation.isPending && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 max-w-3xl mx-auto">
                <Avatar className="w-7 h-7 mt-1 border border-white/10 bg-white/5">
                   <AvatarFallback className="bg-white/8 text-white/50"><Bot className="w-4 h-4" /></AvatarFallback>
                </Avatar>
                <div className="bg-white/6 border border-white/8 rounded-2xl rounded-tl-sm px-4 py-4 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-white/30 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </motion.div>
            )}
          </div>

          {/* 入力エリア */}
          <div className="p-4 bg-background/90 backdrop-blur-xl border-t border-white/8">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSend} className="flex items-end gap-2 bg-white/5 border border-white/10 rounded-2xl p-2 focus-within:border-white/20 transition-all">
                <Input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="メッセージを入力..."
                  className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm py-3 min-h-[44px] text-white placeholder:text-white/25"
                  disabled={sendMessageMutation.isPending || (!activeConversationId && !selectedModelId)}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className={`rounded-xl h-10 w-10 shrink-0 ${input.trim() ? 'bg-white text-black hover:bg-white/90' : 'bg-white/8 text-white/30'}`}
                  disabled={!input.trim() || sendMessageMutation.isPending || (!activeConversationId && !selectedModelId)}
                >
                  {sendMessageMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </form>
              <div className="text-center mt-2 text-xs text-white/20">
                AI Hub は誤情報を含む場合があります。重要な情報は必ず確認してください。
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
