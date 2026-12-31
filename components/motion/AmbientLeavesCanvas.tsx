"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { usePathname } from "next/navigation";
import { useAmbientEffect, type AmbientMode } from "./AmbientEffectProvider";
import { useMotionReduced } from "./MotionProvider";

// Tọa độ quanh gốc để phiến lá có thể nghiêng theo cả hai trục.
const shapes = {
  bamboo: {
    length: 43,
    outline: "M-19 6 Q-5 -9 21 -8 C6 -5 3 8 -19 6Z",
    fold: "M-19 6 Q1 2 21 -8 C6 -5 3 8 -19 6Z",
    veins: "M-22 7 Q-1 3 18 -7 M-10 4 L1 -4 M-5 3 L5 2",
    ink: "#227968", light: "#7FB497", vein: "#165947",
  },
  sakura: {
    length: 24,
    outline: "M0 12 C-6 7 -14 -4 -6 -11 Q-3 -13 0 -8 Q4 -13 7 -10 C13 -4 8 7 0 12Z",
    fold: "M0 12 Q4 2 0 -8 Q4 -13 7 -10 C13 -4 8 7 0 12Z",
    veins: "M0 11 Q1 2 -3 -4 M1 8 Q5 3 6 -2",
    ink: "#E8889A", light: "#FFCCCD", vein: "#C66378",
  },
  maple: {
    length: 33,
    outline: "M0 -17 L3 -9 6 -12 5 -3 12 -8 11 -3 16 -3 10 3 13 5 4 7 7 11 0 8 -7 11 -4 7 -13 5 -10 3 -16 -3 -11 -3 -12 -8 -5 -3 -6 -12 -3 -9Z",
    fold: "M0 -17 L3 -9 6 -12 5 -3 12 -8 11 -3 16 -3 10 3 13 5 4 7 7 11 0 8Z",
    veins: "M-2 16 Q1 7 0 -13 M0 6 L10 -5 M0 6 L-10 -5 M0 6 L9 4 M0 6 L-9 4",
    ink: "#C5482C", light: "#ED8D40", vein: "#99391D",
  },
};

const turn = 2 * Math.PI;
function particle(index: number, count: number) {
  const depth = Math.random();
  return {
    x: Math.random(), y: (index + Math.random()) / count,
    lastX: -40, lastY: -40,
    depth, speed: 12 + depth * 15, phase: Math.random() * turn,
    sway: 0.42 + Math.random() * 0.45, spin: (Math.random() - 0.5) * 0.55,
  };
}

function Leaves({ mode }: { mode: Exclude<AmbientMode, "off"> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useMotionReduced();
  // Đổi tốc độ tại chỗ, không tạo lại lá khi cài đặt hệ điều hành thay đổi.
  const speedFactor = useEffectEvent(() => reduced ? 0.5 : 1);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const shape = shapes[mode];
    const outline = new Path2D(shape.outline);
    const fold = new Path2D(shape.fold);
    const veins = new Path2D(shape.veins);
    let width = 0, height = 0, time = 0, last = 0, frame = 0;
    let leaves: ReturnType<typeof particle>[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = window.innerWidth < 768 ? 9 : 20;
      if (leaves.length !== count) leaves = Array.from({ length: count }, (_, i) => particle(i, count));
    }

    function draw(now: number) {
      if (document.hidden || !ctx) return;
      frame = requestAnimationFrame(draw);
      // Giới hạn trên màn hình tần số cao, giữ vận tốc độc lập với số khung hình.
      if (now - last < 15) return;
      const dt = Math.min((now - last) / 1000, 0.08) * speedFactor();
      last = now;
      time += dt;
      // Xóa mọi vị trí cũ trước khi vẽ để các lá giao nhau không bị cắt.
      for (const leaf of leaves) ctx.clearRect(leaf.lastX - 28, leaf.lastY - 28, 56, 56);
      for (const leaf of leaves) {
        leaf.y += dt * leaf.speed / (height + 80);
        if (leaf.y >= 1) {
          leaf.y -= 1;
          leaf.x = Math.random();
        }
        const wave = time * leaf.sway + leaf.phase;
        leaf.lastX = width * leaf.x + Math.sin(wave) * (12 + 23 * leaf.depth) + Math.sin(time * 0.24) * 16;
        leaf.lastY = leaf.y * (height + 80) - 40;
        const size = (14 + 10 * leaf.depth) / shape.length;
        const tilt = 0.8 + 0.2 * Math.cos(wave * 1.7);
        ctx.save();
        ctx.translate(leaf.lastX, leaf.lastY);
        ctx.rotate(leaf.phase + time * leaf.spin + Math.sin(wave) * 0.58);
        // Chỉ nghiêng theo chiều ngang của phiến lá để giữ chiều dài 14–24 px.
        if (mode === "bamboo") ctx.scale(size, size * tilt);
        else ctx.scale(size * tilt, size);
        ctx.globalAlpha = 0.55 + 0.35 * leaf.depth;
        ctx.fillStyle = shape.ink;
        ctx.fill(outline);
        ctx.fillStyle = shape.light;
        ctx.fill(fold);
        ctx.strokeStyle = shape.vein;
        ctx.lineWidth = 0.85;
        ctx.stroke(veins);
        ctx.restore();
      }
    }

    function visibility() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
    resize();
    visibility();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [mode]);

  return <canvas ref={ref} aria-hidden="true" className="ambient-leaves pointer-events-none fixed inset-0 z-40" />;
}

export function AmbientLeavesCanvas() {
  const path = usePathname();
  const { mode } = useAmbientEffect();
  if (mode === "off" || path.startsWith("/exam") || path.startsWith("/interview")) return null;
  return <Leaves mode={mode} />;
}
