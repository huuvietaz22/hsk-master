import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight, BookOpenText, BriefcaseBusiness, ChevronRight, ClipboardList,
  Flame, Languages, NotebookPen, Trophy, WandSparkles, Zap,
} from "lucide-react";
import { requirePageUser } from "@/lib/auth-guard";
import { studyDates, xpRates } from "@/lib/gamification";
import { getDashboardOverview } from "@/lib/hsk";
import { getStudyStreak } from "@/lib/study-log";
import { prisma } from "@/lib/prisma";
import { StudyHeatmap } from "@/components/layout/StudyHeatmap";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { BackupButton } from "@/components/chinese/BackupButton";
import { formatNumber } from "@/components/gamification/Ranking";
import { GoalManager } from "./GoalManager";
import { readWordGoal } from "./goals";
import { StudyPlan } from "./StudyPlan";
import { SkillBreakdown } from "./SkillBreakdown";
import { skillBreakdown } from "./skills";

const shortcuts = [
  { href: "/exam", label: "Phòng thi HSK", icon: ClipboardList },
  { href: "/office", label: "Tiếng Trung văn phòng", icon: BriefcaseBusiness },
  { href: "/toolbox", label: "Kho tra cứu", icon: BookOpenText },
  { href: "/office?tab=polish", label: "Chỉnh văn phong", icon: WandSparkles },
];

