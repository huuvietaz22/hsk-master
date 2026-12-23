"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LoaderCircle, Square, Volume2 } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { Example, GrammarPoint } from "@/lib/types";
import { UnitSentence } from "./UnitSentence";

function ExampleAudio({ example, index }: { example: Example; index: number }) {
  const { zh, audioUrl } = example;
  const player = useMemo(() => createChineseAudioPlayer({ text: zh, audioUrl }), [zh, audioUrl]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);

  const active = status === "playing" || status === "loading";
  const label = `${active ? "Dừng nghe" : "Nghe"} câu ví dụ ${index + 1}`;
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="icon-button size-10 bg-primary-soft text-brand hover:text-brand"
        aria-label={label}
        title={label}
        onClick={() => active ? player.stop() : void player.play()}
      >
        {status === "loading" ? <LoaderCircle aria-hidden size={18} className="motion-safe:animate-spin" />
          : active ? <Square aria-hidden size={15} /> : <Volume2 aria-hidden size={18} />}
      </button>
      {status === "error" && <p role="alert" className="w-20 text-right text-xs text-destructive">Chưa phát được. Hãy thử lại.</p>}
    </div>
  );
}

export function UnitGrammar({ grammar }: { grammar: GrammarPoint[] }) {
  const { settings } = useTheme();
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {grammar.map((point, index) => (
        <article key={index} className="panel p-4 sm:p-6">
          <header className="space-y-2 rounded-xl bg-muted p-4 sm:p-5">
            <p className="text-xs font-semibold tracking-wide text-brand uppercase">Cấu trúc {index + 1}</p>
            <h3 className="section-title text-balance wrap-anywhere">{point.pattern}</h3>
          </header>
          <p className="mt-4 text-sm leading-7 sm:text-base">{point.explanationVi}</p>
          <ul aria-label="Ví dụ" className="mt-4 divide-y border-t">
            {point.examples.map((example, i) => (
              <li key={i} className="flex items-start justify-between gap-3 py-4 last:pb-0">
                <UnitSentence sentence={example} showToneColors={settings.showToneColors} />
                <ExampleAudio example={example} index={i} />
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
