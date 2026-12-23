import type { PrismaClient } from "@prisma/client";
import { backupSchema, type ProgressBackup } from "./backup-schema";
import { contentJsonSchema, userAnswersJsonSchema, type JsonFields } from "./types";

export class BackupConflict extends Error {}

export async function exportProgress(db: PrismaClient): Promise<ProgressBackup> {
  const [cards, attempts, notes, logs, settings] = await db.$transaction([
    db.srsCard.findMany({ omit: { id: true, vocabId: true }, orderBy: { vocabHanzi: "asc" } }),
    db.examAttempt.findMany({ omit: { id: true, examId: true }, orderBy: { id: "asc" } }),
    db.mistakeNote.findMany({ omit: { id: true }, orderBy: { id: "asc" } }),
    db.studyLog.findMany({ omit: { id: true }, orderBy: { dateKey: "asc" } }),
    db.userSettings.findUnique({ where: { id: 1 } }),
  ]);
  return backupSchema.parse({
    schemaVersion: 1, timestamp: new Date().toISOString(),
    srsCards: cards.map((c) => ({ ...c, due: c.due.toISOString(), lastReview: c.lastReview?.toISOString() ?? null })),
    examAttempts: attempts.map((a) => ({
      ...a, createdAt: a.createdAt.toISOString(), scoreBreakdownJson: JSON.parse(a.scoreBreakdownJson),
      userAnswersJson: JSON.parse(a.userAnswersJson), aiFeedbackJson: JSON.parse(a.aiFeedbackJson),
    })),
    mistakeNotes: notes.map((m) => ({ ...m, createdAt: m.createdAt.toISOString(), contentJson: JSON.parse(m.contentJson) })),
    studyLogs: logs, userSettings: settings,
  });
}

