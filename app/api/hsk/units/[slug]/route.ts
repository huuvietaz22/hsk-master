import { optionalUserId } from "@/lib/auth-guard";
import { getHskUnit } from "@/lib/hsk";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const userId = await optionalUserId();
  try {
    const unit = await getHskUnit(slug, userId);
    if (!unit) return Response.json({ error: "Không tìm thấy bài học." }, { status: 404 });
    return Response.json(unit, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được nội dung bài học. Vui lòng thử lại." }, { status: 500 });
  }
}
