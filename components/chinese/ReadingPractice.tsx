"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Headphones, SlidersHorizontal } from "lucide-react";
import type { Sentence, Voice } from "@/lib/types";
import { useTheme } from "@/components/layout/ThemeProvider";
import { Switch } from "@/components/ui/switch";
import { AudioPlayerBar } from "./AudioPlayerBar";
import { RubyWord } from "./RubyWord";
import { VoiceRecorderButton } from "./VoiceRecorderButton";

interface PracticeLine extends Sentence {
  speaker?: string;
  voice?: Voice;
}

const options = [
  ["showPinyin", "Pinyin"], ["showToneColors", "Màu thanh điệu"], ["showTranslation", "Bản dịch"],
] as const;

export function ReadingPractice({ lines, title }: { lines: PracticeLine[]; title: string }) {
  const { settings, changeSettings } = useTheme();
  const [index, setIndex] = useState(0);
  const [playRequest, setPlayRequest] = useState(0);
  const [customize, setCustomize] = useState(false);
  const line = lines[index];
  if (!line) return null;

  function step(direction: number) {
    setPlayRequest(0);
    setIndex((index + direction + lines.length) % lines.length);
  }

  return (
    <section aria-label={title} className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 className="section-title mr-auto min-w-0 flex-[1_0_9rem] text-balance">{title}</h2>
        <div className="ml-auto flex shrink-0 items-center gap-1">
        <button type="button" onClick={() => setCustomize(!customize)} className="icon-button" aria-expanded={customize} aria-label="Tùy chọn hiển thị" title="Tùy chọn hiển thị"><SlidersHorizontal size={17} /></button>
        {lines.length > 1 && <div className="flex items-center gap-0.5">
          <button className="icon-button size-8" onClick={() => step(-1)} aria-label="Câu trước"><ChevronLeft size={18} /></button>
          <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">{index + 1} / {lines.length}</span>
          <button className="icon-button size-8" onClick={() => step(1)} aria-label="Câu tiếp theo"><ChevronRight size={18} /></button>
        </div>}
        </div>
      </div>
      {customize && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl bg-muted p-3 text-xs">
        {options.map(([key, label]) => <label key={key} className="flex items-center gap-2">
          <Switch checked={settings[key]} onCheckedChange={(value) => changeSettings({ [key]: value })} aria-label={label} />{label}
        </label>)}
      </div>}
      <div aria-live="polite" className="mx-auto my-8 max-w-2xl text-center">
        {line.speaker && <p className="mb-4 font-zh-sans text-sm text-muted-foreground" lang="zh-CN">{line.speaker}</p>}
        <div className="flex flex-wrap items-end justify-center gap-x-1 gap-y-4 sm:gap-x-2" lang="zh-CN">
          {line.words.map((word, i) => <RubyWord key={i} {...word} showPinyin={settings.showPinyin} showToneColors={settings.showToneColors} className="text-2xl sm:text-[28px]" />)}
        </div>
        {settings.showTranslation && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{line.vi}</p>}
      </div>
      <div className="flex flex-wrap items-start justify-center gap-2 sm:gap-3">
        <button className="inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium hover:bg-muted" onClick={() => setPlayRequest((value) => value + 1)}>
          <Headphones size={17} /> Nghe mẫu
        </button>
        <VoiceRecorderButton targetText={line.zh} />
      </div>
      {playRequest > 0 && <AudioPlayerBar key={playRequest} text={line.zh} audioUrl={line.audioUrl} voice={line.voice} autoPlay onClose={() => setPlayRequest(0)} />}
    </section>
  );
}
