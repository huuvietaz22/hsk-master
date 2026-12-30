"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { ArrowLeft, BookOpenText, LayoutGrid, Users } from "lucide-react";

const tabs = [
  { segment: null, href: "/admin", label: "Tổng quan", icon: LayoutGrid },
  { segment: "users", href: "/admin/users", label: "Người dùng", icon: Users },
  { segment: "content", href: "/admin/content", label: "Nội dung CMS", icon: BookOpenText },
];

export function AdminNav() {
  const current = useSelectedLayoutSegment();
  return (
    <nav aria-label="Quản trị" className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div className="panel flex w-full items-stretch p-1 sm:w-auto">
        {tabs.map(({ segment, href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={current === segment ? "page" : undefined}
            className="flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-center text-xs font-medium text-muted-foreground transition-colors hover:bg-muted aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-sm">
            <Icon aria-hidden size={16} />{label}
          </Link>
        ))}
      </div>
      <Link href="/" className="study-link min-h-11"><ArrowLeft aria-hidden size={16} /> Về trang học</Link>
    </nav>
  );
}
