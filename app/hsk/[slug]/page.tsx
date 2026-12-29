import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { optionalUserId } from "@/lib/auth-guard";
import { getHskUnit } from "@/lib/hsk";
import { UnitTabs } from "@/components/chinese/UnitTabs";
import { FocusSpace } from "@/components/chinese/FocusSpace";
import { ProgressFill } from "@/components/motion/ProgressFill";

export const metadata = { title: "Bài học HSK" };

export default async function UnitPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const userId = await optionalUserId();
  const unit = await getHskUnit(slug, userId);
  if (!unit) notFound();
  const total = unit.vocabulary.length;
  const mastered = unit.vocabulary.filter((word) => word.mastered).length;
  return (
    <FocusSpace title={`Bài ${unit.orderIndex}: ${unit.title}`} backLink={
      <Link href={`/hsk?level=${unit.hskLevel}`} className="study-link min-h-11"><ChevronLeft size={16} /> HSK {unit.hskLevel}</Link>
    }>
      <div className="study-context space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>{unit.topic}</p>
          <p className="font-medium tabular-nums">{userId && total ? `Đã thuộc ${mastered}/${total} từ` : `${total} từ vựng`}</p>
        </div>
        {userId && total > 0 && <div className="h-2 overflow-hidden rounded-full bg-track" aria-hidden>
          <ProgressFill percent={100 * mastered / total} />
        </div>}
      </div>
      <UnitTabs key={slug} unit={unit} />
    </FocusSpace>
  );
}
