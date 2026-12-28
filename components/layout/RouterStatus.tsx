"use client";

import { useEffect, useState } from "react";
import { CloudOff, RefreshCw, Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface Health {
  online: boolean;
  model: string;
  latencyMs: number;
}

export function RouterStatus({ compact = false }: { compact?: boolean }) {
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

  const status = checking ? "Đang kiểm tra" : health?.online ? "Sẵn sàng" : "Ngoại tuyến";
  const Icon = checking ? RefreshCw : health?.online ? Sparkles : CloudOff;
  return (
    <Tooltip>
      <TooltipTrigger className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border bg-card px-2 text-xs font-medium hover:bg-muted"
        aria-label={`Trợ lý AI: ${status}. ${health?.model ?? ""}. Kiểm tra lại`} aria-busy={checking} aria-disabled={checking}
        onClick={() => { if (!checking) setChecking(true); }}>
        <Icon aria-hidden size={17} className={cn("shrink-0", checking ? "motion-safe:animate-spin" : health?.online ? "text-success-text" : "text-muted-foreground")} />
        {!compact && <span className="wide-only">AI · {status}</span>}
      </TooltipTrigger>
      <TooltipContent side="right" className="block leading-5">
        <strong>Trợ lý AI · {status}</strong>
        {health && <p>{health.model || "Chưa có tên mô hình"} · {health.latencyMs} ms</p>}
        <p>Nhấn để kiểm tra lại</p>
      </TooltipContent>
    </Tooltip>
  );
}
