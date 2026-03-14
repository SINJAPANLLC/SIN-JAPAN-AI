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
      toast({ title: "Setting saved" });
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFlag = async (id: number, current: boolean) => {
    try {
      await updateFlag.mutateAsync({ id, data: { isEnabled: !current } });
      queryClient.invalidateQueries();
      toast({ title: "Feature flag updated" });
    } catch (e: any) {
      toast({ title: "Failed", description: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Settings className="w-6 h-6 text-primary" /> System Settings</h1>
            <p className="text-muted-foreground mt-1">Configure global application settings</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/admin")}>← Dashboard</Button>
        </div>

        {/* System Settings */}
        <div className="bg-card border border-border rounded-2xl p-6 mb-6">
          <h2 className="font-semibold mb-4">System Configuration</h2>
          <div className="space-y-4">
            {settings?.map(setting => (
              <div key={setting.id} className="flex items-end gap-3">
                <div className="flex-1">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider">{setting.key}</Label>
                  {setting.description && <div className="text-xs text-muted-foreground mb-1">{setting.description}</div>}
                  <Input
                    defaultValue={setting.value}
                    onChange={e => setSettingValues(prev => ({ ...prev, [setting.key]: e.target.value }))}
                    className="mt-1"
                  />
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSaveSetting(setting.key)}
                  disabled={saving || settingValues[setting.key] === undefined || settingValues[setting.key] === setting.value}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Flags */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <h2 className="font-semibold mb-1 flex items-center gap-2"><Flag className="w-4 h-4 text-primary" /> Feature Flags</h2>
          <p className="text-sm text-muted-foreground mb-4">Toggle features on/off without deploying</p>
          <div className="space-y-3">
            {featureFlags?.map(flag => (
              <div key={flag.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                <div>
                  <div className="font-medium text-sm">{flag.name}</div>
                  {flag.description && <div className="text-xs text-muted-foreground">{flag.description}</div>}
                  <div className="text-xs text-muted-foreground/50 font-mono">{flag.key}</div>
                </div>
                <Switch
                  checked={flag.isEnabled}
                  onCheckedChange={() => handleToggleFlag(flag.id, flag.isEnabled)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
