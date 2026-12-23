"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Headphones, History, PenLine, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { modeNames, skillNames, skills, type ExamMode, type ExamSummary, type Skill } from "@/lib/exam-types";

const skillIcons = { listening: Headphones, reading: BookOpen, writing: PenLine };
const modeOptions = [
  { value: "full", label: modeNames.full },
  { value: "practice", label: "Luyện theo kỹ năng" },
] as const;
const attemptTime = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", hourCycle: "h23", hour: "2-digit", minute: "2-digit",
  day: "2-digit", month: "2-digit", year: "numeric",
});
const points = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

function Score({ score, maxScore }: { score: number; maxScore: number }) {
  return (
    <span className="font-mono font-medium whitespace-nowrap text-foreground tabular-nums">
      {points.format(score)}/{points.format(maxScore)}
    </span>
  );
}

export function ExamCard({ exam }: { exam: ExamSummary }) {
  const id = useId();
  const [practice, setPractice] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const { counts, bestScore, bestMaxScore, latestAttempt } = exam;
  const available = skills.filter((skill) => counts[skill] > 0);
  const activeSkill = selectedSkill && available.includes(selectedSkill) ? selectedSkill : available[0];
  const mode: ExamMode = practice && activeSkill ? activeSkill : "full";
  const action = mode === "full" ? "Vào phòng thi" : `Luyện ${skillNames[mode].toLowerCase()}`;

  return (
    <article className="panel flex h-full flex-col gap-4 p-4 sm:p-5 xl:p-6" aria-labelledby={`${id}-title`}>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge className="h-6 rounded-full bg-primary-soft px-3 font-semibold text-brand">HSK {exam.hskLevel}</Badge>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
            <Clock aria-hidden="true" size={16} /> {exam.durationMinutes} phút
          </span>
        </div>
        <h3 className="section-title wrap-anywhere" id={`${id}-title`}>{exam.title}</h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-[13px]" aria-label="Cấu trúc đề thi">
          {available.map((skill) => {
            const Icon = skillIcons[skill];
            return (
              <li key={skill} className="inline-flex items-center gap-1.5">
                <Icon aria-hidden="true" size={16} className="text-muted-foreground" />
                {skillNames[skill]}: {counts[skill]} câu
              </li>
            );
          })}
        </ul>
      </header>

      <div className="mt-auto flex min-h-16 flex-col justify-center gap-1.5 border-t pt-4 text-[13px] text-muted-foreground">
        {bestScore !== null && bestMaxScore !== null && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Trophy aria-hidden="true" size={16} className="text-warning" /> Điểm cao nhất:
            <Score score={bestScore} maxScore={bestMaxScore} />
          </p>
        )}
        {latestAttempt ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <History aria-hidden="true" size={16} />
            <span>Gần nhất: {modeNames[latestAttempt.mode]}</span>
            <Score score={latestAttempt.scoreTotal} maxScore={latestAttempt.maxScore} />
            <time dateTime={latestAttempt.createdAt} title="Giờ Việt Nam" className="text-xs tabular-nums">
              {attemptTime.format(new Date(latestAttempt.createdAt))}
            </time>
          </p>
        ) : (
          <p className="flex items-center gap-2"><History aria-hidden="true" size={16} /> Bạn chưa làm đề này.</p>
        )}
      </div>

      {available.length > 0 ? (
        <div className="space-y-3">
          <fieldset className="flex min-w-0 gap-1 rounded-xl bg-muted p-1">
            <legend className="sr-only">Chế độ làm bài cho {exam.title}</legend>
            {modeOptions.map(({ value, label }) => (
              <label key={value} htmlFor={`${id}-${value}`}
                className="relative flex min-h-10 grow cursor-pointer items-center justify-center rounded-lg px-2 text-center text-[13px] font-medium transition-colors hover:text-brand has-checked:bg-card has-checked:font-semibold has-checked:text-brand has-checked:shadow-xs has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:text-sm">
                <input type="radio" className="sr-only" name={`${id}-mode`} id={`${id}-${value}`} value={value}
                  checked={practice === (value === "practice")} onChange={() => setPractice(value === "practice")} />
                {label}
              </label>
            ))}
          </fieldset>
          {mode === "full" ? (
            <p className="flex min-h-11 items-center text-[13px] leading-5 text-muted-foreground">
              Làm trọn đề có tính giờ. Xem đáp án sau khi nộp bài.
            </p>
          ) : (
            <fieldset className="flex min-w-0 gap-2">
              <legend className="sr-only">Chọn kỹ năng luyện tập cho {exam.title}</legend>
              {available.map((skill) => (
                <label key={skill} htmlFor={`${id}-${skill}`}
                  className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-[13px] font-medium transition-colors hover:border-brand/50 has-checked:border-brand has-checked:bg-primary-soft has-checked:text-brand sm:text-sm">
                  <input type="radio" name={`${id}-skill`} id={`${id}-${skill}`} value={skill} className="size-3.5 accent-primary"
                    checked={mode === skill} onChange={() => setSelectedSkill(skill)} />
                  {skillNames[skill]}
                </label>
              ))}
            </fieldset>
          )}
          <Link className="action w-full" href={`/exam/${encodeURIComponent(exam.slug)}?mode=${mode}`}
            prefetch={false} aria-label={`${action}: ${exam.title}`}>
            {action} <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Đề này chưa có câu hỏi.</p>
      )}
    </article>
  );
}
