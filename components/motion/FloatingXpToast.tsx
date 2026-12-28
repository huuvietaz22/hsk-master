"use client";

import { useEffect, useEffectEvent } from "react";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import { useMotionReduced } from "./MotionProvider";

/** Chỉ hiển thị điểm đã xác nhận. Dùng key của kết quả đã lưu để không lặp phần thưởng. */
export function FloatingXpToast({ amount, onDismiss }: { amount: number; onDismiss: () => void }) {
  const reduced = useMotionReduced();
  const dismiss = useEffectEvent(onDismiss);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(), 1800);
    return () => window.clearTimeout(timer);
  }, [amount]);
  if (amount <= 0 || !Number.isFinite(amount)) return null;
  return (
    <div className="pointer-events-none fixed top-24 right-4 z-[var(--layer-toast)]" role="status" aria-live="polite" aria-atomic="true">
      <motion.span className="inline-flex items-center gap-2 rounded-full border border-warning/40 bg-secondary-soft px-4 py-2 text-sm font-semibold text-warning-text shadow-panel"
        initial={reduced ? false : { opacity: 0, y: 8 }}
        animate={reduced ? { opacity: 1, y: 0 } : { opacity: [0, 1, 1, 0], y: [8, 0, 0, -12] }}
        transition={reduced ? { duration: 0 } : { duration: 1.8, times: [0, 0.11, 0.91, 1], ease: "easeOut" }}>
        <Zap aria-hidden size={17} />+{amount} XP
      </motion.span>
    </div>
  );
}
