import type { MockExam } from "@prisma/client";
import { z } from "zod";
import { writingGrade } from "./exam-ai";
import { gradeReceipt, verifyReceipt } from "./exam-receipt";
import { modes, skills, writingPrompt, type ExamMode, type ExamPaper, type ExamResult, type PublicQuestion } from "./exam-types";
import { contentJsonSchema, scoreBreakdownJsonSchema, userAnswersJsonSchema, aiFeedbackJsonSchema, type ExamSections } from "./types";

export const modeSchema = z.enum(modes);
export const levelSchema = z.string().regex(/^[1-6]$/).transform(Number);
const questionId = z.string().min(1).max(200).refine((id) => !Object.hasOwn(Object.prototype, id));
export const submissionSchema = z.strictObject({
  mode: modeSchema,
  answers: z.record(questionId, z.string().trim().max(4000).nullable()),
  elapsedSeconds: z.int().nonnegative().max(86_400),
  submittedAt: z.iso.datetime().optional(),
  aiFeedback: z.record(questionId, writingGrade).default({}),
  receipts: z.record(questionId, z.string().regex(/^[a-f0-9]{64}$/)).default({}),
});
export type Submission = z.infer<typeof submissionSchema>;

export function publicPaper(exam: MockExam, sections: ExamSections, mode: ExamMode): ExamPaper {
  const { slug, title, hskLevel, durationMinutes } = exam;
  const questions: PublicQuestion[] = [];
  // Chỉ đưa các trường cần thiết tới trình duyệt. URL TTS trong dữ liệu gốc chứa lời thoại.
  if (mode === "full" || mode === "listening") {
    for (const { id, question, options, voice, audioUrl } of sections.listening) {
      const url = audioUrl.startsWith("/audio/") ? audioUrl : `/api/audio?${new URLSearchParams({ exam: slug, questionId: id })}`;
      questions.push({ skill: "listening", id, question, options, voice, audioUrl: url });
    }
  }
  if (mode === "full" || mode === "reading") {
    for (const { id, question, options, passageZh } of sections.reading) {
      questions.push({ skill: "reading", id, question, options, passageZh });
    }
  }
  if (mode === "full" || mode === "writing") {
    for (const item of sections.writing) {
      const base = { id: item.id, question: item.question, skill: "writing" as const };
      questions.push(item.type === "reorder" ? { ...base, type: item.type, tokens: item.tokens }
        : { ...base, type: item.type, keywords: item.keywords });
    }
  }
  return { slug, title, hskLevel, durationMinutes, mode, questions };
}

export class InvalidSubmission extends Error {}

export function markExam(userId: string, exam: MockExam, sections: ExamSections, submission: Submission) {
  const { mode, answers, aiFeedback, receipts } = submission;
  const selected = skills.filter((skill) => (mode === "full" || mode === skill) && sections[skill].length);
  if (!selected.length) throw new InvalidSubmission("Đề này không có phần thi đã chọn.");
  const ids = new Set(selected.flatMap((skill) => sections[skill].map((q) => q.id)));
  if (Object.keys(answers).some((id) => !ids.has(id))) throw new InvalidSubmission("Có câu trả lời không thuộc phần thi này.");
  const written = new Set(sections.writing.filter((q) => ids.has(q.id) && answers[q.id]).map((q) => q.id));
  if ([...Object.keys(aiFeedback), ...Object.keys(receipts)].some((id) => !written.has(id))) {
    throw new InvalidSubmission("Có nhận xét không khớp với câu viết.");
  }

  const review: ExamResult["review"] = [];
  const scoreBreakdown: ExamResult["scoreBreakdown"] = {};
  const mistakes: { refKey: string; contentJson: string }[] = [];
  const normalized: Record<string, string | null> = {};
  let scoreTotal = 0;
  for (const skill of selected) {
    let earned = 0;
    for (const item of sections[skill]) {
      const answer = answers[item.id] || "";
      normalized[item.id] = answer || null;
      let fraction = 0;
      if ("options" in item) {
        if (answer && !item.options.includes(answer)) throw new InvalidSubmission("Lựa chọn không có trong đề thi.");
        fraction = Number(answer === item.answer);
      } else if (answer) {
        const feedback = aiFeedback[item.id];
        const receipt = receipts[item.id];
        if (!feedback || !receipt || !verifyReceipt(receipt, gradeReceipt(userId, exam.hskLevel, writingPrompt(item), answer, feedback))) {
          throw new InvalidSubmission("Kết quả chấm Viết không khớp. Hãy chấm lại bài viết.");
        }
        fraction = feedback.score / feedback.maxScore;
      }
      const correct = fraction === 1;
      earned += fraction;
      review.push({
        id: item.id, userAnswer: answer, correct, correctAnswer: item.answer, explanationVi: item.explanationVi,
        ...("transcriptZh" in item && { transcriptZh: item.transcriptZh }),
      });
      if (!correct) {
        const context = "passageZh" in item ? item.passageZh : "transcriptZh" in item ? item.transcriptZh : "";
        const content = contentJsonSchema.parse({
          question: "type" in item ? writingPrompt(item) : `${context}\n${item.question}`,
          userAnswer: answer || null, correctAnswer: item.answer,
          explanationVi: aiFeedback[item.id]?.overallFeedbackVi ?? item.explanationVi,
          audioUrl: "audioUrl" in item ? item.audioUrl : undefined,
        });
        mistakes.push({ refKey: `${exam.slug}:${item.id}`, contentJson: JSON.stringify(content) });
      }
    }
    const score = Math.round(100 * earned / sections[skill].length);
    scoreBreakdown[skill] = { score, maxScore: 100 };
    scoreTotal += score;
  }
  const result = { scoreTotal, maxScore: selected.length * 100, scoreBreakdown, aiFeedback, review };
  const data = {
    examId: exam.id, examSlug: exam.slug, mode, scoreTotal,
    scoreBreakdownJson: JSON.stringify(scoreBreakdownJsonSchema.parse(scoreBreakdown)),
    userAnswersJson: JSON.stringify(userAnswersJsonSchema.parse(normalized)),
    aiFeedbackJson: JSON.stringify(aiFeedbackJsonSchema.parse(aiFeedback)),
  };
  return { result, data, mistakes };
}
