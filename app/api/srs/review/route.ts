import type { SrsCard } from "@prisma/client";
import { z } from "zod";
import { Rating } from "ts-fsrs";
import { prisma } from "@/lib/prisma";
import { initialCard, isMastered, scheduleReview, studyTime, toSnapshot } from "@/lib/srs";
import { dateKey } from "@/lib/study-log";
import type { ReviewResult } from "@/lib/hsk-types";

const positiveId = z.int().positive();
const input = z.strictObject({
  cardId: positiveId.optional(),
  vocabId: positiveId.optional(),
  rating: z.union([
    z.literal([1, 2, 3, 4]),
    z.enum(["Again", "Hard", "Good", "Easy"]).transform((key) => Rating[key]),
  ]),
  expectedReps: z.int().nonnegative().optional(),
  elapsedMs: z.int().min(1).max(600_000).default(1_000),
  clock: z.strictObject({ dateKey: z.iso.date(), remainderMs: z.int().min(0).max(59_999) }).optional(),
}).refine(({ cardId, vocabId }) => !!cardId !== !!vocabId);

export async function POST(request: Request) {
  const body = input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Thẻ hoặc mức đánh giá không hợp lệ." }, { status: 400 });
  const { cardId, vocabId, rating, expectedReps, elapsedMs, clock } = body.data;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const day = dateKey(now);
      let current: SrsCard | null = await tx.srsCard.findUnique({
        where: vocabId ? { vocabId } : { id: cardId },
      });
      if (!current && vocabId) {
        // Không tạo lại thẻ từ một yêu cầu cũ nếu trước đó đã có lịch ôn.
        if (expectedReps) return "stale";
        const word = await tx.vocabulary.findUnique({ where: { id: vocabId }, select: { hanzi: true } });
        if (!word) return null;
        current = await tx.srsCard.create({ data: await initialCard(vocabId, word.hanzi, now) });
      }
      if (!current) return null;
      if (current.due > now || (expectedReps !== undefined && current.reps !== expectedReps)) return "stale";

      const next = await scheduleReview(current, rating, now);
      const updated = await tx.srsCard.updateMany({
        where: { id: current.id, reps: current.reps, due: { lte: now } }, data: next,
      });
      if (!updated.count) return "stale";
      const time = studyTime(day, elapsedMs, clock);
      await tx.studyLog.upsert({
        where: { dateKey: day },
        create: { dateKey: day, cardsReviewed: 1, minutesStudied: time.minutes, unitsCompleted: 0 },
        update: { cardsReviewed: { increment: 1 }, minutesStudied: { increment: time.minutes } },
      });
      return {
        card: toSnapshot({ ...current, ...next }), clock: time.clock, mastered: isMastered(next),
      } satisfies ReviewResult;
    });
    if (!result) return Response.json({ error: "Không tìm thấy thẻ hoặc từ vựng." }, { status: 404 });
    if (result === "stale") {
      return Response.json({ error: "Thẻ đã được ôn hoặc chưa đến hạn. Hãy tải lại danh sách." }, { status: 409 });
    }
    return Response.json(result);
  } catch {
    return Response.json({ error: "Chưa ghi nhận được lượt ôn. Vui lòng thử lại." }, { status: 500 });
  }
}
