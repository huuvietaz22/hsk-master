import Link from "next/link";
import { BookOpenText, BriefcaseBusiness, ClipboardList, Languages } from "lucide-react";
import { requireAdminPage } from "@/lib/auth-guard";
import { contentType } from "@/lib/admin-content-schema";
import { ContentManager } from "./ContentManager";

export const metadata = { title: "Nội dung CMS" };
const tabs = [
  { type: "vocab", label: "Từ vựng", icon: Languages },
  { type: "units", label: "Bài học", icon: BookOpenText },
  { type: "exams", label: "Đề thi", icon: ClipboardList },
  { type: "office", label: "Văn phòng", icon: BriefcaseBusiness },
] as const;

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ type?: string | string[]; issue?: string | string[] }> }) {
  await requireAdminPage();
  const params = await searchParams;
  const type = contentType.catch("vocab").parse(params.type);
  const issue = params.issue === "missingAudio" || params.issue === "missingContent" ? params.issue : "all";
  return (
    <div className="space-y-5">
      <h1 className="page-title">Nội dung CMS</h1>
      <nav aria-label="Loại học liệu" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {tabs.map(({ type: key, label, icon: Icon }) => (
          <Link key={key} href={`/admin/content?type=${key}`} scroll={false} aria-current={type === key ? "page" : undefined}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border bg-card px-2 text-center text-sm font-medium transition-colors hover:border-brand aria-[current=page]:border-brand aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand">
            <Icon size={17} aria-hidden className="shrink-0" />{label}
          </Link>
        ))}
      </nav>
      <ContentManager key={`${type}-${issue}`} type={type} initialIssue={issue} />
    </div>
  );
}
