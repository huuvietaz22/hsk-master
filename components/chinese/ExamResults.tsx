"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleAlert, RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { modeNames, skillNames, skills, type ExamPaper, type ExamResult, type PublicQuestion, type WritingFeedback } from "@/lib/exam-types";
import { playChineseAudio } from "@/lib/audio";
import { cn } from "@/lib/utils";
import { UnitSentence } from "./UnitSentence";
import { AiPending, aiErrorMessage } from "./AiFeedback";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { deepExplanation, type Explanation } from "@/lib/exam-ai";

function WritingReview({ feedback }: { feedback: WritingFeedback }) {
  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2 border-t pt-4">
        <h4 className="font-semibold">Nhận xét bài viết</h4>
        <span className="font-mono text-base tabular-nums">{feedback.score}/{feedback.maxScore}</span>
      </div>
      <p>{feedback.overallFeedbackVi}</p>
      {feedback.corrections.map((correction, i) => (
        <div key={i} className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-2 font-zh-sans text-lg" lang="zh-CN">
            <del className="rounded-md bg-destructive/10 px-2 py-1 text-destructive">{correction.original}</del>
            <span aria-hidden className="text-muted-foreground">→</span>
            <ins className="rounded-md bg-success/10 px-2 py-1 text-success no-underline">{correction.fixed}</ins>
          </div>
          <p className="text-muted-foreground">{correction.reasonVi}</p>
        </div>
      ))}
      <div className="rounded-xl bg-muted p-4">
        <h4 className="mb-2 font-semibold">Bản viết nâng cấp</h4>
        <UnitSentence sentence={{ zh: feedback.upgradedVersionZh, py: "", vi: feedback.upgradedVersionVi }} showPinyin={false} />
      </div>
    </div>
  );
}

type Reviewed = ExamResult["review"][number];

function ExplainMistake({ question, item, level }: {
  question: Exclude<PublicQuestion, { skill: "writing" }>; item: Reviewed; level: number;
}) {
  const accountFetch = useAccountFetch();
  const [explanation, setExplanation] = useState<Explanation>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  async function explain() {
    setLoading(true);
    setError("");
    try {
      const response = await accountFetch("/api/ai/explain-mistake", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hskLevel: level, skill: question.skill, question: question.question, options: question.options,
          contextZh: question.skill === "reading" ? question.passageZh : item.transcriptZh,
          correctAnswer: item.correctAnswer, userAnswer: item.userAnswer || null,
        }),
      });
      if (!response.ok) { setError(await aiErrorMessage(response)); return; }
      const data = deepExplanation.safeParse(await response.json());
      if (!data.success) setError("Phần giải thích chưa đầy đủ. Hãy thử lại.");
      else setExplanation(data.data);
    } catch {
      setError("Không kết nối được với máy chủ. Vui lòng thử lại.");
    } finally { setLoading(false); }
  }
  if (!loading && !error && !explanation) return (
    <button type="button" onClick={explain} className="study-link min-h-11 rounded-xl bg-primary-soft px-3 py-2.5">
      <Sparkles size={16} /> AI giải thích sâu
    </button>
  );
  return (
    <div className="h-[clamp(13rem,32dvh,18rem)] space-y-3 overflow-y-auto rounded-xl bg-muted p-4 leading-relaxed [scrollbar-gutter:stable]"
      role="region" tabIndex={0} aria-label="Phân tích câu sai" aria-busy={loading}>
      {loading ? <AiPending label="AI đang phân tích câu sai…" /> : explanation ? <>
        <h4 className="flex items-center gap-2 font-semibold"><Sparkles className="text-brand" size={16} /> AI giải thích sâu</h4>
        <p>{explanation.explanationVi}</p>
        <p><strong>Ngữ pháp: </strong>{explanation.grammarVi}</p>
        <p><strong>Sắc thái từ vựng: </strong>{explanation.vocabularyVi}</p>
        <p><strong>Bẫy thường gặp: </strong>{explanation.trapVi}</p>
      </> : <>
        <p role="alert" className="text-destructive">{error}</p>
        <button type="button" onClick={explain} className="study-link min-h-11 rounded-xl bg-card px-3"><RotateCcw size={16} /> Thử lại</button>
      </>}
    </div>
  );
}

