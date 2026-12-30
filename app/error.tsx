"use client";

import Link from "next/link";
import { ArrowLeft, CloudOff, RefreshCw } from "lucide-react";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <section className="mx-auto grid min-h-[65dvh] max-w-xl place-items-center py-10" role="alert">
      <div className="panel w-full space-y-5 px-5 py-12 text-center sm:px-10">
        <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary-soft text-brand"><CloudOff size={32} aria-hidden /></span>
        <h1 className="page-title">Chưa tải được nội dung</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">Hãy kiểm tra kết nối và thử tải lại. Nếu lỗi vẫn tiếp diễn, vui lòng quay lại sau ít phút.</p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <button type="button" className="action" onClick={retry}><RefreshCw size={17} aria-hidden /> Thử lại</button>
          <Link href="/" className="study-link min-h-11"><ArrowLeft size={17} aria-hidden /> Về trang chủ</Link>
        </div>
      </div>
    </section>
  );
}
