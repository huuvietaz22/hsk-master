import { z } from "zod";
import { jsonSchemas, toneNumbersSchema } from "./types";

export const contentType = z.enum(["vocab", "units", "exams", "office"]);
export type ContentType = z.infer<typeof contentType>;
export const contentId = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int32().positive());
export const officeCategory = z.enum(["WeChat", "Email", "Meeting", "Boss", "Colleague", "Negotiation"]);
export const contentQuery = z.object({
  q: z.string().trim().max(254).refine((q) => !q.includes("\0")).default(""),
  level: z.string().regex(/^[1-6]$/).transform(Number).optional(),
  category: officeCategory.optional(),
  page: contentId.default(1),
  limit: contentId.pipe(z.int().max(100)).default(20),
});
export type ContentQuery = z.infer<typeof contentQuery>;

export const jsonLabels = {
  examplesJson: "Ví dụ", vocabHanziJson: "Danh sách chữ Hán", grammarJson: "Ngữ pháp",
  readingJson: "Bài đọc", sectionsJson: "Các phần thi", dialogueJson: "Hội thoại", keyPhrasesJson: "Cụm từ chính",
};
export type JsonColumn = keyof typeof jsonLabels;

function jsonText(key: JsonColumn) {
  const label = jsonLabels[key];
  return z.string({ error: `${label} phải là chuỗi JSON.` }).trim().superRefine((text, ctx) => {
    let value: unknown;
    try { value = JSON.parse(text); }
    catch {
      ctx.addIssue({ code: "custom", message: `${label} (${key}): cú pháp JSON không hợp lệ. Kiểm tra dấu ngoặc, dấu phẩy và dấu nháy kép.` });
      return;
    }
    const parsed = jsonSchemas[key].safeParse(value);
    if (!parsed.success) {
      const path = parsed.error.issues[0].path.join(".");
      ctx.addIssue({ code: "custom", message: `${label} (${key}): JSON đúng cú pháp nhưng sai cấu trúc${path ? ` tại ${path}` : ""}. Hãy đối chiếu với mẫu.` });
    }
  });
}

const text = z.string().trim().min(1).refine((s) => !s.includes("\0"));
const level = z.int().min(1).max(6);
const slug = text.max(150).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang giữa các từ.");
const title = text;
const audioUrl = z.string().trim().refine((value) => {
  if (!value) return true;
  if (value.includes("\\") || value.includes("\0") || value.startsWith("//")) return false;
  if (value.startsWith("/")) return true;
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}, "Hãy nhập đường dẫn nội bộ bắt đầu bằng / hoặc URL âm thanh HTTP(S) hợp lệ.");
const vocab = z.strictObject({
  hanzi: text.max(100).regex(/\p{Script=Han}/u, "Hãy nhập ít nhất một chữ Hán."),
  pinyin: text, toneNumbers: toneNumbersSchema.max(200), hanViet: text, meaningVi: text,
  hsk2Level: level.nullable().optional(), hsk3Level: level.nullable().optional(),
  partOfSpeech: text, radical: text, mnemonic: text, examplesJson: jsonText("examplesJson"),
  audioUrl: audioUrl.transform((s) => s || null).nullable().optional(),
});
const units = z.strictObject({
  slug, title, hskLevel: level, orderIndex: z.int32().positive(), topic: text,
  vocabHanziJson: jsonText("vocabHanziJson"), grammarJson: jsonText("grammarJson"), readingJson: jsonText("readingJson"),
});
const exams = z.strictObject({
  slug, title, hskLevel: level, durationMinutes: z.int32().positive(), sectionsJson: jsonText("sectionsJson"),
});
const office = z.strictObject({
  slug, title, category: officeCategory, level, dialogueJson: jsonText("dialogueJson"),
  keyPhrasesJson: jsonText("keyPhrasesJson"), roleplaySystemPrompt: text,
});
export const contentSchemas = { vocab, units, exams, office };

const fieldLabels: Record<string, string> = {
  hanzi: "Chữ Hán", pinyin: "Pinyin", toneNumbers: "Pinyin kèm số thanh", hanViet: "Âm Hán Việt", meaningVi: "Nghĩa tiếng Việt",
  hsk2Level: "HSK 2.0", hsk3Level: "HSK 3.0", partOfSpeech: "Từ loại", radical: "Bộ thủ", mnemonic: "Chiết tự / gợi nhớ",
  audioUrl: "Đường dẫn âm thanh", slug: "Slug", title: "Tiêu đề", topic: "Chủ đề", orderIndex: "Thứ tự bài",
  hskLevel: "Cấp HSK", level: "Cấp HSK", durationMinutes: "Thời gian làm bài", category: "Chủ đề",
  roleplaySystemPrompt: "Hướng dẫn nhập vai", ...jsonLabels,
};

export function contentError(error: z.ZodError) {
  const issue = error.issues[0];
  const field = String(issue.path[0] ?? "");
  if (!field) return { error: "Dữ liệu phải là một đối tượng JSON chỉ gồm các trường được phép." };
  const label = fieldLabels[field] ?? field;
  if (Object.hasOwn(jsonLabels, field) || (["hanzi", "slug"].includes(field) && issue.code === "invalid_format") ||
    (field === "audioUrl" && issue.code === "custom")) return { field, error: issue.message };
  if (field === "toneNumbers") return { field, error: "Pinyin kèm số thanh không hợp lệ. Ví dụ: ni3 hao3." };
  if (["level", "hskLevel", "hsk2Level", "hsk3Level"].includes(field)) return { field, error: `${label} phải là số nguyên từ 1 đến 6.` };
  if (["orderIndex", "durationMinutes"].includes(field)) return { field, error: `${label} phải là số nguyên dương.` };
  return { field, error: `${label} không được để trống hoặc có định dạng không hợp lệ.` };
}

export { fieldLabels };
