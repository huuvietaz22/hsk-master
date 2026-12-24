import Link from "next/link";
import { redirect } from "next/navigation";
import { NotebookPen, Settings2, ShieldCheck } from "lucide-react";
import { ProgressBackupPanel } from "@/components/chinese/ToolboxSettings";
import { getUserAiQuota } from "@/lib/ai-quota";
import { requirePageUser } from "@/lib/auth-guard";
import { getProfile } from "@/lib/profile";
import { AccountCard, PasswordCard, QuotaCard } from "./ProfileCards";

export const metadata = { title: "Hồ sơ cá nhân" };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const [profile, quota] = await Promise.all([getProfile(user.id), getUserAiQuota(user.id)]);
  if (!profile) redirect("/login");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Hồ sơ cá nhân</h1>
        <nav aria-label="Tài khoản" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link className="study-link" href="/toolbox?tab=settings"><Settings2 size={17} /> Cài đặt học tập</Link>
          <Link className="study-link" href="/toolbox?tab=mistakes"><NotebookPen size={17} /> Sổ lỗi sai</Link>
          {profile.role === "ADMIN" && <Link className="study-link" href="/admin"><ShieldCheck size={17} /> Quản trị</Link>}
        </nav>
      </header>
      <div className="grid items-start gap-5 text-sm leading-relaxed lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          <AccountCard profile={profile} />
          <QuotaCard initial={quota} />
        </div>
        <div className="min-w-0 space-y-5">
          <PasswordCard email={profile.email} hasPassword={profile.hasPassword} googleLinked={profile.googleLinked} />
          <ProgressBackupPanel />
        </div>
      </div>
    </div>
  );
}
