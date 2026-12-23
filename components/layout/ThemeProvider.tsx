"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Preferences } from "@/lib/study";

const defaults: Preferences = {
  theme: "light", showPinyin: true, showTranslation: true, showToneColors: true,
  dailyGoalMinutes: 20, targetHskLevel: 1,
};

const ThemeContext = createContext<{
  settings: Preferences;
  streak: number | null;
  changeSettings: (changes: Partial<Preferences>) => void;
  replaceSettings: (settings: Preferences) => void;
  flushSettings: () => Promise<void>;
  refreshStreak: () => void;
} | null>(null);

function applyTheme(theme: Preferences["theme"]) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try { localStorage.setItem("theme", theme); } catch { /* Có thể bị chặn khi duyệt riêng tư. */ }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(defaults);
  const [streak, setStreak] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const edited = useRef<Partial<Preferences>>({});
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    const controller = new AbortController();
    const localTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    async function load() {
      let initial: Preferences = { ...defaults, theme: localTheme };
      try {
        const response = await fetch("/api/settings", { signal: controller.signal, cache: "no-store" });
        if (response.ok) {
          const result: { settings: Preferences | null; streak: number } = await response.json();
          if (controller.signal.aborted) return;
          if (result.settings) initial = result.settings;
          setStreak(result.streak);
        }
      } catch { /* Khi ngoại tuyến vẫn dùng được giao diện đã chọn trên máy. */ }
      if (controller.signal.aborted) return;
      const next = { ...initial, ...edited.current };
      applyTheme(next.theme);
      setSettings(next);
    }
    void load();
    return () => controller.abort();
  }, []);

  async function refreshStreak() {
    try {
      const response = await fetch("/api/settings", { cache: "no-store" });
      if (response.ok) setStreak((await response.json()).streak);
    } catch { /* Lượt ôn đã lưu, không chặn thẻ tiếp theo nếu mất mạng. */ }
  }

  function changeSettings(changes: Partial<Preferences>) {
    if (changes.theme) applyTheme(changes.theme);
    setSettings((current) => ({ ...current, ...changes }));
    edited.current = { ...edited.current, ...changes };
    const patch = edited.current;
    // Giữ đúng thứ tự khi người học bấm công tắc nhiều lần liên tiếp.
    writes.current = writes.current.then(async () => {
      try {
        const response = await fetch("/api/settings", {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
        });
        setSaveFailed(!response.ok);
      } catch { setSaveFailed(true); }
    });
  }

  function replaceSettings(restored: Preferences) {
    edited.current = restored;
    applyTheme(restored.theme);
    setSettings(restored);
    setSaveFailed(false);
  }

  return (
    <ThemeContext.Provider value={{ settings, streak, changeSettings, replaceSettings, flushSettings: () => writes.current, refreshStreak }}>
      {children}
      {saveFailed && (
        <div role="alert" className="panel fixed top-16 right-4 z-40 p-3 text-sm shadow-md">
          Chưa đồng bộ cài đặt. <button className="study-link" onClick={() => changeSettings(edited.current)}>Thử lại</button>
        </div>
      )}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("Cần đặt thành phần bên trong ThemeProvider.");
  return value;
}
