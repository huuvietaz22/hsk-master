import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, BookOpenCheck, CheckCircle2, Layers, LibraryBig } from "lucide-react";
import { optionalUserId } from "@/lib/auth-guard";
import { getHskOverview } from "@/lib/hsk";
import { cn } from "@/lib/utils";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { NextLessonLink } from "@/components/layout/ContinueLesson";

export const metadata = { title: "Lộ trình HSK" };

export default async function HskPage({ searchParams }: PageProps<"/hsk">) {
  const { level, unit } = await searchParams;
  if (typeof unit === "string" && unit) redirect(`/hsk/${encodeURIComponent(unit)}`);
  const userId = await optionalUserId();
  const { levels, targetHskLevel, dueCount } = await getHskOverview(userId);
  const selected = levels.find((item) => item.level === Number(level)) ?? levels[targetHskLevel - 1] ?? levels[0];
  const completed = selected.units.filter((item) => item.completed).length;
  return (
    <div className="space-y-6">
      <header className="panel flex flex-wrap items-center justify-between gap-5 bg-linear-to-br from-card to-primary-soft p-5 sm:p-6">
        <div>
          <h1 className="page-title">Lộ trình HSK</h1>
          <p className="mt-2 text-base leading-relaxed text-muted-foreground">{!userId ? "Chọn cấp độ và mở một bài để học thử."
            : dueCount ? `Bạn có ${dueCount} thẻ đến hạn ôn tập.` : "Chưa có thẻ đến hạn ôn tập."}</p>
        </div>
        {userId && dueCount > 0 ? (
          <Link href="/hsk/review" className="action btn-3d max-sm:w-full"><Layers size={18} aria-hidden /> Ôn ngay</Link>
        ) : <NextLessonLink units={selected.units} target={selected.level} />}
        {userId && selected.units.length > 0 && <div className="w-full space-y-2 border-t pt-4">
          <div className="flex flex-wrap justify-between gap-2 text-sm font-medium">
            <span>Tiến độ HSK {selected.level}</span><span className="tabular-nums">{completed}/{selected.units.length} bài hoàn thành</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-track" aria-hidden><ProgressFill percent={100 * completed / selected.units.length} /></div>
        </div>}
      </header>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6" aria-label="Cấp độ HSK">
        {levels.map(({ level, total, mastered }) => {
          const active = level === selected.level;
          const percent = total ? 100 * mastered / total : 0;
          const label = total ? userId ? `Đã thuộc ${mastered} trên ${total} từ` : `${total} từ vựng` : "Chưa có từ vựng";
          return (
            <Link key={level} href={`/hsk?level=${level}`} scroll={false} aria-current={active ? "page" : undefined}
              aria-label={`HSK ${level} · ${label}`} title={label}
              className={cn("panel p-3.5 transition-colors hover:border-brand/50 sm:p-4", active && "border-brand/75 ring-1 ring-brand/30")}>
              <span className="flex flex-wrap items-center justify-between gap-1.5">
                <span className={cn("text-sm font-semibold", active && "text-brand")}>HSK {level}</span>
                {userId && total > 0 && <span className={cn("rounded-full bg-muted px-2 py-1 font-mono text-xs tabular-nums", active && "bg-primary-soft")}>{mastered}/{total}</span>}
              </span>
              {userId && total ? <span aria-hidden="true" className="mt-4 block h-1.5 overflow-hidden rounded-full bg-track">
                <ProgressFill percent={percent} />
              </span> : <span className="mt-3 block text-xs text-muted-foreground">{total ? label : "Chưa có dữ liệu"}</span>}
            </Link>
          );
        })}
      </nav>
      <section aria-label={`Danh sách bài học HSK ${selected.level}`}>
        <div className="mb-4 flex flex-wrap items-center gap-x-3">
          <h2 className="section-title">HSK {selected.level}</h2>
          <span className="text-sm text-muted-foreground">{selected.units.length} bài học</span>
          {!dueCount && selected.units.length > 0 && <Link href="/hsk/review" className="study-link ml-auto min-h-11">
            <Layers size={16} aria-hidden /> {userId ? "Ôn tập SRS" : "Đăng nhập để ôn SRS"}
          </Link>}
        </div>
        {selected.units.length === 0 ? (
          <div className="panel flex flex-col items-center gap-3 px-5 py-16 text-center">
            <LibraryBig className="text-muted-foreground" size={32} />
            <h3 className="font-semibold">HSK {selected.level} chưa có bài học</h3>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground">Bạn có thể chọn cấp độ khác hoặc ôn lại các từ đã lưu.</p>
            <Link className="study-link mt-2" href="/hsk/review">Đến phần ôn tập <ArrowRight size={16} /></Link>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {selected.units.map((item) => (
              <Link key={item.slug} href={`/hsk/${encodeURIComponent(item.slug)}`}
                className="panel group flex flex-col gap-5 p-5 transition-colors hover:border-brand/50 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-brand uppercase">
                    <BookOpen size={17} /> Bài {String(item.orderIndex).padStart(2, "0")}
                  </span>
                  {userId && <span className={cn("flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium",
                    item.completed && "bg-success/10", item.started && !item.completed && "bg-primary-soft")}>
                    {item.completed && <CheckCircle2 size={14} className="text-success" />}
                    {item.completed ? "Hoàn thành" : item.started ? "Đang học" : "Chưa học"}
                  </span>}
                </div>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.topic}</p>
                </div>
                <div className="mt-auto space-y-3 border-t pt-4 text-sm">
                  <div className="flex items-center gap-2">
                    <BookOpenCheck size={17} aria-hidden className="text-muted-foreground" />
                    {userId && item.total ? `Đã thuộc ${item.mastered}/${item.total} từ` : `${item.total} từ vựng`}
                    <ArrowRight size={18} aria-hidden className="ml-auto text-brand motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </div>
                  {userId && item.total > 0 && <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-track"><ProgressFill percent={100 * item.mastered / item.total} /></div>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
