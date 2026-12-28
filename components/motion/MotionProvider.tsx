"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";

const ReducedMotion = createContext(true);
const query = "(prefers-reduced-motion: reduce)";

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** Giữ nội dung SSR tĩnh và theo dõi thay đổi của hệ điều hành ngay trong phiên. */
export function useMotionReduced() {
  return useContext(ReducedMotion);
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
  return (
    <MotionConfig reducedMotion="user">
      <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>
    </MotionConfig>
  );
}
