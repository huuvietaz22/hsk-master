"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Popover } from "@base-ui/react/popover";
import { Ban, Check, Flower2, Leaf } from "lucide-react";
import { ambientLabels, useAmbientEffect, type AmbientMode } from "./AmbientEffectProvider";
import { useMotionReduced } from "./MotionProvider";

function ModeIcon({ mode }: { mode: AmbientMode }) {
  if (mode === "bamboo") return <Leaf size={19} aria-hidden className="text-success-text" />;
  if (mode === "sakura") return <Flower2 size={19} aria-hidden className="text-danger-text" />;
  if (mode === "off") return <Ban size={18} aria-hidden className="text-muted-foreground" />;
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" className="text-warning-text">
      <path d="m12 2 2.5 5 2-1-1 6 5-3-.5 3 2 1-6 4 1 2-5-1-5 1 1-2-6-4 2-1-.5-3 5 3-1-6 2 1Z M12 14v8" />
    </svg>
  );
}

export function AmbientEffectToggle({ compact = true }: { compact?: boolean }) {
  const { mode, setMode } = useAmbientEffect();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const reduced = useMotionReduced();
  if (path.startsWith("/exam") || path.startsWith("/interview")) return null;
  const label = `Hiệu ứng nền: ${ambientLabels[mode]}`;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger type="button" title={label} aria-label={label}
        className={`icon-button data-popup-open:bg-muted ${compact ? "" : "w-full justify-start gap-3 px-3 text-sm font-medium"}`}>
        <ModeIcon mode={mode} />{!compact && "Hiệu ứng nền"}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="end" sideOffset={10} collisionPadding={12} className="z-50">
          <Popover.Popup className="panel shell-overlay max-h-[var(--available-height)] w-56 max-w-[calc(100vw-2rem)] overflow-y-auto p-2 text-sm">
            <Popover.Title className="px-3 py-2 font-semibold">Hiệu ứng nền</Popover.Title>
            {(Object.keys(ambientLabels) as AmbientMode[]).map((choice) => (
              <button type="button" key={choice} aria-pressed={mode === choice}
                onClick={() => { setMode(choice); setOpen(false); }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 transition-colors hover:bg-muted aria-pressed:bg-primary-soft aria-pressed:font-semibold">
                <ModeIcon mode={choice} />{ambientLabels[choice]}
                {mode === choice && <Check aria-hidden size={16} className="ml-auto text-brand" />}
              </button>
            ))}
            {reduced && mode !== "off" && <p className="px-3 py-2 text-xs leading-relaxed text-muted-foreground">Lá và hoa rơi chậm hơn 50% vì thiết bị đang bật giảm chuyển động.</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
