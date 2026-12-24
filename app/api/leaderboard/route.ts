import { optionalUserId } from "@/lib/auth-guard";
import { getGamification } from "@/lib/gamification";

const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET() {
  const userId = await optionalUserId();
  try {
    // Không đưa số liệu trọn đời, ID hay hồ sơ cá nhân vào API công khai.
    const { top20, currentUser } = await getGamification(userId);
    return Response.json({ top20, currentUser }, { headers });
  } catch {
    return Response.json({ error: "Chưa tải được bảng xếp hạng. Vui lòng thử lại." }, { status: 500, headers });
  }
}
