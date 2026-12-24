import { notFound } from "next/navigation";
import { ExamRoom } from "@/components/chinese/ExamRoom";
import { requirePageUser } from "@/lib/auth-guard";
import { modeSchema } from "@/lib/exam";
import { getPaper } from "@/lib/exam-data";

export const metadata = { title: "Làm bài thi HSK" };

export default async function ExamPage({ params, searchParams }: PageProps<"/exam/[slug]">) {
  const { slug } = await params;
  const { mode: requestedMode } = await searchParams;
  const mode = modeSchema.safeParse(requestedMode ?? "full");
  const path = `/exam/${encodeURIComponent(slug)}`;
  const user = await requirePageUser(mode.success && requestedMode ? `${path}?mode=${mode.data}` : path);
  if (!mode.success) notFound();
  const paper = await getPaper(slug, mode.data);
  if (!paper?.questions.length) notFound();
  return <ExamRoom userId={user.id} paper={paper} />;
}
