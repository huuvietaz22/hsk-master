"use client";

import { motion } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

/** Phần tô của thanh có nhãn và giá trị do progressbar cha cung cấp. */
export function ProgressFill({ percent }: { percent: number }) {
  const reduced = useMotionReduced();
  const scaleX = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) / 100 : 0;
  return <motion.span aria-hidden="true" data-slot="progress-indicator" className="block size-full origin-left rounded-r-full bg-progress"
    initial={false} animate={{ scaleX }} transition={{ duration: reduced ? 0 : 0.26, ease: "easeOut" }} />;
}
