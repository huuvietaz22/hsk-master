import { z } from "zod";

export const preferencesSchema = z.strictObject({
  theme: z.enum(["light", "dark"]),
  showPinyin: z.boolean(),
  showToneColors: z.boolean(),
  showTranslation: z.boolean(),
  dailyGoalMinutes: z.int().min(1).max(1440),
  targetHskLevel: z.int().min(1).max(6),
});
