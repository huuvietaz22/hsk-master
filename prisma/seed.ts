import { Prisma } from "@prisma/client";
import { hash } from "bcryptjs";
import { credentialsSchema } from "../lib/auth-validation";
import { prisma } from "../lib/prisma";
import { jsonSchemas, toneNumbersSchema } from "../lib/types";
import { unit1 } from "./seed-data/unit-1";
import { unit2 } from "./seed-data/unit-2";
import { exams } from "./seed-data/exams";
import { officeScenarios } from "./seed-data/office";

async function main() {
  const admin = credentialsSchema.safeParse({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  if (!admin.success) {
    console.error("Cần ADMIN_EMAIL hợp lệ và ADMIN_PASSWORD từ 8 ký tự đến 72 byte. Chưa ghi dữ liệu.");
    process.exitCode = 1;
    return;
  }
  const { email, password } = admin.data;
  const passwordHash = await hash(password, 12);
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
    // Upsert lồng nhau không đặt lại cài đặt, hạn mức hay trạng thái khóa khi chạy lại.
    prisma.user.upsert({
      where: { email },
      create: { email, name: "Quản trị viên", role: "ADMIN", passwordHash, settings: { create: {} } },
      update: { role: "ADMIN", passwordHash, settings: { upsert: { create: {}, update: {} } } },
      select: { id: true },
    }),
  ]);
  console.log(`Đã cập nhật tài khoản Admin và nạp ${words.length} từ, ${lessons.length} bài học, ${tests.length} đề thi và ${scenarios.length} tình huống văn phòng.`);
}

main()
  .catch((error: unknown) => {
    // Không in toàn bộ lỗi Prisma vì thông tin kết nối hoặc tham số có thể xuất hiện trong log.
    const reason = error instanceof Prisma.PrismaClientInitializationError ? error.errorCode ?? "Không kết nối được PostgreSQL."
      : error instanceof Prisma.PrismaClientKnownRequestError ? error.code
      : "Hãy kiểm tra cấu hình, migration và nội dung mẫu.";
    console.error("Không thể nạp dữ liệu mẫu:", reason);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
