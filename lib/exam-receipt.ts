import { createHmac, timingSafeEqual } from "node:crypto";
import type { WritingFeedback } from "./exam-types";

// Điểm đi qua trình duyệt trước khi nộp. Ràng buộc kết quả với đúng đề và bài làm,
// không đưa thêm trường vào JSON chấm Viết của 9Router.
export function gradeReceipt(level: number, prompt: string, answer: string, grade: WritingFeedback) {
  const secret = process.env.AI_API_KEY?.trim();
  if (!secret) throw new Error("Chưa cấu hình khóa AI.");
  return createHmac("sha256", secret).update("hsk-writing-v1:")
    .update(JSON.stringify([level, prompt.trim(), answer.trim(), grade])).digest("hex");
}

export function verifyReceipt(receipt: string, expected: string) {
  const bytes = Buffer.from(receipt, "hex");
  return bytes.length === 32 && timingSafeEqual(bytes, Buffer.from(expected, "hex"));
}
