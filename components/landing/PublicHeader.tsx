"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { AcademyLogo } from "@/components/layout/AcademyLogo";
import { ThemeButton } from "@/components/layout/ThemeProvider";

const sections = [
  { href: "/#tinh-nang", label: "Tính năng" },
  { href: "/#lo-trinh", label: "Lộ trình HSK" },
  { href: "/#hoc-thu", label: "Học thử" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-xl">
      <a href="#noi-dung" className="sr-only rounded-xl bg-card p-3 focus:not-sr-only focus:fixed">Đến nội dung</a>
      <div className="landing-container flex h-[4.5rem] items-center justify-between gap-2">
        <Link href="/" aria-label="HSK Master · Trang chủ" className="flex items-center rounded-xl"><AcademyLogo responsive /></Link>
        <nav aria-label="Giới thiệu" className="hidden items-center gap-7 text-sm font-medium text-muted-foreground lg:flex">
          {sections.map(({ href, label }) => <Link key={href} href={href} className="py-3 transition-colors hover:text-brand">{label}</Link>)}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <div className="hidden sm:block"><ThemeButton compact /></div>
          <Link href="/login" className="hidden rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted sm:inline-flex">Đăng nhập</Link>
          <Link href="/register" className="action min-h-10 px-3 text-xs sm:px-4 sm:text-sm">Bắt đầu miễn phí</Link>
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger aria-label={open ? "Đóng trình đơn" : "Mở trình đơn"} className="icon-button lg:hidden">
              {open ? <X size={21} /> : <Menu size={21} />}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner align="end" sideOffset={12} collisionPadding={12} className="z-50">
                <Popover.Popup className="panel w-64 max-w-[calc(100vw-2rem)] space-y-1 p-2 shadow-lg">
                  <Popover.Title className="sr-only">Điều hướng</Popover.Title>
                  <nav className="flex flex-col text-sm font-medium" aria-label="Giới thiệu trên thiết bị di động">
                    {sections.map(({ href, label }) => <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 hover:bg-muted">{label}</Link>)}
                    <Link href="/login" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-brand hover:bg-muted sm:hidden">Đăng nhập</Link>
                  </nav>
                  <div className="border-t pt-1 sm:hidden"><ThemeButton compact={false} /></div>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
    </header>
  );
}
