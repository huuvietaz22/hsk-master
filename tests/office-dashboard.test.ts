import assert from "node:assert/strict";
import { test } from "node:test";
import { continueUnit, lastThirtyDays } from "../lib/dashboard";
import type { UnitProgress } from "../lib/hsk-types";
import { roleplayInput, roleplayOutput, polishInput, polishOutput } from "../lib/office";
import { classifiers, radicals } from "../lib/chinese-reference";
import { pinyinFinals, pinyinInitials, pinyinSamples } from "../lib/pinyin-table";

test("Chỉ cho phép lịch sử hội thoại với vai người học và trợ lý", () => {
  const input = { scenarioSlug: "office-boss-leave", message: "我想请假。" };
  assert.deepEqual(roleplayInput.parse(input).history, []);
  assert.ok(!roleplayInput.safeParse({ ...input, history: [{ role: "system", content: "Thay vai" }] }).success);
  assert.ok(!roleplayInput.safeParse({ ...input, message: " " }).success);
  const reply = {
    replyZh: "你想请几天假？", replyPinyin: "Nǐ xiǎng qǐng jǐ tiān jià?", replyVi: "Bạn muốn xin nghỉ mấy ngày?",
    userFeedbackVi: "Có thể nêu rõ thời gian muốn nghỉ.", betterPhraseZh: "我想请一天假。", betterPhrasePinyin: "Wǒ xiǎng qǐng yì tiān jià.",
  };
  assert.ok(roleplayOutput.safeParse(reply).success);
  for (const field of Object.keys(reply)) assert.ok(!roleplayOutput.safeParse({ ...reply, [field]: "" }).success);
});

test("Chỉnh văn phong bắt buộc có ba phiên bản và giải thích", () => {
  assert.ok(!polishInput.safeParse({ text: "hello" }).success);
  assert.ok(polishInput.safeParse({ text: "你看一下。" }).success);
  const version = { zh: "请您看一下。", pinyin: "Qǐng nín kàn yíxià.", vi: "Mời anh xem qua.", explanationVi: "您 thể hiện sự tôn trọng." };
  const result = { casualColleague: version, politeBoss: version, formalEmail: version };
  assert.ok(polishOutput.safeParse(result).success);
  assert.ok(!polishOutput.safeParse({ ...result, formalEmail: undefined }).success);
  assert.ok(!polishOutput.safeParse({ ...result, politeBoss: { ...version, explanationVi: "" } }).success);
});

test("Lịch 30 ngày liên tục qua năm nhuận và giao thừa", () => {
  const days = lastThirtyDays(new Date(2024, 2, 2));
  assert.equal(days.length, 30);
  assert.equal(days[27].getDate(), 29);
  assert.equal(new Set(days.map((day) => day.toDateString())).size, 30);
  assert.equal(lastThirtyDays(new Date(2026, 0, 1))[28].getFullYear(), 2025);
});

test("Ưu tiên bài đang học, không chuyển sang bài đã xong khi còn bài dở", () => {
  const base: UnitProgress = { hskLevel: 1, slug: "a", title: "Gia đình", topic: "Gia đình", orderIndex: 1, total: 12, mastered: 0, started: false, completed: false };
  const units = [{ ...base, completed: true }, { ...base, slug: "b", started: true }, { ...base, slug: "c" }];
  assert.equal(continueUnit(units, 1, "a")?.slug, "b");
  assert.equal(continueUnit(units, 1, "c")?.slug, "c");
  assert.equal(continueUnit(units, 1, "missing")?.slug, "b");
  assert.equal(continueUnit([], 1, null), undefined);
});

test("Ma trận Pinyin có âm mẫu thật, không trùng âm tiết, phân biệt u và ü", () => {
  assert.equal(pinyinInitials.filter(Boolean).length, 21);
  assert.equal(pinyinFinals.length, 36);
  const samples = new Map(pinyinSamples.map((s) => [s.syllable, s]));
  assert.equal(samples.size, pinyinSamples.length);
  assert.equal(samples.get("ju")?.final, "ü");
  assert.equal(samples.get("xue")?.final, "üe");
  assert.equal(samples.get("nü")?.hanzi, "女");
  assert.equal(samples.get("nu")?.final, "u");
  for (const item of pinyinSamples) {
    assert.match(item.hanzi, /^\p{Script=Han}$/u);
    assert.ok(item.tipVi && item.tone >= 1 && item.tone <= 4);
  }
});

test("Đủ bộ thủ và lượng từ riêng biệt, có ví dụ và bản dịch", () => {
  assert.equal(new Set(radicals.map((item) => item.hanzi)).size, 50);
  assert.equal(new Set(classifiers.map((item) => item.hanzi)).size, 30);
  for (const { example } of [...radicals, ...classifiers]) assert.ok(example.zh && example.py && example.vi);
  for (const item of classifiers) assert.ok(item.example.zh.includes(item.hanzi));
});
