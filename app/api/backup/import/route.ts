import { requireUser } from "@/lib/auth-guard";
import { BackupConflict, InvalidBackup, restoreProgress } from "@/lib/backup";
import { prisma } from "@/lib/prisma";
import { withoutBackupOwners } from "@/lib/backup-schema";

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  // Biểu mẫu multipart có thể được gửi từ một trang khác.
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  // Next.js có thể chuẩn hóa 127.0.0.1 thành localhost trong request.url.
  const host = request.headers.get("host") ?? url.host;
  if ((origin && origin !== `${url.protocol}//${host}`) || request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Chỉ khôi phục từ ứng dụng đang mở." }, { status: 403 });
  }
  const type = request.headers.get("content-type") ?? "";
  let data: unknown;
  try {
    if (type.startsWith("multipart/form-data")) {
      const file = (await request.formData()).get("file");
      if (!(file instanceof File)) return Response.json({ error: "Chọn một tệp sao lưu JSON." }, { status: 400 });
      data = JSON.parse(await file.text());
    } else if (type.startsWith("application/json")) {
      data = await request.json();
    } else {
      return Response.json({ error: "Chỉ nhận tệp hoặc dữ liệu JSON." }, { status: 415 });
    }
  } catch {
    return Response.json({ error: "Không đọc được tệp JSON. Chưa thay đổi dữ liệu." }, { status: 400 });
  }
  try {
    const summary = await restoreProgress(prisma, withoutBackupOwners(data), user.id);
    return Response.json({ restored: true, summary }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof InvalidBackup) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof BackupConflict) return Response.json({ error: error.message }, { status: 409 });
    return Response.json({ error: "Khôi phục không thành công. Mọi thay đổi đã được hoàn tác." }, { status: 500 });
  }
}
