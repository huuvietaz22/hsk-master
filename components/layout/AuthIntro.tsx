"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { SentencePinyin } from "@/components/chinese/Pinyin";
import { AcademyIllustration } from "@/components/landing/AcademyIllustration";
import { useVisibleMotion } from "@/components/motion/useVisibleMotion";

const phrases = [
  { topic: "Chào hỏi", zh: "很高兴认识你！", py: "Hěn gāoxìng rènshi nǐ!", vi: "Rất vui được biết bạn!" },
  { topic: "Trong cuộc họp", zh: "我们开始吧。", py: "Wǒmen kāishǐ ba.", vi: "Chúng ta bắt đầu nhé." },
  { topic: "Luyện nghe", zh: "请再说一遍。", py: "Qǐng zài shuō yí biàn.", vi: "Vui lòng nói lại một lần nữa." },
  { topic: "Tan làm", zh: "明天见！", py: "Míngtiān jiàn!", vi: "Hẹn gặp ngày mai!" },
];

export function AuthIntro() {
  const { ref, reduced, canAnimate } = useVisibleMotion<HTMLElement>();
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const phrase = phrases[index];
  useEffect(() => {
    if (paused || !canAnimate) return;
    const timer = window.setInterval(() => {
      // Không chuyển câu trong lúc nhập thông tin đăng nhập.
      if (!document.activeElement?.closest("form")) setIndex((i) => (i + 1) % phrases.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [canAnimate, paused]);
  function move(offset: number) {
    setPaused(true);
    setIndex((i) => (i + offset + phrases.length) % phrases.length);
  }

  return (
    <aside ref={ref} aria-label="Góc hội thoại" className="auth-intro relative isolate flex min-w-0 flex-col justify-center gap-4 overflow-hidden bg-primary-soft p-5 sm:p-7 lg:gap-5 lg:p-8">
      <div aria-hidden className="practice-grid pointer-events-none absolute inset-0 -z-10 opacity-60" />
      <div className="hidden lg:block">
        <p className="landing-kicker">Góc hội thoại</p>
        <h2 className="mt-2 text-[1.65rem] leading-snug font-bold tracking-tight text-heading-accent">Mỗi ngày một câu tiếng Trung</h2>
      </div>
      <div className="mx-auto hidden w-full max-w-[17rem] lg:block"><AcademyIllustration /></div>
      <div className="panel p-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
          <span className="text-brand">{phrase.topic}</span>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">{index + 1} / {phrases.length}</span>
        </div>
        <div className="mt-3 grid min-h-[7rem]" aria-live={paused || reduced ? "polite" : "off"}>
          <AnimatePresence initial={false}>
            <motion.div key={phrase.zh} className="col-start-1 row-start-1 min-w-0 space-y-1 wrap-anywhere"
              initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.15, ease: "easeIn" } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}>
              <p lang="zh-Hans" className="reading-zh font-medium">{phrase.zh}</p>
              <p lang="zh-Latn" className="text-base font-medium"><SentencePinyin text={phrase.py} colored /></p>
              <p className="text-base leading-relaxed text-muted-foreground">{phrase.vi}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t pt-2">
          <div className="flex gap-1.5" aria-hidden>{phrases.map(({ zh }, i) => (
            <span key={zh} className={`size-2 rounded-full ${index === i ? "bg-brand" : "bg-control-border/40"}`} />
          ))}</div>
          <div className="flex items-center">
            <button className="icon-button" type="button" aria-label="Câu trước" onClick={() => move(-1)}><ArrowLeft size={17} aria-hidden /></button>
            <button className="icon-button motion-reduce:hidden" type="button" onClick={() => setPaused(!paused)}
              aria-label={paused ? "Tiếp tục chuyển câu" : "Dừng chuyển câu"}>
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
            </button>
            <button className="icon-button" type="button" aria-label="Câu tiếp theo" onClick={() => move(1)}><ArrowRight size={17} aria-hidden /></button>
          </div>
        </div>
      </div>
    </aside>
  );
}
