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

  // Toàn bộ tệp đã được kiểm tra. Xác minh liên kết trong cùng giao dịch với các upsert.
  const db = new PrismaClient();
  try {
    await db.$transaction(async (tx) => {
      const missing = new Set(units.flatMap((item) => item.vocabHanzi).filter((term) => !words.has(term)));
      if (missing.size) {
        const existing = await tx.vocabulary.findMany({ select: { hanzi: true } });
        for (const word of existing) missing.delete(word.hanzi);
        if (missing.size) throw new Error(`Thiếu ${missing.size} từ liên kết: ${[...missing].slice(0, 10).join(", ")}.`);
      }
      for (const { examples, ...word } of words.values()) {
        const data = { ...word, examplesJson: JSON.stringify(examples) };
        await tx.vocabulary.upsert({ where: { hanzi: word.hanzi }, create: data, update: data, select: { id: true } });
      }
      for (const { vocabHanzi, grammar, reading, ...row } of units) {
        const data = { ...row, vocabHanziJson: JSON.stringify(vocabHanzi), grammarJson: JSON.stringify(grammar), readingJson: JSON.stringify(reading) };
        await tx.unit.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
      }
      for (const { sections, ...row } of exams) {
        const data = { ...row, sectionsJson: JSON.stringify(sections) };
        await tx.mockExam.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
      }
      for (const { dialogue, keyPhrases, ...row } of scenarios) {
        const data = { ...row, dialogueJson: JSON.stringify(dialogue), keyPhrasesJson: JSON.stringify(keyPhrases) };
        await tx.officeScenario.upsert({ where: { slug: row.slug }, create: data, update: data, select: { id: true } });
      }
    }, { timeout: 180_000 });
    console.log(`Đã nạp ${words.size} từ, ${units.length} bài học, ${exams.length} đề thi và ${scenarios.length} tình huống.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Không thể nạp nội dung:", error instanceof Error ? error.message : "Lỗi không xác định.");
  process.exitCode = 1;
});
