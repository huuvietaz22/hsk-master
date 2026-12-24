"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LoaderCircle, Plus, RotateCcw, Volume2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SheetContent, SheetFooter, SheetTitle } from "@/components/ui/sheet";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { VocabularyLookup } from "@/lib/study";
import { cn } from "@/lib/utils";

import { useTheme } from "@/components/layout/ThemeProvider";
import { pinyinSyllables, SentencePinyin } from "./Pinyin";
import { StudyLoginLink, useStudyUserId } from "./StudyAccess";

type LookupProps = { hanzi: string; onLogin?: () => void };
type SaveState = { saved: boolean; error: string; loginRequired?: boolean };

export function SaveCard({ hanzi, inSrs, compact = false, onLogin }: LookupProps & { inSrs: boolean; compact?: boolean }) {
  const router = useRouter();
  const userId = useStudyUserId();
  const [state, save, pending] = useActionState<SaveState>(async () => {
    if (!userId) return { saved: false, error: "", loginRequired: true };
    const fallback = "Chưa lưu được thẻ ôn tập.";
    try {
      const response = await fetch("/api/srs/add", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Expected-User": userId },
        body: JSON.stringify({ hanzi }),
      });
      if (response.status === 401 || response.status === 403) return { saved: false, error: "", loginRequired: true };
      const data: { inSrs?: boolean; error?: string } = await response.json();
      if (!response.ok || !data.inSrs) return { saved: false, error: data.error || fallback };
      router.refresh();
      return { saved: true, error: "" };
    } catch {
      return { saved: false, error: fallback };
    }
  }, { saved: false, error: "" });

  if (userId === undefined) return null;
  if (!userId || state.loginRequired) return (
    <StudyLoginLink className={compact ? "study-link text-xs" : "action w-full"} onNavigate={onLogin}>
      Đăng nhập để lưu vào SRS
    </StudyLoginLink>
  );

  const saved = inSrs || state.saved;
  const Icon = pending ? LoaderCircle : saved ? Check : state.error ? RotateCcw : Plus;
  const label = pending ? "Đang lưu…" : saved ? "Đã có trong SRS" : state.error ? "Thử lại" : "Lưu vào SRS";
  return (
    <form action={save} aria-live="polite">
      {state.error && !saved && !pending && <p role="alert" className="mb-1 text-xs text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending || saved} title={label}
        className={cn("h-11 w-full gap-2 rounded-xl hover:bg-primary-hover",
          compact && "h-9 gap-1.5 bg-primary-soft text-xs text-brand hover:bg-primary hover:text-primary-foreground",
          saved && "bg-muted text-success disabled:opacity-100")}>
        <Icon aria-hidden className={cn("size-4", pending && "motion-safe:animate-spin")} />
        {compact && saved ? "Đã lưu" : label}
      </Button>
    </form>
  );
}

type LookupResult = VocabularyLookup | { error: string; missing: boolean };

