"use client";

import { motion } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

const colors = ["bg-brand-decoration", "bg-cta", "bg-warning"];
const particles = Array.from({ length: 15 }, (_, i) => {
  const angle = Math.PI * (i / 14 - 0.5);
  const radius = 72 + (i * 17) % 54;
  return { x: Math.sin(angle) * radius, y: -Math.cos(angle) * radius - 24, turn: i % 2 ? 145 : -160 };
});

/** Đặt cạnh dấu kiểm ở một cột mốc. Không có vòng lặp, canvas hay bộ đếm điểm riêng. */
export function ConfettiBurst() {
  const reduced = useMotionReduced();
  if (reduced) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-clip">
      {particles.map(({ x, y, turn }, i) => (
        <motion.span key={i} className={`absolute top-2/3 left-1/2 h-2 w-1 rounded-sm ${colors[i % colors.length]}`}
          initial={{ opacity: 0 }} animate={{ x: [0, x * 0.8, x], y: [0, y, y + 36], rotate: turn, opacity: [0, 1, 0] }}
          transition={{ duration: 0.7, times: [0, 0.45, 1], ease: "easeOut" }} />
      ))}
    </span>
  );
}
