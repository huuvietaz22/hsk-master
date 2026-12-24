"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useSession } from "next-auth/react";
import { MotionConfig, motion } from "framer-motion";
import { Flame, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LookupProvider } from "@/components/chinese/LookupProvider";
import { PublicHeader } from "@/components/landing/PublicHeader";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AcademyLogo } from "./AcademyLogo";
import { AccountMenu } from "./AccountMenu";
import { CommandPalette } from "./CommandPalette";
import { RouterStatus } from "./RouterStatus";
import { ThemeButton, useTheme } from "./ThemeProvider";
import { adminLink, navigation, profileLink } from "./navigation";

const sections = [...navigation, profileLink, adminLink];

function useCurrentSection() {
  const segment = useSelectedLayoutSegment();
  return sections.find((item) => item.href === `/${segment ?? ""}`) ?? navigation[0];
}

function NavItems({ compact, mobile = false }: { compact: boolean; mobile?: boolean }) {
  const active = useCurrentSection().href;
  return navigation.map(({ href, label, short, icon: Icon }) => {
    const selected = href === active;
    const link = (
      <Link key={href} href={href} aria-label={label} aria-current={selected ? "page" : undefined}
        className={cn("relative isolate flex min-w-0 items-center rounded-full font-medium transition-colors",
          mobile ? "min-h-14 flex-col justify-center gap-1 py-1 text-center text-[10px] leading-snug min-[410px]:text-[11px]" : "h-11 gap-3 text-sm",
          !mobile && (compact ? "justify-center" : "px-4"),
          selected ? "font-semibold text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
        {selected && <motion.span aria-hidden="true" layoutId={mobile ? "bottom-active" : "sidebar-active"}
          transition={{ duration: 0.2, ease: "easeOut" }} className={cn("absolute -z-10 rounded-full bg-primary-soft", mobile ? "inset-x-1 top-0.5 h-7" : "inset-0")} />}
        <Icon size={19} aria-hidden="true" />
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

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { data } = useSession();
  const authPage = path === "/login" || path === "/register";
  if (authPage || (path === "/" && data?.user.status !== "ACTIVE")) {
    return <div className={authPage ? "public-auth" : undefined}><PublicHeader />{children}</div>;
  }
  return <LookupProvider><StudyShell>{children}</StudyShell></LookupProvider>;
}

function StudyShell({ children }: { children: ReactNode }) {
  const [compact, setCompact] = useState(false);
  const { streak } = useTheme();
  const section = useCurrentSection();
  const toggleLabel = compact ? "Mở rộng thanh bên" : "Thu gọn thanh bên";
  return (
    <MotionConfig reducedMotion="user">
      <div data-compact={compact} className="app-shell min-h-dvh transition-[padding] duration-200">
        <a href="#noi-dung" className="sr-only z-50 rounded-xl bg-card p-3 focus:not-sr-only focus:fixed">Đến nội dung</a>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--shell-offset)] flex-col border-r bg-sidebar transition-[width] duration-200 md:flex">
          <div className={cn("flex shrink-0 items-center gap-2", compact ? "flex-col py-4" : "h-16 justify-between pl-4 pr-2")}>
            <Link href="/" aria-label="HSK Master" className="flex rounded-xl"><AcademyLogo compact={compact} /></Link>
            <Tooltip>
              <TooltipTrigger className="icon-button size-8" aria-label={toggleLabel} aria-expanded={!compact} onClick={() => setCompact(!compact)}>
                {compact ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </TooltipTrigger>
              <TooltipContent side="right">{toggleLabel}</TooltipContent>
            </Tooltip>
          </div>
          <nav aria-label="Điều hướng chính" className="flex-1 space-y-1.5 overflow-y-auto px-3 pt-5 pb-3">
            {!compact && <p className="mb-3 px-4 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">Học tập</p>}
            <NavItems compact={compact} />
          </nav>
          <div className={cn("flex flex-col gap-4 p-3 pb-5", compact && "items-center")}>
            {streak !== null && (
              <div title={`${streak} ngày học liên tiếp`} className={cn("flex items-center rounded-2xl bg-secondary-soft", compact ? "flex-col gap-1 p-2" : "gap-2.5 px-3 py-4")}>
                <Flame size={22} aria-hidden="true" className="shrink-0 fill-warning/20 text-warning" />
                <span className="font-mono text-lg font-semibold tabular-nums">{streak}</span>
                <span className={compact ? "sr-only" : "text-xs font-medium"}>ngày học liên tiếp</span>
              </div>
            )}
            <div className="flex justify-center"><RouterStatus compact={compact} /></div>
          </div>
        </aside>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-1.5 border-b bg-card/95 px-3 backdrop-blur-xl sm:gap-3 sm:px-5 lg:px-8">
          <Link href="/" aria-label="HSK Master" className="flex shrink-0 rounded-xl md:hidden"><AcademyLogo compact /></Link>
          <span aria-current="page" className="mr-auto min-w-0 truncate text-sm font-semibold leading-relaxed md:text-base">{section.label}</span>
          <CommandPalette />
          <ThemeButton compact />
          <div className="hidden h-6 border-l sm:block" />
          <div className="hidden min-w-0 max-w-60 md:block"><AccountMenu compact={false} /></div>
          <div className="md:hidden"><AccountMenu compact /></div>
        </header>
        <main id="noi-dung" className="mx-auto max-w-6xl px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:py-8 lg:px-8">
          {children}
        </main>
        <nav aria-label="Điều hướng di động" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t bg-card px-1 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] md:hidden">
          <NavItems compact mobile />
        </nav>
      </div>
    </MotionConfig>
  );
}
