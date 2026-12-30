"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAccountFetch } from "@/lib/use-account-fetch";
import { useTheme } from "@/components/layout/ThemeProvider";

export function BackupButton({ className, secondary = false }: { className?: string; secondary?: boolean }) {
  const { flushSettings } = useTheme();
  const accountFetch = useAccountFetch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  async function download() {
    setBusy(true);
    setError(false);
    try {
      await flushSettings();
      const response = await accountFetch("/api/backup/export", { cache: "no-store" });
      if (!response.ok) throw new Error();
      const file = await response.blob();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("Content-Disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "hsk-master-backup.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <button type="button" disabled={busy} onClick={download} className={cn(secondary ? "action-secondary" : "action", className)}>
        {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Download size={17} />}
        {busy ? "Đang tạo bản sao…" : "Tải bản sao lưu"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">Không thể tải bản sao lưu. Hãy thử lại.</p>}
    </div>
  );
}
