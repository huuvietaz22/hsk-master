import type { ContentType, JsonColumn, officeCategory } from "@/lib/admin-content-schema";

export const categoryLabels: Record<typeof officeCategory.options[number], string> = {
  WeChat: "WeChat", Email: "Email", Meeting: "Cuộc họp", Boss: "Cấp trên", Colleague: "Đồng nghiệp", Negotiation: "Đàm phán",
};
export const typeLabels = { vocab: "từ vựng", units: "bài đọc", exams: "đề thi", office: "tình huống văn phòng" };
export const levels = [1, 2, 3, 4, 5, 6];
export const control = "h-11 min-w-0 rounded-xl border border-input bg-background px-3 text-base font-normal sm:text-sm";

type Field = {
  key: string; kind?: "number" | "level" | "category" | "multiline"; optional?: boolean; wide?: boolean; hint?: string;
};
const slug: Field = { key: "slug", hint: "Ví dụ: hsk1-bai-1" };
const title: Field = { key: "title" };
const hskLevel: Field = { key: "hskLevel", kind: "level" };

export const fields: Record<ContentType, { metadata: Field[]; json: JsonColumn[] }> = {
  vocab: {
    metadata: [
      { key: "hanzi" }, { key: "pinyin", hint: "Ví dụ: nǐ hǎo" },
      { key: "toneNumbers", hint: "Ví dụ: ni3 hao3" }, { key: "hanViet" },
      { key: "meaningVi", wide: true }, { key: "hsk2Level", kind: "level", optional: true },
      { key: "hsk3Level", kind: "level", optional: true }, { key: "partOfSpeech" }, { key: "radical" },
      { key: "mnemonic", kind: "multiline", wide: true },
      { key: "audioUrl", optional: true, wide: true, hint: "/audio/… hoặc https://…" },
    ],
    json: ["examplesJson"],
  },
  units: {
    metadata: [title, slug, hskLevel, { key: "orderIndex", kind: "number" }, { key: "topic", wide: true }],
    json: ["vocabHanziJson", "grammarJson", "readingJson"],
  },
  exams: {
    metadata: [title, slug, hskLevel, { key: "durationMinutes", kind: "number", hint: "Số phút" }],
    json: ["sectionsJson"],
  },
  office: {
    metadata: [title, slug, { key: "level", kind: "level" }, { key: "category", kind: "category" },
      { key: "roleplaySystemPrompt", kind: "multiline", wide: true }],
    json: ["dialogueJson", "keyPhrasesJson"],
  },
};

const greeting = { zh: "你好！", py: "Nǐ hǎo!", vi: "Xin chào!" };
const sentence = { ...greeting, words: [{ text: "你好", pinyin: "nǐ hǎo", toneNumbers: "ni3 hao3" }, { text: "！", pinyin: "", toneNumbers: "" }] };
const question = { question: "Ai là giáo viên?", options: ["爸爸", "妈妈", "哥哥", "姐姐"], answer: "爸爸", explanationVi: "Bố là giáo viên." };
export const samples: Record<JsonColumn, unknown> = {
  examplesJson: [greeting, { zh: "老师，你好！", py: "Lǎoshī, nǐ hǎo!", vi: "Em chào thầy cô!" }],
  vocabHanziJson: ["你好"],
  grammarJson: [{ pattern: "你好", explanationVi: "Dùng khi chào hỏi.", examples: [greeting] }],
  readingJson: { title: "打招呼", paragraphs: [sentence] },
  sectionsJson: {
    listening: [{ id: "l1", ...question, transcriptZh: "爸爸是老师。", voice: "female", audioUrl: "/api/audio?text=爸爸是老师。" }],
    reading: [{ id: "r1", ...question, passageZh: "爸爸是老师。" }], writing: [],
  },
  dialogueJson: [{ speaker: "A", voice: "female", ...sentence },
    { speaker: "B", voice: "male", ...sentence }],
  keyPhrasesJson: [greeting],
};
