// @refresh reset
import { createContext, useContext, useState, ReactNode } from "react";
import { Lang, LANG_LABELS, getTranslations, Translations } from "@/i18n";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "sinjapanai_lang";
const VALID_LANGS = Object.keys(LANG_LABELS) as Lang[];

function detectLang(): Lang {
  const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
  if (stored && VALID_LANGS.includes(stored as Lang)) return stored as Lang;
  const browser = typeof navigator !== "undefined" ? navigator.language : "ja";
  if (browser.startsWith("ja")) return "ja";
  if (browser.startsWith("zh")) return "zh";
  if (browser.startsWith("es")) return "es";
  if (browser.startsWith("hi")) return "hi";
  if (browser.startsWith("pt")) return "pt";
  if (browser.startsWith("ko")) return "ko";
  if (browser.startsWith("id")) return "id";
  return "en";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  const setLang = (l: Lang) => {
    localStorage.setItem(STORAGE_KEY, l);
    setLangState(l);
  };

  const t = getTranslations(lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
