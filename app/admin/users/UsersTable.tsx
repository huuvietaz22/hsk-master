"use client";

import { useState, useTransition, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LockKeyhole, LockKeyholeOpen, RotateCcw, Settings2, ShieldCheck, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAccountFetch } from "@/lib/use-account-fetch";
import type { AdminPatch, AdminUser } from "@/lib/admin-users";
import { UserDetailDrawer } from "./UserDetailDrawer";

type Action = "status" | "role" | "quota" | "reset";
type Selection = { person: AdminUser; action: Action };
const joined = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short" });
const button = "inline-flex items-center justify-center gap-1.5 border bg-card px-1.5 text-xs font-medium enabled:hover:border-brand enabled:hover:text-brand";

function describe({ person, action }: Selection) {
  switch (action) {
    case "status": return person.status === "ACTIVE"
      ? { label: "Khóa tài khoản", hint: "Người dùng sẽ không thể đăng nhập hay tiếp tục sử dụng các tính năng cá nhân.", danger: true }
      : { label: "Mở khóa tài khoản", hint: "Người dùng sẽ có thể đăng nhập và tiếp tục học.", danger: false };
    case "role": return person.role === "ADMIN"
      ? { label: "Chuyển thành học viên", hint: `Tài khoản sẽ mất quyền quản trị và áp dụng hạn mức ${person.aiDailyQuota} lượt AI/ngày.`, danger: true }
      : { label: "Cấp quyền Admin", hint: "Tài khoản sẽ có quyền quản lý người dùng, xem thống kê và sử dụng AI không giới hạn. Người dùng cần đăng nhập lại.", danger: false };
    case "quota": return { label: "Chỉnh hạn mức AI", hint: person.role === "ADMIN"
      ? "Admin dùng AI không giới hạn. Hạn mức này chỉ áp dụng khi tài khoản trở thành học viên."
      : "Hạn mức mới có hiệu lực ngay. Lượt đã dùng hôm nay vẫn được giữ lại.", danger: false };
    case "reset": return { label: "Đặt lại lượt AI hôm nay", hint: `Đưa số lượt đã dùng từ ${person.aiDailyUsed} về 0, không thay đổi hạn mức hằng ngày.`, danger: false };
  }
}

