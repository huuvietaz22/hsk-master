import { createHash } from "node:crypto";
import type { MistakeNote, PrismaClient } from "@prisma/client";
import { backupSchema, type ProgressBackup } from "./backup-schema";
import { contentJsonSchema, userAnswersJsonSchema, type JsonFields } from "./types";

export class InvalidBackup extends Error {}
export class BackupConflict extends Error {}

const internalIds = { id: true, userId: true } as const;
type BackupNote = ProgressBackup["mistakeNotes"][number];

function noteKey({ sourceType, refKey, createdAt, contentJson }: BackupNote) {
  // Một câu thi có một ghi chú; cùng một từ có thể bị gõ sai theo nhiều cách.
  return JSON.stringify(sourceType === "exam" ? [sourceType, refKey] : [sourceType, refKey, Date.parse(createdAt), contentJson]);
}

// SQLite cho phép nhiều ghi chú cùng refKey. Chỉ thêm hậu tố trong CSDL,
// không dùng nội dung ghi chú cá nhân hay trạng thái đã sửa làm khóa.
function extraRef(note: BackupNote, index: number) {
  const fingerprint = createHash("sha256").update(noteKey(note)).digest("hex");
  return `${note.refKey}#v1:${index}:${fingerprint}`;
}

function portableNote(row: Omit<MistakeNote, "id" | "userId">): BackupNote {
  const note = { ...row, createdAt: row.createdAt.toISOString(), contentJson: contentJsonSchema.parse(JSON.parse(row.contentJson)) };
  const suffix = /#v1:(\d+):[a-f0-9]{64}$/.exec(row.refKey);
  if (!suffix) return note;
  const original = { ...note, refKey: row.refKey.slice(0, suffix.index) };
  return extraRef(original, Number(suffix[1])) === row.refKey ? original : note;
}

export async function exportProgress(db: PrismaClient, userId: string): Promise<ProgressBackup> {
  if (!userId) throw new Error("Chưa xác định được tài khoản cần sao lưu.");
  const where = { userId };
  const [cards, attempts, notes, logs, settings] = await db.$transaction([
    db.srsCard.findMany({ where, omit: { ...internalIds, vocabId: true }, orderBy: { vocabHanzi: "asc" } }),
    db.examAttempt.findMany({ where, omit: { ...internalIds, examId: true }, orderBy: { id: "asc" } }),
    db.mistakeNote.findMany({ where, omit: internalIds, orderBy: { id: "asc" } }),
    db.studyLog.findMany({ where, omit: internalIds, orderBy: { dateKey: "asc" } }),
    db.userSettings.findUnique({ where, omit: internalIds }),
  ], { isolationLevel: "RepeatableRead" });
  return backupSchema.parse({
    schemaVersion: 1, timestamp: new Date().toISOString(),
    srsCards: cards.map((c) => ({ ...c, due: c.due.toISOString(), lastReview: c.lastReview?.toISOString() ?? null })),
    examAttempts: attempts.map((a) => ({
      ...a, createdAt: a.createdAt.toISOString(), scoreBreakdownJson: JSON.parse(a.scoreBreakdownJson),
      userAnswersJson: JSON.parse(a.userAnswersJson), aiFeedbackJson: JSON.parse(a.aiFeedbackJson),
    })),
    mistakeNotes: notes.map(portableNote),
    studyLogs: logs, userSettings: settings ? { ...settings, id: 1 } : null,
  });
}

