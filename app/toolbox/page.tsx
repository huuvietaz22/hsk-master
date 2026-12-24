import Link from "next/link";
import { BookOpenText, Boxes, Gauge, Languages, NotebookPen, Settings2 } from "lucide-react";
import { ChineseReference } from "@/components/chinese/ChineseReference";
import { MistakeBook } from "@/components/chinese/MistakeBook";
import { PinyinTable } from "@/components/chinese/PinyinTable";
import { ToolboxSettings } from "@/components/chinese/ToolboxSettings";
import { WordPractice } from "@/components/chinese/WordPractice";
import { optionalUserId } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { contentJsonSchema } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata = { title: "Kho tra cứu" };
const tabs = [
  { id: "words", label: "Từ điển", icon: BookOpenText },
  { id: "pinyin", label: "Bảng Pinyin", icon: Languages },
  { id: "radicals", label: "Bộ thủ", icon: Boxes },
  { id: "classifiers", label: "Lượng từ", icon: Gauge },
  { id: "mistakes", label: "Sổ lỗi sai", icon: NotebookPen },
  { id: "settings", label: "Cài đặt và sao lưu", icon: Settings2 },
] as const;

function LoginPrompt({ returnTo, reason }: { returnTo: string; reason: string }) {
  return (
    <section className="panel space-y-4 p-8 text-center">
      <p className="text-sm text-muted-foreground">Đăng nhập để {reason}.</p>
      <Link href={{ pathname: "/login", query: { callbackUrl: returnTo } }} className="action">Đăng nhập</Link>
    </section>
  );
}

async function Dictionary({ review }: { review: boolean }) {
  const userId = review ? await optionalUserId() : null;
  if (review && !userId) return <LoginPrompt returnTo="/toolbox?srs=1" reason="ôn lại các từ đã lưu vào SRS" />;
  const words = await prisma.vocabulary.findMany({
    where: userId ? { srsCards: { some: { userId, due: { lte: new Date() } } } } : undefined,
    orderBy: { id: "asc" }, take: 24,
    select: { hanzi: true, pinyin: true, toneNumbers: true },
  });
  return <WordPractice words={words} review={review} />;
}

async function Mistakes() {
  const userId = await optionalUserId();
  if (!userId) return <LoginPrompt returnTo="/toolbox?tab=mistakes" reason="xem và quản lý sổ lỗi sai của bạn" />;
  const rows = await prisma.mistakeNote.findMany({
    where: { userId }, omit: { userId: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  const notes = rows.map(({ createdAt, contentJson, ...note }) => {
    let content = null;
    try { content = contentJsonSchema.parse(JSON.parse(contentJson)); } catch { /* Vẫn hiển thị ghi chú cũ. */ }
    return { ...note, date: createdAt.toLocaleDateString("vi-VN"), content };
  });
  return <MistakeBook notes={notes} />;
}

export default async function ToolboxPage({ searchParams }: PageProps<"/toolbox">) {
  const { tab, srs } = await searchParams;
  const selected = tabs.find((item) => item.id === tab)?.id ?? "words";
  return (
    <div className="space-y-6">
      <h1 className="page-title">Kho tra cứu</h1>
      <nav aria-label="Công cụ học tập" className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <Link href={id === "words" ? "/toolbox" : `/toolbox?tab=${id}`} key={id} aria-current={selected === id ? "page" : undefined}
            className={cn("flex min-h-10 items-center gap-2 rounded-xl border px-3 text-[13px] font-medium transition-colors sm:text-sm",
              selected === id ? "border-brand/40 bg-primary-soft text-brand" : "bg-card hover:border-brand/40")}>
            <Icon size={16} />{label}
          </Link>
        ))}
      </nav>
      {selected === "words" && <Dictionary review={srs === "1"} />}
      {selected === "pinyin" && <PinyinTable />}
      {(selected === "radicals" || selected === "classifiers") && <ChineseReference key={selected} kind={selected} />}
      {selected === "mistakes" && <Mistakes />}
      {selected === "settings" && (await optionalUserId() ? <ToolboxSettings /> : (
        <LoginPrompt returnTo="/toolbox?tab=settings" reason="đồng bộ cài đặt và sao lưu tiến độ" />
      ))}
    </div>
  );
}
