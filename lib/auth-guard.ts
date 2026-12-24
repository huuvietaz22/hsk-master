import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { safeCallback } from "./auth-validation";

// Chỉ khử truy vấn trùng trong cùng lượt render. auth.ts xác thực lại trạng thái từ PostgreSQL.
export const getCurrentSession = cache(async () => {
  const session = await auth();
  return session?.user?.id ? session : null;
});

export async function optionalUserId() {
  const session = await getCurrentSession();
  return session?.user.status === "ACTIVE" ? session.user.id : null;
}

function denied(status: 401 | 403, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function requireUser() {
  const session = await getCurrentSession();
  if (!session) return denied(401, "Bạn cần đăng nhập để tiếp tục.");
  if (session.user.status !== "ACTIVE") return denied(403, "Tài khoản của bạn đã bị khóa.");
  // Cookie có thể đã đổi tài khoản ở thẻ khác. Header chỉ dùng để từ chối, không chọn chủ dữ liệu.
  const expected = (await headers()).get("X-Expected-User");
  if (expected !== null && expected !== session.user.id) {
    return denied(403, "Tài khoản đã thay đổi. Hãy tải lại trang trước khi tiếp tục.");
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  return user.role === "ADMIN" ? user : denied(403, "Chỉ quản trị viên mới có quyền truy cập.");
}

export async function requireAdminPage() {
  const admin = await requireAdmin();
  if (admin instanceof Response) redirect(admin.status === 401 ? "/login" : "/");
  return admin;
}

export async function requirePageUser(path: string) {
  const user = await requireUser();
  if (user instanceof Response) {
    const query = new URLSearchParams({ callbackUrl: safeCallback(path) });
    if (user.status === 403) query.set("error", "Banned");
    redirect(`/login?${query}`);
  }
  return user;
}
