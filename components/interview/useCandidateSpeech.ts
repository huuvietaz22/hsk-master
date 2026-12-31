"use client";

import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { claimAudio } from "@/lib/audio";

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type RecognitionConstructor = new () => Recognition;

function getRecognition() {
  if (typeof window === "undefined") return;
  const browser: Window & {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  } = window;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

// Khả năng hỗ trợ cố định trong suốt vòng đời trang; máy chủ chưa biết trình duyệt.
const subscribe = () => () => undefined;
const idle = { listening: false, stopping: false, error: "", interim: "" };

interface Session {
  recognition: Recognition;
  release: () => void;
  finalText: string;
  stopTimer?: number;
}

function speechError(code: string) {
  switch (code) {
    case "not-allowed":
    case "NotAllowedError":
    case "SecurityError":
      return "Hãy cho phép trang này dùng mic trong cài đặt trình duyệt rồi thử lại.";
    case "audio-capture":
    case "NotFoundError":
    case "NotReadableError":
      return "Không mở được mic. Hãy kiểm tra kết nối và đóng ứng dụng khác đang dùng mic.";
    case "no-speech":
      return "Chưa nghe rõ câu trả lời. Bạn hãy thử nói lại gần mic hơn.";
    case "network":
      return "Không kết nối được dịch vụ nhận dạng giọng nói. Hãy kiểm tra mạng rồi thử lại.";
    case "service-not-allowed":
    case "language-not-supported":
      return "Trình duyệt này chưa hỗ trợ nhận dạng tiếng Trung. Bạn có thể gõ câu trả lời.";
    default:
      return "Không nhận dạng được giọng nói. Bạn có thể thử lại hoặc gõ câu trả lời.";
  }
}

export function useCandidateSpeech(onTranscript: (text: string) => void) {
  const RecognitionApi = useSyncExternalStore(subscribe, getRecognition, () => undefined);
  const [state, setState] = useState(idle);
  const active = useRef<Session | null>(null);
  const transcript = useRef(onTranscript);

  useLayoutEffect(() => {
    transcript.current = onTranscript;
  }, [onTranscript]);

  const dispose = useCallback((abort: boolean) => {
    const session = active.current;
    if (!session) return;
    active.current = null;
    const { recognition, release, stopTimer } = session;
    window.clearTimeout(stopTimer);
    recognition.onresult = recognition.onerror = recognition.onend = null;
    release();
    if (abort) {
      try { recognition.abort(); } catch { /* Trình duyệt đã đóng mic. */ }
    }
  }, []);

  const cancel = useCallback(() => {
    dispose(true);
    setState(idle);
  }, [dispose]);

  useLayoutEffect(() => {
    function onVisibilityChange() {
      if (!document.hidden || !active.current) return;
      const dictated = active.current.finalText.trim();
      cancel();
      if (dictated) transcript.current(dictated);
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", cancel);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", cancel);
      dispose(true);
    };
  }, [cancel, dispose]);

  const finish = useCallback((session: Session, abort: boolean, error = "") => {
    if (active.current !== session) return;
    dispose(abort);
    const text = session.finalText.trim();
    setState({ ...idle, error: error || (text ? "" : speechError("no-speech")) });
    if (text) transcript.current(text);
  }, [dispose]);

  const toggle = useCallback(() => {
    const current = active.current;
    if (current) {
      if (current.stopTimer !== undefined) return;
      setState((prev) => ({ ...prev, listening: false, stopping: true }));
      // stop() vẫn có thể trả thêm kết quả cuối trước onend.
      current.stopTimer = window.setTimeout(() => finish(current, true), 5000);
      try { current.recognition.stop(); } catch { finish(current, true); }
      return;
    }
    if (typeof RecognitionApi !== "function") {
      setState({ ...idle, error: speechError("service-not-allowed") });
      return;
    }
    if (document.hidden) return;

    try {
      const recognition = new RecognitionApi();
      recognition.lang = "zh-CN";
      recognition.continuous = true;
      recognition.interimResults = true;
      const session: Session = { recognition, release: claimAudio(cancel), finalText: "" };
      active.current = session;
      recognition.onresult = ({ results }) => {
        if (active.current !== session) return;
        // Mỗi sự kiện chứa cả các đoạn đã chốt và phần tạm có thể bị sửa.
        let finalText = "";
        let preview = "";
        for (let i = 0; i < results.length; i++) {
          const result = results[i];
          const text = result?.[0]?.transcript ?? "";
          if (result?.isFinal) finalText += text;
          preview += text;
        }
        session.finalText = finalText;
        setState((prev) => ({ ...prev, interim: preview.trim() }));
      };
      recognition.onerror = ({ error }) => finish(session, true, speechError(error));
      recognition.onend = () => finish(session, false);
      setState({ ...idle, listening: true });
      recognition.start();
    } catch (error) {
      dispose(true);
      setState({ ...idle, error: speechError(error instanceof Error ? error.name : "") });
    }
  }, [RecognitionApi, cancel, dispose, finish]);

  return { supported: typeof RecognitionApi === "function", ...state, toggle, cancel };
}
