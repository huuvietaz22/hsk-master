"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function SignOutButton({ redirectTo = "/" }: { redirectTo?: string }) {
  const { flushSettings } = useTheme();
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function logout() {
    setState("pending");
    try {
      await flushSettings();
      await signOut({ redirectTo });
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <button type="button" onClick={logout} disabled={state === "pending"}
        className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-destructive hover:bg-primary-soft disabled:opacity-60">
        <LogOut size={18} aria-hidden="true" />{state === "pending" ? "Đang đăng xuất…" : "Đăng xuất"}
      </button>
      {state === "failed" && <p role="alert" className="px-3 py-2 text-sm text-destructive">Chưa thể đăng xuất. Vui lòng thử lại.</p>}
    </>
  );
}
