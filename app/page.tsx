import Link from "next/link";
import { optionalUserId } from "@/lib/auth-guard";
import { CalendarDays, ChevronRight, Layers, NotebookPen, WandSparkles } from "lucide-react";
import { InkLandscape } from "@/components/layout/InkLandscape";
import { ContinueLesson } from "@/components/layout/ContinueLesson";
import { StudyHeatmap } from "@/components/layout/StudyHeatmap";
import { BackupButton } from "@/components/chinese/BackupButton";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/study-log";
import { lastThirtyDays } from "@/lib/dashboard";
import { getHskOverview } from "@/lib/hsk";

function DailyGoal({ minutes, goal }: { minutes: number; goal: number }) {
  const percent = Math.min(100, Math.round(100 * minutes / Math.max(1, goal)));
  return (
    <div className="flex items-center gap-2.5 text-[13px]" title={`Đạt ${percent}% mục tiêu hôm nay`}>
      <svg viewBox="0 0 40 40" className="size-9 -rotate-90" aria-hidden="true" fill="none" strokeWidth="4">
        <circle cx="20" cy="20" r="17" className="stroke-foreground/10" />
        {percent > 0 && <circle cx="20" cy="20" r="17" stroke="var(--progress-ink)" pathLength="100" strokeLinecap="round" strokeDasharray={`${percent} 100`} />}
      </svg>
      <span>Mục tiêu hôm nay<br /><strong className="font-mono font-medium tabular-nums">{minutes} / {goal}</strong> phút</span>
    </div>
  );
}

export default async function Home() {
  const userId = await optionalUserId();
  const now = new Date();
  const keys = lastThirtyDays(now).map(dateKey);
  const [logs, overview, unresolved] = await Promise.all([
    userId ? prisma.studyLog.findMany({
      where: { userId, dateKey: { in: keys } }, omit: { id: true, userId: true },
    }) : [],
    getHskOverview(userId),
    userId ? prisma.mistakeNote.count({ where: { userId, resolved: false } }) : 0,
  ]);
  const byDay = new Map(logs.map((log) => [log.dateKey, log]));
  const days = keys.map((dateKey) => byDay.get(dateKey) ?? { dateKey, minutesStudied: 0, cardsReviewed: 0, unitsCompleted: 0 });
  const due = overview.dueCount;
  return (
    <div className="space-y-5 pb-16 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Góc học tập</h1>
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><CalendarDays size={16} />
          <time dateTime={dateKey(now)}>{now.toLocaleDateString("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time>
        </p>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="panel relative isolate flex min-h-[290px] flex-col items-start justify-between overflow-hidden bg-[var(--landscape-paper)] p-6 sm:p-8 lg:col-span-8">
          <InkLandscape />
          <div className="absolute inset-0 bg-linear-to-r from-[var(--landscape-paper)] via-[var(--landscape-paper)]/80 via-40% to-transparent to-75% sm:via-[var(--landscape-paper)]/55" />
          <ContinueLesson units={overview.levels.flatMap((level) => level.units)} target={overview.targetHskLevel} />
          <div className="relative mt-6">
            {userId ? <DailyGoal minutes={days[days.length - 1].minutesStudied} goal={overview.dailyGoalMinutes} /> : (
              <p className="text-sm"><Link href="/login" className="study-link">Đăng nhập</Link> để lưu tiến độ học tập.</p>
            )}
          </div>
        </section>
        <section className="panel flex flex-col p-6 lg:col-span-4">
          <div className="flex items-center justify-between"><h2 className="section-title">Ôn tập SRS</h2><Layers size={21} className="text-brand" /></div>
          <div className="my-5 flex flex-1 flex-col justify-center gap-2">
            <p className="flex items-baseline gap-3"><span className="font-mono text-5xl font-medium tabular-nums">{due}</span><span className="text-sm">thẻ đến hạn</span></p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{due ? "Mở từng thẻ để xem lại nghĩa và ví dụ." : "Tra từ và lưu vào SRS để ôn lại sau."}</p>
          </div>
          <Link href="/hsk/review" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-medium hover:bg-muted">
            {userId ? "Ôn ngay" : "Đăng nhập để ôn tập"} <ChevronRight size={16} />
          </Link>
        </section>
        <section className="panel p-5 sm:p-6 lg:col-span-12">
          <h2 className="section-title mb-4">Tiến độ từ vựng</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6">
            {overview.levels.map(({ level, mastered, total }) => {
              const percent = total ? Math.round(mastered * 100 / total) : 0;
              return <Link key={level} href={`/hsk?level=${level}`} title={`HSK ${level} · Đã thuộc ${mastered}/${total} từ`}
                className="space-y-2 rounded-xl border p-3 text-sm transition-colors hover:border-brand/50">
                <div className="flex flex-wrap items-center justify-between gap-1 font-medium">HSK {level}
                  <span className="font-mono text-xs tabular-nums">{total ? `${percent}%` : "–"}</span>
                </div>
                <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                  <div className="h-full rounded-r-full bg-[var(--progress-ink)]" style={{ width: `${percent}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">{total ? `${mastered}/${total} từ đã thuộc` : "Chưa có dữ liệu"}</p>
              </Link>;
            })}
          </div>
        </section>
        <StudyHeatmap days={days} />
        <section className="panel flex flex-col gap-3 p-5 sm:p-6 lg:col-span-4">
          <h2 className="section-title">Truy cập nhanh</h2>
          <Link href="/toolbox?tab=mistakes" className="flex min-h-10 items-center gap-2 text-sm hover:text-brand"><NotebookPen size={17} /> Sổ lỗi sai
            <span className="ml-auto rounded-full bg-muted px-2 py-1 font-mono text-xs" title="Chưa khắc phục">{unresolved}</span></Link>
          <Link href="/office?tab=polish" className="flex min-h-10 items-center gap-2 text-sm hover:text-brand"><WandSparkles size={17} /> Office Polisher <ChevronRight className="ml-auto" size={16} /></Link>
          <div className="mt-auto border-t pt-4">
            {userId ? <BackupButton className="w-full" /> : (
              <Link className="study-link text-sm" href="/register">Tạo tài khoản để sao lưu tiến độ</Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
