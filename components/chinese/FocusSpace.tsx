"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { dialogIsOpen } from "@/lib/shortcuts";

/** Thu gọn khung ứng dụng tại chỗ, không remount bộ thẻ hoặc trình phát. */
export function FocusSpace({ children, title, backLink }: { children: ReactNode; title: string; backLink: ReactNode }) {
  const [focused, setFocused] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focused) return;
    const shell = button.current?.closest(".app-shell");
    shell?.setAttribute("data-study-focus", "true");
    function exit(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || dialogIsOpen()) return;
      setFocused(false);
      button.current?.focus();
    }
    window.addEventListener("keydown", exit);
    return () => {
      shell?.removeAttribute("data-study-focus");
      window.removeEventListener("keydown", exit);
    };
  }, [focused]);
  const Icon = focused ? Minimize2 : Maximize2;
  return (
    <div className="min-w-0 space-y-3 sm:space-y-5">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3">
        <div className="text-sm">{backLink}</div>
        <button ref={button} type="button" aria-pressed={focused} onClick={() => setFocused(!focused)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 text-sm font-medium text-brand hover:bg-primary-soft">
          <Icon size={16} aria-hidden />{focused ? "Thoát tập trung" : "Tập trung"}
          {focused && <kbd className="hidden rounded-md border bg-muted px-1.5 text-xs text-muted-foreground sm:inline">Esc</kbd>}
        </button>
        <h1 className="page-title col-span-full wrap-anywhere">{title}</h1>
      </header>
      {children}
    </div>
  );
}
