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
  { slug: "starter",    name: "スターター",       price: 1500,  credits: 1000,  key: "starter"    as const },
  { slug: "pro",        name: "プロ",             price: 4500,  credits: 5000,  key: "pro"        as const },
  { slug: "enterprise", name: "エンタープライズ", price: 15000, credits: 20000, key: "enterprise" as const },
];

const CREDIT_PACKAGES = [
  { credits: 100,  amountYen: 500   },
  { credits: 300,  amountYen: 1200  },
  { credits: 700,  amountYen: 2500  },
  { credits: 1500, amountYen: 4800  },
  { credits: 3500, amountYen: 9800  },
];

const PLATFORMS = {
  web:    { name: "Web (Square)", Icon: Globe,    fee: 0.0325, color: "#000",    bg: "bg-black",    light: "bg-black/8",   text: "text-black"   },
  apple:  { name: "App Store",    Icon: SiApple,  fee: 0.15,   color: "#6b7280", bg: "bg-gray-500", light: "bg-gray-100",  text: "text-gray-600" },
  google: { name: "Google Play",  Icon: SiGoogle, fee: 0.15,   color: "#9ca3af", bg: "bg-gray-400", light: "bg-gray-50",   text: "text-gray-500" },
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

const TABS = ["概要", "シミュレーター", "プラットフォーム"] as const;
type Tab = typeof TABS[number];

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

  if (loading) return <AdminLayout><div className="text-black/25 text-sm py-20 text-center">読み込み中...</div></AdminLayout>;

  const mrr: number = data?.mrr ?? 0;
  const activeSubs: number = data?.activeSubscriptions ?? 0;
  const creditsUsed: number = data?.totalCreditsUsed ?? 0;
  const plans: any[] = data?.plans ?? [];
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

                  {/* ¥4,500プランで比較 */}
                  <div className={`rounded-xl p-3 ${isWeb ? "bg-white/10" : "bg-black/4"}`}>
                    <div className={`text-xs mb-2 ${isWeb ? "text-white/50" : "text-black/40"}`}>プロプラン(¥4,500)の場合</div>
                    <div className="space-y-1">
                      {[
                        { label: "手数料", value: fmt(4500 * p.fee), neg: true },
                        { label: "API原価", value: fmt(5000 * 0.40), neg: true },
                        { label: "あなたの取り分", value: fmt(4500 - 4500 * p.fee - 5000 * 0.40) },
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
                      Small Biz・2年目以降サブスク: <strong>15%</strong>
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
            <p className="text-xs text-black/35 mb-5">API原価シナリオ: {COST_SCENARIOS[scenario].label} (¥{cpCR}/CR)。Small Biz・サブスク2年目 (15%適用)</p>

            <div className="space-y-4">
              {PLAN_DEFS.filter(p => p.price > 0).map(plan => {
                const apiCost = plan.credits * cpCR;
                return (
                  <div key={plan.slug}>
                    <div className="flex items-center gap-3 mb-3">
                      <span className="font-semibold text-black">{plan.name}</span>
                      <span className="text-sm text-black/40">月額 {fmt(plan.price)}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {(Object.keys(PLATFORMS) as (keyof typeof PLATFORMS)[]).map(pk => {
                        const plat = PLATFORMS[pk];
                        const fee = plan.price * plat.fee;
                        const take = plan.price - fee - apiCost;
                        const margin = (take / plan.price) * 100;
                        return (
                          <div key={pk} className="border border-black/8 rounded-xl p-4">
                            <div className="flex items-center gap-2 mb-3">
                              <plat.Icon className="w-3.5 h-3.5 text-black/50 flex-shrink-0" />
                              <span className="text-xs font-medium text-black/60">{plat.name}</span>
                            </div>
                            {/* Flow visual */}
                            <div className="space-y-1 text-xs mb-3">
                              <div className="flex justify-between text-black/50">
                                <span>定価</span><span className="font-medium text-black">{fmt(plan.price)}</span>
                              </div>
                              <div className="flex justify-between text-black/40">
                                <span>P/F手数料</span><span>－ {fmt(fee)}</span>
                              </div>
                              <div className="flex justify-between text-black/40">
                                <span>API原価</span><span>－ {fmt(apiCost)}</span>
                              </div>
                              <div className="h-px bg-black/8 my-1" />
                              <div className="flex justify-between text-black font-semibold">
                                <span>手取り</span><span>{fmt(take)}</span>
                              </div>
                            </div>
                            <div className={`text-center py-1.5 rounded-lg text-sm font-bold border ${marginStyle(margin)}`}>
                              {pct(margin)}
                            </div>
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
                body: "Apple/Google 15%手数料 + API原価¥2,000 = ¥2,675コスト。¥4,500では粗利40.6%のみ。Apple/Google展開するなら¥5,800〜¥6,000が安全圏。Webのみなら現状¥4,500でも十分。" },
              { icon: "💡", color: "blue", title: "サブスク継続率を上げると自動で手数料が半減",
                body: "Apple・Google ともにサブスク2年目以降は30%→15%に下がります。ユーザーを1年以上継続させることが、最も効率的な手数料削減策です。" },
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
    </AdminLayout>
  );
}
