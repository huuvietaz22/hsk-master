import { z } from "zod";

export const emailSchema = z.string({ error: "Hãy nhập email." }).trim().toLowerCase()
  .max(254, "Email quá dài.").pipe(z.email({ error: "Địa chỉ email không hợp lệ." }));

const password = z.string({ error: "Hãy nhập mật khẩu." }).min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .refine((value) => !!value.trim(), "Mật khẩu không thể chỉ gồm khoảng trắng.")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Mật khẩu vượt quá 72 byte. Hãy dùng mật khẩu ngắn hơn.");

export const profileNameSchema = z.strictObject({
  name: z.string({ error: "Hãy nhập tên hiển thị." }).trim()
    .min(2, "Tên hiển thị cần ít nhất 2 ký tự.").max(60, "Tên hiển thị tối đa 60 ký tự."),
});

export const changePasswordSchema = z.strictObject({
  currentPassword: password.optional(),
  newPassword: password,
});

export const credentialsSchema = z.object({ email: emailSchema, password });
export const registrationSchema = z.strictObject({
  name: z.string({ error: "Hãy nhập tên." }).trim().min(1, "Hãy nhập tên.").max(80, "Tên tối đa 80 ký tự."),
  email: emailSchema, password,
});

/** Chỉ cho phép quay lại trang nội bộ, không nhận URL tuyệt đối hay đường dẫn xác thực. */
export function safeCallback(value: string | string[] | undefined) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  try {
    const url = new URL(value, "https://local.invalid");
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== "https://local.invalid" || path.startsWith("//") || path.includes("\\") ||
      /^(?:\/login|\/register|\/api)(?:\/|$)/i.test(path)) return "/";
    return url.pathname + url.search + url.hash;
  } catch { return "/"; }
}
