import type { NextAuthConfig } from "next-auth";

// Middleware chỉ đọc JWT đã ký. Không nhập Prisma, bcrypt hay bất kỳ module Node nào ở đây.
const authConfig = {
  trustHost: true,
  pages: { signIn: "/login", error: "/login" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      // Không sao chép session do trình duyệt gửi khi gọi update().
      if (user?.id) {
        token.id = user.id;
        token.role = user.role ?? "USER";
        token.status = user.status ?? "ACTIVE";
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id ?? token.sub ?? "";
      session.user.role = token.role === "ADMIN" ? "ADMIN" : "USER";
      session.user.status = token.status === "BANNED" ? "BANNED" : "ACTIVE";
      return session;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
