import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/layout/AuthSkeleton";
import { connection } from "next/server";
import { AuthForm } from "@/components/layout/AuthForm";
import { getCurrentSession } from "@/lib/auth-guard";
import { safeCallback } from "@/lib/auth-validation";

export const metadata = { title: "Đăng nhập" };

export default function LoginPage(props: PageProps<"/login">) {
  return <Suspense fallback={<AuthSkeleton />}><LoginContent {...props} /></Suspense>;
}

async function LoginContent({ searchParams }: PageProps<"/login">) {
  await connection();
  const [{ callbackUrl, error, code }, session] = await Promise.all([searchParams, getCurrentSession()]);
  const redirectTo = safeCallback(callbackUrl);
  // JWT ở middleware có thể vẫn ghi BANNED ngay sau khi tài khoản được mở khóa.
  if (session?.user.status === "ACTIVE") redirect(error === "Banned" ? "/" : redirectTo);
  return <AuthForm mode="login" redirectTo={redirectTo} banned={session?.user.status === "BANNED"}
    initialError={code === "banned" ? "Banned" : error} />;
}
