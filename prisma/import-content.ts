import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { OfficeCategory, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { jsonSchemas, toneNumbersSchema } from "../lib/types";

const directory = path.resolve("data", "generated");
const text = z.string().trim().min(1);
const level = z.int().min(1).max(6);
const slug = text.max(150).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const vocabulary = z.strictObject({
  hanzi: text.max(100).regex(/\p{Script=Han}/u), pinyin: text, toneNumbers: toneNumbersSchema.max(200),
  hanViet: text, meaningVi: text, partOfSpeech: text, radical: text, mnemonic: text,
  hsk2Level: level.nullable(), hsk3Level: level.nullable(), audioUrl: text.optional(),
  examples: jsonSchemas.examplesJson.length(2),
}).refine((v) => v.hsk2Level !== null || v.hsk3Level !== null, "Không có nhãn HSK.")
  .refine((v) => v.examples.length === 2 && v.examples.every((e) => e.zh.includes(v.hanzi)) && v.examples[0].zh !== v.examples[1].zh,
    "Hai ví dụ phải khác nhau và chứa từ đang học.");
const unit = z.strictObject({
  slug, hskLevel: level, orderIndex: z.int32().positive(), title: text, topic: text,
  vocabHanzi: jsonSchemas.vocabHanziJson, grammar: jsonSchemas.grammarJson, reading: jsonSchemas.readingJson,
});
const exam = z.strictObject({
  slug, hskLevel: level, title: text, durationMinutes: z.int32().positive(), sections: jsonSchemas.sectionsJson,
}).refine(({ sections, hskLevel }) => sections.listening.length && sections.reading.length &&
  (sections.writing.length > 0) === (hskLevel >= 3), "Thiếu hoặc thừa kỹ năng so với cấp HSK.");
const scenario = z.strictObject({
  slug, category: z.enum(OfficeCategory), title: text, level, dialogue: jsonSchemas.dialogueJson,
  keyPhrases: jsonSchemas.keyPhrasesJson, roleplaySystemPrompt: text,
});

// Chỉ lấy sản phẩm cuối. Hai tệp base_* là dữ liệu thô; .work chứa từng phần chưa hoàn chỉnh.
async function files(folder: string) {
  const dir = path.join(directory, folder);
  const entries = await readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return [];
  });
  return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => path.join(dir, entry.name)).sort();
}

async function validated<T>(file: string, schema: z.ZodType<T>): Promise<T> {
  try {
    const raw: unknown = JSON.parse((await readFile(file, "utf8")).replace(/^\uFEFF/, ""));
    return schema.parse(raw);
  } catch (error) {
    const message = error instanceof z.ZodError ? error.issues.slice(0, 3)
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ") : "Không đọc được JSON.";
    throw new Error(`${path.relative(directory, file)}: ${message}`);
  }
}

async function readItems<T extends { slug: string }>(folder: string, schema: z.ZodType<T>) {
  const items = new Map<string, T>();
  for (const file of await files(folder)) {
    const item = await validated(file, schema);
    if (items.has(item.slug)) throw new Error(`Trùng slug ${item.slug} trong ${folder}.`);
    items.set(item.slug, item);
  }
  return [...items.values()];
}

const defaultBatchSize = 10;

async function runInBatches<T>(items: readonly T[], batchSize = defaultBatchSize, fn: (item: T) => Promise<unknown>) {
  if (!Number.isInteger(batchSize) || batchSize < 1) throw new RangeError("Kích thước nhóm phải là số nguyên dương.");
  for (let i = 0; i < items.length; i += batchSize) {
    await Promise.all(items.slice(i, i + batchSize).map(fn));
  }
}

async function main() {
  const words = new Map<string, z.infer<typeof vocabulary>>();
  for (const file of await files("vocab")) {
    const batch = await validated(file, z.array(vocabulary).min(1));
    for (const word of batch) {
      if (words.has(word.hanzi)) throw new Error(`${path.basename(file)}: trùng từ ${word.hanzi}.`);
      words.set(word.hanzi, word);
    }
  }
  const [units, exams, scenarios] = await Promise.all([
    readItems("units", unit), readItems("exams", exam), readItems("office", scenario),
  ]);
  if (!(words.size || units.length || exams.length || scenarios.length)) {
    console.log("Chưa có nội dung hoàn chỉnh để nạp. Hãy chạy bước 02 hoặc 03.");
    return;
  }

  const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL || process.env.DATABASE_URL });
  try {
    // Kiểm tra đủ liên kết trước lần ghi đầu tiên. Có thể chạy lại các upsert nếu bị gián đoạn.
    const missing = new Set(units.flatMap((item) => item.vocabHanzi).filter((term) => !words.has(term)));
    if (missing.size) {
      const existing = await prisma.vocabulary.findMany({ select: { hanzi: true } });
      for (const word of existing) missing.delete(word.hanzi);
      if (missing.size) throw new Error(`Thiếu ${missing.size} từ liên kết: ${[...missing].slice(0, 10).join(", ")}.`);
    }

    await runInBatches([...words.values()], defaultBatchSize, ({ examples, ...word }) => {
      const data = { ...word, examplesJson: JSON.stringify(examples) };
      return prisma.vocabulary.upsert({ where: { hanzi: word.hanzi }, create: data, update: data, select: { id: true } });
    });
    console.log(`[1/4] Vocabulary: đã nạp ${words.size} từ.`);

    await runInBatches(units, defaultBatchSize, ({ vocabHanzi, grammar, reading, ...row }) => {
      const data = { ...row, vocabHanziJson: JSON.stringify(vocabHanzi), grammarJson: JSON.stringify(grammar), readingJson: JSON.stringify(reading) };
      return prisma.unit.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
    });
    console.log(`[2/4] Unit: đã nạp ${units.length} bài học.`);

    await runInBatches(exams, defaultBatchSize, ({ sections, ...row }) => {
      const data = { ...row, sectionsJson: JSON.stringify(sections) };
      return prisma.mockExam.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
    });
    console.log(`[3/4] MockExam: đã nạp ${exams.length} đề thi.`);

    await runInBatches(scenarios, defaultBatchSize, ({ dialogue, keyPhrases, ...row }) => {
      const data = { ...row, dialogueJson: JSON.stringify(dialogue), keyPhrasesJson: JSON.stringify(keyPhrases) };
      return prisma.officeScenario.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
    });
    console.log(`[4/4] OfficeScenario: đã nạp ${scenarios.length} tình huống.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Không thể nạp nội dung:", error instanceof Error ? error.message : "Lỗi không xác định.");
  process.exitCode = 1;
});
