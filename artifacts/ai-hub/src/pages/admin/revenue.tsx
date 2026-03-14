import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/layout";
import { TrendingUp, Users, Zap, ArrowRight, Info, ChevronDown, ChevronUp, Globe } from "lucide-react";
import { SiApple, SiGoogle } from "react-icons/si";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  ComposedChart, Bar, Line, Legend,
} from "recharts";

// ─── 定数 ─────────────────────────────────────────────────────────────────────

const PLAN_DEFS = [
  { slug: "free",       name: "無料",             price: 0,     credits: 100,   key: "free"       as const },
  { slug: "starter",    name: "スターター",       price: 1980,  credits: 2000,  key: "starter"    as const },
  { slug: "pro",        name: "プロ",             price: 4980,  credits: 5500,  key: "pro"        as const },
  { slug: "enterprise", name: "エンタープライズ", price: 19800, credits: 25000, key: "enterprise" as const },
];

const CREDIT_PACKAGES = [
  { credits: 500,   amountYen: 980   },
  { credits: 1500,  amountYen: 2480  },
  { credits: 5000,  amountYen: 6980  },
  { credits: 15000, amountYen: 17800 },
];

const PLATFORMS = {
  web:    { name: "Web (Square)", Icon: Globe,    fee: 0.0325, color: "#000",    bg: "bg-black",    light: "bg-black/8",   text: "text-black"   },
  apple:  { name: "App Store",    Icon: SiApple,  fee: 0.30,   color: "#6b7280", bg: "bg-gray-500", light: "bg-gray-100",  text: "text-gray-600" },
  google: { name: "Google Play",  Icon: SiGoogle, fee: 0.30,   color: "#9ca3af", bg: "bg-gray-400", light: "bg-gray-50",   text: "text-gray-500" },
};

const COST_SCENARIOS = {
  optimistic:   { label: "楽観的",         note: "テキストのみ",     cpCR: 0.12 },
  realistic:    { label: "現実的",          note: "チャット+画像",    cpCR: 0.40 },
  conservative: { label: "保守的",          note: "動画・高額多用",   cpCR: 0.70 },
};

const fmt  = (n: number) => `¥${Math.round(n).toLocaleString()}`;
const pct  = (n: number) => `${n.toFixed(1)}%`;
const marginStyle = (m: number) =>
  m >= 65 ? "text-green-600 bg-green-50 border-green-200"
  : m >= 45 ? "text-amber-600 bg-amber-50 border-amber-200"
  : m >= 25 ? "text-orange-500 bg-orange-50 border-orange-200"
  : "text-red-600 bg-red-50 border-red-200";

const TABS = ["概要", "資金繰り", "シミュレーター", "プラットフォーム"] as const;
type Tab = typeof TABS[number];

// 入金サイクル（日数）
const PAYOUT_DAYS = { web: 2, apple: 45, google: 30 } as const;

// モデル価格計算ツールのデフォルト
const MODEL_CALC_DEFAULT = {
  name:        "GPT-4o",
  inputPer1M:  5.00,   // USD per 1M input tokens
  outputPer1M: 15.00,  // USD per 1M output tokens
  avgInputTok: 1500,   // 平均入力トークン
  avgOutputTok: 400,   // 平均出力トークン
  fxRate:      150,    // ¥/USD
  marginPct:   60,     // 目標粗利率%
};

