import { syllables } from "@/lib/hsk-text";

// Ưu tiên thanh trong dữ liệu học (kể cả biến điệu và thanh nhẹ), không đoán từ chữ Hán.
export function pinyinSyllables(pinyin: string, toneNumbers: string, colored: boolean) {
  const parts = pinyin.normalize("NFC").match(/[\p{L}\p{M}]+/gu) ?? [];
  const letters = parts.join("").match(/\p{L}\p{M}*/gu) ?? [];
  const numbered = Array.from(toneNumbers.matchAll(/([a-zü:]+)([0-5])/giu));
  let offset = 0;
  const split = numbered.map(([, base]) => {
    const start = offset;
    offset += base.replace(/u:|v/gi, "ü").length;
    return letters.slice(start, offset).join("");
  });
  const readings = offset === letters.length ? split : parts;
  return readings.map((reading, i) => {
    const marks = reading.normalize("NFD");
    const inferred = ["\u0304", "\u0301", "\u030c", "\u0300"].findIndex((mark) => marks.includes(mark)) + 1;
    const tone = Number(numbered[i]?.[2] ?? inferred) || 5;
    return <span key={i} className={colored ? `tone-${tone}` : undefined}>{reading}</span>;
  });
}

/** Giữ nguyên dấu câu, khoảng trắng và chữ hoa trong phiên âm cả câu. */
export function SentencePinyin({ text, colored }: { text: string; colored: boolean }) {
  if (!colored) return text;
  return text.normalize("NFC").split(/([\p{L}\p{M}]+)/gu).map((part, i) => {
    if (i % 2 === 0) return part;
    const sounds = syllables(part);
    if (!sounds.length) {
      // Trợ từ thanh nhẹ thường đứng riêng, không có dấu để hàm tách âm nhận diện.
      return /^(?:ba|de|ge|guo|le|ma|me|men|ne|zhe|zi)$/i.test(part)
        ? <span key={i} className="tone-5">{part}</span> : part;
    }
    return <span key={i}>{sounds.map(({ pinyin, toneNumbers }, j) => (
      <span key={j} className={`tone-${toneNumbers.slice(-1)}`}>{pinyin}</span>
    ))}</span>;
  });
}
