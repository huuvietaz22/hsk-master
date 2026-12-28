import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpen, BookOpenCheck, CheckCircle2, Layers, LibraryBig } from "lucide-react";
import { optionalUserId } from "@/lib/auth-guard";
import { getHskOverview } from "@/lib/hsk";
import { cn } from "@/lib/utils";
import { ProgressFill } from "@/components/motion/ProgressFill";

export const metadata = { title: "Lộ trình HSK" };

export default async function HskPage({ searchParams }: PageProps<"/hsk">) {
  const { level, unit } = await searchParams;
  if (typeof unit === "string" && unit) redirect(`/hsk/${encodeURIComponent(unit)}`);
  const userId = await optionalUserId();
  const { levels, targetHskLevel, dueCount } = await getHskOverview(userId);
  const selected = levels.find((item) => item.level === Number(level)) ?? levels[targetHskLevel - 1] ?? levels[0];
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Lộ trình HSK</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Chọn cấp độ để xem bài học và số từ đã thuộc.</p>
        </div>
        <Link href="/hsk/review" className="action btn-3d"><Layers size={18} /> Ôn tập SRS
          <span className="rounded-full bg-on-cta/10 px-2 py-0.5 font-mono text-xs" aria-label={`${dueCount} thẻ đến hạn`}>{dueCount}</span>
        </Link>
      </header>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-6" aria-label="Cấp độ HSK">
        {levels.map(({ level, total, mastered }) => {
          const active = level === selected.level;
          const percent = total ? 100 * mastered / total : 0;
          const label = total ? `Đã thuộc ${mastered} trên ${total} từ` : "Chưa có từ vựng";
          return (
            <Link key={level} href={`/hsk?level=${level}`} scroll={false} aria-current={active ? "page" : undefined}
              aria-label={`HSK ${level} · ${label}`} title={label}
              className={cn("panel p-3.5 transition-colors hover:border-brand/50 sm:p-4", active && "border-brand/75 ring-1 ring-brand/30")}>
              <span className="flex flex-wrap items-center justify-between gap-1.5">
                <span className={cn("text-sm font-semibold", active && "text-brand")}>HSK {level}</span>
                {total > 0 && <span className={cn("rounded-full bg-muted px-2 py-1 font-mono text-xs tabular-nums", active && "bg-primary-soft")}>{mastered}/{total}</span>}
              </span>
              {total ? <span aria-hidden="true" className="mt-4 block h-1.5 overflow-hidden rounded-full bg-track">
                <ProgressFill percent={percent} />
              </span> : <span className="mt-3 block text-xs text-muted-foreground">Chưa có dữ liệu</span>}
            </Link>
          );
        })}
      </nav>
      <section aria-label={`Danh sách bài học HSK ${selected.level}`}>
        <div className="mb-4 flex items-baseline gap-3">
          <h2 className="section-title">HSK {selected.level}</h2>
          <span className="text-sm text-muted-foreground">{selected.units.length} bài học</span>
        </div>
        {selected.units.length === 0 ? (
          <div className="panel flex flex-col items-center gap-3 px-5 py-16 text-center">
            <LibraryBig className="text-muted-foreground" size={32} />
            <h3 className="font-semibold">HSK {selected.level} chưa có bài học</h3>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Nội dung sẽ được nạp ở Giai đoạn 2. Bạn có thể chọn cấp độ khác hoặc ôn lại các từ đã lưu.</p>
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
                  <span className={cn("flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium",
                    item.completed && "bg-success/10", item.started && !item.completed && "bg-primary-soft")}>
                    {item.completed && <CheckCircle2 size={14} className="text-success" />}
                    {item.completed ? "Hoàn thành" : item.started ? "Đang học" : "Chưa học"}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.topic}</p>
                </div>
                <div className="mt-auto flex items-center gap-2 border-t pt-4 text-[13px]">
                  <BookOpenCheck size={17} className="text-muted-foreground" />{item.total} từ vựng · Đã thuộc {item.mastered}
                  <ArrowRight size={18} className="ml-auto text-brand transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
