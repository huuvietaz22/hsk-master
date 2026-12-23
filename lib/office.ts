import { z } from "zod";
import type { OfficeCategory } from "@prisma/client";

export const officeCategories = {
  WeChat: "WeChat", Email: "Thư điện tử", Meeting: "Cuộc họp", Boss: "Cấp trên",
  Colleague: "Đồng nghiệp", Negotiation: "Đàm phán",
} satisfies Record<OfficeCategory, string>;

const text = z.string().trim().min(1);
const chinese = text.regex(/\p{Script=Han}/u);
export const roleplayInput = z.strictObject({
  scenarioSlug: text.max(150),
  history: z.array(z.strictObject({
    role: z.enum(["user", "assistant"]), content: text.max(2000),
  })).max(20).default([]),
  message: text.max(1500),
});
export const roleplayOutput = z.strictObject({
  replyZh: chinese.max(2000), replyPinyin: text.max(8000), replyVi: text.max(6000),
  userFeedbackVi: text.max(4000), betterPhraseZh: chinese.max(2000), betterPhrasePinyin: text.max(8000),
});
export type RoleplayReply = z.infer<typeof roleplayOutput>;

export const polishInput = z.strictObject({ text: chinese.max(1500), context: z.string().trim().max(1000).default("") });
const version = z.strictObject({
  zh: chinese.max(2000), pinyin: text.max(8000), vi: text.max(6000), explanationVi: text.max(3000),
});
export const polishOutput = z.strictObject({ casualColleague: version, politeBoss: version, formalEmail: version });
export type PolishResult = z.infer<typeof polishOutput>;
