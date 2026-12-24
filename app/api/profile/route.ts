import { requireUser } from "@/lib/auth-guard";
import { profileNameSchema } from "@/lib/auth-validation";
import { getProfile } from "@/lib/profile";
import { prisma } from "@/lib/prisma";

const headers = { "Cache-Control": "private, no-store" };
const unavailable = () => Response.json({ error: "Tài khoản không còn hoạt động." }, { status: 403, headers });

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  try {
    const profile = await getProfile(user.id);
    return profile ? Response.json(profile, { headers }) : unavailable();
  } catch {
    return Response.json({ error: "Không thể tải hồ sơ cá nhân." }, { status: 500, headers });
  }
}

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const parsed = profileNameSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return Response.json({ error: issue.path.length ? issue.message : "Chỉ được cập nhật tên hiển thị." }, { status: 400, headers });
  }
  const { name } = parsed.data;
  try {
    const updated = await prisma.user.updateMany({ where: { id: user.id, status: "ACTIVE" }, data: { name } });
    if (!updated.count) return unavailable();
    return Response.json({ name, message: "Đã cập nhật tên hiển thị." }, { headers });
  } catch {
    return Response.json({ error: "Chưa thể cập nhật tên hiển thị. Vui lòng thử lại." }, { status: 500, headers });
  }
}
