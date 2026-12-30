import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { grammarJsonSchema, vocabHanziJsonSchema } from "./types";
import { parseReading } from "./hsk-text";
import type { HskOverview, UnitDetail } from "./hsk-types";
import { isMastered, studyWord } from "./srs";

// Hai yêu cầu có thể cùng tạo thẻ, nhật ký ngày hoặc ghi chú đầu tiên.
// Nếu gặp xung đột khóa duy nhất, chạy lại cả giao dịch sau khi PostgreSQL đã hoàn tác.
export async function retryConcurrentCreate<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
    return write();
  }
}

export async function getHskOverview(userId: string | null): Promise<HskOverview> {
  return (await loadOverview(userId)).overview;
}

export function getDashboardOverview(userId: string, now: Date, tomorrow: Date) {
  return loadOverview(userId, now, tomorrow);
}

async function loadOverview(userId: string | null, now = new Date(), tomorrow?: Date) {
  const dashboard = !!tomorrow;
  const [units, vocabulary, progress, settings] = await Promise.all([
    prisma.unit.findMany({
      select: { slug: true, hskLevel: true, orderIndex: true, title: true, topic: true, vocabHanziJson: true },
      orderBy: [{ hskLevel: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.vocabulary.findMany({ select: { hanzi: true, hsk2Level: true, hsk3Level: true } }),
    userId ? prisma.srsCard.findMany({
      where: { userId }, select: { vocabHanzi: true, state: true, due: true, reps: dashboard, lastReview: dashboard },
    }) : [],
    userId ? prisma.userSettings.findUnique({ where: { userId }, select: { targetHskLevel: true, dailyGoalMinutes: true } }) : null,
  ]);
  const dueCount = progress.filter((card) => card.due <= now).length;
  const cards = new Map(progress.map((card) => [card.vocabHanzi, card]));
  const mastered = (hanzi: string) => isMastered(cards.get(hanzi) ?? null);
  // Thẻ mới chỉ lưu vào bộ sưu tập chưa phải là một từ đã học.
  const learned = new Set(dashboard ? progress.filter((card) => card.reps > 0 || card.lastReview || isMastered(card)).map((card) => card.vocabHanzi) : []);
  const learnedByLevel: number[] = [];
  const lastReviewByUnit = new Map<string, number>();
  const levels = Array.from({ length: 6 }, (_, index) => {
    const level = index + 1;
    // Lộ trình 1–6 theo HSK 2.0, ưu tiên danh sách bài học khi có từ dùng lại.
    const terms = new Set(vocabulary.filter((v) => (v.hsk2Level ?? v.hsk3Level) === level).map((v) => v.hanzi));
    const lessons = units.filter((u) => u.hskLevel === level).map(({ vocabHanziJson, ...unit }) => {
      const words = vocabHanziJsonSchema.parse(JSON.parse(vocabHanziJson));
      words.forEach((word) => terms.add(word));
      const count = words.filter(mastered).length;
      if (dashboard) lastReviewByUnit.set(unit.slug, words.reduce((latest, word) =>
        Math.max(latest, cards.get(word)?.lastReview?.getTime() ?? 0), 0));
      return {
        ...unit, total: words.length, mastered: count, completed: count > 0 && count === words.length,
        started: words.some((word) => cards.has(word)),
      };
    });
    if (dashboard) learnedByLevel.push([...terms].filter((word) => learned.has(word)).length);
    return { level, total: terms.size, mastered: [...terms].filter(mastered).length, units: lessons };
  });
  return {
    overview: { levels, dueCount, targetHskLevel: settings?.targetHskLevel ?? 1, dailyGoalMinutes: settings?.dailyGoalMinutes ?? 20 },
    learnedByLevel, lastReviewByUnit, learnedCount: learned.size,
    masteredCount: dashboard ? progress.filter(isMastered).length : 0,
    dueLaterToday: tomorrow ? progress.filter((card) => card.due > now && card.due < tomorrow).length : 0,
  };
}

export async function getHskUnit(slug: string, userId: string | null): Promise<UnitDetail | null> {
  const unit = await prisma.unit.findUnique({ where: { slug } });
  if (!unit) return null;
  const hanzi = vocabHanziJsonSchema.parse(JSON.parse(unit.vocabHanziJson));
  const [words, progress] = await Promise.all([
    prisma.vocabulary.findMany({ where: { hanzi: { in: hanzi } } }),
    userId ? prisma.srsCard.findMany({ where: { userId, vocabHanzi: { in: hanzi } } }) : [],
  ]);
  const byHanzi = new Map(words.map((word) => [word.hanzi, word]));
  const cards = new Map(progress.map((card) => [card.vocabId, card]));
  const now = new Date();
  const vocabulary = await Promise.all(hanzi.map((term) => {
    const word = byHanzi.get(term);
    if (!word) throw new Error(`Thiếu từ vựng trong bài: ${term}`);
    return studyWord({ ...word, srsCard: cards.get(word.id) ?? null }, now);
  }));
  return {
    slug: unit.slug, title: unit.title, hskLevel: unit.hskLevel, orderIndex: unit.orderIndex,
    topic: unit.topic, vocabulary, grammar: grammarJsonSchema.parse(JSON.parse(unit.grammarJson)),
    reading: parseReading(unit.readingJson),
  };
}