function LookupEntry({ hanzi, onLogin }: LookupProps) {
  const userId = useStudyUserId();
  const { settings: { showToneColors } } = useTheme();
  const [result, setResult] = useState<LookupResult | null>(null);
  const [audioFailed, setAudioFailed] = useState(false);
  const audio = useRef<ReturnType<typeof createChineseAudioPlayer> | null>(null);
  const word = result && !("error" in result) ? result : null;

  useEffect(() => {
    if (result) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function lookup() {
      const fallback = "Không thể tra từ. Vui lòng thử lại.";
      try {
        const query = new URLSearchParams({ hanzi });
        if (!userId) query.set("view", "public");
        const response = await fetch(`/api/vocab/lookup?${query}`, {
          signal, cache: "no-store", headers: userId ? { "X-Expected-User": userId } : undefined,
        });
        const data: VocabularyLookup | { error: string } = await response.json();
        if (signal.aborted) return;
        if ("error" in data || !response.ok) {
          setResult({ error: "error" in data ? data.error : fallback, missing: response.status === 404 });
        } else {
          setResult(data);
        }
      } catch {
        if (!signal.aborted) setResult({ error: fallback, missing: false });
      }
    }
    void lookup();
    return () => controller.abort();
  }, [hanzi, result, userId]);

  useEffect(() => () => {
    audio.current?.stop();
    audio.current = null;
  }, []);

  async function listen(text: string, audioUrl?: string | null) {
    const player = createChineseAudioPlayer({ text, audioUrl });
    audio.current = player;
    setAudioFailed(false);
    const played = await player.play().catch(() => false);
    if (audio.current === player) setAudioFailed(!played);
  }

  return (
    <>
      <div className="min-h-0 min-w-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-4 pt-12 pb-6 leading-relaxed wrap-anywhere min-[375px]:px-6">
        <header className="space-y-3">
          <div className="flex items-center gap-4">
            <SheetTitle className="min-w-0 font-zh-serif text-6xl leading-tight font-bold wrap-anywhere">
              <span className="sr-only">Tra từ </span><span lang="zh-CN">{hanzi}</span>
            </SheetTitle>
            <Button
              type="button"
              size="icon-lg"
              className="size-11 rounded-full bg-primary-soft text-brand hover:bg-primary hover:text-primary-foreground"
              aria-label={`Nghe phát âm ${hanzi}`}
              onClick={() => listen(hanzi, word?.audioUrl)}
            >
              <Volume2 aria-hidden className="size-5" />
            </Button>
          </div>
          {word && (
            <>
              <p lang="zh-Latn" className="flex flex-wrap gap-x-1.5 text-xl leading-relaxed font-medium">
                {pinyinSyllables(word.pinyin, word.toneNumbers, showToneColors)}
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="h-6 rounded-full bg-muted px-2.5">HSK 2.0 · {word.hsk2Level ? `Cấp ${word.hsk2Level}` : "Chưa xếp cấp"}</Badge>
                <Badge variant="secondary" className="h-6 rounded-full bg-muted px-2.5">HSK 3.0 · {word.hsk3Level ? `Cấp ${word.hsk3Level}` : "Chưa xếp cấp"}</Badge>
              </div>
              <p className="flex flex-wrap items-baseline gap-2 pt-1">
                <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Âm Hán Việt</span>
                <strong className="text-base font-semibold text-brand uppercase">{word.hanViet}</strong>
              </p>
            </>
          )}
        </header>

        {!result && (
          <div role="status" className="space-y-4 motion-safe:animate-pulse">
            <span className="sr-only">Đang tra từ…</span>
            <div className="h-6 w-1/3 rounded-lg bg-muted" />
            <div className="h-4 w-2/3 rounded-lg bg-muted" />
            <div className="h-32 rounded-2xl bg-muted" />
          </div>
        )}
        {result && "error" in result && (
          <div className="space-y-3 border-t border-border pt-5">
            <p role="status" className="leading-relaxed text-muted-foreground">{result.error}</p>
            {!result.missing && (
              <Button type="button" variant="outline" className="h-10 rounded-xl px-4" onClick={() => setResult(null)}>
                <RotateCcw aria-hidden /> Thử lại
              </Button>
            )}
          </div>
        )}
        {word && (
          <>
            <section className="space-y-2 border-t border-border pt-5">
              <h3 className="font-semibold">Nghĩa tiếng Việt</h3>
              <p className="text-base leading-relaxed">{word.meaningVi}</p>
              <p className="text-xs text-muted-foreground">{word.partOfSpeech}</p>
            </section>
            <section className="space-y-2 rounded-2xl bg-muted p-4 leading-relaxed">
              <h3 className="font-semibold">Chiết tự bộ thủ</h3>
              <p className="font-medium">{word.radical}</p>
              <p>{word.mnemonic}</p>
            </section>
            <section className="space-y-3">
              <h3 className="font-semibold">Ví dụ</h3>
              {word.examples.slice(0, 2).map((example, index) => (
                <div key={index} className="flex items-start gap-2 border-border not-last:border-b not-last:pb-4">
                  <div className="min-w-0 flex-1 space-y-1 leading-relaxed">
                    <p lang="zh-CN" className="font-zh-sans text-lg">{example.zh}</p>
                    <p lang="zh-Latn" className="leading-relaxed font-medium text-muted-foreground"><SentencePinyin text={example.py} colored={showToneColors} /></p>
                    <p>{example.vi}</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-lg"
                    className="rounded-full text-brand hover:bg-primary-soft hover:text-brand"
                    aria-label={`Nghe câu ví dụ ${index + 1}`}
                    onClick={() => listen(example.zh, example.audioUrl)}
                  >
                    <Volume2 aria-hidden className="size-4.5" />
                  </Button>
                </div>
              ))}
            </section>
          </>
        )}
      </div>
      {audioFailed && <p role="alert" className="px-6 py-3 text-destructive">Không phát được âm thanh. Hãy thử nghe lại.</p>}
      {word && (
        <SheetFooter className="shrink-0 border-t border-border px-6 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <SaveCard hanzi={word.hanzi} inSrs={word.inSrs} onLogin={onLogin} />
        </SheetFooter>
      )}
    </>
  );
}

export function LookupDrawer({ hanzi, onLogin }: LookupProps) {
  return (
    <SheetContent
      side="right"
      className="min-w-0 gap-0 overflow-hidden border-border bg-card text-foreground duration-300 ease-out data-[side=right]:h-dvh data-[side=right]:w-[400px] data-[side=right]:max-w-full data-[side=right]:sm:max-w-full data-[side=right]:data-ending-style:translate-x-full data-[side=right]:data-starting-style:translate-x-full"
    >
      <LookupEntry key={hanzi} hanzi={hanzi} onLogin={onLogin} />
    </SheetContent>
  );
}
