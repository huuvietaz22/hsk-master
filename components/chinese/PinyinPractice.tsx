"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, LoaderCircle, RotateCcw, Volume2 } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { Switch } from "@/components/ui/switch";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { HskWord } from "@/lib/hsk-types";
import { gradePinyin } from "@/lib/pinyin";
import { RubyWord } from "./RubyWord";
import { StudyLoginLink, useStudyUserId } from "./StudyAccess";

type Grade = ReturnType<typeof gradePinyin>;
type Feedback = Grade & { saving?: boolean; error?: string };

function Pronunciation({ hanzi, audioUrl }: Pick<HskWord, "hanzi" | "audioUrl">) {
  const player = useMemo(() => createChineseAudioPlayer({ text: hanzi, audioUrl }), [hanzi, audioUrl]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);

  return (
    <div className="mt-3">
      <button type="button" className="icon-button size-11 rounded-full bg-primary-soft text-brand hover:text-brand"
        aria-label="Nghe phát âm" title="Nghe phát âm" onClick={() => { player.stop(); void player.play(); }}>
        {status === "loading" ? <LoaderCircle aria-hidden size={20} className="motion-safe:animate-spin" />
          : <Volume2 aria-hidden size={20} />}
      </button>
      {status === "error" && <p role="alert" className="mt-2 text-sm text-destructive">Không phát được âm thanh. Hãy thử nghe lại.</p>}
    </div>
  );
}

export function PinyinPractice({ words }: { words: HskWord[] }) {
  const { settings } = useTheme();
  const userId = useStudyUserId();
  const [loginRequired, setLoginRequired] = useState(false);
  const canSave = !!userId && !loginRequired;
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [withTones, setWithTones] = useState(true);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const hint = useId();
  const word = words[index];
  if (!word) return <p className="panel p-5 text-center text-muted-foreground">Chưa có từ vựng để luyện gõ Pinyin.</p>;

  const correctCount = score + (feedback?.correct ? 1 : 0);
  const last = index + 1 === words.length;

  async function check() {
    if (saving.current || !answer.trim()) return;
    const result = gradePinyin(word.toneNumbers, answer, withTones);
    if (result.correct || !canSave) {
      setFeedback(result);
      return;
    }

    // Hiện đáp án ngay; máy chủ chấm lại trước khi ghi vào sổ lỗi sai.
    saving.current = true;
    setFeedback({ ...result, saving: true });
    const fallback = "Chưa lưu được vào Sổ lỗi sai.";
    try {
      const response = await fetch("/api/hsk/pinyin", {
        method: "POST", headers: { "Content-Type": "application/json", "X-Expected-User": userId ?? "" },
        body: JSON.stringify({ hanzi: word.hanzi, answer, withTones }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 401 || response.status === 403) {
        setLoginRequired(true);
        setFeedback(result);
        return;
      }
      const data: Grade | { error: string } = await response.json();
      if (!response.ok || "error" in data) {
        setFeedback({ ...result, error: "error" in data ? data.error : fallback });
      } else {
        setFeedback(data);
      }
    } catch {
      setFeedback({ ...result, error: fallback });
    } finally {
      saving.current = false;
    }
  }

  function next() {
    setScore(last ? 0 : correctCount);
    setIndex(last ? 0 : index + 1);
    setAnswer("");
    setFeedback(null);
    input.current?.focus();
  }

  return (
    <section aria-label="Luyện gõ Pinyin" className="panel mx-auto max-w-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
        <p className="text-muted-foreground tabular-nums">Từ {index + 1} / {words.length} · Đúng {correctCount}</p>
        <label className="flex min-h-9 items-center gap-2">
          <Switch aria-label="Kèm số thanh" checked={withTones} onCheckedChange={setWithTones} disabled={!!feedback} />
          Kèm số thanh
        </label>
      </div>
      <div className="my-7 text-center">
        <h3 aria-live="polite" className="section-title text-xl text-balance wrap-anywhere sm:text-2xl">{word.meaningVi}</h3>
        <Pronunciation hanzi={word.hanzi} audioUrl={word.audioUrl} />
      </div>
      <form className="mx-auto max-w-md space-y-4" onSubmit={(event) => {
        event.preventDefault();
        if (feedback?.saving) return;
        if (feedback) next();
        else void check();
      }}>
        <div>
          <label className="block text-sm font-medium">
            Gõ Pinyin {withTones ? "kèm số thanh" : "không dấu"}
            <input ref={input} aria-describedby={hint} value={answer} onChange={(event) => setAnswer(event.target.value)}
              readOnly={!!feedback} maxLength={200} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
              placeholder={withTones ? "Ví dụ: ni3 hao3" : "Ví dụ: ni hao"}
              className="mt-2 h-12 w-full min-w-0 rounded-xl border border-input bg-background px-3 font-mono text-base font-normal read-only:bg-muted" />
          </label>
          <p id={hint} className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {withTones && "Dùng số 5 cho thanh nhẹ. "}Có thể gõ <code>v</code> hoặc <code>u:</code> thay cho <code>ü</code>.
          </p>
        </div>
        <div role="status" aria-atomic="true">
          {feedback && <div className="space-y-2 rounded-xl bg-muted p-4 text-center text-sm">
            <p className="font-semibold">{feedback.correct ? "Chính xác!" : "Chưa đúng."}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <RubyWord text={word.hanzi} pinyin={word.pinyin} toneNumbers={word.toneNumbers} showToneColors={settings.showToneColors} />
              <p>Đáp án: <span lang="zh-Latn" className="font-mono text-base wrap-anywhere">{feedback.correctAnswer}</span></p>
            </div>
            {!feedback.correct && !feedback.error && userId !== undefined && <p className="text-muted-foreground">
              {!canSave ? <><StudyLoginLink>Đăng nhập</StudyLoginLink> để lưu các từ gõ sai vào Sổ lỗi sai.</>
                : feedback.saving ? "Đang lưu vào Sổ lỗi sai…" : "Đã lưu vào Sổ lỗi sai."}
            </p>}
            {last && <p className="font-medium">Bạn đã gõ đúng {correctCount}/{words.length} từ trong lượt này.</p>}
          </div>}
        </div>
        {feedback?.error && <div role="alert" className="text-center text-sm text-destructive">
          {feedback.error} <button type="button" className="study-link" onClick={check}>Thử lưu lại</button>
        </div>}
        <button type="submit" className="action w-full disabled:opacity-60" disabled={!answer.trim() || feedback?.saving}>
          {!feedback ? "Kiểm tra" : last ? <><RotateCcw aria-hidden size={16} /> Luyện lại</>
            : <>Từ tiếp theo <ArrowRight aria-hidden size={16} /></>}
        </button>
      </form>
    </section>
  );
}
