import { z } from "zod";

const text = z.string().trim().min(1);
const voiceSchema = z.enum(["female", "male"]);
export type Voice = z.infer<typeof voiceSchema>;

export interface Example {
  zh: string;
  py: string;
  vi: string;
  audioUrl?: string;
}

const example = z.strictObject({ zh: text, py: text, vi: text, audioUrl: text.optional() });
export const examplesJsonSchema = z.array(example).min(2);
export const vocabHanziJsonSchema = z.array(text).min(1).refine(
  (words) => new Set(words).size === words.length,
  "Danh sách từ vựng có từ trùng lặp.",
);
export const grammarJsonSchema = z.array(z.strictObject({
  pattern: text,
  explanationVi: text,
  examples: z.array(example).min(1),
})).min(1);
export type GrammarPoint = z.infer<typeof grammarJsonSchema>[number];

export interface Word {
  text: string;
  pinyin: string;
  toneNumbers: string;
}

// Giữ cả dấu câu và khoảng trắng để có thể khôi phục nguyên văn câu gốc.
export const toneNumbersSchema = z.string().regex(/^[a-züv:]+[1-5](?: [a-züv:]+[1-5])*$/u);
const wordSchema = z.strictObject({
  text: z.string().min(1),
  pinyin: z.string(),
  toneNumbers: z.union([toneNumbersSchema, z.literal("")]),
}).refine((word) => !/\p{Script=Han}/u.test(word.text) ||
  (word.pinyin.trim().length > 0 && word.toneNumbers !== ""), "Từ Hán phải có phiên âm và số thanh.");

export interface Sentence extends Example {
  words: Word[];
}

function matchesOriginal({ zh, words }: Sentence) {
  return words.map((word) => word.text).join("") === zh;
}

const segmented = example.extend({ zh: z.string().min(1), words: z.array(wordSchema).min(1) });
const mismatch = { path: ["words"], message: "Ghép các từ không khớp với câu gốc." };
export const readingJsonSchema = z.strictObject({
  title: text,
  audioUrl: text.optional(),
  paragraphs: z.array(segmented.refine(matchesOriginal, mismatch)).min(1),
});
export type Reading = z.infer<typeof readingJsonSchema>;

export const dialogueJsonSchema = z.array(segmented.extend({
  speaker: text,
  voice: voiceSchema,
}).refine(matchesOriginal, mismatch)).min(1);
export type DialogueTurn = z.infer<typeof dialogueJsonSchema>[number];
export const keyPhrasesJsonSchema = z.array(example).min(1);

const question = z.strictObject({ id: text, question: text, answer: text, explanationVi: text });
const choice = question.extend({ options: z.array(text).min(2) });
function validChoices({ options, answer }: z.infer<typeof choice>) {
  return new Set(options).size === options.length && options.includes(answer);
}
const invalidChoice = "Các lựa chọn phải khác nhau và có đáp án đúng.";
const listening = choice.extend({ transcriptZh: text, voice: voiceSchema, audioUrl: text })
  .refine(validChoices, invalidChoice);
const reading = choice.extend({ passageZh: text }).refine(validChoices, invalidChoice);
const writing = z.discriminatedUnion("type", [
  question.extend({ type: z.literal("reorder"), tokens: z.array(text).min(2) }),
  question.extend({ type: z.literal("paragraph"), keywords: z.array(text).min(1) }),
]);

export interface ExamSections {
  listening: z.infer<typeof listening>[];
  reading: z.infer<typeof reading>[];
  writing: z.infer<typeof writing>[];
}
export const sectionsJsonSchema: z.ZodType<ExamSections> = z.strictObject({
  listening: z.array(listening),
  reading: z.array(reading),
  writing: z.array(writing),
}).refine((sections) => {
  const questions = [...sections.listening, ...sections.reading, ...sections.writing];
  return questions.length > 0 && new Set(questions.map((q) => q.id)).size === questions.length;
}, "Đề thi cần có câu hỏi và mỗi câu phải có mã riêng.");

// Thi từng kỹ năng chỉ có điểm của phần đã làm. Đáp án và nhận xét dùng mã câu hỏi.
const score = z.strictObject({ score: z.number().nonnegative(), maxScore: z.number().positive() });
export const scoreBreakdownJsonSchema = z.partialRecord(
  z.enum(["listening", "reading", "writing"]), score,
);
const userAnswer = z.union([z.string(), z.array(text), z.null()]);
export const userAnswersJsonSchema = z.record(text, userAnswer);
export const writingFeedbackSchema = score.extend({
  corrections: z.array(z.strictObject({ original: text, fixed: text, reasonVi: text })),
  overallFeedbackVi: text,
  upgradedVersionZh: text,
  upgradedVersionVi: text,
});
export const aiFeedbackJsonSchema = z.record(text, writingFeedbackSchema);
export const contentJsonSchema = z.strictObject({
  question: text,
  userAnswer: userAnswer.optional(),
  correctAnswer: text,
  explanationVi: text.optional(),
  audioUrl: text.optional(),
});

/** Dữ liệu sau khi giải mã các cột chuỗi SQLite, không phải chuỗi JSON thô. */
export interface JsonFields {
  examplesJson: Example[];
  vocabHanziJson: string[];
  grammarJson: GrammarPoint[];
  readingJson: Reading;
  sectionsJson: ExamSections;
  dialogueJson: DialogueTurn[];
  keyPhrasesJson: Example[];
  scoreBreakdownJson: z.infer<typeof scoreBreakdownJsonSchema>;
  userAnswersJson: z.infer<typeof userAnswersJsonSchema>;
  aiFeedbackJson: z.infer<typeof aiFeedbackJsonSchema>;
  contentJson: z.infer<typeof contentJsonSchema>;
}

export const jsonSchemas = {
  examplesJson: examplesJsonSchema,
  vocabHanziJson: vocabHanziJsonSchema,
  grammarJson: grammarJsonSchema,
  readingJson: readingJsonSchema,
  sectionsJson: sectionsJsonSchema,
  dialogueJson: dialogueJsonSchema,
  keyPhrasesJson: keyPhrasesJsonSchema,
  scoreBreakdownJson: scoreBreakdownJsonSchema,
  userAnswersJson: userAnswersJsonSchema,
  aiFeedbackJson: aiFeedbackJsonSchema,
  contentJson: contentJsonSchema,
} satisfies { [K in keyof JsonFields]: z.ZodType<JsonFields[K]> };
