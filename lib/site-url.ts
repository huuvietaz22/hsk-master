/** Dùng domain chính, không lấy Host từ request hay đưa URL preview vào sitemap production. */
export function siteOrigin() {
  for (const value of [process.env.SITE_URL, process.env.AUTH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL]) {
    const domain = value?.trim();
    if (!domain) continue;
    const address = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
    if (!URL.canParse(address)) continue;
    const url = new URL(address);
    if (!url.username && !url.password) return url.origin;
  }
  return "http://localhost:3000";
}
