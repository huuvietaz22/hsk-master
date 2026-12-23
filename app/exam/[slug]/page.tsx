import { notFound } from "next/navigation";
import { ExamRoom } from "@/components/chinese/ExamRoom";
import { modeSchema } from "@/lib/exam";
import { getPaper } from "@/lib/exam-data";

export const metadata = { title: "Làm bài thi HSK" };

export default async function ExamPage({ params, searchParams }: PageProps<"/exam/[slug]">) {
  const { slug } = await params;
  const mode = modeSchema.safeParse((await searchParams).mode ?? "full");
  if (!mode.success) notFound();
  const paper = await getPaper(slug, mode.data);
  if (!paper?.questions.length) notFound();
  return <ExamRoom key={`${slug}:${mode.data}`} paper={paper} />;
}
