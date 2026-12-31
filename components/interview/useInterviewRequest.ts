"use client";

import { useEffect, useRef, useState } from "react";
import type { z } from "zod";

type Operation = "start" | "answer" | "hint" | "evaluate";

export function useInterviewRequest(accountId: string) {
  const lock = useRef<AbortController | null>(null);
  const [pending, setPending] = useState<Operation | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => { lock.current?.abort(); }, []);

  async function run<T>(operation: Operation, body: unknown, schema: z.ZodType<T>, complete: (value: T) => void) {
    if (lock.current) return;
    const controller = new AbortController();
    lock.current = controller;
    setError("");
    setPending(operation);
    const endpoint = operation === "evaluate" ? "evaluate" : "turn";
    try {
      const response = await fetch(`/api/interview/${endpoint}`, {
        method: "POST", headers: { "Content-Type": "application/json", "X-Expected-User": accountId },
        body: JSON.stringify(body), signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setError(response.status === 401 || response.status === 403
          ? "Phiên đăng nhập đã thay đổi. Hãy đăng nhập lại trước khi tiếp tục."
          : result?.error || "Chưa nhận được phản hồi từ AI. Bạn có thể thử lại.");
        return;
      }
      const parsed = schema.safeParse(result);
      if (!parsed.success) return setError("Phản hồi không đúng định dạng. Vui lòng thử lại.");
      // Nhả khóa trước callback để lượt trả lời cuối có thể nối thẳng sang chấm điểm.
      lock.current = null;
      setPending(null);
      complete(parsed.data);
    } catch {
      if (!controller.signal.aborted) setError("Mất kết nối. Câu trả lời của bạn vẫn còn ở đây. Hãy thử lại.");
    } finally {
      if (lock.current === controller) {
        lock.current = null;
        if (!controller.signal.aborted) setPending(null);
      }
    }
  }
  return { run, pending, error, clearError: () => setError("") };
}
