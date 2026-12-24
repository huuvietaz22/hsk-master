import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import type { VocabularyLookup } from "@/lib/study";
import { examplesJsonSchema } from "@/lib/types";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  // Chế độ từ điển công khai không bao giờ truy vấn thẻ cá nhân.
  const user = params.get("view") === "public" ? null : await requireUser();
  if (user instanceof Response) return user;
  const hanzi = params.get("hanzi")?.trim();
  if (!hanzi || hanzi.length > 100) {
    return Response.json({ error: "Hãy nhập từ cần tra." }, { status: 400 });
  }
  const userId = user?.id;
  try {
    const [entry, card] = await Promise.all([
      prisma.vocabulary.findUnique({ where: { hanzi } }),
      userId ? prisma.srsCard.findUnique({
        where: { userId_vocabHanzi: { userId, vocabHanzi: hanzi } }, select: { id: true },
      }) : null,
    ]);
    if (!entry) return Response.json({ error: "Từ này chưa có trong từ điển." }, { status: 404 });
    const { examplesJson, ...word } = entry;
    const result: VocabularyLookup = {
      ...word, examples: examplesJsonSchema.parse(JSON.parse(examplesJson)), inSrs: !!card,
    };
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không thể tra từ. Vui lòng thử lại." }, { status: 500 });
  }
}
