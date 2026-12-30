"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

export const ambientLabels = {
  bamboo: "Lá trúc",
  sakura: "Hoa đào",
  maple: "Lá phong",
  off: "Tắt",
} as const;
export type AmbientMode = keyof typeof ambientLabels;

const storageKey = "hsk:ambient-effect";
const changeEvent = "hsk:ambient-change";
const defaultMode = (): AmbientMode => "bamboo";
const AmbientContext = createContext<AmbientMode>("bamboo");
let temporaryMode: AmbientMode | undefined;

function readMode(): AmbientMode {
  if (temporaryMode) return temporaryMode;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "bamboo" || saved === "sakura" || saved === "maple" || saved === "off") return saved;
  } catch { /* Cho phép dùng khi trình duyệt chặn bộ nhớ. */ }
  return defaultMode();
}

function subscribe(notify: () => void) {
  window.addEventListener(changeEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changeEvent, notify);
    window.removeEventListener("storage", notify);
  };
}

function setMode(mode: AmbientMode) {
  try {
    localStorage.setItem(storageKey, mode);
    temporaryMode = undefined;
  } catch { temporaryMode = mode; }
  window.dispatchEvent(new Event(changeEvent));
}

export function AmbientEffectProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, readMode, defaultMode);
  return <AmbientContext.Provider value={mode}>{children}</AmbientContext.Provider>;
}

export function useAmbientEffect() {
  return { mode: useContext(AmbientContext), setMode };
}
