"use client";

import { useTheme } from "@/components/layout/ThemeProvider";
import type { GrammarPoint } from "@/lib/types";
import { ListenButton } from "./ListenButton";
import { UnitSentence } from "./UnitSentence";

export function UnitGrammar({ grammar }: { grammar: GrammarPoint[] }) {
  const { settings } = useTheme();
  if (!grammar.length) return <p className="panel p-5 text-center text-muted-foreground">Bài học này chưa có ngữ pháp.</p>;
  return (
    <div className="reading-copy space-y-5">
      {grammar.map((point, index) => (
        <article key={index} className="panel p-4 sm:p-6">
          <header className="space-y-2 rounded-xl bg-primary-soft p-4 sm:p-5">
            <p className="text-xs font-semibold tracking-wide text-brand uppercase">Cấu trúc {index + 1}</p>
            <h2 className="section-title text-balance wrap-anywhere">{point.pattern}</h2>
          </header>
          <p className="mt-4 text-base leading-7">{point.explanationVi}</p>
          <ul aria-label="Ví dụ" className="mt-4 divide-y border-t">
            {point.examples.map((example, i) => (
              <li key={i} className="flex items-start justify-between gap-3 py-4 last:pb-0">
                <UnitSentence sentence={example} showToneColors={settings.showToneColors}
                  showPinyin={settings.showPinyin} showTranslation={settings.showTranslation} />
                <ListenButton text={example.zh} audioUrl={example.audioUrl} subject={`Câu ví dụ ${i + 1}`} compact />
              </li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}
