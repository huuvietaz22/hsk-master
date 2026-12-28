"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import type { Preferences } from "@/lib/study";
import { cn } from "@/lib/utils";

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
  const { data } = useSession();
  const canSync = data?.user.status === "ACTIVE";
  const accountFetch = useAccountFetch();
  const [settings, setSettings] = useState(defaults);
  const [streak, setStreak] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const edited = useRef<Partial<Preferences>>({});
  const writes = useRef(Promise.resolve());
  const requests = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    requests.current = controller;
    const localTheme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    async function load() {
      let initial: Preferences = { ...defaults, theme: localTheme };
      try {
        const response = canSync ? await accountFetch("/api/settings", { signal: controller.signal, cache: "no-store" }) : null;
        if (response?.ok) {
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
  }, [canSync, accountFetch]);

  async function refreshStreak() {
    const signal = requests.current?.signal;
    if (!canSync || !signal || signal.aborted) return;
    try {
      const response = await accountFetch("/api/settings", { cache: "no-store", signal });
      if (response.ok) setStreak((await response.json()).streak);
    } catch { /* Lượt ôn đã lưu, không chặn thẻ tiếp theo nếu mất mạng. */ }
  }

  function changeSettings(changes: Partial<Preferences>) {
    const signal = requests.current?.signal;
    if (signal?.aborted) return;
    if (changes.theme) applyTheme(changes.theme);
    setSettings((current) => ({ ...current, ...changes }));
    edited.current = { ...edited.current, ...changes };
    if (!canSync || !signal) return;
    const patch = edited.current;
    // Giữ thứ tự các lần lưu và hủy cả hàng đợi khi phiên thay đổi.
    writes.current = writes.current.then(async () => {
      if (signal.aborted) return;
      try {
        const response = await accountFetch("/api/settings", {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch), signal,
        });
        if (signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          requests.current?.abort();
          window.location.reload();
          return;
        }
        setSaveFailed(!response.ok);
      } catch { if (!signal.aborted) setSaveFailed(true); }
    });
  }

  async function flushSettings() {
    // Không tiếp tục sao lưu, khôi phục hay đăng xuất nếu phiên đổi trong lúc chờ lưu.
    const signal = requests.current?.signal;
    await writes.current;
    signal?.throwIfAborted();
  }

  function replaceSettings(restored: Preferences) {
    if (requests.current?.signal.aborted) return;
    edited.current = restored;
    applyTheme(restored.theme);
    setSettings(restored);
    setSaveFailed(false);
  }

  return (
    <ThemeContext.Provider value={{ settings, streak, changeSettings, replaceSettings, flushSettings, refreshStreak }}>
      {children}
      {canSync && saveFailed && (
        <div role="alert" className="panel fixed top-24 right-4 z-[var(--layer-toast)] max-w-[calc(100%-2rem)] px-4 py-1 text-sm shadow-panel">
          Chưa đồng bộ cài đặt. <button className="study-link min-h-11" onClick={() => changeSettings(edited.current)}>Thử lại</button>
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

export function ThemeButton({ compact }: { compact: boolean }) {
  const { settings: { theme }, changeSettings } = useTheme();
  const reduced = useMotionReduced();
  const dark = theme === "dark";
  const label = dark ? "Chế độ sáng" : "Chế độ tối";
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" title={label} aria-label={label} onClick={() => changeSettings({ theme: dark ? "light" : "dark" })}
      className={cn("icon-button", !compact && "h-11 w-full justify-start gap-3 px-3 text-sm font-medium")}>
      <span aria-hidden="true" className="grid size-5 place-items-center">
        <AnimatePresence initial={false}>
          <motion.span key={theme} className="col-start-1 row-start-1"
            initial={reduced ? false : { rotate: -75, opacity: 0, scale: 0.7 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 75, opacity: 0, scale: 0.7 }}
            transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}>
            <Icon size={20} />
          </motion.span>
        </AnimatePresence>
      </span>{!compact && label}
    </button>
  );
}
