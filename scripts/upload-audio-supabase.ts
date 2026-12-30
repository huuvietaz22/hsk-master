import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const batchSize = 10;
const audioRoot = path.resolve("public", "audio");
const skipExisting = process.argv.includes("--skip-existing");

function config() {
  // tsx không tự nạp các tệp môi trường của Next. Ưu tiên biến đã có trong shell.
  for (const file of [".env.local", ".env"]) {
    try { process.loadEnvFile?.(file); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error(`Không thể nạp ${file}.`);
    }
  }
  const base = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_AUDIO_BUCKET?.trim() || "audio";
  if (!base || !key) throw new Error("Cần SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY trên máy chạy upload.");
  if (!/^[a-zA-Z0-9_-]+$/.test(bucket)) throw new Error("Tên bucket chỉ dùng chữ, số, dấu - hoặc _.");
  const url = URL.canParse(base) ? new URL(base) : null;
  if (!url || url.username || url.password || url.search || url.hash || url.pathname !== "/" ||
    (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))) {
    throw new Error("SUPABASE_URL phải là địa chỉ HTTPS gốc của dự án Supabase.");
  }
  const storage = `${url.origin}/storage/v1/object`;
  // resolveAudioUrl luôn nối /audio/...; với bucket mặc định, chính tên bucket đã là /audio.
  const prefix = bucket === "audio" ? "" : "audio/";
  const cdn = `${storage}/public${prefix ? `/${bucket}` : ""}`;
  const headers = { Authorization: `Bearer ${key}`, apikey: key };
  return { storage, bucket, prefix, cdn, headers };
}

type Storage = ReturnType<typeof config>;

async function* mp3Files(dir: string): AsyncGenerator<string> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name.toLowerCase() !== "cache") yield* mp3Files(file);
    if (entry.isFile() && /\.mp3$/i.test(entry.name)) yield path.relative(audioRoot, file).split(path.sep).join("/");
  }
}

// Lấy tên tệp theo thư mục, tránh phải HEAD từng MP3 khi tiếp tục một lần nạp dở.
async function existingFiles(storage: Storage, folder: string) {
  const names = new Set<string>();
  const limit = 100;
  for (let offset = 0; ; offset += limit) {
    const response = await fetch(`${storage.storage}/list/${storage.bucket}`, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30_000),
      headers: { ...storage.headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: folder, limit, offset, sortBy: { column: "name", order: "asc" } }),
    });
    if (!response.ok) throw new Error(`Không liệt kê được bucket ${storage.bucket} (HTTP ${response.status}).`);
    const rows: unknown = await response.json();
    if (!Array.isArray(rows)) throw new Error("Supabase trả về danh sách không hợp lệ.");
    for (const item of rows) if (item && typeof item.name === "string" && item.id !== null) names.add(item.name);
    if (rows.length < limit) return names;
  }
}

async function upload(storage: Storage, relative: string) {
  const object = (storage.prefix + relative).split("/").map(encodeURIComponent).join("/");
  const bytes = await readFile(path.join(audioRoot, relative));
  if (!bytes.length) throw new Error("Tệp rỗng");
  const response = await fetch(`${storage.storage}/${storage.bucket}/${object}`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(90_000),
    headers: { ...storage.headers, "Content-Type": "audio/mpeg", "x-upsert": "true" },
    body: new Uint8Array(bytes),
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

async function main() {
  if (process.argv.slice(2).some((option) => option !== "--skip-existing")) {
    throw new Error("Cách dùng: npm run upload:audio [-- --skip-existing]");
  }
  const storage = config();
  const folders = new Map<string, Set<string>>();
  let uploaded = 0, skipped = 0, failed = 0;
  const pending: string[] = [];
  async function flush() {
    const batch = pending.splice(0);
    const results = await Promise.allSettled(batch.map((file) => upload(storage, file)));
    results.forEach((result, i) => {
      if (result.status === "fulfilled") uploaded++;
      else {
        failed++;
        const reason = result.reason instanceof Error && /^(HTTP \d{3}|Tệp rỗng)$/.test(result.reason.message)
          ? result.reason.message : "Lỗi đọc tệp hoặc kết nối";
        console.error(`${batch[i]}: ${reason}`);
      }
    });
    console.log(`Đã tải: ${uploaded} · Bỏ qua: ${skipped} · Lỗi: ${failed}`);
  }
  for await (const file of mp3Files(audioRoot)) {
    if (skipExisting) {
      const object = storage.prefix + file;
      const folder = object.slice(0, object.lastIndexOf("/") + 1);
      if (!folders.has(folder)) folders.set(folder, await existingFiles(storage, folder));
      if (folders.get(folder)?.has(path.posix.basename(file))) { skipped++; continue; }
    }
    pending.push(file);
    if (pending.length === batchSize) await flush();
  }
  if (pending.length) await flush();
  console.log(`Kết quả: ${uploaded} đã tải, ${skipped} đã có, ${failed} lỗi.`);
  if (!uploaded && !skipped && !failed) throw new Error("Không tìm thấy MP3 ngoài thư mục cache.");
  if (failed) {
    process.exitCode = 1;
    console.error("Chạy lại với --skip-existing để tiếp tục các tệp còn thiếu.");
  }
  console.log(`Đặt bucket ${storage.bucket} ở chế độ công khai cho các tệp học liệu, sau đó cấu hình và build lại:`);
  console.log(`NEXT_PUBLIC_AUDIO_CDN_URL=${storage.cdn}`);
}

main().catch((error: unknown) => {
  // Không ghi phản hồi thô, header hay thông tin xác thực vào log.
  const message = error instanceof Error && /^(Cần |Tên bucket |SUPABASE_URL |Không |Supabase |Cách dùng:)/.test(error.message)
    ? error.message : "Hãy kiểm tra thư mục MP3, kết nối và quyền truy cập bucket.";
  console.error("Không thể tải âm thanh:", message);
  process.exitCode = 1;
});
