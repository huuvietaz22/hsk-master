"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft, BookOpen, BriefcaseBusiness, CalendarDays, CircleCheck, Clock3,
  History, Info, MessageSquareText, NotebookPen, RotateCcw, Target,
} from "lucide-react";
import { AnimatedCounter } from "../motion/AnimatedCounter";
import { ConfettiBurst } from "../motion/ConfettiBurst";
import { useMotionReduced } from "../motion/MotionProvider";
import { ProgressFill } from "../motion/ProgressFill";
import { levels, type SavedReport } from "./contract";
import { Listen } from "./Listen";

type EvaluationReportProps = {
  item: SavedReport;
  replay: boolean;
  onRetry: () => void;
  onChange: () => void;
  onBack: () => void;
};

const verdicts = {
  PASS: { label: "Đạt", icon: CircleCheck, tone: "bg-success/10 text-success-text" },
  BORDERLINE: { label: "Cân nhắc", icon: Target, tone: "bg-secondary-soft text-warning-text" },
  RETRY: { label: "Cần luyện thêm", icon: RotateCcw, tone: "bg-primary-soft text-danger-text" },
};
const criteria = [
  ["fluency", "Độ trôi chảy"],
  ["vocabulary", "Từ vựng"],
  ["grammar", "Ngữ pháp"],
  ["relevance", "Đúng trọng tâm"],
] as const;
const circumference = 2 * Math.PI * 46;
const formatScore = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format;
const formatDate = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
}).format;

