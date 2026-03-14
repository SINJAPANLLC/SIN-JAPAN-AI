import { useState } from "react";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetCreditWallet, useGetCurrentSubscription, useUpdateUserProfile } from "@workspace/api-client-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Zap, Crown, Loader2, User, Shield, KeyRound, ChevronRight } from "lucide-react";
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
    } catch {
      toast({ title: "更新に失敗しました", variant: "destructive" });
    }
  };

  if (!user) return null;

  const isChanged = name !== user.name || avatarUrl !== (user.avatarUrl || "");

  return (
    <AppSidebarLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-xl font-semibold text-black mb-8">アカウント設定</h1>

        <div className="space-y-4">

          {/* プロフィールカード */}
          <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-black/6">
              <div className="flex items-center gap-2 text-sm font-medium text-black">
                <User className="w-4 h-4 text-black/40" />
                プロフィール
              </div>
            </div>
            <form onSubmit={handleUpdate} className="px-6 py-6 space-y-5">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16 border-2 border-black/8 flex-shrink-0">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback className="bg-black/6 text-black text-xl font-semibold">
                    {name.charAt(0)?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <label className="text-xs text-black/40 font-medium">アバター URL（任意）</label>
                  <input
                    value={avatarUrl}
                    onChange={e => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl text-sm bg-black/4 border border-black/8 outline-none placeholder:text-black/25 text-black focus:border-black/20 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-black/40 font-medium">お名前</label>
                  <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl text-sm bg-black/4 border border-black/8 outline-none text-black focus:border-black/20 transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-black/40 font-medium">メールアドレス</label>
                  <input
                    value={user.email}
                    disabled
                    className="w-full px-3 py-2 rounded-xl text-sm bg-black/2 border border-transparent text-black/30 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={updateProfileMutation.isPending || !isChanged}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-black text-white hover:bg-black/85 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {updateProfileMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  変更を保存
                </button>
              </div>
            </form>
          </div>

          {/* アカウント情報 */}
          <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-black/6">
              <div className="flex items-center gap-2 text-sm font-medium text-black">
                <Shield className="w-4 h-4 text-black/40" />
                アカウント情報
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-black/40">登録日</span>
                <span className="text-black font-medium">
                  {format(new Date(user.createdAt), 'yyyy年M月d日', { locale: ja })}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-black/40">ロール</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-black text-white">
                  {roleLabel[user.role] ?? user.role}
                </span>
              </div>
              <div className="pt-1">
                <button className="flex items-center gap-2 text-sm text-black/50 hover:text-black transition-colors">
                  <KeyRound className="w-4 h-4" />
                  パスワードを変更
                  <ChevronRight className="w-3.5 h-3.5 ml-auto" />
                </button>
              </div>
            </div>
          </div>

          {/* クレジット＋プラン */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            {/* クレジット残高 */}
            <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
              <div className="px-5 py-5 border-b border-black/6">
                <div className="flex items-center gap-2 text-sm font-medium text-black">
                  <Zap className="w-4 h-4 text-black/40" />
                  クレジット残高
                </div>
              </div>
              <div className="px-5 py-5">
                <div className="text-3xl font-bold text-black tracking-tight mb-1">
                  {wallet?.balance.toLocaleString() ?? "0"}
                </div>
                <p className="text-xs text-black/35 mb-5">利用可能クレジット</p>
                <div className="space-y-2 text-xs mb-5">
                  <div className="flex justify-between">
                    <span className="text-black/35">累計購入</span>
                    <span className="font-mono text-black/60">{wallet?.lifetimePurchased.toLocaleString() ?? "0"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-black/35">累計使用</span>
                    <span className="font-mono text-black/60">{wallet?.lifetimeUsed.toLocaleString() ?? "0"}</span>
                  </div>
                </div>
                <Link href="/credits">
                  <button className="w-full py-2.5 rounded-xl text-sm font-medium bg-black text-white hover:bg-black/85 transition-colors">
                    クレジット購入
                  </button>
                </Link>
              </div>
            </div>

            {/* プラン */}
            <div className="bg-white border border-black/8 rounded-2xl overflow-hidden">
              <div className="px-5 py-5 border-b border-black/6">
                <div className="flex items-center gap-2 text-sm font-medium text-black">
                  <Crown className="w-4 h-4 text-black/40" />
                  プラン
                </div>
              </div>
              <div className="px-5 py-5">
                {sub ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-black">{sub.plan.name}</span>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${sub.status === "active" ? "bg-black/8 text-black/60" : "bg-red-50 text-red-500"}`}>
                        {sub.status === "active" ? "有効" : sub.status}
                      </span>
                    </div>
                    <Link href="/plans">
                      <button className="w-full py-2.5 rounded-xl text-sm font-medium border border-black/12 text-black/60 hover:text-black hover:bg-black/4 transition-colors">
                        プラン変更
                      </button>
                    </Link>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs text-black/35 mb-5">現在は無料プランです。</p>
                    <Link href="/plans">
                      <button className="w-full py-2.5 rounded-xl text-sm font-medium bg-black text-white hover:bg-black/85 transition-colors">
                        アップグレード
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
