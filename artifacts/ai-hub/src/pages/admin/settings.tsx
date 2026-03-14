import { useState } from "react";
import { useAdminListSettings, useAdminUpdateSetting, useAdminListFeatureFlags, useAdminUpdateFeatureFlag } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Flag, Save, Loader2, Link2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout";
import { usePublicSettings } from "@/hooks/use-public-settings";

const SETTING_LABELS: Record<string, { label: string; description: string }> = {
  app_name:          { label: "アプリ名",             description: "プラットフォームの表示名" },
  maintenance_mode:  { label: "メンテナンスモード",   description: "有効にするとユーザーのアクセスを一時停止します" },
  max_free_credits:  { label: "無料クレジット初期配布数", description: "新規ユーザー登録時に付与されるクレジット数" },
  signup_enabled:    { label: "新規登録",             description: "新しいユーザーアカウントの作成を許可します" },
};

const FLAG_LABELS: Record<string, { label: string; description: string }> = {
  new_models:            { label: "新モデル表示",         description: "ホーム画面に「New」バッジ付きモデルを表示" },
  image_generation:      { label: "画像生成",             description: "画像生成機能のON/OFF" },
  video_generation:      { label: "動画生成",             description: "動画生成機能のON/OFF" },
  audio_generation:      { label: "音声生成",             description: "音声生成機能のON/OFF" },
  agent_execution:       { label: "エージェント実行",     description: "AIエージェントの実行を許可" },
  credit_purchases:      { label: "クレジット購入",       description: "クレジットの購入機能のON/OFF" },
  maintenance_banner:    { label: "メンテナンスバナー表示", description: "サイト上部にメンテナンス予告を表示" },
};

const SOCIAL_LINK_FIELDS: Array<{ key: string; label: string; placeholder: string }> = [
  { key: "social_x",        label: "X (Twitter)",  placeholder: "https://x.com/yourhandle" },
  { key: "social_youtube",  label: "YouTube",      placeholder: "https://youtube.com/@yourchannel" },
  { key: "social_linkedin", label: "LinkedIn",     placeholder: "https://linkedin.com/company/yourcompany" },
  { key: "social_instagram",label: "Instagram",    placeholder: "https://instagram.com/yourhandle" },
  { key: "social_tiktok",   label: "TikTok",       placeholder: "https://tiktok.com/@yourhandle" },
  { key: "social_discord",  label: "Discord",      placeholder: "https://discord.gg/yourserver" },
  { key: "link_app_store",  label: "App Store",    placeholder: "https://apps.apple.com/app/..." },
  { key: "link_google_play",label: "Google Play",  placeholder: "https://play.google.com/store/apps/..." },
];

