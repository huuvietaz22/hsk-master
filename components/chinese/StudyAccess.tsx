"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

// Phân biệt lúc đang tải phiên với khách để không hiện lời mời đăng nhập quá sớm.
export function useStudyUserId() {
  const { data: session, status } = useSession();
  if (status === "loading") return undefined;
  return session?.user?.status === "ACTIVE" ? session.user.id : null;
}

export function lastUnitKey(userId: string) {
  return `hsk:last-unit:${userId}`;
}

interface LoginLinkProps {
  children: ReactNode;
  className?: string;
  onNavigate?: () => void;
}

function LoginLink({ children, className = "study-link", onNavigate }: LoginLinkProps) {
  const path = usePathname();
  const query = useSearchParams().toString();
  const callbackUrl = query ? `${path}?${query}` : path;
  return (
    <Link href={{ pathname: "/login", query: { callbackUrl } }} className={className} onNavigate={onNavigate}>
      {children}
    </Link>
  );
}

export function StudyLoginLink(props: LoginLinkProps) {
  return <Suspense fallback={null}><LoginLink {...props} /></Suspense>;
}
