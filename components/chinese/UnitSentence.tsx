"use client";

import { useMemo, useSyncExternalStore } from "react";
import { segmentWords } from "@/lib/hsk-text";
import type { Example, Word } from "@/lib/types";
import { RubyWord } from "./RubyWord";
import { SentencePinyin } from "./Pinyin";

interface UnitSentenceProps {
  sentence: Example & { words?: Word[] };
  showPinyin?: boolean;
  showToneColors?: boolean;
  showTranslation?: boolean;
}

const subscribe = () => () => {};

export function UnitSentence({
  sentence, showPinyin = true, showToneColors = true, showTranslation = true,
}: UnitSentenceProps) {
  // Phiên bản ICU trên máy chủ và trình duyệt có thể tách từ khác nhau.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const words = useMemo(() => {
    if (sentence.words?.length) return sentence.words;
    return hydrated ? segmentWords(sentence) : [];
  }, [sentence, hydrated]);

  return (
    <div className="min-w-0 wrap-anywhere">
      <p lang="zh-CN" className={showPinyin ? "reading-zh leading-[2.6]" : "reading-zh"}>
        {words.length ? words.map((word, index) => (
          <RubyWord
            key={index}
            {...word}
            showPinyin={showPinyin}
            showToneColors={showToneColors}
            className="max-w-full align-bottom"
          />
        )) : sentence.zh}
      </p>
      {showPinyin && sentence.py && !words.some((word) => word.pinyin) && (
        <p lang="zh-Latn" className="mt-2 text-sm leading-relaxed font-medium text-muted-foreground"><SentencePinyin text={sentence.py} colored={showToneColors} /></p>
      )}
      {showTranslation && <p className="mt-2 text-base leading-relaxed text-muted-foreground">{sentence.vi}</p>}
    </div>
  );
}
