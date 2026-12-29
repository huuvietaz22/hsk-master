"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LoaderCircle, RotateCcw, Square, Volume2 } from "lucide-react";
import { AudioWaveBars } from "@/components/motion/AudioWaveBars";
import { createChineseAudioPlayer } from "@/lib/audio";

interface ListenButtonProps {
  text: string;
  audioUrl?: string | null;
  compact?: boolean;
  subject?: string;
}

export function ListenButton({ text, audioUrl, compact = false, subject = text }: ListenButtonProps) {
  const player = useMemo(() => createChineseAudioPlayer({ text, audioUrl }), [text, audioUrl]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => {
    function stopWhenHidden() { if (document.hidden) player.stop(); }
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => { document.removeEventListener("visibilitychange", stopWhenHidden); player.stop(); };
  }, [player]);
  const playing = status === "playing";
  const pending = status === "loading";
  const failed = status === "error";
  const label = playing ? "Dừng phát" : pending ? "Hủy tải" : failed ? "Thử lại" : "Nghe phát âm";
  return (
    <div className="relative flex items-center justify-center">
      <button type="button" title={label} aria-label={subject ? `${label}: ${subject}` : label} aria-busy={pending}
        className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold ${compact ? "w-11" : "min-w-40 px-4"} ${playing ? "bg-primary text-primary-foreground" : "bg-primary-soft text-brand hover:ring-1 hover:ring-brand"}`}
        onClick={() => { if (playing || pending) player.stop(); else void player.play(); }}>
        {playing ? <><AudioWaveBars isPlaying={playing} />{!compact && <Square size={12} fill="currentColor" aria-hidden />}</>
          : pending ? <LoaderCircle size={19} className="motion-safe:animate-spin" aria-hidden />
            : failed ? <RotateCcw size={18} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        {!compact && label}
      </button>
      <span role="status" className={failed ? "absolute top-full right-0 z-10 mt-1 w-max max-w-48 rounded-xl border bg-card px-2 py-1 text-center text-xs text-danger-text shadow-panel" : "sr-only"}>
        {failed ? "Chưa phát được. Bấm để thử lại." : playing ? "Đang phát" : pending ? "Đang tải âm thanh" : ""}
      </span>
    </div>
  );
}
