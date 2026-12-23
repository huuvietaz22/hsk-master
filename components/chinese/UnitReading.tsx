"use client";

import { useState } from "react";
import { Headphones, Volume2 } from "lucide-react";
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
  const [{ index, request }, setPlayback] = useState<{ index: number | null; request: number }>({
    index: null, request: 0,
  });
  const selected = index === null ? null : reading.paragraphs[index];

  function listen(index: number | null) {
    // Mỗi lần bấm nghe, kể cả cùng một câu, đều phát lại từ đầu.
    setPlayback((previous) => ({ index, request: previous.request + 1 }));
  }

  return (
    <article className="mx-auto max-w-2xl space-y-4 pb-24">
      <div
        role="group"
        aria-label="Tùy chọn hiển thị bài đọc"
        className="panel sticky top-16 z-20 ml-auto flex w-fit max-w-full items-center justify-between gap-2 px-3 py-1 text-xs font-medium shadow-sm sm:gap-5 sm:px-4"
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
          <h2 className="section-title text-balance wrap-anywhere sm:text-xl">{reading.title}</h2>
          <button type="button" className="study-link min-h-10" onClick={() => listen(null)}>
            <Headphones aria-hidden size={18} /> Nghe toàn bài
          </button>
        </header>
        <div className="divide-y">
          {reading.paragraphs.map((line, i) => (
            <section
              key={i}
              aria-label={`Câu ${i + 1}`}
              aria-current={i === index || undefined}
              className="scroll-my-40 py-5 last:pb-0"
            >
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
                    "inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors hover:bg-muted",
                    i === index && "border-transparent bg-primary-soft text-brand",
                  )}
                  onClick={() => listen(i)}
                >
                  <Volume2 aria-hidden size={18} /> Nghe câu {i + 1}
                </button>
                <VoiceRecorderButton targetText={line.zh} />
              </div>
            </section>
          ))}
        </div>
      </div>
      <AudioPlayerBar
        key={request}
        text={selected ? selected.zh : reading.paragraphs.map((line) => line.zh).join("\n")}
        audioUrl={selected ? selected.audioUrl : reading.audioUrl}
        autoPlay={request > 0}
      />
    </article>
  );
}
