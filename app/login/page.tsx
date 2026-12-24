import { redirect } from "next/navigation";
import { AuthForm } from "@/components/layout/AuthForm";
import { getCurrentSession } from "@/lib/auth-guard";
import { safeCallback } from "@/lib/auth-validation";

export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ callbackUrl, error, code }, session] = await Promise.all([searchParams, getCurrentSession()]);
  const redirectTo = safeCallback(callbackUrl);
  // JWT ở middleware có thể vẫn ghi BANNED ngay sau khi tài khoản được mở khóa.
  if (session?.user.status === "ACTIVE") redirect(error === "Banned" ? "/" : redirectTo);
  return <AuthForm mode="login" redirectTo={redirectTo} banned={session?.user.status === "BANNED"}
    initialError={code === "banned" ? "Banned" : error} />;
}
