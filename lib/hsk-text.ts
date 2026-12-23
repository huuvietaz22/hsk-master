import { z } from "zod";
import { readingJsonSchema, type Example, type Reading, type Word } from "./types";

const segmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter("zh-CN", { granularity: "word" })
  : null;
const toneMarks = /[\u0304\u0301\u030c\u0300]/gu;
const finals = new Set((
  "a ai an ang ao e ei en eng er i ia ian iang iao ie in ing iong iu o ong ou " +
  "u ua uai uan uang ue ui un uo ü üan üe ün"
).split(" "));

// Tách cả âm nhẹ trong “shénme”, “xuésheng”. Chỉ dùng phiên âm có sẵn trong câu.
export function syllables(py: string) {
  const result: { pinyin: string; toneNumbers: string }[] = [];
  const source = py.normalize("NFC").replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2");
  if (!source.normalize("NFD").match(toneMarks) || /\d/u.test(source)) return [];

  for (const run of source.match(/\p{L}+/gu) ?? []) {
    const base = run.toLowerCase().normalize("NFD").replace(toneMarks, "").normalize("NFC");
    // Giữ n/ng ở cuối vần, trừ khi phụ âm đó mở đầu âm tiết kế tiếp.
    const pattern = /(?:[zcs]h?|[bpmfdtnlgkhjqxrwy])?([aeiouü]+(?:ng?|r)?)(?![aeiouü])/gu;
    let offset = 0;
    let previousFinal = "";
    for (const match of base.matchAll(pattern)) {
      const [syllable, final] = match;
      if (match.index !== offset || !finals.has(final)) return [];
      // Thiếu dấu phân cách, “Wǎnān” có thể bị tách thành “Wǎ nān” thay vì “Wǎn ān”.
      const initial = syllable[0];
      if ((initial === "n" || initial === "g") && /^[aeo]/u.test(final) && finals.has(previousFinal + initial)) return [];
      previousFinal = final;
      offset += syllable.length;
      const pinyin = run.slice(match.index, offset);
      const marks = pinyin.normalize("NFD").match(toneMarks);
      if (marks && marks.length > 1) return [];
      const tone = marks ? "\u0304\u0301\u030c\u0300".indexOf(marks[0]) + 1 : 5;
      result.push({ pinyin, toneNumbers: `${syllable}${tone}` });
    }
    if (offset !== base.length) return [];
  }
  return result;
}

function hanCount(text: string) {
  return text.match(/\p{Script=Han}/gu)?.length ?? 0;
}

export function segmentWords({ zh, py }: Pick<Example, "zh" | "py">): Word[] {
  const tokens = segmenter ? Array.from(segmenter.segment(zh), ({ segment }) => segment) : Array.from(zh);
  // Chữ số hoặc chữ cái ngoài Hán tự có thể cũng được đọc thành âm tiết trong py.
  const mixed = /[\p{L}\p{N}]/u.test(zh.replace(/\p{Script=Han}/gu, ""));
  const sounds = py && !mixed ? syllables(py) : [];
  const aligned = sounds.length === hanCount(zh);
  let offset = 0;
  return tokens.map((text) => {
    const end = offset + hanCount(text);
    const parts = aligned ? sounds.slice(offset, end) : [];
    offset = end;
    return {
      text,
      pinyin: parts.map((part) => part.pinyin).join(" "),
      toneNumbers: parts.map((part) => part.toneNumbers).join(" "),
    };
  });
}

// safeExtend giữ nguyên kiểm tra ghép từ khớp với câu gốc trong readingJsonSchema.
const sentence = readingJsonSchema.shape.paragraphs.element.safeExtend({ py: z.string().trim() });
const rawSentence = z.strictObject({
  ...sentence.shape,
  py: z.string().nullish().transform((py) => py ?? ""),
  words: z.array(z.unknown()).nullish(),
});
const reading = readingJsonSchema.extend({ paragraphs: z.array(rawSentence).min(1) });
// Chỉ câu tự tách mới được dùng phiên âm cả câu thay cho phiên âm từng từ.
const sentenceOnly = sentence.safeExtend({
  words: z.array(z.strictObject({
    text: z.string().min(1), pinyin: z.literal(""), toneNumbers: z.literal(""),
  })).min(1),
});
const generated = z.union([sentence, sentenceOnly]);

export function parseReading(json: string): Reading {
  const source = reading.parse(JSON.parse(json));
  const paragraphs = source.paragraphs.map((line) => {
    if (line.words?.length) return sentence.parse(line);
    return generated.parse({ ...line, words: segmentWords(line) });
  });
  return { ...source, paragraphs };
}