function ConfirmAction({ selection, onCancel, onSaved }: {
  selection: Selection; onCancel: () => void; onSaved: (message: string) => void;
}) {
  const { person, action } = selection;
  const { label, hint, danger } = describe(selection);
  const accountFetch = useAccountFetch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    let patch: AdminPatch;
    switch (action) {
      case "status": patch = { status: person.status === "ACTIVE" ? "BANNED" : "ACTIVE" }; break;
      case "role": patch = { role: person.role === "ADMIN" ? "USER" : "ADMIN" }; break;
      case "reset": patch = { resetAiQuota: true }; break;
      case "quota": {
        const input = new FormData(event.currentTarget).get("quota");
        const quota = Number(input);
        if (!input || !Number.isInteger(quota) || quota < 0 || quota > 500) {
          setError("Hãy nhập số nguyên từ 0 đến 500.");
          return;
        }
        patch = { aiDailyQuota: quota };
        break;
      }
    }
    setBusy(true);
    setError("");
    try {
      const response = await accountFetch(`/api/admin/users/${encodeURIComponent(person.id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        setError(result?.error || "Không thể cập nhật. Hãy tải lại trang và thử lại.");
        return;
      }
      const change = action === "quota" ? `hạn mức mới là ${patch.aiDailyQuota} lượt/ngày` : label;
      onSaved(`${person.email} · ${change}. Đã lưu thay đổi.`);
    } catch {
      setError("Không kết nối được với máy chủ. Hãy kiểm tra lại trước khi thử tiếp.");
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent className="p-6 sm:max-w-md" showCloseButton={!busy}>
        <DialogTitle>{label}</DialogTitle>
        <DialogDescription className="leading-relaxed">
          <span className="mb-2 block font-medium text-foreground wrap-anywhere">{person.name && `${person.name} · `}{person.email}</span>
          {hint}
        </DialogDescription>
        <form className="space-y-4" onSubmit={submit} noValidate>
          {action === "quota" && <label className="block text-sm font-medium">Lượt AI mỗi ngày (0–500)
            <input className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 font-mono" name="quota"
              type="number" inputMode="numeric" min={0} max={500} step={1} required readOnly={busy} defaultValue={person.aiDailyQuota} />
          </label>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" disabled={busy} className="min-h-11 rounded-xl border px-4 text-sm hover:bg-muted" onClick={onCancel}>Hủy</button>
            <button type="submit" className={danger ? "action action-danger" : "action"} disabled={busy}>
              {busy ? "Đang lưu…" : action === "quota" ? "Lưu hạn mức" : "Xác nhận"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UsersTable({ users, currentId }: { users: AdminUser[]; currentId: string }) {
  const router = useRouter();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [detail, setDetail] = useState<AdminUser | null>(null);
  const [notice, setNotice] = useState("");
  const [refreshing, refresh] = useTransition();

  function choose(person: AdminUser, action: Action) {
    setNotice("");
    setSelection({ person, action });
  }
  function saved(message: string) {
    setSelection(null);
    setDetail(null);
    setNotice(message);
    refresh(() => router.refresh());
  }

  return (
    <div className="space-y-3">
      {notice && <div className="panel fixed right-4 bottom-24 z-40 flex max-w-[min(26rem,calc(100vw-2rem))] items-center gap-3 p-3 shadow-lg md:bottom-5">
        <CheckCircle2 size={18} className="shrink-0 text-success" aria-hidden />
        <p role="status" className="text-sm wrap-anywhere">{notice}</p>
        <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setNotice("")}><X size={16} /></button>
      </div>}
      <div className="panel overflow-hidden" role="region" aria-label="Danh sách người dùng" aria-busy={refreshing}>
        {refreshing && <div role="status" className="shimmer h-1"><span className="sr-only">Đang cập nhật danh sách…</span></div>}
        <table className="admin-table block w-full text-left text-sm xl:table">
          <caption className="sr-only">Tài khoản, vai trò, hoạt động và hạn mức AI</caption>
          <thead className="bg-muted text-xs text-muted-foreground max-xl:sr-only">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Tài khoản</th>
              <th scope="col" className="px-3 py-3 font-medium">Vai trò</th>
              <th scope="col" className="px-3 py-3 font-medium">Trạng thái</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Thẻ SRS</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Bài thi</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">AI hôm nay</th>
              <th scope="col" className="w-64 px-4 py-3 font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y max-xl:block">
            {users.map((person) => {
              const self = person.id === currentId;
              const locked = person.status === "BANNED";
              const admin = person.role === "ADMIN";
              const LockIcon = locked ? LockKeyholeOpen : LockKeyhole;
              return (
                <tr key={person.id} className="cursor-pointer max-xl:grid max-xl:grid-cols-6 max-xl:items-center max-xl:gap-y-3 max-xl:p-4"
                  onClick={(event) => {
                    if (!refreshing && event.target instanceof Element && !event.target.closest("button, fieldset")) setDetail(person);
                  }}>
                  <th scope="row" className="col-span-6 space-y-1 font-normal wrap-anywhere xl:min-w-44 xl:max-w-72 xl:px-4 xl:py-4">
                    <button type="button" aria-haspopup="dialog" disabled={refreshing} className="block max-w-full text-left hover:underline" onClick={() => setDetail(person)}>
                      <span className="block font-semibold text-brand">{person.name || "Chưa đặt tên"}{self && <span className="ml-1 text-xs">(Bạn)</span>}</span>
                      <span className="block text-[13px] text-muted-foreground">{person.email}</span>
                    </button>
                    <time className="block text-xs text-muted-foreground" dateTime={person.createdAt}>Tham gia {joined.format(new Date(person.createdAt))}</time>
                  </th>
                  <td className="col-span-3 whitespace-nowrap xl:px-3 xl:py-4">{admin ? <span className="rounded-full bg-primary-soft px-2 py-1 text-xs font-semibold text-brand">Admin</span> : "Học viên"}</td>
                  <td className="col-span-3 max-xl:text-right xl:px-3 xl:py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${locked ? "bg-destructive/10 text-danger-text" : "bg-success/10 text-success-text"}`}>
                    {locked ? <LockKeyhole size={14} aria-hidden /> : <CheckCircle2 size={14} aria-hidden />}{locked ? "Đã khóa" : "Hoạt động"}
                  </span></td>
                  <td className="col-span-2 font-mono tabular-nums xl:px-3 xl:py-4 xl:text-right">
                    <span className="block font-sans text-xs text-muted-foreground xl:hidden">Thẻ SRS</span>{person.srsCardCount}
                  </td>
                  <td className="col-span-2 text-center font-mono tabular-nums xl:px-3 xl:py-4 xl:text-right">
                    <span className="block font-sans text-xs text-muted-foreground xl:hidden">Bài thi</span>{person.examAttemptCount}
                  </td>
                  <td className="col-span-2 text-right font-mono tabular-nums xl:px-3 xl:py-4">
                    <span className="block font-sans text-xs text-muted-foreground xl:hidden">AI hôm nay</span>
                    {person.aiDailyUsed} / {admin ? <span title="Không giới hạn" aria-label="Không giới hạn">∞</span> : person.aiDailyQuota}
                  </td>
                  <td className="col-span-6 xl:px-4 xl:py-3">
                    <fieldset disabled={refreshing} className="grid min-w-0 grid-cols-2 gap-1.5 sm:max-xl:grid-cols-4 xl:min-w-52" aria-label={`Thao tác với ${person.email}`}>
                      <button className={button} disabled={self} title={self ? "Không thể tự khóa tài khoản" : undefined} onClick={() => choose(person, "status")}>
                        <LockIcon size={14} aria-hidden />{locked ? "Mở khóa" : "Khóa"}
                      </button>
                      <button className={button} disabled={self} title={self ? "Không thể tự hạ quyền" : undefined} onClick={() => choose(person, "role")}>
                        <ShieldCheck size={14} aria-hidden />Đổi quyền
                      </button>
                      <button className={button} onClick={() => choose(person, "quota")}><Settings2 size={14} aria-hidden />Hạn mức</button>
                      <button className={button} onClick={() => choose(person, "reset")}><RotateCcw size={14} aria-hidden />Đặt lại AI</button>
                    </fieldset>
                  </td>
                </tr>
              );
            })}
            {!users.length && <tr><td colSpan={7} className="p-10 text-center text-muted-foreground">Không tìm thấy tài khoản phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>
      {detail && !selection && <UserDetailDrawer key={detail.id} person={detail} onClose={() => setDetail(null)} onReset={(person) => choose(person, "reset")} />}
      {selection && <ConfirmAction selection={selection} onCancel={() => setSelection(null)} onSaved={saved} />}
    </div>
  );
}
