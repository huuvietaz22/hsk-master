import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { ExamCard } from "@/components/chinese/ExamCard";
import { requirePageUser } from "@/lib/auth-guard";
import { getExams } from "@/lib/exam-data";
import { levelSchema } from "@/lib/exam";
import { cn } from "@/lib/utils";

export const metadata = { title: "Phòng thi" };

export default async function ExamPage({ searchParams }: PageProps<"/exam">) {
  const level = levelSchema.safeParse((await searchParams).level).data;
  const user = await requirePageUser(level ? `/exam?level=${level}` : "/exam");
  const exams = await getExams(user.id, level);
  return (
    <div className="space-y-6">
      <header>
        <h1 className="page-title">Phòng thi HSK</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Làm trọn đề trong thời gian quy định hoặc luyện riêng từng kỹ năng.</p>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Chọn cấp HSK">
        {[undefined, 1, 2, 3, 4, 5, 6].map((value) => (
          <Link key={value ?? "all"} href={value ? `/exam?level=${value}` : "/exam"} scroll={false}
            aria-current={value === level ? "page" : undefined}
            className={cn("inline-flex min-h-10 items-center rounded-xl border px-3 text-[13px] font-medium transition-colors sm:px-5 sm:text-sm",
              value === level ? "border-brand/40 bg-primary-soft text-brand" : "bg-card hover:border-brand/40")}>
            {value ? `HSK ${value}` : "Tất cả"}
          </Link>
        ))}
      </nav>
      <section aria-label="Danh sách đề thi" className="grid gap-5 lg:grid-cols-2">
        {exams.map((exam) => <ExamCard key={exam.slug} exam={exam} />)}
        {!exams.length && <div className="panel col-span-full flex flex-col items-center gap-4 px-4 py-16 text-center">
          <ClipboardList size={32} className="text-muted-foreground" />
          <h2 className="section-title">Chưa có đề thi{level ? ` HSK ${level}` : ""}</h2>
          <Link className="study-link" href="/exam">Xem tất cả đề thi</Link>
        </div>}
      </section>
    </div>
  );
}
