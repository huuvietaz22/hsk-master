import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "./auth.config";

// Giữ quy ước middleware để chạy Edge; proxy của Next.js 16 chỉ dùng Node.js.
export default NextAuth(authConfig).auth((request) => {
  const { pathname, searchParams } = request.nextUrl;
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  const user = request.auth?.user;
  if (!user?.id || user.status === "BANNED") {
    const login = new URL("/login", request.url);
    if (!admin) {
      const query = new URLSearchParams(searchParams);
      query.delete("_rsc");
      login.searchParams.set("callbackUrl", pathname + (query.size ? `?${query}` : ""));
    }
    if (user?.status === "BANNED") login.searchParams.set("error", "Banned");
    return NextResponse.redirect(login);
  }
  if (admin && user.role !== "ADMIN") return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
});

// Các trang còn lại, tệp tĩnh và Auth.js được qua. API kiểm tra riêng để trả JSON 401/403.
export const config = {
  matcher: ["/hsk/review/:path*", "/exam/:path*", "/office/:path*", "/profile/:path*", "/admin/:path*"],
};
