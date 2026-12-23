import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface LessonListProps {
  title: string;
  selected: string;
  items: { title: string; subtitle: string; slug: string; href: string }[];
}

export function LessonList({ title, selected, items }: LessonListProps) {
  return (
    <nav className="panel self-start p-3" aria-label={title}>
      <h2 className="px-3 py-2 text-xs font-medium text-muted-foreground">{title}</h2>
      {items.map((item) => (
        <Link key={item.slug} href={item.href} scroll={false} aria-current={selected === item.slug ? "page" : undefined}
          className={cn("flex items-center justify-between gap-2 rounded-xl px-3 py-3.5 text-sm transition-colors",
            selected === item.slug ? "bg-primary-soft text-brand" : "hover:bg-muted")}>
          <span className="flex flex-col gap-1.5"><span className="text-xs">{item.subtitle}</span><strong className="leading-relaxed font-medium">{item.title}</strong></span>
          <ChevronRight size={16} className="shrink-0" />
        </Link>
      ))}
    </nav>
  );
}
