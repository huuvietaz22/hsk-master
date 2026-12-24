import { prisma } from "@/lib/prisma";
import type { SearchResult } from "@/lib/study";

// Tìm không phân biệt dấu tiếng Việt hay dấu thanh Pinyin, không phụ thuộc collation của DB.
function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("đ", "d").replace(/[\s'’\-]+/g, "");
}

export async function GET(request: Request) {
  const query = normalize(new URL(request.url).searchParams.get("q")?.trim() ?? "");
  if (query.length > 100) return Response.json({ error: "Từ khóa quá dài." }, { status: 400 });
  try {
    const [words, units, scenarios] = await Promise.all([
      prisma.vocabulary.findMany({
        select: { hanzi: true, pinyin: true, toneNumbers: true, meaningVi: true, hanViet: true },
      }),
      prisma.unit.findMany({ select: { slug: true, title: true, topic: true, hskLevel: true, orderIndex: true } }),
      prisma.officeScenario.findMany({ select: { slug: true, title: true, category: true } }),
    ]);

    function matches<T>(rows: T[], fields: (row: T) => string[]) {
      if (!query) return rows.slice(0, 2);
      return rows.map((row) => {
        const keys = fields(row).map(normalize);
        const rank = keys.includes(query) ? 0 : keys.some((k) => k.startsWith(query)) ? 1
          : keys.some((k) => k.includes(query)) ? 2 : 3;
        return { row, rank };
      }).filter((item) => item.rank < 3).sort((a, b) => a.rank - b.rank)
        .slice(0, 6).map((item) => item.row);
    }

    const results: SearchResult[] = [
      ...matches(words, (w) => [w.hanzi, w.pinyin, w.toneNumbers, w.hanViet, w.meaningVi])
        .map((w) => ({ kind: "vocab" as const, title: w.hanzi, hanzi: w.hanzi, subtitle: `${w.pinyin} · ${w.meaningVi}` })),
      ...matches(units, (u) => [u.title, u.topic, u.slug, `Bài ${u.orderIndex}`]).map((u) => ({
        kind: "unit" as const, title: u.title, subtitle: `HSK ${u.hskLevel} · Bài ${u.orderIndex}`,
        href: `/hsk/${encodeURIComponent(u.slug)}`,
      })),
      ...matches(scenarios, (s) => [s.title, s.category, s.slug, "Văn phòng"]).map((s) => ({
        kind: "office" as const, title: s.title, subtitle: "Hội thoại văn phòng",
        href: `/office/${encodeURIComponent(s.slug)}`,
      })),
    ];
    return Response.json({ results });
  } catch {
    return Response.json({ error: "Không thể tìm kiếm lúc này." }, { status: 500 });
  }
}
