import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

const words = z.int().min(1).max(200);
export const dashboardGoal = z.strictObject({ targetHskLevel: z.int().min(1).max(6), dailyWords: words });

// UserSettings chỉ có mục tiêu phút. Không ghi đè nó hoặc dùng chung tùy chọn giữa các tài khoản.
export function goalCookie(userId: string) {
  return `hsk-words-${createHash("sha256").update(userId).digest("hex").slice(0, 24)}`;
}

export async function readWordGoal(userId: string) {
  const value = (await cookies()).get(goalCookie(userId))?.value;
  const parsed = words.safeParse(Number(value));
  return parsed.success ? parsed.data : 10;
}
