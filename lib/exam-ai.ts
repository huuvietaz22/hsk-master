import { z } from "zod";
import { writingFeedbackSchema } from "./types";

const line = z.string().trim().min(1);
export const writingRequest = z.strictObject({
  hskLevel: z.int().min(3).max(6),
  prompt: line.max(6000),
  userAnswer: line.max(4000),
});

export const writingGrade = writingFeedbackSchema.safeExtend({
  score: z.number().min(0).max(100),
  maxScore: z.number().positive().max(100),
  corrections: z.array(z.strictObject({
    original: line.max(4000), fixed: line.max(4000), reasonVi: line.max(2000),
  })).max(100),
  overallFeedbackVi: line.max(6000),
  upgradedVersionZh: line.max(8000).regex(/\p{Script=Han}/u),
  upgradedVersionVi: line.max(8000),
}).refine((grade) => grade.score <= grade.maxScore, "Điểm vượt quá mức tối đa.");

export const explainRequest = z.strictObject({
  hskLevel: z.int().min(1).max(6),
  skill: z.enum(["listening", "reading"]),
  question: line.max(4000),
  contextZh: line.max(8000),
  options: z.array(line.max(1000)).min(2).max(12),
  correctAnswer: line.max(1000),
  userAnswer: line.max(1000).nullable(),
}).refine(({ options, correctAnswer, userAnswer }) => options.includes(correctAnswer) &&
  (userAnswer === null || options.includes(userAnswer)) && userAnswer !== correctAnswer);

export const deepExplanation = z.strictObject({
  explanationVi: line.max(4000), grammarVi: line.max(3000), vocabularyVi: line.max(3000), trapVi: line.max(3000),
});
export type Explanation = z.infer<typeof deepExplanation>;
