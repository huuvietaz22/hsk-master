import Link from "next/link";
import { ArrowLeft, BookOpen, Compass } from "lucide-react";

export const metadata = { title: "Không tìm thấy trang", robots: { index: false } };

export default function NotFound() {
  return (
    <section aria-labelledby="missing-title" className="mx-auto grid min-h-[65dvh] max-w-xl place-items-center py-10">
      <div className="panel w-full space-y-5 bg-linear-to-br from-card to-primary-soft px-5 py-12 text-center sm:px-10">
        <Compass size={40} className="mx-auto text-brand" aria-hidden />
        <p className="font-mono text-sm font-semibold tracking-widest text-brand">404</p>
        <h1 id="missing-title" className="page-title">Không tìm thấy trang</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">Có thể đường dẫn đã thay đổi hoặc bài học không còn ở địa chỉ này.</p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link href="/" className="action"><ArrowLeft size={17} aria-hidden /> Về trang chủ</Link>
          <Link href="/hsk" className="study-link min-h-11"><BookOpen size={17} className="text-success" aria-hidden /> Xem lộ trình HSK</Link>
        </div>
      </div>
    </section>
  );
}
