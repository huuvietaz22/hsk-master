import { redirect } from "next/navigation";
import { AuthForm } from "@/components/layout/AuthForm";
import { getCurrentSession } from "@/lib/auth-guard";
import { safeCallback } from "@/lib/auth-validation";

export const metadata = { title: "Đăng ký" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const [{ callbackUrl, error, code }, session] = await Promise.all([searchParams, getCurrentSession()]);
  const redirectTo = safeCallback(callbackUrl);
  if (session?.user.status === "ACTIVE") redirect(redirectTo);
  return <AuthForm mode="register" redirectTo={redirectTo} banned={session?.user.status === "BANNED"}
    initialError={code === "banned" ? "Banned" : error} />;
}
