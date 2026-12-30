"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { LoaderCircle, Volume2 } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { createChineseAudioPlayer } from "@/lib/audio";
import { pinyinGroups, pinyinInitials, pinyinSamples, type PinyinSample } from "@/lib/pinyin-table";
import { cn } from "@/lib/utils";

const cells = new Map(pinyinSamples.map((sample) => [`${sample.initial}:${sample.final}`, sample]));
const tones = ["Cao và ngang", "Đi lên", "Hạ thấp rồi nâng lên", "Hạ nhanh từ cao xuống thấp"];

function selectSample(sample: PinyinSample) {
  return { sample, player: createChineseAudioPlayer({ text: sample.hanzi }) };
}

export function PinyinTable() {
  const { settings } = useTheme();
  const [group, setGroup] = useState<number>(0);
  const [columnSet, setColumnSet] = useState(0);
  const [{ sample, player }, setSelection] = useState(() => selectSample(cells.get("m:a") ?? pinyinSamples[0]));
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => player.stop, [player]);

  function listen(next: PinyinSample) {
    const selection = selectSample(next);
    setSelection(selection);
    void selection.player.play();
  }

  const { finals } = pinyinGroups[group];
  const columnClass = (index: number) => Math.floor(index / 4) === columnSet ? "" : "hidden @min-[52rem]:table-cell";
  return (
    <section aria-label="Bảng Pinyin tương tác" className="panel @container overflow-hidden">
      <div className="space-y-4 p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium">Chọn âm tiết để nghe cách đọc.</p>
          <div role="group" aria-label="Nhóm vận mẫu" className="grid w-full grid-cols-2 gap-1 rounded-xl bg-muted p-1 text-sm sm:w-auto sm:grid-cols-4">
            {pinyinGroups.map(({ label }, index) => (
              <button key={label} type="button" aria-pressed={group === index} onClick={() => { setGroup(index); setColumnSet(0); }}
                className="min-h-11 rounded-lg px-2 text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-card aria-pressed:font-medium aria-pressed:text-brand aria-pressed:shadow-sm">
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 rounded-xl border bg-background p-3 lg:flex-row lg:items-center lg:gap-5 lg:p-4">
          <div className="flex shrink-0 items-center gap-3">
            <span lang="zh-CN" className="font-zh-serif text-4xl font-semibold sm:text-5xl">{sample.hanzi}</span>
            <div>
              <div lang="zh-Latn" className={cn("text-2xl font-semibold", settings.showToneColors && `tone-${sample.tone}`)}>
                {sample.pinyin}
              </div>
              <p className="text-xs text-muted-foreground">Thanh {sample.tone} · {sample.initial || "∅"} + {sample.final}</p>
            </div>
            <button type="button" aria-label={`Nghe lại ${sample.pinyin}`} title="Nghe lại" onClick={() => listen(sample)}
              className="icon-button ml-auto size-11 rounded-full bg-primary-soft text-brand hover:bg-primary hover:text-primary-foreground lg:ml-1">
              {status === "loading" ? <LoaderCircle size={20} aria-hidden className="motion-safe:animate-spin" /> : <Volume2 aria-hidden size={20} />}
            </button>
          </div>
          <div role="status" aria-atomic="true" className="text-sm leading-relaxed lg:border-l lg:pl-5">
            <span className="sr-only">{sample.hanzi}, {sample.pinyin}, thanh {sample.tone}. </span>
            <span className="font-semibold">{tones[sample.tone - 1]}.</span> {sample.tipVi}
          </div>
        </div>
        {status === "error" && <p role="alert" className="text-sm text-destructive">
          Không phát được âm thanh. <button type="button" className="study-link" onClick={() => listen(sample)}>Thử lại</button>
        </p>}
      </div>

      <label className="mb-3 flex flex-wrap items-center justify-between gap-2 px-3 text-sm font-medium @min-[52rem]:hidden">
        Cột vận mẫu
        <select className="h-11 max-w-full rounded-xl border border-input bg-card px-3" value={columnSet}
          onChange={(event) => setColumnSet(Number(event.target.value))}>
          {Array.from({ length: Math.ceil(finals.length / 4) }, (_, index) => (
            <option key={index} value={index}>{finals.slice(index * 4, index * 4 + 4).join(" · ")}</option>
          ))}
        </select>
      </label>
      <div key={`${group}-${columnSet}`} role="region" aria-label="Bảng ghép thanh mẫu và vận mẫu" tabIndex={0}
        className="relative isolate max-h-[clamp(12rem,50dvh,32rem)] scroll-pt-11 scroll-pl-16 overflow-auto border-y focus-visible:-outline-offset-2">
        <table className="w-full border-separate border-spacing-0 text-center text-sm">
          <caption className="sr-only">Mỗi hàng là một thanh mẫu, mỗi cột là một vận mẫu. Chọn âm tiết để nghe chữ mẫu và xem mẹo phát âm.</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 h-11 min-w-16 border-r border-b bg-muted text-xs font-medium">Âm đầu</th>
              {finals.map((final, index) => (
                <th key={final} scope="col" className={cn("sticky top-0 z-10 border-b bg-muted px-1 font-semibold", columnClass(index))}>
                  <span className="sr-only">Vận mẫu </span>{final}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pinyinInitials.map((initial) => (
              <tr key={initial} className="group">
                <th scope="row" className="sticky left-0 z-10 border-r border-b bg-muted font-semibold group-last:border-b-0">
                  {initial ? <><span className="sr-only">Thanh mẫu </span>{initial}</> : <><span className="sr-only">Không có thanh mẫu</span><span aria-hidden>∅</span></>}
                </th>
                {finals.map((final, index) => {
                  const cell = cells.get(`${initial}:${final}`);
                  return (
                    <td key={final} className={cn("border-b p-0.5 group-last:border-b-0", columnClass(index))}>
                      {cell ? (
                        <button type="button" aria-pressed={sample === cell} aria-label={`Nghe ${cell.syllable} (${cell.pinyin})`}
                          title={`${cell.pinyin} · ${cell.hanzi}`} onClick={() => listen(cell)}
                          className="h-11 w-full rounded-lg px-0.5 text-xs transition-colors sm:text-sm hover:bg-muted focus-visible:-outline-offset-2 aria-pressed:bg-primary-soft aria-pressed:font-semibold aria-pressed:text-brand aria-pressed:ring-1 aria-pressed:ring-brand/40">
                          <span lang="zh-Latn">{cell.syllable}</span>
                        </button>
                      ) : <span aria-hidden className="text-muted-foreground/40">—</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="p-3 text-xs leading-relaxed text-muted-foreground sm:px-5 sm:py-4">
        Hàng ∅ không có thanh mẫu, kể cả các âm viết với y hoặc w. Sau j, q, x, âm ü viết thành u: ju, qu, xu. Dấu — chỉ ô không có âm mẫu trong bảng.
      </p>
    </section>
  );
}
