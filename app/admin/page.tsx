import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guard";
import { googleCredentials } from "@/lib/auth-providers";

export const metadata = { title: "Quản trị" };

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (admin instanceof Response) redirect(admin.status === 401 ? "/login" : "/");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="page-title">Quản trị</h1>
      <section className="panel space-y-5 p-6">
        <div className="flex items-center gap-3">
          <ShieldCheck className="shrink-0 text-brand" aria-hidden="true" />
          <div className="min-w-0 wrap-anywhere">
            <h2 className="section-title">Phương thức đăng nhập</h2>
            <p className="mt-1 text-sm text-muted-foreground">Quản trị viên: {admin.email}</p>
          </div>
        </div>
        <dl className="divide-y text-sm">
          <div className="flex justify-between gap-3 py-3"><dt>Email và mật khẩu</dt><dd>Đã bật</dd></div>
          <div className="flex justify-between gap-3 py-3"><dt>Google</dt><dd>{googleCredentials() ? "Đã bật" : "Chưa cấu hình"}</dd></div>
        </dl>
        <Link href="/profile" className="study-link">Về hồ sơ cá nhân</Link>
      </section>
    </div>
  );
}
