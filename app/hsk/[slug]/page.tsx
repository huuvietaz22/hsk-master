import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { optionalUserId } from "@/lib/auth-guard";
import { getHskUnit } from "@/lib/hsk";
import { UnitTabs } from "@/components/chinese/UnitTabs";

export const metadata = { title: "Bài học HSK" };

export default async function UnitPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const userId = await optionalUserId();
  const unit = await getHskUnit(slug, userId);
  if (!unit) notFound();
  return (
    <>
      <Link href={`/hsk?level=${unit.hskLevel}`} className="study-link mb-4"><ChevronLeft size={16} /> HSK {unit.hskLevel}</Link>
      <header className="mb-6">
        <h1 className="page-title">Bài {unit.orderIndex}: {unit.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{unit.topic} · {unit.vocabulary.length} từ vựng</p>
      </header>
      <UnitTabs key={slug} unit={unit} />
    </>
  );
}
