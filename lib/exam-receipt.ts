import { createHmac, timingSafeEqual } from "node:crypto";
import type { WritingFeedback } from "./exam-types";

// Điểm đi qua trình duyệt trước khi nộp. Chỉ chấp nhận cho đúng tài khoản, đề và bài làm.
export function gradeReceipt(userId: string, level: number, prompt: string, answer: string, grade: WritingFeedback) {
  const secret = process.env.AI_API_KEY?.trim();
  if (!secret) throw new Error("Chưa cấu hình khóa AI.");
  return createHmac("sha256", secret).update("hsk-writing-v2:")
    .update(JSON.stringify([userId, level, prompt.trim(), answer.trim(), grade])).digest("hex");
}

export function verifyReceipt(receipt: string, expected: string) {
  const bytes = Buffer.from(receipt, "hex");
  return bytes.length === 32 && timingSafeEqual(bytes, Buffer.from(expected, "hex"));
}
