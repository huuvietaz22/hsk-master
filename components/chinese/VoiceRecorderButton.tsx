"use client";

import { Mic, MicOff, Square } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { claimAudio } from "@/lib/audio";
import { matchShadowing, type ShadowingResult } from "@/lib/shadowing";
import { cn } from "@/lib/utils";

export { matchShadowing, type ShadowingResult };

interface VoiceRecorderButtonProps {
  targetText?: string;
  onTranscript?: (text: string) => void;
  onResult?: (result: ShadowingResult) => void;
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

function getRecognition() {
  if (typeof window === "undefined") return;
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  const api = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  return typeof api === "function" ? api : undefined;
}

// Trình duyệt không phát sự kiện khi mức hỗ trợ Web Speech thay đổi.
const subscribe = () => () => {};
const errors: Record<string, string> = {
  "not-allowed": "Hãy cho phép trang web dùng micro rồi thử lại.",
  "service-not-allowed": "Trình duyệt đã chặn dịch vụ nhận dạng giọng nói.",
  "audio-capture": "Không mở được micro. Hãy kiểm tra thiết bị rồi thử lại.",
  "language-not-supported": "Trình duyệt chưa hỗ trợ nhận dạng tiếng Trung.",
  "no-speech": "Chưa nghe rõ. Bạn hãy nói lại nhé.",
  network: "Không thể nhận dạng giọng nói. Hãy kiểm tra kết nối mạng rồi thử lại.",
};

function cancel(recognition: Recognition | null) {
  if (!recognition) return;
  recognition.onresult = recognition.onerror = recognition.onend = null;
  try {
    recognition.abort();
  } catch {
    // Trình duyệt có thể đã tự đóng phiên nghe.
  }
}

export function VoiceRecorderButton(props: VoiceRecorderButtonProps) {
  // Đổi câu mẫu cũng hủy phiên nghe và kết quả của câu trước.
  return <Recorder key={props.targetText} {...props} />;
}

function Recorder({ targetText, onTranscript, onResult }: VoiceRecorderButtonProps) {
  const SpeechRecognition = useSyncExternalStore(subscribe, getRecognition, () => undefined);
  const active = useRef<Recognition | null>(null);
  const release = useRef<(() => void) | null>(null);
  const [phase, setPhase] = useState<"idle" | "listening" | "stopping">("idle");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<ShadowingResult>();

  function reset() {
    release.current?.();
    release.current = null;
    cancel(active.current);
    active.current = null;
  }

  function interrupt() {
    reset();
    setPhase("idle");
    setText("");
  }

  const stopWhenHidden = useEffectEvent(() => {
    if (document.hidden && active.current) interrupt();
  });
  useEffect(() => {
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      reset();
    };
  }, []);

  function fail(reason: string) {
    interrupt();
    setError(errors[reason] ?? "Không thể nhận dạng giọng nói. Bạn hãy thử lại.");
  }

  function toggle() {
    if (!SpeechRecognition || phase === "stopping") return;
    try {
      if (active.current) {
        setPhase("stopping");
        active.current.stop();
        return;
      }

      setError("");
      setText("");
      setResult(undefined);
      const recognition = new SpeechRecognition();
      active.current = recognition;
      recognition.lang = "zh-CN";
      recognition.interimResults = true;
      recognition.continuous = false;

      let finalText = "";
      recognition.onresult = ({ results }) => {
        if (active.current !== recognition) return;
        let interim = "";
        finalText = "";
        for (const part of Array.from(results)) {
          if (part.isFinal) finalText += part[0]?.transcript ?? "";
          else interim += part[0]?.transcript ?? "";
        }
        finalText = finalText.trim();
        setText((finalText + interim).trim());
      };
      recognition.onerror = ({ error }) => {
        if (active.current === recognition) fail(error);
      };
      recognition.onend = () => {
        if (active.current !== recognition) return;
        active.current = null;
        reset();
        if (!finalText) return fail("no-speech");
        setPhase("idle");
        setText(finalText);
        const match = targetText?.trim() ? matchShadowing(targetText, finalText) : undefined;
        setResult(match);
        onTranscript?.(finalText);
        if (match) onResult?.(match);
      };
      release.current = claimAudio(interrupt);
      setPhase("listening");
      recognition.start();
    } catch (cause) {
      fail(cause instanceof DOMException && cause.name === "NotAllowedError" ? "not-allowed" : "aborted");
    }
  }

