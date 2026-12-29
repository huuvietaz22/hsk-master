import type { SrsCard, Unit, Vocabulary } from "@prisma/client";
import type { Grade } from "ts-fsrs";
import type { Example, GrammarPoint, Reading } from "./types";

export type CardSnapshot = Omit<SrsCard, "userId" | "due" | "lastReview"> & {
  due: string;
  lastReview: string | null;
};

export type HskWord = Omit<Vocabulary, "examplesJson"> & {
  examples: Example[];
  srsCard: CardSnapshot | null;
  isDue: boolean;
  mastered: boolean;
  intervals: { grade: Grade; seconds: number }[];
};

export type UnitInfo = Pick<Unit, "slug" | "title" | "topic" | "hskLevel" | "orderIndex">;
export interface UnitDetail extends UnitInfo {
  vocabulary: HskWord[];
  reading: Reading;
  grammar: GrammarPoint[];
}

export interface UnitProgress extends UnitInfo {
  total: number;
  mastered: number;
  started: boolean;
  completed: boolean;
}

export interface HskOverview {
  levels: { level: number; mastered: number; total: number; units: UnitProgress[] }[];
  dueCount: number;
  targetHskLevel: number;
  dailyGoalMinutes: number;
}

export interface StudyClock {
  dateKey: string;
  remainderMs: number;
}

export interface ReviewResult {
  card: CardSnapshot;
  clock: StudyClock;
  mastered: boolean;
  xpDelta: number;
}
