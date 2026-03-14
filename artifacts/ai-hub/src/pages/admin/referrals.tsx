import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { Share2, Gift, Users, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const token = () => localStorage.getItem("token");

export default function AdminReferrals() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [referrerBonus, setReferrerBonus] = useState("100");
  const [refereeBonus, setRefereeBonus] = useState("50");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/referrals", { headers: { Authorization: `Bearer ${token()}` } })
      .then(r => r.json()).then(d => {
        setData(d);
        const settings = d.settings ?? [];
        const rb = settings.find((s: any) => s.key === "referral_referrer_bonus");
        const reb = settings.find((s: any) => s.key === "referral_referee_bonus");
        if (rb) setReferrerBonus(rb.value);
        if (reb) setRefereeBonus(reb.value);
      }).finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
          body: JSON.stringify({ key: "referral_referrer_bonus", value: referrerBonus }),
        }),
        fetch("/api/admin/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
          body: JSON.stringify({ key: "referral_referee_bonus", value: refereeBonus }),
        }),
      ]);
      toast({ title: "設定を保存しました" });
    } catch { toast({ title: "エラー", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">紹介プログラム</h1>
        <p className="text-black/40 text-sm mt-1">友達紹介の報酬設定・実績管理</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {[
          { label: "総紹介数", value: "—", icon: Share2, note: "coming soon" },
          { label: "紹介者への報酬", value: `${referrerBonus} CR`, icon: Gift, note: "紹介成功時" },
          { label: "被紹介者への報酬", value: `${refereeBonus} CR`, icon: Users, note: "登録完了時" },
        ].map((c, i) => (
          <div key={i} className="bg-white border border-black/8 rounded-2xl p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-black/5 rounded-xl flex items-center justify-center flex-shrink-0">
              <c.icon className="w-5 h-5 text-black/50" />
            </div>
            <div>
              <div className="text-xs text-black/40 font-medium">{c.label}</div>
              <div className="text-xl font-bold text-black">{loading ? "—" : c.value}</div>
              <div className="text-[10px] text-black/30">{c.note}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-black/8 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-black mb-1">報酬設定</h3>
          <p className="text-xs text-black/40 mb-5">紹介プログラムのクレジット報酬を設定</p>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">紹介者への報酬 (クレジット)</label>
              <input value={referrerBonus} onChange={e => setReferrerBonus(e.target.value)} type="number" min="0" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              <p className="text-[10px] text-black/30 mt-1">友達を紹介したユーザーが受け取るクレジット</p>
            </div>
            <div>
              <label className="text-xs font-medium text-black/50 mb-2 block">被紹介者への報酬 (クレジット)</label>
              <input value={refereeBonus} onChange={e => setRefereeBonus(e.target.value)} type="number" min="0" className="w-full px-3 py-2 text-sm border border-black/10 rounded-lg focus:outline-none focus:border-black/30" />
              <p className="text-[10px] text-black/30 mt-1">紹介リンクから登録した新規ユーザーが受け取るクレジット</p>
            </div>
          </div>
          <button onClick={handleSave} disabled={saving} className="mt-5 w-full py-2 text-sm bg-black text-white rounded-lg hover:bg-black/80 transition-colors disabled:opacity-50">
            {saving ? "保存中..." : "設定を保存"}
          </button>
        </div>

        <div className="bg-white border border-black/8 rounded-2xl p-6">
          <h3 className="text-sm font-semibold text-black mb-1">仕組み</h3>
          <p className="text-xs text-black/40 mb-5">紹介プログラムの流れ</p>
          <div className="space-y-3">
            {[
              { step: "1", label: "紹介リンクの生成", desc: "ユーザーがマイページから専用URLを取得" },
              { step: "2", label: "友達が登録", desc: "紹介リンクから新規アカウントを作成" },
              { step: "3", label: "報酬付与", desc: "登録完了後、両者にクレジットを自動付与" },
            ].map((s) => (
              <div key={s.step} className="flex gap-3">
                <div className="w-6 h-6 bg-black text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{s.step}</div>
                <div>
                  <div className="text-sm font-medium text-black">{s.label}</div>
                  <div className="text-xs text-black/40">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-black/5 rounded-lg">
            <p className="text-xs text-black/50">紹介機能はユーザーのプロフィールページから利用可能になる予定です。現在は設定のみ対応しています。</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