function useRevenue() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("/api/admin/revenue", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);
  return { data, loading };
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminRevenue() {
  const { data, loading } = useRevenue();
  const [tab, setTab] = useState<Tab>("シミュレーター");
  const [users, setUsers]       = useState({ free: 200, starter: 30, pro: 8, enterprise: 1 });
  const [scenario, setScenario] = useState<keyof typeof COST_SCENARIOS>("realistic");
  const [infra, setInfra]       = useState(15000);
  const [pSplit, setPSplit]      = useState({ apple: 30, google: 25, web: 45 });
  const [openPlan, setOpenPlan]  = useState<string | null>(null);
  const [mc, setMc] = useState(MODEL_CALC_DEFAULT);
  const [showModelCosts, setShowModelCosts] = useState(false);
  const [cashMode, setCashMode] = useState<"実績" | "シミュレーション">("実績");

  if (loading) return <AdminLayout><div className="text-black/25 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const mrr: number = data?.mrr ?? 0;
  const activeSubs: number = data?.activeSubscriptions ?? 0;
  const creditsUsed: number = data?.totalCreditsUsed ?? 0;
  const plans: any[] = (data?.plans ?? []).slice().sort((a: any, b: any) => Number(a.monthlyPrice) - Number(b.monthlyPrice));
  const creditActivity: any[] = (data?.creditActivity ?? []).map((r: any) => ({
    ...r, day: String(r.day).slice(5), used: Number(r.used),
  }));

  // ── シミュレーター計算 ────────────────────────────────────────────────────────
  const cpCR = COST_SCENARIOS[scenario].cpCR;
  const totalUsers = Object.values(users).reduce((a, b) => a + b, 0);

  const simRows = PLAN_DEFS.map(p => {
    const u = users[p.key];
    const gross     = p.price * u;
    const apiCost   = p.credits * cpCR * u;
    const appleFee  = gross * (pSplit.apple  / 100) * PLATFORMS.apple.fee;
    const googleFee = gross * (pSplit.google / 100) * PLATFORMS.google.fee;
    const webFee    = gross * (pSplit.web    / 100) * PLATFORMS.web.fee;
    const totalFees = appleFee + googleFee + webFee;
    const profit    = gross - totalFees - apiCost;
    const margin    = gross > 0 ? (profit / gross) * 100 : 0;
    return { ...p, u, gross, apiCost, appleFee, googleFee, webFee, totalFees, profit, margin };
  });

  const totalGross   = simRows.reduce((s, r) => s + r.gross, 0);
  const totalFees    = simRows.reduce((s, r) => s + r.totalFees, 0);
  const totalApiCost = simRows.reduce((s, r) => s + r.apiCost, 0);
  const totalProfit  = totalGross - totalFees - totalApiCost;
  const netProfit    = totalProfit - infra;
  const margin       = totalGross > 0 ? (totalProfit / totalGross) * 100 : 0;

  // ── キャッシュフロー（12ヶ月）───────────────────────────────────────────────
  const cfData = Array.from({ length: 12 }, (_, i) => {
    const m = Math.pow(1.08, i);
    const g = Math.round(totalGross * m);
    const f = Math.round(totalFees  * m);
    const a = Math.round(totalApiCost * m);
    const n = g - f - a - infra;
    return { month: `${i+1}月`, gross: g, fees: f, api: a, net: n };
  });
  let cum = 0;
  const cfCumData = cfData.map(r => { cum += r.net; return { ...r, cum }; });

  return (
    <AdminLayout>
      {/* ページヘッダー */}
      <div className="mb-6">
        <h1 className="text-xl font-bold text-black">収益管理</h1>
        <p className="text-sm text-black/35 mt-0.5">手数料・原価・利益・キャッシュフローの詳細分析</p>
      </div>

      {/* ライブKPIバー */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-black rounded-2xl p-5 text-white">
          <div className="flex items-center gap-2 mb-2 opacity-60">
            <TrendingUp className="w-3.5 h-3.5" />
            <span className="text-xs font-medium uppercase tracking-wider">月間収益 (実績)</span>
          </div>
          <div className="text-3xl font-bold">{fmt(mrr)}</div>
          <div className="text-xs opacity-40 mt-1">ライブデータ</div>
        </div>
        <div className="bg-black/6 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2 text-black/40">
            <Users className="w-3.5 h-3.5" />
            <span className="text-xs font-medium uppercase tracking-wider">有効サブスク</span>
          </div>
          <div className="text-3xl font-bold text-black">{activeSubs}</div>
          <div className="text-xs text-black/30 mt-1">全プラン合計</div>
        </div>
        <div className="bg-black/6 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2 text-black/40">
            <Zap className="w-3.5 h-3.5" />
            <span className="text-xs font-medium uppercase tracking-wider">累計CR消費</span>
          </div>
          <div className="text-3xl font-bold text-black">{creditsUsed.toLocaleString()}</div>
          <div className="text-xs text-black/30 mt-1">クレジット使用量</div>
        </div>
      </div>

      {/* タブ */}
      <div className="flex gap-1 border-b border-black/8 mb-6">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? "border-black text-black" : "border-transparent text-black/35 hover:text-black/60"
            }`}
          >{t}</button>
        ))}
      </div>

      {/* ══════════ 概要タブ ══════════ */}
      {tab === "概要" && (
        <div className="space-y-5">
          {/* プラン別棒グラフ */}
          <div className="bg-white border border-black/8 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-black/60 mb-5">プラン別ユーザー数と収益</h3>
            <div className="space-y-4">
              {plans.map((plan: any) => {
                const subs = Number(plan.subscribers);
                const rev  = Number(plan.revenue);
                const maxSubs = Math.max(...plans.map((p: any) => Number(p.subscribers)), 1);
                return (
                  <div key={plan.id}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-medium text-black">{plan.name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-black/40">{subs} 名</span>
                        <span className="text-sm font-semibold text-black w-24 text-right">{fmt(rev)}/月</span>
                      </div>
                    </div>
                    <div className="h-2 bg-black/6 rounded-full overflow-hidden">
                      <div className="h-full bg-black rounded-full transition-all duration-500"
                        style={{ width: `${(subs / maxSubs) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-black/6 flex items-center justify-between">
              <span className="text-sm text-black/40">月間合計</span>
              <span className="text-xl font-bold text-black">{fmt(mrr)}</span>
            </div>
          </div>

          {/* クレジット消費トレンド */}
          {creditActivity.length > 0 && (
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-black/60 mb-4">クレジット消費トレンド（30日間）</h3>
              <div className="h-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={creditActivity} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gu" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#000" stopOpacity={0.12} />
                        <stop offset="95%" stopColor="#000" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" stroke="rgba(0,0,0,0.12)" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(0,0,0,0.12)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 12, fontSize: 12 }}
                      formatter={(v: any) => [v, '消費CR']} />
                    <Area type="monotone" dataKey="used" stroke="#000" strokeWidth={2} fill="url(#gu)" dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {mrr === 0 && (
            <div className="bg-black/3 border border-dashed border-black/10 rounded-2xl p-10 text-center">
              <TrendingUp className="w-8 h-8 text-black/15 mx-auto mb-3" />
              <p className="text-sm text-black/40 font-medium">まだ収益データがありません</p>
              <p className="text-xs text-black/25 mt-1">ユーザーがプランに加入すると表示されます</p>
            </div>
          )}
        </div>
      )}

      {/* ══════════ シミュレータータブ ══════════ */}
      {tab === "シミュレーター" && (
        <div className="space-y-5">
          {/* 設定エリア */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* ユーザー数 */}
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-black mb-4">ユーザー数を設定</h3>
              <div className="space-y-5">
                {PLAN_DEFS.map(p => (
                  <div key={p.key}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm text-black/70">{p.name}</span>
                      <div className="flex items-center gap-1">
                        <input type="number" min={0} max={5000}
                          value={users[p.key]}
                          onChange={e => setUsers(prev => ({ ...prev, [p.key]: Math.max(0, parseInt(e.target.value)||0) }))}
                          className="w-14 text-right text-sm font-semibold border border-black/12 rounded-lg px-2 py-0.5 focus:outline-none focus:border-black/30 bg-black/2" />
                        <span className="text-xs text-black/30">名</span>
                      </div>
                    </div>
                    <input type="range" min={0}
                      max={p.key==="free"?2000:p.key==="starter"?500:p.key==="pro"?200:50}
                      value={users[p.key]}
                      onChange={e => setUsers(prev => ({ ...prev, [p.key]: parseInt(e.target.value) }))}
                      className="w-full accent-black h-1.5 cursor-pointer rounded-full" />
                    <div className="text-[11px] text-black/25 mt-1">
                      {p.price > 0 ? `月額 ${fmt(p.price)} × ${users[p.key]}名 = ${fmt(p.price * users[p.key])}` : `無料（原価のみ）`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* プラットフォーム比率 */}
            <div className="bg-white border border-black/8 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-black mb-4">プラットフォーム比率</h3>
              <div className="space-y-4">
                {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                  const p = PLATFORMS[pk];
                  return (
                    <div key={pk}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="flex items-center gap-2 text-sm text-black/70">
                          <p.Icon className="w-3.5 h-3.5 flex-shrink-0" />
                          {p.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-black/40 bg-black/5 px-2 py-0.5 rounded-full">
                            手数料 {(p.fee * 100).toFixed(2)}%
                          </span>
                          <span className="text-sm font-semibold text-black w-10 text-right">{pSplit[pk]}%</span>
                        </div>
                      </div>
                      <input type="range" min={0} max={100} value={pSplit[pk]}
                        onChange={e => {
                          const val = parseInt(e.target.value);
                          const others = (Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).filter(k => k !== pk);
                          const tot = pSplit[others[0]] + pSplit[others[1]];
                          const remaining = 100 - val;
                          setPSplit(prev => ({
                            ...prev, [pk]: val,
                            [others[0]]: tot > 0 ? Math.round((prev[others[0]] / tot) * remaining) : Math.round(remaining/2),
                            [others[1]]: remaining - (tot > 0 ? Math.round((prev[others[0]] / tot) * remaining) : Math.round(remaining/2)),
                          }));
                        }}
                        className="w-full accent-black h-1.5 cursor-pointer rounded-full" />
                    </div>
                  );
                })}
              </div>

              {/* 比率ビジュアル */}
              <div className="flex h-4 rounded-xl overflow-hidden mt-4 gap-0.5">
                <div className="bg-black transition-all rounded-l-xl" style={{ width: `${pSplit.web}%` }} />
                <div className="bg-gray-400 transition-all" style={{ width: `${pSplit.apple}%` }} />
                <div className="bg-gray-200 transition-all rounded-r-xl" style={{ width: `${pSplit.google}%` }} />
              </div>
              <div className="flex justify-between text-[11px] text-black/40 mt-1.5">
                <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> Web {pSplit.web}%</span>
                <span className="flex items-center gap-1"><SiApple className="w-3 h-3" /> Apple {pSplit.apple}%</span>
                <span className="flex items-center gap-1"><SiGoogle className="w-3 h-3" /> Google {pSplit.google}%</span>
              </div>

              {/* API原価シナリオ */}
              <div className="mt-5">
                <div className="text-xs font-medium text-black/40 uppercase tracking-wider mb-2">API利用シナリオ</div>
                <div className="space-y-1.5">
                  {(Object.entries(COST_SCENARIOS) as [keyof typeof COST_SCENARIOS, any][]).map(([k, s]) => (
                    <label key={k} className={`flex items-center gap-3 p-2.5 rounded-xl border cursor-pointer transition-all ${scenario===k?"border-black bg-black/3":"border-black/8 hover:border-black/20"}`}>
                      <input type="radio" name="sc" checked={scenario===k} onChange={() => setScenario(k)} className="accent-black" />
                      <div className="flex-1">
                        <span className="text-sm font-medium text-black/80">{s.label}</span>
                        <span className="text-xs text-black/35 ml-2">{s.note}</span>
                      </div>
                      <span className="text-xs font-mono font-semibold text-black/60">¥{s.cpCR}/CR</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* モデル別原価参照テーブル */}
              <div className="mt-3">
                <button onClick={() => setShowModelCosts(v => !v)}
                  className="flex items-center gap-2 text-xs text-black/40 hover:text-black/60 transition-colors w-full">
                  {showModelCosts ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  <span>モデル別の実際の¥/CR根拠を{showModelCosts ? "閉じる" : "見る"}</span>
                </button>
                {showModelCosts && (
                  <div className="mt-2 rounded-xl border border-black/8 overflow-hidden text-[11px]">
                    {[
                      { type: "テキスト", color: "bg-black/3", rows: [
                        { name: "GPT-4o Mini",      cr: 1,  yen: 0.07,  note: "最安テキスト" },
                        { name: "Claude 3 Haiku",   cr: 1,  yen: 0.13,  note: "" },
                        { name: "DeepSeek R1",      cr: 3,  yen: 0.05,  note: "最安・推論強い" },
                        { name: "Mistral Large",    cr: 3,  yen: 0.41,  note: "" },
                        { name: "Claude 3.5 Sonnet",cr: 5,  yen: 0.32,  note: "" },
                        { name: "Gemini 1.5 Pro",   cr: 4,  yen: 0.35,  note: "" },
                        { name: "GPT-4o",           cr: 5,  yen: 0.41,  note: "最高性能テキスト" },
                      ]},
                      { type: "画像", color: "bg-blue-50/40", rows: [
                        { name: "FLUX.1 Schnell",   cr: 3,  yen: 0.15,  note: "最安画像" },
                        { name: "Stable Diffusion XL",cr:5, yen: 0.24,  note: "" },
                        { name: "DALL-E 3",         cr: 8,  yen: 0.75,  note: "高コスト注意" },
                        { name: "FLUX.1 Pro",       cr: 10, yen: 0.83,  note: "最高コスト ⚠️" },
                      ]},
                      { type: "動画", color: "bg-purple-50/40", rows: [
                        { name: "Pika 2.0",         cr: 30, yen: 0.15,  note: "1本あたり¥4.5" },
                        { name: "Kling 1.6 Pro",    cr: 40, yen: 0.15,  note: "1本あたり¥6" },
                        { name: "Runway Gen-3",     cr: 50, yen: 0.15,  note: "1本あたり¥7.5" },
                      ]},
                    ].map(group => (
                      <div key={group.type}>
                        <div className={`px-3 py-1.5 font-medium text-black/50 ${group.color}`}>{group.type}</div>
                        {group.rows.map(r => (
                          <div key={r.name} className="flex items-center px-3 py-2 border-t border-black/5 hover:bg-black/2">
                            <span className="flex-1 text-black/70">{r.name}</span>
                            <span className="w-12 text-right font-mono text-black/40">{r.cr} CR</span>
                            <span className={`w-16 text-right font-bold font-mono ${r.yen >= 0.70 ? "text-red-500" : r.yen >= 0.40 ? "text-amber-500" : "text-green-600"}`}>
                              ¥{r.yen.toFixed(2)}/CR
                            </span>
                            {r.note && <span className="w-24 text-right text-black/25 pl-2">{r.note}</span>}
                          </div>
                        ))}
                      </div>
                    ))}
                    <div className="px-3 py-2 bg-black/3 border-t border-black/8 text-black/40">
                      ※テキストは1500入力+400出力トークン想定・¥150/USD換算
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium text-black/40 uppercase tracking-wider mb-1.5">インフラ固定費</div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-black/40">¥</span>
                  <input type="number" value={infra} onChange={e => setInfra(Math.max(0, parseInt(e.target.value)||0))}
                    className="flex-1 border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40" />
                  <span className="text-sm text-black/30">/月</span>
                </div>
              </div>
            </div>

            {/* 結果サマリー */}
            <div className="flex flex-col gap-3">
              <div className="bg-black rounded-2xl p-5 text-white flex-1">
                <div className="text-xs opacity-50 uppercase tracking-wider mb-2">月間売上 (MRR)</div>
                <div className="text-4xl font-bold mb-1">{fmt(totalGross)}</div>
                <div className="text-xs opacity-40">年間 {fmt(totalGross * 12)}</div>
                <div className="mt-4 pt-4 border-t border-white/15 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="opacity-50">P/F手数料</span>
                    <span className="font-medium">－ {fmt(totalFees)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="opacity-50">API原価</span>
                    <span className="font-medium">－ {fmt(totalApiCost)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-2 border-t border-white/15">
                    <span className="opacity-70 font-medium">粗利益</span>
                    <span className="font-bold">{fmt(totalProfit)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-black/8 rounded-2xl p-4">
                  <div className="text-[11px] text-black/35 uppercase tracking-wider mb-1">粗利率</div>
                  <div className={`text-2xl font-bold ${margin >= 60 ? "text-green-600" : margin >= 40 ? "text-amber-500" : "text-red-500"}`}>
                    {pct(margin)}
                  </div>
                </div>
                <div className="bg-white border border-black/8 rounded-2xl p-4">
                  <div className="text-[11px] text-black/35 uppercase tracking-wider mb-1">純利益</div>
                  <div className={`text-2xl font-bold ${netProfit >= 0 ? "text-black" : "text-red-500"}`}>
                    {fmt(netProfit)}
                  </div>
                </div>
                <div className="bg-white border border-black/8 rounded-2xl p-4">
                  <div className="text-[11px] text-black/35 uppercase tracking-wider mb-1">総ユーザー</div>
                  <div className="text-2xl font-bold text-black">{totalUsers.toLocaleString()}</div>
                </div>
                <div className="bg-white border border-black/8 rounded-2xl p-4">
                  <div className="text-[11px] text-black/35 uppercase tracking-wider mb-1">ARPU</div>
                  <div className="text-2xl font-bold text-black">
                    {totalUsers > 0 ? fmt(totalGross / totalUsers) : "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* プラン別カード一覧 */}
          <div>
            <h3 className="text-sm font-semibold text-black/50 mb-3">プラン別の内訳</h3>
            <div className="space-y-2">
              {simRows.filter(r => r.price > 0 || r.u > 0).map(r => (
                <div key={r.slug} className="bg-white border border-black/8 rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenPlan(openPlan === r.slug ? null : r.slug)}
                    className="w-full p-4 flex items-center gap-4 hover:bg-black/2 transition-colors"
                  >
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-black">{r.name}</span>
                        <span className="text-xs text-black/30">{r.u}名 × {r.price > 0 ? fmt(r.price) : "無料"}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-xs text-black/30">売上</div>
                        <div className="text-sm font-semibold text-black">{fmt(r.gross)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-black/30">粗利</div>
                        <div className="text-sm font-semibold text-black">{fmt(r.profit)}</div>
                      </div>
                      {r.price > 0 && (
                        <div className={`px-2.5 py-1 rounded-full text-xs font-bold border ${marginStyle(r.margin)}`}>
                          {pct(r.margin)}
                        </div>
                      )}
                      {openPlan === r.slug ? <ChevronUp className="w-4 h-4 text-black/30" /> : <ChevronDown className="w-4 h-4 text-black/30" />}
                    </div>
                  </button>

                  {openPlan === r.slug && (
                    <div className="border-t border-black/6 p-4 bg-black/2">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                        {[
                          { label: "総売上", value: fmt(r.gross), note: `${r.u}名分` },
                          { label: "Apple手数料", value: `－ ${fmt(r.appleFee)}`, note: `${(PLATFORMS.apple.fee*100).toFixed(0)}% × ${pSplit.apple}%分` },
                          { label: "Google手数料", value: `－ ${fmt(r.googleFee)}`, note: `${(PLATFORMS.google.fee*100).toFixed(0)}% × ${pSplit.google}%分` },
                          { label: "Web手数料", value: `－ ${fmt(r.webFee)}`, note: `${(PLATFORMS.web.fee*100).toFixed(2)}% × ${pSplit.web}%分` },
                          { label: "API原価", value: `－ ${fmt(r.apiCost)}`, note: `${r.credits.toLocaleString()}CR × ¥${cpCR}` },
                          { label: "粗利益", value: fmt(r.profit), note: `粗利率 ${r.price>0?pct(r.margin):"—"}` },
                        ].map((item, i) => (
                          <div key={i} className="bg-white rounded-xl p-3 border border-black/6">
                            <div className="text-xs text-black/40 mb-0.5">{item.label}</div>
                            <div className="text-sm font-semibold text-black">{item.value}</div>
                            <div className="text-[11px] text-black/30">{item.note}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* キャッシュフローチャート */}
          <div className="bg-white border border-black/8 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-semibold text-black">12ヶ月キャッシュフロー予測</h3>
              <span className="text-xs text-black/35 bg-black/5 px-2 py-0.5 rounded-full">月+8%成長想定</span>
            </div>
            <p className="text-xs text-black/35 mb-5">現在の設定をベースに月8%のユーザー成長を仮定</p>

            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={cfCumData} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="rgba(0,0,0,0.12)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="rgba(0,0,0,0.12)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `¥${(v/1000).toFixed(0)}k`} />
                  <Tooltip contentStyle={{ background: '#fff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 12, fontSize: 11 }}
                    formatter={(v: any, name: string) => [fmt(v), name==="gross"?"売上":name==="fees"?"P/F手数料":name==="api"?"API原価":name==="net"?"純利益":"累積利益"]} />
                  <Legend formatter={(v: string) => ({ gross:"売上", fees:"P/F手数料", api:"API原価", net:"純利益" }[v] || v)} />
                  <Bar dataKey="gross" fill="#e5e7eb" radius={[3,3,0,0]} />
                  <Bar dataKey="fees"  fill="#9ca3af" radius={[3,3,0,0]} />
                  <Bar dataKey="api"   fill="#fcd34d" radius={[3,3,0,0]} />
                  <Line type="monotone" dataKey="net" stroke="#000" strokeWidth={2.5} dot={{ fill:"#000", r:3 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { label: "12ヶ月累積収益", value: fmt(cfCumData[11].cum) },
                { label: "12ヶ月累積売上", value: fmt(cfData.reduce((s,r)=>s+r.gross,0)) },
                { label: "12ヶ月P/F手数料", value: fmt(cfData.reduce((s,r)=>s+r.fees,0)) },
              ].map((item, i) => (
                <div key={i} className="bg-black/3 rounded-xl p-3 text-center">
                  <div className="text-[11px] text-black/40 mb-0.5">{item.label}</div>
                  <div className={`text-base font-bold ${i===0&&cfCumData[11].cum<0?"text-red-500":"text-black"}`}>{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════ プラットフォームタブ ══════════ */}
      {tab === "プラットフォーム" && (
        <div className="space-y-5">
          {/* プラットフォーム手数料カード */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
              const p = PLATFORMS[pk];
              const isWeb = pk === "web";
              return (
                <div key={pk} className={`rounded-2xl p-6 ${isWeb ? "bg-black text-white" : "bg-white border border-black/8"}`}>
                  <div className="mb-4">
                    <p.Icon className={`w-8 h-8 ${isWeb ? "text-white" : "text-black/70"}`} />
                  </div>
                  <div className={`text-base font-bold mb-1 ${isWeb ? "text-white" : "text-black"}`}>{p.name}</div>
                  <div className={`text-5xl font-bold mb-3 ${isWeb ? "text-white" : "text-black"}`}>
                    {(p.fee * 100).toFixed(2)}%
                  </div>
                  <div className={`text-sm mb-4 ${isWeb ? "text-white/50" : "text-black/40"}`}>手数料レート</div>

                  {/* ¥4,980プランで比較 */}
                  <div className={`rounded-xl p-3 ${isWeb ? "bg-white/10" : "bg-black/4"}`}>
                    <div className={`text-xs mb-2 ${isWeb ? "text-white/50" : "text-black/40"}`}>プロプラン(¥4,980)の場合</div>
                    <div className="space-y-1">
                      {[
                        { label: "手数料", value: fmt(4980 * p.fee), neg: true },
                        { label: "API原価", value: fmt(5000 * 0.40), neg: true },
                        { label: "あなたの取り分", value: fmt(4980 - 4980 * p.fee - 5000 * 0.40) },
                      ].map((row, i) => (
                        <div key={i} className={`flex justify-between text-sm ${isWeb ? "text-white/80" : "text-black/70"}`}>
                          <span className={isWeb ? "text-white/50" : "text-black/40"}>{row.label}</span>
                          <span className={`font-semibold ${row.neg ? (isWeb ? "text-white/60" : "text-black/50") : (isWeb ? "text-white" : "text-black")}`}>{row.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {!isWeb && (
                    <div className="mt-3 text-xs text-black/40">
                      標準: <strong>30%</strong>　Small Biz・2年目以降: <strong>15%</strong>
                    </div>
                  )}
                  {isWeb && (
                    <div className="mt-3 text-xs text-white/40">
                      Apple/Google比で <strong className="text-white/70">約9倍有利</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* プラン × プラットフォーム比較表 */}
          <div className="bg-white border border-black/8 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-black mb-1">プラン別・プラットフォーム別「あなたの取り分」</h3>
            <p className="text-xs text-black/35 mb-4">API原価シナリオ: {COST_SCENARIOS[scenario].label} (¥{cpCR}/CR)。Apple/Google標準レート <strong className="text-black/50">30%</strong>。Small Biz資格・サブスク2年目以降は15%に軽減。</p>

            {/* 赤字警告サマリー */}
            {(() => {
              const lossCases = PLAN_DEFS.filter(p => p.price > 0).flatMap(plan => {
                const apiCost = plan.credits * cpCR;
                return (Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[])
                  .map(pk => {
                    const fee = plan.price * PLATFORMS[pk].fee;
                    const take = plan.price - fee - apiCost;
                    const minPrice = Math.ceil((apiCost + fee) * 1.1);
                    return take < 0 ? { plan: plan.name, plat: PLATFORMS[pk].name, loss: -take, minPrice } : null;
                  }).filter(Boolean);
              });
              return lossCases.length > 0 ? (
                <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-start gap-3">
                    <span className="text-lg flex-shrink-0 mt-0.5">⚠️</span>
                    <div>
                      <div className="text-sm font-bold text-red-700 mb-1">
                        {lossCases.length}件の赤字が検出されました（{COST_SCENARIOS[scenario].label}シナリオ）
                      </div>
                      <div className="space-y-1">
                        {(lossCases as any[]).map((c, i) => (
                          <div key={i} className="text-xs text-red-600">
                            • <strong>{c.plan}</strong> × {c.plat} : 1件あたり <strong>¥{Math.round(c.loss).toLocaleString()}の損失</strong>。
                            最低価格 <strong>¥{c.minPrice.toLocaleString()}</strong> 以上に値上げが必要です。
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="space-y-4">
              {PLAN_DEFS.filter(p => p.price > 0).map(plan => {
                const apiCost = plan.credits * cpCR;
                return (
                  <div key={plan.slug}>
                    <div className="flex items-center gap-3 mb-3 flex-wrap">
                      <span className="font-semibold text-black">{plan.name}</span>
                      <span className="text-sm text-black/40">月額 {fmt(plan.price)}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-black/50 bg-black/5 px-2 py-0.5 rounded-full">
                        <Zap className="w-3 h-3" />
                        {plan.credits.toLocaleString()} CR/月
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                        const plat = PLATFORMS[pk];
                        const fee = plan.price * plat.fee;
                        const take = plan.price - fee - apiCost;
                        const margin = (take / plan.price) * 100;
                        const isNegative = take < 0;
                        return (
                          <div key={pk} className={`rounded-xl p-4 border ${isNegative ? "border-red-200 bg-red-50/40" : "border-black/8"}`}>
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <plat.Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isNegative ? "text-red-400" : "text-black/50"}`} />
                                <span className={`text-xs font-medium ${isNegative ? "text-red-500" : "text-black/60"}`}>{plat.name}</span>
                              </div>
                              {isNegative && <span className="text-[10px] font-bold text-red-600 bg-red-100 px-1.5 py-0.5 rounded-full">赤字</span>}
                            </div>
                            {/* Flow visual */}
                            <div className="space-y-1 text-xs mb-3">
                              <div className="flex justify-between text-black/50">
                                <span>定価</span><span className="font-medium text-black">{fmt(plan.price)}</span>
                              </div>
                              <div className="flex justify-between text-black/40">
                                <span>P/F手数料</span><span>－ {fmt(fee)}</span>
                              </div>
                              <div className={`flex justify-between ${isNegative ? "text-red-500 font-medium" : "text-black/40"}`}>
                                <span>API原価</span><span>－ {fmt(apiCost)}</span>
                              </div>
                              <div className={`h-px my-1 ${isNegative ? "bg-red-200" : "bg-black/8"}`} />
                              <div className={`flex justify-between font-semibold ${isNegative ? "text-red-600" : "text-black"}`}>
                                <span>手取り</span>
                                <span>{isNegative ? `－ ${fmt(-take)}` : fmt(take)}</span>
                              </div>
                            </div>
                            <div className={`text-center py-1.5 rounded-lg text-sm font-bold border ${isNegative ? "bg-red-100 text-red-700 border-red-200" : marginStyle(margin)}`}>
                              {isNegative ? `▼ ${pct(margin)}` : pct(margin)}
                            </div>
                            {isNegative && (
                              <div className="mt-2 text-[11px] text-red-500 text-center">
                                最低価格: {fmt(Math.ceil((fee + apiCost) * 1.1))}〜
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* クレジットパッケージ比較 */}
          <div className="bg-white border border-black/8 rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-black mb-1">クレジットパッケージの手取り額</h3>
            <p className="text-xs text-black/35 mb-4">プラットフォーム手数料後の実収益比較</p>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-black/8">
                    <th className="text-left text-xs font-medium text-black/35 pb-3 pr-4">パッケージ</th>
                    <th className="text-right text-xs font-medium text-black/35 pb-3 pr-4">定価</th>
                    {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                      const Ic = PLATFORMS[pk].Icon;
                      return (
                        <th key={pk} className="text-right text-xs font-medium text-black/35 pb-3 px-3">
                          <span className="inline-flex items-center justify-end gap-1">
                            <Ic className="w-3 h-3" /> 手取り
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/4">
                  {CREDIT_PACKAGES.map(pkg => {
                    const apiCost = pkg.credits * cpCR;
                    return (
                      <tr key={pkg.credits}>
                        <td className="py-3 pr-4 font-medium text-black text-sm">{pkg.credits.toLocaleString()} CR</td>
                        <td className="py-3 pr-4 text-right font-mono text-sm text-black">{fmt(pkg.amountYen)}</td>
                        {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                          const fee = pkg.amountYen * PLATFORMS[pk].fee;
                          const take = pkg.amountYen - fee - apiCost;
                          const m = (take / pkg.amountYen) * 100;
                          return (
                            <td key={pk} className="py-3 px-3 text-right">
                              <div className="text-sm font-semibold text-black">{fmt(take)}</div>
                              <div className={`text-[11px] font-medium ${marginStyle(m).split(" ")[0]}`}>{pct(m)}</div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 推奨事項 */}
          <div className="space-y-3">
            {[
              { icon: "🌐", color: "black", title: "Web決済を最大化する（最重要）",
                body: "WebユーザーはApple/Google手数料が一切なし。3.25%のみ。Webの比率を45%→70%に上げるだけでプラットフォーム手数料が約30%減ります。Web版のUI・UXを磨き、WebからのSNS流入を最大化してください。" },
              { icon: "⚠️", color: "amber", title: "プロプランはApple/Google展開で値上げ必須",
                body: "Apple/Google 30%手数料 + API原価¥2,000 = ¥3,350コスト。¥4,500では粗利25.6%のみ。Apple/Google展開するなら¥7,000〜¥8,000が安全圏。Webのみなら現状¥4,500でも十分。" },
              { icon: "💡", color: "blue", title: "サブスク継続率を上げると手数料が半減",
                body: "Apple・Google ともにサブスク2年目以降は30%→15%に軽減されます。また年収$1M（約1.5億円）未満はSmall Business Programで最初から15%適用可能。ユーザー継続率を高めることが最も効率的な手数料削減策です。" },
            ].map((item, i) => (
              <div key={i} className={`flex gap-4 p-5 rounded-2xl border ${
                item.color==="black" ? "bg-black text-white border-black" :
                item.color==="amber" ? "bg-amber-50 border-amber-100" : "bg-blue-50 border-blue-100"
              }`}>
                <span className="text-2xl flex-shrink-0">{item.icon}</span>
                <div>
                  <div className={`font-semibold mb-1 ${item.color==="black" ? "text-white" : "text-black"}`}>{item.title}</div>
                  <p className={`text-sm leading-relaxed ${item.color==="black" ? "text-white/60" : "text-black/55"}`}>{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══════════ 資金繰りタブ ══════════ */}
      {tab === "資金繰り" && (() => {
        // ── モード切り替え ────────────────────────────────────────────────────
        const useActual = cashMode === "実績";
        const baseGross = useActual ? mrr : simRows.reduce((s, r) => s + r.gross, 0);
        const baseApi   = useActual ? (creditsUsed * cpCR) : simRows.reduce((s, r) => s + r.apiCost, 0);

        const webRevenue    = baseGross * (pSplit.web    / 100);
        const appleRevenue  = baseGross * (pSplit.apple  / 100);
        const googleRevenue = baseGross * (pSplit.google / 100);

        const webFeeTotal    = webRevenue    * PLATFORMS.web.fee;
        const appleFeeTotal  = appleRevenue  * PLATFORMS.apple.fee;
        const googleFeeTotal = googleRevenue * PLATFORMS.google.fee;

        const webNet    = webRevenue    - webFeeTotal;
        const appleNet  = appleRevenue  - appleFeeTotal;
        const googleNet = googleRevenue - googleFeeTotal;

        // 運転資金：API先払い分のうちApple/Googleから回収されるまで待つ金額
        const apiForApple  = baseApi * (pSplit.apple  / 100);
        const apiForGoogle = baseApi * (pSplit.google / 100);
        const workingCapital = apiForApple * (PAYOUT_DAYS.apple / 30) + apiForGoogle * (PAYOUT_DAYS.google / 30);

        // 常時滞留している売掛金（Apple/Google未入金分）
        const outstanding = appleNet + googleNet;

        // ── モデル計算 ──────────────────────────────────────────────────────────
        const costInputYen  = (mc.inputPer1M  / 1_000_000) * mc.avgInputTok  * mc.fxRate;
        const costOutputYen = (mc.outputPer1M / 1_000_000) * mc.avgOutputTok * mc.fxRate;
        const totalCostYen  = costInputYen + costOutputYen;
        const revenueNeeded = mc.marginPct < 100 ? totalCostYen / (1 - mc.marginPct / 100) : totalCostYen * 3;
        const effectiveCrValues = [
          { label: "スターター (¥0.99/CR)",     val: 0.99 },
          { label: "プロ (¥0.91/CR)",           val: 0.91 },
          { label: "エンタープライズ (¥0.79/CR)", val: 0.79 },
        ];

        return (
          <div className="space-y-5">

            {/* ── モード切り替えトグル ── */}
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-black/5 rounded-xl p-1 gap-1">
                {(["実績", "シミュレーション"] as const).map(m => (
                  <button key={m} onClick={() => setCashMode(m)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      cashMode === m ? "bg-black text-white shadow-sm" : "text-black/40 hover:text-black/70"
                    }`}>
                    {m}
                  </button>
                ))}
              </div>
              {useActual ? (
                <span className="text-xs text-black/40">DBの実データを使用 — MRR {fmt(mrr)} / 消費 {creditsUsed.toLocaleString()} CR</span>
              ) : (
                <span className="text-xs text-black/40">シミュレーター設定の数値を使用</span>
              )}
            </div>

            {useActual && mrr === 0 && (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
                <span className="text-lg mt-0.5">⚠️</span>
                <div>
                  <div className="text-sm font-semibold text-amber-700">実績データがまだありません</div>
                  <div className="text-xs text-amber-600 mt-0.5">現在のMRRは¥0です。シミュレーションモードに切り替えると予測値で確認できます。</div>
                </div>
              </div>
            )}

            {/* ── 1. 入金タイミング ── */}
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-black mb-1">入金タイミング比較</h3>
              <p className="text-xs text-black/35 mb-5">API原価は毎月先払い。プラットフォームによって回収タイミングが大きく異なります。</p>
              <div className="grid grid-cols-3 gap-4 mb-6">
                {([
                  { pk: "web"    as const, days: 2,  color: "bg-black text-white",         note: "ほぼ即日",         icon: <Globe className="w-5 h-5" /> },
                  { pk: "google" as const, days: 30, color: "bg-black/10 text-black",       note: "翌月15日払い",     icon: <SiGoogle className="w-5 h-5" /> },
                  { pk: "apple"  as const, days: 45, color: "bg-black/5 text-black",        note: "翌々月1日払い",    icon: <SiApple className="w-5 h-5" /> },
                ]).map(item => (
                  <div key={item.pk} className={`rounded-2xl p-5 ${item.color}`}>
                    <div className="mb-3">{item.icon}</div>
                    <div className="text-xs font-medium opacity-60 mb-1">{PLATFORMS[item.pk].name}</div>
                    <div className="text-4xl font-bold mb-1">+{item.days}<span className="text-lg font-normal opacity-60">日</span></div>
                    <div className="text-xs opacity-50">{item.note}</div>
                  </div>
                ))}
              </div>

              {/* タイムライン */}
              <div className="relative">
                <div className="text-xs font-medium text-black/35 uppercase tracking-wider mb-3">今月1日にユーザーが利用した場合</div>
                <div className="relative h-12">
                  <div className="absolute inset-y-0 w-full flex items-center">
                    <div className="h-0.5 w-full bg-black/8 rounded-full" />
                  </div>
                  {([
                    { label: "API支払い", day: 0,  color: "bg-black text-white",    bold: true  },
                    { label: "Web入金",   day: 2,  color: "bg-black text-white",    bold: false },
                    { label: "Google入金",day: 30, color: "bg-gray-400 text-white", bold: false },
                    { label: "Apple入金", day: 45, color: "bg-gray-300 text-black", bold: false },
                  ]).map((ev, i) => {
                    const left = (ev.day / 50) * 100;
                    return (
                      <div key={i} className="absolute top-1/2 -translate-y-1/2" style={{ left: `${left}%` }}>
                        <div className={`flex flex-col items-center gap-1`}>
                          <div className={`w-3 h-3 rounded-full border-2 border-white shadow-sm ${ev.bold ? "bg-black w-4 h-4" : "bg-gray-400"}`} />
                          <div className={`text-[10px] whitespace-nowrap px-1.5 py-0.5 rounded-full ${ev.color} ${ev.bold ? "font-bold" : "font-medium"}`}>
                            {ev.day > 0 && `${ev.day}日後 `}{ev.label}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                    <div className="text-xs text-red-500 font-medium mb-1">今月の先払い支出（API原価）</div>
                    <div className="text-2xl font-bold text-red-600">{fmt(baseApi)}</div>
                    <div className="text-xs text-red-400 mt-0.5">OpenRouter / 月初に発生</div>
                  </div>
                  <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                    <div className="text-xs text-green-600 font-medium mb-1">今月すぐ入金（Web分）</div>
                    <div className="text-2xl font-bold text-green-700">{fmt(webNet)}</div>
                    <div className="text-xs text-green-500 mt-0.5">Square / T+2日</div>
                  </div>
                  <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                    <div className="text-xs text-amber-600 font-medium mb-1">30日後に入金（Google分）</div>
                    <div className="text-2xl font-bold text-amber-700">{fmt(googleNet)}</div>
                    <div className="text-xs text-amber-500 mt-0.5">Google Play / 翌月15日</div>
                  </div>
                  <div className="bg-orange-50 border border-orange-100 rounded-xl p-4">
                    <div className="text-xs text-orange-600 font-medium mb-1">45日後に入金（Apple分）</div>
                    <div className="text-2xl font-bold text-orange-700">{fmt(appleNet)}</div>
                    <div className="text-xs text-orange-500 mt-0.5">App Store / 翌々月1日</div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── 2. 運転資金 ── */}
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-black mb-1">必要運転資金（{useActual ? "実績ベース" : "シミュレーター設定ベース"}）</h3>
              <p className="text-xs text-black/35 mb-5">
                Apple/Google分のAPI原価は先払いだが、入金は30〜45日後。この間の資金ギャップが「必要運転資金」です。
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                <div className="md:col-span-2 bg-black rounded-2xl p-5 text-white">
                  <div className="text-xs opacity-50 uppercase tracking-wider mb-2">月1サイクルで必要な運転資金</div>
                  <div className="text-4xl font-bold mb-1">{fmt(workingCapital)}</div>
                  <div className="text-xs opacity-40 mb-4">
                    = Apple向けAPI ({fmt(apiForApple)}) × 1.5ヶ月 ＋ Google向けAPI ({fmt(apiForGoogle)}) × 1ヶ月
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/15">
                    <div>
                      <div className="text-xs opacity-40">常時滞留している売掛金</div>
                      <div className="text-lg font-semibold mt-0.5">{fmt(outstanding)}</div>
                      <div className="text-[11px] opacity-30">Apple+Google未入金分（常時）</div>
                    </div>
                    <div>
                      <div className="text-xs opacity-40">Webで即日回収できる収益</div>
                      <div className="text-lg font-semibold mt-0.5">{fmt(webNet)}</div>
                      <div className="text-[11px] opacity-30">Square T+2日分</div>
                    </div>
                  </div>
                </div>
                <div className="bg-black/3 rounded-2xl p-5 flex flex-col justify-center gap-3">
                  <div className="text-xs font-medium text-black/50 mb-2">資金ショートリスク</div>
                  {webNet >= baseApi ? (
                    <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-3">
                      <span className="text-xl mt-0.5">✅</span>
                      <div>
                        <div className="text-sm font-semibold text-green-700">Web収益だけでAPI原価をカバー</div>
                        <div className="text-xs text-green-600 mt-0.5">Webユーザーの収益（{fmt(webNet)}）がAPI総原価（{fmt(baseApi)}）を上回っています</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <span className="text-xl mt-0.5">⚠️</span>
                      <div>
                        <div className="text-sm font-semibold text-amber-700">月初に {fmt(baseApi - webNet)} の資金が必要</div>
                        <div className="text-xs text-amber-600 mt-0.5">Apple/Google入金前にAPI費用を立て替える必要があります。Webユーザー比率を上げると解消します。</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── 3. 赤字ゼロの仕組み ── */}
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-black mb-1">赤字ゼロの仕組み</h3>
              <p className="text-xs text-black/35 mb-5">
                クレジット制限により、ユーザーがいくら使っても<strong>月額料金以上のAPI原価は発生しません。</strong>
                下表は最悪シナリオ（¥0.70/CR）でも必ず利益が出ることを確認します。
              </p>
              <div className="space-y-3">
                {PLAN_DEFS.filter(p => p.price > 0).map(plan => {
                  const worstCost  = plan.credits * 0.70;
                  const realistCost= plan.credits * 0.40;
                  const bestCost   = plan.credits * 0.12;
                  const safe       = plan.price > worstCost;
                  const worstMargin= ((plan.price - worstCost) / plan.price) * 100;
                  return (
                    <div key={plan.slug} className={`border rounded-2xl p-5 ${safe ? "border-green-200 bg-green-50/30" : "border-red-200 bg-red-50/30"}`}>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-black">{plan.name}</span>
                          <span className="text-sm text-black/40">月額 {fmt(plan.price)} / {plan.credits.toLocaleString()} CR上限</span>
                        </div>
                        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold border ${safe ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}`}>
                          {safe ? "✅ 赤字なし" : "❌ 要見直し"}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: "楽観 (¥0.12/CR)", cost: bestCost,   margin: ((plan.price - bestCost)   / plan.price) * 100 },
                          { label: "現実 (¥0.40/CR)", cost: realistCost,margin: ((plan.price - realistCost) / plan.price) * 100 },
                          { label: "最悪 (¥0.70/CR)", cost: worstCost,  margin: worstMargin },
                        ].map((sc, i) => (
                          <div key={i} className="bg-white rounded-xl p-3 border border-black/6">
                            <div className="text-xs text-black/40 mb-1">{sc.label}</div>
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-xs text-black/30">API原価</div>
                                <div className="text-sm font-semibold text-black">{fmt(sc.cost)}</div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs text-black/30">粗利</div>
                                <div className={`text-sm font-bold ${marginStyle(sc.margin).split(" ")[0]}`}>{pct(sc.margin)}</div>
                              </div>
                            </div>
                            <div className="mt-2 h-1.5 bg-black/8 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full ${sc.margin > 60 ? "bg-green-500" : sc.margin > 40 ? "bg-amber-400" : sc.margin > 20 ? "bg-orange-400" : "bg-red-500"}`}
                                style={{ width: `${Math.max(0, sc.margin)}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex gap-3 p-4 bg-black rounded-xl text-white">
                <span className="text-xl flex-shrink-0">🔒</span>
                <p className="text-sm leading-relaxed text-white/70">
                  ユーザーはプランのクレジット上限を超えて使えません。例えばProユーザーは5,000CRまで。
                  最悪シナリオ（¥0.70/CR）でもAPI原価は<strong className="text-white">¥3,500</strong>止まりで、
                  月額¥4,500より<strong className="text-white">必ず低く</strong>なります。
                  これがクレジット制のキャップ機能です。
                </p>
              </div>
            </div>

            {/* ── 4. モデル価格設定ツール ── */}
            <div className="bg-white border border-black/8 rounded-2xl p-6">
              <h3 className="text-sm font-semibold text-black mb-1">新規モデルのクレジット単価設定ツール</h3>
              <p className="text-xs text-black/35 mb-5">
                モデルのAPIコストから「1リクエストあたりに何CRを消費させるべきか」を自動計算します。
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 入力 */}
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-black/50 uppercase tracking-wider">モデル名</label>
                    <input className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-black/40"
                      value={mc.name} onChange={e => setMc(p => ({ ...p, name: e.target.value }))} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">入力 ($/1M tokens)</label>
                      <input type="number" step="0.01" min="0"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.inputPer1M} onChange={e => setMc(p => ({ ...p, inputPer1M: parseFloat(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">出力 ($/1M tokens)</label>
                      <input type="number" step="0.01" min="0"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.outputPer1M} onChange={e => setMc(p => ({ ...p, outputPer1M: parseFloat(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">平均入力トークン</label>
                      <input type="number" step="100" min="0"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.avgInputTok} onChange={e => setMc(p => ({ ...p, avgInputTok: parseInt(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">平均出力トークン</label>
                      <input type="number" step="100" min="0"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.avgOutputTok} onChange={e => setMc(p => ({ ...p, avgOutputTok: parseInt(e.target.value) || 0 }))} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">為替レート (¥/USD)</label>
                      <input type="number" step="1" min="100"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.fxRate} onChange={e => setMc(p => ({ ...p, fxRate: parseInt(e.target.value) || 150 }))} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-black/50 uppercase tracking-wider">目標粗利率 (%)</label>
                      <input type="number" step="5" min="10" max="95"
                        className="mt-1.5 w-full border border-black/12 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:border-black/40"
                        value={mc.marginPct} onChange={e => setMc(p => ({ ...p, marginPct: parseInt(e.target.value) || 60 }))} />
                    </div>
                  </div>

                  {/* コスト内訳 */}
                  <div className="bg-black/3 rounded-xl p-4 space-y-2 text-sm">
                    <div className="flex justify-between text-black/50">
                      <span>入力コスト</span>
                      <span className="font-mono">${(mc.inputPer1M / 1_000_000 * mc.avgInputTok).toFixed(5)} → <strong className="text-black">¥{costInputYen.toFixed(3)}</strong></span>
                    </div>
                    <div className="flex justify-between text-black/50">
                      <span>出力コスト</span>
                      <span className="font-mono">${(mc.outputPer1M / 1_000_000 * mc.avgOutputTok).toFixed(5)} → <strong className="text-black">¥{costOutputYen.toFixed(3)}</strong></span>
                    </div>
                    <div className="h-px bg-black/8" />
                    <div className="flex justify-between font-semibold">
                      <span className="text-black">1リクエストあたりAPI原価</span>
                      <span className="text-black font-bold font-mono">¥{totalCostYen.toFixed(3)}</span>
                    </div>
                  </div>
                </div>

                {/* 結果 */}
                <div className="space-y-4">
                  <div className="bg-black rounded-2xl p-5 text-white">
                    <div className="text-xs opacity-50 uppercase tracking-wider mb-2">{mc.name} — 推奨クレジット設定</div>
                    <div className="text-xs opacity-40 mb-4">目標粗利率 {mc.marginPct}% を達成するには</div>
                    <div className="space-y-3">
                      {effectiveCrValues.map(cv => {
                        const minCr    = Math.ceil(totalCostYen / cv.val);
                        const recCr    = Math.ceil(revenueNeeded / cv.val);
                        const margin   = cv.val > 0 ? ((recCr * cv.val - totalCostYen) / (recCr * cv.val)) * 100 : 0;
                        return (
                          <div key={cv.label} className="bg-white/10 rounded-xl p-3">
                            <div className="text-xs opacity-60 mb-1">{cv.label}</div>
                            <div className="flex items-end gap-3">
                              <div>
                                <div className="text-[11px] opacity-40">最低（損益分岐）</div>
                                <div className="text-lg font-bold">{minCr} CR</div>
                              </div>
                              <div className="text-white/30 text-lg pb-0.5">→</div>
                              <div>
                                <div className="text-[11px] opacity-40">推奨（{mc.marginPct}%利益）</div>
                                <div className="text-2xl font-bold">{recCr} CR</div>
                              </div>
                              <div className={`ml-auto text-sm font-bold px-2 py-1 rounded-lg ${margin >= 60 ? "bg-green-500/30 text-green-300" : margin >= 40 ? "bg-amber-500/30 text-amber-300" : "bg-red-500/30 text-red-300"}`}>
                                {pct(margin)}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-black/3 rounded-2xl p-4">
                    <div className="text-xs font-medium text-black/50 mb-3">よく使われるモデルのAPI単価（参考）</div>
                    <div className="space-y-2">
                      {[
                        { name: "GPT-4o",            input: 5.00,  output: 15.00 },
                        { name: "GPT-4o mini",        input: 0.15,  output: 0.60  },
                        { name: "Claude 3.5 Sonnet",  input: 3.00,  output: 15.00 },
                        { name: "Claude 3 Haiku",     input: 0.25,  output: 1.25  },
                        { name: "Gemini 1.5 Flash",   input: 0.075, output: 0.30  },
                        { name: "Llama 3.1 70B",      input: 0.52,  output: 0.75  },
                      ].map(m => (
                        <button key={m.name}
                          onClick={() => setMc(p => ({ ...p, name: m.name, inputPer1M: m.input, outputPer1M: m.output }))}
                          className="w-full flex items-center justify-between text-xs p-2 rounded-lg hover:bg-black/8 transition-colors text-left"
                        >
                          <span className="font-medium text-black/70">{m.name}</span>
                          <span className="font-mono text-black/40">${m.input}/${m.output} per 1M</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        );
      })()}
    </AdminLayout>
  );
}
