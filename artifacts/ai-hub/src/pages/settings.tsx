import { useState } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ChevronRight, Shield, Bell, Globe, Trash2, Lock } from "lucide-react";
import { Link } from "wouter";

function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-base font-semibold text-black">{title}</h2>
      {description && <p className="text-sm text-black/40 mt-1">{description}</p>}
    </div>
  );
}

function SettingRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-black/6 last:border-0">
      <div>
        <p className="text-sm text-black">{label}</p>
        {description && <p className="text-xs text-black/40 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full transition-colors ${checked ? "bg-black" : "bg-black/15"}`}
    >
      <span
        className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-1"}`}
      />
    </button>
  );
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState({
    email: true,
    usage: true,
    news: false,
  });

  const [passwords, setPasswords] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [isChangingPw, setIsChangingPw] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) {
      toast({ title: "新しいパスワードが一致しません", variant: "destructive" });
      return;
    }
    setIsChangingPw(true);
    await new Promise((r) => setTimeout(r, 1000));
    setIsChangingPw(false);
    setPasswords({ current: "", next: "", confirm: "" });
    toast({ title: "パスワードを変更しました" });
  };

  const handleDeleteAccount = () => {
    toast({ title: "アカウント削除はサポートまでご連絡ください", description: "info@sinjapan.jp" });
  };

  return (
    <AppSidebarLayout>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold text-black mb-10">設定</h1>

        <div className="space-y-12">
          {/* セキュリティ */}
          <section>
            <div className="flex items-center gap-2 mb-6">
              <Lock className="w-4 h-4 text-black/40" />
              <SectionHeader title="セキュリティ" />
            </div>
            <div className="rounded-2xl border border-black/8 p-6">
              <p className="text-sm text-black/60 mb-5">パスワードを変更する</p>
              <form onSubmit={handlePasswordChange} className="space-y-3">
                <input
                  type="password"
                  placeholder="現在のパスワード"
                  value={passwords.current}
                  onChange={(e) => setPasswords((p) => ({ ...p, current: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                />
                <input
                  type="password"
                  placeholder="新しいパスワード"
                  value={passwords.next}
                  onChange={(e) => setPasswords((p) => ({ ...p, next: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                />
                <input
                  type="password"
                  placeholder="新しいパスワード（確認）"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
                  required
                  className="w-full rounded-xl border border-black/15 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                />
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isChangingPw}
                    className="bg-black text-white text-sm px-5 py-2.5 rounded-xl hover:bg-black/80 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {isChangingPw && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    変更する
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* 通知設定 */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Bell className="w-4 h-4 text-black/40" />
              <SectionHeader title="通知設定" />
            </div>
            <div className="rounded-2xl border border-black/8 px-6">
              <SettingRow
                label="メール通知"
                description="重要なお知らせをメールで受け取る"
              >
                <Toggle checked={notifications.email} onChange={(v) => setNotifications((n) => ({ ...n, email: v }))} />
              </SettingRow>
              <SettingRow
                label="利用状況アラート"
                description="クレジット残高が少なくなった時に通知する"
              >
                <Toggle checked={notifications.usage} onChange={(v) => setNotifications((n) => ({ ...n, usage: v }))} />
              </SettingRow>
              <SettingRow
                label="ニュースレター"
                description="新機能・アップデートのお知らせを受け取る"
              >
                <Toggle checked={notifications.news} onChange={(v) => setNotifications((n) => ({ ...n, news: v }))} />
              </SettingRow>
            </div>
          </section>

          {/* 言語 */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-black/40" />
              <SectionHeader title="言語" />
            </div>
            <div className="rounded-2xl border border-black/8 px-6">
              <SettingRow label="表示言語">
                <span className="text-sm text-black/40 flex items-center gap-1">
                  日本語 <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </SettingRow>
            </div>
          </section>

          {/* 規約・ポリシー */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-black/40" />
              <SectionHeader title="規約・ポリシー" />
            </div>
            <div className="rounded-2xl border border-black/8 px-6">
              <Link href="/terms">
                <SettingRow label="利用規約">
                  <ChevronRight className="w-4 h-4 text-black/30" />
                </SettingRow>
              </Link>
              <Link href="/privacy">
                <SettingRow label="プライバシーポリシー">
                  <ChevronRight className="w-4 h-4 text-black/30" />
                </SettingRow>
              </Link>
              <Link href="/company">
                <SettingRow label="会社情報">
                  <ChevronRight className="w-4 h-4 text-black/30" />
                </SettingRow>
              </Link>
            </div>
          </section>

          {/* アカウント削除 */}
          <section>
            <div className="flex items-center gap-2 mb-1">
              <Trash2 className="w-4 h-4 text-black/40" />
              <SectionHeader title="アカウント" />
            </div>
            <div className="rounded-2xl border border-black/8 px-6">
              <SettingRow
                label="アカウントを削除する"
                description="すべてのデータが削除されます。この操作は取り消せません。"
              >
                <button
                  onClick={handleDeleteAccount}
                  className="text-sm text-red-500 hover:text-red-600 transition-colors font-medium"
                >
                  削除
                </button>
              </SettingRow>
            </div>
          </section>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
