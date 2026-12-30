import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight, BookOpenText, BriefcaseBusiness, ChevronRight, ClipboardList,
  Flame, Languages, Layers, NotebookPen, Trophy, WandSparkles, Zap,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth-guard";
import { getGamification, studyDates } from "@/lib/gamification";
import { getHskOverview } from "@/lib/hsk";
import { prisma } from "@/lib/prisma";
import { LandingPage } from "@/components/landing/LandingPage";
import { ContinueLesson } from "@/components/layout/ContinueLesson";
import { StudyHeatmap } from "@/components/layout/StudyHeatmap";
import { AnimatedCounter } from "@/components/motion/AnimatedCounter";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { BackupButton } from "@/components/chinese/BackupButton";
import { formatNumber, WeeklyLeaders } from "@/components/gamification/Ranking";

function ReviewStack() {
  return (
    <div aria-hidden className="pointer-events-none absolute top-6 right-[7%] -z-10 aspect-[4/5] w-[19%] max-w-16 sm:top-1/2 sm:w-[23%] sm:max-w-32 sm:-translate-y-1/2">
      <div className="absolute inset-0 -rotate-12 rounded-2xl border border-white/40 bg-white/25" />
      <div className="absolute inset-0 translate-x-1 rounded-2xl bg-[var(--review-caption)] shadow-lg" />
      <div className="absolute inset-0 flex translate-x-2 rotate-12 flex-col items-center justify-center gap-1 rounded-2xl bg-[var(--review-ink)] text-[var(--review-start)] shadow-xl">
        <span className="text-xs font-semibold sm:text-base">xué</span>
        <span className="font-zh-serif text-4xl leading-tight font-semibold sm:text-6xl">学</span>
      </div>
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
  const { levels, dueCount: due, dailyGoalMinutes: goal } = overview;
  const minutes = days[days.length - 1].minutesStudied;
  const totalWords = levels.reduce((sum, item) => sum + item.total, 0);
  const masteredWords = levels.reduce((sum, item) => sum + item.mastered, 0);
  const stats = [
    { label: "Từ đã thuộc", value: totalWords ? masteredWords : null, icon: Languages, tone: "bg-success/10 text-success-text", href: "/hsk" },
    { label: "Chuỗi ngày học", value: currentUser?.streak ?? 0, icon: Flame, tone: "bg-secondary-soft text-warning-text", href: "#lich-hoc" },
    { label: "Tổng XP", value: personal?.totalXp ?? 0, icon: Zap, tone: "bg-primary-soft text-brand", href: "/profile" },
    { label: "Hạng tuần", value: currentUser?.rank, icon: Trophy, tone: "bg-primary-soft text-brand", href: "/leaderboard" },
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
        <section className="panel review-hero relative isolate flex flex-col justify-center gap-4 overflow-hidden p-5 sm:p-7 lg:col-span-7">
          <ReviewStack />
          <div className="max-w-[68%] space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Layers aria-hidden size={19} /> Ôn tập hôm nay</h2>
            <p className="flex flex-wrap items-baseline gap-x-3"><AnimatedCounter value={due} className="text-5xl font-bold tracking-tight sm:text-6xl" /> thẻ đến hạn</p>
          </div>
          <p className="text-sm leading-relaxed text-[var(--review-caption)] sm:max-w-[65%]">
            {due ? "Lật thẻ và chọn mức độ ghi nhớ để lên lịch ôn tiếp theo." : "Đã hết thẻ đến hạn. Bạn có thể học thêm từ mới."}
          </p>
          <Link href={due ? "/hsk/review" : "/hsk"} className="action btn-3d mt-1 max-sm:w-full sm:self-start">
            {due ? "Ôn tập ngay" : "Học từ mới"} <ArrowRight size={18} aria-hidden />
          </Link>
        </section>
        <section className="panel flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-5">
          <ContinueLesson units={levels.flatMap((level) => level.units)} target={overview.targetHskLevel} />
          <div className="space-y-2 border-t pt-4">
            <div className="flex flex-wrap justify-between gap-1 text-sm">
              <span className="text-muted-foreground">Mục tiêu hôm nay</span>
              <strong className="font-medium tabular-nums">{minutes}/{goal} phút</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-track" aria-hidden><ProgressFill percent={100 * minutes / Math.max(1, goal)} drawOnView /></div>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-12 lg:gap-5">
          {stats.map(({ label, value, icon: Icon, tone, href }) => (
            <Link key={label} href={href} className="panel flex flex-col justify-between gap-3 p-4 transition-colors hover:border-brand sm:p-5">
              <h2 className="flex items-center justify-between gap-1 text-sm font-medium text-muted-foreground">
                {label}<span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}>
                  <Icon aria-hidden size={20} className={Icon === Flame && value ? "streak-flame fill-warning text-warning-text" : ""} />
                </span>
              </h2>
              {value == null ? <p className="text-sm font-semibold">{Icon === Trophy ? "Chưa có hạng" : "Chưa có dữ liệu"}</p>
                : <p className="text-2xl font-bold tracking-tight tabular-nums wrap-anywhere lg:text-3xl">
                  {Icon === Trophy ? `#${formatNumber(value)}` : <AnimatedCounter value={value} />}
                  {Icon === Flame && <span className="ml-1.5 text-sm font-medium text-muted-foreground">ngày</span>}
                  {Icon === Trophy && currentUser && <span className="ml-1.5 inline-block text-xs font-medium tracking-normal text-muted-foreground">{formatNumber(currentUser.weeklyXp)} XP</span>}
                </p>}
            </Link>
          ))}
        </div>
        <StudyHeatmap days={days} />
        <section className="panel p-5 sm:p-6 lg:col-span-5">
          <h2 className="section-title">Tiến độ từ vựng HSK</h2>
          <p className="mt-1 text-sm tabular-nums text-muted-foreground">{totalWords ? `${formatNumber(masteredWords)}/${formatNumber(totalWords)} từ đã thuộc · ${Math.round(100 * masteredWords / totalWords)}%` : "Chưa có học liệu"}</p>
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
        <section className="panel flex flex-col gap-3 p-5 sm:p-6 lg:col-span-7">
          <h2 className="section-title">Truy cập nhanh</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {shortcuts.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} className="flex min-h-14 items-center gap-2.5 rounded-xl border p-3 text-sm font-medium hover:bg-primary-soft">
                <Icon size={18} className="shrink-0 text-brand" aria-hidden />{label}<ChevronRight className="ml-auto shrink-0" size={16} aria-hidden />
              </Link>
            ))}
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <Link href="/toolbox?tab=mistakes" className="study-link min-h-11"><NotebookPen size={17} aria-hidden /> Sổ lỗi sai
              <span className="rounded-full bg-muted px-2 py-1 font-mono text-xs text-foreground" aria-label={`${unresolved} lỗi chưa khắc phục`}>{unresolved}</span>
            </Link>
            <BackupButton secondary />
          </div>
        </section>
        <WeeklyLeaders entries={top20} />
      </div>
    </div>
  );
}
