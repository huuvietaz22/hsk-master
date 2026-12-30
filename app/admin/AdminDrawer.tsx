"use client";

import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

export function AdminDrawer({ title, description, busy = false, onClose, children }: {
  title: string; description: string; busy?: boolean; onClose: () => void; children: ReactNode;
}) {
  return (
    <Sheet open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <SheetContent side="right" showCloseButton={!busy}
        className="admin-drawer min-w-0 gap-0 overflow-hidden bg-card p-0 text-foreground data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <header className="shrink-0 space-y-1.5 border-b bg-primary-soft py-5 pr-14 pl-5">
          <SheetTitle className="text-xl font-bold">{title}</SheetTitle>
          <SheetDescription className="line-clamp-3 text-sm wrap-anywhere text-muted-foreground">{description}</SheetDescription>
        </header>
        {children}
      </SheetContent>
    </Sheet>
  );
}
