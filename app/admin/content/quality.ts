import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ContentQuery, ContentType } from "@/lib/admin-content-schema";
import type { ContentRow } from "@/lib/admin-content";

export type Issue = "missingAudio" | "missingContent";

// Các cột và bảng đều cố định. Chỉ truyền giá trị tìm kiếm qua tham số SQL.
const sources = {
  vocab: { table: Prisma.sql`"Vocabulary"`, fields: Prisma.sql`id, hanzi, pinyin, "meaningVi", "hsk2Level", "hsk3Level"`,
    search: Prisma.sql`ARRAY[hanzi, pinyin, "toneNumbers", "hanViet", "meaningVi"]` },
  units: { table: Prisma.sql`"Unit"`, fields: Prisma.sql`id, slug, title, "hskLevel", topic, "orderIndex"`,
    search: Prisma.sql`ARRAY[title, slug, topic]` },
  exams: { table: Prisma.sql`"MockExam"`, fields: Prisma.sql`id, slug, title, "hskLevel", "durationMinutes"`,
    search: Prisma.sql`ARRAY[title, slug]` },
  office: { table: Prisma.sql`"OfficeScenario"`, fields: Prisma.sql`id, slug, title, level, category::text AS category`,
    search: Prisma.sql`ARRAY[title, slug]` },
};

// Từ PostgreSQL 16 có thể kiểm tra cả chuỗi JSON hỏng mà không làm hỏng cả truy vấn.
async function qualityChecks() {
  const [version] = await prisma.$queryRaw<{ modern: boolean }[]>`SELECT current_setting('server_version_num')::int >= 160000 AS modern`;
  const json = (field: Prisma.Sql) => version.modern
    ? Prisma.sql`(CASE WHEN pg_input_is_valid(${field}, 'jsonb') THEN ${field}::jsonb END)`
    : Prisma.sql`NULLIF(btrim(${field}), '')::jsonb`;
  const reading = json(Prisma.sql`"readingJson"`);
  const exams = json(Prisma.sql`"sectionsJson"`);
  const examples = json(Prisma.sql`"examplesJson"`);
  const dialogue = json(Prisma.sql`"dialogueJson"`);
  const array = (value: Prisma.Sql) => Prisma.sql`CASE WHEN jsonb_typeof(${value}) = 'array' THEN ${value} ELSE '[]'::jsonb END`;
  const missingAudio = (items: Prisma.Sql) => Prisma.sql`EXISTS (
    SELECT 1 FROM jsonb_array_elements(${array(items)}) AS line
    WHERE COALESCE(line->>'audioUrl', '') !~ '[^[:space:]]'
  )`;
  const missingText = (items: Prisma.Sql) => Prisma.sql`NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(${array(items)}) AS line
    WHERE line->>'zh' ~ '[^[:space:]]' AND line->>'vi' ~ '[^[:space:]]'
  )`;
  const noQuestions = Prisma.sql`NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(
      ${array(Prisma.sql`${exams}->'listening'`)} || ${array(Prisma.sql`${exams}->'reading'`)} || ${array(Prisma.sql`${exams}->'writing'`)}
    ) AS question WHERE jsonb_typeof(question) = 'object' AND question <> '{}'::jsonb
  )`;
  return {
    vocab: {
      missingAudio: Prisma.sql`COALESCE("audioUrl", '') !~ '[^[:space:]]'`,
      missingContent: Prisma.sql`("meaningVi" !~ '[^[:space:]]' OR ${missingText(examples)})`,
    },
    units: {
      // Một bài có thể dùng bản thu toàn bài hoặc các bản thu của từng câu.
      missingAudio: Prisma.sql`(COALESCE(${reading}->>'audioUrl', '') !~ '[^[:space:]]' AND
        (${array(Prisma.sql`${reading}->'paragraphs'`)} = '[]'::jsonb OR ${missingAudio(Prisma.sql`${reading}->'paragraphs'`)}))`,
      missingContent: Prisma.sql`(title !~ '[^[:space:]]' OR ${missingText(Prisma.sql`${reading}->'paragraphs'`)} OR ${array(json(Prisma.sql`"vocabHanziJson"`))} = '[]'::jsonb)`,
    },
    exams: {
      // Đề chỉ có đọc/viết không bắt buộc có tệp âm thanh.
      missingAudio: missingAudio(Prisma.sql`${exams}->'listening'`),
      missingContent: Prisma.sql`(title !~ '[^[:space:]]' OR ${noQuestions})`,
    },
    office: { missingAudio: missingAudio(dialogue), missingContent: missingText(dialogue) },
  };
}

export async function countMissingAudio() {
  const checks = await qualityChecks();
  return prisma.$queryRaw<{ type: ContentType; count: number }[]>(Prisma.join(
    (Object.keys(sources) as ContentType[]).map((type) => Prisma.sql`
      SELECT ${type}::text AS type, COUNT(*)::int AS count FROM ${sources[type].table} WHERE ${checks[type].missingAudio}`),
    " UNION ALL ",
  ));
}

export async function listIssues(type: ContentType, issue: Issue, query: ContentQuery) {
  const { q, level, category, limit, page } = query;
  const source = sources[type];
  const conditions = [(await qualityChecks())[type][issue]];
  if (level) {
    conditions.push(type === "vocab" ? Prisma.sql`("hsk2Level" = ${level} OR "hsk3Level" = ${level})`
      : type === "office" ? Prisma.sql`level = ${level}` : Prisma.sql`"hskLevel" = ${level}`);
  }
  if (type === "office" && category) conditions.push(Prisma.sql`category::text = ${category}`);
  if (q) {
    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    conditions.push(Prisma.sql`EXISTS (SELECT 1 FROM unnest(${source.search}) AS term WHERE term ILIKE ${pattern})`);
  }
  // Chỉ giữ ID khi đếm; không chuyển JSON của cả kho về tiến trình Next.js.
  const [result] = await prisma.$queryRaw<{ total: number; items: ContentRow[] }[]>`
    WITH matches AS MATERIALIZED (
      SELECT id FROM ${source.table} WHERE ${Prisma.join(conditions, " AND ")}
    ), totals AS (SELECT count(*)::int AS total FROM matches), page_ids AS (
      SELECT id FROM matches ORDER BY id DESC LIMIT ${limit}
      OFFSET LEAST(${(page - 1) * limit}, (SELECT GREATEST(total - 1, 0) / ${limit} * ${limit} FROM totals))
    )
    SELECT total, COALESCE((SELECT jsonb_agg(row_data ORDER BY row_data.id DESC) FROM (
      SELECT ${source.fields} FROM ${source.table} JOIN page_ids USING (id)
    ) row_data), '[]'::jsonb) AS items FROM totals`;
  const totalPages = Math.max(1, Math.ceil(result.total / limit));
  return { ...result, page: Math.min(page, totalPages), totalPages, limit };
}
