import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { BackupConflict, exportProgress, InvalidBackup, restoreProgress } from "../lib/backup";
import { backupSchema, withoutBackupOwners } from "../lib/backup-schema";
import { unit1 } from "../prisma/seed-data/unit-1";
import { exams } from "../prisma/seed-data/exams";

const testDatabaseUrl = process.env.TEST_DATABASE_URL?.trim();

async function fixture(t: TestContext, testUrl: string) {
  const url = new URL(testUrl);
  assert.ok(["postgresql:", "postgres:"].includes(url.protocol) && url.hostname && url.pathname.length > 1,
    "TEST_DATABASE_URL phải chỉ rõ cơ sở dữ liệu PostgreSQL dùng cho kiểm thử.");
  const schema = `backup_test_${randomUUID().replaceAll("-", "")}`;
  url.searchParams.set("schema", schema);
  const migrations = path.resolve("prisma", "migrations");
  const init = (await readdir(migrations)).filter((name) => name.endsWith("_init_postgres_multiuser"));
  assert.equal(init.length, 1);
  const sql = (await readFile(path.join(migrations, init[0], "migration.sql"), "utf8"))
    .replace('CREATE SCHEMA IF NOT EXISTS "public";', "");
  assert.doesNotMatch(sql, /\bpublic\b/i);

  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient({ datasourceUrl: url.href });
  let created = false;
  t.after(async () => {
    try {
      if (created) await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    } finally {
      await db.$disconnect();
    }
  });
  // Chỉ dọn schema vừa tạo thành công, kể cả khi khởi tạo bảng thất bại.
  await db.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  created = true;
  const [current] = await db.$queryRaw<{ name: string }[]>`SELECT current_schema()::text AS name`;
  assert.equal(current.name, schema);
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL search_path TO "${schema}"`);
    for (const statement of sql.split(";")) {
      if (statement.trim()) await tx.$executeRawUnsafe(statement);
    }
  }, { timeout: 60_000 });
  const { examples, ...word } = unit1.vocabulary[0];
  await db.vocabulary.create({ data: { ...word, id: 71, examplesJson: JSON.stringify(examples) } });
  const { sections, ...exam } = exams[0];
  await db.mockExam.create({ data: { ...exam, id: 72, sectionsJson: JSON.stringify(sections) } });
  const source = await db.user.create({ data: { email: "source@example.test" } });
  const target = await db.user.create({ data: { email: "target@example.test" } });
  return { db, schema, source, target };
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

test("Đọc được bản sao v1 có nhiều lỗi cùng từ, có hoặc không có cài đặt", () => {
  const note = progress.mistakeNotes[0];
  const mistakeNotes = [note, { ...note, contentJson: { ...note.contentJson, userAnswer: "wo4" } }];
  for (const userSettings of [progress.userSettings, null]) {
    const legacy = { ...progress, mistakeNotes, userSettings };
    assert.deepEqual(backupSchema.parse(legacy), legacy);
  }
});

test("Tệp nhập loại bỏ userId ở cả năm nhóm trước khi gắn tài khoản từ phiên", () => {
  const userId = "other-owner";
  const addOwner = (row: object) => ({ ...row, userId });
  const file = { ...progress, userId, srsCards: progress.srsCards.map(addOwner),
    examAttempts: progress.examAttempts.map(addOwner), mistakeNotes: progress.mistakeNotes.map(addOwner),
    studyLogs: progress.studyLogs.map(addOwner), userSettings: { ...progress.userSettings, userId } };
  assert.deepEqual(backupSchema.parse(withoutBackupOwners(file)), progress);
  assert.equal(backupSchema.safeParse(withoutBackupOwners({ ...file, users: [] })).success, false);
});

test("Không nhận mã tài khoản hoặc khóa cài đặt nội bộ trong bản sao", () => {
  const userId = "foreign-owner";
  for (const patch of [
    { userId }, { ownerId: userId }, { srsCards: [{ ...progress.srsCards[0], userId }] },
    { examAttempts: [{ ...progress.examAttempts[0], userId }] },
    { examAttempts: [{ ...progress.examAttempts[0], userAnswersJson: { userId } }] },
    { mistakeNotes: [{ ...progress.mistakeNotes[0], userId }] },
    { studyLogs: [{ ...progress.studyLogs[0], userId }] },
    { userSettings: { ...progress.userSettings, userId } },
    { userSettings: { ...progress.userSettings, id: "1" } },
    { userSettings: { ...progress.userSettings, id: 2 } },
  ]) assert.equal(backupSchema.safeParse({ ...progress, ...patch }).success, false);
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

test("PostgreSQL: cách ly tiến độ, khôi phục đồng thời, giữ lịch mới và hoàn tác khi lỗi", {
  skip: testDatabaseUrl ? false : "Chưa đặt TEST_DATABASE_URL cho kiểm thử tích hợp PostgreSQL.",
}, async (t) => {
  assert.ok(testDatabaseUrl);
  const { db, schema, source, target } = await fixture(t, testDatabaseUrl);
  const userId = target.id;
  const content = () => Promise.all([db.vocabulary.findMany(), db.mockExam.findMany(), db.unit.findMany(), db.officeScenario.findMany()]);
  const before = await content();
  await restoreProgress(db, progress, source.id);
  const copy = await exportProgress(db, source.id);
  assert.deepEqual({ ...copy, timestamp: instant }, progress);
  await assert.rejects(restoreProgress(db, { ...copy, userId: source.id }, userId), InvalidBackup);
  assert.deepEqual({ ...await exportProgress(db, userId), timestamp: instant }, {
    schemaVersion: 1, timestamp: instant, srsCards: [], examAttempts: [], mistakeNotes: [], studyLogs: [], userSettings: null,
  });

  const results = await Promise.all([restoreProgress(db, copy, userId), restoreProgress(db, copy, userId)]);
  assert.equal(results[0].addedAttempts + results[1].addedAttempts, 2);
  assert.equal(results[0].addedNotes + results[1].addedNotes, 1);
  assert.equal((await db.srsCard.findFirstOrThrow({ where: { userId } })).vocabId, 71);
  assert.deepEqual((await db.examAttempt.findMany({ where: { userId } })).map((row) => row.examId), [72, 72]);
  assert.deepEqual({ ...await exportProgress(db, userId), timestamp: instant }, progress);
  const settings = await db.userSettings.findUniqueOrThrow({ where: { userId } });
  assert.notEqual(settings.id, "1");

  const first = copy.mistakeNotes[0];
  const sameTime = backupSchema.parse({
    ...copy,
    examAttempts: [...copy.examAttempts, copy.examAttempts[0]],
    mistakeNotes: [first, { ...first, contentJson: { ...first.contentJson, userAnswer: "wo4" } }],
    userSettings: { ...copy.userSettings, dailyGoalMinutes: 30 },
  });
  await restoreProgress(db, sameTime, userId);
  const repeated = await restoreProgress(db, sameTime, userId);
  assert.equal(repeated.addedAttempts, 0);
  assert.equal(repeated.addedNotes, 0);
  assert.deepEqual({ ...await exportProgress(db, userId), timestamp: copy.timestamp }, sameTime);
  assert.equal((await db.userSettings.findUniqueOrThrow({ where: { userId } })).id, settings.id);

  await db.studyLog.update({ where: { userId_dateKey: { userId, dateKey: "2026-02-12" } }, data: { minutesStudied: 60 } });
  await db.srsCard.update({
    where: { userId_vocabHanzi: { userId, vocabHanzi: "我" } }, data: { reps: 2, lastReview: new Date("2026-02-14T10:30:00Z") },
  });
  await db.mistakeNote.update({ where: { userId_refKey: { userId, refKey: "我" } }, data: { noteVi: "Đã học lại" } });
  await restoreProgress(db, { ...copy, mistakeNotes: [{ ...first, resolved: true }] }, userId);
  const { keptCards } = await restoreProgress(db, copy, userId);
  assert.equal(keptCards, 1);
  const merged = await exportProgress(db, userId);
  assert.equal(merged.studyLogs[0].minutesStudied, 60);
  assert.equal(merged.srsCards[0].reps, 2);
  assert.equal(merged.mistakeNotes[0].noteVi, "Đã học lại");
  assert.ok(merged.mistakeNotes[0].resolved);
  assert.equal(merged.mistakeNotes[1].resolved, false);
  assert.deepEqual({ ...await exportProgress(db, source.id), timestamp: copy.timestamp }, copy);

  await assert.rejects(restoreProgress(db, { ...copy, examAttempts: [{ ...copy.examAttempts[0], examSlug: "missing" }] }, userId), BackupConflict);
  await assert.rejects(restoreProgress(db, { ...copy, srsCards: [{ ...copy.srsCards[0], vocabHanzi: "缺" }] }, userId), BackupConflict);
  // Buộc lần ghi cuối thất bại sau khi nhật ký đã được cập nhật trong giao dịch.
  await db.$executeRawUnsafe(`ALTER TABLE "${schema}"."UserSettings" ADD CONSTRAINT backup_test_failure CHECK ("dailyGoalMinutes" <> 24)`);
  const rejected = backupSchema.parse({
    ...copy, studyLogs: [{ ...copy.studyLogs[0], minutesStudied: 99 }], userSettings: { ...copy.userSettings, dailyGoalMinutes: 24 },
  });
  await assert.rejects(restoreProgress(db, rejected, userId));
  assert.deepEqual({ ...await exportProgress(db, userId), timestamp: merged.timestamp }, merged);
  assert.deepEqual({ ...await exportProgress(db, source.id), timestamp: copy.timestamp }, copy);
  assert.deepEqual(await content(), before);
});
