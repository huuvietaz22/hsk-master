import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight, BookOpenText, BriefcaseBusiness, CalendarDays, ChevronRight, ClipboardList,
  Flame, Layers, NotebookPen, Trophy, WandSparkles, Zap,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth-guard";
import { getGamification, studyDates } from "@/lib/gamification";
import { getHskOverview } from "@/lib/hsk";
import { prisma } from "@/lib/prisma";
import { LandingPage } from "@/components/landing/LandingPage";
import { AcademyIllustration } from "@/components/landing/AcademyIllustration";
import { ContinueLesson } from "@/components/layout/ContinueLesson";
import { StudyHeatmap } from "@/components/layout/StudyHeatmap";
import { BackupButton } from "@/components/chinese/BackupButton";
import { formatNumber, WeeklyLeaders } from "@/components/gamification/Ranking";

function DailyGoal({ minutes, goal }: { minutes: number; goal: number }) {
  const percent = Math.min(100, Math.round(100 * minutes / Math.max(1, goal)));
  return (
    <div className="flex items-center gap-2.5 text-[13px]" title={`Đạt ${percent}% mục tiêu hôm nay`}>
      <svg viewBox="0 0 40 40" className="size-10 -rotate-90" aria-hidden="true" fill="none" strokeWidth="4">
        <circle cx="20" cy="20" r="17" className="stroke-foreground/10" />
        {percent > 0 && <circle cx="20" cy="20" r="17" stroke="var(--progress-ink)" pathLength="100" strokeLinecap="round" strokeDasharray={`${percent} 100`} />}
      </svg>
      <span>Mục tiêu hôm nay<br /><strong className="font-mono font-medium tabular-nums">{minutes} / {goal}</strong> phút</span>
    </div>
  );
}

const shortcuts = [
  { href: "/exam", label: "Phòng thi HSK", icon: ClipboardList },
  { href: "/office", label: "Tiếng Trung văn phòng", icon: BriefcaseBusiness },
  { href: "/toolbox", label: "Kho tra cứu", icon: BookOpenText },
  { href: "/office?tab=polish", label: "Chỉnh văn phong", icon: WandSparkles },
];

