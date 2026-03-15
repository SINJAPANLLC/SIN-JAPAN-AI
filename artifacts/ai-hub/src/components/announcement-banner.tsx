import { useState, useEffect } from "react";
import { X, Bell, Megaphone } from "lucide-react";

interface Announcement {
  id: number;
  title: string;
  body: string;
  type: "banner" | "popup" | "email";
  isActive: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

const DISMISSED_KEY = "sinja_dismissed_announcements";

function getDismissed(): number[] {
  try {
    return JSON.parse(localStorage.getItem(DISMISSED_KEY) || "[]");
  } catch {
    return [];
  }
}

function addDismissed(id: number) {
  const dismissed = getDismissed();
  if (!dismissed.includes(id)) {
    dismissed.push(id);
    localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissed));
  }
}

export function AnnouncementBanners() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<number[]>(getDismissed());
  const [popupIdx, setPopupIdx] = useState(0);

  useEffect(() => {
    fetch("/api/announcements")
      .then(r => r.json())
      .then((data: Announcement[]) => {
        if (Array.isArray(data)) setAnnouncements(data);
      })
      .catch(() => {});
  }, []);

  function dismiss(id: number) {
    addDismissed(id);
    setDismissed(prev => [...prev, id]);
  }

  const banners = announcements.filter(a => a.type === "banner" && !dismissed.includes(a.id));
  const popups = announcements.filter(a => a.type === "popup" && !dismissed.includes(a.id));
  const currentPopup = popups[popupIdx] ?? null;

  return (
    <>
      {banners.map(banner => (
        <div
          key={banner.id}
          style={{
            background: "#000",
            color: "#fff",
            padding: "10px 48px 10px 20px",
            fontSize: 13,
            lineHeight: 1.5,
            display: "flex",
            alignItems: "center",
            gap: 10,
            position: "relative",
            zIndex: 100,
          }}
        >
          <Megaphone size={14} style={{ flexShrink: 0, opacity: 0.7 }} />
          <span style={{ fontWeight: 600, marginRight: 4 }}>{banner.title}</span>
          <span style={{ opacity: 0.8 }}>{banner.body}</span>
          <button
            onClick={() => dismiss(banner.id)}
            style={{
              position: "absolute",
              right: 14,
              top: "50%",
              transform: "translateY(-50%)",
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.6)",
              cursor: "pointer",
              padding: 4,
              display: "flex",
              alignItems: "center",
            }}
            aria-label="閉じる"
          >
            <X size={16} />
          </button>
        </div>
      ))}

      {currentPopup && (
        <>
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              zIndex: 999,
            }}
            onClick={() => dismiss(currentPopup.id)}
          />
          <div
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              background: "#fff",
              borderRadius: 20,
              padding: "36px 36px 28px",
              maxWidth: 460,
              width: "calc(100% - 48px)",
              zIndex: 1000,
              boxShadow: "0 24px 60px rgba(0,0,0,0.18)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14, marginBottom: 16 }}>
              <div style={{ width: 40, height: 40, background: "#000", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Bell size={18} color="#fff" />
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: "#000", margin: "0 0 4px" }}>{currentPopup.title}</h2>
                <p style={{ fontSize: 14, color: "#555", lineHeight: 1.7, margin: 0, whiteSpace: "pre-wrap" }}>{currentPopup.body}</p>
              </div>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
              <button
                onClick={() => dismiss(currentPopup.id)}
                style={{ padding: "10px 20px", background: "#000", color: "#fff", border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}
              >
                確認しました
              </button>
              {popups.length > 1 && popupIdx < popups.length - 1 && (
                <button
                  onClick={() => {
                    dismiss(currentPopup.id);
                    setPopupIdx(i => i + 1);
                  }}
                  style={{ padding: "10px 20px", background: "#fff", color: "#333", border: "1.5px solid #ddd", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer" }}
                >
                  次へ
                </button>
              )}
            </div>
            <button
              onClick={() => dismiss(currentPopup.id)}
              style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", cursor: "pointer", color: "#bbb", padding: 4, display: "flex", alignItems: "center" }}
              aria-label="閉じる"
            >
              <X size={20} />
            </button>
          </div>
        </>
      )}
    </>
  );
}
