import { useState, useEffect } from "react";

export type CookieConsentStatus = "accepted" | "declined" | null;

const STORAGE_KEY = "sinjapanai_cookie_consent";

export function useCookieConsent() {
  const [status, setStatus] = useState<CookieConsentStatus>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "accepted" || stored === "declined") {
      setStatus(stored);
    } else {
      setShown(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem(STORAGE_KEY, "accepted");
    setStatus("accepted");
    setShown(false);
  };

  const decline = () => {
    localStorage.setItem(STORAGE_KEY, "declined");
    setStatus("declined");
    setShown(false);
  };

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStatus(null);
    setShown(true);
  };

  return { status, shown, accept, decline, reset };
}