/** Dùng khóa tự nhiên của nội dung ở máy đích. Không bao giờ nhận ID nội bộ từ tệp. */
export async function restoreProgress(db: PrismaClient, input: unknown, userId: string) {
  if (!userId) throw new BackupConflict("Chưa xác định được tài khoản cần khôi phục.");
  const parsed = backupSchema.safeParse(input);
  if (!parsed.success) {
    throw new InvalidBackup("Bản sao lưu sai định dạng, có dữ liệu không hợp lệ hoặc không đúng phiên bản. Chưa thay đổi dữ liệu.");
  }
  const backup = parsed.data;
  return db.$transaction(async (tx) => {
    // Khóa theo tài khoản trước khi đối chiếu lịch sử. Với READ COMMITTED, lần
    // khôi phục đang chờ sẽ thấy dữ liệu mà giao dịch trước vừa ghi xong.
    const [owner] = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "User" WHERE "id" = ${userId} AND "status" = 'ACTIVE' FOR UPDATE
    `;
    if (!owner) throw new BackupConflict("Tài khoản không còn hoạt động. Chưa thay đổi dữ liệu.");

    const vocabulary = await tx.vocabulary.findMany({ select: { id: true, hanzi: true } });
    const exams = await tx.mockExam.findMany({ select: { id: true, slug: true } });
    const vocabIds = new Map(vocabulary.map((v) => [v.hanzi, v.id]));
    const examIds = new Map(exams.map((e) => [e.slug, e.id]));
    const missingVocab = backup.srsCards.filter((c) => !vocabIds.has(c.vocabHanzi));
    const missingExams = new Set(backup.examAttempts.map((a) => a.examSlug).filter((slug) => !examIds.has(slug)));
    if (missingVocab.length || missingExams.size) {
      throw new BackupConflict(`Thiếu ${missingVocab.length} từ vựng và ${missingExams.size} đề thi liên kết. Hãy nạp đủ nội dung trước. Chưa thay đổi dữ liệu.`);
    }

    const existingCards = await tx.srsCard.findMany({
      where: { userId }, select: { vocabHanzi: true, vocabId: true, lastReview: true, reps: true },
    });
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
      await tx.srsCard.upsert({
        where: { userId_vocabHanzi: { userId, vocabHanzi: item.vocabHanzi } },
        create: { ...data, userId }, update: data,
      });
    }

    const previousAttempts = await tx.examAttempt.findMany({
      where: { userId },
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
        ...attempt, userId, examId, createdAt, scoreBreakdownJson: JSON.stringify(attempt.scoreBreakdownJson),
        userAnswersJson: JSON.stringify(attempt.userAnswersJson), aiFeedbackJson: JSON.stringify(attempt.aiFeedbackJson),
      });
    }
    if (newAttempts.length) await tx.examAttempt.createMany({ data: newAttempts });

    const previousNotes = await tx.mistakeNote.findMany({
      where: { userId }, omit: internalIds, orderBy: { id: "desc" },
    });
    const byNote = new Map<string, typeof previousNotes>();
    const usedRefs = new Set(previousNotes.map((m) => m.refKey));
    for (const row of previousNotes) {
      const key = noteKey(portableNote(row));
      const matches = byNote.get(key) ?? [];
      matches.push(row);
      byNote.set(key, matches);
    }
    const nextIndex = new Map<string, number>();
    const newNotes = [];
    for (const item of backup.mistakeNotes) {
      const createdAt = new Date(item.createdAt);
      const key = noteKey(item);
      // Mỗi bản ghi cũ chỉ khớp một lần, kể cả khi hai lỗi trùng thời điểm.
      const local = byNote.get(key)?.pop();
      if (local) {
        // Không ghi đè ghi chú cá nhân hoặc mở lại lỗi đã khắc phục bằng một bản sao cũ.
        if (item.resolved && !local.resolved && local.createdAt.getTime() === createdAt.getTime()) {
          await tx.mistakeNote.update({
            where: { userId_refKey: { userId, refKey: local.refKey } }, data: { resolved: true },
          });
        }
        continue;
      }
      let refKey = item.refKey;
      let index = nextIndex.get(key) ?? 1;
      while (usedRefs.has(refKey)) refKey = extraRef(item, index++);
      nextIndex.set(key, index);
      usedRefs.add(refKey);
      newNotes.push({ ...item, userId, refKey, createdAt, contentJson: JSON.stringify(item.contentJson) });
    }
    if (newNotes.length) await tx.mistakeNote.createMany({ data: newNotes });

    const logs = await tx.studyLog.findMany({ where: { userId } });
    const byDate = new Map(logs.map((l) => [l.dateKey, l]));
    for (const log of backup.studyLogs) {
      const existing = byDate.get(log.dateKey);
      await tx.studyLog.upsert({
        where: { userId_dateKey: { userId, dateKey: log.dateKey } }, create: { ...log, userId },
        update: {
          minutesStudied: Math.max(log.minutesStudied, existing?.minutesStudied ?? 0),
          cardsReviewed: Math.max(log.cardsReviewed, existing?.cardsReviewed ?? 0),
          unitsCompleted: Math.max(log.unitsCompleted, existing?.unitsCompleted ?? 0),
        },
      });
    }
    if (backup.userSettings) {
      const { dailyGoalMinutes, targetHskLevel, showPinyin, showToneColors, showTranslation, theme } = backup.userSettings;
      const settings = { dailyGoalMinutes, targetHskLevel, showPinyin, showToneColors, showTranslation, theme };
      await tx.userSettings.upsert({ where: { userId }, create: { ...settings, userId }, update: settings });
    }
    return {
      cards: backup.srsCards.length - keptCards, keptCards, addedAttempts: newAttempts.length,
      addedNotes: newNotes.length, days: backup.studyLogs.length, settings: !!backup.userSettings,
    };
  }, { timeout: 60_000, isolationLevel: "ReadCommitted" });
}
