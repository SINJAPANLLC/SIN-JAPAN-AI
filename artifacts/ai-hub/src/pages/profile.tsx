import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateUserProfile } from "@workspace/api-client-react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

function resizeImageToDataUrl(file: File, maxPx = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxPx / img.width, maxPx / img.height);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = e.target!.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const { user, refetchUser } = useAuth();
  const { toast } = useToast();
  const updateProfileMutation = useUpdateUserProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || "");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setAvatarUrl(user.avatarUrl || "");
    }
  }, [user?.id]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessing(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch {
      toast({ title: "画像の読み込みに失敗しました", variant: "destructive" });
    } finally {
      setIsProcessing(false);
      e.target.value = "";
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: "有効なメールアドレスを入力してください", variant: "destructive" }); return;
    }
    try {
      await updateProfileMutation.mutateAsync({
        data: { name, email: email || undefined, avatarUrl: avatarUrl || null }
      });
      await refetchUser();
      toast({ title: "プロフィールを更新しました" });
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "更新に失敗しました";
      toast({ title: msg, variant: "destructive" });
    }
  };

  const isChanged = name !== user?.name || email !== (user?.email || "") || avatarUrl !== (user?.avatarUrl || "");

  if (!user) return null;

  return (
    <AppSidebarLayout>
      <div className="flex-1 flex items-start justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-lg font-semibold text-black mb-8 text-center">プロフィールを編集する</h1>

          <form onSubmit={handleUpdate}>
            {/* Avatar */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                <Avatar className="w-24 h-24 border-[3px] border-black/15">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback className="bg-black text-white text-2xl font-bold">
                    {name.charAt(0).toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={isProcessing}
                  className="absolute bottom-0.5 right-0.5 w-7 h-7 bg-white border border-black/15 rounded-full flex items-center justify-center shadow-sm hover:bg-black/4 transition-colors disabled:opacity-50"
                >
                  {isProcessing
                    ? <Loader2 className="w-3.5 h-3.5 text-black/50 animate-spin" />
                    : <Camera className="w-3.5 h-3.5 text-black/50" />
                  }
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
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
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full px-4 pb-3 pt-0.5 text-sm text-black bg-transparent outline-none"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 justify-center mt-8">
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
                disabled={updateProfileMutation.isPending || isProcessing || !isChanged || !name.trim()}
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
