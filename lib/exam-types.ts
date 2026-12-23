import type { ExamMode, MockExam } from "@prisma/client";
import type { ExamSections, JsonFields } from "./types";

export type { ExamMode };
export const skills = ["listening", "reading", "writing"] as const;
export type Skill = typeof skills[number];
export const skillNames = { listening: "Nghe", reading: "Đọc", writing: "Viết" };
export const modeNames = { full: "Thi thật", ...skillNames };
export const modes = ["full", ...skills] as const;

type ExamInfo = Pick<MockExam, "slug" | "title" | "hskLevel" | "durationMinutes">;
export interface ExamSummary extends ExamInfo {
  counts: Record<Skill, number>;
  bestScore: number | null;
  bestMaxScore: number | null;
  latestAttempt: { scoreTotal: number; maxScore: number; mode: ExamMode; createdAt: string } | null;
}

interface QuestionBase {
  id: string;
  question: string;
}

export type PublicQuestion = QuestionBase & (
  | { skill: "listening"; audioUrl: string; voice: "female" | "male"; options: string[] }
  | { skill: "reading"; passageZh: string; options: string[] }
  | { skill: "writing"; type: "reorder"; tokens: string[] }
  | { skill: "writing"; type: "paragraph"; keywords: string[] }
);

export interface ExamPaper extends ExamInfo {
  mode: ExamMode;
  questions: PublicQuestion[];
}

export type WritingFeedback = JsonFields["aiFeedbackJson"][string];
export interface ExamResult {
  attemptId: number;
  scoreTotal: number;
  maxScore: number;
  scoreBreakdown: JsonFields["scoreBreakdownJson"];
  aiFeedback: JsonFields["aiFeedbackJson"];
  review: {
    id: string;
    correct: boolean;
    correctAnswer: string;
    userAnswer: string;
    explanationVi: string;
    transcriptZh?: string;
  }[];
}

export function writingPrompt(item: ExamSections["writing"][number] | Extract<PublicQuestion, { skill: "writing" }>) {
  const material = item.type === "reorder" ? `Cụm từ: ${item.tokens.join(" / ")}` : `Từ khóa: ${item.keywords.join("、")}`;
  return `${item.question}\n${material}`;
}
