"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimate } from "framer-motion";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import type { CharacterJson, default as HanziWriter } from "hanzi-writer";
import { Eraser, Eye, EyeOff, PencilLine, Play, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Mode = "loading" | "ready" | "playing" | "writing" | "complete" | "error";
type Action = "play" | "write" | "outline" | "clear";

// Cùng nguồn dữ liệu với Hanzi Writer, nhưng cho phép hủy khi đổi chữ hoặc hết giờ.
async function loadStrokes(character: string, signal: AbortSignal): Promise<CharacterJson> {
  const response = await fetch(
    `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${encodeURIComponent(character)}.json`,
    { signal, referrerPolicy: "no-referrer" },
  );
  if (!response.ok) throw new Error("Không tải được nét chữ.");
  const data: CharacterJson = await response.json();
  if (!data.strokes?.length || data.medians?.length !== data.strokes.length) {
    throw new Error("Dữ liệu nét chữ không đầy đủ.");
  }
  return data;
}

async function createWriter(target: HTMLDivElement, character: string, signal: AbortSignal) {
  const { default: Writer } = await import("hanzi-writer");
  if (signal.aborted) return;

  // Bản 3.7 gắn hai sự kiện lên document nhưng không có destroy() để gỡ chúng.
  class ScopedWriter extends Writer {
    override _setupListeners() {
      this.target.addPointerEndListener = (end) => {
        document.addEventListener("mouseup", end, { signal });
        document.addEventListener("touchend", end, { signal });
        document.addEventListener("touchcancel", end, { signal });
      };
      super._setupListeners();
    }
  }

  const writer = new ScopedWriter(target, {
    charDataLoader: (char) => loadStrokes(char, signal),
    width: 280,
    height: 280,
    padding: 14,
    showCharacter: false,
    showOutline: true,
    delayBetweenStrokes: 260,
    strokeFadeDuration: 150,
    drawingWidth: 16,
    showHintAfterMisses: 2,
  });
  writer.target.node.setAttribute("viewBox", "0 0 280 280");
  await writer.setCharacter(character);
  return writer;
}

export function MiZiGeCanvas({ character }: { character: string }) {
  const [attempt, setAttempt] = useState(0);
  const hanzi = character.trim();
  if (!/^\p{Script=Han}$/u.test(hanzi)) {
    return <p className="text-sm text-muted-foreground">Chọn một chữ Hán để luyện viết.</p>;
  }

  return (
    <WritingPad
      key={`${hanzi}-${attempt}`}
      character={hanzi}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}

function WritingPad({ character, onRetry }: { character: string; onRetry: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const [mode, setMode] = useState<Mode>("loading");
  const [outline, setOutline] = useState(true);
  const [hint, setHint] = useState<{ message: string; mistake: boolean } | null>(null);
  const [pad, animate] = useAnimate<HTMLDivElement>();
  const reduced = useMotionReduced();
  const mistaken = mode === "writing" && hint?.mistake;

  useEffect(() => {
    if (!mistaken || reduced || !pad.current) return;
    const shake = animate(pad.current, { x: [0, -3, 3, -2, 0] }, { duration: 0.22, ease: "easeOut" });
    return () => shake.complete();
  }, [animate, hint, mistaken, pad, reduced]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = window.setTimeout(() => {
      controller.abort();
      setMode("error");
    }, 15000);

    createWriter(element, character, signal)
      .then((writer) => {
        if (!writer || signal.aborted) return;
        writerRef.current = writer;
        setMode("ready");
      })
      .catch(() => {
        if (signal.aborted) return;
        controller.abort();
        setMode("error");
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
      const writer = writerRef.current;
      writerRef.current = null;
      writer?.cancelQuiz();
      writer?._renderState?.cancelAll();
      element.replaceChildren();
    };
  }, [character]);

  async function run(action: Action) {
    const writer = writerRef.current;
    if (!writer) return;
    try {
      if (action === "outline") {
        setOutline(!outline);
        await (outline ? writer.hideOutline() : writer.showOutline());
        return;
      }

      writer.cancelQuiz();
      setHint(null);
      if (action === "play") {
        setMode("playing");
        const result = await writer.animateCharacter();
        if (!result?.canceled && writerRef.current === writer) setMode("ready");
      } else if (action === "write") {
        setMode("writing");
        await writer.quiz({
          onMistake: ({ strokeNum }) => setHint({ message: `Viết lại nét thứ ${strokeNum + 1}.`, mistake: true }),
          onCorrectStroke: ({ strokesRemaining }) => setHint({ message: `Còn ${strokesRemaining} nét.`, mistake: false }),
          onComplete: () => setMode("complete"),
        });
      } else {
        writer._renderState?.cancelAll();
        await writer.hideCharacter({ duration: 0 });
        if (writerRef.current === writer) setMode("ready");
      }
    } catch {
      if (writerRef.current === writer) setMode("error");
    }
  }

  const unavailable = mode === "loading" || mode === "error";
  const OutlineIcon = outline ? EyeOff : Eye;

  return (
    <div className="mx-auto w-full max-w-[22rem] space-y-4">
      <div ref={pad} className={cn("relative mx-auto aspect-square w-full max-w-[280px] rounded-2xl border bg-card select-none",
        mistaken ? "border-destructive" : mode === "complete" ? "border-progress" : "border-control-border")}>
        {mode === "complete" && <motion.span aria-hidden className="pointer-events-none absolute -inset-0.5 rounded-2xl border-2 border-progress shadow-[0_0_16px_var(--progress-ink)]"
          initial={reduced ? false : { opacity: 0 }} animate={{ opacity: reduced ? 0.45 : [0, 0.75, 0.35] }}
          transition={{ duration: reduced ? 0 : 0.42, ease: "easeOut" }} />}
        <svg
          aria-hidden="true"
          viewBox="0 0 280 280"
          className="pointer-events-none absolute inset-0 size-full overflow-hidden rounded-2xl stroke-control-border"
          strokeDasharray="5 5" strokeWidth="1.25" fill="none"
        >
          <path opacity=".45" d="M0 0L280 280M0 280L280 0" />
          <path opacity=".72" d="M140 0V280M0 140H280" />
        </svg>
        {/* Ba lớp SVG của Hanzi Writer: nét mờ, mực, gợi ý. CSS đổi màu mà không đặt lại bài viết. */}
        <div
          ref={host}
          role="img"
          aria-label={`Ô luyện viết chữ ${character}`}
          className={cn(
            "absolute inset-0 [&>svg]:size-full [&_g>path]:stroke-brand",
            "[&_g>g:first-child>path]:stroke-muted-foreground/40 [&_g>g:nth-child(2)>path]:stroke-foreground",
            mode === "complete" && "[&_g>g:nth-child(3)>path]:stroke-success",
            mode === "writing" ? "cursor-crosshair touch-none" : "pointer-events-none",
          )}
        />
        {unavailable && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-sm">
            <span lang="zh-CN" className="font-zh-serif text-7xl text-muted-foreground/60">{character}</span>
            {mode === "loading" ? (
              <span role="status" className="text-muted-foreground">Đang tải nét chữ…</span>
            ) : (
              <>
                <span role="alert" className="text-destructive">Không tải được nét chữ.</span>
                <Button type="button" variant="outline" className="h-10 rounded-xl" onClick={onRetry}>
                  <RotateCw aria-hidden strokeWidth={1.7} /> Thử lại
                </Button>
              </>
            )}
          </div>
        )}
      </div>
      <div
        role="group"
        aria-label="Điều khiển luyện viết"
        className="grid grid-cols-2 gap-2 [&_button:disabled]:border-border [&_button:disabled]:bg-muted [&_button:disabled]:text-muted-foreground [&_button:disabled]:opacity-100 [&_button]:h-auto [&_button]:min-h-12 [&_button]:min-w-0 [&_button]:rounded-xl [&_button]:px-1.5 [&_button]:py-2 [&_button]:whitespace-normal"
      >
        <Button type="button" variant="outline" disabled={unavailable || mode === "playing"} onClick={() => run("play")}>
          <Play aria-hidden /> Xem nét mẫu
        </Button>
        <Button type="button" variant="cta" disabled={unavailable} onClick={() => run("write")}>
          <PencilLine aria-hidden /> Tự viết
        </Button>
        <Button type="button" variant="ghost" disabled={unavailable} onClick={() => run("outline")}>
          <OutlineIcon aria-hidden /> {outline ? "Ẩn nét mờ" : "Hiện nét mờ"}
        </Button>
        <Button type="button" variant="ghost" disabled={unavailable} onClick={() => run("clear")}>
          <Eraser aria-hidden /> Xóa
        </Button>
      </div>
      <p role="status" className={cn("min-h-6 text-center text-sm font-medium", mode === "complete" ? "text-success-text" : mistaken ? "text-danger-text" : "text-muted-foreground")}>
        {mode === "ready" && "Xem nét mẫu hoặc chọn Tự viết để bắt đầu."}
        {mode === "playing" && "Đang viết mẫu…"}
        {mode === "writing" && (hint?.message || "Viết nét đầu tiên vào ô.")}
        {mode === "complete" && "Bạn đã viết đúng thứ tự các nét!"}
      </p>
    </div>
  );
}
