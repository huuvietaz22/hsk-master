"use client";

import { useEffect, useId, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowRight, CircleAlert, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { credentialsSchema, registrationSchema } from "@/lib/auth-validation";
import { AuthIntro } from "./AuthIntro";
import { SignOutButton } from "./SignOutButton";

type AuthFormProps = {
  mode: "login" | "register";
  redirectTo: string;
  banned?: boolean;
  initialError?: string | string[];
};

type FormError = { message: string; field?: string };
const networkError = "Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.";
const inputClass = "field min-w-0 bg-background pl-11";
const iconClass = "pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground group-focus-within:text-brand";

function authMessage(error?: string | string[]) {
  switch (error) {
    case "Banned":
    case "banned":
      return "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.";
    case "CredentialsSignin":
      return "Email hoặc mật khẩu không đúng. Vui lòng thử lại.";
    case "AccessDenied":
      return "Bạn chưa được cấp quyền đăng nhập. Hãy thử tài khoản khác.";
    case "AccountNotLinked":
    case "OAuthAccountNotLinked":
      return "Email này đã được đăng ký bằng cách khác. Hãy dùng cách đăng nhập ban đầu.";
    case "OAuthSignin":
    case "OAuthCallback":
    case "OAuthSignInError":
    case "OAuthProfileParseError":
    case "OAuthCallbackError":
      return "Không thể đăng nhập bằng Google. Hãy thử lại hoặc dùng email và mật khẩu.";
    case "SessionRequired":
      return "Vui lòng đăng nhập để tiếp tục.";
    case "MissingCSRF":
      return "Phiên đăng nhập đã hết hạn. Hãy tải lại trang rồi thử lại.";
    case "Configuration":
      return "Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau.";
    default:
      return "Chưa thể đăng nhập. Vui lòng thử lại sau.";
  }
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.61 6.61 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z" />
      <path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.22 1.65l3.15-3.15A10.56 10.56 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z" />
    </svg>
  );
}

export function AuthForm({ banned, ...props }: AuthFormProps) {
  const id = useId();
  return (
    <main id="noi-dung" tabIndex={-1} className="flex min-w-0 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <section aria-labelledby={`${id}-title`} className={`panel grid w-full min-w-0 overflow-hidden ${banned ? "max-w-md" : "max-w-lg lg:max-w-5xl lg:grid-cols-2"}`}>
        {banned ? (
          <div className="space-y-4 p-5 sm:p-8">
            <h1 id={`${id}-title`} className="page-title">Tài khoản bị khóa</h1>
            <p role="alert" className="text-sm leading-relaxed text-muted-foreground">{authMessage("Banned")}</p>
            <SignOutButton redirectTo={`/${props.mode}?${new URLSearchParams({ callbackUrl: props.redirectTo })}`} />
          </div>
        ) : <><AuthFields {...props} id={id} /><AuthIntro /></>}
      </section>
    </main>
  );
}

