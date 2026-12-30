import Link from "next/link";
import { ArrowRight, BookOpenCheck, ClipboardCheck, Sparkles, UserPlus, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/auth-guard";
import { getAdminStats } from "@/lib/admin-stats";
import { googleCredentials } from "@/lib/auth-providers";
import { ContentSummary, formatCount } from "./ContentSummary";

export const metadata = { title: "Tổng quan quản trị" };

const registeredAt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
});

export default async function AdminPage() {
  await requireAdminPage();
  const stats = await getAdminStats();
  const metrics = [
    { label: "Tổng người dùng", value: stats.totalUsers, icon: Users },
    { label: "Đăng ký mới · 7 ngày", value: stats.newUsers7d, icon: UserPlus },
    { label: "Hoạt động hôm nay", value: stats.activeUsersToday, icon: BookOpenCheck },
    { label: "Lượt AI hôm nay", value: stats.aiCallsToday, icon: Sparkles },
    { label: "Bài thi đã nộp", value: stats.totalExamAttempts, icon: ClipboardCheck },
  ];
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="page-title">Tổng quan hệ thống</h1>
        <p className="text-sm text-muted-foreground"><time dateTime={stats.dateKey}>{stats.dateKey.split("-").reverse().join("/")}</time> · Giờ Việt Nam</p>
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="panel flex flex-col justify-between gap-3 p-4 first:col-span-2 first:bg-primary-soft sm:first:col-span-1">
            <dt className="flex items-center justify-between gap-2 text-sm font-medium text-muted-foreground">
              {label}<Icon size={18} className="size-9 shrink-0 rounded-xl border bg-card p-2 text-brand" aria-hidden />
            </dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums wrap-anywhere sm:text-3xl">{formatCount(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ContentSummary inventory={stats} link />
        <section className="panel p-5">
          <h2 className="section-title">Đăng ký gần nhất</h2>
          <ul className="mt-2 divide-y">
            {stats.recentUsers.map((person) => (
              <li className="space-y-1 py-3 text-sm" key={person.id}>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 font-medium wrap-anywhere">{person.name || "Chưa đặt tên"}</span>
                  {person.role === "ADMIN" && <span className="rounded-full bg-primary-soft px-2 py-1 text-xs text-brand">Admin</span>}
                </div>
                <p className="text-muted-foreground wrap-anywhere">{person.email}</p>
                <time dateTime={person.createdAt.toISOString()} className="block text-xs text-muted-foreground">{registeredAt.format(person.createdAt)}</time>
              </li>
            ))}
          </ul>
          {!stats.recentUsers.length && <p className="py-5 text-sm text-muted-foreground">Chưa có đăng ký nào.</p>}
          <Link className="study-link w-full border-t pt-4" href="/admin/users">Quản lý người dùng <ArrowRight aria-hidden size={16} /></Link>
        </section>
      </div>
      <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
        <p>Hoạt động hôm nay gồm người có nhật ký học hoặc đã dùng AI. Tổng lượt AI dựa trên bộ đếm sau khi hoàn hoặc đặt lại lượt.</p>
        <p>Đăng nhập: Email và mật khẩu · Google {googleCredentials() ? "đã bật" : "chưa cấu hình"}</p>
      </div>
    </div>
  );
}
