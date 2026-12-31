import { z } from "zod";

export const personas = { friendly: "Thân thiện", professional: "Chuyên nghiệp", challenging: "Hỏi xoáy" } as const;
export const levels = { "3-4": "HSK 3–4", "5": "HSK 5", "6": "HSK 6" } as const;
export const roles = ["IT / Phần mềm", "Hành chính – Văn phòng", "Biên phiên dịch", "Kinh doanh – XNK"] as const;
export const answerLimit = 1500;
const text = (max: number) => z.string().trim().min(1).max(max);
const chinese = (max: number) => text(max).regex(/\p{Script=Han}/u);
const pinyin = (max: number) => text(max).regex(/\p{Script=Latin}/u).refine((s) => !/\p{Script=Han}/u.test(s));

export const configSchema = z.strictObject({
  role: text(100), jobDescription: z.string().trim().max(2000).optional(),
  hskLevel: z.enum(["3-4", "5", "6"]), persona: z.enum(["friendly", "professional", "challenging"]),
  totalQuestions: z.literal([5, 8]),
});
export type InterviewConfig = z.infer<typeof configSchema>;
export type InterviewSetup = InterviewConfig & { showPinyin: boolean; autoRead: boolean };

const message = z.discriminatedUnion("role", [
  z.strictObject({ role: z.literal("interviewer"), content: chinese(500) }),
  z.strictObject({ role: z.literal("candidate"), content: text(answerLimit) }),
]);
export type InterviewMessage = z.infer<typeof message>;

const conversation = configSchema.extend({
  currentQuestion: z.int().min(0).max(8).default(0),
  history: z.array(message).max(16).refine((items) => items.every((item, i) => item.role === (i % 2 === 0 ? "interviewer" : "candidate"))).default([]),
});
export const turnInput = conversation.extend({
  action: z.enum(["start", "answer", "hint"]).default("answer"),
  answer: text(answerLimit).optional(),
}).refine(({ action, answer, history, currentQuestion, totalQuestions }) => {
  if (action === "start") return currentQuestion === 0 && history.length === 0 && answer === undefined;
  return currentQuestion >= 1 && currentQuestion <= totalQuestions && history.length === 2 * currentQuestion - 1
    && (action === "answer" ? answer !== undefined : answer === undefined);
});
export const evaluationInput = conversation.refine(({ history, currentQuestion, totalQuestions }) =>
  currentQuestion >= 1 && currentQuestion <= totalQuestions && history.length === currentQuestion * 2);

const vocabulary = z.strictObject({ hanzi: chinese(80), pinyin: pinyin(240), meaningVi: text(240) });
export const replySchema = z.object({
  interviewerReply: chinese(500), pinyin: pinyin(1800), vietnameseTranslation: text(1200), quickTip: text(200).nullable(),
});
const indexed = { questionIndex: z.int().min(1).max(8), isFinished: z.boolean() };
export const turnSchema = replySchema.extend(indexed);
export type InterviewTurn = z.infer<typeof turnSchema>;
export const hintContent = z.object({
  structure: chinese(500),
  keywords: z.array(vocabulary).min(3).max(4).refine((words) => new Set(words.map((word) => word.hanzi)).size === words.length),
});
export const hintSchema = hintContent.extend({ ...indexed, isFinished: z.literal(false) });
export type InterviewHint = z.infer<typeof hintSchema>;

const score = z.int().min(0).max(100);
export const improvementSchema = z.strictObject({
  originalAnswer: text(answerLimit), issueVi: text(600), upgradedChinese: chinese(1500),
  upgradedPinyin: pinyin(4800), upgradedVi: text(2400),
});
export const reportSchema = z.strictObject({
  overallScore: score, verdict: z.enum(["PASS", "BORDERLINE", "RETRY"]), summaryVi: text(1200),
  scores: z.strictObject({ fluency: score, vocabulary: score, grammar: score, relevance: score }),
  improvements: z.array(improvementSchema).min(2).max(4),
  keyVocabulary: z.array(vocabulary).min(4).max(6),
});
export type InterviewReport = z.infer<typeof reportSchema>;

export const savedReportSchema = z.strictObject({
  date: z.iso.datetime(), setup: configSchema.omit({ jobDescription: true }).extend({ showPinyin: z.boolean(), autoRead: z.boolean() }),
  answered: z.int().min(1).max(8), seconds: z.int().nonnegative(), report: reportSchema,
});
export type SavedReport = z.infer<typeof savedReportSchema>;
