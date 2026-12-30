import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { getContentStats } from "@/lib/admin-stats";

type Inventory = Awaited<ReturnType<typeof getContentStats>>;
const columns = [
  ["vocabulary", "Từ vựng"], ["units", "Bài học"], ["mockExams", "Đề thi"], ["officeScenarios", "Văn phòng"],
] as const;

export const formatCount = new Intl.NumberFormat("vi-VN").format;

export function ContentSummary({ inventory, link = false }: { inventory: Inventory; link?: boolean }) {
  const { content, byLevel, unclassified } = inventory;
  const rows = byLevel.map((row) => ({ label: `HSK ${row.level}`, counts: row }));
  function row(label: string, counts: Inventory["content"]) {
    return (
      <tr key={label} className="border-t">
        <th scope="row" className="px-1.5 py-3 text-left font-medium sm:px-3">{label}</th>
        {columns.map(([key]) => <td key={key} className="px-1.5 py-3 font-mono tabular-nums sm:px-3">{formatCount(counts[key])}</td>)}
      </tr>
    );
  }
  return (
    <section className="panel overflow-hidden" aria-labelledby="inventory-title">
      <div className="flex flex-wrap items-center justify-between gap-2 p-5">
        <h2 id="inventory-title" className="section-title">Kho học liệu</h2>
        {link && <Link href="/admin/content" className="study-link">Nội dung CMS <ArrowUpRight aria-hidden size={16} /></Link>}
      </div>
      <div className="min-w-0">
        <table className="admin-table w-full table-fixed text-right text-xs tabular-nums wrap-anywhere sm:text-sm">
          <caption className="sr-only">Số lượng học liệu theo cấp độ</caption>
          <thead className="bg-muted text-xs text-muted-foreground">
            <tr><th scope="col" className="px-1.5 py-3 text-left font-medium sm:px-3">Cấp độ</th>
              {columns.map(([key, label]) => <th scope="col" className="px-1.5 py-3 font-medium sm:px-3" key={key}>{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, counts }) => row(label, counts))}
            {Object.values(unclassified).some(Boolean) && row("Khác", unclassified)}
          </tbody>
          <tfoot className="bg-primary-soft font-semibold text-heading-accent">{row("Tổng", content)}</tfoot>
        </table>
      </div>
      <p className="px-5 py-4 text-xs leading-relaxed text-muted-foreground">Từ vựng được tính một lần theo HSK 2.0. Nếu thiếu cấp độ, dùng HSK 3.0.</p>
    </section>
  );
}
