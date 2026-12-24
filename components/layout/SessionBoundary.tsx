"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import type { Session } from "next-auth";
import { useSession } from "next-auth/react";

export function SessionBoundary({ initialUser, children }: { initialUser?: Session["user"]; children: ReactNode }) {
  const { data, status, update } = useSession();
  const [owner] = useState(initialUser);
  const [invalidated, setInvalidated] = useState(false);
  const initialId = owner?.id;
  const matchesOwner = (user?: Session["user"]) =>
    user?.id === initialId && user?.role === owner?.role && user?.status === owner?.status;
  const changed = invalidated || !matchesOwner(initialUser) || (status !== "loading" && !matchesOwner(data?.user));

  // Không dùng lại dữ liệu trang, bộ nhớ đệm hoặc thao tác đang chờ của tài khoản trước.
  useEffect(() => {
    if (changed) window.location.reload();
  }, [changed]);

  const refresh = useEffectEvent(() => { void update(); });
  useEffect(() => {
    // Auth.js đồng bộ đăng xuất nhưng bỏ qua việc kiểm tra phiên null khi đổi thẻ.
    // Khi đăng nhập (kể cả Google), các thẻ khác tự xác minh phiên với máy chủ.
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("hsk:login") : null;
    channel?.postMessage(initialId ?? null);
    channel?.addEventListener("message", (event) => {
      if (event.data !== (initialId ?? null)) setInvalidated(true);
    });
    if (!initialId) window.addEventListener("focus", refresh);
    function restore(event: PageTransitionEvent) {
      if (event.persisted) setInvalidated(true);
    }
    window.addEventListener("pageshow", restore);
    return () => {
      channel?.close();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", restore);
    };
  }, [initialId]);

  return changed ? <div role="status" className="grid min-h-dvh place-items-center text-sm text-muted-foreground">Đang cập nhật phiên đăng nhập…</div> : children;
}
