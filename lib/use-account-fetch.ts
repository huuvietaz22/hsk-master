"use client";

import { useCallback } from "react";
import { useSession } from "next-auth/react";

// Gắn phiên đang hiển thị vào cả những thao tác có thể chạy muộn (lưu cài đặt, nộp bài, khôi phục).
export function useAccountFetch() {
  const { data } = useSession();
  const userId = data?.user.id;
  return useCallback((path: `/api/${string}`, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    headers.set("X-Expected-User", userId ?? "");
    return fetch(path, { ...init, headers });
  }, [userId]);
}
