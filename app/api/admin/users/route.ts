import { getAdminUsers, parseUserFilters } from "@/lib/admin-users";
import { requireAdmin } from "@/lib/auth-guard";

export async function GET(request: Request) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const input = Object.fromEntries(new URL(request.url).searchParams);
  if (input.role === "ALL") delete input.role;
  const filters = parseUserFilters(input);
  if (!filters.success) return Response.json({ error: "Từ khóa, bộ lọc hoặc số trang không hợp lệ." }, { status: 400 });
  try {
    return Response.json(await getAdminUsers(filters.data), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Không thể tải danh sách người dùng. Vui lòng thử lại." }, { status: 500 });
  }
}
