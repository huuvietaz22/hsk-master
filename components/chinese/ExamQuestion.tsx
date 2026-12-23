"use client";

import { useEffect, useId, useMemo, useSyncExternalStore } from "react";
import { LoaderCircle, Play, RotateCcw, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { PublicQuestion } from "@/lib/exam-types";

const maxPlays = 2;
const maxLength = 4000;

type PlaybackProps = {
  plays: number;
  onPlayed: () => void;
  limited: boolean;
};

type ExamQuestionProps = PlaybackProps & {
  question: PublicQuestion;
  answer: string;
  onAnswer: (answer: string) => void;
};

function ListeningPrompt({ question, plays, onPlayed, limited }: PlaybackProps & {
  question: Extract<PublicQuestion, { skill: "listening" }>;
}) {
  const { audioUrl, voice } = question;
  const player = useMemo(() => createChineseAudioPlayer({ text: "", audioUrl, voice }), [audioUrl, voice]);
  const getStatus = () => player.getSnapshot().status;
  const status = useSyncExternalStore(player.subscribe, getStatus, getStatus);
  useEffect(() => player.stop, [player]);

  const exhausted = limited && plays >= maxPlays;
  const canPlay = (state: typeof status) => state === "paused" || (!exhausted && (state === "idle" || state === "error"));
  async function play() {
    // Đọc trực tiếp để chặn lần bấm thứ hai trước khi nút kịp cập nhật.
    const current = getStatus();
    if (!canPlay(current)) return;
    const started = await player.play();
    if (started && current !== "paused") onPlayed();
  }

  const Icon = status === "loading" ? LoaderCircle : status === "playing" ? Volume2 : plays || status === "error" ? RotateCcw : Play;
  const label = status === "loading" ? "Đang tải…" : status === "playing" ? "Đang phát"
    : status === "paused" ? "Nghe tiếp" : exhausted ? "Hết lượt nghe"
    : status === "error" ? "Thử lại" : plays ? "Nghe lại" : "Phát bài nghe";

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-muted p-4">
      <button type="button" className="action disabled:cursor-not-allowed disabled:opacity-70" disabled={!canPlay(status)} onClick={play}>
        <Icon aria-hidden className={status === "loading" ? "size-4 motion-safe:animate-spin" : "size-4"} />
        {label}
      </button>
      <span role="status" className="text-sm text-muted-foreground tabular-nums">
        {limited ? `Đã nghe ${plays}/${maxPlays} lượt` : "Không giới hạn lượt nghe"}
      </span>
      {status === "error" && <p role="alert" className="w-full text-sm text-destructive">Không phát được bài nghe.</p>}
    </div>
  );
}

export function ExamQuestion({ question, answer, onAnswer, ...playback }: ExamQuestionProps) {
  const id = useId();
  if (question.skill === "writing") {
    const reorder = question.type === "reorder";
    const words = reorder ? question.tokens : question.keywords;
    const count = answer.match(/\p{Script=Han}/gu)?.length ?? 0;
    return (
      <div className="grid min-w-0 gap-5 wrap-anywhere">
        <h3 className="section-title leading-relaxed">{question.question}</h3>
        <div>
          <p className="mb-2 text-sm text-muted-foreground">{reorder ? "Chọn từ để thêm vào cuối câu hoặc tự gõ." : "Từ khóa"}</p>
          <div className="flex flex-wrap gap-2">
            {words.map((word, index) => reorder ? (
              <Button key={index} type="button" variant="outline" disabled={answer.length + word.length > maxLength}
                className="h-auto min-h-11 max-w-full rounded-xl bg-card px-3 whitespace-pre-wrap hover:border-brand hover:bg-primary-soft"
                onClick={() => onAnswer(answer + word)}>
                <span className="sr-only">Thêm vào cuối câu: </span>
                <span lang="zh-CN" className="font-zh-sans text-lg">{word}</span>
              </Button>
            ) : (
              <span key={index} lang="zh-CN" className="max-w-full rounded-full bg-muted px-3 py-1 font-zh-sans text-lg whitespace-pre-wrap">{word}</span>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <label htmlFor={id} className="font-medium">Bài làm của bạn</label>
            <span id={`${id}-count`} className="text-muted-foreground"><span className="font-mono tabular-nums">{count}</span> chữ Hán</span>
          </div>
          <textarea id={id} lang="zh-CN" aria-describedby={`${id}-count`} rows={reorder ? 3 : 7} maxLength={maxLength}
            autoCorrect="off" spellCheck={false} autoCapitalize="off" autoComplete="off"
            className="block w-full resize-y rounded-xl border border-input bg-card p-4 font-zh-sans text-xl leading-loose focus:border-brand"
            value={answer} onChange={(event) => onAnswer(event.currentTarget.value)} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-5 wrap-anywhere">
      {question.skill === "listening" ? <ListeningPrompt question={question} {...playback} /> : (
        <p lang="zh-CN" className="mx-auto w-full max-w-2xl rounded-xl bg-muted p-4 font-zh-sans text-lg leading-loose whitespace-pre-wrap sm:p-5 sm:text-xl/loose">
          {question.passageZh}
        </p>
      )}
      <fieldset className="min-w-0">
        <legend lang="zh-CN" className="max-w-full font-zh-sans text-xl leading-relaxed font-medium whitespace-pre-wrap sm:text-2xl/relaxed">{question.question}</legend>
        <div className="mt-4 grid gap-3">
          {question.options.map((option, index) => (
            <label key={option} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand sm:px-4">
              <input className="peer sr-only" type="radio" name={id} value={option} checked={answer === option} onChange={() => onAnswer(option)} />
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold peer-checked:bg-primary peer-checked:text-primary-foreground">
                {String.fromCharCode(65 + index)}
              </span>
              <span lang="zh-CN" className="min-w-0 font-zh-sans text-lg leading-relaxed whitespace-pre-wrap sm:text-xl/relaxed">{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