/** Dùng khóa tự nhiên của nội dung ở máy đích. Không bao giờ nhận ID nội bộ từ tệp. */
export async function restoreProgress(db: PrismaClient, backup: ProgressBackup) {
  return db.$transaction(async (tx) => {
    const vocabulary = await tx.vocabulary.findMany({ select: { id: true, hanzi: true } });
    const exams = await tx.mockExam.findMany({ select: { id: true, slug: true } });
    const vocabIds = new Map(vocabulary.map((v) => [v.hanzi, v.id]));
    const examIds = new Map(exams.map((e) => [e.slug, e.id]));
    const missingVocab = backup.srsCards.filter((c) => !vocabIds.has(c.vocabHanzi));
    const missingExams = new Set(backup.examAttempts.map((a) => a.examSlug).filter((slug) => !examIds.has(slug)));
    if (missingVocab.length || missingExams.size) {
      throw new BackupConflict(`Thiếu ${missingVocab.length} từ vựng và ${missingExams.size} đề thi liên kết. Hãy nạp đủ nội dung trước. Chưa thay đổi dữ liệu.`);
    }

    const existingCards = await tx.srsCard.findMany({ select: { vocabHanzi: true, vocabId: true, lastReview: true, reps: true } });
    const byWord = new Map(existingCards.map((c) => [c.vocabHanzi, c]));
    let keptCards = 0;
    for (const item of backup.srsCards) {
      const existing = byWord.get(item.vocabHanzi);
      const vocabId = vocabIds.get(item.vocabHanzi);
      if (vocabId === undefined || (existing && existing.vocabId !== vocabId)) {
        throw new BackupConflict("Liên kết thẻ không nhất quán. Chưa thay đổi dữ liệu.");
      }
      const lastReview = item.lastReview ? new Date(item.lastReview) : null;
      const previousTime = existing?.lastReview?.getTime() ?? 0;
      const incomingTime = lastReview?.getTime() ?? 0;
      if (existing && (previousTime > incomingTime || (previousTime === incomingTime && existing.reps > item.reps))) {
        keptCards++;
        continue;
      }
      const data = { ...item, vocabId, due: new Date(item.due), lastReview };
      await tx.srsCard.upsert({ where: { vocabHanzi: item.vocabHanzi }, create: data, update: data });
    }

    // Hai bảng lịch sử không có khóa duy nhất ngoài ID cục bộ. Ghép theo khóa logic
    // trong cùng giao dịch, giữ các lần thi khác nhau của cùng một đề.
    const previousAttempts = await tx.examAttempt.findMany({
      select: { examSlug: true, mode: true, createdAt: true, userAnswersJson: true, scoreTotal: true },
    });
    // Hai lần thi có thể trùng thời điểm ở độ chính xác mili giây. Đối chiếu thêm
    // câu trả lời, điểm và số lần xuất hiện để không làm mất lịch sử khi chuyển máy.
    function attemptKey(slug: string, mode: string, at: Date, score: number, answers: JsonFields["userAnswersJson"]) {
      return JSON.stringify([slug, mode, at.getTime(), score, Object.keys(answers).sort().map((id) => [id, answers[id]])]);
    }
    const remaining = new Map<string, number>();
    for (const item of previousAttempts) {
      const answers = userAnswersJsonSchema.parse(JSON.parse(item.userAnswersJson));
      const key = attemptKey(item.examSlug, item.mode, item.createdAt, item.scoreTotal, answers);
      remaining.set(key, (remaining.get(key) ?? 0) + 1);
    }
    const newAttempts = [];
    for (const attempt of backup.examAttempts) {
      const examId = examIds.get(attempt.examSlug);
      if (examId === undefined) throw new BackupConflict("Không tìm thấy đề thi liên kết.");
      const createdAt = new Date(attempt.createdAt);
      const key = attemptKey(attempt.examSlug, attempt.mode, createdAt, attempt.scoreTotal, attempt.userAnswersJson);
      const matches = remaining.get(key) ?? 0;
      if (matches) {
        remaining.set(key, matches - 1);
        continue;
      }
      newAttempts.push({
        ...attempt, examId, createdAt, scoreBreakdownJson: JSON.stringify(attempt.scoreBreakdownJson),
        userAnswersJson: JSON.stringify(attempt.userAnswersJson), aiFeedbackJson: JSON.stringify(attempt.aiFeedbackJson),
      });
    }
    if (newAttempts.length) await tx.examAttempt.createMany({ data: newAttempts });

    const previousNotes = await tx.mistakeNote.findMany({
      select: { id: true, sourceType: true, refKey: true, createdAt: true, resolved: true, contentJson: true },
    });
    function noteKey(source: string, ref: string, at: Date, content: JsonFields["contentJson"]) {
      // Một câu thi chỉ có một ghi chú. Cùng một từ lại có thể bị gõ sai theo nhiều cách.
      return JSON.stringify(source === "exam" ? [source, ref] : [source, ref, at.getTime(), content]);
    }
    const byNote = new Map(previousNotes.map((m) => {
      const content = contentJsonSchema.parse(JSON.parse(m.contentJson));
      return [noteKey(m.sourceType, m.refKey, m.createdAt, content), m];
    }));
    const insertedNotes = new Set<string>();
    const newNotes = [];
    for (const item of backup.mistakeNotes) {
      const createdAt = new Date(item.createdAt);
      const key = noteKey(item.sourceType, item.refKey, createdAt, item.contentJson);
      const local = byNote.get(key);
      if (local) {
        // Không ghi đè ghi chú cá nhân hoặc mở lại lỗi đã khắc phục bằng một bản sao cũ.
        if (item.resolved && !local.resolved && local.createdAt.getTime() === createdAt.getTime()) {
          await tx.mistakeNote.update({ where: { id: local.id }, data: { resolved: true } });
        }
      } else if (!insertedNotes.has(key)) {
        insertedNotes.add(key);
        newNotes.push({ ...item, createdAt, contentJson: JSON.stringify(item.contentJson) });
      }
    }
    if (newNotes.length) await tx.mistakeNote.createMany({ data: newNotes });

    const logs = await tx.studyLog.findMany();
    const byDate = new Map(logs.map((l) => [l.dateKey, l]));
    for (const log of backup.studyLogs) {
      const existing = byDate.get(log.dateKey);
      await tx.studyLog.upsert({ where: { dateKey: log.dateKey }, create: log, update: {
        minutesStudied: Math.max(log.minutesStudied, existing?.minutesStudied ?? 0),
        cardsReviewed: Math.max(log.cardsReviewed, existing?.cardsReviewed ?? 0),
        unitsCompleted: Math.max(log.unitsCompleted, existing?.unitsCompleted ?? 0),
      } });
    }
    if (backup.userSettings) {
      const { id, ...settings } = backup.userSettings;
      await tx.userSettings.upsert({ where: { id }, create: backup.userSettings, update: settings });
    }
    return {
      cards: backup.srsCards.length - keptCards, keptCards, addedAttempts: newAttempts.length,
      addedNotes: newNotes.length, days: backup.studyLogs.length, settings: !!backup.userSettings,
    };
  }, { timeout: 60_000 });
}
