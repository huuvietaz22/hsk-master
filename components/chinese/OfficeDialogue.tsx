"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { LoaderCircle, Square, Volume2 } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { DialogueTurn, Example, Voice } from "@/lib/types";
import { cn } from "@/lib/utils";
import { RubyWord } from "./RubyWord";
import { UnitSentence } from "./UnitSentence";
import { VoiceRecorderButton } from "./VoiceRecorderButton";

const modes = ["Đủ chữ + Pinyin", "Ẩn Pinyin", "Nghe mù"];

function TurnAudio({ line, turn, voice }: { line: DialogueTurn; turn: number; voice: Voice }) {
  const text = line.zh;
  // Bản thu sẵn chỉ ứng với giọng của nhân vật trong bài.
  const audioUrl = voice === line.voice ? line.audioUrl : undefined;
  const player = useMemo(() => createChineseAudioPlayer({ text, audioUrl, voice }), [text, audioUrl, voice]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);

  const active = status === "playing" || status === "loading";
  const gender = voice === "male" ? "nam" : "nữ";
  const label = `${active ? "Dừng nghe" : "Nghe"} giọng ${gender}, lượt ${turn}`;
  return (
    <div className="max-w-full">
      <button type="button" aria-label={label} title={label}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-xl border px-2.5 text-[13px] font-medium transition-colors hover:bg-muted sm:px-3 sm:text-sm",
          voice === line.voice && "text-brand",
          active && "border-brand bg-primary-soft text-brand",
        )}
        onClick={() => active ? player.stop() : void player.play()}
      >
        {status === "loading" ? <LoaderCircle aria-hidden size={17} className="motion-safe:animate-spin" />
          : active ? <Square aria-hidden size={15} /> : <Volume2 aria-hidden size={17} />}
        Giọng {gender}
      </button>
      {status === "error" && <p role="alert" className="mt-1 max-w-28 text-xs text-destructive">Không phát được. Hãy thử lại.</p>}
    </div>
  );
}

export function OfficeDialogue({ lines, phrases }: { lines: DialogueTurn[]; phrases: Example[] }) {
  const { settings } = useTheme();
  const [mode, setMode] = useState(0);
  const blind = mode === 2;
  const speakers = Array.from(new Set(lines.map((line) => line.speaker)));
  const display = { showPinyin: mode === 0, showToneColors: settings.showToneColors };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div role="group" aria-label="Mức hỗ trợ hội thoại"
        className="sticky top-16 z-10 grid grid-cols-[1.5fr_1fr_1fr] gap-1 rounded-2xl border bg-muted p-1 shadow-sm sm:grid-cols-3">
        {modes.map((label, i) => (
          <button key={label} type="button" aria-pressed={mode === i} onClick={() => setMode(i)}
            className="min-h-10 rounded-xl px-1 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-card aria-pressed:text-brand aria-pressed:shadow-sm sm:text-sm">
            {label}
          </button>
        ))}
      </div>
      <ol className="panel divide-y px-4 sm:px-6" aria-label="Các lượt hội thoại">
        {lines.map((line, i) => (
          <li key={i} className={cn("py-5", blind && "flex flex-wrap items-center justify-between gap-3")}>
            <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium">
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Lượt {i + 1}</span>
              {blind ? `Người nói ${speakers.indexOf(line.speaker) + 1}`
                : <RubyWord text={line.speaker} showPinyin={false} className="max-w-full text-base font-medium wrap-anywhere" />}
            </div>
            {!blind && <UnitSentence sentence={line} {...display} />}
            <div className={cn("flex min-w-0 flex-wrap items-start gap-2", !blind && "mt-4")}>
              <TurnAudio line={line} turn={i + 1} voice={line.voice} />
              <TurnAudio line={line} turn={i + 1} voice={line.voice === "male" ? "female" : "male"} />
              {!blind && <VoiceRecorderButton targetText={line.zh} />}
            </div>
          </li>
        ))}
      </ol>
      {!blind && phrases.length > 0 && (
        <section className="panel p-4 sm:p-6">
          <h2 className="section-title">Cụm từ cần nhớ</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {phrases.map((phrase, i) => (
              <li key={i} className="min-w-0 rounded-xl bg-muted px-4 pt-2 pb-4">
                <UnitSentence sentence={phrase} {...display} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
