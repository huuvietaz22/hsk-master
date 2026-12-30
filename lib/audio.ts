"use client";

import type { Voice } from "@/lib/types";
import { resolveAudioUrl } from "./audio-url";

export interface ChineseAudioOptions {
  audioUrl?: string | null;
  text: string;
  voice?: Voice;
  rate?: number;
}

interface Playback {
  status: "idle" | "loading" | "playing" | "paused" | "error";
  currentTime: number;
  duration: number;
  speech: boolean;
  canPause: boolean;
  rate: number;
  loop: boolean;
}

const idle = { status: "idle", currentTime: 0, duration: 0, speech: false, canPause: true } as const;
let stopActive: (() => void) | undefined;

/** Chỉ một nguồn âm thanh hoặc micro hoạt động, để không chấm nhầm giọng mẫu. */
export function claimAudio(stop: () => void) {
  if (stopActive !== stop) {
    stopActive?.();
    stopActive = stop;
  }
  return () => { if (stopActive === stop) stopActive = undefined; };
}

export function createChineseAudioPlayer({
  audioUrl, text, voice = "female", rate = 1,
}: ChineseAudioOptions) {
  const phrase = text.trim();
  const sources = new Set<string>();
  if (audioUrl?.trim()) sources.add(resolveAudioUrl(audioUrl.trim()));
  if (phrase) sources.add(`/api/audio?${new URLSearchParams({ text: phrase, voice })}`);

  let remaining = sources.values();
  let audio: HTMLAudioElement | undefined;
  let frame: number | undefined;
  let speech: SpeechSynthesisUtterance | undefined;
  let state: Playback = { ...idle, rate: Number.isFinite(rate) && rate > 0 ? rate : 1, loop: false };
  const listeners = new Set<() => void>();

  function update(change: Partial<Playback>) {
    state = { ...state, ...change };
    listeners.forEach((notify) => notify());
  }

  function release() {
    // Vô hiệu hóa cả sự kiện đến muộn lẫn play() còn chờ khi đổi câu.
    if (frame !== undefined) window.cancelAnimationFrame?.(frame);
    frame = undefined;
    const previous = audio;
    audio = undefined;
    if (previous) {
      previous.pause();
      previous.removeAttribute?.("src");
      previous.load?.();
    }
    if (speech) {
      speech = undefined;
      window.speechSynthesis.cancel();
    }
  }

  function stop() {
    if (stopActive === stop) stopActive = undefined;
    release();
    remaining = sources.values();
    update(idle);
  }

  function fail() {
    stop();
    update({ status: "error" });
    return false;
  }

  function speak() {
    try {
      const synth = window.speechSynthesis;
      if (!phrase || !synth?.speak || !synth.cancel || typeof window.SpeechSynthesisUtterance !== "function") {
        return fail();
      }
      const utterance = new window.SpeechSynthesisUtterance(phrase);
      speech = utterance;
      utterance.lang = "zh-CN";
      utterance.rate = state.rate;
      utterance.onstart = utterance.onresume = () => {
        if (speech === utterance) update({ status: "playing" });
      };
      utterance.onpause = () => {
        if (speech === utterance) update({ status: "paused" });
      };
      utterance.onerror = () => {
        if (speech === utterance) fail();
      };
      utterance.onend = () => {
        if (speech !== utterance) return;
        speech = undefined;
        if (state.loop) speak();
        else stop();
      };
      const canPause = typeof synth.pause === "function" && typeof synth.resume === "function";
      update({ ...idle, status: "loading", speech: true, canPause });
      if (synth.paused) synth.resume?.();
      synth.speak(utterance);
      return true;
    } catch {
      return fail();
    }
  }

  function connect(track: HTMLAudioElement) {
    track.playbackRate = state.rate;
    track.loop = state.loop;
    function syncTime() {
      if (audio !== track) return;
      const duration = Number.isFinite(track.duration) ? track.duration : 0;
      if (state.currentTime !== track.currentTime || state.duration !== duration) {
        update({ currentTime: track.currentTime, duration });
      }
    }
    // timeupdate khá thưa với các câu ngắn. Chỉ lấy thêm mẫu khi thanh phát đang hiển thị.
    function refresh() {
      frame = undefined;
      if (audio !== track || track.paused || !listeners.size) return;
      syncTime();
      frame = window.requestAnimationFrame?.(refresh);
    }
    track.ontimeupdate = track.ondurationchange = syncTime;
    track.onwaiting = () => {
      if (audio === track && !track.paused) update({ status: "loading" });
    };
    track.onplaying = () => {
      if (audio !== track) return;
      update({ status: "playing" });
      if (frame === undefined) refresh();
    };
    track.onpause = () => {
      if (audio === track && track.paused && !track.ended) update({ status: "paused" });
    };
    track.onended = () => {
      if (audio !== track) return;
      if (!listeners.size) return stop();
      syncTime();
      update({ status: "idle" });
    };
  }

  async function play(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    claimAudio(stop);
    if (speech) {
      try {
        window.speechSynthesis.resume();
        if (!window.speechSynthesis.paused) update({ status: "playing" });
        return true;
      } catch {
        return fail();
      }
    }

    update(audio ? { status: "loading" } : { ...idle, status: "loading" });
    while (typeof window.Audio === "function") {
      let track = audio;
      try {
        if (!track) {
          const next = remaining.next();
          if (next.done) break;
          track = new window.Audio(next.value);
          audio = track;
          connect(track);
        }
        await track.play();
      } catch {
        if (audio !== track) return false;
        release();
        continue;
      }
      if (audio !== track) return false;
      // Lỗi giải mã sau khi bắt đầu phát không còn làm play() trả về lỗi.
      track.onerror = () => {
        if (audio !== track) return;
        release();
        if (state.status !== "paused") void play();
        else update({ ...idle, status: "paused" });
      };
      update({ status: track.paused ? "paused" : "playing" });
      return true;
    }
    return speak();
  }

  return {
    play,
    stop,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    getSnapshot: () => state,
    pause() {
      if (audio) audio.pause();
      if (!speech) return;
      if (!state.canPause) return stop();
      try {
        window.speechSynthesis.pause();
        if (window.speechSynthesis.paused) update({ status: "paused" });
      } catch {
        stop();
      }
    },
    seek(seconds: number) {
      if (!audio || !state.duration || !Number.isFinite(seconds)) return;
      audio.currentTime = Math.min(state.duration, Math.max(0, seconds));
      update({ currentTime: audio.currentTime });
    },
    setLoop(loop: boolean) {
      if (audio) audio.loop = loop;
      update({ loop });
    },
    setRate(speed: number) {
      if (!Number.isFinite(speed) || speed <= 0 || speed === state.rate) return;
      if (audio) audio.playbackRate = speed;
      update({ rate: speed });
      // Web Speech chỉ nhận tốc độ khi bắt đầu đọc, không hỗ trợ tua.
      if (speech) {
        release();
        if (state.status !== "paused") speak();
      }
    },
  };
}

/** Trả về false khi không thể bắt đầu phát hoặc đã có yêu cầu mới hơn. */
export function playChineseAudio(options: ChineseAudioOptions): Promise<boolean> {
  return createChineseAudioPlayer(options).play();
}
