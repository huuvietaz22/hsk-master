"use client";

import { Suspense, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { MotionConfig, motion } from "framer-motion";
import { ChevronRight, Flame, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CommandPalette } from "./CommandPalette";
import { RouterStatus } from "./RouterStatus";
import { useTheme } from "./ThemeProvider";
import { navigation } from "./navigation";

function ThemeButton({ compact }: { compact: boolean }) {
  const { settings: { theme }, changeSettings } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Chế độ sáng" : "Chế độ tối";
  const Icon = dark ? Sun : Moon;
  return (
    <button type="button" title={label} aria-label={label} onClick={() => changeSettings({ theme: dark ? "light" : "dark" })}
      className={cn("icon-button", !compact && "h-11 w-full justify-start gap-3 px-3 text-sm font-medium")}>
      <Icon size={19} />{!compact && label}
    </button>
  );
}

function useCurrentSection() {
  const segment = useSelectedLayoutSegment();
  return navigation.find((item) => item.href === `/${segment ?? ""}`) ?? navigation[0];
}

function Breadcrumb() {
  const current = useCurrentSection();
  return <>
    {current.href !== "/" && <>
      <Link href="/" className="hidden text-muted-foreground hover:text-foreground lg:block">Tổng quan</Link>
      <ChevronRight className="hidden text-muted-foreground lg:block" size={15} />
    </>}
    <span aria-current="page" className="truncate py-0.5 leading-relaxed max-[390px]:text-xs">{current.label}</span>
  </>;
}

function NavItems({ compact, mobile = false }: { compact: boolean; mobile?: boolean }) {
  const active = useCurrentSection().href;
  return navigation.map(({ href, label, short, icon: Icon }) => {
    const selected = href === active;
    const link = (
      <Link key={href} href={href} aria-label={label} aria-current={selected ? "page" : undefined}
        className={cn("relative isolate flex items-center rounded-xl font-medium transition-colors",
          mobile ? "min-h-14 min-w-0 flex-col justify-center gap-1 py-1 text-center text-[10px] leading-snug min-[360px]:text-[11px]" : "h-11 gap-3 text-sm",
          !mobile && (compact ? "justify-center" : "px-3.5"),
          selected ? "text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
        {selected && <motion.span aria-hidden="true" layoutId={mobile ? "bottom-active" : "sidebar-active"}
          transition={{ duration: 0.22, ease: "easeOut" }} className={cn("absolute -z-10 bg-primary-soft", mobile ? "top-0 h-1 w-7 rounded-full bg-primary" : "inset-0 rounded-xl")} />}
        <Icon size={20} aria-hidden="true" />
        {mobile ? short : !compact && label}
      </Link>
    );
    return !mobile && compact ? (
      <Tooltip key={href}>
        <TooltipTrigger render={link} />
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    ) : link;
  });
}

function Seal() {
  return <span aria-hidden="true" lang="zh-CN" className="inline-grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary font-zh-serif text-[23px] leading-none font-bold text-primary-foreground">学</span>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false);
  const { streak } = useTheme();
  const toggleLabel = compact ? "Mở rộng thanh bên" : "Thu gọn thanh bên";
  const streakLabel = streak === null ? "Chuỗi ngày học" : `${streak} ngày học liên tiếp`;

  return (
    <MotionConfig reducedMotion="user">
      <div data-compact={compact} className="app-shell min-h-dvh transition-[padding] duration-200">
        <a href="#noi-dung" className="sr-only z-50 rounded-lg bg-card p-3 focus:not-sr-only focus:fixed">Đến nội dung</a>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--shell-offset)] flex-col border-r bg-sidebar transition-[width] duration-200 md:flex">
          <div className={cn("flex items-center gap-2.5 pt-6 pb-8", compact ? "flex-col gap-4 pb-4" : "px-5")}>
            <Link href="/" aria-label="HSK Master" className="flex items-center gap-2.5 whitespace-nowrap">
              <Seal />{!compact && <span className="text-lg font-bold tracking-tight">HSK Master</span>}
            </Link>
            <Tooltip>
              <TooltipTrigger className={cn("icon-button size-8", !compact && "ml-auto")} aria-label={toggleLabel} aria-expanded={!compact}
                onClick={() => setCompact(!compact)}>
                {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
              </TooltipTrigger>
              <TooltipContent side="right">{toggleLabel}</TooltipContent>
            </Tooltip>
          </div>
          <nav aria-label="Điều hướng chính" className={cn("flex-1 space-y-1.5 overflow-y-auto py-1", compact ? "px-2.5" : "px-4")}>
            <Suspense fallback={null}><NavItems compact={compact} /></Suspense>
          </nav>
          <div className={cn("flex flex-col gap-3 border-t py-5", compact ? "items-center px-2" : "px-4")}>
            <div title={streakLabel} className={cn("flex items-center rounded-xl bg-secondary-soft text-sm", compact ? "flex-col gap-1 p-2" : "gap-3 p-3.5")}>
              <Flame size={21} aria-hidden="true" className="shrink-0 fill-warning/15 text-warning" />
              <span className="font-mono font-medium tabular-nums">{streak ?? "–"}</span>
              <span className={compact ? "sr-only" : "-ml-1.5 text-[13px]"}>ngày học liên tiếp</span>
            </div>
            <ThemeButton compact={compact} />
          </div>
        </aside>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-background/85 px-3 backdrop-blur-md min-[390px]:gap-2 min-[390px]:px-4 sm:gap-4 md:px-6 lg:px-8">
          <nav aria-label="Vị trí hiện tại" className="mr-auto flex min-w-0 items-center gap-2 text-sm font-medium">
            <Link href="/" aria-label="HSK Master" className="md:hidden"><Seal /></Link>
            <Suspense fallback={null}><Breadcrumb /></Suspense>
          </nav>
          <CommandPalette />
          <RouterStatus />
          <div className="md:hidden"><ThemeButton compact /></div>
        </header>
        <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:py-8">
          {children}
        </main>
        <nav aria-label="Điều hướng di động" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card px-1 pb-[calc(.4rem+env(safe-area-inset-bottom))] md:hidden">
          <Suspense fallback={null}><NavItems compact mobile /></Suspense>
        </nav>
      </div>
    </MotionConfig>
  );
}
