import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { studyWord } from "@/lib/srs";

export async function GET() {
  await connection();
  try {
    const now = new Date();
    const rows = await prisma.srsCard.findMany({
      where: { due: { lte: now } }, orderBy: [{ due: "asc" }, { id: "asc" }],
      include: { vocabulary: true },
    });
    const cards = await Promise.all(rows.map(({ vocabulary, ...srsCard }) => studyWord({ ...vocabulary, srsCard }, now)));
    return Response.json({ cards }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được các thẻ đến hạn. Vui lòng thử lại." }, { status: 500 });
  }
}
