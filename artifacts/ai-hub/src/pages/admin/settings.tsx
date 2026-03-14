import { useState } from "react";
import { useAdminListSettings, useAdminUpdateSetting, useAdminListFeatureFlags, useAdminUpdateFeatureFlag } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Flag, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout";

export default function AdminSettings() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (user?.role !== "admin") { navigate("/"); return null; }

  const { data: settings } = useAdminListSettings();
  const { data: featureFlags } = useAdminListFeatureFlags();
  const updateSetting = useAdminUpdateSetting();
  const updateFlag = useAdminUpdateFeatureFlag();

  const [settingValues, setSettingValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const handleSaveSetting = async (key: string) => {
    const value = settingValues[key];
    if (value === undefined) return;
    setSaving(true);
    try {
      await updateSetting.mutateAsync({ data: { key, value } });
      queryClient.invalidateQueries();
      toast({ title: "設定を保存しました" });
    } catch (e: any) {
      toast({ title: "保存に失敗しました", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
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
        <h1 className="text-xl font-bold text-white flex items-center gap-2"><Settings className="w-5 h-5 text-white/40" /> システム設定</h1>
        <p className="text-white/35 mt-1 text-sm">アプリケーション全体の設定を管理</p>
      </div>

      {/* システム設定 */}
      <div className="bg-card border border-white/8 rounded-2xl p-6 mb-5">
        <h2 className="font-semibold text-sm text-white/60 mb-4">システム構成</h2>
        <div className="space-y-4">
          {settings?.map(setting => (
            <div key={setting.id} className="flex items-end gap-3">
              <div className="flex-1">
                <Label className="text-xs text-white/35 uppercase tracking-wider">{setting.key}</Label>
                {setting.description && <div className="text-xs text-white/25 mb-1">{setting.description}</div>}
                <Input
                  defaultValue={setting.value}
                  onChange={e => setSettingValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                  className="mt-1 bg-white/5 border-white/10 text-white text-sm"
                />
              </div>
              <Button
                size="sm"
                variant="outline"
                className="border-white/15 text-white/40 hover:text-white hover:bg-white/5"
                onClick={() => handleSaveSetting(setting.key)}
                disabled={saving || settingValues[setting.key] === undefined || settingValues[setting.key] === setting.value}
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* フィーチャーフラグ */}
      <div className="bg-card border border-white/8 rounded-2xl p-6">
        <h2 className="font-semibold text-sm text-white/60 mb-1 flex items-center gap-2"><Flag className="w-4 h-4" /> フィーチャーフラグ</h2>
        <p className="text-xs text-white/30 mb-4">デプロイなしで機能のオン・オフを切り替え</p>
        <div className="space-y-3">
          {featureFlags?.map(flag => (
            <div key={flag.id} className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
              <div>
                <div className="font-medium text-sm text-white/70">{flag.name}</div>
                {flag.description && <div className="text-xs text-white/30">{flag.description}</div>}
                <div className="text-xs text-white/20 font-mono">{flag.key}</div>
              </div>
              <Switch
                checked={flag.isEnabled}
                onCheckedChange={() => handleToggleFlag(flag.id, flag.isEnabled)}
                className="data-[state=checked]:bg-white"
              />
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
