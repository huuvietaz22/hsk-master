import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthSkeleton } from "@/components/layout/AuthSkeleton";
import { connection } from "next/server";
import { AuthForm } from "@/components/layout/AuthForm";
import { getCurrentSession } from "@/lib/auth-guard";
import { safeCallback } from "@/lib/auth-validation";

export const metadata = { title: "Đăng ký" };

export default function RegisterPage(props: PageProps<"/register">) {
  return <Suspense fallback={<AuthSkeleton />}><RegisterContent {...props} /></Suspense>;
}

async function RegisterContent({ searchParams }: PageProps<"/register">) {
  await connection();
  const [{ callbackUrl, error, code }, session] = await Promise.all([searchParams, getCurrentSession()]);
  const redirectTo = safeCallback(callbackUrl);
  if (session?.user.status === "ACTIVE") redirect(redirectTo);
  return <AuthForm mode="register" redirectTo={redirectTo} banned={session?.user.status === "BANNED"}
    initialError={code === "banned" ? "Banned" : error} />;
}
