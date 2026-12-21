import { prisma } from "../lib/prisma";
import { jsonSchemas, toneNumbersSchema } from "../lib/types";
import { unit1 } from "./seed-data/unit-1";
import { unit2 } from "./seed-data/unit-2";
import { exams } from "./seed-data/exams";
import { officeScenarios } from "./seed-data/office";

async function main() {
  const units = [unit1, unit2];
  const vocabulary = units.flatMap((unit) => unit.vocabulary);

  // Kiểm tra toàn bộ nội dung trước khi bắt đầu ghi; một lỗi sẽ hủy cả đợt nạp.
  const words = vocabulary.map(({ examples, ...word }) => {
    const data = {
      ...word,
      toneNumbers: toneNumbersSchema.parse(word.toneNumbers),
      examplesJson: JSON.stringify(jsonSchemas.examplesJson.parse(examples)),
    };
    return prisma.vocabulary.upsert({ where: { hanzi: word.hanzi }, create: data, update: data });
  });

  const lessons = units.map(({ vocabulary, grammar, reading, ...unit }) => {
    const hanzi = vocabulary.map((word) => word.hanzi);
    const data = {
      ...unit,
      vocabHanziJson: JSON.stringify(jsonSchemas.vocabHanziJson.parse(hanzi)),
      grammarJson: JSON.stringify(jsonSchemas.grammarJson.parse(grammar)),
      readingJson: JSON.stringify(jsonSchemas.readingJson.parse(reading)),
    };
    return prisma.unit.upsert({ where: { slug: unit.slug }, create: data, update: data });
  });

  const tests = exams.map(({ sections, ...exam }) => {
    const data = { ...exam, sectionsJson: JSON.stringify(jsonSchemas.sectionsJson.parse(sections)) };
    return prisma.mockExam.upsert({ where: { slug: exam.slug }, create: data, update: data });
  });

  const scenarios = officeScenarios.map(({ dialogue, keyPhrases, ...scenario }) => {
    const data = {
      ...scenario,
      dialogueJson: JSON.stringify(jsonSchemas.dialogueJson.parse(dialogue)),
      keyPhrasesJson: JSON.stringify(jsonSchemas.keyPhrasesJson.parse(keyPhrases)),
    };
    return prisma.officeScenario.upsert({ where: { slug: scenario.slug }, create: data, update: data });
  });

  await prisma.$transaction([
    ...words, ...lessons, ...tests, ...scenarios,
    // Chỉ tạo cấu hình mặc định lần đầu, không đặt lại lựa chọn của người học.
    prisma.userSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} }),
  ]);
  console.log(`Đã nạp ${words.length} từ, ${lessons.length} bài học, ${tests.length} đề thi và ${scenarios.length} tình huống văn phòng.`);
}

main()
  .catch((error: unknown) => {
    console.error("Không thể nạp dữ liệu mẫu:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
