import { connection } from "next/server";
import { getCurrentSession } from "@/lib/auth-guard";
import { LandingPage } from "@/components/landing/LandingPage";
import { Dashboard } from "./dashboard/Dashboard";

export default async function Home() {
  await connection();
  const session = await getCurrentSession();
  return session?.user.status === "ACTIVE" ? <Dashboard /> : <LandingPage />;
}
