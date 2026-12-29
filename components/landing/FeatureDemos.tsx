"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, RotateCcw, X } from "lucide-react";
import { ProgressFill } from "@/components/motion/ProgressFill";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { SentencePinyin } from "@/components/chinese/Pinyin";
import { ListenButton } from "@/components/chinese/ListenButton";

const choice = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-control-border bg-card px-3 text-sm font-medium text-brand hover:bg-primary-soft aria-pressed:border-brand aria-pressed:bg-primary aria-pressed:text-primary-foreground";

function Change({ value, children }: { value: number; children: ReactNode }) {
  const reduced = useMotionReduced();
  return (
    <div className="grid w-full min-w-0" role="status">
      <AnimatePresence initial={false}>
        <motion.div key={value} className="col-start-1 row-start-1 self-center"
          initial={reduced ? false : { y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.16, ease: "easeOut" }}>{children}</motion.div>
      </AnimatePresence>
    </div>
  );
}

export function ScheduleDemo() {
  const [grade, setGrade] = useState(1);
  const choices = [
    { label: "Quên", wait: "10 phút" }, { label: "Nhớ", wait: "1 ngày" }, { label: "Dễ", wait: "4 ngày" },
  ];
  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      <p className="flex flex-wrap items-center justify-center gap-2"><span lang="zh-Hans" className="text-2xl font-medium">明天</span>
        <span lang="zh-Latn" className="text-lg font-medium"><SentencePinyin text="míngtiān" colored /></span>
        <span className="text-sm text-muted-foreground">· ngày mai</span>
      </p>
      <div role="group" aria-label="Thử đánh giá mức độ ghi nhớ" className="flex flex-wrap justify-center gap-2">
        {choices.map(({ label }, i) => <button type="button" key={label} aria-pressed={i === grade} onClick={() => setGrade(i)} className={choice}>{label}</button>)}
      </div>
      <Change value={grade}><p className="text-sm text-muted-foreground">Lịch mẫu: ôn lại sau <strong className="text-foreground">{choices[grade].wait}</strong></p></Change>
    </div>
  );
}

const strokes = [
  { path: "M18 36H82", start: "inset(0% 100% 0% 0%)" },
  { path: "M50 10V90", start: "inset(0% 0% 100% 0%)" },
  { path: "M47 38Q37 64 10 81", start: "inset(0% 0% 100% 0%)" },
  { path: "M53 38Q66 64 90 80", start: "inset(0% 0% 100% 0%)" },
];

export function WritingDemo() {
  const [step, setStep] = useState(1);
  const reduced = useMotionReduced();
  const complete = step === strokes.length;
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-4 sm:gap-6">
      <svg viewBox="0 0 100 100" role="img" aria-label={`Chữ 木, nét ${step} trên 4`} className="size-28 shrink-0 rounded-xl border border-control-border bg-card sm:size-32">
        <path d="M0 0L100 100M0 100L100 0M50 0V100M0 50H100" stroke="currentColor" strokeDasharray="3 3" className="text-control-border/55" />
        {strokes.map(({ path, start }, i) => (
          <g key={path} fill="none" stroke="currentColor" strokeWidth={6} strokeLinecap="round">
            <path d={path} className="text-control-border/20" />
            {i < step && <motion.path d={path} className={i === step - 1 ? "text-brand" : "text-foreground"}
              initial={reduced || i === 0 ? false : { clipPath: start }} animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
              transition={{ duration: reduced ? 0 : 0.24, ease: "easeOut" }} />}
          </g>
        ))}
      </svg>
      <div className="space-y-3 text-center">
        <p className="text-sm font-semibold"><span lang="zh-Latn" className="tone-4">mù</span> · cây</p>
        <p role="status" className="text-sm text-muted-foreground">Nét {step}/{strokes.length}</p>
        <button type="button" className={choice} onClick={() => setStep(complete ? 1 : step + 1)}>
          {complete && <RotateCcw size={15} aria-hidden />}{complete ? "Viết lại" : "Nét tiếp"}
        </button>
      </div>
    </div>
  );
}

export function ShadowingDemo() {
  const [translation, setTranslation] = useState(false);
  const sentence = "我们一起学习吧！";
  return (
    <div className="space-y-3 text-center">
      <p lang="zh-Hans" className="reading-zh font-medium">{sentence}</p>
      <p className="min-h-7 text-sm font-medium">{translation ? "Cùng học nhé!" : <span lang="zh-Latn"><SentencePinyin text="Wǒmen yìqǐ xuéxí ba!" colored /></span>}</p>
      <div className="flex flex-wrap items-center justify-center gap-x-3">
        <ListenButton text={sentence} />
        <button className="study-link min-h-11" type="button" onClick={() => setTranslation(!translation)}>{translation ? "Xem Pinyin" : "Xem nghĩa"}</button>
      </div>
    </div>
  );
}

export function ExamDemo() {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <div className="w-full space-y-3 text-center">
      <p className="text-base"><span lang="zh-Hans" className="text-2xl font-medium">会议</span> nghĩa là gì?</p>
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Chọn đáp án cho câu thi thử">
        {["Kế hoạch", "Cuộc họp"].map((option, i) => (
          <button type="button" className={choice} key={option} onClick={() => setAnswer(i)} aria-pressed={answer === i}>{option}</button>
        ))}
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-track"><ProgressFill percent={answer === 1 ? 100 : 0} /></div>
      <div className="min-h-6 text-sm" role="status">
        {answer === null ? <p className="text-muted-foreground">Thử chọn một đáp án.</p> : answer === 1
          ? <p className="inline-flex items-center gap-1 font-medium text-success-text"><Check size={16} aria-hidden /> Chính xác! 1/1 câu đúng.</p>
          : <p className="inline-flex items-center gap-1 text-danger-text"><X size={16} aria-hidden /> Chưa đúng. Thử lại nhé.</p>}
      </div>
    </div>
  );
}

export function OfficeDemo() {
  const [formal, setFormal] = useState(true);
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Cách nhờ gửi tài liệu">
        <button className={choice} type="button" aria-pressed={!formal} onClick={() => setFormal(false)}>Thân mật</button>
        <button className={choice} type="button" aria-pressed={formal} onClick={() => setFormal(true)}>Lịch sự</button>
      </div>
      <Change value={Number(formal)}>
        <div className="rounded-2xl rounded-bl-sm border bg-card p-3">
          <p lang="zh-Hans" className="text-xl leading-relaxed font-medium">{formal ? "麻烦您把文件发给我。" : "把文件发给我吧。"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{formal ? "Phiền anh/chị gửi tài liệu cho tôi." : "Gửi tài liệu cho mình nhé."}</p>
        </div>
      </Change>
    </div>
  );
}
