import type { ReactNode } from "react";
import { requireAdminPage } from "@/lib/auth-guard";
import { AdminNav } from "./AdminNav";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdminPage();
  return (
    <div className="min-w-0 space-y-6">
      <AdminNav />
      {children}
    </div>
  );
}
