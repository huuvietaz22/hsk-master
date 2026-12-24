import { vietnamDateKey } from "./ai-quota";
import { prisma } from "./prisma";

function emptyCounts() {
  return { vocabulary: 0, units: 0, mockExams: 0, officeScenarios: 0 };
}

export async function getContentStats() {
  // Chỉ lấy các nhóm và số lượng, không tải nội dung bài học hay đề thi về máy chủ ứng dụng.
  const [vocabulary, units, exams, scenarios] = await Promise.all([
    prisma.vocabulary.groupBy({ by: ["hsk2Level", "hsk3Level"], _count: { _all: true } }),
    prisma.unit.groupBy({ by: ["hskLevel"], _count: { _all: true } }),
    prisma.mockExam.groupBy({ by: ["hskLevel"], _count: { _all: true } }),
    prisma.officeScenario.groupBy({ by: ["level"], _count: { _all: true } }),
  ]);
  const content = emptyCounts();
  const byLevel = Array.from({ length: 6 }, (_, i) => ({ level: i + 1, ...emptyCounts() }));
  const unclassified = emptyCounts();
  function add(key: keyof typeof content, level: number | null, count: number) {
    const row = level ? byLevel[level - 1] : undefined;
    (row ?? unclassified)[key] += count;
    content[key] += count;
  }
  for (const word of vocabulary) add("vocabulary", word.hsk2Level ?? word.hsk3Level, word._count._all);
  for (const unit of units) add("units", unit.hskLevel, unit._count._all);
  for (const exam of exams) add("mockExams", exam.hskLevel, exam._count._all);
  for (const scenario of scenarios) add("officeScenarios", scenario.level, scenario._count._all);
  return { content, byLevel, unclassified };
}

export async function getAdminStats() {
  const now = Date.now();
  const dateKey = vietnamDateKey(now);
  // Bảy ngày lịch gồm hôm nay và sáu ngày trước, cùng mốc nửa đêm Việt Nam với quota.
  const since = new Date(Date.parse(`${dateKey}T00:00:00+07:00`) - 6 * 86_400_000);
  const [totalUsers, newUsers7d, activeUsersToday, ai, totalExamAttempts, inventory, recentUsers] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { createdAt: { gte: since, lte: new Date(now) } } }),
    // Đếm theo User để một người vừa học vừa dùng AI không bị tính hai lần.
    prisma.user.count({ where: { OR: [
      { studyLogs: { some: { dateKey } } },
      { aiQuotaDate: dateKey, aiDailyUsed: { gt: 0 } },
    ] } }),
    prisma.user.aggregate({ where: { aiQuotaDate: dateKey }, _sum: { aiDailyUsed: true } }),
    prisma.examAttempt.count(),
    getContentStats(),
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 5,
    }),
  ]);
  return {
    dateKey, totalUsers, newUsers7d, activeUsersToday, aiCallsToday: ai._sum.aiDailyUsed ?? 0,
    totalExamAttempts, ...inventory, recentUsers,
  };
}
