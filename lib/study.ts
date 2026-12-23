import type { UserSettings, Vocabulary } from "@prisma/client";
import type { Example } from "./types";

export type VocabularyLookup = Omit<Vocabulary, "examplesJson"> & {
  examples: Example[];
  inSrs: boolean;
};

export type Preferences = Pick<UserSettings, "showPinyin" | "showToneColors" | "showTranslation" | "dailyGoalMinutes" | "targetHskLevel"> & {
  theme: "light" | "dark";
};

export type SearchResult = {
  title: string;
  subtitle: string;
} & (
  | { kind: "vocab"; hanzi: string }
  | { kind: "unit" | "office"; href: string }
);