export function EvaluationReport({ item, replay, onRetry, onChange, onBack }: EvaluationReportProps) {
  const { report, setup, date, answered, seconds } = item;
  const { overallScore, scores, verdict, summaryVi, improvements, keyVocabulary } = report;
  const { label, icon: StatusIcon, tone } = verdicts[verdict];
  const reduced = useMotionReduced();
  const strokeDashoffset = circumference * (1 - overallScore / 100);

  return (
    <article key={date} lang="vi" className="min-w-0 space-y-6 wrap-anywhere text-foreground">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <button type="button" className="study-link min-h-11" onClick={onBack}>
            <ArrowLeft aria-hidden size={18} /> Về phòng chuẩn bị
          </button>
          {replay && <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <History aria-hidden size={16} /> Xem lại từ lịch sử
          </span>}
        </div>
        <h1 className="page-title">Kết quả phỏng vấn</h1>
        <p className="flex min-w-0 flex-wrap items-center gap-2 font-semibold">
          <span className="min-w-0">{setup.role}</span>
          <span className="rounded-lg bg-primary-soft px-2 py-1 text-sm text-heading-accent">{levels[setup.hskLevel]}</span>
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground tabular-nums">
          <time dateTime={date} className="inline-flex items-center gap-2" title="Giờ Việt Nam">
            <CalendarDays aria-hidden size={16} /><span className="sr-only">Ngày phỏng vấn, giờ Việt Nam: </span>{formatDate(new Date(date))}
          </time>
          <span className="inline-flex items-center gap-2">
            <MessageSquareText aria-hidden size={16} /> Đã trả lời {answered}/{setup.totalQuestions} câu
          </span>
          <time dateTime={`PT${seconds}S`} className="inline-flex items-center gap-2">
            <Clock3 aria-hidden size={16} /><span className="sr-only">Thời lượng: </span>{Math.floor(seconds / 60)} phút {seconds % 60} giây
          </time>
        </div>
      </header>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section aria-label="Đánh giá chung" className="panel p-4 sm:p-6">
          <div className="relative flex flex-col items-center gap-3">
            <div className="relative grid size-40 place-items-center" title={`Tổng điểm: ${formatScore(overallScore)}/100`}>
              <svg aria-hidden viewBox="0 0 104 104" fill="none" strokeWidth="7" className="absolute inset-0 size-full -rotate-90">
                <circle cx="52" cy="52" r="46" className="stroke-track" />
                <motion.circle key={reduced ? "static" : "animated"} cx="52" cy="52" r="46" className="stroke-progress"
                  strokeDasharray={circumference} initial={reduced ? false : { strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }} transition={{ duration: reduced ? 0 : 0.45, ease: "easeOut" }} />
              </svg>
              <div className="flex flex-col items-center text-sm text-muted-foreground">
                Tổng điểm
                <AnimatedCounter value={overallScore} className="text-4xl leading-tight font-bold tracking-tight text-foreground" />
                <span>/ 100</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${tone}`}>
              <StatusIcon aria-hidden size={18} /> {label}
            </span>
            {!replay && overallScore >= 75 && <ConfettiBurst />}
          </div>
          <p className="mt-4 text-base leading-relaxed whitespace-pre-line">{summaryVi}</p>
        </section>

        <section className="panel p-4 sm:p-6">
          <h2 className="section-title">Điểm theo tiêu chí</h2>
          <table className="mt-3 w-full table-fixed text-sm">
            <caption className="sr-only">Bốn tiêu chí trên thang điểm từ 0 đến 100</caption>
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className="w-2/5 pb-1 text-left font-medium">Tiêu chí</th>
                <th scope="col" className="pb-1 text-right font-medium">Điểm / 100</th>
              </tr>
            </thead>
            <tbody>
              {criteria.map(([key, name]) => {
                const value = scores[key];
                const display = formatScore(value);
                return (
                  <tr key={key} title={`${name}: ${display}/100`}>
                    <th scope="row" className="h-11 py-2 pr-2 text-left font-medium">{name}</th>
                    <td>
                      <div className="flex items-center gap-2">
                        <span aria-hidden className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-r bg-track">
                          <ProgressFill percent={value} drawOnView />
                        </span>
                        <span className="w-[6ch] text-right font-semibold tabular-nums">{display}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 flex items-start gap-2 border-t pt-4 text-sm leading-relaxed text-muted-foreground">
            <Info aria-hidden size={17} className="mt-0.5 shrink-0" />
            Độ trôi chảy được đánh giá qua cách diễn đạt trong văn bản, không dựa trên phát âm hay giọng nói.
          </p>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <NotebookPen aria-hidden size={21} className="shrink-0 text-brand" /> Gợi ý chỉnh sửa câu trả lời
        </h2>
        <ol className="grid min-w-0 gap-4">
          {improvements.map((entry, index) => (
            <li key={index} className="panel grid items-start gap-4 p-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-6 sm:p-6">
              <div className="min-w-0 space-y-3 rounded-xl bg-muted p-4">
                <h3 className="flex items-center gap-2 font-semibold">
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-sm text-brand">{index + 1}</span>
                  Câu trả lời của bạn
                </h3>
                <blockquote lang={/\p{Script=Han}/u.test(entry.originalAnswer) ? "zh-Hans" : "vi"} className="whitespace-pre-line">
                  {entry.originalAnswer}
                </blockquote>
                <div className="border-t pt-3">
                  <p className="text-sm font-semibold text-warning-text">Điểm cần sửa</p>
                  <p className="mt-1 whitespace-pre-line">{entry.issueVi}</p>
                </div>
              </div>
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold text-success-text">Cách diễn đạt gợi ý</h4>
                  <Listen text={entry.upgradedChinese} label={`Nghe câu gợi ý ${index + 1}`} />
                </div>
                <p lang="zh-Hans" className="reading-zh whitespace-pre-line">{entry.upgradedChinese}</p>
                <dl className="space-y-3">
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">Pinyin</dt>
                    <dd lang="zh-Latn" className="mt-1 whitespace-pre-line">{entry.upgradedPinyin}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-muted-foreground">Tiếng Việt</dt>
                    <dd lang="vi" className="mt-1 whitespace-pre-line">{entry.upgradedVi}</dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="section-title flex items-center gap-2">
          <BookOpen aria-hidden size={21} className="shrink-0 text-brand" /> Từ vựng trọng tâm
        </h2>
        <ul className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {keyVocabulary.map((word, index) => (
            <li key={index} className="panel p-4">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <p lang="zh-Hans" className="text-xl font-semibold">{word.hanzi}</p>
                  <p lang="zh-Latn" className="mt-1 text-muted-foreground">{word.pinyin}</p>
                </div>
                <Listen text={word.hanzi} label={`Nghe từ vựng ${index + 1}`} />
              </div>
              <p lang="vi" className="mt-2">{word.meaningVi}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:flex-wrap">
        <button type="button" className="action" onClick={onRetry}>
          <RotateCcw aria-hidden size={18} /> Phỏng vấn lại vị trí này
        </button>
        <button type="button" className="action-secondary" onClick={onChange}>
          <BriefcaseBusiness aria-hidden size={18} /> Đổi vị trí mới
        </button>
      </footer>
    </article>
  );
}
