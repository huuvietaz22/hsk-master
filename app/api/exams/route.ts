import { requireUser } from "@/lib/auth-guard";
import { levelSchema } from "@/lib/exam";
import { getExams } from "@/lib/exam-data";

export async function GET(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const params = new URL(request.url).searchParams;
  const level = levelSchema.optional().safeParse(params.get("level") ?? params.get("hskLevel") ?? undefined);
  if (!level.success) return Response.json({ error: "Chọn cấp HSK từ 1 đến 6." }, { status: 400 });
  try {
    return Response.json({ exams: await getExams(user.id, level.data) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được danh sách đề thi." }, { status: 500 });
  }
}