function ReviewedAnswer({ question, item, feedback, index, level }: {
  question: PublicQuestion; item: Reviewed; feedback?: WritingFeedback; index: number; level: number;
}) {
  const writing = question.skill === "writing";
  const context = question.skill === "reading" ? question.passageZh : item.transcriptZh;
  return (
    <article className="panel space-y-4 p-4 text-sm leading-relaxed wrap-anywhere sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">Câu {index + 1} · {skillNames[question.skill]}</span>
        <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium", item.correct ? "bg-success/10" : "bg-destructive/10")}>
          {item.correct ? <Check size={15} className="text-success" /> : <CircleAlert size={15} className="text-destructive" />}
          {!item.userAnswer ? "Bỏ trống" : item.correct ? (writing ? "Trọn điểm" : "Đúng") : writing ? "Cần cải thiện" : "Sai"}
        </span>
      </div>
      {context && <div className="flex items-start gap-2 rounded-xl bg-muted p-4">
        <p lang="zh-CN" className="flex-1 font-zh-sans text-lg leading-loose">{context}</p>
        {question.skill === "listening" && <button aria-label={`Nghe lại câu ${index + 1}`} className="icon-button bg-card"
          onClick={() => void playChineseAudio({ text: context, voice: question.voice, audioUrl: question.audioUrl })}><Volume2 size={18} /></button>}
      </div>}
      <h3 className={writing ? "font-medium" : "font-zh-sans text-xl font-medium"} lang={writing ? "vi" : "zh-CN"}>{question.question}</h3>
      {writing && <p className="font-zh-sans text-lg" lang="zh-CN">{(question.type === "reorder" ? question.tokens : question.keywords).join(" · ")}</p>}
      <p><span className="text-muted-foreground">{writing ? "Bài làm" : "Bạn chọn"}: </span>
        {item.userAnswer ? <span lang="zh-CN" className="font-zh-sans text-lg whitespace-pre-wrap">{item.userAnswer}</span> : "Chưa trả lời"}
      </p>
      {(!item.correct || writing) && <p><span className="text-muted-foreground">{writing ? "Bài mẫu" : "Đáp án đúng"}: </span>
        <span lang="zh-CN" className="font-zh-sans text-lg">{item.correctAnswer}</span></p>}
      <p>{item.explanationVi}</p>
      {writing && feedback && <WritingReview feedback={feedback} />}
      {!writing && !item.correct && <ExplainMistake question={question} item={item} level={level} />}
    </article>
  );
}

export function ExamResults({ paper, result, restart }: { paper: ExamPaper; result: ExamResult; restart: () => void }) {
  const [onlyMistakes, setOnlyMistakes] = useState(false);
  const mistakes = result.review.filter((item) => !item.correct).length;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/exam" className="study-link"><ArrowLeft size={16} /> Phòng thi</Link>
        <button onClick={restart} className="study-link"><RotateCcw size={16} /> Làm lại đề</button>
      </div>
      <header>
        <h1 className="page-title">Kết quả bài thi</h1>
        <p className="mt-2 text-sm text-muted-foreground">{paper.title} · {modeNames[paper.mode]}</p>
      </header>
      <section className="panel grid items-center gap-6 p-5 sm:grid-cols-[1fr_2fr] sm:p-7" aria-label="Điểm thi">
        <div>
          <h2 className="text-sm text-muted-foreground">Tổng điểm</h2>
          <p className="mt-2 font-mono text-lg tabular-nums"><strong className="text-5xl font-medium">{result.scoreTotal}</strong> / {result.maxScore}</p>
        </div>
        <table className="w-full text-sm">
          <caption className="sr-only">So sánh điểm từng kỹ năng</caption>
          <tbody>{skills.map((skill) => {
            const score = result.scoreBreakdown[skill];
            if (!score) return null;
            const percent = Math.round(100 * score.score / score.maxScore);
            return <tr key={skill} title={`${skillNames[skill]}: ${percent}%`}>
              <th scope="row" className="py-2 pr-3 text-left font-medium">{skillNames[skill]}</th>
              <td className="w-full"><div className="h-2 overflow-hidden rounded-full bg-foreground/10">
                <div className="h-full rounded-r-full bg-[var(--progress-ink)]" style={{ width: `${percent}%` }} />
              </div></td>
              <td className="pl-3 text-right font-mono tabular-nums">{score.score}/{score.maxScore}</td>
            </tr>;
          })}</tbody>
        </table>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="section-title">Xem lại bài</h2>
        <button aria-pressed={onlyMistakes} className="rounded-xl border bg-card px-3 py-2 text-sm aria-pressed:border-brand aria-pressed:text-brand"
          onClick={() => setOnlyMistakes(!onlyMistakes)}>{onlyMistakes ? "Xem tất cả" : `Câu cần ôn (${mistakes})`}</button>
      </div>
      {onlyMistakes && !mistakes && <p className="panel p-6 text-center">Bạn đã đạt trọn điểm ở tất cả các câu.</p>}
      {paper.questions.map((question, index) => {
        const item = result.review[index];
        return <div key={item.id} hidden={onlyMistakes && item.correct}>
          <ReviewedAnswer question={question} item={item} index={index} level={paper.hskLevel} feedback={result.aiFeedback[item.id]} />
        </div>;
      })}
    </div>
  );
}
