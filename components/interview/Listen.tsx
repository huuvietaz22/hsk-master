"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { LoaderCircle, Square, Volume2 } from "lucide-react";
import { createChineseAudioPlayer } from "@/lib/audio";

export function useInterviewAudio(text: string, autoRead = false) {
  const player = useMemo(() => createChineseAudioPlayer({ text }), [text]);
  const status = useSyncExternalStore(player.subscribe, () => player.getSnapshot().status, () => "idle");
  useEffect(() => {
    const timer = autoRead ? window.setTimeout(() => {
      if (!document.hidden) void player.play();
    }, 0) : undefined;
    function stopHidden() {
      if (document.hidden) {
        window.clearTimeout(timer);
        player.stop();
      }
    }
    document.addEventListener("visibilitychange", stopHidden);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", stopHidden);
      player.stop();
    };
  }, [player, autoRead]);
  const playing = status === "playing";
  const loading = status === "loading";
  return {
    playing, loading, failed: status === "error", stop: player.stop,
    toggle: () => { if (playing || loading) player.stop(); else void player.play(); },
  };
}

export function Listen({ text, label }: { text: string; label: string }) {
  const audio = useInterviewAudio(text);
  const title = audio.playing ? "Dừng phát" : audio.loading ? "Hủy tải" : audio.failed ? "Thử nghe lại" : label;
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-2">
      <button type="button" className="icon-button rounded-full bg-primary-soft text-brand" aria-label={title} title={title} onClick={audio.toggle}>
        {audio.loading ? <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden /> : audio.playing ? <Square size={16} aria-hidden /> : <Volume2 size={19} aria-hidden />}
      </button>
      {audio.failed && <span role="status" className="text-xs text-danger-text">Không phát được âm thanh.</span>}
    </span>
  );
}
