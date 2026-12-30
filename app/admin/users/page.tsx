import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { requireAdminPage } from "@/lib/auth-guard";
import { getAdminUsers, parseUserFilters } from "@/lib/admin-users";
import { formatCount } from "../ContentSummary";
import { UsersTable } from "./UsersTable";

export const metadata = { title: "Quản lý người dùng" };
const field = "h-11 w-full min-w-0 rounded-xl border border-input bg-background px-2 text-base sm:px-3 sm:text-sm";

export default async function AdminUsersPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdminPage();
  const input = await searchParams;
  const parsed = parseUserFilters({ ...input, role: input.role === "ALL" ? undefined : input.role });
  if (!parsed.success) return (
    <section className="panel space-y-4 p-6">
      <h1 className="page-title">Quản lý người dùng</h1>
      <p role="alert">Từ khóa, bộ lọc hoặc số trang không hợp lệ.</p>
      <Link href="/admin/users" className="study-link">Xem tất cả người dùng</Link>
    </section>
  );
  const { q, role, status } = parsed.data;
  const { users, total, page, totalPages, pageSize } = await getAdminUsers(parsed.data);
  const filtered = q || role || status;
  const pageUrl = (target: number) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (role) query.set("role", role);
    if (status) query.set("status", status);
    query.set("page", String(target));
    return `/admin/users?${query}`;
  };
  const start = (page - 1) * pageSize;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="page-title">Quản lý người dùng</h1>
        <span className="text-sm text-muted-foreground">{formatCount(total)} tài khoản{filtered ? " phù hợp" : ""}</span>
      </div>
      <form action="/admin/users" method="get" role="search" key={JSON.stringify([q, role, status])}
        className="panel grid grid-cols-2 items-end gap-3 p-4 text-sm font-medium lg:flex lg:flex-wrap">
        <label className="relative col-span-2 grid min-w-0 gap-1.5 lg:flex-1 lg:basis-48">Tên hoặc email
          <Search size={17} aria-hidden className="pointer-events-none absolute bottom-3.5 left-3 text-muted-foreground" />
          <input name="q" type="search" maxLength={254} defaultValue={q}
            placeholder="Tìm người dùng…" className={`${field} pl-10 sm:pl-10`} />
        </label>
        <label className="grid min-w-0 gap-1.5">Vai trò
          <select name="role" defaultValue={role ?? "ALL"} className={field}>
            <option value="ALL">Tất cả</option><option value="USER">Học viên</option><option value="ADMIN">Admin</option>
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5">Trạng thái
          <select name="status" defaultValue={status ?? ""} className={field}>
            <option value="">Tất cả</option><option value="ACTIVE">Hoạt động</option><option value="BANNED">Đã khóa</option>
          </select>
        </label>
        <button type="submit" className={`action ${filtered ? "" : "col-span-2"}`}>Tìm kiếm</button>
        {filtered && <Link href="/admin/users" className="study-link min-h-11 justify-center">Xóa bộ lọc</Link>}
      </form>
      <UsersTable users={users} currentId={admin.id} />
      <nav aria-label="Phân trang người dùng" className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{total ? `Hiển thị ${formatCount(start + 1)}–${formatCount(start + users.length)} / ${formatCount(total)}` : "Không có kết quả"}</span>
        <div className="flex items-center gap-3">
          {page > 1 && <Link className="icon-button border bg-card" aria-label="Trang trước" href={pageUrl(page - 1)}><ChevronLeft size={18} /></Link>}
          <span className="tabular-nums">Trang {page} / {totalPages}</span>
          {page < totalPages && <Link className="icon-button border bg-card" aria-label="Trang sau" href={pageUrl(page + 1)}><ChevronRight size={18} /></Link>}
        </div>
      </nav>
    </div>
  );
}