export default async function Home() {
  await connection();
  const session = await getCurrentSession();
  if (session?.user.status !== "ACTIVE") return <LandingPage />;
  const { id: userId, name } = session.user;
  const now = new Date();
  const keys = studyDates(30, now);
  const [logs, overview, unresolved, scores] = await Promise.all([
    prisma.studyLog.findMany({ where: { userId, dateKey: { in: keys } }, omit: { id: true, userId: true } }),
    getHskOverview(userId),
    prisma.mistakeNote.count({ where: { userId, resolved: false } }),
    getGamification(userId, now),
  ]);
  const byDay = new Map(logs.map((log) => [log.dateKey, log]));
  const days = keys.map((dateKey) => byDay.get(dateKey) ?? { dateKey, minutesStudied: 0, cardsReviewed: 0, unitsCompleted: 0 });
  const { currentUser, personal, today, top20 } = scores;
  const due = overview.dueCount;
  const totalWords = overview.levels.reduce((sum, item) => sum + item.total, 0);
  const masteredWords = overview.levels.reduce((sum, item) => sum + item.mastered, 0);
  const progress = totalWords ? Math.round(masteredWords * 100 / totalWords) : 0;
  const stats = [
    { label: "Chuỗi ngày học", value: `${formatNumber(currentUser?.streak ?? 0)} ngày`, icon: Flame, tone: "text-warning" },
    { label: "Tổng XP", value: formatNumber(personal?.totalXp ?? 0), icon: Zap, tone: "text-brand" },
    { label: "Hạng tuần này", value: currentUser?.rank ? `#${formatNumber(currentUser.rank)}` : "Chưa có hạng", icon: Trophy, tone: "text-success" },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title">Góc học tập</h1>
        <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><CalendarDays size={16} aria-hidden />
          <time dateTime={today}>{now.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time>
        </p>
      </header>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="panel relative isolate flex flex-col justify-between gap-7 overflow-hidden border-brand/20 bg-linear-to-br from-card to-primary-soft p-5 sm:p-7 lg:col-span-8">
          <div aria-hidden className="pointer-events-none absolute top-0 right-2 -z-10 hidden w-[30%] max-w-44 sm:block"><AcademyIllustration /></div>
          <div className="space-y-4 sm:w-[70%]">
            <div>
              <h2 className="text-xl font-bold tracking-tight wrap-anywhere sm:text-2xl">{name?.trim() ? `Chào ${name.trim()}!` : "Chào bạn!"}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{currentUser?.weeklyXp
                ? `Bạn đã tích lũy ${formatNumber(currentUser.weeklyXp)} XP trong 7 ngày qua.`
                : "Ôn một thẻ hoặc làm bài thi để ghi điểm tuần này."}</p>
            </div>
            <DailyGoal minutes={days[days.length - 1].minutesStudied} goal={overview.dailyGoalMinutes} />
          </div>
          <Link href="/leaderboard" className="block rounded-2xl border bg-card/90 p-3 transition-colors hover:border-brand/40 sm:p-4">
            <dl className="grid grid-cols-3 divide-x text-center">
              {stats.map(({ label, value, icon: Icon, tone }) => (
                <div key={label} className="flex flex-col items-center gap-1 px-1">
                  <dt className="flex flex-col items-center gap-1 text-[11px] text-muted-foreground sm:flex-row sm:gap-1.5 sm:text-xs">
                    <Icon aria-hidden size={16} className={tone} />{label}
                  </dt>
                  <dd className="text-sm font-bold tabular-nums wrap-anywhere sm:text-lg">{value}</dd>
                </div>
              ))}
            </dl>
          </Link>
        </section>
        <section className="panel flex flex-col p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center justify-between gap-2"><h2 className="section-title">Cần ôn SRS hôm nay</h2><Layers size={21} className="shrink-0 text-brand" aria-hidden /></div>
          <div className="my-6 flex flex-1 flex-col justify-center gap-3">
            <p className="flex flex-wrap items-baseline gap-x-3"><span className="text-5xl font-bold tracking-tight tabular-nums">{formatNumber(due)}</span><span className="text-sm">thẻ đến hạn</span></p>
            <p className="text-[13px] leading-relaxed text-muted-foreground">{due ? "Lật thẻ và chọn mức độ ghi nhớ để lên lịch ôn tiếp theo." : "Bạn không còn thẻ đến hạn. Hãy khám phá thêm từ mới."}</p>
          </div>
          <Link href={due ? "/hsk/review" : "/hsk"} className="action w-full">{due ? "Ôn ngay" : "Học từ mới"} <ArrowRight size={17} aria-hidden /></Link>
        </section>
        <section className="panel space-y-5 p-5 sm:p-6 lg:col-span-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-title">Tiến độ từ vựng HSK 1–6</h2>
            <p className="text-sm tabular-nums text-muted-foreground">{totalWords ? <>{formatNumber(masteredWords)} / {formatNumber(totalWords)} từ đã thuộc · <strong className="text-foreground">{progress}%</strong></> : "Chưa có học liệu"}</p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Tổng tiến độ từ vựng HSK 1–6" aria-valuenow={progress}>
            <div className="h-full rounded-r-full bg-success" style={{ width: `${progress}%` }} />
          </div>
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
        <section className="panel flex items-center bg-linear-to-br from-card to-primary-soft p-6 lg:col-span-7">
          <ContinueLesson units={overview.levels.flatMap((level) => level.units)} target={overview.targetHskLevel} />
        </section>
        <WeeklyLeaders entries={top20} />
        <StudyHeatmap days={days} />
        <section className="panel flex flex-col gap-2 p-5 sm:p-6 lg:col-span-4">
          <h2 className="section-title mb-1">Truy cập nhanh</h2>
          {shortcuts.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-10 items-center gap-2 text-sm hover:text-brand">
              <Icon size={17} aria-hidden />{label}<ChevronRight className="ml-auto" size={16} aria-hidden />
            </Link>
          ))}
          <Link href="/toolbox?tab=mistakes" className="flex min-h-10 items-center gap-2 text-sm hover:text-brand"><NotebookPen size={17} aria-hidden /> Sổ lỗi sai
            <span className="ml-auto rounded-full bg-muted px-2 py-1 font-mono text-xs" title="Chưa khắc phục">{unresolved}</span></Link>
          <div className="mt-auto border-t pt-4"><BackupButton className="w-full" /></div>
        </section>
      </div>
    </div>
  );
}
