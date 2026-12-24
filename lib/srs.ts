import type { SrsCard, Vocabulary } from "@prisma/client";
import { DefaultScheduler, State, type DefaultSchedulerCard, type Grade } from "ts-fsrs";
import type { CardSnapshot, HskWord, StudyClock } from "./hsk-types";
import { examplesJsonSchema } from "./types";

// Với một bước học ngắn, learningStep luôn là 0. Không cần mượn elapsedDays
// hoặc thêm cột để khôi phục chính xác thẻ sau khi khởi động lại.
const scheduler = DefaultScheduler({ version: "FSRS-6", learningSteps: ["10m"], relearningSteps: ["10m"] });

export function toSnapshot(card: SrsCard): CardSnapshot {
  return {
    id: card.id, vocabId: card.vocabId, vocabHanzi: card.vocabHanzi,
    due: card.due.toISOString(), lastReview: card.lastReview?.toISOString() ?? null,
    stability: card.stability, difficulty: card.difficulty, elapsedDays: card.elapsedDays,
    scheduledDays: card.scheduledDays, reps: card.reps, lapses: card.lapses, state: card.state,
  };
}

export function isMastered(card: Pick<SrsCard, "state"> | null) {
  return card?.state === State.Review;
}

function restore(card: SrsCard): DefaultSchedulerCard<"FSRS-6"> {
  const { state, stability, difficulty, reps, lapses, scheduledDays } = card;
  if (state !== State.New && state !== State.Learning && state !== State.Review && state !== State.Relearning) {
    throw new Error("Trạng thái thẻ không hợp lệ.");
  }
  return {
    cardId: String(card.vocabId), state, stability, difficulty, reps, lapses, scheduledDays,
    dueAt: card.due, lastReviewAt: card.lastReview, learningStep: 0,
    scheduleStatus: state === State.New ? "new" : state === State.Review ? "review" : "learning",
  };
}

export async function initialCard(vocabId: number, vocabHanzi: string, now: Date) {
  const card = (await scheduler).newCard({ now, cardId: String(vocabId) });
  return {
    vocabId, vocabHanzi, due: card.dueAt, difficulty: card.difficulty, stability: card.stability,
    state: card.state, reps: card.reps, lapses: card.lapses, scheduledDays: card.scheduledDays, elapsedDays: 0,
  };
}

export async function studyWord(row: Vocabulary & { srsCard: SrsCard | null }, now: Date): Promise<HskWord> {
  const { srsCard, examplesJson, ...word } = row;
  const isDue = !!srsCard && srsCard.due <= now;
  const engine = await scheduler;
  const card = srsCard ? restore(srsCard) : engine.newCard({ now, cardId: String(word.id) });
  const intervals = !srsCard || isDue ? Array.from(engine.preview({ card, now }), (item) => ({
    grade: item.grade,
    seconds: Math.round((item.card.dueAt.getTime() - now.getTime()) / 1000),
  })) : [];
  return {
    ...word, examples: examplesJsonSchema.parse(JSON.parse(examplesJson)),
    srsCard: srsCard && toSnapshot(srsCard), isDue, mastered: isMastered(srsCard), intervals,
  };
}

export async function scheduleReview(stored: SrsCard, grade: Grade, now: Date) {
  const { card } = (await scheduler).review({ card: restore(stored), now, grade });
  const elapsed = stored.lastReview ? now.getTime() - stored.lastReview.getTime() : 0;
  return {
    due: card.dueAt, lastReview: card.lastReviewAt, state: card.state,
    stability: card.stability, difficulty: card.difficulty, reps: card.reps, lapses: card.lapses,
    scheduledDays: card.scheduledDays, elapsedDays: Math.max(0, Math.floor(elapsed / 86_400_000)),
  };
}

// StudyLog ghi phút nguyên. Chỉ làm tròn lên tổng thời gian, không cộng một phút cho mỗi lần lật.
export function studyTime(dateKey: string, elapsedMs: number, previous?: StudyClock) {
  const remainder = previous?.dateKey === dateKey ? previous.remainderMs : 0;
  const total = elapsedMs + remainder;
  return {
    minutes: Math.ceil(total / 60_000) - Math.ceil(remainder / 60_000),
    clock: { dateKey, remainderMs: total % 60_000 },
  };
}
