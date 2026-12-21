"use client";

import type { Voice } from "./types";

export interface ChineseAudioOptions {
  audioUrl?: string | null;
  text: string;
  voice?: Voice;
  rate?: number;
}

let currentAudio: HTMLAudioElement | undefined;
let playbackId = 0;

/** Trả về false khi không thể bắt đầu phát hoặc đã có yêu cầu mới hơn. */
export async function playChineseAudio({
  audioUrl, text, voice = "female", rate = 1,
}: ChineseAudioOptions): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const id = ++playbackId;
  currentAudio?.pause();
  currentAudio = undefined;
  const synth = window.speechSynthesis;
  synth?.cancel?.();

  const phrase = text.trim();
  const speed = Number.isFinite(rate) && rate > 0 ? rate : 1;
  const sources = new Set<string>();
  if (audioUrl?.trim()) sources.add(audioUrl.trim());
  if (phrase) sources.add(`/api/audio?${new URLSearchParams({ text: phrase, voice })}`);

  if (typeof window.Audio === "function") {
    for (const src of sources) {
      try {
        const audio = new window.Audio(src);
        currentAudio = audio;
        audio.playbackRate = speed;
        await audio.play();
        return id === playbackId;
      } catch {
        // Yêu cầu mới có thể ngắt play() khi tệp đang tải; không đọc lại câu cũ.
        if (id !== playbackId) return false;
        currentAudio = undefined;
      }
    }
  }

  if (!phrase || !synth || typeof window.SpeechSynthesisUtterance !== "function") return false;
  try {
    const utterance = new window.SpeechSynthesisUtterance(phrase);
    utterance.lang = "zh-CN";
    utterance.rate = speed;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
