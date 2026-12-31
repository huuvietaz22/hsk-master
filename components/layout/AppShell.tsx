"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useSession } from "next-auth/react";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowRight, Flame, MessagesSquare, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { LookupProvider } from "@/components/chinese/LookupProvider";
import { PublicHeader } from "@/components/landing/PublicHeader";
import { useMotionReduced } from "@/components/motion/MotionProvider";
import { AmbientEffectToggle } from "@/components/motion/AmbientEffectToggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AcademyLogo } from "./AcademyLogo";
import { AccountMenu } from "./AccountMenu";
import { CommandPalette } from "./CommandPalette";
import { RouterStatus } from "./RouterStatus";
import { ThemeButton, useTheme } from "./ThemeProvider";
import { adminLink, navigation, profileLink } from "./navigation";

const sections = [...navigation, profileLink, adminLink];
// Điện thoại vào phỏng vấn từ mục Văn phòng, giữ sáu vị trí điều hướng.
const mobileNavigation = navigation.filter((item) => item.href !== "/interview");
const tabletQuery = "(min-width: 48rem) and (width < 64rem)";
function subscribeTablet(notify: () => void) {
  const media = window.matchMedia(tabletQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function NavItems({ active, compact, mobile = false }: { active: string; compact: boolean; mobile?: boolean }) {
  const reduced = useMotionReduced();
  return (
    <LayoutGroup id={mobile ? "mobile-nav" : "sidebar-nav"}>
      {(mobile ? mobileNavigation : navigation).map(({ href, label, short, icon: Icon }) => {
        const selected = active === href || (mobile && href === "/office" && active === "/interview");
        const link = (
          <Link key={href} href={href} aria-label={label} aria-current={selected ? "page" : undefined}
            className={cn("shell-nav", mobile
              ? "min-h-16 flex-col justify-center gap-1.5 py-1 text-center text-sm leading-[1.25]"
              : "h-12 gap-3 px-3.5 text-sm")}>
            {selected && <motion.span aria-hidden="true" layoutId="active-nav-pill" initial={false}
              transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.2, 0.75, 0.3, 1] }}
              className={cn("absolute -z-10 rounded-full bg-primary-soft", mobile ? "inset-x-1 inset-y-0 rounded-2xl" : "inset-0")} />}
            <motion.span className="inline-flex shrink-0" initial={false}
              animate={mobile && selected && !reduced ? { y: -2, scale: 1.1 } : { y: 0, scale: 1 }}
              transition={reduced ? { duration: 0 } : { type: "spring", duration: 0.24, bounce: 0.24 }}>
              <Icon size={20} aria-hidden="true" />
            </motion.span>
            {mobile ? <span className="grid min-h-8 place-items-center text-balance max-[510px]:w-min">{short}</span> : !compact && <motion.span className="wide-only whitespace-nowrap"
              initial={reduced ? false : { opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}>{label}</motion.span>}
          </Link>
        );
        return !mobile && compact ? (
          <Tooltip key={href}>
            <TooltipTrigger render={link} />
            <TooltipContent side="right">{label}</TooltipContent>
          </Tooltip>
        ) : link;
      })}
    </LayoutGroup>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { data } = useSession();
  const authPage = path === "/login" || path === "/register";
  if (authPage || (path === "/" && data?.user.status !== "ACTIVE")) {
    return <div className={cn("public-shell", authPage && "public-auth")}><PublicHeader />{children}</div>;
  }
  return <LookupProvider><StudyShell>{children}</StudyShell></LookupProvider>;
}

function StudyShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const tablet = useSyncExternalStore(subscribeTablet, () => window.matchMedia(tabletQuery).matches, () => false);
  const compact = tablet || collapsed;
  const { streak } = useTheme();
  const segment = useSelectedLayoutSegment();
  const path = usePathname();
  const current = sections.find((item) => item.href === (segment === "dashboard" ? "/" : `/${segment ?? ""}`));
  const toggleLabel = compact ? "Mở rộng thanh bên" : "Thu gọn thanh bên";
  const reduced = useMotionReduced();
  return (
    <div data-compact={compact} className="app-shell min-h-dvh">
      <a href="#noi-dung" className="skip-link">Đến nội dung</a>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[var(--shell-offset)] flex-col md:flex">
        <div aria-hidden className="sidebar-surface pointer-events-none absolute inset-y-0 left-0 -z-10 border-r bg-sidebar" />
        <div className={cn("flex shrink-0 items-center gap-1 p-3 max-lg:flex-col", compact ? "flex-col" : "justify-between py-6")}>
          <Link href="/" aria-label="HSK Master · Trang chủ" className="flex min-h-11 min-w-11 items-center justify-center rounded-xl">
            <AcademyLogo compact={compact} sidebar />
          </Link>
          <Tooltip>
            <TooltipTrigger className="icon-button hidden lg:inline-flex" aria-label={toggleLabel} aria-controls="sidebar-navigation"
              aria-expanded={!compact} onClick={() => setCollapsed((value) => !value)}>
              {compact ? <PanelLeftOpen aria-hidden size={19} /> : <PanelLeftClose aria-hidden size={19} />}
            </TooltipTrigger>
            <TooltipContent side="right">{toggleLabel}</TooltipContent>
          </Tooltip>
        </div>
        <motion.nav id="sidebar-navigation" aria-label="Điều hướng chính" layout={reduced ? false : "position"}
          layoutDependency={compact} transition={{ duration: reduced ? 0 : 0.22, ease: "easeOut" }}
          className="flex-1 space-y-2 overflow-x-hidden overflow-y-auto px-3 py-3">
          <div className="wide-only mb-4 flex items-center justify-between px-3.5">
            <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Học tập</span>
            <svg viewBox="0 0 68 14" className="h-3 w-16" aria-hidden="true" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 5h10" stroke="var(--tone-1)" /><path d="M20 10 30 3" stroke="var(--tone-2)" />
              <path d="m38 6 4 5 7-9" stroke="var(--tone-3)" /><path d="m56 3 10 8" stroke="var(--tone-4)" />
            </svg>
          </div>
          <NavItems active={current?.href ?? ""} compact={compact} />
        </motion.nav>
        <div className="flex shrink-0 flex-col gap-3 p-3 pb-5">
          {streak !== null && (
            <div className={cn("flex items-center justify-center rounded-2xl bg-secondary-soft text-warning-text", compact ? "flex-col gap-1 py-2" : "gap-2 px-3 py-4")}>
              <Flame size={21} aria-hidden className="shrink-0 fill-warning/20" />
              <span className="font-mono text-lg font-semibold tabular-nums">{streak}</span>
              <span className={compact ? "sr-only" : "text-xs font-medium"}>ngày học liên tiếp</span>
            </div>
          )}
          <RouterStatus compact={compact} />
        </div>
      </aside>
      <header className="shell-bar">
        <Link href="/" aria-label="HSK Master · Trang chủ" className="flex size-11 shrink-0 items-center justify-center rounded-xl md:hidden"><AcademyLogo compact /></Link>
        <span aria-current="page" className="mr-auto min-w-0 truncate text-sm font-semibold text-heading-accent sm:text-base">{current?.label ?? "HSK Master"}</span>
        <CommandPalette />
        <AmbientEffectToggle />
        <ThemeButton compact />
        <div aria-hidden className="hidden h-6 border-l lg:block" />
        <div className="hidden min-w-0 max-w-56 lg:block"><AccountMenu compact={false} /></div>
        <div className="shrink-0 lg:hidden"><AccountMenu compact /></div>
      </header>
      <main id="noi-dung" className="shell-main" tabIndex={-1}>
        {path === "/office" && <Link href="/interview" className="panel mb-6 flex items-center gap-3 border-brand/30 bg-primary-soft p-4 transition-colors hover:border-brand sm:gap-4 sm:p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-brand"><MessagesSquare aria-hidden size={23} /></span>
          <span className="min-w-0 flex-1 space-y-1">
            <strong className="block text-lg text-heading-accent">Phỏng vấn AI</strong>
            <span className="block text-sm leading-relaxed text-muted-foreground">Luyện trả lời HR bằng tiếng Trung và nhận góp ý cho từng câu.</span>
          </span>
          <ArrowRight className="shrink-0 text-brand" size={20} aria-hidden />
        </Link>}
        {children}
      </main>
      <nav aria-label="Điều hướng di động" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t bg-card px-1 pt-1 pb-[calc(.25rem+env(safe-area-inset-bottom))] md:hidden">
        <NavItems active={current?.href ?? ""} compact mobile />
      </nav>
    </div>
  );
}
