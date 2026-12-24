import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  return ["/", "/hsk", "/toolbox", "/leaderboard", "/login", "/register"].map((path) => ({
    url: new URL(path, origin).href,
  }));
}
