import { connection } from "next/server";
import { checkAiHealth } from "@/lib/ai";

export async function GET() {
  await connection();
  return Response.json(await checkAiHealth(), { headers: { "Cache-Control": "no-store" } });
}
