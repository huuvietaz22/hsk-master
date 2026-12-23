import { prisma } from "./prisma";
import { grammarJsonSchema, vocabHanziJsonSchema } from "./types";
import { parseReading } from "./hsk-text";
import type { HskOverview, UnitDetail } from "./hsk-types";
import { isMastered, studyWord } from "./srs";

export async function getHskOverview(): Promise<HskOverview> {
  const now = new Date();
  const [units, vocabulary, settings, dueCount] = await prisma.$transaction([
    prisma.unit.findMany({
      select: { slug: true, hskLevel: true, orderIndex: true, title: true, topic: true, vocabHanziJson: true },
      orderBy: [{ hskLevel: "asc" }, { orderIndex: "asc" }],
    }),
    prisma.vocabulary.findMany({ select: {
      hanzi: true, hsk2Level: true, hsk3Level: true, srsCard: { select: { state: true } },
    } }),
    prisma.userSettings.findUnique({ where: { id: 1 }, select: { targetHskLevel: true } }),
    prisma.srsCard.count({ where: { due: { lte: now } } }),
  ]);
  const cards = new Map(vocabulary.map((v) => [v.hanzi, v.srsCard]));
  const mastered = (hanzi: string) => isMastered(cards.get(hanzi) ?? null);
  const levels = Array.from({ length: 6 }, (_, index) => {
    const level = index + 1;
    // Lộ trình 1–6 theo HSK 2.0, ưu tiên danh sách bài học khi có từ dùng lại.
    const terms = new Set(vocabulary.filter((v) => (v.hsk2Level ?? v.hsk3Level) === level).map((v) => v.hanzi));
    const lessons = units.filter((u) => u.hskLevel === level).map(({ vocabHanziJson, ...unit }) => {
      const words = vocabHanziJsonSchema.parse(JSON.parse(vocabHanziJson));
      words.forEach((word) => terms.add(word));
      const count = words.filter(mastered).length;
      return {
        ...unit, total: words.length, mastered: count, completed: count === words.length,
        started: words.some((word) => !!cards.get(word)),
      };
    });
    return { level, total: terms.size, mastered: [...terms].filter(mastered).length, units: lessons };
  });
  return { levels, dueCount, targetHskLevel: settings?.targetHskLevel ?? 1 };
}

export async function getHskUnit(slug: string): Promise<UnitDetail | null> {
  const unit = await prisma.unit.findUnique({ where: { slug } });
  if (!unit) return null;
  const hanzi = vocabHanziJsonSchema.parse(JSON.parse(unit.vocabHanziJson));
  const words = await prisma.vocabulary.findMany({ where: { hanzi: { in: hanzi } }, include: { srsCard: true } });
  const byHanzi = new Map(words.map((word) => [word.hanzi, word]));
  const now = new Date();
  const vocabulary = await Promise.all(hanzi.map((term) => {
    const word = byHanzi.get(term);
    if (!word) throw new Error(`Thiếu từ vựng trong bài: ${term}`);
    return studyWord(word, now);
  }));
  return {
    slug: unit.slug, title: unit.title, hskLevel: unit.hskLevel, orderIndex: unit.orderIndex,
    topic: unit.topic, vocabulary, grammar: grammarJsonSchema.parse(JSON.parse(unit.grammarJson)),
    reading: parseReading(unit.readingJson),
  };
}
