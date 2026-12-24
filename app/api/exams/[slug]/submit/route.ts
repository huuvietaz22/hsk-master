import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/study-log";
import { InvalidSubmission, markExam, submissionSchema } from "@/lib/exam";
import { sectionsJsonSchema } from "@/lib/types";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const userId = user.id;
  const { slug } = await params;
  const input = submissionSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Dữ liệu nộp bài không hợp lệ." }, { status: 400 });
  const { elapsedSeconds, submittedAt, mode } = input.data;
  const now = new Date();
  const createdAt = submittedAt ? new Date(submittedAt) : now;
  if (createdAt.getTime() > now.getTime() + 60_000) {
    return Response.json({ error: "Thời điểm nộp bài không hợp lệ." }, { status: 400 });
  }
  try {
    const exam = await prisma.mockExam.findUnique({ where: { slug } });
    if (!exam) return Response.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    const sections = sectionsJsonSchema.parse(JSON.parse(exam.sectionsJson));
    const { data, mistakes, result } = markExam(userId, exam, sections, input.data);
    const minutes = Math.max(1, Math.ceil(elapsedSeconds / 60));
    const minutesStudied = mode === "full" ? Math.min(exam.durationMinutes, minutes) : minutes;
    const day = dateKey(createdAt);
    const attemptId = await prisma.$transaction(async (tx) => {
      // Khóa theo tài khoản trước khi kiểm tra để hai lần gửi cùng lúc không cùng ghi điểm và cộng phút.
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
      if (submittedAt) {
        const previous = await tx.examAttempt.findFirst({
          where: { userId, examId: exam.id, mode, createdAt },
          select: { id: true, userAnswersJson: true, aiFeedbackJson: true },
        });
        if (previous) {
          if (previous.userAnswersJson !== data.userAnswersJson || previous.aiFeedbackJson !== data.aiFeedbackJson) {
            throw new InvalidSubmission("Lần nộp này đã được lưu với bài làm khác.");
          }
          return previous.id;
        }
      }
      const attempt = await tx.examAttempt.create({ data: { ...data, userId, createdAt }, select: { id: true } });
      for (const mistake of mistakes) {
        await tx.mistakeNote.upsert({
          where: { userId_refKey: { userId, refKey: mistake.refKey } },
          create: { ...mistake, userId, sourceType: "exam", noteVi: `Ôn lại câu sai trong ${exam.title}.` },
          // Giữ ghi chú cá nhân khi mở lại lỗi.
          update: { contentJson: mistake.contentJson, resolved: false },
          select: { id: true },
        });
      }
      await tx.studyLog.upsert({
        where: { userId_dateKey: { userId, dateKey: day } },
        create: { userId, dateKey: day, minutesStudied, cardsReviewed: 0, unitsCompleted: 0 },
        update: { minutesStudied: { increment: minutesStudied } },
      });
      return attempt.id;
    }, { isolationLevel: "ReadCommitted" });
    return Response.json({ attemptId, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidSubmission) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ error: "Chưa thể lưu bài thi. Vui lòng thử lại." }, { status: 500 });
  }
}
