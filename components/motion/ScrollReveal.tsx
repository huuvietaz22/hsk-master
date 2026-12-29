"use client";

import { useEffect, type ReactNode } from "react";
import { inView, stagger, useAnimate } from "framer-motion";
import { useMotionReduced } from "./MotionProvider";

type Props = { children: ReactNode; className?: string; delay?: number; staggerChildren?: number; as?: "div" | "h1"; id?: string };

/** Đơn vị giây. Khi có stagger, chỉ animate các phần tử con trực tiếp, không thêm thẻ bọc. */
export function ScrollReveal({ children, className, delay = 0, staggerChildren = 0, as: Tag = "div", id }: Props) {
  const [scope, animate] = useAnimate<HTMLDivElement | HTMLHeadingElement>();
  const reduced = useMotionReduced();
  useEffect(() => {
    const node = scope.current;
    if (reduced || !node || !window.IntersectionObserver) return;
    const targets = staggerChildren > 0 ? Array.from(node.children) : [node];
    if (!targets.length) return;
    let stop: (() => void) | undefined;
    const unobserve = inView(node, () => {
      const controls = animate(targets, {
        opacity: [0, 1], transform: ["translateY(12px)", "translateY(0px)"],
      }, { duration: 0.24, ease: "easeOut", delay: stagger(staggerChildren, { startDelay: delay }) });
      stop = () => controls.complete();
    }, { margin: "0px 0px 16px 0px" });
    return () => { unobserve(); stop?.(); };
  }, [animate, delay, reduced, scope, staggerChildren]);
  return <Tag ref={scope} id={id} className={className}>{children}</Tag>;
}
