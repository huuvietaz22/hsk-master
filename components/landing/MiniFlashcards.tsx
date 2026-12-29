"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Layers3, RotateCcw } from "lucide-react";
import { pinyinSyllables } from "@/components/chinese/Pinyin";
import { FlipCard } from "@/components/motion/FlipCard";
import { TiltCard } from "@/components/motion/TiltCard";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { motion } from "framer-motion";
import { ListenButton } from "@/components/chinese/ListenButton";
import { sampleWords } from "./samples";

export function MiniFlashcards({ audio }: { audio: Record<string, string | null> }) {
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const reduced = useMotionReduced();
  const word = sampleWords[index];
  const total = sampleWords.length;
  function goTo(target: number) {
    setBack(false);
    setIndex((target + total) % total);
  }
  return (
    <section id="hoc-thu" tabIndex={-1} aria-label="Học thử với thẻ từ HSK 1"
      className="landing-section relative isolate mx-auto w-full min-w-0 max-w-[27rem] rounded-3xl"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          goTo(index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}>
      <div aria-hidden className="absolute inset-x-5 top-1 bottom-2 -z-20 rotate-[5deg] rounded-3xl bg-[var(--deck-back)]" />
      <div aria-hidden className="absolute inset-x-4 inset-y-1 -z-10 -rotate-[3.5deg] rounded-3xl bg-[var(--deck-mid)]" />
      <TiltCard disabled={back}>
        <div className="trial-card relative rounded-3xl border bg-card p-3.5 sm:p-5">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-brand"><Layers3 size={15} aria-hidden /> HSK 1</span>
              <span className="text-sm font-medium text-muted-foreground" aria-live="polite">Thẻ {index + 1}/{total}</span>
            </div>
            <ListenButton text={word.hanzi} audioUrl={audio[word.hanzi]} compact />
          </div>
          <FlipCard flipped={back} spring onFlip={() => setBack((side) => !side)}
            faceClassName="border-0 px-1 py-3 shadow-none sm:px-2"
            front={
              <span className="flex min-w-0 flex-col items-center gap-5">
                <motion.span key={word.hanzi} lang="zh-Hans" className="flex gap-2 sm:gap-3"
                  initial={reduced ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduced ? 0 : 0.18 }}>
                  {Array.from(word.hanzi).map((character, i) => <span key={i} className="hanzi-cell hanzi-display">{character}</span>)}
                </motion.span>
                <span className="inline-flex items-center gap-2 text-sm font-medium text-brand"><RotateCcw size={16} aria-hidden /> Lật thẻ xem nghĩa</span>
              </span>
            }
            back={
              <span className="flex w-full min-w-0 flex-col items-center gap-2 wrap-anywhere">
                <span lang="zh-Hans" className="font-zh-serif text-3xl font-semibold">{word.hanzi}</span>
                <span lang="zh-Latn" className="flex flex-wrap justify-center gap-x-1.5 text-xl font-medium sm:text-2xl">{pinyinSyllables(word.pinyin, word.toneNumbers, true)}</span>
                <strong className="text-lg">{word.meaningVi}</strong>
                <span className="w-full rounded-2xl bg-muted px-3 py-2.5 text-sm leading-relaxed">
                  <span lang="zh-Hans" className="block text-xl">{word.example}</span>
                  <span className="block text-muted-foreground">{word.translation}</span>
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">{word.note}</span>
              </span>
            }
          />
          <div className="flex items-center justify-between gap-1 border-t pt-3">
            <button className="icon-button border" type="button" aria-label="Thẻ trước" onClick={() => goTo(index - 1)}><ArrowLeft size={18} aria-hidden /></button>
            <div className="flex items-center max-[350px]:hidden">
              {sampleWords.map((item, i) => <button type="button" key={item.hanzi} aria-label={`Đến thẻ ${i + 1}`} aria-current={i === index ? "step" : undefined}
                onClick={() => goTo(i)} className="grid size-11 place-items-center rounded-xl">
                <span className={`h-2 w-3 rounded-full motion-safe:transition-transform ${index === i ? "scale-x-200 bg-primary" : "bg-control-border/60"}`} />
              </button>)}
            </div>
            <button className="icon-button bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" type="button"
              aria-label={index === total - 1 ? "Ôn lại từ đầu" : "Thẻ tiếp theo"} onClick={() => goTo(index + 1)}>
              {index === total - 1 ? <RotateCcw size={18} aria-hidden /> : <ArrowRight size={18} aria-hidden />}
            </button>
          </div>
        </div>
      </TiltCard>
    </section>
  );
}
