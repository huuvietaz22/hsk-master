import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { PrismaClient } from "@prisma/client";
import { BackupConflict, exportProgress, restoreProgress } from "../lib/backup";
import { backupSchema } from "../lib/backup-schema";
import { unit1 } from "../prisma/seed-data/unit-1";
import { exams } from "../prisma/seed-data/exams";

// Mỗi client chỉ dùng đường dẫn tuyệt đối tới tệp tạm, không dùng singleton của ứng dụng.
async function fixture(dir: string, offset: number) {
  const file = path.join(dir, `fixture-${offset}.db`).replaceAll("\\", "/");
  const db = new PrismaClient({ datasourceUrl: `file:${file}` });
  const sql = await readFile("prisma/migrations/20261221095023_init/migration.sql", "utf8");
  for (const statement of sql.split(";")) {
    if (statement.trim()) await db.$executeRawUnsafe(statement);
  }
  const { examples, ...word } = unit1.vocabulary[0];
  await db.vocabulary.create({ data: { ...word, id: offset + 1, examplesJson: JSON.stringify(examples) } });
  const { sections, ...exam } = exams[0];
  await db.mockExam.create({ data: { ...exam, id: offset + 2, sectionsJson: JSON.stringify(sections) } });
  return db;
}

const instant = "2026-02-12T10:30:00.000Z";
const progress = backupSchema.parse({
  schemaVersion: 1, timestamp: instant,
  srsCards: [{ vocabHanzi: "我", due: "2026-02-14T10:30:00.000Z", lastReview: instant,
    stability: 2.3, difficulty: 2.1, elapsedDays: 0, scheduledDays: 2, reps: 1, lapses: 0, state: 2 }],
  examAttempts: [instant, "2026-02-13T14:00:00.000Z"].map((createdAt) => ({
    examSlug: exams[0].slug, mode: "reading", scoreTotal: 20, createdAt,
    scoreBreakdownJson: { reading: { score: 20, maxScore: 100 } }, userAnswersJson: { "hsk1-mock-1-r1": "老师" }, aiFeedbackJson: {},
  })),
  mistakeNotes: [{ sourceType: "vocab", refKey: "我", contentJson: { question: "我", userAnswer: "wo1", correctAnswer: "wo3" },
    noteVi: "Ôn lại thanh ba.", createdAt: instant, resolved: false }],
  studyLogs: [{ dateKey: "2026-02-12", minutesStudied: 17, cardsReviewed: 1, unitsCompleted: 0 }],
  userSettings: { id: 1, dailyGoalMinutes: 23, targetHskLevel: 2, showPinyin: false, showToneColors: true, showTranslation: true, theme: "dark" },
});

test("Từ chối bản sao sai phiên bản, khóa trùng, ngày sai, dữ liệu lồng nhau sai hoặc có ID nội bộ", () => {
  const log = progress.studyLogs[0];
  for (const patch of [
    { schemaVersion: 2 }, { studyLogs: [log, log] }, { studyLogs: [{ ...log, dateKey: "2026-02-30" }] },
    { srsCards: [{ ...progress.srsCards[0], vocabId: 8 }] }, { srsCards: [{ ...progress.srsCards[0], state: 9 }] },
    { mistakeNotes: [{ ...progress.mistakeNotes[0], contentJson: { question: 42 } }] },
    { examAttempts: [{ ...progress.examAttempts[0], scoreTotal: 200 }] },
    { userSettings: { ...progress.userSettings, targetHskLevel: 7 } }, { vocabulary: [] },
  ]) assert.equal(backupSchema.safeParse({ ...progress, ...patch }).success, false);
});

test("Hai SQLite độc lập: ghép khóa tự nhiên, nhập lặp, giữ lịch mới, không sửa nội dung, hoàn tác khi lỗi", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "hsk-backup-test-"));
  const clients: PrismaClient[] = [];
  t.after(async () => {
    await Promise.all(clients.map((db) => db.$disconnect()));
    const files = await readdir(dir);
    if (files.every((name) => /^fixture-(0|70)\.db(-journal|-wal|-shm)?$/.test(name))) {
      await rm(dir, { recursive: true });
    }
  });
  const source = await fixture(dir, 0);
  clients.push(source);
  const target = await fixture(dir, 70);
  clients.push(target);
  const content = () => Promise.all([target.vocabulary.findMany(), target.mockExam.findMany(), target.unit.findMany(), target.officeScenario.findMany()]);
  const before = await content();
  await restoreProgress(source, progress);
  const copy = await exportProgress(source);
  assert.deepEqual({ ...copy, timestamp: instant }, progress);
  await restoreProgress(target, copy);
  await restoreProgress(target, copy);
  assert.equal((await target.srsCard.findFirstOrThrow()).vocabId, 71);
  assert.deepEqual((await target.examAttempt.findMany()).map((row) => row.examId), [72, 72]);
  assert.deepEqual({ ...await exportProgress(target), timestamp: instant }, progress);
  const sameTime = {
    ...copy,
    examAttempts: [...copy.examAttempts, copy.examAttempts[0]],
    mistakeNotes: [...copy.mistakeNotes, { ...copy.mistakeNotes[0], contentJson: { ...copy.mistakeNotes[0].contentJson, userAnswer: "wo4" } }],
  };
  await restoreProgress(target, sameTime);
  await restoreProgress(target, sameTime);
  assert.equal(await target.examAttempt.count(), 3);
  assert.equal(await target.mistakeNote.count(), 2);
  await target.studyLog.update({ where: { dateKey: "2026-02-12" }, data: { minutesStudied: 60 } });
  await target.srsCard.update({ where: { vocabHanzi: "我" }, data: { reps: 2, lastReview: new Date("2026-02-14T10:30:00Z") } });
  await target.mistakeNote.update({ where: { id: 1 }, data: { noteVi: "Đã học lại", resolved: true } });
  await restoreProgress(target, copy);
  const merged = await exportProgress(target);
  assert.equal(merged.studyLogs[0].minutesStudied, 60);
  assert.equal(merged.srsCards[0].reps, 2);
  assert.equal(merged.mistakeNotes[0].noteVi, "Đã học lại");
  assert.ok(merged.mistakeNotes[0].resolved);
  await assert.rejects(restoreProgress(target, { ...copy, examAttempts: [{ ...copy.examAttempts[0], examSlug: "missing" }] }), BackupConflict);
  await assert.rejects(restoreProgress(target, { ...copy, srsCards: [{ ...copy.srsCards[0], vocabHanzi: "缺" }] }), BackupConflict);
  await target.$executeRawUnsafe("CREATE TRIGGER fail_test BEFORE UPDATE ON UserSettings BEGIN SELECT RAISE(ABORT, 'rollback test'); END");
  await assert.rejects(restoreProgress(target, { ...copy, studyLogs: [{ ...copy.studyLogs[0], minutesStudied: 99 }] }));
  assert.deepEqual({ ...await exportProgress(target), timestamp: merged.timestamp }, merged);
  assert.deepEqual(await content(), before);
});
