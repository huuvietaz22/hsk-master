"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, LoaderCircle, RotateCcw, Volume2 } from "lucide-react";
import { createChineseAudioPlayer } from "@/lib/audio";
import { pinyinSyllables } from "@/components/chinese/Pinyin";

export type SampleWord = {
  hanzi: string; pinyin: string; toneNumbers: string; meaningVi: string;
  radical: string; mnemonic: string; audioUrl: string | null;
};

function Pronunciation({ word }: { word: SampleWord }) {
  const { hanzi, audioUrl } = word;
  const player = useMemo(() => createChineseAudioPlayer({ text: hanzi, audioUrl }), [hanzi, audioUrl]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {status === "error" && <span role="alert" className="text-xs text-destructive">Chưa phát được. Thử lại nhé.</span>}
      <button type="button" title="Nghe phát âm" aria-label={`Nghe phát âm ${hanzi}`} disabled={status === "loading"}
        onClick={() => { player.stop(); void player.play(); }}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-brand transition-colors hover:bg-primary hover:text-primary-foreground">
        {status === "loading" ? <LoaderCircle size={20} className="motion-safe:animate-spin" /> : <Volume2 size={21} />}
      </button>
    </div>
  );
}

export function MiniFlashcards({ words }: { words: SampleWord[] }) {
  const [index, setIndex] = useState(0);
  const [back, setBack] = useState(false);
  const word = words[index];
  const total = words.length;
  function goTo(target: number) {
    setBack(false);
    setIndex((target + total) % total);
  }
  if (!word) return null;
  return (
    <div className="relative isolate mx-auto w-full max-w-[31rem]" role="group" aria-label="Thẻ từ HSK 1"
      onKeyDown={(event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          goTo(index + (event.key === "ArrowLeft" ? -1 : 1));
        }
      }}>
      <div aria-hidden className="absolute inset-x-4 inset-y-6 -z-20 rotate-[6deg] rounded-[1.6rem] bg-[var(--deck-back)]" />
      <div aria-hidden className="absolute inset-x-3 inset-y-4 -z-10 -rotate-[4deg] rounded-[1.6rem] bg-[var(--deck-mid)]" />
      <div className="trial-card rounded-[1.5rem] border bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-brand">HSK 1</span>
            <span className="font-mono text-xs tabular-nums text-muted-foreground" aria-live="polite">{index + 1} / {total}</span>
          </div>
          <Pronunciation key={word.hanzi} word={word} />
        </div>
        <button type="button" className="relative my-2 block w-full rounded-2xl [perspective:1100px]" aria-pressed={back}
          aria-keyshortcuts="Space Enter ArrowLeft ArrowRight" onClick={() => setBack(!back)}>
          <span key={word.hanzi} className="grid min-h-64 w-full [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-500"
            style={{ transform: back ? "rotateY(180deg)" : "rotateY(0deg)" }}>
            <span aria-hidden={back} className="trial-card-face relative flex min-w-0 flex-col items-center justify-center gap-6 px-2">
              <span aria-hidden className="practice-grid absolute inset-0 opacity-70" />
              <span lang="zh-CN" className={`relative font-zh-sans leading-tight font-semibold wrap-anywhere ${word.hanzi.length > 3 ? "text-5xl sm:text-6xl" : "text-7xl sm:text-8xl"}`}>{word.hanzi}</span>
              <span className="relative inline-flex items-center gap-2 text-[13px] text-muted-foreground"><RotateCcw size={15} /> Lật thẻ xem nghĩa</span>
            </span>
            <span aria-hidden={!back} className="trial-card-face is-back flex min-w-0 flex-col items-center justify-center gap-2 py-4 wrap-anywhere">
              <span lang="zh-CN" className="font-zh-sans text-4xl leading-snug font-semibold">{word.hanzi}</span>
              <span lang="zh-Latn" className="flex flex-wrap justify-center gap-x-1.5 text-xl font-medium">{pinyinSyllables(word.pinyin, word.toneNumbers, true)}</span>
              <span className="text-lg font-semibold">{word.meaningVi}</span>
              <span className="mt-2 block w-full space-y-1 rounded-xl bg-muted px-4 py-3 text-left text-sm leading-relaxed">
                <span className="block font-medium">Bộ thủ · {word.radical}</span>
                <span className="block text-muted-foreground">Chiết tự · {word.mnemonic}</span>
              </span>
              <span className="text-xs text-muted-foreground">Lật về mặt chữ</span>
            </span>
          </span>
        </button>
        <div className="flex items-center justify-between gap-1 border-t pt-3">
          <button className="icon-button size-11 border" type="button" aria-label="Thẻ trước" disabled={total < 2} onClick={() => goTo(index - 1)}><ArrowLeft size={19} /></button>
          <div className="flex items-center">
            {words.map((item, i) => <button type="button" key={item.hanzi} aria-label={`Đến thẻ ${i + 1}`} aria-current={i === index ? "step" : undefined}
              onClick={() => goTo(i)} className="grid h-10 w-6 place-items-center rounded-lg max-[360px]:w-5 sm:w-7">
              <span className={`block h-2 rounded-full transition-all ${index === i ? "w-5 bg-primary" : "w-2 bg-foreground/20"}`} />
            </button>)}
          </div>
          <button className="icon-button size-11 bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground" type="button"
            aria-label={index === total - 1 ? "Ôn lại từ đầu" : "Thẻ tiếp theo"} disabled={total < 2} onClick={() => goTo(index + 1)}>
            {index === total - 1 ? <RotateCcw size={19} /> : <ArrowRight size={19} />}
          </button>
        </div>
      </div>
    </div>
  );
}
