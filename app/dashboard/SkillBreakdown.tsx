import Link from "next/link";
import { ArrowRight, ChartNoAxesColumn } from "lucide-react";
import { ProgressFill } from "@/components/motion/ProgressFill";
import type { skillBreakdown } from "./skills";

const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format;

export function SkillBreakdown({ skills, weakest, hasAttempts }: ReturnType<typeof skillBreakdown> & { hasAttempts: boolean }) {
  return (
    <section className="panel space-y-4 p-5 sm:p-6 lg:col-span-7">
      <h2 className="section-title flex items-center gap-2"><ChartNoAxesColumn size={21} aria-hidden className="text-brand" /> Phân tích kỹ năng</h2>
      <dl className="space-y-4 text-sm">
        {skills.map(({ key, label, percent, score, max }) => (
          <div key={key} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1.5">
            <dt className="font-semibold">{label}</dt>
            <dd className="text-right tabular-nums text-muted-foreground">
              {percent === null ? "Chưa có dữ liệu" : <>
                {number(score)}/{number(max)} {key === "vocab" ? "từ đã thuộc" : "điểm"}
                <strong className="ml-2 inline-block font-semibold text-foreground">{number(percent)}%</strong>
              </>}
            </dd>
            {percent !== null && <dd aria-hidden className="col-span-2 h-2 overflow-hidden rounded-full bg-track"><ProgressFill percent={percent} drawOnView /></dd>}
          </div>
        ))}
      </dl>
      <p className="text-xs leading-relaxed text-muted-foreground">Từ vựng tính trên thẻ FSRS đã học. Các kỹ năng thi tính theo tổng điểm đạt được trên tổng điểm tối đa của các lượt có chấm kỹ năng đó.</p>
      {!hasAttempts || !skills.slice(1).some((skill) => skill.max) ? (
        <div className="rounded-xl bg-muted px-4 py-3 text-sm">
          <p>{hasAttempts ? "Chưa có điểm từng kỹ năng để so sánh." : "Bạn chưa thi thử. Làm một đề để xem kỹ năng cần luyện thêm."}</p>
          <Link className="study-link min-h-11" href="/exam">Đến phòng thi <ArrowRight size={16} aria-hidden /></Link>
        </div>
      ) : weakest ? (
        <Link className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-brand hover:underline"
          href={weakest.key === "vocab" ? "/hsk" : "/exam"}>
          Ưu tiên luyện {weakest.label.toLocaleLowerCase("vi-VN")} · {number(weakest.percent)}% <ArrowRight aria-hidden size={17} />
        </Link>
      ) : <Link className="study-link min-h-11" href="/exam">Luyện thêm kỹ năng <ArrowRight size={16} aria-hidden /></Link>}
    </section>
  );
}
