import type { MockExam, OfficeScenario, Unit, Vocabulary } from "@prisma/client";
import type { ExamSections, JsonFields, Sentence } from "../../lib/types";

type VocabularySeed = Omit<Vocabulary, "id" | "audioUrl" | "examplesJson"> & {
  hsk2Level: number;
  hsk3Level: number;
  examples: JsonFields["examplesJson"];
};

export interface UnitSeed extends Omit<Unit, "id" | "vocabHanziJson" | "grammarJson" | "readingJson"> {
  vocabulary: VocabularySeed[];
  grammar: JsonFields["grammarJson"];
  reading: JsonFields["readingJson"];
}

export interface MockExamSeed extends Omit<MockExam, "id" | "sectionsJson"> {
  sections: ExamSections;
}

export interface OfficeScenarioSeed extends Omit<OfficeScenario, "id" | "dialogueJson" | "keyPhrasesJson"> {
  dialogue: JsonFields["dialogueJson"];
  keyPhrases: JsonFields["keyPhrasesJson"];
}

// Dấu hai chấm của ü không phải dấu thanh: giữ lại khi tách các dấu Unicode.
const toneMarks = ["\u0304", "\u0301", "\u030c", "\u0300"];
export function numberedPinyin(pinyin: string): string {
  if (!pinyin) return "";
  return pinyin.split(" ").map((syllable) => {
    const decomposed = syllable.normalize("NFD");
    const tone = toneMarks.findIndex((mark) => decomposed.includes(mark));
    if (tone === -1) return `${syllable}5`;
    return decomposed.replace(toneMarks[tone], "").normalize("NFC") + (tone + 1);
  }).join(" ");
}

export function sentence(
  zh: string, py: string, vi: string, tokens: [string, string?][],
): Sentence {
  const words = tokens.map(([text, pinyin = ""]) => ({
    text, pinyin, toneNumbers: numberedPinyin(pinyin),
  }));
  return { zh, py, vi, words };
}

type ListeningQuestion = ExamSections["listening"][number];

export function listening(item: Omit<ListeningQuestion, "audioUrl">): ListeningQuestion {
  const params = new URLSearchParams({ text: item.transcriptZh, voice: item.voice });
  return { ...item, audioUrl: `/api/audio?${params}` };
}
