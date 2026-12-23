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
    <section className="panel space-y-4 p-5 sm:p-6 lg:col-span-8">
      <div className="flex items-start justify-between gap-2">
        <div><h2 className="section-title">30 ngày học gần nhất</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{total} phút · {dateLabel(days[0].dateKey).slice(0, 5)} – {dateLabel(days[days.length - 1].dateKey).slice(0, 5)}</p>
        </div>
        <button type="button" className="icon-button border" onClick={() => setTable(!table)} aria-label={table ? "Xem lịch nhiệt" : "Xem bảng chi tiết"}>
          {table ? <CalendarDays size={17} /> : <Table2 size={17} />}
        </button>
      </div>
      {table ? <div className="max-h-52 overflow-auto">
        <table className="w-full text-right text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">Hoạt động học tập trong 30 ngày</caption>
          <thead className="sticky top-0 bg-card"><tr><th className="text-left">Ngày</th><th>Phút</th><th>Thẻ ôn</th><th>Bài xong</th></tr></thead>
          <tbody>{[...days].reverse().map((day) => <tr className="border-t" key={day.dateKey}>
            <td className="py-2 text-left">{dateLabel(day.dateKey)}</td><td>{day.minutesStudied}</td><td>{day.cardsReviewed}</td><td>{day.unitsCompleted}</td>
          </tr>)}</tbody>
        </table>
      </div> : <>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2" aria-label="Số phút học theo ngày">
          {days.map((day, i) => {
            const n = day.minutesStudied;
            const shade = n >= 40 ? 4 : n >= 20 ? 3 : n >= 10 ? 2 : n > 0 ? 1 : 0;
            return (
              <Tooltip key={day.dateKey}>
                <TooltipTrigger onClick={() => setSelected(i)} onFocus={() => setSelected(i)} aria-pressed={selected === i}
                  className={cn("relative h-8 min-w-0 rounded-md transition-shadow hover:ring-1 hover:ring-foreground/50", shades[shade],
                    selected === i && "ring-1 ring-foreground ring-offset-2 ring-offset-card")}>
                  <span className="sr-only"><DayDetails day={day} /></span>
                  <span aria-hidden className={cn("font-mono text-xs tabular-nums", shade === 4 ? "text-primary-foreground dark:text-background" : "text-foreground")}>
                    {day.dateKey.slice(-2)}
                  </span>
                </TooltipTrigger>
                <TooltipContent className="leading-5"><DayDetails day={day} /></TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span aria-live="polite"><DayDetails day={days[selected]} /></span>
          <div className="flex items-center gap-1" aria-label="Thang màu số phút học">Ít
            {shades.map((shade, i) => <span key={shade} title={labels[i]} className={cn("size-3 rounded-xs", shade)} />)}Nhiều
          </div>
        </div>
      </>}
    </section>
  );
}
