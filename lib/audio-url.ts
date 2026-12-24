export function resolveAudioUrl(path: string): string;
export function resolveAudioUrl(path?: string | null): string | null | undefined;
export function resolveAudioUrl(path?: string | null) {
  if (!path?.startsWith("/audio/")) return path;
  const base = process.env.NEXT_PUBLIC_AUDIO_CDN_URL?.trim().replace(/\/+$/, "");
  if (!base || !/^https?:\/\//i.test(base)) return path;
  try {
    const url = new URL(base);
    if (url.username || url.password || url.search || url.hash) return path;
    const [file] = path.split(/[?#]/, 1);
    const clean = file.replace(/\/{2,}/g, "/");
    const decoded = decodeURIComponent(clean);
    if (decoded.includes("\\") || decoded.split("/").some((part) => part === ".." || part === ".")) return path;
    return base + clean + path.slice(file.length);
  } catch {
    return path;
  }
}
