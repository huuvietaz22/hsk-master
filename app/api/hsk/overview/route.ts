import { connection } from "next/server";
import { getHskOverview } from "@/lib/hsk";

export async function GET() {
  await connection();
  try {
    return Response.json(await getHskOverview(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Không tải được lộ trình HSK. Vui lòng thử lại." }, { status: 500 });
  }
}
