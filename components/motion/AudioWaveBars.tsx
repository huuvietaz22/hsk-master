"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

const bars = [0.4, 0.75, 1, 0.6, 0.35];

/** Trang trí bên trong nút nghe. Nút cha cung cấp nhãn Phát / Tạm dừng và trạng thái thực. */
export function AudioWaveBars({ isPlaying, className = "" }: { isPlaying: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const reduced = useMotionReduced();
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!isPlaying || !inView || reduced) return;
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [isPlaying, inView, reduced]);
  return (
    <span ref={ref} aria-hidden="true" className={`audio-wave inline-flex h-5 items-center gap-0.5 ${className}`}
      data-playing={isPlaying && inView && !hidden && !reduced}>
      {bars.map((height, i) => <span key={i} className="h-full w-0.5 rounded-full bg-current"
        style={{ transform: `scaleY(${isPlaying ? height : 0.22})`, animationDelay: `${-110 * i}ms` }} />)}
    </span>
  );
}
