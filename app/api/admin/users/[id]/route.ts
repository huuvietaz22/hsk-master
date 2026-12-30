import type { User } from "@prisma/client";
import { State } from "ts-fsrs";
import { adminPatchSchema } from "@/lib/admin-users";
import { vietnamDateKey } from "@/lib/ai-quota";
import { requireAdmin } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const privateHeaders = { "Cache-Control": "private, no-store" };
const fail = (error: string, status = 400) => Response.json({ error }, { status, headers: privateHeaders });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!id || id.length > 128 || id.includes("\0")) return fail("Mã người dùng không hợp lệ.");
  try {
    const [user, states, exams] = await Promise.all([
      prisma.user.findUnique({ where: { id }, select: { role: true, aiDailyUsed: true, aiDailyQuota: true, aiQuotaDate: true } }),
      prisma.srsCard.groupBy({ by: ["state"], where: { userId: id }, _count: { _all: true } }),
      prisma.examAttempt.aggregate({ where: { userId: id }, _count: { _all: true }, _avg: { scoreTotal: true } }),
    ]);
    if (!user) return fail("Không tìm thấy tài khoản này.", 404);
    const count = (state: State) => states.find((row) => row.state === state)?._count._all ?? 0;
    return Response.json({
      fresh: count(State.New), learning: count(State.Learning) + count(State.Relearning), mastered: count(State.Review),
      attempts: exams._count._all, averageScore: exams._avg.scoreTotal,
      aiDailyUsed: user.aiQuotaDate === vietnamDateKey() ? user.aiDailyUsed : 0,
      aiDailyQuota: user.aiDailyQuota, role: user.role,
    }, { headers: privateHeaders });
  } catch { return fail("Không thể tải thống kê của tài khoản này.", 500); }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (admin instanceof Response) return admin;
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Yêu cầu không hợp lệ.", 403);
  const { id } = await params;
  if (!id || id.length > 128 || id.includes("\0")) return fail("Mã người dùng không hợp lệ.");
  const parsed = adminPatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("Dữ liệu không hợp lệ. Hạn mức AI phải là số nguyên từ 0 đến 500.");
  const { role, status, aiDailyQuota, resetAiQuota } = parsed.data;
  if (id === admin.id && status === "BANNED") return fail("Bạn không thể tự khóa tài khoản đang đăng nhập.");
  if (id === admin.id && role === "USER") return fail("Bạn không thể tự hạ quyền quản trị của mình.");

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Khóa theo cùng thứ tự để hai Admin không thể đồng thời vô hiệu hóa lẫn nhau.
      const rows = await tx.$queryRaw<Pick<User, "id" | "role" | "status">[]>`
        SELECT "id", "role"::text AS "role", "status"::text AS "status" FROM "User"
        WHERE "id" IN (${admin.id}, ${id}) ORDER BY "id" FOR NO KEY UPDATE
      `;
      const actor = rows.find((row) => row.id === admin.id);
      if (actor?.role !== "ADMIN" || actor.status !== "ACTIVE") return "forbidden";
      if (!rows.some((row) => row.id === id)) return "missing";
      return tx.user.update({
        where: { id },
        data: {
          role, status, aiDailyQuota,
          ...(resetAiQuota && { aiDailyUsed: 0, aiQuotaDate: vietnamDateKey() }),
        },
        select: { id: true, role: true, status: true, aiDailyQuota: true, aiDailyUsed: true, aiQuotaDate: true },
      });
    }, { isolationLevel: "ReadCommitted" });
    if (result === "forbidden") return fail("Bạn không còn quyền quản trị.", 403);
    if (result === "missing") return fail("Không tìm thấy tài khoản này.", 404);
    const { aiQuotaDate, aiDailyUsed, ...account } = result;
    return Response.json({ user: { ...account, aiDailyUsed: aiQuotaDate === vietnamDateKey() ? aiDailyUsed : 0 } },
      { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return fail("Chưa thể cập nhật tài khoản. Vui lòng thử lại.", 500);
  }
}
