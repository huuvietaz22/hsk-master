import assert from "node:assert/strict";
import { test } from "node:test";
import type { SrsCard } from "@prisma/client";
import { Rating, State } from "ts-fsrs";
import { gradePinyin } from "../lib/pinyin";
import { reviewXpDelta, xpRates } from "../lib/xp-rates";
import { claimAudio } from "../lib/audio";
import { parseReading } from "../lib/hsk-text";
import { initialCard, isMastered, scheduleReview, studyTime, studyWord } from "../lib/srs";
import { unit1 } from "../prisma/seed-data/unit-1";
import { unit2 } from "../prisma/seed-data/unit-2";

// Chỉ kiểm tra dữ liệu trong bộ nhớ, không tải PrismaClient hoặc kết nối cơ sở dữ liệu.
const { examples, ...entry } = unit1.vocabulary[0];
const word = { ...entry, id: 1, audioUrl: null, examplesJson: JSON.stringify(examples) };
const start = new Date("2026-10-11T02:00:00Z");

test("Lịch xem trước trùng lịch đã chấm sau khi khôi phục từng trạng thái FSRS", async () => {
  let stored: SrsCard = { id: 1, userId: "test-user", lastReview: null, ...await initialCard(1, word.hanzi, start) };
  const fresh = await studyWord({ ...word, srsCard: null }, start);
  assert.equal(fresh.mastered, false);
  assert.equal(fresh.intervals.length, 4);
  for (const grade of [Rating.Again, Rating.Hard, Rating.Good, Rating.Again, Rating.Easy]) {
    const now = stored.due;
    const preview = await studyWord({ ...word, srsCard: stored }, now);
    assert.equal(preview.isDue, true);
    if (!stored.reps) assert.deepEqual(preview.intervals, fresh.intervals);
    const next = await scheduleReview(stored, grade, now);
    assert.equal(next.reps, stored.reps + 1);
    assert.equal(next.lastReview?.getTime(), now.getTime());
    assert.equal((next.due.getTime() - now.getTime()) / 1000, preview.intervals.find((x) => x.grade === grade)?.seconds);
    assert.equal(isMastered(next), grade === Rating.Good || grade === Rating.Easy);
    stored = { ...stored, ...next };
    assert.equal((await studyWord({ ...word, srsCard: stored }, now)).isDue, false);
  }
  assert.equal(stored.state, State.Review);
  assert.equal(stored.lapses, 1);
});

test("XP của phiên ôn chỉ tính phần thay đổi số thẻ đang thuộc", () => {
  assert.equal(reviewXpDelta(false, false), xpRates.review);
  assert.equal(reviewXpDelta(false, true), xpRates.review + xpRates.mastered);
  assert.equal(reviewXpDelta(true, true), xpRates.review);
  assert.equal(reviewXpDelta(true, false), xpRates.review - xpRates.mastered);
});

test("Đọc theo dừng giọng mẫu, phát lại tắt micro và bỏ qua sự kiện cũ", () => {
  const stops: string[] = [];
  const sample = () => stops.push("mẫu");
  const releaseSample = claimAudio(sample);
  claimAudio(sample);
  const releaseMic = claimAudio(() => stops.push("micro"));
  assert.deepEqual(stops, ["mẫu"]);
  releaseSample();
  const releaseReplay = claimAudio(sample);
  releaseMic();
  releaseReplay();
  claimAudio(() => stops.push("kế tiếp"))();
  assert.deepEqual(stops, ["mẫu", "micro"]);
});

test("Cộng dồn phút học theo ngày, không làm tròn riêng từng thẻ", () => {
  const day = "2026-10-11";
  const one = studyTime(day, 15_000);
  const two = studyTime(day, 45_000, one.clock);
  const three = studyTime(day, 1_000, two.clock);
  assert.deepEqual([one.minutes, two.minutes, three.minutes], [1, 0, 1]);
  assert.equal(studyTime("2026-10-12", 5_000, three.clock).minutes, 1);
});

test("Pinyin: số thanh, thanh nhẹ, gõ liền, ü và ranh giới âm tiết", () => {
  for (const { toneNumbers } of [...unit1.vocabulary, ...unit2.vocabulary]) {
    assert.ok(gradePinyin(toneNumbers, toneNumbers, true).correct);
    assert.ok(gradePinyin(toneNumbers, toneNumbers.replace(/[1-5 ]/g, ""), false).correct);
  }
  assert.ok(gradePinyin("nü3 er2", "nv3 er2", true).correct);
  assert.ok(gradePinyin("nü3 er2", "nu:'er", false).correct);
  assert.ok(!gradePinyin("nü3 er2", "nu er", false).correct);
  assert.ok(!gradePinyin("ming2 zi5", "ming2 zi", true).correct);
  assert.ok(!gradePinyin("xian1", "xi'an", false).correct);
});

test("Tách câu thiếu words nhưng không âm thầm sửa dữ liệu sai", () => {
  const line = unit1.reading.paragraphs[0];
  const read = (words?: unknown[]) => parseReading(JSON.stringify({
    title: unit1.reading.title, paragraphs: [{ ...line, words }],
  })).paragraphs[0];
  assert.deepEqual(read(line.words).words, line.words);
  for (const value of [undefined, []]) {
    const generated = read(value).words;
    assert.equal(generated.map((w) => w.text).join(""), line.zh);
    assert.ok(generated.some((w) => w.toneNumbers.includes("ni3")));
  }
  assert.throws(() => read(line.words.slice(1)));
});
