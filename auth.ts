import NextAuth, { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { compare } from "bcryptjs";
import authConfig from "./auth.config";
import { prisma } from "@/lib/prisma";
import { credentialsSchema } from "@/lib/auth-validation";
import { googleCredentials } from "@/lib/auth-providers";

class BannedAccount extends CredentialsSignin {
  code = "banned";
}

const providers: NextAuthConfig["providers"] = [
  Credentials({
    credentials: { email: { type: "email" }, password: { type: "password" } },
    async authorize(input) {
      const parsed = credentialsSchema.safeParse(input);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, image: true, role: true, status: true, passwordHash: true },
      });
      if (!user?.passwordHash || !(await compare(password, user.passwordHash))) return null;
      if (user.status === "BANNED") throw new BannedAccount();
      return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role, status: user.status };
    },
  }),
];

const google = googleCredentials();
if (google) providers.push(Google(google));

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    ...authConfig.callbacks,
    signIn({ user, account, profile }) {
      if (user.status === "BANNED") return "/login?error=Banned";
      return account?.provider !== "google" || (!!user.email && profile?.email_verified === true);
    },
    async jwt(input) {
      const token = authConfig.callbacks.jwt(input);
      if (input.user) return token;
      const id = token.id ?? token.sub;
      if (!id) return null;
      // Một JWT cũ không được phép giữ quyền khi quản trị viên khóa hoặc hạ quyền tài khoản.
      const current = await prisma.user.findUnique({
        where: { id }, select: { id: true, role: true, status: true, name: true, email: true, image: true },
      });
      if (!current) return null;
      // Khi seed nâng quyền, một phiên USER đã phát trước đó phải đăng nhập lại bằng thông tin mới.
      if (current.role === "ADMIN" && token.role !== "ADMIN") return null;
      return { ...token, id, role: current.role, status: current.status, name: current.name, email: current.email, picture: current.image };
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;
      await prisma.userSettings.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
    },
  },
});
