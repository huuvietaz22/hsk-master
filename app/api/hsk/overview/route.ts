import { requireUser } from "@/lib/auth-guard";
import { getHskOverview } from "@/lib/hsk";

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  try {
    return Response.json(await getHskOverview(user.id), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được lộ trình HSK. Vui lòng thử lại." }, { status: 500 });
  }
}
