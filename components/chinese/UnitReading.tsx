"use client";

import { useState } from "react";
import { Headphones, Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { useTheme } from "@/components/layout/ThemeProvider";
import { Switch } from "@/components/ui/switch";
import type { Reading } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AudioPlayerBar } from "./AudioPlayerBar";
import { UnitSentence } from "./UnitSentence";
import { VoiceRecorderButton } from "./VoiceRecorderButton";

const options = [
  ["showPinyin", "Pinyin"], ["showTranslation", "Dịch Việt"], ["showToneColors", "Màu thanh điệu"],
] as const;

export function UnitReading({ reading }: { reading: Reading }) {
  const { settings, changeSettings } = useTheme();
  const reduced = useMotionReduced();
  const [playing, setPlaying] = useState(false);
  const [{ index, request }, setPlayback] = useState<{ index: number | null; request: number }>({
    index: null, request: 0,
  });
  const selected = index === null ? null : reading.paragraphs[index];

  function listen(index: number | null) {
    // Mỗi lần bấm nghe, kể cả cùng một câu, đều phát lại từ đầu.
    setPlaying(false);
    setPlayback((previous) => ({ index, request: previous.request + 1 }));
  }

  return (
    <article className="reading-copy space-y-4">
      <div
        role="group"
        aria-label="Tùy chọn hiển thị bài đọc"
        className="panel shell-tools grid grid-cols-[1fr_1fr_1.35fr] items-start gap-1 px-2 py-2 text-sm font-medium sm:grid-cols-3 sm:items-center sm:gap-2 sm:px-4"
      >
        {options.map(([key, label]) => (
          <label key={key} className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 py-1 text-center sm:flex-row">
            <Switch checked={settings[key]} onCheckedChange={(value) => changeSettings({ [key]: value })} aria-label={label} />
            {label}
          </label>
        ))}
      </div>
      <div className="panel p-4 sm:p-7">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-brand uppercase">Shadowing · {reading.paragraphs.length} câu</p>
            <h2 className="section-title mt-1 wrap-anywhere">{reading.title}</h2>
          </div>
          <button type="button" className="action-secondary" onClick={() => listen(null)}>
            <Headphones aria-hidden size={18} /> {playing && index === null ? "Đang nghe toàn bài" : "Nghe toàn bài"}
          </button>
        </header>
        <div className="divide-y">
          {reading.paragraphs.map((line, i) => (
            <section
              key={i}
              aria-label={`Câu ${i + 1}`}
              aria-current={(i === index && playing) || undefined}
              className="relative isolate scroll-my-48 py-6"
            >
              <AnimatePresence initial={false}>
                {playing && i === index && <motion.span aria-hidden className="pointer-events-none absolute -inset-x-2 inset-y-1 -z-10 rounded-xl border-l-[3px] border-brand bg-primary-soft sm:-inset-x-4"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.18 }} />}
              </AnimatePresence>
              <UnitSentence
                sentence={line}
                showPinyin={settings.showPinyin}
                showTranslation={settings.showTranslation}
                showToneColors={settings.showToneColors}
              />
              <div className="mt-4 flex flex-wrap items-start gap-2">
                <button
                  type="button"
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-medium hover:bg-muted",
                    i === index && "border-brand/50 bg-card text-brand",
                  )}
                  onClick={() => listen(i)}
                >
                  <Volume2 aria-hidden size={18} /> {playing && index === i ? "Đang phát câu" : "Nghe câu"} {i + 1}
                </button>
                <VoiceRecorderButton targetText={line.zh} />
              </div>
            </section>
          ))}
        </div>
      </div>
      {request > 0 && <AudioPlayerBar
        key={request}
        onPlayingChange={setPlaying}
        onClose={() => { setPlaying(false); setPlayback({ index: null, request: 0 }); }}
        label={index === null ? "Toàn bài" : `Câu ${index + 1}`}
        text={selected ? selected.zh : reading.paragraphs.map((line) => line.zh).join("\n")}
        audioUrl={selected ? selected.audioUrl : reading.audioUrl}
        autoPlay
      />}
    </article>
  );
}
