import { optionalUserId, requireUser } from "@/lib/auth-guard";
import { preferencesSchema } from "@/lib/preferences";
import { prisma } from "@/lib/prisma";
import { getStudyStreak } from "@/lib/study-log";

export async function GET() {
  const userId = await optionalUserId();
  if (!userId) return Response.json({ settings: null, streak: 0 }, { headers: { "Cache-Control": "private, no-store" } });
  try {
    const [settings, streak] = await Promise.all([
      prisma.userSettings.findUnique({ where: { userId }, select: {
        theme: true, showPinyin: true, showToneColors: true, showTranslation: true,
        dailyGoalMinutes: true, targetHskLevel: true,
      } }),
      getStudyStreak(userId),
    ]);
    return Response.json({ settings, streak }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không thể đọc cài đặt học tập." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  const userId = user.id;
  const patch = preferencesSchema.partial().safeParse(await request.json().catch(() => null));
  if (!patch.success || Object.keys(patch.data).length === 0) {
    return Response.json({ error: "Cài đặt không hợp lệ." }, { status: 400 });
  }
  try {
    await prisma.userSettings.upsert({
      where: { userId }, create: { userId, ...patch.data }, update: patch.data,
    });
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Không thể lưu cài đặt học tập." }, { status: 500 });
  }
}
