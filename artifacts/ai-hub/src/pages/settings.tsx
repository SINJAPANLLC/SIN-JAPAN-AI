import { useState } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  Loader2, ChevronRight, Settings as SettingsIcon,
  Bell, UserCircle, Database, Shield, LogOut, Brain,
  Download, Trash2,
} from "lucide-react";
import { Link, useLocation } from "wouter";

function SectionTitle({ title }: { title: string }) {
  return (
    <p className="text-xs font-semibold text-black/40 uppercase tracking-widest mb-4">{title}</p>
  );
}

function SettingRow({
  label,
  description,
  children,
  onClick,
}: {
  label: string;
  description?: string;
  children?: React.ReactNode;
  onClick?: () => void;
}) {
  const inner = (
    <div className={`flex items-center justify-between py-4 border-b border-black/6 last:border-0 ${onClick ? "cursor-pointer hover:bg-black/2 -mx-6 px-6 transition-colors rounded-xl" : ""}`} onClick={onClick}>
      <div>
        <p className="text-sm text-black">{label}</p>
        {description && <p className="text-xs text-black/35 mt-0.5">{description}</p>}
      </div>
      {children}
    </div>
  );
  return inner;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative flex-shrink-0 w-10 h-6 rounded-full transition-colors outline-none ${checked ? "bg-black" : "bg-black/15"}`}
    >
      <span className={`absolute top-1 left-0 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-1"}`} />
    </button>
  );
}

