import type { User } from "@prisma/client";
import { prisma } from "./prisma";

const vietnamDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
});

export function vietnamDateKey(now = Date.now()) {
  return vietnamDay.format(now);
}

type QuotaUser = Pick<User, "role" | "aiDailyQuota" | "aiDailyUsed" | "aiQuotaDate">;

function snapshot(user: QuotaUser, dateKey: string) {
  const used = user.aiQuotaDate === dateKey ? user.aiDailyUsed : 0;
  const quota = user.aiDailyQuota;
  const isUnlimited = user.role === "ADMIN";
  return { used, quota, remaining: isUnlimited ? null : Math.max(0, quota - used), isUnlimited, dateKey };
}

export type AiQuota = ReturnType<typeof snapshot>;

export async function getUserAiQuota(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { role: true, aiDailyQuota: true, aiDailyUsed: true, aiQuotaDate: true },
  });
  return snapshot(user, vietnamDateKey());
}

export async function consumeAiQuota(userId: string) {
  // Chỉ giữ khóa trong lúc kiểm tra và ghi bộ đếm, không chờ phản hồi AI trong giao dịch.
  return prisma.$transaction(async (tx) => {
    const [user] = await tx.$queryRaw<(QuotaUser & Pick<User, "status">)[]>`
      SELECT "role"::text AS "role", "status"::text AS "status", "aiDailyQuota", "aiDailyUsed", "aiQuotaDate"
      FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE
    `;
    if (!user) return { allowed: false, reason: "missing" } as const;
    if (user.status !== "ACTIVE") return { allowed: false, reason: "banned" } as const;

    const dateKey = vietnamDateKey();
    const current = snapshot(user, dateKey);
    const allowed = current.isUnlimited || current.used < current.quota;
    const used = current.used + (allowed ? 1 : 0);
    if (allowed || user.aiQuotaDate !== dateKey) {
      await tx.user.update({
        where: { id: userId }, data: { aiDailyUsed: used, aiQuotaDate: dateKey }, select: { id: true },
      });
    }
    return { allowed, ...snapshot({ ...user, aiDailyUsed: used, aiQuotaDate: dateKey }, dateKey) };
  }, { isolationLevel: "ReadCommitted" });
}

// Lượt gọi bắt đầu trước nửa đêm không được trừ vào hạn mức của ngày tiếp theo.
export async function refundAiQuota(userId: string, dateKey = vietnamDateKey()) {
  await prisma.user.updateMany({
    where: { id: userId, aiQuotaDate: dateKey, aiDailyUsed: { gt: 0 } },
    data: { aiDailyUsed: { decrement: 1 } },
  });
}
