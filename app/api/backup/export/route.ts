import { requireUser } from "@/lib/auth-guard";
import { exportProgress } from "@/lib/backup";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/study-log";

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  try {
    const backup = await exportProgress(prisma, user.id);
    const day = dateKey(new Date(backup.timestamp));
    return Response.json(backup, { headers: {
      "Content-Disposition": `attachment; filename="hsk-master-backup-${day}.json"`,
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return Response.json({ error: "Không thể tạo bản sao lưu đầy đủ. Hãy kiểm tra dữ liệu học tập và thử lại." }, { status: 500 });
  }
}
