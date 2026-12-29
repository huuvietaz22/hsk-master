"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpenText } from "lucide-react";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { SentencePinyin } from "@/components/chinese/Pinyin";
import { stages } from "./samples";

export function Roadmap() {
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [selected, setSelected] = useState(0);
  const reduced = useMotionReduced();
  const stage = stages[selected];
  const level = selected + 1;

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = stages.length;
    const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1
      : event.key === "ArrowRight" ? (index + 1) % count
        : event.key === "ArrowLeft" ? (index + count - 1) % count : null;
    if (next === null) return;
    event.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <section id="lo-trinh" className="landing-section landing-container py-12 sm:py-16" aria-labelledby={`${id}-title`}>
      <p className="landing-kicker">Lộ trình HSK 1–6</p>
      <h2 id={`${id}-title`} className="landing-heading mt-3">Bạn muốn bắt đầu từ đâu?</h2>
      <div className="panel mt-7 p-3 sm:p-6">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1.5 sm:grid-cols-6" role="tablist" aria-label="Chọn cấp HSK">
          {stages.map((item, i) => (
            <button key={item.word} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={selected === i}
              aria-controls={`${id}-panel`} tabIndex={selected === i ? 0 : -1} ref={(node) => { tabs.current[i] = node; }}
              onClick={() => setSelected(i)} onKeyDown={(event) => navigate(event, i)}
              className="relative isolate min-h-11 rounded-xl text-sm font-medium text-muted-foreground hover:text-brand aria-selected:font-bold aria-selected:text-primary-foreground">
              {i === selected && <motion.span layoutId={`${id}-level-pill`} className="absolute inset-0 -z-10 rounded-xl bg-primary" aria-hidden
                transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }} />}
              HSK {i + 1}
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${selected}`} tabIndex={0} className="mt-5 rounded-xl">
          <AnimatePresence initial={false} mode="wait">
            <motion.div key={level} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.15, ease: "easeIn" } }}
              transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
              className="grid min-w-0 gap-5 md:grid-cols-2 md:items-stretch">
              <div className="flex flex-col items-start justify-center gap-3 px-2 py-3 sm:px-5">
                <h3 className="section-title">{stage.title}</h3>
                <p className="max-w-md text-base leading-relaxed text-muted-foreground">{stage.topic}</p>
                <Link className="action-secondary mt-2" href={`/hsk?level=${level}`}>Xem bài học HSK {level}<ArrowRight size={17} aria-hidden /></Link>
              </div>
              <div className="flex min-w-0 flex-col justify-center rounded-2xl bg-primary-soft p-5 sm:p-7">
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand"><BookOpenText size={17} aria-hidden /> Câu mẫu HSK {level}</p>
                <p lang="zh-Hans" className="reading-zh font-medium">{stage.zh}</p>
                <p lang="zh-Latn" className="mt-1 text-base font-medium wrap-anywhere"><SentencePinyin text={stage.pinyin} colored /></p>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">{stage.vi}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
