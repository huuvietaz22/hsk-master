"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Popover } from "@base-ui/react/popover";
import { ChevronDown, CircleUserRound, LogIn, UserRoundPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminLink, profileLink } from "./navigation";
import { SignOutButton } from "./SignOutButton";

const menuItem = "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-muted aria-[current=page]:bg-primary-soft aria-[current=page]:text-brand";

function GuestLinks({ close }: { close?: () => void }) {
  const path = usePathname();
  const query = useSearchParams().toString();
  const callbackUrl = query ? `${path}?${query}` : path;
  const href = (pathname: string) => callbackUrl === "/" ? pathname : { pathname, query: { callbackUrl } };
  return (
    <>
      <Link href={href("/login")} className={close ? menuItem : "study-link min-h-11"} onClick={close}>
        {close && <LogIn size={18} aria-hidden="true" />}Đăng nhập
      </Link>
      <Link href={href("/register")} className={close ? menuItem : "action-secondary px-4"} onClick={close}>
        {close && <UserRoundPlus size={18} aria-hidden="true" />}Đăng ký
      </Link>
    </>
  );
}

export function AccountMenu({ compact }: { compact: boolean }) {
  const { data } = useSession();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const user = data?.user;
  const active = user?.status === "ACTIVE";
  const admin = active && user.role === "ADMIN";
  // Bảng xếp hạng có thể được trình chiếu: không hiện thông tin liên hệ của người xem.
  const publicRanking = pathname === "/leaderboard";
  const name = publicRanking ? "Tài khoản" : user?.name || user?.email || "Tài khoản";
  const close = () => setOpen(false);
  const badge = admin && <span className="shrink-0 rounded-full bg-primary-soft px-2 py-1 text-xs font-semibold text-brand">Admin</span>;

  if (!user && !compact) {
    return <nav aria-label="Tài khoản" className="flex items-center gap-3 whitespace-nowrap"><GuestLinks /></nav>;
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={!user ? "Đăng nhập hoặc đăng ký" : publicRanking ? "Tài khoản" : `Tài khoản: ${name}`}
        className={cn("icon-button data-popup-open:bg-muted", compact ? "text-brand" : "h-auto w-full gap-2 px-2 py-1.5 text-left")}>
        {user ? <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-brand">
          {Array.from(name.trim())[0]?.toLocaleUpperCase("vi-VN")}
        </span> : <CircleUserRound size={22} className="shrink-0" aria-hidden="true" />}
        {!compact && user && <>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
              <span className="truncate">{name}</span>{badge}
            </span>
            {!publicRanking && user.name && user.email && <span className="block truncate text-xs leading-relaxed">{user.email}</span>}
          </span>
          <ChevronDown size={15} className="shrink-0" aria-hidden="true" />
        </>}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={12} collisionPadding={16} className="z-40">
          <Popover.Popup className="panel shell-overlay max-h-[var(--available-height)] w-72 max-w-[calc(100vw-2rem)] origin-top-right overflow-y-auto p-2">
            <Popover.Title className={cn("flex items-center gap-2 px-3 pt-2 text-sm font-semibold", !user && "sr-only")}>
              <span className="min-w-0 wrap-anywhere">{name}</span>{badge}
            </Popover.Title>
            {user ? (
              <>
                <div className="mb-1 border-b px-3 pt-1 pb-3 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
                  {!publicRanking && user.name && user.email}
                  {!active && <p className="text-destructive">Tài khoản đã bị khóa.</p>}
                </div>
                {active && (admin ? [profileLink, adminLink] : [profileLink]).map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} onClick={close} className={menuItem}
                    aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined}>
                    <Icon size={18} aria-hidden="true" />{label}
                  </Link>
                ))}
                <SignOutButton />
              </>
            ) : <GuestLinks close={close} />}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
