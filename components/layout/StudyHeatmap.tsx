"use client";

import { useState } from "react";
import { CalendarDays, Table2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { StudyDay } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

const shades = ["bg-muted", "bg-[var(--heat-1)]", "bg-[var(--heat-2)]", "bg-[var(--heat-3)]", "bg-[var(--progress-ink)]"];
const labels = ["0 phút", "1–9 phút", "10–19 phút", "20–39 phút", "Từ 40 phút"];
const dateLabel = (key: string) => key.split("-").reverse().join("/");

function DayDetails({ day }: { day: StudyDay }) {
  return <span>{dateLabel(day.dateKey)} · {day.minutesStudied} phút · {day.cardsReviewed} thẻ · {day.unitsCompleted} bài hoàn thành</span>;
}

export function StudyHeatmap({ days }: { days: StudyDay[] }) {
  const [selected, setSelected] = useState(days.length - 1);
  const [table, setTable] = useState(false);
  const total = days.reduce((sum, day) => sum + day.minutesStudied, 0);
  return (
    <section id="lich-hoc" className="panel flex scroll-mt-3 flex-col gap-4 p-4 sm:p-6 lg:col-span-7">
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="section-title">30 ngày học gần nhất</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{total} phút · {dateLabel(days[0].dateKey).slice(0, 5)} – {dateLabel(days[days.length - 1].dateKey).slice(0, 5)}</p>
        </div>
        <button type="button" className="icon-button border" onClick={() => setTable(!table)} aria-label={table ? "Xem lịch nhiệt" : "Xem bảng chi tiết"}>
          {table ? <CalendarDays size={17} /> : <Table2 size={17} />}
        </button>
      </div>
      {table ? <div className="max-h-72 overflow-auto rounded-xl border px-2" tabIndex={0} role="region" aria-label="Chi tiết từng ngày">
        <table className="w-full text-right text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">Hoạt động học tập trong 30 ngày</caption>
          <thead className="sticky top-0 bg-card"><tr><th className="text-left">Ngày</th><th>Phút</th><th>Thẻ ôn</th><th>Bài xong</th></tr></thead>
          <tbody>{[...days].reverse().map((day) => <tr className="border-t" key={day.dateKey}>
            <td className="py-2 text-left">{dateLabel(day.dateKey)}</td><td>{day.minutesStudied}</td><td>{day.cardsReviewed}</td><td>{day.unitsCompleted}</td>
          </tr>)}</tbody>
        </table>
      </div> : <>
        <div className="grid flex-1 grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2 lg:grid-cols-6 xl:grid-cols-10" role="group" aria-label="Số phút học theo ngày">
          {days.map((day, i) => {
            const n = day.minutesStudied;
            const shade = n >= 40 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : n > 0 ? 1 : 0;
            return (
              <Tooltip key={day.dateKey}>
                <TooltipTrigger delay={80} onClick={() => setSelected(i)} onFocus={() => setSelected(i)} aria-pressed={selected === i}
                  className={cn("heat-day relative min-h-11 min-w-0 rounded-lg ring-offset-card hover:ring-2 hover:ring-brand hover:ring-offset-1 motion-safe:transition-transform motion-safe:duration-150 motion-safe:hover:-translate-y-0.5", shades[shade],
                    selected === i && "ring-2 ring-foreground ring-offset-1")}>
                  <span className="sr-only"><DayDetails day={day} /></span>
                  <span aria-hidden className={cn("font-mono text-xs tabular-nums", shade === 4 ? "text-on-progress" : "text-foreground")}>
                    {day.dateKey.slice(-2)}
                  </span>
                </TooltipTrigger>
                <TooltipContent sideOffset={9} className="max-w-[min(16rem,90vw)] rounded-xl px-4 py-3 leading-5 shadow-lg">
                  <span><strong className="block text-sm">{dateLabel(day.dateKey)} · {n} phút</strong>
                    {day.cardsReviewed} thẻ ôn · {day.unitsCompleted} bài hoàn thành</span>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        <ul aria-label="Thang màu số phút học" className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
          {shades.map((shade, i) => <li key={shade} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("size-3 rounded-xs", shade)} />{labels[i]}
          </li>)}
        </ul>
        <p aria-live="polite" className="rounded-xl bg-muted px-3 py-2.5 text-sm leading-relaxed tabular-nums"><DayDetails day={days[selected]} /></p>
      </>}
    </section>
  );
}
