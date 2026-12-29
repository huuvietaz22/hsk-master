"use client";

import { useVisibleMotion } from "./useVisibleMotion";

const bars = [0.4, 0.75, 1, 0.6, 0.35];

/** Trang trí bên trong nút nghe. Nút cha cung cấp nhãn Phát / Tạm dừng và trạng thái thực. */
export function AudioWaveBars({ isPlaying, className = "" }: { isPlaying: boolean; className?: string }) {
  const { ref, canAnimate } = useVisibleMotion<HTMLSpanElement>();
  return (
    <span ref={ref} aria-hidden="true" className={`audio-wave inline-flex h-5 items-center gap-0.5 ${className}`}
      data-playing={isPlaying && canAnimate}>
      {bars.map((height, i) => <span key={i} className="h-full w-0.5 rounded-full bg-current"
        style={{ transform: `scaleY(${isPlaying ? height : 0.22})`, animationDelay: `${-110 * i}ms` }} />)}
    </span>
  );
}
