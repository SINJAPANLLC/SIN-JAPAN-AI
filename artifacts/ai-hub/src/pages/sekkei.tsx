import { useState, useEffect, useCallback } from "react";
import { AppSidebarLayout } from "@/components/app-sidebar-layout";
import {
  Target, TrendingUp, BarChart2, CheckSquare, FileText, Lightbulb,
  ChevronDown, ChevronRight, Plus, Trash2, Check, GripVertical,
  Flag, Users, BarChart, Compass, DollarSign, Brain, Rocket, RefreshCw
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────────────────────────
type Tab = "思考" | "KGI" | "KPI" | "KTF" | "Todo" | "MEMO";

interface Section {
  id: string;
  num: number;
  title: string;
  subtitle: string;
  placeholder: string;
  icon: React.ReactNode;
}

interface KGIItem { id: string; title: string; value: string; deadline: string; note: string; }
interface KPIItem { id: string; name: string; target: string; current: string; unit: string; deadline: string; }
interface KTFItem { id: string; task: string; priority: "高" | "中" | "低"; owner: string; }
interface TodoItem { id: string; text: string; done: boolean; category: string; }

interface SekkeiData {
  sections: Record<string, string>;
  kgi: KGIItem[];
  kpi: KPIItem[];
  ktf: KTFItem[];
  todo: TodoItem[];
  memo: string;
  projectTitle: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────
const SECTIONS: Section[] = [
  {
    id: "mokuteki", num: 1, title: "目的", subtitle: "なぜやるか",
    placeholder: "このプロジェクト・施策をなぜやるのか？\n背景・動機・ビジョンを記載...",
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: "kadai", num: 2, title: "顧客課題", subtitle: "困りごと",
    placeholder: "顧客が抱えている課題・困りごとは何か？\nペインポイント・未充足ニーズを整理...",
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: "kaiketsu", num: 3, title: "解決策", subtitle: "差別化/戦略/マーケ/どう解くか",
    placeholder: "どう解決するか？\n差別化ポイント・戦略・マーケティング方針・具体的な解き方...",
    icon: <Lightbulb className="w-4 h-4" />,
  },
  {
    id: "daian", num: 4, title: "代替案と却下理由", subtitle: "他案/なぜ捨てるか",
    placeholder: "検討した他の案は？\nなぜその案を採用しなかったか（却下理由）...",
    icon: <RefreshCw className="w-4 h-4" />,
  },
  {
    id: "kazu", num: 5, title: "数字", subtitle: "モデル・KGI逆算・コスト・利益・リスク・拡大・CF",
    placeholder: "ビジネスモデル・収益構造...\nKGIからの逆算...\nコスト・利益試算...\nリスク分析...\nスケール計画...\nキャッシュフロー...",
    icon: <DollarSign className="w-4 h-4" />,
  },
  {
    id: "team", num: 6, title: "責任者/チーム/セル生産/割り振り", subtitle: "役割設計",
    placeholder: "責任者は誰か？\nチーム構成・役割分担...\nセル生産体制...\nタスクの割り振り...",
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: "sekai", num: 7, title: "実行後の世界", subtitle: "成功/失敗の線引き",
    placeholder: "成功した場合の世界像...\n失敗した場合の撤退ライン...\n成功/失敗の判断基準（数値・期限）...",
    icon: <Rocket className="w-4 h-4" />,
  },
  {
    id: "loop", num: 8, title: "到達思考→行動→継続→改善", subtitle: "運用ループ・逆説",
    placeholder: "ゴールから逆算した行動計画...\n継続の仕組み...\n改善サイクル（PDCA）...\n逆説的に考えると何が見えるか...",
    icon: <Brain className="w-4 h-4" />,
  },
];

const PRIORITY_COLOR: Record<string, string> = {
  高: "bg-black text-white",
  中: "bg-black/15 text-black",
  低: "bg-black/6 text-black/50",
};

const STORAGE_KEY = "sekkei_data_v1";

const defaultData = (): SekkeiData => ({
  projectTitle: "新プロジェクト",
  sections: {},
  kgi: [],
  kpi: [],
  ktf: [],
  todo: [],
  memo: "",
});

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Sub-components ────────────────────────────────────────────────────────

function SectionCard({ section, value, onChange }: {
  section: Section; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const charCount = value.length;

  return (
    <div className="border border-black/8 rounded-xl overflow-hidden bg-white">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-black/2 transition-colors text-left"
      >
        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-black text-white text-[10px] font-bold shrink-0">
          {section.num}
        </span>
        <span className="flex items-center gap-1.5 text-black/30 shrink-0">{section.icon}</span>
        <span className="font-semibold text-sm text-black">{section.title}</span>
        <span className="text-xs text-black/35 ml-0.5">— {section.subtitle}</span>
        <span className="ml-auto text-black/20 text-xs">{charCount > 0 ? `${charCount}文字` : ""}</span>
        {open ? <ChevronDown className="w-4 h-4 text-black/25 shrink-0" /> : <ChevronRight className="w-4 h-4 text-black/25 shrink-0" />}
      </button>
      {open && (
        <div className="px-5 pb-4">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={section.placeholder}
            rows={5}
            className="w-full text-sm text-black placeholder-black/25 bg-black/2 rounded-lg px-3.5 py-3 resize-none focus:outline-none focus:ring-1 focus:ring-black/20 leading-relaxed"
          />
        </div>
      )}
    </div>
  );
}

function KGITab({ items, onChange }: { items: KGIItem[]; onChange: (v: KGIItem[]) => void }) {
  const add = () => onChange([...items, { id: uid(), title: "", value: "", deadline: "", note: "" }]);
  const del = (id: string) => onChange(items.filter(i => i.id !== id));
  const upd = (id: string, key: keyof KGIItem, val: string) =>
    onChange(items.map(i => i.id === id ? { ...i, [key]: val } : i));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-black">KGI <span className="font-normal text-black/40 text-sm">— Key Goal Indicator</span></h2>
          <p className="text-xs text-black/35 mt-0.5">最終的に達成すべき定量的な目標指標</p>
        </div>
        <button onClick={add} className="flex items-center gap-1.5 text-xs font-medium bg-black text-white px-3.5 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" /> 追加
        </button>
      </div>
      {items.length === 0 && (
        <div className="border-2 border-dashed border-black/10 rounded-xl p-10 text-center text-black/30 text-sm">
          KGIを追加してください
        </div>
      )}
      {items.map((item, idx) => (
        <div key={item.id} className="border border-black/8 rounded-xl p-5 bg-white">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold text-black/30 uppercase tracking-wider">KGI {idx + 1}</span>
            <button onClick={() => del(item.id)} className="text-black/20 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs text-black/40 mb-1 block">目標名</label>
              <input value={item.title} onChange={e => upd(item.id, "title", e.target.value)}
                placeholder="例: 月間ARR 1,000万円達成" className="w-full text-sm bg-black/4 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs text-black/40 mb-1 block">目標値</label>
              <input value={item.value} onChange={e => upd(item.id, "value", e.target.value)}
                placeholder="例: ¥10,000,000" className="w-full text-sm bg-black/4 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div>
              <label className="text-xs text-black/40 mb-1 block">達成期限</label>
              <input value={item.deadline} onChange={e => upd(item.id, "deadline", e.target.value)}
                placeholder="例: 2026年12月末" className="w-full text-sm bg-black/4 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-black/40 mb-1 block">補足・逆算メモ</label>
              <textarea value={item.note} onChange={e => upd(item.id, "note", e.target.value)}
                placeholder="逆算思考・前提条件・達成戦略のメモ..." rows={3}
                className="w-full text-sm bg-black/4 rounded-lg px-3 py-2.5 resize-none focus:outline-none focus:ring-1 focus:ring-black/20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function KPITab({ items, onChange }: { items: KPIItem[]; onChange: (v: KPIItem[]) => void }) {
  const add = () => onChange([...items, { id: uid(), name: "", target: "", current: "", unit: "", deadline: "" }]);
  const del = (id: string) => onChange(items.filter(i => i.id !== id));
  const upd = (id: string, key: keyof KPIItem, val: string) =>
    onChange(items.map(i => i.id === id ? { ...i, [key]: val } : i));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-black">KPI <span className="font-normal text-black/40 text-sm">— Key Performance Indicator</span></h2>
          <p className="text-xs text-black/35 mt-0.5">KGI達成のための中間指標・先行指標</p>
        </div>
        <button onClick={add} className="flex items-center gap-1.5 text-xs font-medium bg-black text-white px-3.5 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" /> 追加
        </button>
      </div>
      {items.length === 0 && (
        <div className="border-2 border-dashed border-black/10 rounded-xl p-10 text-center text-black/30 text-sm">
          KPIを追加してください
        </div>
      )}
      {items.length > 0 && (
        <div className="border border-black/8 rounded-xl overflow-hidden bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/6 bg-black/2">
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40 w-8">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40">指標名</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40">目標値</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40">現在値</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40">単位</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-black/40">期限</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} className="border-b border-black/4 last:border-0">
                  <td className="px-4 py-3 text-xs text-black/30 font-bold">{idx + 1}</td>
                  <td className="px-4 py-2.5">
                    <input value={item.name} onChange={e => upd(item.id, "name", e.target.value)}
                      placeholder="例: 月次新規登録者数" className="w-full bg-transparent focus:outline-none focus:bg-black/4 rounded px-1.5 py-1" />
                  </td>
                  <td className="px-4 py-2.5">
                    <input value={item.target} onChange={e => upd(item.id, "target", e.target.value)}
                      placeholder="1,000" className="w-24 bg-transparent focus:outline-none focus:bg-black/4 rounded px-1.5 py-1" />
                  </td>
                  <td className="px-4 py-2.5">
                    <input value={item.current} onChange={e => upd(item.id, "current", e.target.value)}
                      placeholder="0" className="w-20 bg-transparent focus:outline-none focus:bg-black/4 rounded px-1.5 py-1" />
                  </td>
                  <td className="px-4 py-2.5">
                    <input value={item.unit} onChange={e => upd(item.id, "unit", e.target.value)}
                      placeholder="人" className="w-16 bg-transparent focus:outline-none focus:bg-black/4 rounded px-1.5 py-1" />
                  </td>
                  <td className="px-4 py-2.5">
                    <input value={item.deadline} onChange={e => upd(item.id, "deadline", e.target.value)}
                      placeholder="2026.12" className="w-24 bg-transparent focus:outline-none focus:bg-black/4 rounded px-1.5 py-1" />
                  </td>
                  <td className="px-4 py-2.5">
                    <button onClick={() => del(item.id)} className="text-black/20 hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function KTFTab({ items, onChange }: { items: KTFItem[]; onChange: (v: KTFItem[]) => void }) {
  const add = () => onChange([...items, { id: uid(), task: "", priority: "中", owner: "" }]);
  const del = (id: string) => onChange(items.filter(i => i.id !== id));
  const upd = (id: string, key: keyof KTFItem, val: string) =>
    onChange(items.map((i: any) => i.id === id ? { ...i, [key]: val } : i));

  const priorities: Array<"高" | "中" | "低"> = ["高", "中", "低"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-black">KTF <span className="font-normal text-black/40 text-sm">— Key Tasks to Focus</span></h2>
          <p className="text-xs text-black/35 mt-0.5">今フォーカスすべき最重要タスク・施策</p>
        </div>
        <button onClick={add} className="flex items-center gap-1.5 text-xs font-medium bg-black text-white px-3.5 py-2 rounded-lg hover:bg-black/80 transition-colors">
          <Plus className="w-3.5 h-3.5" /> 追加
        </button>
      </div>
      {items.length === 0 && (
        <div className="border-2 border-dashed border-black/10 rounded-xl p-10 text-center text-black/30 text-sm">
          今フォーカスすべきタスクを追加してください
        </div>
      )}
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div key={item.id} className="border border-black/8 rounded-xl px-4 py-3.5 bg-white flex items-center gap-3">
            <GripVertical className="w-4 h-4 text-black/15 shrink-0" />
            <span className="text-xs font-bold text-black/25 w-5 shrink-0">{idx + 1}</span>
            <input value={item.task} onChange={e => upd(item.id, "task", e.target.value)}
              placeholder="タスク・施策内容を入力..."
              className="flex-1 text-sm bg-transparent focus:outline-none" />
            <select value={item.priority} onChange={e => upd(item.id, "priority", e.target.value)}
              className={`text-xs font-semibold px-2.5 py-1 rounded-full focus:outline-none cursor-pointer ${PRIORITY_COLOR[item.priority]}`}>
              {priorities.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <input value={item.owner} onChange={e => upd(item.id, "owner", e.target.value)}
              placeholder="担当" className="w-20 text-xs text-black/50 bg-black/4 rounded px-2 py-1 focus:outline-none" />
            <button onClick={() => del(item.id)} className="text-black/15 hover:text-red-400 transition-colors shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TodoTab({ items, onChange }: { items: TodoItem[]; onChange: (v: TodoItem[]) => void }) {
  const [newText, setNewText] = useState("");
  const [newCat, setNewCat] = useState("一般");

  const add = () => {
    if (!newText.trim()) return;
    onChange([...items, { id: uid(), text: newText, done: false, category: newCat }]);
    setNewText("");
  };
  const toggle = (id: string) => onChange(items.map(i => i.id === id ? { ...i, done: !i.done } : i));
  const del = (id: string) => onChange(items.filter(i => i.id !== id));
  const cats = Array.from(new Set(items.map(i => i.category)));
  const done = items.filter(i => i.done).length;
  const pct = items.length > 0 ? Math.round(done / items.length * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-black">Todo</h2>
          <p className="text-xs text-black/35 mt-0.5">
            {items.length > 0 ? `${done}/${items.length}件完了 — ${pct}%` : "タスクを追加してください"}
          </p>
        </div>
      </div>
      {items.length > 0 && (
        <div className="h-1.5 bg-black/6 rounded-full overflow-hidden">
          <div className="h-full bg-black rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="flex gap-2">
        <input value={newText} onChange={e => setNewText(e.target.value)}
          onKeyDown={e => e.key === "Enter" && add()}
          placeholder="新しいタスクを入力... (Enterで追加)"
          className="flex-1 text-sm bg-black/4 rounded-lg px-3.5 py-2.5 focus:outline-none focus:ring-1 focus:ring-black/20" />
        <input value={newCat} onChange={e => setNewCat(e.target.value)}
          placeholder="カテゴリ"
          className="w-24 text-xs bg-black/4 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-black/20" />
        <button onClick={add} className="bg-black text-white text-xs font-medium px-4 py-2.5 rounded-lg hover:bg-black/80 transition-colors">
          追加
        </button>
      </div>
      {cats.length > 0 && cats.map(cat => {
        const catItems = items.filter(i => i.category === cat);
        return (
          <div key={cat}>
            <div className="text-xs font-semibold text-black/35 uppercase tracking-wider mb-2 px-1">{cat}</div>
            <div className="space-y-1.5">
              {catItems.map(item => (
                <div key={item.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${item.done ? "border-black/5 bg-black/2" : "border-black/8 bg-white"}`}>
                  <button onClick={() => toggle(item.id)}
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${item.done ? "bg-black border-black" : "border-black/20 hover:border-black/50"}`}>
                    {item.done && <Check className="w-3 h-3 text-white" />}
                  </button>
                  <span className={`flex-1 text-sm ${item.done ? "line-through text-black/25" : "text-black"}`}>{item.text}</span>
                  <button onClick={() => del(item.id)} className="text-black/15 hover:text-red-400 transition-colors shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MemoTab({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-black">MEMO</h2>
        <p className="text-xs text-black/35 mt-0.5">自由メモ・アイデア・気づき・参考リンク</p>
      </div>
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={"自由にメモを書いてください...\n\n• アイデア\n• 参考リンク\n• 気づき\n• 疑問点"}
        className="w-full min-h-[480px] text-sm text-black placeholder-black/25 bg-white border border-black/8 rounded-xl px-5 py-4 resize-none focus:outline-none focus:ring-1 focus:ring-black/20 leading-relaxed font-mono"
      />
      <div className="text-right text-xs text-black/25">{value.length} 文字</div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────
export default function SekkeiPage() {
  const [activeTab, setActiveTab] = useState<Tab>("思考");
  const [data, setData] = useState<SekkeiData>(defaultData);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setData(JSON.parse(raw));
    } catch {}
  }, []);

  const save = useCallback((next: SekkeiData) => {
    setData(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }, []);

  const updSection = (id: string, val: string) => save({ ...data, sections: { ...data.sections, [id]: val } });

  const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "思考", label: "設計思考", icon: <Brain className="w-3.5 h-3.5" /> },
    { id: "KGI", label: "KGI", icon: <Target className="w-3.5 h-3.5" /> },
    { id: "KPI", label: "KPI", icon: <BarChart2 className="w-3.5 h-3.5" /> },
    { id: "KTF", label: "KTF", icon: <Flag className="w-3.5 h-3.5" /> },
    { id: "Todo", label: "Todo", icon: <CheckSquare className="w-3.5 h-3.5" /> },
    { id: "MEMO", label: "MEMO", icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  const filledSections = SECTIONS.filter(s => data.sections[s.id]?.trim()).length;

  return (
    <AppSidebarLayout>
      <div className="min-h-screen bg-white">
        {/* ── Header ── */}
        <div className="border-b border-black/6 bg-white sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center">
                  <Compass className="w-4 h-4 text-white" />
                </div>
                <div>
                  <input
                    value={data.projectTitle}
                    onChange={e => save({ ...data, projectTitle: e.target.value })}
                    className="text-lg font-bold text-black bg-transparent focus:outline-none focus:border-b-2 focus:border-black/20 hover:border-b hover:border-black/10 border-b border-transparent transition-all"
                  />
                  <div className="text-xs text-black/35 mt-0.5 flex items-center gap-2">
                    <span>設計ドキュメント</span>
                    <span>·</span>
                    <span>思考 {filledSections}/{SECTIONS.length}</span>
                    {data.kgi.length > 0 && <><span>·</span><span>KGI {data.kgi.length}件</span></>}
                    {data.todo.filter(t => t.done).length > 0 && <><span>·</span><span>Todo {data.todo.filter(t => t.done).length}/{data.todo.length}</span></>}
                  </div>
                </div>
              </div>
              <div className={`text-xs font-medium px-3 py-1.5 rounded-full transition-all ${saved ? "bg-black text-white" : "bg-black/6 text-black/35"}`}>
                {saved ? "✓ 保存済み" : "自動保存"}
              </div>
            </div>

            {/* ── Tabs ── */}
            <div className="flex gap-1">
              {TABS.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-black text-white"
                      : "text-black/40 hover:text-black hover:bg-black/5"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Content ── */}
        <div className="max-w-4xl mx-auto px-6 py-8">
          {activeTab === "思考" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-6">
                <Brain className="w-4 h-4 text-black/40" />
                <h2 className="text-base font-bold text-black">設計思考</h2>
                <span className="text-xs text-black/35">— 8つの問いでプロジェクトを設計する</span>
              </div>
              {SECTIONS.map(section => (
                <SectionCard
                  key={section.id}
                  section={section}
                  value={data.sections[section.id] || ""}
                  onChange={val => updSection(section.id, val)}
                />
              ))}
            </div>
          )}

          {activeTab === "KGI" && (
            <KGITab items={data.kgi} onChange={v => save({ ...data, kgi: v })} />
          )}

          {activeTab === "KPI" && (
            <KPITab items={data.kpi} onChange={v => save({ ...data, kpi: v })} />
          )}

          {activeTab === "KTF" && (
            <KTFTab items={data.ktf} onChange={v => save({ ...data, ktf: v })} />
          )}

          {activeTab === "Todo" && (
            <TodoTab items={data.todo} onChange={v => save({ ...data, todo: v })} />
          )}

          {activeTab === "MEMO" && (
            <MemoTab value={data.memo} onChange={v => save({ ...data, memo: v })} />
          )}
        </div>
      </div>
    </AppSidebarLayout>
  );
}
