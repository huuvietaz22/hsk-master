import { requireAdmin } from "@/lib/auth-guard";
import { getAdminStats } from "@/lib/admin-stats";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  try {
    return Response.json(await getAdminStats(), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Không thể tải thống kê hệ thống. Vui lòng thử lại." }, { status: 500 });
  }
}
