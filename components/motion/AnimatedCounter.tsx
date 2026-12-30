"use client";

import { useEffect, useRef } from "react";
import { animate, useInView } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

const format = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format;

/** Không phát lại mỗi lần cuộn vào khung nhìn; chỉ đọc giá trị cuối cho trình đọc màn hình. */
export function AnimatedCounter({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const entered = useInView(ref, { once: true });
  const reduced = useMotionReduced();
  const label = format(value);
  useEffect(() => {
    const node = ref.current;
    if (!node || !entered) return;
    if (reduced || shown.current === value) {
      shown.current = value;
      node.textContent = label;
      return;
    }
    const steps = animate(shown.current, value, {
      duration: 0.45, ease: "easeOut",
      onUpdate(n) {
        shown.current = n;
        const next = format(Number.isInteger(value) ? Math.round(n) : n);
        if (node.textContent !== next) node.textContent = next;
      },
      onComplete() { node.textContent = label; shown.current = value; },
    });
    return () => steps.stop();
  }, [entered, reduced, value, label]);
  return (
    <span className={className}>
      <span className="relative inline-block whitespace-nowrap tabular-nums" aria-hidden="true">
        <span className="invisible">{label}</span>
        <span ref={ref} className="absolute inset-0 text-right">{label}</span>
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
