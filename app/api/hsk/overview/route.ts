import { optionalUserId } from "@/lib/auth-guard";
import { getHskOverview } from "@/lib/hsk";

export async function GET() {
  const userId = await optionalUserId();
  try {
    return Response.json(await getHskOverview(userId), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được lộ trình HSK. Vui lòng thử lại." }, { status: 500 });
  }
}
