"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { pinyinSyllables } from "@/components/chinese/Pinyin";
import { useVisibleMotion } from "@/components/motion/useVisibleMotion";
import { stages } from "./samples";

export function VocabularyMarquee() {
  const { ref, canAnimate } = useVisibleMotion<HTMLElement>();
  const [paused, setPaused] = useState(false);
  return (
    <section ref={ref} className="landing-container flex items-center gap-3 py-6" aria-label="Từ vựng mẫu HSK 1 đến 6">
      <div className="vocab-viewport min-w-0 flex-1" data-paused={paused}>
        <div className="vocab-track" data-running={canAnimate && !paused}>
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0 gap-3 pr-3">
              {stages.map(({ word, py, tones, meaning }, i) => (
                <li key={word} className="flex w-[15.5rem] shrink-0 items-center gap-3 rounded-2xl border bg-card px-4 py-3">
                  <span lang="zh-Hans" className="font-zh-sans text-2xl font-medium">{word}</span>
                  <span className="min-w-0 flex-1 text-sm leading-relaxed">
                    <span lang="zh-Latn" className="flex gap-x-1 font-medium">{pinyinSyllables(py, tones, true)}</span>
                    <span className="text-muted-foreground">{meaning}</span>
                  </span>
                  <span className="rounded-lg bg-primary-soft px-2 py-1 text-xs font-semibold text-brand">HSK {i + 1}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <button type="button" aria-label={paused ? "Tiếp tục chạy từ vựng" : "Tạm dừng dải từ vựng"}
        title={paused ? "Tiếp tục" : "Tạm dừng"} onClick={() => setPaused(!paused)} className="icon-button border bg-card motion-reduce:hidden">
        {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      </button>
    </section>
  );
}
