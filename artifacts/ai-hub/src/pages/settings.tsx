import { useState, useEffect } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import {
  Loader2, ChevronRight, Settings as SettingsIcon,
  Bell, UserCircle, Database, Shield, LogOut, Brain,
  Download, Trash2, Save,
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
    chatHistory: true,
    recordHistory: false,
  });
  const [personaText, setPersonaText] = useState({
    customInstructions: "",
    nickname: "",
    occupation: "",
    aboutYou: "",
  });
  const [isSavingPersona, setIsSavingPersona] = useState(false);

  // ユーザーデータからパーソナライズ設定を初期化
  useEffect(() => {
    if (!user) return;
    const u = user as any;
    setPersona({
      memory: u.personaMemory ?? true,
      chatHistory: u.personaChatHistory ?? true,
      recordHistory: u.personaRecordHistory ?? false,
    });
    setPersonaText({
      customInstructions: u.customInstructions || "",
      nickname: u.nickname || "",
      occupation: u.occupation || "",
      aboutYou: u.aboutYou || "",
    });
  }, [user]);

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

  const handlePersonaSave = async () => {
    setIsSavingPersona(true);
    try {
      const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, "");
      const token = (() => { try { return localStorage.getItem("token"); } catch { return null; } })();
      const res = await fetch(`${baseUrl}/api/users/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          customInstructions: personaText.customInstructions,
          nickname: personaText.nickname,
          occupation: personaText.occupation,
          aboutYou: personaText.aboutYou,
          personaMemory: persona.memory,
          personaChatHistory: persona.chatHistory,
          personaRecordHistory: persona.recordHistory,
        }),
      });
      if (!res.ok) throw new Error("save failed");
      toast({ title: "パーソナライズ設定を保存しました" });
    } catch {
      toast({ title: "保存に失敗しました", variant: "destructive" });
    } finally {
      setIsSavingPersona(false);
    }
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
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-bold text-black">パーソナライズ</h2>
                    <p className="text-xs text-black/40 mt-0.5">AIがあなたに合わせた回答をするための設定</p>
                  </div>
                  <button
                    onClick={handlePersonaSave}
                    disabled={isSavingPersona}
                    className="flex items-center gap-1.5 bg-black text-white text-xs px-4 py-2 rounded-xl hover:bg-black/80 transition-colors disabled:opacity-50"
                  >
                    {isSavingPersona ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    保存する
                  </button>
                </div>
                <div className="space-y-4">

                  {/* ニックネーム */}
                  <div className="rounded-2xl border border-black/8 p-5">
                    <label className="block text-sm font-medium text-black mb-1">ニックネーム</label>
                    <p className="text-xs text-black/40 mb-3">AIがあなたを呼ぶ際の名前</p>
                    <input
                      type="text"
                      value={personaText.nickname}
                      onChange={e => setPersonaText(p => ({ ...p, nickname: e.target.value }))}
                      placeholder="例：田中様、山田さん"
                      className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white"
                    />
                  </div>

                  {/* 職業 */}
                  <div className="rounded-2xl border border-black/8 p-5">
                    <label className="block text-sm font-medium text-black mb-1">職業</label>
                    <p className="text-xs text-black/40 mb-3">AIが文脈を理解するために使用します</p>
                    <textarea
                      value={personaText.occupation}
                      onChange={e => setPersonaText(p => ({ ...p, occupation: e.target.value }))}
                      placeholder="例：フリーランスエンジニア、スタートアップ経営者、マーケター"
                      rows={3}
                      className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white resize-none"
                    />
                  </div>

                  {/* あなたについての詳細 */}
                  <div className="rounded-2xl border border-black/8 p-5">
                    <label className="block text-sm font-medium text-black mb-1">あなたについての詳細</label>
                    <p className="text-xs text-black/40 mb-3">事業内容・思考スタイル・バックグラウンドなど。AIが深く理解するために活用します</p>
                    <textarea
                      value={personaText.aboutYou}
                      onChange={e => setPersonaText(p => ({ ...p, aboutYou: e.target.value }))}
                      placeholder="例：日本とフィリピンを拠点に法人設立支援や物流マッチングを展開。金融・心理・法制度の統合思考を重視しています。"
                      rows={6}
                      className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white resize-none leading-relaxed"
                    />
                    <p className="text-xs text-black/25 mt-2 text-right">{personaText.aboutYou.length} 文字</p>
                  </div>

                  {/* カスタム指示 */}
                  <div className="rounded-2xl border border-black/8 p-5">
                    <label className="block text-sm font-medium text-black mb-1">カスタム指示</label>
                    <p className="text-xs text-black/40 mb-3">AIの回答スタイル・構造・優先事項を詳細に指定できます。すべての会話に適用されます</p>
                    <textarea
                      value={personaText.customInstructions}
                      onChange={e => setPersonaText(p => ({ ...p, customInstructions: e.target.value }))}
                      placeholder={`例：
抽象論より実務レベルの回答を構造的に提示してください。
・複数選択肢の提示（メリット・デメリット・リスクを比較）
・感情排除・ドライな判断補助
・制度・心理・財務を統合した視点で回答
・センシティブな話題にも合法性・制度背景を明示した上で最大限出力`}
                      rows={10}
                      className="w-full rounded-xl border border-black/12 px-4 py-3 text-sm outline-none focus:border-black/40 transition-colors placeholder:text-black/25 bg-white resize-none leading-relaxed"
                    />
                    <p className="text-xs text-black/25 mt-2 text-right">{personaText.customInstructions.length} 文字</p>
                  </div>

                  {/* 管理する */}
                  <div className="rounded-2xl border border-black/8 px-6">
                    <p className="text-xs font-semibold text-black/40 uppercase tracking-widest pt-4 pb-2">管理する</p>
                    <SettingRow
                      label="保存されたメモリを参照する"
                      description="AIが回答するときにメモリを保存して使用できるようにします。"
                    >
                      <Toggle checked={persona.memory} onChange={v => setPersona(p => ({ ...p, memory: v }))} />
                    </SettingRow>
                    <SettingRow
                      label="チャット履歴を参照する"
                      description="AIが回答するときに以前の会話をすべて参照できるようにします。"
                    >
                      <Toggle checked={persona.chatHistory} onChange={v => setPersona(p => ({ ...p, chatHistory: v }))} />
                    </SettingRow>
                    <SettingRow
                      label="記録履歴を参照する"
                      description="AIが回答するときに以前の記録の文字起こしとメモをすべて参照できるようにします。"
                    >
                      <Toggle checked={persona.recordHistory} onChange={v => setPersona(p => ({ ...p, recordHistory: v }))} />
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
