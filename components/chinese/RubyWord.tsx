"use client";

import { pinyinSyllables } from "./Pinyin";
import { useTheme } from "@/components/layout/ThemeProvider";
import { useLookup } from "@/components/chinese/LookupProvider";
import { cn } from "@/lib/utils";

export interface RubyWordProps {
  text: string;
  pinyin?: string;
  toneNumbers?: string;
  showPinyin?: boolean;
  showToneColors?: boolean;
  className?: string;
}

export function RubyWord({
  text, pinyin = "", toneNumbers = "", showPinyin = true, showToneColors, className,
}: RubyWordProps) {
  const { openLookup } = useLookup();
  const { settings } = useTheme();
  const syllables = showPinyin && pinyin ? pinyinSyllables(pinyin, toneNumbers, showToneColors ?? settings.showToneColors) : [];
  const style = cn("font-zh-sans text-[22px] leading-snug text-foreground", className);
  const parts = Array.from(text.matchAll(/\p{Script=Han}+|[^\p{Script=Han}]+/gu));

  return parts.map((match, index) => {
    const part = match[0];
    if (!/\p{Script=Han}/u.test(part)) {
      return <span key={index} lang="zh-CN" className={cn(style, "whitespace-pre-wrap")}>{part}</span>;
    }
    const offset = text.slice(0, match.index).match(/\p{Script=Han}/gu)?.length ?? 0;
    const readings = parts.length === 1 ? syllables : syllables.slice(offset, offset + Array.from(part).length);
    return (
      <button
        key={index}
        type="button"
        lang="vi"
        aria-label={`Tra từ ${part}`}
        aria-haspopup="dialog"
        onClick={() => openLookup(part)}
        className={cn(
          "inline-flex min-w-0 max-w-full cursor-pointer flex-col items-center justify-center gap-y-0.5 rounded-md px-[0.14em] py-0.5 align-bottom transition-colors hover:bg-primary-soft focus-visible:bg-primary-soft",
          style,
        )}
      >
        {readings.length > 0 && (
          <span lang="zh-Latn" className="flex max-w-full flex-wrap justify-center gap-x-[0.35em] font-sans text-[clamp(0.875rem,0.6em,1.125rem)] leading-[1.6] font-medium tracking-normal text-muted-foreground">
            {readings}
          </span>
        )}
        <span lang="zh-CN" className="max-w-full leading-[1.45] wrap-anywhere">{part}</span>
      </button>
    );
  });
}
