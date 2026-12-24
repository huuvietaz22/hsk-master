import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requirePageUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { officeCategories } from "@/lib/office";
import { dialogueJsonSchema, keyPhrasesJsonSchema } from "@/lib/types";
import { OfficeTabs } from "@/components/chinese/OfficeTabs";

export const metadata = { title: "Hội thoại văn phòng" };

export default async function ScenarioPage({ params }: PageProps<"/office/[slug]">) {
  const { slug } = await params;
  await requirePageUser(`/office/${encodeURIComponent(slug)}`);
  const scenario = await prisma.officeScenario.findUnique({
    where: { slug }, select: { title: true, category: true, level: true, dialogueJson: true, keyPhrasesJson: true },
  });
  if (!scenario) notFound();
  const lines = dialogueJsonSchema.parse(JSON.parse(scenario.dialogueJson));
  const phrases = keyPhrasesJsonSchema.parse(JSON.parse(scenario.keyPhrasesJson));
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-3">
        <Link href="/office" className="study-link"><ChevronLeft size={16} /> Văn phòng</Link>
        <h1 className="page-title">{scenario.title}</h1>
        <p className="text-sm text-muted-foreground">{officeCategories[scenario.category]} · HSK {scenario.level} · {lines.length} lượt thoại</p>
      </header>
      <OfficeTabs key={slug} slug={slug} lines={lines} phrases={phrases} />
    </div>
  );
}
