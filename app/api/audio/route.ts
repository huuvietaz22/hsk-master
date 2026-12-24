import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, rename, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { promisify } from "node:util";
import { sectionsJsonSchema, type Voice } from "@/lib/types";
import { prisma } from "@/lib/prisma";
import { resolveAudioUrl } from "@/lib/audio-url";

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

function unavailable() {
  return Response.json({ error: "Chưa có tệp âm thanh. Hãy dùng giọng đọc của trình duyệt." }, {
    status: 503, headers: { "Cache-Control": "no-store" },
  });
}

async function cdnRedirect(file: string) {
  // Chỉ dò tệp bên dưới /audio/ của CDN cấu hình sẵn. Không fetch URL do người gọi cung cấp.
  if (!file.startsWith("/audio/") || !/\.mp3(?:[?#]|$)/i.test(file)) return null;
  const url = resolveAudioUrl(file);
  if (url === file) return null;
  try {
    const result = await fetch(url, {
      method: "HEAD", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(2500),
    });
    if (result.ok && !result.headers.get("content-type")?.startsWith("text/")) {
      return Response.redirect(url, 307);
    }
  } catch { /* CDN mất kết nối: dùng cache cục bộ khi có thể, nếu không thì báo 503. */ }
  return null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const serverless = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
  let asset = params.get("path");
  if (asset && (!asset.startsWith("/audio/") || !/\.mp3$/i.test(asset) || /[?#\\\0]/.test(asset))) {
    return Response.json({ error: "Đường dẫn âm thanh không hợp lệ." }, { status: 400 });
  }
  let text = params.get("text")?.trim();
  let voice = params.get("voice") ?? "female";
  const slug = params.get("exam");
  if (slug) {
    try {
      const exam = await prisma.mockExam.findUnique({ where: { slug }, select: { sectionsJson: true } });
      const item = exam && sectionsJsonSchema.parse(JSON.parse(exam.sectionsJson)).listening
        .find((q) => q.id === params.get("questionId"));
      if (!item) return Response.json({ error: "Không tìm thấy câu nghe." }, { status: 404 });
      text = item.transcriptZh;
      voice = item.voice;
      asset = item.audioUrl.startsWith("/audio/") ? item.audioUrl : null;
    } catch {
      return unavailable();
    }
  }
  if (asset) {
    const redirect = await cdnRedirect(asset);
    if (redirect) return redirect;
    if (!text) return unavailable();
  }
  if (!text || text.length > 2_000 || text.includes("\0") || (voice !== "female" && voice !== "male")) {
    return Response.json({ error: "Văn bản hoặc giọng đọc không hợp lệ." }, { status: 400 });
  }

  const hash = createHash("sha256").update(`${text}:${voice}`).digest("hex");
  if (process.env.NEXT_PUBLIC_AUDIO_CDN_URL?.trim()) {
    // Các từ trong kho có đường dẫn tĩnh, khác với tên băm của cache theo yêu cầu.
    if (!asset && !slug && voice === "female" && text.length <= 100 && /\p{Script=Han}/u.test(text)) {
      const word = await prisma.vocabulary.findUnique({ where: { hanzi: text }, select: { audioUrl: true } }).catch(() => null);
      if (word?.audioUrl) {
        const redirect = await cdnRedirect(word.audioUrl);
        if (redirect) return redirect;
      }
    }
    const redirect = await cdnRedirect(`/audio/cache/${hash}.mp3`);
    if (redirect) return redirect;
  }
  // Vercel không cung cấp edge-tts hay cho phép ghi vào public/.
  if (serverless) return unavailable();

  const file = path.join(cacheDir, `${hash}.mp3`);
  try {
    let ready = pending.get(hash);
    if (!ready) {
      ready = ensureAudio(file, text, voice).finally(() => pending.delete(hash));
      pending.set(hash, ready);
    }
    await ready;
    // Trình duyệt chỉ cho tua MP3 nếu máy chủ hỗ trợ đọc từng khoảng byte.
    const { size } = await stat(file);
    const range = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/i);
    const headers = new Headers({ "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" });
    let start = 0;
    let end = size - 1;
    if (range) {
      start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
      if (start > end || start >= size) {
        headers.set("Content-Range", `bytes */${size}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
    return new Response(stream, { status: range ? 206 : 200, headers });
  } catch {
    return unavailable();
  }
}
