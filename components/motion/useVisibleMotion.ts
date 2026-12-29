"use client";

import { useRef, useSyncExternalStore } from "react";
import { useInView } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

function subscribe(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

/** Chỉ chạy chuyển động tự động khi khối thực sự hiển thị và tab đang mở. */
export function useVisibleMotion<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const visible = useInView(ref);
  const foreground = useSyncExternalStore(subscribe, () => !document.hidden, () => false);
  const reduced = useMotionReduced();
  return { ref, reduced, canAnimate: visible && foreground && !reduced };
}
