import { requireUser } from "@/lib/auth-guard";
import { modeSchema } from "@/lib/exam";
import { getPaper } from "@/lib/exam-data";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const { slug } = await params;
  const mode = modeSchema.safeParse(new URL(request.url).searchParams.get("mode") ?? "full");
  if (!mode.success) return Response.json({ error: "Chế độ không hợp lệ." }, { status: 400 });
  try {
    const paper = await getPaper(slug, mode.data);
    if (!paper) return Response.json({ error: "Không tìm thấy đề thi." }, { status: 404 });
    if (!paper.questions.length) return Response.json({ error: "Đề không có phần thi này." }, { status: 400 });
    return Response.json(paper, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được đề thi." }, { status: 500 });
  }
}
