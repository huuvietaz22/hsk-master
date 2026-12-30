import Link from "next/link";
import { redirect } from "next/navigation";
import { NotebookPen, Settings2, ShieldCheck } from "lucide-react";
import { ProgressBackupPanel } from "@/components/chinese/ToolboxSettings";
import { getUserAiQuota } from "@/lib/ai-quota";
import { requirePageUser } from "@/lib/auth-guard";
import { getProfile } from "@/lib/profile";
import { getGamification } from "@/lib/gamification";
import { Badges } from "@/components/gamification/Badges";
import { AccountCard, PasswordCard, QuotaCard } from "./ProfileCards";

export const metadata = { title: "Hồ sơ cá nhân" };

export default async function ProfilePage() {
  const user = await requirePageUser("/profile");
  const [profile, quota, { personal }] = await Promise.all([
    getProfile(user.id), getUserAiQuota(user.id), getGamification(user.id),
  ]);
  if (!profile) redirect("/login");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Hồ sơ cá nhân</h1>
        <nav aria-label="Tài khoản" className="flex flex-wrap gap-x-4 gap-y-1 [&_a]:min-h-11">
          <Link className="study-link" href="/toolbox?tab=settings"><Settings2 size={17} /> Cài đặt học tập</Link>
          <Link className="study-link" href="/toolbox?tab=mistakes"><NotebookPen size={17} /> Sổ lỗi sai</Link>
          {profile.role === "ADMIN" && <Link className="study-link" href="/admin"><ShieldCheck size={17} /> Quản trị</Link>}
        </nav>
      </header>
      <div className="grid gap-5 text-sm leading-relaxed lg:grid-cols-2">
        <AccountCard profile={profile} />
        <div className="flex min-w-0 flex-col gap-4">
          <QuotaCard initial={quota} />
          {personal && <Link href="/leaderboard" className="panel flex flex-1 flex-wrap items-center justify-between gap-2 bg-primary-soft px-5 py-4 hover:border-brand">
            <span className="font-medium">Tổng XP tích lũy</span>
            <strong className="font-mono text-xl text-heading-accent">{personal.totalXp.toLocaleString("vi-VN")} XP</strong>
          </Link>}
        </div>
      </div>
      {personal && <Badges badges={personal.badges} />}
      <div className="grid items-start gap-5 text-sm leading-relaxed lg:grid-cols-2">
        <PasswordCard email={profile.email} hasPassword={profile.hasPassword} googleLinked={profile.googleLinked} />
        <ProgressBackupPanel />
      </div>
    </div>
  );
}
