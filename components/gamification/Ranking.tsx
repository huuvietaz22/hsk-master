import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Crown, Flame, Medal, Trophy } from "lucide-react";
import type { LeaderboardEntry } from "@/lib/gamification";

export const formatNumber = new Intl.NumberFormat("vi-VN").format;

function Identity({ entry }: { entry: LeaderboardEntry }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-xs font-bold text-brand">{entry.initials}</span>
      <span className="min-w-0 font-medium wrap-anywhere">
        {entry.displayName}{entry.isCurrentUser && <span className="ml-1 text-xs font-semibold text-brand">(Bạn)</span>}
      </span>
    </div>
  );
}

export function WeeklyLeaders({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <section className="panel flex flex-col p-5 sm:p-6 lg:col-span-5">
      <h2 className="section-title flex items-center gap-2"><Trophy className="text-warning" aria-hidden size={20} /> Top 3 tuần này</h2>
      <p className="mt-1 text-xs text-muted-foreground">Theo XP trong 7 ngày gần nhất</p>
      <ol className="my-4 flex-1 divide-y text-sm">
        {entries.slice(0, 3).map((entry) => (
          <li key={entry.rank} className="grid grid-cols-[1rem_1fr_auto] items-center gap-2 py-3">
            <span className="font-mono font-semibold text-muted-foreground">{entry.rank}</span>
            <Identity entry={entry} />
            <span className="font-mono text-xs font-semibold tabular-nums">{formatNumber(entry.weeklyXp)} XP</span>
          </li>
        ))}
      </ol>
      {!entries.length && <p className="mb-6 text-sm leading-relaxed text-muted-foreground">Chưa có ai ghi điểm trong 7 ngày qua. Ôn thẻ đầu tiên để ghi danh.</p>}
      <Link href="/leaderboard" className="study-link justify-between border-t pt-4">Xếp hạng và huy hiệu <ArrowRight aria-hidden size={16} /></Link>
    </section>
  );
}

export function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  const top = entries.slice(0, 3);
  if (!top.length) return null;
  return (
    <section className="panel relative isolate overflow-hidden bg-linear-to-b from-primary-soft to-card px-3 pt-6 sm:px-7" aria-label="Bục vinh danh">
      <div aria-hidden className="practice-grid pointer-events-none absolute inset-0 -z-10 opacity-60" />
      <ol className="mx-auto flex max-w-2xl items-stretch justify-center gap-2 pt-10 sm:gap-4">
        {top.map((entry, i) => (
          <li key={entry.rank} data-rank={entry.rank} className={`podium-step relative flex min-w-0 flex-1 flex-col items-center rounded-t-2xl px-1 text-center sm:px-3 ${
            i === 0 ? "order-2 max-w-56 pb-12" : i === 1 ? "order-1 mt-6 pb-6" : "order-3 mt-10 pb-2"}`}>
            <div className="relative -mt-7 grid size-14 place-items-center rounded-full border-4 border-[var(--medal)] bg-card text-lg font-bold shadow-sm sm:-mt-8 sm:size-16">
              <span aria-hidden>{entry.initials}</span>
              {i === 0 && <Crown aria-hidden className="absolute -top-7 size-7 -rotate-12 fill-[var(--medal)] text-[var(--medal)]" />}
            </div>
            <span className="mt-3 w-full text-xs font-semibold wrap-anywhere sm:text-base">
              {entry.displayName}{entry.isCurrentUser && <span className="ml-1 text-brand">(Bạn)</span>}
            </span>
            <strong className="mt-2 text-sm font-bold tabular-nums wrap-anywhere sm:text-xl">{formatNumber(entry.weeklyXp)} XP</strong>
            <span className="mt-1 text-xs text-muted-foreground">{entry.streak} ngày<span className="hidden sm:inline"> liên tiếp</span></span>
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-[var(--medal)] px-2 py-1 text-[11px] font-bold text-[var(--on-highlight)] sm:px-3 sm:text-sm">
              <Medal aria-hidden size={14} /> Hạng {entry.rank}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function RankingsTable({ entries }: { entries: LeaderboardEntry[] }) {
  const others = entries.slice(3);
  return (
    <section className="panel overflow-hidden lg:col-span-7">
      <h2 className="section-title p-5">{others.length ? `Hạng 4${others.length > 1 ? `–${entries.length}` : ""} tuần này` : "Xếp hạng tuần"}</h2>
      {entries.length === 0 ? (
        <div className="border-t px-6 py-10 text-center">
          <Trophy aria-hidden className="mx-auto mb-3 text-warning" size={32} />
          <p className="font-medium">Chưa có điểm trong 7 ngày qua</p>
          <Link className="study-link mt-3" href="/hsk">Chọn bài để bắt đầu <ArrowRight size={15} aria-hidden /></Link>
        </div>
      ) : !others.length ? (
        <p className="border-t p-5 text-sm text-muted-foreground">Tất cả học viên có XP tuần này đều đã có mặt trên bục vinh danh.</p>
      ) : (
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Xếp hạng theo XP trong 7 ngày gần nhất</caption>
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="w-11 py-3 text-center font-medium sm:w-16">Hạng</th>
              <th scope="col" className="py-3 pr-1 font-medium">Học viên</th>
              <th scope="col" className="w-14 py-3 text-right font-medium sm:w-24">Chuỗi<span className="hidden sm:inline"> ngày</span></th>
              <th scope="col" className="w-20 py-3 pr-3 text-right font-medium sm:w-28 sm:pr-5">XP tuần</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {others.map((entry, index) => (
              <tr key={entry.rank} aria-current={entry.isCurrentUser ? "true" : undefined}
                style={{ "--rank-order": index } as CSSProperties} className="rank-row hover:bg-muted aria-[current=true]:bg-primary-soft">
                <td className="py-3 text-center font-mono font-semibold tabular-nums">{entry.rank}</td>
                <th scope="row" className="py-3 pr-2 text-xs font-normal sm:text-sm"><Identity entry={entry} /></th>
                <td className="py-3 text-right text-xs tabular-nums sm:text-sm">
                  <span className="inline-flex items-center gap-1"><Flame size={15} aria-hidden className="text-warning" />{entry.streak}<span className="sr-only"> ngày</span></span>
                </td>
                <td className="py-3 pr-3 text-right font-mono text-xs font-semibold tabular-nums wrap-anywhere sm:pr-5 sm:text-sm">{formatNumber(entry.weeklyXp)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
