import type { DefaultSession } from "next-auth";
import type { Role, UserStatus } from "@prisma/client";

declare module "next-auth" {
  interface User {
    role?: Role;
    status?: UserStatus;
  }

  interface Session {
    user: NonNullable<DefaultSession["user"]> & {
      id: string;
      role: Role;
      status: UserStatus;
    };
  }
}

// next-auth/jwt chỉ re-export; khai báo trực tiếp nơi định nghĩa JWT của Auth.js v5.
declare module "@auth/core/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    status?: UserStatus;
  }
}
