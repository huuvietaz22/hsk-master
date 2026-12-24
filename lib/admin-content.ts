import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { contentError, contentSchemas, type ContentQuery, type ContentType } from "./admin-content-schema";

export const privateHeaders = { "Cache-Control": "private, no-store" };
export function contentFailure(error: string, status = 400) {
  return Response.json({ error }, { status, headers: privateHeaders });
}

class ContentConflict extends Error {}

export function contentException(error: unknown) {
  if (error instanceof z.ZodError) return Response.json(contentError(error), { status: 400, headers: privateHeaders });
  if (error instanceof ContentConflict) return contentFailure(error.message, 409);
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") return contentFailure("Nội dung không còn tồn tại. Hãy tải lại danh sách.", 404);
    if (error.code === "P2002") return contentFailure("Chữ Hán hoặc slug này đã tồn tại. Hãy chọn giá trị khác.", 409);
    if (error.code === "P2003") return contentFailure("Không thể xóa vì nội dung đang được liên kết với tiến độ học tập.", 409);
  }
  return contentFailure("Không thể xử lý nội dung lúc này. Vui lòng thử lại.", 500);
}

export async function listContent(type: ContentType, query: ContentQuery) {
  const { q, level, category, limit } = query;
  const match = { contains: q.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const };
  const orderBy = { id: "desc" as const };
  async function paginate<T>(count: Promise<number>, fetchPage: (skip: number) => Promise<T[]>) {
    const total = await count;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(query.page, totalPages);
    const items = total ? await fetchPage((page - 1) * limit) : [];
    return { items, total, page, limit, totalPages };
  }

  switch (type) {
    case "vocab": {
      const where: Prisma.VocabularyWhereInput = {
        ...(level && { OR: [{ hsk2Level: level }, { hsk3Level: level }] }),
        ...(q && { AND: { OR: [{ hanzi: match }, { pinyin: match }, { toneNumbers: match }, { hanViet: match }, { meaningVi: match }] } }),
      };
      return paginate(prisma.vocabulary.count({ where }), (skip) => prisma.vocabulary.findMany({
        where, orderBy, skip, take: limit,
        select: { id: true, hanzi: true, pinyin: true, meaningVi: true, hsk2Level: true, hsk3Level: true },
      }));
    }
    case "units": {
      const where: Prisma.UnitWhereInput = { hskLevel: level, ...(q && { OR: [{ title: match }, { slug: match }, { topic: match }] }) };
      return paginate(prisma.unit.count({ where }), (skip) => prisma.unit.findMany({
        where, orderBy, skip, take: limit, select: { id: true, title: true, slug: true, hskLevel: true, topic: true, orderIndex: true },
      }));
    }
    case "exams": {
      const where: Prisma.MockExamWhereInput = { hskLevel: level, ...(q && { OR: [{ title: match }, { slug: match }] }) };
      return paginate(prisma.mockExam.count({ where }), (skip) => prisma.mockExam.findMany({
        where, orderBy, skip, take: limit, select: { id: true, title: true, slug: true, hskLevel: true, durationMinutes: true },
      }));
    }
    case "office": {
      const where: Prisma.OfficeScenarioWhereInput = { level, category, ...(q && { OR: [{ title: match }, { slug: match }] }) };
      return paginate(prisma.officeScenario.count({ where }), (skip) => prisma.officeScenario.findMany({
        where, orderBy, skip, take: limit, select: { id: true, title: true, slug: true, level: true, category: true },
      }));
    }
  }
}

export type ContentList = Awaited<ReturnType<typeof listContent>>;
export type ContentRow = ContentList["items"][number];

export async function findContent(type: ContentType, id: number) {
  const where = { id };
  switch (type) {
    case "vocab": return prisma.vocabulary.findUniqueOrThrow({ where });
    case "units": return prisma.unit.findUniqueOrThrow({ where });
    case "exams": return prisma.mockExam.findUniqueOrThrow({ where });
    case "office": return prisma.officeScenario.findUniqueOrThrow({ where });
  }
}

