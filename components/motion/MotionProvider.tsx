"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(notify: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

// Mỗi cây Suspense có thể hydrate ở thời điểm khác nhau. Lần render đầu của chính
// component phải giống SSR, dù phần giao diện bên ngoài đã đọc cài đặt hệ điều hành.
export function useMotionReduced() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => true);
}

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
