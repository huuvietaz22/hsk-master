"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { ChevronDown, LoaderCircle, Pause, Play, Repeat1, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AudioWaveBars } from "@/components/motion/AudioWaveBars";
import { createChineseAudioPlayer } from "@/lib/audio";
import type { Voice } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface AudioPlayerBarProps {
  text: string;
  audioUrl?: string | null;
  voice?: Voice;
  onClose?: () => void;
  autoPlay?: boolean;
  label?: string;
  onPlayingChange?: (playing: boolean) => void;
}

function timestamp(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function AudioPlayerBar({ text, audioUrl, voice, onClose, autoPlay = false, label, onPlayingChange }: AudioPlayerBarProps) {
  const player = useMemo(() => createChineseAudioPlayer({ text, audioUrl, voice }), [text, audioUrl, voice]);
  const { status, speech, canPause, currentTime, duration, rate, loop } = useSyncExternalStore(
    player.subscribe, player.getSnapshot, player.getSnapshot,
  );

  useEffect(() => {
    if (autoPlay) void player.play();
    return player.stop;
  }, [autoPlay, player]);

  const playing = status === "playing";
  useEffect(() => { onPlayingChange?.(playing); }, [onPlayingChange, playing]);
  const loading = status === "loading";
  const failed = status === "error";
  const action = loading ? "Hủy tải âm thanh" : playing ? (canPause ? "Tạm dừng" : "Dừng đọc")
    : failed ? "Thử lại" : status === "paused" ? "Tiếp tục phát" : "Phát âm thanh";
  const Icon = loading ? LoaderCircle : playing ? (canPause ? Pause : Square) : Play;

  return (
    <div
      role="group"
      aria-label="Trình phát âm thanh"
      data-slot="audio-player"
      className="fixed right-0 bottom-[var(--mobile-nav-space)] left-[var(--shell-offset,0px)] z-30 mx-auto flex w-[calc(100%_-_var(--shell-offset,0px)_-_2rem)] max-w-reading items-center gap-1 rounded-2xl border bg-card p-2 text-sm text-foreground shadow-[var(--overlay-shadow)] max-[375px]:flex-wrap max-[375px]:justify-between sm:gap-3 sm:px-4 md:bottom-5"
    >
      <Button
        type="button"
        size="icon-lg"
        aria-label={action}
        title={action}
        className="size-10 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover"
        onClick={() => {
          if (loading) player.stop();
          else if (playing) player.pause();
          else void player.play();
        }}
      >
        <Icon aria-hidden strokeWidth={1.7} className={cn("size-4.5", loading ? "motion-safe:animate-spin" : "fill-current")} />
      </Button>

      <div className="mx-1 flex min-w-0 flex-1 flex-col gap-0.5 text-xs text-muted-foreground max-[375px]:order-first max-[375px]:basis-full max-[375px]:flex-row max-[375px]:items-center max-[375px]:gap-3">
        <div className="flex min-w-0 items-center gap-1.5 font-medium">
          <AudioWaveBars isPlaying={playing} className="h-4 text-brand" />
          <span className="truncate text-foreground">{label ?? "Âm thanh"}</span>
          <span className="sr-only" role="status">{playing ? "Đang phát" : status === "paused" ? "Đã tạm dừng" : ""}</span>
        </div>
        {failed || speech ? (
          <span role="status" className={cn("text-pretty", failed && "text-destructive")}>
            {failed ? "Không phát được" : loading ? "Đang tải…" : playing ? "Đang đọc" : "Đã tạm dừng"}
          </span>
        ) : (
          <div className="flex min-w-0 items-center gap-2 max-[375px]:flex-1 min-[375px]:-my-2">
            <span aria-hidden className="hidden font-mono tabular-nums sm:block">{timestamp(currentTime)}</span>
            <input
              type="range"
              aria-label="Tua câu đang nghe"
              aria-valuetext={`${timestamp(currentTime)} trên ${timestamp(duration)}`}
              min={0}
              max={duration || 1}
              step={0.01}
              value={duration ? Math.min(currentTime, duration) : 0}
              disabled={!duration}
              onChange={(event) => player.seek(event.currentTarget.valueAsNumber)}
              className="h-11 min-w-0 flex-1 cursor-pointer rounded-xl accent-brand focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default"
            />
            <span aria-hidden className="hidden font-mono tabular-nums sm:block">{timestamp(duration)}</span>
          </div>
        )}
      </div>

      <label className="relative shrink-0">
        <select
          aria-label="Tốc độ phát"
          value={rate}
          onChange={(event) => player.setRate(Number(event.currentTarget.value))}
          className="h-11 cursor-pointer appearance-none rounded-xl border border-control-border bg-card pr-5 pl-2 font-mono text-sm font-medium tabular-nums"
        >
          {[0.75, 1, 1.25].map((speed) => <option key={speed} value={speed}>{speed}x</option>)}
        </select>
        <ChevronDown aria-hidden strokeWidth={1.7} className="pointer-events-none absolute top-1/2 right-1 size-3.5 -translate-y-1/2" />
      </label>

      <Button
        type="button"
        size="icon-lg"
        variant="ghost"
        aria-label="Lặp lại câu"
        aria-pressed={loop}
        title={loop ? "Tắt lặp lại" : "Lặp lại câu"}
        className={cn("rounded-xl text-muted-foreground", loop && "bg-primary-soft text-brand")}
        onClick={() => player.setLoop(!loop)}
      >
        <Repeat1 aria-hidden strokeWidth={1.7} className="size-5" />
      </Button>
      {onClose && (
        <Button
          type="button"
          size="icon-lg"
          variant="ghost"
          aria-label="Đóng trình phát"
          title="Đóng trình phát"
          className="rounded-full text-muted-foreground"
          onClick={() => { player.stop(); onClose(); }}
        >
          <X aria-hidden strokeWidth={1.7} className="size-4.5" />
        </Button>
      )}
    </div>
  );
}
