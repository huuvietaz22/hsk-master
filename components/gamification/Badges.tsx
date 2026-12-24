import { Award, BookOpenCheck, CheckCircle2, Flame, GraduationCap, LockKeyhole, Rocket } from "lucide-react";
import type { BadgeProgress } from "@/lib/gamification";

const icons = { start: Rocket, streak: Flame, exam: BookOpenCheck, scholar: GraduationCap };

export function Badges({ badges }: { badges: BadgeProgress[] }) {
  const earned = badges.filter((badge) => badge.unlocked).length;
  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2"><Award size={21} className="text-brand" aria-hidden /> Huy hiệu của bạn</h2>
        <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-brand">{earned}/{badges.length}</span>
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {badges.map(({ key, title, value, target, unit, remaining, unlocked }) => {
          const Icon = icons[key];
          return (
            <li key={key} className={`flex items-start gap-3 rounded-xl border p-3.5 ${unlocked ? "border-brand/25 bg-primary-soft/50" : "border-dashed"}`}>
              <span className={`grid size-11 shrink-0 place-items-center rounded-full ${unlocked ? "bg-primary-soft text-brand ring-2 ring-brand/20" : "bg-muted text-muted-foreground opacity-65"}`}>
                <Icon size={22} aria-hidden />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <h3 className={`text-sm font-semibold ${unlocked ? "" : "text-muted-foreground"}`}>{title}</h3>
                  {unlocked ? <CheckCircle2 aria-label="Đã mở khóa" size={16} className="shrink-0 text-success" /> : <LockKeyhole aria-label="Chưa mở khóa" size={15} className="shrink-0 text-muted-foreground" />}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">{unlocked ? `Đã đạt mốc ${target} ${unit}`
                  : key === "streak" ? `${value}/${target} ngày · Cần thêm ${remaining} ngày liên tiếp`
                    : `${value}/${target} · Còn thiếu ${remaining} ${unit}`}</p>
                <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                  <div className={`h-full rounded-r-full ${unlocked ? "bg-success" : "bg-brand/60"}`} style={{ width: `${Math.min(100, 100 * value / target)}%` }} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
