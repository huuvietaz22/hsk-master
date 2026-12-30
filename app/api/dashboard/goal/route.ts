import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { dashboardGoal, goalCookie } from "@/app/dashboard/goals";

const headers = { "Cache-Control": "private, no-store" };

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof Response) return user;
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Yêu cầu khác nguồn bị từ chối." }, { status: 403, headers });
  }
  const parsed = dashboardGoal.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Chọn HSK 1–6 và nhập từ 1 đến 200 từ mỗi ngày." }, { status: 400, headers });
  }
  const { targetHskLevel, dailyWords } = parsed.data;
  const userId = user.id;
  try {
    await prisma.userSettings.upsert({
      where: { userId }, create: { userId, targetHskLevel }, update: { targetHskLevel }, select: { targetHskLevel: true },
    });
    const response = NextResponse.json({ targetHskLevel, dailyWords }, { headers });
    response.cookies.set(goalCookie(userId), String(dailyWords), {
      path: "/", sameSite: "lax", httpOnly: true, secure: new URL(request.url).protocol === "https:", maxAge: 365 * 86400,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Chưa lưu được mục tiêu. Hãy thử lại." }, { status: 500, headers });
  }
}
