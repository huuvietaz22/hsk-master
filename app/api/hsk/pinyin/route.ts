import { z } from "zod";
import { gradePinyin } from "@/lib/pinyin";
import { prisma } from "@/lib/prisma";
import { contentJsonSchema, toneNumbersSchema } from "@/lib/types";

const input = z.strictObject({
  hanzi: z.string().trim().min(1).max(100),
  answer: z.string().trim().min(1).max(200),
  withTones: z.boolean(),
});

export async function POST(request: Request) {
  const body = input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Câu trả lời không hợp lệ." }, { status: 400 });

  const { hanzi, answer, withTones } = body.data;
  try {
    const word = await prisma.vocabulary.findUnique({
      where: { hanzi },
      select: { toneNumbers: true, pinyin: true, meaningVi: true, audioUrl: true },
    });
    if (!word) return Response.json({ error: "Không tìm thấy từ này." }, { status: 404 });

    const result = gradePinyin(toneNumbersSchema.parse(word.toneNumbers), answer, withTones);
    if (!result.correct) {
      const content = contentJsonSchema.parse({
        question: `Gõ Pinyin ${withTones ? "kèm số thanh" : "không dấu"} cho từ có nghĩa “${word.meaningVi}”.`,
        userAnswer: answer,
        correctAnswer: result.correctAnswer,
        explanationVi: `${hanzi} đọc là ${word.pinyin} (${word.toneNumbers}).`,
        audioUrl: word.audioUrl || undefined,
      });
      const note = {
        sourceType: "vocab" as const, refKey: hanzi, contentJson: JSON.stringify(content), resolved: false,
      };
      // Gửi lại sau khi mất kết nối không tạo thêm bản sao của cùng một lỗi chưa sửa.
      await prisma.$transaction(async (tx) => {
        const existing = await tx.mistakeNote.findFirst({ where: note, select: { id: true } });
        if (!existing) await tx.mistakeNote.create({
          data: { ...note, noteVi: `Ôn lại cách gõ Pinyin của ${hanzi}: ${result.correctAnswer}.` },
        });
      });
    }
    return Response.json(result);
  } catch {
    return Response.json({ error: "Chưa thể chấm và lưu kết quả. Vui lòng thử lại." }, { status: 500 });
  }
}
