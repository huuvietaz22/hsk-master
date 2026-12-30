"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

/** Phần tô của thanh có nhãn và giá trị do progressbar cha cung cấp. */
export function ProgressFill({ percent, drawOnView = false }: { percent: number; drawOnView?: boolean }) {
  const reduced = useMotionReduced();
  const scaleX = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) / 100 : 0;
  const fill = <motion.span aria-hidden="true" data-slot="progress-indicator" className="block size-full origin-left rounded-r-full bg-progress"
    initial={false} animate={{ scaleX }} transition={{ duration: reduced ? 0 : 0.26, ease: "easeOut" }} />;
  return drawOnView ? <DrawOnView>{fill}</DrawOnView> : fill;
}

function DrawOnView({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const entered = useInView(ref, { once: true });
  return <span ref={ref} data-entered={entered} className="progress-reveal block size-full origin-left">
    {children}
  </span>;
}
