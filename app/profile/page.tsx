import Link from "next/link";
import { NotebookPen, Settings2, ShieldCheck } from "lucide-react";
import { requirePageUser } from "@/lib/auth-guard";

export const metadata = { title: "Hồ sơ cá nhân" };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="page-title">Hồ sơ cá nhân</h1>
      <section className="panel space-y-5 p-6">
        <div className="space-y-1 wrap-anywhere">
          <h2 className="section-title">{user.name || "Người học"}</h2>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <nav aria-label="Tài khoản" className="flex flex-col items-start gap-4 border-t pt-5">
          <Link className="study-link" href="/toolbox?tab=settings"><Settings2 size={17} /> Cài đặt và sao lưu</Link>
          <Link className="study-link" href="/toolbox?tab=mistakes"><NotebookPen size={17} /> Sổ lỗi sai</Link>
          {user.role === "ADMIN" && <Link className="study-link" href="/admin"><ShieldCheck size={17} /> Quản trị</Link>}
        </nav>
      </section>
    </div>
  );
}
