import { prisma } from "@/lib/prisma";

/** Ngày theo múi giờ của máy chạy ứng dụng, không cắt từ ngày UTC. */
export function dateKey(day: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export async function getStudyStreak(userId: string) {
  const day = new Date();
  const days = await prisma.studyLog.findMany({
    where: {
      userId, dateKey: { lte: dateKey(day) },
      OR: [{ minutesStudied: { gt: 0 } }, { cardsReviewed: { gt: 0 } }, { unitsCompleted: { gt: 0 } }],
    },
    orderBy: { dateKey: "desc" }, select: { dateKey: true },
  });
  // Chuỗi của hôm qua vẫn còn hiệu lực đến hết hôm nay.
  if (days[0]?.dateKey !== dateKey(day)) day.setDate(day.getDate() - 1);
  let streak = 0;
  for (const entry of days) {
    if (entry.dateKey !== dateKey(day)) break;
    streak++;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}
