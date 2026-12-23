import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { aiErrorMessage } from "../components/chinese/AiFeedback";
import { pinyinSyllables, SentencePinyin } from "../components/chinese/Pinyin";
import { unit1 } from "../prisma/seed-data/unit-1";
import { unit2 } from "../prisma/seed-data/unit-2";
import { officeScenarios } from "../prisma/seed-data/office";

test("Phiên âm giữ dấu, đúng từng số thanh của từ vựng, bài đọc và hội thoại", () => {
  const units = [unit1, unit2];
  const lines = [...units.flatMap((u) => u.reading.paragraphs), ...officeScenarios.flatMap((s) => s.dialogue)];
  const words = [...units.flatMap((u) => u.vocabulary), ...lines.flatMap((s) => s.words)];
  const seen = new Set<string>();
  for (const { pinyin, toneNumbers } of words) {
    const html = renderToStaticMarkup(pinyinSyllables(pinyin.normalize("NFD"), toneNumbers, true));
    const classes = [...html.matchAll(/class="tone-([1-5])"/g)].map((m) => m[1]);
    assert.deepEqual(classes, toneNumbers.match(/[1-5]/g) ?? []);
    assert.equal(html.replace(/<[^>]+>/g, ""), pinyin.replace(/[ '’]/g, ""));
    assert.ok(!renderToStaticMarkup(pinyinSyllables(pinyin, toneNumbers, false)).includes("tone-"));
    classes.forEach((tone) => seen.add(tone));
  }
  assert.equal(seen.size, 5);
});

test("Phiên âm câu ví dụ giữ nguyên dấu câu, khoảng trắng và thanh nhẹ", () => {
  const text = "Tā shì wǒ de lǎoshī.";
  const html = renderToStaticMarkup(SentencePinyin({ text, colored: true }));
  assert.equal(html.replace(/<[^>]+>/g, ""), text);
  assert.match(html, /class="tone-5">de</);
  assert.equal(SentencePinyin({ text, colored: false }), text);
});

test("Thông báo AI bằng tiếng Việt kể cả khi proxy trả HTML thay vì JSON", async () => {
  const offline = "Không kết nối được với 9Router. Hãy kiểm tra dịch vụ và thử lại.";
  assert.equal(await aiErrorMessage(Response.json({ error: offline }, { status: 503 })), offline);
  assert.equal(await aiErrorMessage(new Response("<html>Unavailable</html>", { status: 503 })), offline);
  for (const status of [408, 504]) {
    assert.match(await aiErrorMessage(new Response("Gateway timeout", { status })), /9Router phản hồi quá lâu/);
  }
});
