import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Be_Vietnam_Pro, JetBrains_Mono, Noto_Sans_SC, Noto_Serif_SC } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { AppShell } from "@/components/layout/AppShell";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { AmbientEffectProvider } from "@/components/motion/AmbientEffectProvider";
import { AmbientLeavesCanvas } from "@/components/motion/AmbientLeavesCanvas";
import { SessionBoundary } from "@/components/layout/SessionBoundary";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getCurrentSession } from "@/lib/auth-guard";
import "./globals.css";

const vietnam = Be_Vietnam_Pro({
  variable: "--font-vietnam", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"],
  display: "swap", fallback: ["Noto Sans"],
});
// Chỉ tải phân đoạn CJK thực sự cần cho nội dung; chữ Hán lớn dùng font-zh-serif.
const zhSans = Noto_Sans_SC({ variable: "--font-noto-sans", weight: "variable", preload: false, display: "swap" });
const zhSerif = Noto_Serif_SC({ variable: "--font-noto-serif", weight: "variable", preload: false, display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: "variable", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "HSK Master · Luyện thi HSK 1–6 và tiếng Trung văn phòng", template: "%s · HSK Master" },
  description: "Học tiếng Trung cho người Việt qua thẻ từ SRS, luyện viết chữ Hán, thi thử HSK 1–6 và hội thoại văn phòng cùng AI.",
};

async function AccountLayout({ children }: { children: ReactNode }) {
  await connection();
  const session = await getCurrentSession();
  const user = session?.user;
  const clientSession = session && user ? {
    expires: session.expires,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status },
  } : null;

  return (
    <SessionProvider session={clientSession}>
      <SessionBoundary initialUser={clientSession?.user}>
        <ThemeProvider>
          <TooltipProvider delay={250}>
            <AmbientEffectProvider>
              <AmbientLeavesCanvas />
              <AppShell>{children}</AppShell>
            </AmbientEffectProvider>
          </TooltipProvider>
        </ThemeProvider>
      </SessionBoundary>
    </SessionProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${vietnam.variable} ${zhSans.variable} ${zhSerif.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.classList.toggle('dark',localStorage.getItem('theme')==='dark')}catch{}` }} />
      </head>
      <body>
        <MotionProvider>
          <Suspense fallback={
            <div role="status" className="mx-auto min-h-dvh max-w-6xl space-y-6 px-4 pt-4 sm:px-6">
              <span className="sr-only">Đang tải không gian học tập…</span>
              <div className="shimmer h-16 rounded-2xl" />
              <div className="h-9 w-56 max-w-full rounded-xl bg-muted" />
              <div className="h-64 rounded-2xl border bg-card" />
            </div>
          }>
            <AccountLayout>{children}</AccountLayout>
          </Suspense>
        </MotionProvider>
      </body>
    </html>
  );
}
