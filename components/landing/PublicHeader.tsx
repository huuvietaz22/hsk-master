"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { AcademyLogo } from "@/components/layout/AcademyLogo";
import { ThemeButton } from "@/components/layout/ThemeProvider";
import { AmbientEffectToggle } from "@/components/motion/AmbientEffectToggle";

const sections = [
  { href: "/#tinh-nang", label: "Tính năng" },
  { href: "/#lo-trinh", label: "Lộ trình HSK" },
  { href: "/#hoc-thu", label: "Học thử" },
];

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="shell-bar">
      <a href="#noi-dung" className="skip-link">Đến nội dung</a>
      <div className="flex w-full items-center justify-between gap-1.5 sm:gap-3">
        <Link href="/" aria-label="HSK Master · Trang chủ" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl"><AcademyLogo responsive /></Link>
        <nav aria-label="Giới thiệu" className="hidden items-center gap-7 text-sm font-medium text-muted-foreground lg:flex">
          {sections.map(({ href, label }) => <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-xl hover:text-brand">{label}</Link>)}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <div className="hidden sm:flex sm:items-center sm:gap-1"><AmbientEffectToggle /><ThemeButton compact /></div>
          <Link href="/login" className="hidden min-h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-muted sm:inline-flex">Đăng nhập</Link>
          <Link href="/register" className="action btn-3d px-3 text-sm sm:px-4">Bắt đầu miễn phí</Link>
          <Popover.Root open={open} onOpenChange={setOpen}>
            <Popover.Trigger aria-label={open ? "Đóng trình đơn" : "Mở trình đơn"} className="icon-button lg:hidden">
              {open ? <X size={21} /> : <Menu size={21} />}
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner align="end" sideOffset={12} collisionPadding={16} className="z-40">
                <Popover.Popup className="panel shell-overlay max-h-[var(--available-height)] w-64 max-w-[calc(100vw-2rem)] origin-top-right space-y-1 overflow-y-auto p-2">
                  <Popover.Title className="sr-only">Điều hướng</Popover.Title>
                  <nav className="flex flex-col text-sm font-medium" aria-label="Giới thiệu trên thiết bị di động">
                    {sections.map(({ href, label }) => <Link key={href} href={href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 hover:bg-muted">{label}</Link>)}
                    <Link href="/login" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-brand hover:bg-muted sm:hidden">Đăng nhập</Link>
                  </nav>
                  <div className="border-t pt-1 sm:hidden">
                    <AmbientEffectToggle compact={false} />
                    <ThemeButton compact={false} />
                  </div>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
    </header>
  );
}
