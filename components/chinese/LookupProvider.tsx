"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

import { LookupDrawer } from "@/components/chinese/LookupDrawer";
import { useStudyUserId } from "@/components/chinese/StudyAccess";
import { Sheet } from "@/components/ui/sheet";

interface LookupActions {
  openLookup(hanzi: string): void;
  closeLookup(): void;
}

const LookupContext = createContext<LookupActions | null>(null);

export function useLookup() {
  const lookup = useContext(LookupContext);
  if (!lookup) throw new Error("Cần đặt thành phần tra từ bên trong LookupProvider.");
  return lookup;
}

export function LookupProvider({ children }: { children: ReactNode }) {
  const userId = useStudyUserId() ?? null;
  const [entry, setEntry] = useState<{ hanzi: string; userId: string | null } | null>(null);
  const [open, setOpen] = useState(false);
  const actions = useMemo<LookupActions>(() => ({
    openLookup(text) {
      if (!/\p{Script=Han}/u.test(text)) return;
      setEntry({ hanzi: text.trim(), userId });
      setOpen(true);
    },
    // Giữ nguyên nội dung đến khi hiệu ứng đóng của Sheet kết thúc.
    closeLookup() {
      setOpen(false);
    },
  }), [userId]);

  // Hủy cả yêu cầu tra từ đang chờ lẫn trạng thái lưu thẻ khi đổi tài khoản.
  if (entry && entry.userId !== userId) setEntry(null);

  return (
    <LookupContext.Provider value={actions}>
      {children}
      {entry && <Sheet open={open} onOpenChange={setOpen}>
        <LookupDrawer hanzi={entry.hanzi} onLogin={actions.closeLookup} />
      </Sheet>}
    </LookupContext.Provider>
  );
}
