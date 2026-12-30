"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, ClipboardList, Layers, NotebookPen } from "lucide-react";
import { useRecentLesson } from "@/components/layout/ContinueLesson";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { ProgressFill } from "@/components/motion/ProgressFill";
import type { UnitProgress } from "@/lib/hsk-types";
import { lessonPlan } from "./progress";

interface PlanProps {
  units: UnitProgress[];
  target: number;
  lastReviewed: string | null;
  due: number;
  later: number;
  mistakes: number;
  exam: { href: string; title: string } | null;
}

export function StudyPlan({ units, target, lastReviewed, due, later, mistakes, exam }: PlanProps) {
  const recent = useRecentLesson();
  const { resume, next, newCount, completed } = lessonPlan(units, recent, lastReviewed);
  const course = `/hsk?level=${target}`;
  const actions = [
    { title: "Ôn thẻ FSRS", icon: Layers, count: due, href: "/hsk/review",
      detail: later ? `Đến hạn ngay · ${later} thẻ nữa trong hôm nay` : due ? "Thẻ đến hạn ngay" : "Chưa có thẻ đến hạn" },
    { title: "Xử lý lỗi sai", icon: NotebookPen, count: mistakes, href: "/toolbox?tab=mistakes", detail: "Lỗi chưa sửa trong 30 ngày qua" },
    { title: "Học bài mới", icon: BookOpen, count: newCount, href: next ? `/hsk/${encodeURIComponent(next.slug)}` : course,
      detail: next ? `HSK ${target} · Bài ${next.orderIndex}: ${next.title}` : `Không còn bài mới ở HSK ${target}` },
  ];
  return (
    <>
      <section className="panel review-hero flex min-w-0 flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-7">
        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><BookOpen size={20} aria-hidden /> Học tiếp ngay</h2>
          <p className="text-2xl leading-snug font-bold tracking-tight wrap-anywhere sm:text-3xl">
            {resume?.title ?? (completed ? `Bạn đã hoàn thành các bài HSK ${target}` : `HSK ${target} chưa có bài học`)}
          </p>
          {resume && <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-sm text-[var(--review-caption)]">
              <span>HSK {target} · Bài {resume.orderIndex}</span>
              <span className="tabular-nums">Đã thuộc {resume.mastered}/{resume.total} từ</span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-black/25 [&_[data-slot=progress-indicator]]:bg-[var(--review-ink)]">
              <ProgressFill percent={100 * resume.mastered / resume.total} drawOnView />
            </div>
          </div>}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={resume ? `/hsk/${encodeURIComponent(resume.slug)}` : course} className="action btn-3d max-sm:w-full">
            {resume ? resume.started || recent === resume.slug ? "Tiếp tục bài học" : "Bắt đầu bài học" : "Xem lộ trình HSK"}
            <ArrowRight size={17} aria-hidden />
          </Link>
          {exam && <Link href={exam.href} className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg text-sm underline-offset-4 hover:underline focus-visible:outline-current">
            <ClipboardList size={17} aria-hidden className="shrink-0" /><span className="wrap-anywhere">Thi lại: {exam.title}</span>
          </Link>}
        </div>
      </section>
      <section className="panel space-y-3 p-4 sm:p-5 lg:col-span-5" aria-label="Trung tâm điều phối ôn tập hôm nay">
        <h2 className="section-title">Ưu tiên hôm nay</h2>
        <ol className="space-y-2">
          {actions.map(({ title, icon: Icon, count, href, detail }, index) => {
            const priority = index === 0 && due > 0;
            return <li key={title}>
              <Link href={href} className={`flex min-h-16 items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors ${priority ? "border-transparent bg-cta text-on-cta hover:bg-cta-hover" : "hover:border-brand hover:bg-muted"}`}>
                <Icon size={18} aria-hidden className={priority ? "shrink-0" : "shrink-0 text-brand"} />
                <span className="min-w-0 flex-1">
                  <strong className="font-semibold">{index + 1}. {title}</strong>
                  <span className={`mt-0.5 block text-xs leading-relaxed wrap-anywhere ${priority ? "" : "text-muted-foreground"}`}>{detail}</span>
                </span>
                <AnimatedCounter value={count} className="text-lg font-semibold" />
                <ChevronRight size={16} className="shrink-0" aria-hidden />
              </Link>
            </li>;
          })}
        </ol>
      </section>
    </>
  );
}
