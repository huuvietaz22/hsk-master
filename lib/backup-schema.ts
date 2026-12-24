import { z } from "zod";
import { preferencesSchema } from "./preferences";
import { aiFeedbackJsonSchema, contentJsonSchema, scoreBreakdownJsonSchema, userAnswersJsonSchema } from "./types";

const count = z.int32().nonnegative();
const key = z.string().trim().min(1);
const instant = z.iso.datetime().refine((value) => Number.isFinite(Date.parse(value)));

// Các trường JSON được xuất dưới dạng đối tượng để kiểm tra cả nội dung lồng nhau.
const card = z.strictObject({
  vocabHanzi: key, due: instant, lastReview: instant.nullable(),
  stability: z.number().nonnegative(), difficulty: z.number().min(0).max(10),
  elapsedDays: count, scheduledDays: count, reps: count, lapses: count, state: count.max(3),
}).refine((c) => c.lapses <= c.reps && (c.state === 0 || (c.lastReview !== null && c.reps > 0)));

const attempt = z.strictObject({
  examSlug: key, mode: z.enum(["full", "listening", "reading", "writing"]),
  scoreTotal: z.number().nonnegative(), createdAt: instant,
  scoreBreakdownJson: scoreBreakdownJsonSchema, userAnswersJson: userAnswersJsonSchema,
  aiFeedbackJson: aiFeedbackJsonSchema,
}).refine((a) => {
  // Hai bảng tra theo mã câu hỏi có khóa động, khác các đối tượng strict bên ngoài.
  if ([a.userAnswersJson, a.aiFeedbackJson].some((fields) => "userId" in fields || "ownerId" in fields)) return false;
  const parts = Object.values(a.scoreBreakdownJson);
  if (!parts.length || (a.mode !== "full" && (parts.length !== 1 || !a.scoreBreakdownJson[a.mode]))) return false;
  if (Object.keys(a.aiFeedbackJson).length && !a.scoreBreakdownJson.writing) return false;
  return [...parts, ...Object.values(a.aiFeedbackJson)].every((part) => part.score <= part.maxScore)
    && Math.abs(parts.reduce((total, part) => total + part.score, 0) - a.scoreTotal) < 0.0001;
});

const note = z.strictObject({
  sourceType: z.enum(["vocab", "exam", "office"]), refKey: key,
  contentJson: contentJsonSchema, noteVi: z.string(), resolved: z.boolean(), createdAt: instant,
});
const log = z.strictObject({ dateKey: z.iso.date(), minutesStudied: count, cardsReviewed: count, unitsCompleted: count });

export const backupSchema = z.strictObject({
  schemaVersion: z.literal(1), timestamp: instant,
  srsCards: z.array(card).refine((rows) => new Set(rows.map((c) => c.vocabHanzi)).size === rows.length),
  examAttempts: z.array(attempt), mistakeNotes: z.array(note),
  studyLogs: z.array(log).refine((rows) => new Set(rows.map((l) => l.dateKey)).size === rows.length),
  // Chỉ định dạng v1 dùng số 1; tệp không chứa khóa cài đặt hoặc tài khoản trong CSDL.
  userSettings: z.strictObject({ ...preferencesSchema.shape, id: z.literal(1) }).nullable(),
});
export type ProgressBackup = z.infer<typeof backupSchema>;

// Chỉ bỏ trường chủ sở hữu ở cấp bản ghi. Không sửa nội dung bài làm hay chấp nhận ID nội bộ khác.
export function withoutBackupOwners(input: unknown): unknown {
  function clean(value: unknown) {
    if (!value || typeof value !== "object" || Array.isArray(value) || !("userId" in value)) return value;
    const copy: Record<string, unknown> = { ...value };
    delete copy.userId;
    return copy;
  }
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const file: Record<string, unknown> = { ...input };
  delete file.userId;
  for (const key of ["srsCards", "examAttempts", "mistakeNotes", "studyLogs"]) {
    const rows = file[key];
    if (Array.isArray(rows)) file[key] = rows.map(clean);
  }
  file.userSettings = clean(file.userSettings);
  return file;
}
