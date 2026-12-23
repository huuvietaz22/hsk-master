import { initialCard } from "@/lib/srs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const input = z.strictObject({ hanzi: z.string().trim().min(1).max(100) });

export async function POST(request: Request) {
  const body = input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Từ cần lưu không hợp lệ." }, { status: 400 });
  const { hanzi } = body.data;
  try {
    const word = await prisma.vocabulary.findUnique({ where: { hanzi }, select: { id: true } });
    if (!word) return Response.json({ error: "Không tìm thấy từ này." }, { status: 404 });
    // Không đặt lại lịch ôn nếu hai cửa sổ cùng lưu một từ.
    await prisma.srsCard.upsert({
      where: { vocabId: word.id },
      create: await initialCard(word.id, hanzi, new Date()),
      update: {},
    });
    return Response.json({ inSrs: true });
  } catch {
    return Response.json({ error: "Chưa lưu được thẻ ôn tập. Vui lòng thử lại." }, { status: 500 });
  }
}
