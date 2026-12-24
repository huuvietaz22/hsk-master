import { z } from "zod";
import { requireUser } from "@/lib/auth-guard";
import { retryConcurrentCreate } from "@/lib/hsk";
import { prisma } from "@/lib/prisma";
import { initialCard } from "@/lib/srs";

const input = z.strictObject({ hanzi: z.string().trim().min(1).max(100) });

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const body = input.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Từ cần lưu không hợp lệ." }, { status: 400 });
  const { hanzi } = body.data;
  try {
    const word = await prisma.vocabulary.findUnique({ where: { hanzi }, select: { id: true } });
    if (!word) return Response.json({ error: "Không tìm thấy từ này." }, { status: 404 });
    // Không đặt lại lịch ôn nếu hai cửa sổ cùng lưu một từ.
    const card = await initialCard(word.id, hanzi, new Date());
    await retryConcurrentCreate(() => prisma.srsCard.upsert({
      where: { userId_vocabId: { userId: user.id, vocabId: word.id } },
      create: { userId: user.id, ...card },
      update: {},
    }));
    return Response.json({ inSrs: true });
  } catch {
    return Response.json({ error: "Chưa lưu được thẻ ôn tập. Vui lòng thử lại." }, { status: 500 });
  }
}