  const statuses = new Set(result?.characters.map((character) => character.status));
  const listening = phase === "listening";
  const Icon = !SpeechRecognition ? MicOff : listening ? Square : Mic;
  const startLabel = targetText ? "Đọc theo" : "Bắt đầu nói";
  const label = listening ? "Dừng" : phase === "stopping" ? "Đang xử lý…" : error || text ? "Nói lại" : startLabel;
  const button = (
    <Button
      type="button"
      disabled={!SpeechRecognition || phase === "stopping"}
      onClick={toggle}
      className={cn(
        "min-h-11 gap-2 rounded-xl px-3.5 text-sm hover:bg-primary-hover",
        listening && "bg-primary-soft text-brand hover:bg-primary-soft",
        !SpeechRecognition && "bg-muted text-muted-foreground disabled:opacity-100",
      )}
    >
      <span className="relative inline-flex size-5 items-center justify-center">
        {listening && (
          <span aria-hidden className="absolute inset-0 rounded-full border border-brand/60 motion-safe:animate-ping" />
        )}
        <Icon aria-hidden strokeWidth={1.7} className={listening ? "size-3.5 fill-current" : "size-4.5"} />
      </span>
      {label}
    </Button>
  );

  if (!SpeechRecognition) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={<span role="group" tabIndex={0} aria-label="Micro không khả dụng" />}
          className="inline-flex cursor-not-allowed rounded-xl focus-visible:outline-2 focus-visible:outline-brand"
        >
          {button}
        </TooltipTrigger>
        <TooltipContent>Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy thử Chrome, Edge hoặc Cốc Cốc.</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-2 align-middle text-sm">
      <span className="flex max-w-full items-center gap-3">
        {button}
        <span role="status" className="min-w-0 wrap-anywhere text-muted-foreground">
          {error ? <span className="text-destructive">{error}</span> : text ? (
            <span lang="zh-CN" className="font-zh-sans text-lg text-foreground">{text}</span>
          ) : listening ? "Đang nghe…" : null}
        </span>
      </span>
      {result && (
        <span role="status" className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card px-3 py-2">
          <span className="text-muted-foreground">
            Khớp <strong className="font-mono font-semibold text-foreground tabular-nums">{result.score}%</strong> với câu mẫu
          </span>
          <span className="min-w-0 font-zh-sans text-xl leading-relaxed wrap-anywhere">
            {result.characters.map(({ expected, actual, status }, index) => (
              <span
                key={index}
                className={cn(
                  status === "match" ? "text-success" : "text-destructive underline-offset-4",
                  status === "wrong" && "underline",
                  status === "missing" && "underline decoration-dashed",
                  status === "extra" && "line-through",
                )}
              >
                {status !== "match" && (
                  <span className="sr-only">
                    {status === "extra" ? "Thừa" : status === "missing" ? "Thiếu" : `Đã đọc ${actual} thay vì`}{" "}
                  </span>
                )}
                <span lang="zh-CN">{expected || actual}</span>
              </span>
            ))}
          </span>
          <span aria-hidden className="flex w-full flex-wrap gap-x-3 text-xs leading-6 text-muted-foreground underline-offset-4 empty:hidden">
            {statuses.has("wrong") && <span className="underline">Cần đọc lại</span>}
            {statuses.has("missing") && <span className="underline decoration-dashed">Thiếu chữ</span>}
            {statuses.has("extra") && <span className="line-through">Thừa chữ</span>}
          </span>
        </span>
      )}
    </span>
  );
}
