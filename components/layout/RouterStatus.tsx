"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface Health {
  online: boolean;
  model: string;
  latencyMs: number;
}

export function RouterStatus() {
  const [health, setHealth] = useState<Health>();
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch("/api/ai/health", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const result: Health = await response.json();
        if (!controller.signal.aborted) setHealth(result);
      } catch {
        if (!controller.signal.aborted) setHealth({ online: false, model: "", latencyMs: 0 });
      } finally {
        if (!controller.signal.aborted) setChecking(false);
      }
    }
    void check();
    return () => controller.abort();
  }, [checking]);

  const status = checking ? "Đang kiểm tra" : health?.online ? "Đã kết nối" : "Mất kết nối";
  return (
    <Tooltip>
      <TooltipTrigger className="inline-flex h-9 items-center gap-2 rounded-full border bg-card px-2.5 text-xs font-medium hover:bg-muted"
        aria-label={`9Router: ${status}. ${health?.model ?? ""}. Kiểm tra lại`} aria-busy={checking}
        onClick={() => setChecking(true)}>
        <span aria-hidden="true" className={cn("size-2 rounded-full", checking ? "bg-warning" : health?.online ? "bg-success" : "bg-destructive")} />
        <span className="max-[410px]:hidden">9Router</span>
        <span className="hidden w-32 truncate border-l pl-2 text-left font-mono text-xs leading-relaxed text-muted-foreground lg:block xl:w-40">
          {health?.model || (checking ? "Đang kiểm tra…" : "Chưa kết nối")}
        </span>
        <RefreshCw size={13} className={cn("text-muted-foreground", checking && "animate-spin")} />
      </TooltipTrigger>
      <TooltipContent side="bottom" className="block leading-5">
        <strong>9Router · {status}</strong>
        {health && <p>{health.model || "Chưa có tên mô hình"} · {health.latencyMs} ms</p>}
        <p>Nhấn để kiểm tra lại</p>
      </TooltipContent>
    </Tooltip>
  );
}
