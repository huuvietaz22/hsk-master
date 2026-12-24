import { connection } from "next/server";
import { googleCredentials } from "@/lib/auth-providers";

export async function GET() {
  await connection();
  const googleEnabled = Boolean(googleCredentials());
  return Response.json({ googleEnabled }, { headers: { "Cache-Control": "no-store" } });
}
