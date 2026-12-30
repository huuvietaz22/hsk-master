import { vietnamDateKey } from "@/lib/ai-quota";
import { prisma } from "@/lib/prisma";

export interface DailyActivity {
  date: string;
  signups: number;
  learners: number;
  reviews: number;
  minutes: number;
  ai: number | null;
}

export async function getActivity(today: string): Promise<DailyActivity[]> {
  const midnight = Date.parse(`${today}T00:00:00+07:00`);
  const day = 86_400_000;
  const dates = Array.from({ length: 30 }, (_, i) => vietnamDateKey(midnight - (29 - i) * day));
  const [signups, logs, counters] = await Promise.all([
    // Prisma lưu createdAt dưới dạng timestamp UTC. Nhóm sau khi chuyển sang giờ Việt Nam.
    prisma.$queryRaw<{ date: string; count: number }[]>`
      SELECT to_char("createdAt" + interval '7 hours', 'YYYY-MM-DD') AS date, count(*)::int AS count
      FROM "User" WHERE "createdAt" >= ${new Date(midnight - 29 * day).toISOString()}::timestamp
        AND "createdAt" < ${new Date(midnight + day).toISOString()}::timestamp
      GROUP BY 1`,
    prisma.studyLog.groupBy({
      by: ["dateKey"], where: { dateKey: { in: dates }, OR: [
        { minutesStudied: { gt: 0 } }, { cardsReviewed: { gt: 0 } }, { unitsCompleted: { gt: 0 } },
      ] },
      _count: { _all: true }, _sum: { cardsReviewed: true, minutesStudied: true },
    }),
    prisma.user.groupBy({
      by: ["aiQuotaDate"], where: { aiQuotaDate: { in: dates } }, _sum: { aiDailyUsed: true },
    }),
  ]);
  const registrations = new Map(signups.map((row) => [row.date, row.count]));
  const learning = new Map(logs.map((row) => [row.dateKey, row]));
  const ai = new Map(counters.map((row) => [row.aiQuotaDate, row._sum.aiDailyUsed]));
  return dates.map((date) => {
    const log = learning.get(date);
    return {
      date, signups: registrations.get(date) ?? 0,
      // Mỗi tài khoản chỉ có một StudyLog trong ngày.
      learners: log?._count._all ?? 0, reviews: log?._sum.cardsReviewed ?? 0,
      minutes: log?._sum.minutesStudied ?? 0,
      ai: ai.get(date) ?? (date === today ? 0 : null),
    };
  });
}

export async function databaseAvailable() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch { return false; }
}

// Chỉ gửi nhãn trạng thái sang giao diện, không gửi khóa hoặc địa chỉ máy chủ.
export function aiConfiguration() {
  const endpoint = process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || process.env.ROUTER_BASE_URL || process.env.NINE_ROUTER_BASE_URL;
  const key = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || process.env.ROUTER_API_KEY || process.env.NINE_ROUTER_API_KEY;
  if (endpoint?.trim()) {
    if (!URL.canParse(endpoint) || !["http:", "https:"].includes(new URL(endpoint).protocol)) return "Địa chỉ không hợp lệ";
    return key?.trim() ? "Có địa chỉ và khóa" : "Có địa chỉ, chưa thấy khóa";
  }
  return key?.trim() ? "Có khóa, chưa thấy địa chỉ riêng" : "Chưa xác nhận cấu hình";
}
