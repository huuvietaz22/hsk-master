import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, BriefcaseBusiness, Handshake, Mail, MessageCircle, MessagesSquare, Presentation, Users, WandSparkles } from "lucide-react";
import { OfficePolisher } from "@/components/chinese/OfficePolisher";
import { requirePageUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { officeCategories } from "@/lib/office";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tiếng Trung văn phòng" };
const icons = { WeChat: MessageCircle, Email: Mail, Meeting: Presentation, Boss: BriefcaseBusiness, Colleague: Users, Negotiation: Handshake };

export default async function OfficePage({ searchParams }: PageProps<"/office">) {
  const { scenario, category, tab } = await searchParams;
  const slug = typeof scenario === "string" ? scenario : "";
  const polish = tab === "polish";
  const selected = typeof category === "string" && Object.hasOwn(officeCategories, category) ? category : "";
  const query = new URLSearchParams();
  if (slug) query.set("scenario", slug);
  if (selected) query.set("category", selected);
  if (polish) query.set("tab", "polish");
  await requirePageUser(query.size ? `/office?${query}` : "/office");
  if (slug) redirect(`/office/${encodeURIComponent(slug)}`);
  const items = polish ? [] : await prisma.officeScenario.findMany({
    orderBy: { id: "asc" }, select: { slug: true, title: true, level: true, category: true },
  });
  const visible = selected ? items.filter((s) => s.category === selected) : items;
  return (
    <div className="space-y-6">
      <h1 className="page-title">Tiếng Trung văn phòng</h1>
      <nav aria-label="Công cụ văn phòng" className="flex gap-3 border-b sm:gap-6">
        <Link href="/office" aria-current={!polish ? "page" : undefined} className="inline-flex items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-sm font-medium text-muted-foreground aria-[current]:border-primary aria-[current]:text-foreground"><MessagesSquare size={17} />Tình huống</Link>
        <Link href="/office?tab=polish" aria-current={polish ? "page" : undefined} className="inline-flex items-center gap-2 border-b-2 border-transparent px-1 pb-3 text-sm font-medium text-muted-foreground aria-[current]:border-primary aria-[current]:text-foreground"><WandSparkles size={17} />Office Polisher</Link>
      </nav>
      {polish ? <OfficePolisher /> : <>
        <nav aria-label="Danh mục hội thoại" className="flex flex-wrap gap-2">
          {Object.entries({ "": "Tất cả", ...officeCategories }).map(([value, label]) => (
            <Link key={value} href={value ? `/office?category=${value}` : "/office"} scroll={false}
              aria-current={selected === value ? "page" : undefined}
              className={cn("rounded-xl border px-3.5 py-2.5 text-[13px] font-medium transition-colors",
                value === selected ? "border-brand/40 bg-primary-soft text-brand" : "bg-card hover:border-brand/40")}>{label}</Link>
          ))}
        </nav>
        <section aria-label="Tình huống giao tiếp" className="grid gap-5 lg:grid-cols-2">
          {visible.map((item) => {
            const Icon = icons[item.category];
            return (
              <Link key={item.slug} className="panel group flex flex-col gap-5 p-5 transition-colors hover:border-brand/50 sm:p-6" href={`/office/${encodeURIComponent(item.slug)}`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-brand"><Icon size={22} /></span>
                  <span className="text-sm font-medium">{officeCategories[item.category]}</span>
                  <span className="ml-auto rounded-full bg-muted px-3 py-1 font-mono text-xs">HSK {item.level}</span>
                </div>
                <h2 className="text-xl leading-relaxed font-semibold tracking-tight">{item.title}</h2>
                <div className="mt-auto flex items-center justify-between border-t pt-4 text-sm text-muted-foreground">
                  Hội thoại và nhập vai AI <ArrowUpRight size={18} className="text-brand transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
          {!visible.length && <div className="panel col-span-full space-y-4 p-10 text-center">
            <p className="text-sm text-muted-foreground">Chưa có tình huống trong danh mục này.</p>
            <Link className="study-link" href="/office">Xem tất cả tình huống</Link>
          </div>}
        </section>
      </>}
    </div>
  );
}
