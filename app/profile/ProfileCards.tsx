"use client";

import { useCallback, useEffect, useId, useState, type SubmitEvent } from "react";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CircleUserRound, KeyRound, RefreshCw, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { changePasswordSchema, profileNameSchema } from "@/lib/auth-validation";
import type { AiQuota } from "@/lib/ai-quota";
import type { Profile } from "@/lib/profile";

const inputClass = "mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-base font-normal";
const networkError = "Không thể kết nối. Vui lòng thử lại.";
type Notice = { error: string } | { message: string };

function Feedback({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return "error" in notice ? <p role="alert" className="text-destructive">{notice.error}</p>
    : <p role="status" className="text-success">{notice.message}</p>;
}

export function AccountCard({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { update } = useSession();
  const accountFetch = useAccountFetch();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const methods = [profile.hasPassword && "Email và mật khẩu", profile.googleLinked && "Google"].filter(Boolean);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const parsed = profileNameSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      event.currentTarget.querySelector("input")?.focus();
      return setNotice({ error: parsed.error.issues[0].message });
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await accountFetch("/api/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) return setNotice({ error: result.error || "Chưa thể lưu tên hiển thị." });
      setNotice({ message: result.message });
      await update();
      router.refresh();
    } catch { setNotice({ error: networkError }); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel space-y-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <CircleUserRound aria-hidden="true" className="size-11 shrink-0 rounded-xl bg-primary-soft p-2.5 text-brand" />
        <div className="min-w-0 flex-1 space-y-1 wrap-anywhere">
          <h2 className="section-title">{profile.name || "Người học"}</h2>
          <p className="text-muted-foreground">{profile.email}</p>
        </div>
        <span className="shrink-0 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-brand">
          {profile.role === "ADMIN" ? "Admin" : "Học viên"}
        </span>
      </div>
      <p>Đăng nhập bằng <strong className="font-medium">{methods.join(" hoặc ") || "tài khoản liên kết"}</strong></p>
      <form method="post" className="space-y-3 border-t pt-5" onSubmit={save} onInput={() => setNotice(null)} noValidate>
        <label className="block font-medium">Tên hiển thị
          <input key={profile.name} className={inputClass} name="name" autoComplete="name" defaultValue={profile.name ?? ""}
            minLength={2} maxLength={60} required readOnly={busy} />
        </label>
        <Feedback notice={notice} />
        <button className="action" disabled={busy}>{busy ? "Đang lưu…" : "Lưu tên hiển thị"}</button>
      </form>
    </section>
  );
}

export function PasswordCard({ hasPassword, googleLinked, email }: Pick<Profile, "hasPassword" | "googleLinked" | "email">) {
  const router = useRouter();
  const hint = useId();
  const accountFetch = useAccountFetch();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const title = hasPassword ? "Đổi mật khẩu" : "Đặt mật khẩu";

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = changePasswordSchema.safeParse({
      currentPassword: hasPassword ? values.get("currentPassword") : undefined,
      newPassword: values.get("newPassword"),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = form.elements.namedItem(String(issue.path[0]));
      if (field instanceof HTMLInputElement) field.focus();
      return setNotice({ error: issue.path[0] === "currentPassword" ? "Hãy nhập mật khẩu hiện tại (ít nhất 8 ký tự)." : issue.message });
    }
    if (values.get("confirmPassword") !== parsed.data.newPassword) {
      form.querySelector<HTMLInputElement>('input[name="confirmPassword"]')?.focus();
      return setNotice({ error: "Mật khẩu xác nhận không khớp." });
    }
    setBusy(true);
    setNotice(null);
    try {
      const response = await accountFetch("/api/profile/change-password", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data),
      });
      const result = await response.json();
      if (!response.ok) return setNotice({ error: result.error || "Chưa thể lưu mật khẩu." });
      form.reset();
      setNotice({ message: result.message });
      if (!hasPassword) router.refresh();
    } catch { setNotice({ error: networkError }); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel space-y-4 p-5 sm:p-6">
      <h2 className="section-title flex items-center gap-2"><KeyRound size={21} className="text-brand" /> {title}</h2>
      {!hasPassword && <p className="text-muted-foreground">{googleLinked
        ? "Bạn đang dùng Google. Đặt mật khẩu để có thể đăng nhập thêm bằng email."
        : "Tài khoản chưa liên kết Google. Bạn chưa thể đặt mật khẩu."}</p>}
      {(hasPassword || googleLinked) && <form method="post" className="space-y-4" onSubmit={save} onInput={() => setNotice(null)} noValidate>
        <input type="hidden" name="username" autoComplete="username" value={email} />
        {hasPassword && <label className="block font-medium">Mật khẩu hiện tại
          <input className={inputClass} type="password" name="currentPassword" autoComplete="current-password" required readOnly={busy} />
        </label>}
        <label className="block font-medium">Mật khẩu mới
          <input className={inputClass} type="password" name="newPassword" autoComplete="new-password" minLength={8} aria-describedby={hint} required readOnly={busy} />
          <span id={hint} className="mt-1.5 block text-xs font-normal text-muted-foreground">Ít nhất 8 ký tự, tối đa 72 byte.</span>
        </label>
        <label className="block font-medium">Xác nhận mật khẩu mới
          <input className={inputClass} type="password" name="confirmPassword" autoComplete="new-password" required readOnly={busy} />
        </label>
        <Feedback notice={notice} />
        <button className="action" disabled={busy}>{busy ? "Đang lưu…" : title}</button>
      </form>}
    </section>
  );
}

export function QuotaCard({ initial }: { initial: AiQuota }) {
  const [quota, setQuota] = useState(initial);
  const accountFetch = useAccountFetch();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { used, remaining, isUnlimited, dateKey } = quota;

  const refresh = useCallback(async () => {
    setBusy(true);
    try {
      const response = await accountFetch("/api/user/quota", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setQuota(await response.json());
      setFailed(false);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }, [accountFetch]);

  useEffect(() => {
    const midnight = Date.parse(`${dateKey}T00:00:00+07:00`) + 86_400_000;
    const timer = window.setTimeout(refresh, Math.max(0, midnight - Date.now() + 1000));
    window.addEventListener("focus", refresh);
    return () => { window.clearTimeout(timer); window.removeEventListener("focus", refresh); };
  }, [dateKey, refresh]);

  return (
    <section className="panel flex-1 space-y-4 p-5 sm:p-6" aria-busy={busy}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="section-title flex items-center gap-2"><Sparkles size={21} className="text-brand" /> Trợ lý AI hôm nay</h2>
        <button className="icon-button" aria-label="Cập nhật lượt AI" title="Cập nhật lượt AI" disabled={busy} onClick={refresh}>
          <RefreshCw size={17} className={busy ? "animate-spin" : ""} />
        </button>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2" aria-live="polite">
        <span>Đã dùng <strong className="font-mono text-lg tabular-nums">{used}{!isUnlimited && ` / ${quota.quota}`}</strong> lượt</span>
        <strong className={`rounded-full px-3 py-1 text-xs font-semibold ${isUnlimited || remaining ? "bg-primary-soft text-brand" : "bg-secondary-soft text-warning-text"}`}>
          {isUnlimited ? "Không giới hạn" : remaining ? `Còn ${remaining} lượt` : "Đã hết lượt"}
        </strong>
      </div>
      {!isUnlimited && quota.quota > 0 && <Progress aria-label="Lượt AI đã dùng" aria-valuetext={`${used} trên ${quota.quota} lượt`}
        value={Math.min(used, quota.quota)} max={quota.quota} className="[&_[data-slot=progress-track]]:h-2.5" />}
      <p className="text-muted-foreground">Lượt dùng được tính lại lúc 0 giờ mỗi ngày theo giờ Việt Nam.</p>
      {failed && <p role="alert" className="text-destructive">Chưa thể cập nhật hạn mức. Hãy thử lại.</p>}
    </section>
  );
}
