import { requireUser } from "@/lib/auth-guard";
import { getHskUnit } from "@/lib/hsk";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const { slug } = await params;
  try {
    const unit = await getHskUnit(slug, user.id);
    if (!unit) return Response.json({ error: "Không tìm thấy bài học." }, { status: 404 });
    return Response.json(unit, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được nội dung bài học. Vui lòng thử lại." }, { status: 500 });
  }
}