function AuthFields({ id, mode, redirectTo, initialError }: AuthFormProps & { id: string }) {
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [created, setCreated] = useState(false);
  const [pending, setPending] = useState<"credentials" | "google" | null>(null);
  const [error, setError] = useState<FormError | null>(initialError ? { message: authMessage(initialError) } : null);
  const registering = mode === "register" && !created;
  const busy = pending !== null;
  const title = registering ? "Đăng ký" : "Đăng nhập";
  const pendingLabel = pending === "google" ? "Đang mở Google…" : registering ? "Đang tạo tài khoản…" : "Đang đăng nhập…";
  const visibilityLabel = showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu";

  useEffect(() => {
    const controller = new AbortController();
    async function loadProviders() {
      try {
        const response = await fetch("/api/auth/providers-status", { signal: controller.signal, cache: "no-store" });
        if (!response.ok) return;
        const status: unknown = await response.json();
        if (status && typeof status === "object" && "googleEnabled" in status && status.googleEnabled === true) {
          setGoogleEnabled(true);
        }
      } catch {
        // Nếu không xác nhận được cấu hình Google, vẫn cho phép dùng email.
      }
    }
    void loadProviders();
    return () => controller.abort();
  }, []);

  function fail(message: string, field?: string) {
    setPending(null);
    setError({ message, field });
    if (field) document.getElementById(`${id}-${field}`)?.focus();
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const schema = registering ? registrationSchema : credentialsSchema;
    const parsed = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return fail(issue.message, String(issue.path[0] ?? ""));
    }

    setError(null);
    setPending("credentials");
    if (registering) {
      try {
        const response = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        });
        if (response.status === 409) return fail("Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.", "email");
        if (response.status !== 201) {
          const body: unknown = await response.json().catch(() => null);
          return fail(body && typeof body === "object" && "error" in body && typeof body.error === "string" && body.error
            ? body.error : "Chưa thể tạo tài khoản. Vui lòng thử lại sau.");
        }
      } catch {
        return fail(networkError);
      }
    }

    try {
      const { email, password } = parsed.data;
      const result = await signIn("credentials", { email, password, redirect: false, redirectTo });
      if (result?.ok && !result.error && result.code !== "banned") {
        window.location.replace(redirectTo);
        return;
      }
      fail(authMessage(result?.code === "banned" ? "Banned" : result?.error));
    } catch {
      fail(networkError);
    }
    // Tài khoản đã được tạo, lần thử tiếp theo chỉ cần đăng nhập.
    if (registering) setCreated(true);
  }

  async function continueWithGoogle() {
    if (busy) return;
    setError(null);
    setPending("google");
    try {
      await signIn("google", { redirectTo });
      setPending(null);
    } catch {
      fail(networkError);
    }
  }

  function field(name: "name" | "email" | "password") {
    const invalid = error?.field === name;
    return {
      id: `${id}-${name}`, name, required: true, readOnly: busy,
      "aria-invalid": invalid,
      "aria-describedby": invalid ? `${id}-error` : registering && name === "password" ? `${id}-hint` : undefined,
    };
  }

  const alert = error && <p id={`${id}-error`} role="alert" className="flex items-start gap-2 text-sm leading-relaxed text-danger-text">
    <CircleAlert size={17} aria-hidden className="mt-0.5 shrink-0" />{error.message}
  </p>;

  return (
    <div className="min-w-0 self-center p-5 sm:p-8 lg:p-10 xl:p-12">
      <h1 id={`${id}-title`} className="page-title">{title}</h1>
      <p className="mt-2 text-base leading-relaxed text-muted-foreground">
        {created ? "Đã tạo tài khoản. Hãy đăng nhập để tiếp tục." : registering
          ? "Lưu từ mới và theo dõi tiến độ học của bạn."
          : "Tiếp tục học và ôn lại những từ bạn đã lưu."}
      </p>
      <form method="post" noValidate onSubmit={submit} aria-busy={busy} className="mt-6 space-y-4"
        onInput={() => { if (error) setError(null); }}>
        {registering && (
          <div className="space-y-2">
            <label htmlFor={`${id}-name`} className="block text-sm font-medium">Họ và tên</label>
            <div className="auth-field group">
              <UserRound aria-hidden size={18} className={iconClass} />
              <input {...field("name")} type="text" autoComplete="name" maxLength={80} className={inputClass} />
            </div>
            {error?.field === "name" && alert}
          </div>
        )}
        <div className="space-y-2">
          <label htmlFor={`${id}-email`} className="block text-sm font-medium">Email</label>
          <div className="auth-field group">
            <Mail aria-hidden size={18} className={iconClass} />
            <input {...field("email")} type="email" autoComplete={registering ? "email" : "username"}
              spellCheck={false} autoCapitalize="none" className={inputClass} />
          </div>
          {error?.field === "email" && alert}
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-password`} className="block text-sm font-medium">Mật khẩu</label>
          <div className="auth-field group">
            <LockKeyhole aria-hidden size={18} className={iconClass} />
            <input {...field("password")} type={showPassword ? "text" : "password"} className={`${inputClass} pr-12`}
              autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined}
              autoCapitalize="none" spellCheck={false} />
            <button type="button" aria-label={visibilityLabel} title={visibilityLabel} aria-controls={`${id}-password`}
              className="icon-button absolute top-1/2 right-0.5 -translate-y-1/2" disabled={busy} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
          {error?.field === "password" && alert}
          {registering && <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">Ít nhất 8 ký tự, tối đa 72 byte.</p>}
        </div>
        {!error?.field && alert}
        <button type="submit" className="action btn-3d hero-cta w-full" disabled={busy} aria-busy={pending === "credentials"}>
          {pending === "credentials" ? <><LoaderCircle size={18} aria-hidden="true" className="motion-safe:animate-spin" />{pendingLabel}</> : <>{title}<ArrowRight aria-hidden size={18} /></>}
        </button>
      </form>
      {googleEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex-1 border-t" />hoặc<span className="flex-1 border-t" />
          </div>
          <button type="button" className="action-secondary w-full" aria-busy={pending === "google"}
            onClick={continueWithGoogle} disabled={busy}>
            {pending === "google" ? <><LoaderCircle size={18} aria-hidden="true" className="motion-safe:animate-spin" />{pendingLabel}</>
              : <><GoogleIcon />Tiếp tục với Google</>}
          </button>
        </>
      )}
      <span className="sr-only" role="status">{busy && pendingLabel}</span>
      {!created && <p className="mt-6 text-center text-sm text-muted-foreground">
        {registering ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
        <Link className="study-link min-h-11" href={{ pathname: registering ? "/login" : "/register", query: { callbackUrl: redirectTo } }}>
          {registering ? "Đăng nhập" : "Đăng ký"}
        </Link>
      </p>}
    </div>
  );
}
