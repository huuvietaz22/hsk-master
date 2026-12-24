import { getUserAiQuota } from "@/lib/ai-quota";
import { requireUser } from "@/lib/auth-guard";

export async function GET() {
  const user = await requireUser();
  if (user instanceof Response) return user;
  try {
    return Response.json(await getUserAiQuota(user.id), { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ error: "Chưa thể tải hạn mức AI. Vui lòng thử lại." }, { status: 500 });
  }
}