export default function AdminSettings() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (user?.role !== "admin") { navigate("/"); return null; }

  const { data: settings } = useAdminListSettings();
  const { data: publicSettings } = usePublicSettings();
  const { data: featureFlags } = useAdminListFeatureFlags();
  const updateSetting = useAdminUpdateSetting();
  const updateFlag = useAdminUpdateFeatureFlag();

  const [settingValues, setSettingValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const handleSaveSetting = async (key: string, value?: string) => {
    const v = value ?? settingValues[key];
    if (v === undefined) return;
    setSaving(key);
    try {
      await updateSetting.mutateAsync({ data: { key, value: v } });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      queryClient.invalidateQueries();
      toast({ title: "設定を保存しました" });
    } catch (e: any) {
      toast({ title: "保存に失敗しました", description: e.message, variant: "destructive" });
    } finally {
      setSaving(null);
    }
  };

  const handleToggleFlag = async (id: number, current: boolean) => {
    try {
      await updateFlag.mutateAsync({ id, data: { isEnabled: !current } });
      queryClient.invalidateQueries();
      toast({ title: "フィーチャーフラグを更新しました" });
    } catch (e: any) {
      toast({ title: "失敗しました", description: e.message, variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="mb-7">
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2"><Settings className="w-5 h-5 text-black/40" /> システム設定</h1>
        <p className="text-black/35 mt-1 text-sm">アプリケーション全体の設定を管理</p>
      </div>

      {/* システム設定 */}
      <div className="bg-white border border-black/8 rounded-2xl p-6 mb-5">
        <h2 className="font-semibold text-sm text-black/60 mb-5">基本設定</h2>
        <div className="space-y-5">
          {settings?.map(setting => {
            const meta = SETTING_LABELS[setting.key];
            const isBool = setting.type === "boolean";
            const isCurrentTrue = setting.value === "true";
            return (
              <div key={setting.id} className="flex items-center justify-between gap-4 border-b border-black/5 pb-5 last:border-0 last:pb-0">
                <div className="flex-1 min-w-0">
                  <Label className="text-sm font-medium text-black/70">{meta?.label ?? setting.key}</Label>
                  <p className="text-xs text-black/30 mt-0.5">{meta?.description ?? setting.description ?? ""}</p>
                </div>
                {isBool ? (
                  <Switch
                    checked={isCurrentTrue}
                    onCheckedChange={(v) => handleSaveSetting(setting.key, String(v))}
                    className="data-[state=checked]:bg-black flex-shrink-0"
                  />
                ) : (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Input
                      defaultValue={setting.value}
                      onChange={e => setSettingValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                      className="w-40 bg-black/5 border-black/10 text-foreground text-sm"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-black/15 text-black/40 hover:text-black hover:bg-black/5 w-9"
                      onClick={() => handleSaveSetting(setting.key)}
                      disabled={saving === setting.key || settingValues[setting.key] === undefined || settingValues[setting.key] === setting.value}
                    >
                      {saving === setting.key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* SNS / アプリリンク */}
      <div className="bg-white border border-black/8 rounded-2xl p-6 mb-5">
        <h2 className="font-semibold text-sm text-black/60 mb-1 flex items-center gap-2"><Link2 className="w-4 h-4" /> SNS・アプリリンク</h2>
        <p className="text-xs text-black/30 mb-5">LP フッターとアプリストアボタンのリンク先URL</p>
        <div className="space-y-5">
          {SOCIAL_LINK_FIELDS.map(({ key, label, placeholder }) => {
            const current = publicSettings?.[key as keyof typeof publicSettings] ?? "";
            const edited = settingValues[key];
            const displayValue = edited !== undefined ? edited : current;
            const isDirty = edited !== undefined && edited !== current;
            return (
              <div key={key} className="flex items-center justify-between gap-4 border-b border-black/5 pb-5 last:border-0 last:pb-0">
                <div className="w-28 flex-shrink-0">
                  <Label className="text-sm font-medium text-black/70">{label}</Label>
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Input
                    value={displayValue}
                    placeholder={placeholder}
                    onChange={e => setSettingValues(prev => ({ ...prev, [key]: e.target.value }))}
                    className="flex-1 bg-black/5 border-black/10 text-foreground text-sm min-w-0"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-black/15 text-black/40 hover:text-black hover:bg-black/5 w-9 flex-shrink-0"
                    onClick={() => handleSaveSetting(key)}
                    disabled={saving === key || !isDirty}
                  >
                    {saving === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* フィーチャーフラグ */}
      <div className="bg-white border border-black/8 rounded-2xl p-6">
        <h2 className="font-semibold text-sm text-black/60 mb-1 flex items-center gap-2"><Flag className="w-4 h-4" /> フィーチャーフラグ</h2>
        <p className="text-xs text-black/30 mb-5">デプロイなしで機能のON/OFFを切り替えられます</p>
        <div className="space-y-0">
          {featureFlags?.map(flag => {
            const meta = FLAG_LABELS[flag.key];
            return (
              <div key={flag.id} className="flex items-center justify-between py-4 border-b border-black/5 last:border-0">
                <div>
                  <div className="font-medium text-sm text-black/70">{meta?.label ?? flag.name}</div>
                  <div className="text-xs text-black/30 mt-0.5">{meta?.description ?? flag.description ?? ""}</div>
                  <div className="text-[10px] text-black/20 font-mono mt-0.5">{flag.key}</div>
                </div>
                <Switch
                  checked={flag.isEnabled}
                  onCheckedChange={() => handleToggleFlag(flag.id, flag.isEnabled)}
                  className="data-[state=checked]:bg-black"
                />
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
}
