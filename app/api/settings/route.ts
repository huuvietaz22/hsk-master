import { connection } from "next/server";
import { preferencesSchema } from "@/lib/preferences";
import { prisma } from "@/lib/prisma";
import { getStudyStreak } from "@/lib/study-log";

export async function GET() {
  await connection();
  try {
    const [settings, streak] = await Promise.all([
      prisma.userSettings.findUnique({ where: { id: 1 }, select: {
        theme: true, showPinyin: true, showToneColors: true, showTranslation: true,
        dailyGoalMinutes: true, targetHskLevel: true,
      } }),
      getStudyStreak(),
    ]);
    return Response.json({ settings, streak }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không thể đọc cài đặt học tập." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const patch = preferencesSchema.partial().safeParse(await request.json().catch(() => null));
  if (!patch.success || Object.keys(patch.data).length === 0) {
    return Response.json({ error: "Cài đặt không hợp lệ." }, { status: 400 });
  }
  try {
    await prisma.userSettings.upsert({
      where: { id: 1 }, create: { id: 1, ...patch.data }, update: patch.data,
    });
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Không thể lưu cài đặt học tập." }, { status: 500 });
  }
}
