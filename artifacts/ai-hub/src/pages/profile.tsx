import { useState } from "react";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useAuth } from "@/hooks/use-auth";
import { useGetCreditWallet, useGetCurrentSubscription, useUpdateUserProfile } from "@workspace/api-client-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Zap, Crown, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const roleLabel: Record<string, string> = {
  admin: "管理者",
  user: "一般",
};

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { data: wallet } = useGetCreditWallet();
  const { data: sub } = useGetCurrentSubscription();
  const updateProfileMutation = useUpdateUserProfile();

  const [name, setName] = useState(user?.name || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfileMutation.mutateAsync({
        data: { name, avatarUrl: avatarUrl || null }
      });
      toast({ title: "プロフィールを更新しました" });
    } catch (err) {
      toast({ title: "更新に失敗しました", variant: "destructive" });
    }
  };

  if (!user) return null;

  return (
    <AppSidebarLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-7 text-black">アカウント設定</h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* プロフィール情報 */}
          <div className="md:col-span-2 space-y-6">
            <Card className="bg-card border-black/10">
              <CardHeader className="pb-4">
                <CardTitle className="text-base text-black">プロフィール</CardTitle>
                <CardDescription className="text-black/40 text-sm">個人情報を管理</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-5">
                  <div className="flex items-center gap-5">
                    <Avatar className="w-16 h-16 border border-black/15">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-black/10 text-foreground text-xl">{name.charAt(0) || "U"}</AvatarFallback>
                    </Avatar>
                    <div className="space-y-1 flex-1">
                      <Label className="text-black/50 text-xs">アバター URL（任意）</Label>
                      <Input 
                        value={avatarUrl} 
                        onChange={e => setAvatarUrl(e.target.value)} 
                        placeholder="https://..."
                        className="bg-black/5 border-black/10 text-foreground placeholder:text-black/20 text-sm"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-black/50 text-xs">お名前</Label>
                      <Input 
                        value={name} 
                        onChange={e => setName(e.target.value)} 
                        required
                        className="bg-black/5 border-black/10 text-foreground text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-black/50 text-xs">メールアドレス</Label>
                      <Input 
                        value={user.email} 
                        disabled 
                        className="bg-black/3 border-transparent text-black/30 cursor-not-allowed text-sm"
                      />
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="bg-black text-foreground hover:bg-black/90 text-sm"
                    disabled={updateProfileMutation.isPending || (name === user.name && avatarUrl === (user.avatarUrl || ""))}
                  >
                    {updateProfileMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    変更を保存
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="bg-card border-black/10">
              <CardHeader className="pb-4">
                <CardTitle className="text-base text-black">アカウント情報</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-black/40 mb-4">
                  登録日：{format(new Date(user.createdAt), 'yyyy年M月d日', { locale: ja })} ／
                  ロール：<Badge variant="outline" className="border-black/15 text-black/50 text-xs ml-1">{roleLabel[user.role] ?? user.role}</Badge>
                </p>
                <Button variant="outline" className="border-black/15 text-black/50 hover:text-black hover:bg-black/5 text-sm">
                  パスワード変更
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* サイドバー */}
          <div className="space-y-5">
            
            {/* クレジット */}
            <Card className="bg-card border-black/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-black/70">
                  <Zap className="w-4 h-4" />
                  クレジット残高
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-foreground mb-1">
                  {wallet?.balance.toLocaleString() || "0"}
                </div>
                <p className="text-xs text-black/35 mb-5">利用可能クレジット</p>
                
                <div className="space-y-2 text-xs text-black/35 mb-5">
                  <div className="flex justify-between">
                    <span>累計購入</span>
                    <span className="font-mono text-black/60">{wallet?.lifetimePurchased.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>累計使用</span>
                    <span className="font-mono text-black/60">{wallet?.lifetimeUsed.toLocaleString()}</span>
                  </div>
                </div>

                <Button className="w-full bg-black text-foreground hover:bg-black/90 text-sm">
                  クレジット購入
                </Button>
              </CardContent>
            </Card>

            {/* サブスクリプション */}
            <Card className="bg-card border-black/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-black/70">
                  <Crown className="w-4 h-4" />
                  プラン
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sub ? (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold text-black">{sub.plan.name}</span>
                      <Badge className={`text-xs ${sub.status === 'active' ? 'bg-black/10 text-black/60 border-0' : ''}`}>
                        {sub.status === 'active' ? '有効' : sub.status}
                      </Badge>
                    </div>
                    <Button variant="outline" className="w-full border-black/15 text-black/50 hover:text-black hover:bg-black/5 text-sm">プラン変更</Button>
                  </>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-xs text-black/35 mb-4">現在は無料プランです。</p>
                    <Button className="w-full bg-black text-foreground hover:bg-black/90 text-sm">
                      アップグレード
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
