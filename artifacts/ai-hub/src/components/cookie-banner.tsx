import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { useCookieConsent } from "@/hooks/use-cookie-consent";
import { useLanguage } from "@/contexts/language-context";

export function CookieBanner() {
  const { shown, accept, decline } = useCookieConsent();
  const { t } = useLanguage();

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="fixed bottom-4 left-4 right-4 z-[100] max-w-xl mx-auto"
        >
          <div className="bg-white border border-black/10 rounded-2xl shadow-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-black leading-snug mb-0.5">
                {t.cookie_title}
              </p>
              <p className="text-xs text-black/50 leading-relaxed">
                {t.cookie_desc}
                <Link href="/privacy" className="underline underline-offset-2 hover:text-black transition-colors mx-0.5">
                  {t.privacy}
                </Link>
                {t.cookie_desc2}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={decline}
                className="text-xs text-black/40 hover:text-black transition-colors px-3 py-2 rounded-lg hover:bg-black/5"
              >
                {t.cookie_decline}
              </button>
              <button
                onClick={accept}
                className="text-xs font-medium bg-black text-white rounded-lg px-4 py-2 hover:bg-black/85 transition-colors"
              >
                {t.cookie_accept}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
