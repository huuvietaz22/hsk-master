"use client";

import type { ReactNode, Ref } from "react";
import { motion } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";
import { cn } from "@/lib/utils";

interface FlipCardProps {
  front: ReactNode;
  back: ReactNode;
  flipped: boolean;
  onFlip: () => void;
  disabled?: boolean;
  faceClassName?: string;
  spring?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}

/** Hai mặt chỉ chứa nội dung. Đặt nút nghe và chấm điểm bên ngoài nút lật. */
export function FlipCard({ front, back, flipped, onFlip, disabled, faceClassName, spring = false, buttonRef }: FlipCardProps) {
  const reduced = useMotionReduced();
  return (
    <button ref={buttonRef} type="button" aria-keyshortcuts="Space Enter" aria-pressed={flipped} disabled={disabled} onClick={onFlip}
      className="block w-full rounded-3xl text-center [perspective:1100px]">
      <span className="sr-only">{flipped ? "Lật về mặt chữ" : "Lật thẻ xem nghĩa"}</span>
      <motion.span initial={false} animate={{ rotateY: flipped && !reduced ? 180 : 0 }}
        transition={reduced ? { duration: 0 } : spring
          ? { type: "spring", duration: 0.3, bounce: 0.12 } : { duration: 0.3, ease: "easeOut" }}
        className="grid min-h-64 w-full rounded-3xl [transform-style:preserve-3d]">
        {[front, back].map((face, index) => {
          const hidden = flipped !== (index === 1);
          return <span key={index} aria-hidden={hidden} inert={hidden}
            className={cn("col-start-1 row-start-1 grid min-w-0 place-items-center rounded-3xl border bg-card p-6 shadow-panel [backface-visibility:hidden]", faceClassName)}
            style={{ transform: index && !reduced ? "rotateY(180deg)" : undefined, visibility: reduced && hidden ? "hidden" : undefined }}>
            {face}
          </span>;
        })}
      </motion.span>
    </button>
  );
}
