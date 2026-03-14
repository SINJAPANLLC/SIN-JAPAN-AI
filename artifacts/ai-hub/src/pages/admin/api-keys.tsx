import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Key, Eye, EyeOff, Save, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const token = () => localStorage.getItem("token");

const PROVIDER_KEYS = [
  { key: "openrouter_api_key", label: "OpenRouter", desc: "ChatGPT, Claude, Gemini などへのルーティング", prefix: "sk-or-" },
  { key: "openai_api_key", label: "OpenAI", desc: "GPT-4o, DALL-E, Whisper など", prefix: "sk-" },
  { key: "anthropic_api_key", label: "Anthropic", desc: "Claude 3.5 Sonnet, Haiku など", prefix: "sk-ant-" },
  { key: "google_api_key", label: "Google AI", desc: "Gemini Pro, Ultra など", prefix: "AIza" },
  { key: "stability_api_key", label: "Stability AI", desc: "Stable Diffusion 画像生成", prefix: "sk-" },
  { key: "replicate_api_key", label: "Replicate", desc: "各種AI/ML モデル", prefix: "r8_" },
  { key: "elevenlabs_api_key", label: "ElevenLabs", desc: "音声合成・クローン", prefix: "" },
  { key: "fal_api_key", label: "fal.ai", desc: "高速AI推論・画像/動画", prefix: "fal-" },
  { key: "square_access_token", label: "Square", desc: "決済処理（クレジットカード）", prefix: "EAAAl" },
];

export default function AdminApiKeys() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/admin/settings", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then((data: any[]) => {
        const map: Record<string, string> = {};
        (data ?? []).forEach((s: any) => { map[s.key] = s.value; });
        setSettings(map);
        const editMap: Record<string, string> = {};
        PROVIDER_KEYS.forEach(pk => { editMap[pk.key] = map[pk.key] || ""; });
        setEditing(editMap);
      }).finally(() => setLoading(false));
  }, []);

  const handleSave = async (key: string) => {
    setSaving(key);
    try {
      await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
        body: JSON.stringify({ key, value: editing[key] }),
      });
      setSettings(p => ({ ...p, [key]: editing[key] }));
      setSaved(p => ({ ...p, [key]: true }));
      setTimeout(() => setSaved(p => ({ ...p, [key]: false })), 2000);
    } catch { toast({ title: "保存エラー", variant: "destructive" }); }
    finally { setSaving(null); }
  };

  const mask = (val: string) => {
    if (!val) return "";
    if (val.length <= 8) return "•".repeat(val.length);
    return val.slice(0, 4) + "•".repeat(Math.min(20, val.length - 8)) + val.slice(-4);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">APIキー管理</h1>
        <p className="text-black/40 text-sm mt-1">各AIプロバイダーのAPIキーを安全に管理</p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 text-xs text-amber-800">
        APIキーは暗号化されずデータベースに保存されます。本番環境では環境変数での管理を強く推奨します。
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm text-black/30">読み込み中...</div>
      ) : (
        <div className="space-y-3">
          {PROVIDER_KEYS.map((pk) => {
            const current = settings[pk.key] || "";
            const isEdited = editing[pk.key] !== current;
            return (
              <div key={pk.key} className="bg-white border border-black/8 rounded-2xl p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-sm font-semibold text-black">{pk.label}</div>
                    <div className="text-xs text-black/40">{pk.desc}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {current ? (
                      <span className="text-[10px] bg-black text-white px-2 py-0.5 rounded-full font-medium">設定済み</span>
                    ) : (
                      <span className="text-[10px] bg-black/8 text-black/40 px-2 py-0.5 rounded-full">未設定</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={shown[pk.key] ? "text" : "password"}
                      value={shown[pk.key] ? (editing[pk.key] || "") : (editing[pk.key] ? mask(editing[pk.key]) : "")}
                      onChange={e => {
                        if (!shown[pk.key]) return;
                        setEditing(p => ({ ...p, [pk.key]: e.target.value }));
                      }}
                      onFocus={() => setShown(p => ({ ...p, [pk.key]: true }))}
                      placeholder={`${pk.prefix}...`}
                      className="w-full px-3 py-2 text-xs font-mono border border-black/10 rounded-lg focus:outline-none focus:border-black/30 pr-10 bg-black/2"
                    />
                    <button onClick={() => setShown(p => ({ ...p, [pk.key]: !p[pk.key] }))} className="absolute right-3 top-1/2 -translate-y-1/2 text-black/30 hover:text-black transition-colors">
                      {shown[pk.key] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    onClick={() => handleSave(pk.key)}
                    disabled={saving === pk.key || (!isEdited && !editing[pk.key])}
                    className={`px-3 py-2 text-xs rounded-lg transition-colors flex items-center gap-1.5 ${saved[pk.key] ? "bg-black/5 text-black" : "bg-black text-white hover:bg-black/80"} disabled:opacity-40`}
                  >
                    {saved[pk.key] ? <CheckCircle className="w-3.5 h-3.5" /> : saving === pk.key ? <span className="w-3.5 h-3.5 border border-white/30 border-t-white rounded-full animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    {saved[pk.key] ? "保存済み" : "保存"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