// Unit lưu liên kết từ vựng bằng chuỗi JSON, không có FK PostgreSQL để bảo vệ liên kết này.
async function checkWords(tx: Prisma.TransactionClient, raw: string) {
  const terms = [...new Set<string>(JSON.parse(raw))];
  if (!terms.length) return;
  const rows = await tx.$queryRaw<{ hanzi: string }[]>`
    SELECT "hanzi" FROM "Vocabulary" WHERE "hanzi" IN (${Prisma.join(terms)}) ORDER BY "id" FOR KEY SHARE
  `;
  const known = new Set(rows.map(({ hanzi }) => hanzi));
  const missing = terms.filter((term) => !known.has(term));
  if (missing.length) throw new ContentConflict(`Chưa có ${missing.length} từ trong từ điển: ${missing.slice(0, 5).join(", ")}. Hãy thêm từ trước.`);
}

async function checkWordKey(tx: Prisma.TransactionClient, id: number, nextHanzi?: string) {
  const [word] = await tx.$queryRaw<{ hanzi: string }[]>`SELECT "hanzi" FROM "Vocabulary" WHERE "id" = ${id} FOR UPDATE`;
  if (!word || word.hanzi === nextHanzi) return;
  const linked = await tx.$queryRaw<{ id: number }[]>`
    SELECT "id" FROM "Unit" WHERE "vocabHanziJson"::jsonb @> ${JSON.stringify([word.hanzi])}::jsonb LIMIT 1
  `;
  if (linked.length) throw new ContentConflict("Từ đang được dùng trong bài đọc. Hãy cập nhật bài đọc trước khi đổi chữ Hán hoặc xóa từ.");
  if (await tx.srsCard.findFirst({ where: { vocabId: id }, select: { vocabId: true } })) {
    throw new ContentConflict("Không thể xóa hoặc đổi chữ Hán của từ đã có thẻ SRS. Bạn vẫn có thể sửa các trường khác.");
  }
}

export async function createContent(type: ContentType, input: unknown) {
  switch (type) {
    case "vocab": return prisma.vocabulary.create({ data: contentSchemas.vocab.parse(input) });
    case "units": {
      const data = contentSchemas.units.parse(input);
      return prisma.$transaction(async (tx) => {
        await checkWords(tx, data.vocabHanziJson);
        return tx.unit.create({ data });
      });
    }
    case "exams": return prisma.mockExam.create({ data: contentSchemas.exams.parse(input) });
    case "office": return prisma.officeScenario.create({ data: contentSchemas.office.parse(input) });
  }
}

export async function updateContent(type: ContentType, id: number, input: unknown) {
  const where = { id };
  switch (type) {
    case "vocab": {
      const data = contentSchemas.vocab.partial().parse(input);
      if (data.hanzi === undefined) return prisma.vocabulary.update({ where, data });
      return prisma.$transaction(async (tx) => {
        await checkWordKey(tx, id, data.hanzi);
        return tx.vocabulary.update({ where, data });
      });
    }
    case "units": {
      const data = contentSchemas.units.partial().parse(input);
      const terms = data.vocabHanziJson;
      if (terms === undefined) return prisma.unit.update({ where, data });
      return prisma.$transaction(async (tx) => {
        await checkWords(tx, terms);
        return tx.unit.update({ where, data });
      });
    }
    case "exams": {
      const data = contentSchemas.exams.partial().parse(input);
      if (data.slug === undefined) return prisma.mockExam.update({ where, data });
      return prisma.$transaction(async (tx) => {
        const [exam] = await tx.$queryRaw<{ slug: string }[]>`SELECT "slug" FROM "MockExam" WHERE "id" = ${id} FOR UPDATE`;
        if (exam && exam.slug !== data.slug && await tx.examAttempt.findFirst({ where: { examId: id }, select: { examId: true } })) {
          throw new ContentConflict("Không thể đổi slug của đề đã có bài nộp. Bạn vẫn có thể sửa các trường khác.");
        }
        return tx.mockExam.update({ where, data });
      });
    }
    case "office": return prisma.officeScenario.update({ where, data: contentSchemas.office.partial().parse(input) });
  }
}

export async function deleteContent(type: ContentType, id: number) {
  const args = { where: { id }, select: { id: true } };
  switch (type) {
    case "vocab": return prisma.$transaction(async (tx) => {
      await checkWordKey(tx, id);
      return tx.vocabulary.delete(args);
    });
    case "units": return prisma.unit.delete(args);
    case "exams": return prisma.mockExam.delete(args);
    case "office": return prisma.officeScenario.delete(args);
  }
}
