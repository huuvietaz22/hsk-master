"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DailyActivity } from "./monitoring";

const number = new Intl.NumberFormat("vi-VN").format;
const dateLabel = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;

function Chart({ days, field, title }: { days: DailyActivity[]; field: "signups" | "reviews"; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const values = days.map((day) => day[field]);
  const total = values.reduce((sum, value) => sum + value, 0);
  const top = Math.max(1, ...values);
  const current = active ?? days.length - 1;
  const x = (i: number) => (i + 0.5) * 100 / days.length;
  return (
    <figure className="min-w-0 rounded-xl border p-4">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
        {title}<strong className="font-mono text-xl tabular-nums">{number(total)}</strong>
      </figcaption>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-xs text-muted-foreground">
        <div className="flex flex-col justify-between text-right tabular-nums"><span>{number(top)}</span><span>0</span></div>
        <div className="relative h-36 border-y" onPointerLeave={() => setActive(null)}>
          <svg aria-hidden className={`absolute inset-0 size-full ${field === "signups" ? "text-brand" : "text-progress"}`}>
            <line x1="0" x2="100%" y1="50%" y2="50%" className="stroke-border" strokeDasharray="4 4" />
            {values.map((value, i) => {
              const height = 100 * value / top;
              const width = 60 / days.length;
              return <rect key={days[i].date} x={`${x(i) - width / 2}%`} y={`${100 - height}%`} width={`${width}%`} height={`${height}%`}
                rx="2" fill="currentColor" opacity={active === null || i === active ? 1 : 0.55} />;
            })}
          </svg>
          <div className="absolute inset-0 flex">
            {days.map((day, i) => (
              <button key={day.date} type="button" tabIndex={i === current ? 0 : -1}
                aria-label={`${dateLabel(day.date)}: ${number(day[field])} ${title.toLowerCase()}`}
                className="min-w-0 flex-1 rounded-sm focus-visible:-outline-offset-2"
                onPointerEnter={() => setActive(i)} onClick={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") return setActive(null);
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  const next = event.key === "ArrowLeft" ? event.currentTarget.previousElementSibling : event.currentTarget.nextElementSibling;
                  if (next instanceof HTMLElement) next.focus();
                }} />
            ))}
          </div>
          {active !== null && <span role="tooltip" className="pointer-events-none absolute -top-3 z-10 -translate-x-1/2 rounded-lg bg-foreground px-2.5 py-1.5 font-medium whitespace-nowrap text-background shadow-panel"
            style={{ left: `clamp(4rem, ${x(active)}%, 100% - 4rem)` }}>
            {dateLabel(days[active].date)} · {number(values[active])}
          </span>}
          {!total && <span className="pointer-events-none absolute inset-0 grid place-items-center">Chưa có hoạt động</span>}
        </div>
        <div className="col-start-2 mt-2 flex justify-between tabular-nums">
          {[0, Math.floor(days.length / 2), days.length - 1].map((i) => <time key={i} dateTime={days[i].date}>{dateLabel(days[i].date)}</time>)}
        </div>
      </div>
    </figure>
  );
}

export function ActivityCharts({ activity }: { activity: DailyActivity[] }) {
  const [period, setPeriod] = useState(7);
  const days = activity.slice(-period);
  return (
    <section className="panel space-y-4 p-4 sm:p-6" aria-labelledby="activity-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="activity-heading" className="section-title">Tăng trưởng và ôn tập</h2>
          <p className="text-sm text-muted-foreground">{dateLabel(days[0].date)} – {dateLabel(days[days.length - 1].date)} · Giờ Việt Nam</p>
        </div>
        <div role="group" aria-label="Khoảng thời gian" className="flex gap-1 rounded-xl bg-muted p-1">
          {[7, 30].map((n) => <button key={n} type="button" aria-pressed={period === n} onClick={() => setPeriod(n)}
            className="min-h-11 rounded-lg px-4 text-sm font-medium hover:text-brand aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-brand aria-pressed:shadow-panel">{n} ngày</button>)}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Chart key={`users-${period}`} days={days} field="signups" title="Người dùng mới" />
        <Chart key={`reviews-${period}`} days={days} field="reviews" title="Lượt ôn thẻ" />
      </div>
      <details open className="group border-t pt-2">
        <summary className="flex min-h-11 items-center justify-between gap-2 font-semibold">Hoạt động và lượt AI theo ngày<ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden /></summary>
        <p className="mb-3 text-sm leading-relaxed text-muted-foreground">Mỗi tài khoản chỉ lưu bộ đếm AI gần nhất, sau khi hoàn hoặc đặt lại lượt. Các ngày trước chỉ phản ánh phần còn lưu. Dấu — nghĩa là không còn số liệu.</p>
        <div className="max-h-80 overflow-auto rounded-xl border" tabIndex={0} role="region" aria-label="Bảng thống kê ngày">
          <table className="admin-table w-full table-fixed text-right text-xs tabular-nums sm:text-sm">
            <thead className="sticky top-0"><tr>{["Ngày", "Đăng ký", "Người học", "Thẻ ôn", "Phút học", "Lượt AI"].map((label) => <th scope="col" key={label} className="px-1 py-3 first:text-left sm:px-3">{label}</th>)}</tr></thead>
            <tbody className="divide-y">{days.slice().reverse().map((row) => <tr key={row.date}>
              <th scope="row" className="px-1 py-3 text-left font-medium sm:px-3"><time dateTime={row.date}>{dateLabel(row.date)}</time></th>
              {[row.signups, row.learners, row.reviews, row.minutes, row.ai].map((n, i) => (
                <td key={i} className="px-1 wrap-anywhere sm:px-3">{n === null ? "—" : number(n)}</td>
              ))}
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
