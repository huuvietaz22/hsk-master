"use client";

import { useEffect, type PointerEvent, type ReactNode } from "react";
import { motion, useSpring } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

const spring = { stiffness: 320, damping: 30, mass: 0.65 };

/** Chỉ cho thẻ khám phá. Không áp dụng cho bài đọc, đề thi hay đoạn hội thoại. */
export function TiltCard({ children, className, disabled = false }: { children: ReactNode; className?: string; disabled?: boolean }) {
  const reduced = useMotionReduced();
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  const light = useSpring(0, spring);
  useEffect(() => {
    if (reduced || disabled) { rotateX.set(0); rotateY.set(0); light.set(0); }
  }, [disabled, reduced, rotateX, rotateY, light]);
  function reset() {
    rotateX.set(0); rotateY.set(0); light.set(0);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduced || disabled || event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const angle = (ratio: number) => Math.max(-3, Math.min(3, (ratio - 0.5) * 6));
    rotateX.set(-angle((event.clientY - rect.top) / rect.height));
    rotateY.set(angle((event.clientX - rect.left) / rect.width));
    light.set(1);
  }
  return (
    <div className={className} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
      <motion.div className="relative h-full rounded-2xl" style={reduced ? { transform: "none" } : { transformPerspective: 900, rotateX, rotateY }}>
        {children}
        {!reduced && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] border border-brand-decoration/80" style={{ opacity: light }} />}
      </motion.div>
    </div>
  );
}
