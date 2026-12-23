"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LoaderCircle, Search, Square, Volume2, X } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { createChineseAudioPlayer } from "@/lib/audio";
import { classifiers, radicals, type Classifier, type Radical } from "@/lib/chinese-reference";
import type { Example } from "@/lib/types";
import { pinyinSyllables } from "./Pinyin";
import { UnitSentence } from "./UnitSentence";

type Entry = Radical | Classifier;

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("đ", "d").replace(/[\s'’\-]+/g, "");
}

function matches(entry: Entry, term: string) {
  if (!term) return true;
  const { hanzi, pinyin, example } = entry;
  const fields = "hanViet" in entry
    ? [entry.hanViet, entry.meaningVi, ...(entry.variants ?? [])]
    : [entry.usageVi];
  const phonetic = term.replace(/u:|v/g, "u").replace(/([a-z])[1-5]/g, "$1");
  return [hanzi, example.zh, example.vi, ...fields].some((field) => normalize(field).includes(term))
    || [pinyin, example.py].some((field) => normalize(field).includes(phonetic));
}

function ReferenceExample({ example, colored }: { example: Example; colored: boolean }) {
  const { zh } = example;
  const player = useMemo(() => createChineseAudioPlayer({ text: zh }), [zh]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);

  const active = status === "loading" || status === "playing";
  const label = `${active ? "Dừng nghe" : "Nghe"} ví dụ ${zh}`;
  return (
    <div className="mt-3 border-t pt-2">
      <div className="flex items-center justify-between gap-2">
        <UnitSentence sentence={example} showToneColors={colored} />
        <button type="button" className="icon-button size-10 hover:bg-primary-soft hover:text-brand"
          aria-label={label} title={label} onClick={() => active ? player.stop() : void player.play()}>
          {status === "loading" ? <LoaderCircle aria-hidden size={18} className="motion-safe:animate-spin" />
            : active ? <Square aria-hidden size={16} /> : <Volume2 aria-hidden size={18} />}
        </button>
      </div>
      {status === "error" && <p role="alert" className="mt-2 text-xs text-destructive">Không phát được âm thanh. Hãy thử nghe lại.</p>}
    </div>
  );
}

export function ChineseReference({ kind }: { kind: "radicals" | "classifiers" }) {
  const { settings: { showToneColors } } = useTheme();
  const input = useRef<HTMLInputElement>(null);
  const [queries, setQueries] = useState({ radicals: "", classifiers: "" });
  const query = queries[kind];
  const term = normalize(query);
  const isRadical = kind === "radicals";
  const subject = isRadical ? "bộ thủ" : "lượng từ";
  const entries: readonly Entry[] = isRadical ? radicals : classifiers;
  const results = entries.filter((entry) => matches(entry, term));

  function clearSearch() {
    setQueries({ ...queries, [kind]: "" });
    input.current?.focus();
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 basis-64 items-center gap-2 rounded-xl border bg-card pr-1 pl-3 focus-within:border-brand">
          <Search aria-hidden size={18} className="shrink-0 text-muted-foreground" />
          <input ref={input} type="search" aria-label={`Tìm ${subject} theo chữ Hán, Pinyin hoặc tiếng Việt`}
            placeholder="Chữ Hán, Pinyin, tiếng Việt…" value={query} autoComplete="off"
            onChange={(event) => setQueries({ ...queries, [kind]: event.target.value })}
            className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm [&::-webkit-search-cancel-button]:hidden" />
          {query && <button type="button" className="icon-button" aria-label="Xóa từ khóa" onClick={clearSearch}>
            <X aria-hidden size={16} />
          </button>}
        </div>
        <p role="status" className="text-sm text-muted-foreground">{results.length} {subject}</p>
      </div>

      {!results.length ? (
        <div className="panel space-y-2 px-4 py-10 text-center">
          <p className="font-medium">Không tìm thấy {subject} phù hợp.</p>
          <p className="text-sm text-muted-foreground">{isRadical
            ? "Thử tìm 氵, shuǐ hoặc nước."
            : "Thử tìm 本, běn hoặc sách."}</p>
          <button type="button" className="study-link min-h-10" onClick={clearSearch}>Xem tất cả {subject}</button>
        </div>
      ) : (
        <ul aria-label={isRadical ? "Bộ thủ cốt lõi" : "Lượng từ thông dụng"}
          className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-3">
          {results.map((entry) => (
            <li key={entry.hanzi} className="panel flex flex-col justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex w-15 shrink-0 flex-col items-center gap-1 rounded-xl bg-muted py-2">
                  <span lang="zh-CN" className="font-zh-serif text-3xl font-bold">{entry.hanzi}</span>
                  <span lang="zh-Latn" className="text-sm font-medium">{pinyinSyllables(entry.pinyin, "", showToneColors)}</span>
                </div>
                {"hanViet" in entry ? (
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-semibold">Bộ {entry.hanViet}</h3>
                    <p className="text-sm">{entry.meaningVi}</p>
                    {entry.variants && <p className="text-xs text-muted-foreground">
                      Biến thể: <span lang="zh-CN" className="font-zh-sans text-lg text-foreground">{entry.variants.join(" ")}</span>
                    </p>}
                  </div>
                ) : <p className="text-sm leading-relaxed">{entry.usageVi}</p>}
              </div>
              <ReferenceExample example={entry.example} colored={showToneColors} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