export async function Dashboard() {
  await connection();
  const { id: userId, name } = await requirePageUser("/dashboard");
  const now = new Date();
  const keys = studyDates(30, now);
  const today = keys[keys.length - 1];
  const tomorrow = new Date(Date.parse(`${today}T00:00:00+07:00`) + 86_400_000);
  const since = new Date(`${keys[0]}T00:00:00+07:00`);
  const [logs, totals, streak, progress, mistakes, attempts, dailyWords] = await Promise.all([
    prisma.studyLog.findMany({ where: { userId, dateKey: { in: keys } }, omit: { id: true, userId: true } }),
    prisma.studyLog.aggregate({ where: { userId, dateKey: { lte: today } }, _sum: { cardsReviewed: true, unitsCompleted: true } }),
    getStudyStreak(userId),
    getDashboardOverview(userId, now, tomorrow),
    prisma.mistakeNote.count({ where: { userId, resolved: false, createdAt: { gte: since, lte: now } } }),
    prisma.examAttempt.findMany({
      where: { userId, createdAt: { lte: now } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { scoreBreakdownJson: true, createdAt: true, mode: true, exam: { select: { slug: true, title: true } } },
    }),
    readWordGoal(userId),
  ]);
  const byDay = new Map(logs.map((log) => [log.dateKey, log]));
  const days = keys.map((dateKey) => byDay.get(dateKey) ?? { dateKey, minutesStudied: 0, cardsReviewed: 0, unitsCompleted: 0 });
  const { levels, dueCount, targetHskLevel: target, dailyGoalMinutes: goal } = progress.overview;
  const units = levels[target - 1].units;
  const lastReviewed = units.filter((unit) => !unit.completed && progress.lastReviewByUnit.get(unit.slug))
    .sort((a, b) => (progress.lastReviewByUnit.get(b.slug) ?? 0) - (progress.lastReviewByUnit.get(a.slug) ?? 0))[0];
  const latest = attempts[0];
  const exam = latest && latest.createdAt >= since ? {
    title: latest.exam.title, href: `/exam/${encodeURIComponent(latest.exam.slug)}?mode=${latest.mode}`,
  } : null;
  const minutes = days[days.length - 1].minutesStudied;
  const totalXp = (totals._sum.cardsReviewed ?? 0) * xpRates.review + (totals._sum.unitsCompleted ?? 0) * xpRates.unit
    + attempts.length * xpRates.exam + progress.masteredCount * xpRates.mastered;
  const stats = [
    { label: "Từ đã thuộc", value: progress.masteredCount, icon: Languages, tone: "bg-success/10 text-success-text", href: "/hsk" },
    { label: "Chuỗi ngày học", value: streak, icon: Flame, tone: "bg-secondary-soft text-warning-text", href: "#lich-hoc" },
    { label: "Tổng XP", value: totalXp, icon: Zap, tone: "bg-primary-soft text-brand", href: "/profile" },
    { label: "Lượt thi thử", value: attempts.length, icon: ClipboardList, tone: "bg-primary-soft text-brand", href: "/exam" },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="page-title min-w-0 wrap-anywhere">Chào {name?.trim() || "bạn"}!</h1>
        <time className="text-sm text-muted-foreground first-letter:uppercase" dateTime={today}>
          {now.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </time>
      </header>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
        <StudyPlan target={target} units={units} lastReviewed={lastReviewed?.slug ?? null} due={dueCount}
          later={progress.dueLaterToday} mistakes={mistakes} exam={exam} />
        <GoalManager target={target} dailyWords={dailyWords} today={today}
          levels={levels.map(({ level, total }) => ({ level, total, learned: progress.learnedByLevel[level - 1] }))} />
        <SkillBreakdown {...skillBreakdown(attempts, progress.learnedCount, progress.masteredCount)} hasAttempts={attempts.length > 0} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-12 lg:gap-5">
          {stats.map(({ label, value, icon: Icon, tone, href }) => (
            <Link key={label} href={href} className="panel flex flex-col justify-between gap-3 p-4 transition-colors hover:border-brand sm:p-5">
              <h2 className="flex items-center justify-between gap-1 text-sm font-medium text-muted-foreground">
                {label}<span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}>
                  <Icon aria-hidden size={20} className={Icon === Flame && value ? "streak-flame fill-warning text-warning-text" : ""} />
                </span>
              </h2>
              <p className="text-2xl font-bold tracking-tight tabular-nums wrap-anywhere lg:text-3xl">
                <AnimatedCounter value={value} />
                {Icon === Flame && <span className="ml-1.5 text-sm font-medium text-muted-foreground">ngày</span>}
              </p>
            </Link>
          ))}
        </div>
        <StudyHeatmap days={days} />
        <section className="panel p-5 sm:p-6 lg:col-span-5">
          <h2 className="section-title">Tiến độ từ vựng HSK</h2>
          <p className="mt-1 text-sm text-muted-foreground">Số từ đã thuộc theo từng cấp</p>
          <ul className="mt-4">
            {levels.map(({ level, mastered, total }) => (
              <li key={level}>
                <Link href={`/hsk?level=${level}`} className="grid min-h-11 grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl text-sm transition-colors hover:bg-muted hover:text-brand">
                  <span className="font-semibold">HSK {level}</span>
                  {total > 0 ? <>
                    <span aria-hidden className="h-2 min-w-0 overflow-hidden rounded-full bg-track"><ProgressFill percent={100 * mastered / total} drawOnView /></span>
                    <span className="text-right text-xs tabular-nums text-muted-foreground">{formatNumber(mastered)}/{formatNumber(total)}
                      <strong className="ml-2 inline-block w-10 font-semibold text-foreground">{Math.round(100 * mastered / total)}%</strong>
                    </span>
                  </> : <span className="col-span-2 text-right text-xs text-muted-foreground">Chưa có dữ liệu</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel space-y-4 p-5 sm:p-6 lg:col-span-7">
          <h2 className="section-title">Truy cập nhanh</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {shortcuts.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex min-h-14 items-center gap-2.5 rounded-xl border p-3 text-sm font-medium hover:bg-primary-soft">
                <Icon size={18} className="shrink-0 text-brand" aria-hidden />{label}<ChevronRight className="ml-auto shrink-0" size={16} aria-hidden />
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <Link href="/toolbox?tab=mistakes" className="study-link min-h-11"><NotebookPen size={17} aria-hidden /> Sổ lỗi sai</Link>
            <BackupButton secondary />
          </div>
        </section>
        <section className="panel flex flex-col justify-center gap-4 p-5 sm:p-6 lg:col-span-5">
          <h2 className="section-title">Thời gian học hôm nay</h2>
          <p className="text-lg font-semibold tabular-nums">{minutes}/{goal} phút</p>
          <div className="h-2 overflow-hidden rounded-full bg-track" aria-hidden><ProgressFill percent={100 * minutes / Math.max(1, goal)} drawOnView /></div>
          <Link className="study-link min-h-11" href="/leaderboard"><Trophy size={17} aria-hidden /> Xếp hạng và huy hiệu <ArrowRight size={16} aria-hidden /></Link>
        </section>
      </div>
    </div>
  );
}
