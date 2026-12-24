import { prisma } from "./prisma";

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId, status: "ACTIVE" },
    select: {
      name: true, email: true, role: true, passwordHash: true,
      accounts: { where: { provider: "google" }, select: { provider: true }, take: 1 },
    },
  });
  if (!user) return null;
  return {
    name: user.name, email: user.email, role: user.role,
    hasPassword: !!user.passwordHash, googleLinked: user.accounts.length > 0,
  };
}

export type Profile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;
