import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { promisify } from "node:util";
import type { Voice } from "@/lib/types";

const run = promisify(execFile);
const voices: Record<Voice, string> = {
  female: "zh-CN-XiaoxiaoNeural",
  male: "zh-CN-YunxiNeural",
};
const cacheDir = path.join(process.cwd(), "public", "audio", "cache");
const pending = new Map<string, Promise<void>>();

async function ensureAudio(file: string, text: string, voice: Voice) {
  const cached = await stat(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (cached?.isFile() && cached.size > 0) return;

  await mkdir(cacheDir, { recursive: true });
  // Không để yêu cầu đồng thời đọc phải tệp đang ghi dở hoặc rỗng sau khi CLI lỗi.
  const outPath = path.join(cacheDir, `${randomUUID()}.tmp.mp3`);
  try {
    await run("edge-tts", ["--text", text, "--voice", voices[voice], "--write-media", outPath], {
      timeout: 20_000,
      windowsHide: true,
    });
    if ((await stat(outPath)).size === 0) throw new Error("Tệp âm thanh trống.");
    await rename(outPath, file);
  } catch (error) {
    await unlink(outPath).catch(() => {});
    throw error;
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const text = params.get("text")?.trim();
  const voice = params.get("voice") ?? "female";
  if (!text || text.length > 2_000 || text.includes("\0") || (voice !== "female" && voice !== "male")) {
    return Response.json({ error: "Văn bản hoặc giọng đọc không hợp lệ." }, { status: 400 });
  }

  const hash = createHash("sha256").update(`${text}:${voice}`).digest("hex");
  const file = path.join(cacheDir, `${hash}.mp3`);
  try {
    let ready = pending.get(hash);
    if (!ready) {
      ready = ensureAudio(file, text, voice).finally(() => pending.delete(hash));
      pending.set(hash, ready);
    }
    await ready;
    const stream = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
    return new Response(stream, { headers: { "Content-Type": "audio/mpeg" } });
  } catch {
    return Response.json({ error: "Không có âm thanh." }, {
      status: 404, headers: { "Cache-Control": "no-store" },
    });
  }
}
