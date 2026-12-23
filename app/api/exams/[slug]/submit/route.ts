import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/study-log";
import { InvalidSubmission, markExam, submissionSchema } from "@/lib/exam";
import { sectionsJsonSchema } from "@/lib/types";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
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
    const { data, mistakes, result } = markExam(exam, sections, input.data);
    const minutes = Math.max(1, Math.ceil(elapsedSeconds / 60));
    const minutesStudied = mode === "full" ? Math.min(exam.durationMinutes, minutes) : minutes;
    const day = dateKey(createdAt);
    const attemptId = await prisma.$transaction(async (tx) => {
      // Khi mất phản hồi sau khi lưu, lần thử lại dùng đúng thời điểm nộp đã đóng băng.
      if (submittedAt) {
        const previous = await tx.examAttempt.findFirst({ where: { examId: exam.id, mode, createdAt },
          select: { id: true, userAnswersJson: true, aiFeedbackJson: true } });
        if (previous) {
          if (previous.userAnswersJson !== data.userAnswersJson || previous.aiFeedbackJson !== data.aiFeedbackJson) {
            throw new InvalidSubmission("Lần nộp này đã được lưu với bài làm khác.");
          }
          return previous.id;
        }
      }
      const attempt = await tx.examAttempt.create({ data: { ...data, createdAt }, select: { id: true } });
      if (mistakes.length) {
        const existing = await tx.mistakeNote.findMany({
          where: { sourceType: "exam", refKey: { in: mistakes.map((m) => m.refKey) } },
          select: { id: true, refKey: true },
        });
        const byKey = new Map(existing.map((note) => [note.refKey, note.id]));
        const newNotes = [];
        for (const mistake of mistakes) {
          const id = byKey.get(mistake.refKey);
          if (id) {
            // Giữ ghi chú cá nhân, chỉ cập nhật đáp án sai gần nhất và mở lại lỗi.
            await tx.mistakeNote.update({ where: { id }, data: { contentJson: mistake.contentJson, resolved: false } });
          } else {
            newNotes.push({ ...mistake, sourceType: "exam" as const, noteVi: `Ôn lại câu sai trong ${exam.title}.` });
          }
        }
        if (newNotes.length) await tx.mistakeNote.createMany({ data: newNotes });
      }
      await tx.studyLog.upsert({
        where: { dateKey: day }, create: { dateKey: day, minutesStudied, cardsReviewed: 0, unitsCompleted: 0 },
        update: { minutesStudied: { increment: minutesStudied } },
      });
      return attempt.id;
    });
    return Response.json({ attemptId, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidSubmission) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ error: "Chưa thể lưu bài thi. Vui lòng thử lại." }, { status: 500 });
  }
}
