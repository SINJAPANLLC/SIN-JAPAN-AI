import { useState, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateUserProfile } from "@workspace/api-client-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function Profile() {
  const { user } = useAuth();
  const { toast } = useToast();
  const updateProfileMutation = useUpdateUserProfile();
  const fileRef = useRef<HTMLInputElement>(null);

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

  const isChanged = name !== user?.name || avatarUrl !== (user?.avatarUrl || "");

  if (!user) return null;

  return (
    <AppSidebarLayout>
      <div className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-lg font-semibold text-black mb-8">プロフィールを編集する</h1>

          <form onSubmit={handleUpdate}>
            {/* Avatar */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                <Avatar className="w-24 h-24 border-[3px] border-blue-500">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback className="bg-red-400 text-white text-2xl font-bold">
                    {name.slice(0, 2).toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="absolute bottom-0.5 right-0.5 w-7 h-7 bg-white border border-black/15 rounded-full flex items-center justify-center shadow-sm hover:bg-black/4 transition-colors"
                >
                  <Camera className="w-3.5 h-3.5 text-black/50" />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>

            {/* Fields */}
            <div className="space-y-4 mb-6">
              <div className="border border-black/12 rounded-xl overflow-hidden">
                <label className="block px-4 pt-3 pb-0.5 text-xs text-black/40 font-medium">表示名</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  className="w-full px-4 pb-3 pt-0.5 text-sm text-black bg-transparent outline-none"
                />
              </div>

              <div className="border border-black/12 rounded-xl overflow-hidden">
                <label className="block px-4 pt-3 pb-0.5 text-xs text-black/40 font-medium">メールアドレス</label>
                <input
                  value={user.email}
                  disabled
                  className="w-full px-4 pb-3 pt-0.5 text-sm text-black/40 bg-transparent outline-none cursor-not-allowed"
                />
              </div>
            </div>

            {/* Description */}
            <p className="text-xs text-black/35 text-center mb-8 leading-relaxed px-2">
              プロフィールは、他のユーザーがあなたを認識する際に役立ちます。あなたの名前はSIN JAPAN AIでも使用されます。
            </p>

            {/* Buttons */}
            <div className="flex gap-3 justify-end">
              <Link href="/chat">
                <button
                  type="button"
                  className="px-5 py-2.5 rounded-xl text-sm font-medium text-black/60 hover:text-black hover:bg-black/5 transition-colors"
                >
                  キャンセルする
                </button>
              </Link>
              <button
                type="submit"
                disabled={updateProfileMutation.isPending || !isChanged || !name.trim()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-black text-white hover:bg-black/85 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {updateProfileMutation.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                保存する
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
