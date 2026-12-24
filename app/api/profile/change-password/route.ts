import { compare, hash } from "bcryptjs";
import { requireUser } from "@/lib/auth-guard";
import { changePasswordSchema } from "@/lib/auth-validation";
import { prisma } from "@/lib/prisma";

const failure = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return failure("Chỉ đổi mật khẩu từ ứng dụng đang mở.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return failure("Chỉ nhận dữ liệu JSON.", 415);
  }
  const parsed = changePasswordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return failure(issue.path.length ? issue.message : "Thông tin đổi mật khẩu không hợp lệ.");
  }
  const { currentPassword, newPassword } = parsed.data;
  try {
    const account = await prisma.user.findUnique({
      where: { id: user.id, status: "ACTIVE" },
      select: { passwordHash: true, accounts: { where: { provider: "google" }, select: { provider: true }, take: 1 } },
    });
    if (!account) return failure("Tài khoản không còn hoạt động.", 403);
    if (account.passwordHash) {
      if (!currentPassword) return failure("Hãy nhập mật khẩu hiện tại.");
      if (!(await compare(currentPassword, account.passwordHash))) return failure("Mật khẩu hiện tại không đúng.");
      if (newPassword === currentPassword) return failure("Mật khẩu mới phải khác mật khẩu hiện tại.");
    } else if (!account.accounts.length) {
      return failure("Tài khoản chưa liên kết Google. Không thể đặt mật khẩu.", 403);
    }

    // Chỉ ghi nếu mật khẩu vẫn là bản vừa xác minh, kể cả lần đặt đầu tiên từ Google.
    const passwordHash = await hash(newPassword, 12);
    const updated = await prisma.user.updateMany({
      where: { id: user.id, status: "ACTIVE", passwordHash: account.passwordHash }, data: { passwordHash },
    });
    if (!updated.count) return failure("Tài khoản vừa thay đổi. Hãy tải lại trang và thử lại.", 409);
    return Response.json({ message: account.passwordHash ? "Đã đổi mật khẩu." : "Đã đặt mật khẩu. Bạn có thể đăng nhập bằng email hoặc Google." });
  } catch {
    return failure("Chưa thể lưu mật khẩu. Vui lòng thử lại.", 500);
  }
}
