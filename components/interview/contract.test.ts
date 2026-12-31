import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluationInput, hintContent, replySchema, turnInput, type InterviewMessage } from "./contract";
import { historyKey, readHistory } from "./history";

const config = { role: "Kỹ sư", persona: "friendly", hskLevel: "3-4", totalQuestions: 5 } as const;
const question = { role: "interviewer", content: "请介绍一下自己。" } as const;
const response = { role: "candidate", content: "我是一名工程师。" } as const;

test("Bắt đầu, gợi ý và trả lời cần đúng thứ tự, không cho phép truyền chủ tài khoản", () => {
  const start = { ...config, action: "start", currentQuestion: 0, history: [] };
  assert.ok(turnInput.safeParse(start).success);
  for (const extra of [{ userId: "other" }, { history: [question] }, { currentQuestion: 1 }, { answer: "extra" }, { totalQuestions: 6 }]) {
    assert.equal(turnInput.safeParse({ ...start, ...extra }).success, false);
  }
  const hint = { ...config, currentQuestion: 1, action: "hint", history: [question] };
  assert.ok(turnInput.safeParse(hint).success);
  assert.equal(turnInput.safeParse({ ...hint, answer: "extra" }).success, false);
  assert.equal(turnInput.safeParse({ ...hint, history: [response] }).success, false);
  assert.equal(turnInput.safeParse({ ...hint, action: "answer", answer: "  " }).success, false);
});

test("Chấm sớm từ một câu, chấm đủ 5/8 câu; không tính câu HR chưa trả lời", () => {
  for (const totalQuestions of [5, 8]) {
    const history: InterviewMessage[] = [];
    assert.equal(evaluationInput.safeParse({ ...config, currentQuestion: 0, history }).success, false);
    for (let currentQuestion = 1; currentQuestion <= totalQuestions; currentQuestion++) {
      history.push(question);
      const data = { ...config, currentQuestion, totalQuestions, history };
      assert.equal(evaluationInput.safeParse(data).success, false);
      assert.ok(turnInput.safeParse({ ...data, answer: response.content }).success);
      history.push(response);
      assert.ok(evaluationInput.safeParse(data).success);
    }
    assert.equal(turnInput.safeParse({ ...config, totalQuestions, history: [...history, question], currentQuestion: totalQuestions + 1, answer: response.content }).success, false);
  }
});

test("Không nhận Pinyin bị lẫn Hán tự hoặc từ khóa gợi ý trùng", () => {
  const word = { hanzi: "经验", pinyin: "jīngyàn", meaningVi: "kinh nghiệm" };
  assert.equal(hintContent.safeParse({ structure: "我有……", keywords: [word, word, word] }).success, false);
  assert.equal(replySchema.safeParse({ interviewerReply: question.content, pinyin: "qǐng 介绍", vietnameseTranslation: "Hãy giới thiệu.", quickTip: null }).success, false);
});

test("Lịch sử độc lập theo tài khoản, không làm hỏng trang nếu trình duyệt không có storage", () => {
  assert.notEqual(historyKey("a"), historyKey("b"));
  assert.deepEqual(readHistory("a"), []);
});
