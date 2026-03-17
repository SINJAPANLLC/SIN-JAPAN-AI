import { useState } from "react";
import { motion } from "framer-motion";
import { Search, X, ChevronDown } from "lucide-react";

function ModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const iconSrc = model.thumbnailUrl
    ? model.thumbnailUrl.startsWith("http")
      ? model.thumbnailUrl
      : import.meta.env.BASE_URL + model.thumbnailUrl
    : null;
  if (iconSrc && !imgFailed) {
    return (
      <img
        src={iconSrc}
        alt={model.name}
        className="w-full h-full object-cover mix-blend-multiply"
        onError={() => setImgFailed(true)}
      />
    );
  }
  const initial = (model.name || "A").replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-black/6">
      <span className="text-sm font-bold text-black/40 select-none">{initial}</span>
    </div>
  );
}

function SmallModelIcon({ model }: { model: any }) {
  const [imgFailed, setImgFailed] = useState(false);
  const iconSrc = model.thumbnailUrl
    ? model.thumbnailUrl.startsWith("http")
      ? model.thumbnailUrl
      : import.meta.env.BASE_URL + model.thumbnailUrl
    : null;
  if (iconSrc && !imgFailed) {
    return (
      <img
        src={iconSrc}
        alt={model.name}
        className="w-full h-full object-cover mix-blend-multiply"
        onError={() => setImgFailed(true)}
      />
    );
  }
  const initial = (model.name || "A").replace(/[^a-zA-Z0-9\u3040-\u9fff]/g, "").charAt(0).toUpperCase() || "A";
  return (
    <div className="w-full h-full flex items-center justify-center bg-black/8">
      <span className="text-[10px] font-bold text-black/40 select-none">{initial}</span>
    </div>
  );
}

interface ModelPickerPanelProps {
  models: any[];
  selectedModelId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
  title?: string;
}

export function ModelPickerPanel({
  models,
  selectedModelId,
  onSelect,
  onClose,
  title = "モデルを選択",
}: ModelPickerPanelProps) {
  const [search, setSearch] = useState("");

  const grouped: Record<string, any[]> = {};
  for (const m of models) {
    const key = m.provider?.name || "その他";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(m);
  }

  function modelSortKey(m: any): number {
    const name: string = m.name ?? "";
    const isAgent = m.modelType === "agent" || /agent/i.test(name);
    const isSpecialized = /[\u3040-\u9fff]/.test(name) || /for Code|Reviewer|Analyst|Translator/i.test(name);
    if (isAgent) return 2;
    if (isSpecialized) return 1;
    return 0;
  }

  for (const key of Object.keys(grouped)) {
    grouped[key].sort((a, b) => {
      const diff = modelSortKey(a) - modelSortKey(b);
      return diff !== 0 ? diff : a.id - b.id;
    });
  }

  const providerNames = Object.keys(grouped).sort((a, b) => {
    const aHasBase = grouped[a].some(m => modelSortKey(m) === 0);
    const bHasBase = grouped[b].some(m => modelSortKey(m) === 0);
    if (aHasBase !== bHasBase) return aHasBase ? -1 : 1;
    return grouped[b].length - grouped[a].length;
  });

  const trimmed = search.trim().toLowerCase();
  const filteredFlat = trimmed
    ? models.filter(
        m =>
          m.name.toLowerCase().includes(trimmed) ||
          (m.provider?.name ?? "").toLowerCase().includes(trimmed)
      )
    : null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 bg-white z-30 flex flex-col"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-black/6 flex-shrink-0">
        <h2 className="font-semibold text-sm text-black">{title}</h2>
        <button
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-black/30 hover:text-black hover:bg-black/6 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3 border border-black/12 rounded-2xl bg-white px-4 py-3 focus-within:border-black/25 focus-within:shadow-sm transition-all">
          <Search className="w-4 h-4 text-black/30 flex-shrink-0" />
          <input
            autoFocus
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="モデルを検索..."
            className="flex-1 text-sm bg-transparent outline-none text-black placeholder:text-black/30"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-black/25 hover:text-black transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-10">
        {filteredFlat ? (
          filteredFlat.length === 0 ? (
            <div className="py-20 text-center text-black/30 flex flex-col items-center">
              <Search className="w-8 h-8 mb-3 opacity-30" />
              <p className="text-sm">該当するモデルが見つかりませんでした。</p>
            </div>
          ) : (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-x-4 gap-y-6 pt-2">
              {filteredFlat.map(m => (
                <ModelTile
                  key={m.id}
                  model={m}
                  isSelected={m.id.toString() === selectedModelId}
                  onSelect={() => { onSelect(m.id.toString()); onClose(); }}
                />
              ))}
            </div>
          )
        ) : (
          <div className="space-y-10 pt-2">
            {providerNames.map(providerName => (
              <div key={providerName}>
                <div className="flex items-center gap-2.5 mb-5">
                  <h3 className="text-sm font-semibold text-black">{providerName}</h3>
                  <span className="text-xs text-black/30 bg-black/5 px-2 py-0.5 rounded-full">
                    {grouped[providerName].length}
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-x-4 gap-y-6">
                  {grouped[providerName].map(m => (
                    <ModelTile
                      key={m.id}
                      model={m}
                      isSelected={m.id.toString() === selectedModelId}
                      onSelect={() => { onSelect(m.id.toString()); onClose(); }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ModelTile({
  model,
  isSelected,
  onSelect,
}: {
  model: any;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button onClick={onSelect} className="flex flex-col items-center gap-1.5 cursor-pointer group">
      <div
        className={`w-[68px] h-[68px] rounded-[18px] overflow-hidden border bg-white transition-all duration-200 shadow-sm ${
          isSelected
            ? "border-black/40 ring-2 ring-black/20 scale-105"
            : "border-black/8 group-hover:scale-[1.07] group-hover:shadow-md group-hover:border-black/15"
        }`}
      >
        <ModelIcon model={model} />
      </div>
      <span
        className={`text-[11px] text-center line-clamp-2 leading-tight w-full transition-colors ${
          isSelected ? "text-black font-semibold" : "text-black/55 group-hover:text-black"
        }`}
      >
        {model.name}
      </span>
    </button>
  );
}

interface ModelSelectorButtonProps {
  model: any | null | undefined;
  onClick: () => void;
  placeholder?: string;
}

export function ModelSelectorButton({ model, onClick, placeholder = "モデルを選択" }: ModelSelectorButtonProps) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-black/6 transition-colors group"
    >
      {model && (
        <div className="w-6 h-6 rounded-[7px] overflow-hidden border border-black/10 bg-white flex-shrink-0 shadow-sm">
          <SmallModelIcon model={model} />
        </div>
      )}
      <span className="font-semibold text-sm text-black">
        {model?.name ?? placeholder}
      </span>
      <ChevronDown className="w-3.5 h-3.5 text-black/30 group-hover:text-black/60 transition-colors" />
    </button>
  );
}