function SelectRow({ label, description, value, options, onChange }: {
  label: string;
  description?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-black/6 last:border-0">
      <div>
        <p className="text-sm text-black">{label}</p>
        {description && <p className="text-xs text-black/35 mt-0.5">{description}</p>}
      </div>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-sm text-black/60 border border-black/12 rounded-xl px-3 py-1.5 outline-none focus:border-black/40 transition-colors bg-white cursor-pointer"
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

const CATEGORIES = [
  { id: "general",   label: "一般",           icon: SettingsIcon },
  { id: "notify",    label: "通知",           icon: Bell },
  { id: "persona",   label: "パーソナライズ", icon: Brain },
  { id: "data",      label: "データコントロール", icon: Database },
  { id: "security",  label: "セキュリティ",   icon: Shield },
  { id: "account",   label: "アカウント",     icon: UserCircle },
];

export default function Settings() {
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();

  const [activeTab, setActiveTab] = useState("general");

  const [appearance, setAppearance] = useState("system");
  const [language, setLanguage] = useState("ja");
  const [speechLang, setSpeechLang] = useState("ja");

  const [notifications, setNotifications] = useState({
    email: true,
    usage: true,
    news: false,
  });

  const [persona, setPersona] = useState({
    memory: true,
    customInstructions: false,
  });

  const [dataCtrl, setDataCtrl] = useState({
    chatHistory: true,
    trainingOptOut: false,
  });

  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [isChangingPw, setIsChangingPw] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.next !== passwords.confirm) {
      toast({ title: "新しいパスワードが一致しません", variant: "destructive" });
      return;
    }
    setIsChangingPw(true);
    await new Promise(r => setTimeout(r, 1000));
    setIsChangingPw(false);
    setPasswords({ current: "", next: "", confirm: "" });
    toast({ title: "パスワードを変更しました" });
  };

  const handleDeleteAccount = () => {
    toast({ title: "アカウント削除はサポートまでご連絡ください", description: "info@sinjapanai.com" });
  };

  const handleExportData = () => {
    toast({ title: "データのエクスポートをリクエストしました", description: "準備ができ次第メールでお送りします" });
  };

  const handleLogout = () => {
    logout?.();
    setLocation("/login");
  };

  return (
    <AppSidebarLayout user={user}>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-black mb-1">設定</h1>
          <p className="text-sm text-black/40">アカウント・プライバシー・カスタマイズの管理</p>
        </div>

        <div className="flex gap-6">
          {/* 左カテゴリナビ */}
          <nav className="w-48 flex-shrink-0">
            <ul className="space-y-0.5">
              {CATEGORIES.map(cat => {
                const Icon = cat.icon;
                const active = activeTab === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      onClick={() => setActiveTab(cat.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-colors text-left ${
                        active ? "bg-black/8 text-black font-medium" : "text-black/50 hover:bg-black/4 hover:text-black"
                      }`}
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${active ? "text-black" : "text-black/40"}`} />
                      {cat.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* 右コンテンツ */}
          <div className="flex-1 min-w-0">

            {/* 一般 */}
            {activeTab === "general" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">一般</h2>
                <div className="rounded-2xl border border-black/8 px-6">
                  <SelectRow
                    label="外観"
                    value={appearance}
                    options={[
                      { label: "システム", value: "system" },
                      { label: "ライト", value: "light" },
                      { label: "ダーク", value: "dark" },
                    ]}
                    onChange={setAppearance}
                  />
                  <SelectRow
                    label="言語"
                    description="UIの表示言語"
                    value={language}
                    options={[
                      { label: "自動検出", value: "auto" },
                      { label: "日本語", value: "ja" },
                      { label: "English", value: "en" },
                      { label: "中文（简体）", value: "zh" },
                      { label: "한국어", value: "ko" },
                      { label: "Français", value: "fr" },
                      { label: "Español", value: "es" },
                      { label: "Deutsch", value: "de" },
                    ]}
                    onChange={setLanguage}
                  />
                  <SelectRow
                    label="使用言語"
                    description="最適な結果を得るには、あなたが主に話している言語を選択してください。"
                    value={speechLang}
                    options={[
                      { label: "Japanese", value: "ja" },
                      { label: "English", value: "en" },
                      { label: "中文（简体）", value: "zh" },
                      { label: "한국어", value: "ko" },
                      { label: "Français", value: "fr" },
                      { label: "Español", value: "es" },
                      { label: "Deutsch", value: "de" },
                    ]}
                    onChange={setSpeechLang}
                  />
                </div>
              </div>
            )}

            {/* 通知 */}
            {activeTab === "notify" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">通知</h2>
                <div className="rounded-2xl border border-black/8 px-6">
                  <SettingRow label="メール通知" description="重要なお知らせをメールで受け取る">
                    <Toggle checked={notifications.email} onChange={v => setNotifications(n => ({ ...n, email: v }))} />
                  </SettingRow>
                  <SettingRow label="利用状況アラート" description="クレジット残高が少なくなった時に通知する">
                    <Toggle checked={notifications.usage} onChange={v => setNotifications(n => ({ ...n, usage: v }))} />
                  </SettingRow>
                  <SettingRow label="ニュースレター" description="新機能・アップデートのお知らせを受け取る">
                    <Toggle checked={notifications.news} onChange={v => setNotifications(n => ({ ...n, news: v }))} />
                  </SettingRow>
                </div>
              </div>
            )}

            {/* パーソナライズ */}
            {activeTab === "persona" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">パーソナライズ</h2>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow
                      label="メモリ"
                      description="AIがチャットから情報を記憶し、将来の会話に活かします。"
                    >
                      <Toggle checked={persona.memory} onChange={v => setPersona(p => ({ ...p, memory: v }))} />
                    </SettingRow>
                    <SettingRow
                      label="カスタム指示"
                      description="AIの応答スタイルや優先事項を事前に設定します。"
                    >
                      <Toggle checked={persona.customInstructions} onChange={v => setPersona(p => ({ ...p, customInstructions: v }))} />
                    </SettingRow>
                  </div>
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow label="メモリを管理" description="AIが記憶している情報を確認・削除できます。">
                      <button
                        onClick={() => toast({ title: "近日公開予定" })}
                        className="text-xs text-black/50 border border-black/12 px-3 py-1.5 rounded-xl hover:border-black/30 transition-colors"
                      >
                        管理する
                      </button>
                    </SettingRow>
                  </div>
                </div>
              </div>
            )}

            {/* データコントロール */}
            {activeTab === "data" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">データコントロール</h2>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow
                      label="チャット履歴"
                      description="オフにすると、新しいチャットは保存されません。"
                    >
                      <Toggle checked={dataCtrl.chatHistory} onChange={v => setDataCtrl(d => ({ ...d, chatHistory: v }))} />
                    </SettingRow>
                    <SettingRow
                      label="モデル改善への使用"
                      description="チャット内容をAIモデルの改善に使用することを許可します。"
                    >
                      <Toggle checked={!dataCtrl.trainingOptOut} onChange={v => setDataCtrl(d => ({ ...d, trainingOptOut: !v }))} />
                    </SettingRow>
                  </div>
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow
                      label="データをエクスポート"
                      description="チャット履歴・アカウント情報をダウンロードします。"
                    >
                      <button
                        onClick={handleExportData}
                        className="flex items-center gap-1.5 text-xs text-black/50 border border-black/12 px-3 py-1.5 rounded-xl hover:border-black/30 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        エクスポート
                      </button>
                    </SettingRow>
                    <SettingRow
                      label="すべてのチャットを削除"
                      description="保存されたすべての会話を削除します。"
                    >
                      <button
                        onClick={() => toast({ title: "チャット削除はサポートまでご連絡ください", description: "info@sinjapanai.com" })}
                        className="flex items-center gap-1.5 text-xs text-red-500 border border-red-200 px-3 py-1.5 rounded-xl hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        削除
                      </button>
                    </SettingRow>
                  </div>
                </div>
              </div>
            )}

            {/* セキュリティ */}
            {activeTab === "security" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">セキュリティ</h2>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-black/8 p-6">
                    <p className="text-sm font-medium text-black mb-5">パスワードを変更する</p>
                    <form onSubmit={handlePasswordChange} className="space-y-3">
                      <input
                        type="password"
                        placeholder="現在のパスワード"
                        value={passwords.current}
                        onChange={e => setPasswords(p => ({ ...p, current: e.target.value }))}
                        required
                        className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                      />
                      <input
                        type="password"
                        placeholder="新しいパスワード"
                        value={passwords.next}
                        onChange={e => setPasswords(p => ({ ...p, next: e.target.value }))}
                        required
                        className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                      />
                      <input
                        type="password"
                        placeholder="新しいパスワード（確認）"
                        value={passwords.confirm}
                        onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))}
                        required
                        className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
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
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow label="ログアウト" description="すべてのデバイスからログアウトします。">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-1.5 text-xs text-black/50 border border-black/12 px-3 py-1.5 rounded-xl hover:border-black/30 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        ログアウト
                      </button>
                    </SettingRow>
                  </div>
                </div>
              </div>
            )}

            {/* アカウント */}
            {activeTab === "account" && (
              <div>
                <h2 className="text-base font-bold text-black mb-5">アカウント</h2>
                <div className="space-y-4">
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
                    <Link href="/contact">
                      <SettingRow label="お問い合わせ">
                        <ChevronRight className="w-4 h-4 text-black/30" />
                      </SettingRow>
                    </Link>
                  </div>
                  <div className="rounded-2xl border border-black/8 px-6">
                    <SettingRow
                      label="アカウントを削除する"
                      description="すべてのデータが削除されます。この操作は取り消せません。"
                    >
                      <button
                        onClick={handleDeleteAccount}
                        className="flex items-center gap-1.5 text-xs text-red-500 border border-red-200 px-3 py-1.5 rounded-xl hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        削除
                      </button>
                    </SettingRow>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
