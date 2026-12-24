import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono, Noto_Sans_SC, Noto_Serif_SC } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { AppShell } from "@/components/layout/AppShell";
import { SessionBoundary } from "@/components/layout/SessionBoundary";
import { ThemeProvider } from "@/components/layout/ThemeProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getCurrentSession } from "@/lib/auth-guard";
import "./globals.css";

const vietnam = Be_Vietnam_Pro({
  variable: "--font-vietnam", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"],
});
// Một phông biến thiên cho mỗi họ chữ để không tải lặp hàng trăm phân đoạn CJK theo từng độ đậm.
const zhSans = Noto_Sans_SC({ variable: "--font-noto-sans", weight: "variable", preload: false });
const zhSerif = Noto_Serif_SC({ variable: "--font-noto-serif", weight: "variable", preload: false });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: { default: "HSK Master · Tổng quan", template: "%s · HSK Master" },
  description: "Tự học tiếng Trung qua bài đọc HSK, luyện viết, thi thử và hội thoại văn phòng.",
};

async function AccountLayout({ children }: { children: ReactNode }) {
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
            <AppShell>{children}</AppShell>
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
        <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center text-sm text-muted-foreground">Đang tải…</div>}>
          <AccountLayout>{children}</AccountLayout>
        </Suspense>
      </body>
    </html>
  );
}
