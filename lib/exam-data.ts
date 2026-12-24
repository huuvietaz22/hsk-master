import { prisma } from "./prisma";
import { publicPaper } from "./exam";
import { skills, type ExamMode, type ExamSummary } from "./exam-types";
import { sectionsJsonSchema } from "./types";

export async function getExams(userId: string, hskLevel?: number): Promise<ExamSummary[]> {
  const bestByMode = prisma.examAttempt.groupBy({
    by: ["examId", "mode"],
    where: { userId, ...(hskLevel ? { exam: { hskLevel } } : {}) },
    _max: { scoreTotal: true },
  });
  const [exams, scores] = await prisma.$transaction([
    prisma.mockExam.findMany({
      where: { hskLevel }, orderBy: [{ hskLevel: "asc" }, { slug: "asc" }],
      include: { attempts: {
        where: { userId }, take: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { scoreTotal: true, mode: true, createdAt: true },
      } },
    }),
    bestByMode,
  ]);
  return exams.map(({ id, slug, title, hskLevel, durationMinutes, attempts, sectionsJson }) => {
    const sections = sectionsJsonSchema.parse(JSON.parse(sectionsJson));
    const counts = { listening: sections.listening.length, reading: sections.reading.length, writing: sections.writing.length };
    const maxScore = (mode: ExamMode) => mode === "full" ? 100 * skills.filter((s) => counts[s]).length : 100;
    const best = scores.filter((entry) => entry.examId === id)
      .sort((a, b) => (b._max.scoreTotal ?? 0) - (a._max.scoreTotal ?? 0) || maxScore(a.mode) - maxScore(b.mode))[0];
    const latest = attempts[0];
    return {
      slug, hskLevel, title, durationMinutes, counts,
      bestScore: best?._max.scoreTotal ?? null, bestMaxScore: best ? maxScore(best.mode) : null,
      latestAttempt: latest ? { ...latest, createdAt: latest.createdAt.toISOString(), maxScore: maxScore(latest.mode) } : null,
    };
  });
}

export async function getPaper(slug: string, mode: ExamMode) {
  const exam = await prisma.mockExam.findUnique({ where: { slug } });
  if (!exam) return null;
  return publicPaper(exam, sectionsJsonSchema.parse(JSON.parse(exam.sectionsJson)), mode);
}
