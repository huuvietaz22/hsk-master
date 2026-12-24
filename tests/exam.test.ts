import assert from "node:assert/strict";
import { test } from "node:test";
import { exams } from "../prisma/seed-data/exams";
import { InvalidSubmission, markExam, publicPaper, submissionSchema } from "../lib/exam";
import { deepExplanation, explainRequest, writingGrade, writingRequest } from "../lib/exam-ai";
import { gradeReceipt } from "../lib/exam-receipt";
import { writingPrompt } from "../lib/exam-types";
import { jsonSchemas } from "../lib/types";

// Không dùng Prisma, không gọi AI. Bài kiểm tra chỉ đọc nội dung seed trong bộ nhớ.
const papers = exams.map(({ sections, ...exam }, index) => ({
  exam: { id: index + 1, ...exam, sectionsJson: JSON.stringify(sections) }, sections,
}));
const [hsk1, hsk3] = papers;

test("Đề công khai không có đáp án, bài mẫu, giải thích hoặc nội dung lời thoại trong URL", () => {
  for (const { exam, sections } of papers) {
    const paper = publicPaper(exam, sections, "full");
    const serialized = JSON.stringify(paper);
    assert.doesNotMatch(serialized, /"answer"|"explanationVi"|"transcriptZh"|[?&]text=/);
    for (const { transcriptZh } of sections.listening) assert.ok(!serialized.includes(transcriptZh));
    assert.equal(paper.questions.length, 10);
    const reading = publicPaper(exam, sections, "reading");
    assert.equal(reading.questions.length, sections.reading.length);
    assert.ok(reading.questions.every((q) => q.skill === "reading"));
  }
});

test("Chấm trọn đề và từng kỹ năng, kể cả câu bỏ trống, bằng đáp án phía máy chủ", () => {
  const { exam, sections } = hsk1;
  const answers = Object.fromEntries(sections.listening.map((q) => [q.id, q.answer]));
  answers[sections.reading[0].id] = sections.reading[0].answer;
  const { result, mistakes, data } = markExam("student", exam, sections, submissionSchema.parse({ mode: "full", answers, elapsedSeconds: 72 }));
  assert.equal(result.scoreTotal, 120);
  assert.equal(result.maxScore, 200);
  assert.equal(mistakes.length, 4);
  assert.equal(new Set(mistakes.map((item) => item.refKey)).size, 4);
  assert.equal(jsonSchemas.contentJson.parse(JSON.parse(mistakes[0].contentJson)).userAnswer, null);
  assert.equal(Object.keys(jsonSchemas.userAnswersJson.parse(JSON.parse(data.userAnswersJson))).length, 10);
  const practice = markExam("student", exam, sections, submissionSchema.parse({ mode: "reading", answers: {}, elapsedSeconds: 5 }));
  assert.equal(practice.result.maxScore, 100);
  assert.equal(practice.mistakes.length, 5);
  assert.deepEqual(Object.keys(practice.result.scoreBreakdown), ["reading"]);
  assert.equal(practice.mistakes[1].refKey, mistakes[0].refKey);
});

test("Không nhận điểm tự khai, đáp án ngoài đề hay kỹ năng không tồn tại", () => {
  const { exam, sections } = hsk1;
  const input = { mode: "listening", elapsedSeconds: 1, answers: {} };
  assert.equal(submissionSchema.safeParse({ ...input, scoreTotal: 100 }).success, false);
  for (const invalid of [{ mode: "writing" }, { answers: { [sections.reading[0].id]: sections.reading[0].answer } },
    { answers: { [sections.listening[0].id]: "Không có trong lựa chọn" } }]) {
    assert.throws(() => markExam("student", exam, sections, submissionSchema.parse({ ...input, ...invalid })), InvalidSubmission);
  }
});

test("Chấm Viết: chuẩn hóa thang điểm, từ chối thay đổi bài làm, điểm và nhận xét", () => {
  const previous = process.env.AI_API_KEY;
  process.env.AI_API_KEY = "exam-test-only";
  try {
    const { exam, sections } = hsk3;
    const item = sections.writing[1];
    const answer = "我去学校昨天。";
    const grade = writingGrade.parse({ score: 7, maxScore: 10,
      corrections: [{ original: answer, fixed: "我昨天去学校。", reasonVi: "Đặt thời gian trước động từ." }],
      overallFeedbackVi: "Chú ý trật tự từ.", upgradedVersionZh: "我昨天去学校。", upgradedVersionVi: "Hôm qua tôi đến trường." });
    const receipt = gradeReceipt("student", 3, writingPrompt(item), answer, grade);
    const input = { mode: "writing", elapsedSeconds: 80, answers: { [item.id]: answer },
      aiFeedback: { [item.id]: grade }, receipts: { [item.id]: receipt } };
    const { result } = markExam("student", exam, sections, submissionSchema.parse(input));
    assert.throws(() => markExam("other-student", exam, sections, submissionSchema.parse(input)), InvalidSubmission);
    assert.equal(result.scoreTotal, 35); // Câu đầu bỏ trống, câu còn lại đạt 7/10.
    assert.equal(result.review.length, 2);
    assert.equal(result.aiFeedback[item.id].corrections.length, 1);
    for (const invalid of [{ receipts: {} }, { answers: { [item.id]: "你好。" } },
      { aiFeedback: { [item.id]: { ...grade, score: 10 } } }, { aiFeedback: {} }]) {
      assert.throws(() => markExam("student", exam, sections, submissionSchema.parse({ ...input, ...invalid })), InvalidSubmission);
    }
    assert.equal(writingGrade.safeParse({ ...grade, score: 12 }).success, false);
    assert.equal(writingGrade.safeParse({ ...grade, corrections: [{ fixed: "我昨天去学校。" }] }).success, false);
    assert.equal(writingRequest.safeParse({ hskLevel: 2, prompt: item.question, userAnswer: answer }).success, false);
  } finally {
    if (previous === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previous;
  }
});

test("Giải thích sâu chấp nhận câu bỏ trống, yêu cầu đủ bốn phần tiếng Việt", () => {
  const q = hsk1.sections.listening[0];
  const request = { hskLevel: 1, skill: "listening", question: q.question, options: q.options,
    contextZh: q.transcriptZh, userAnswer: null, correctAnswer: q.answer };
  assert.ok(explainRequest.safeParse(request).success);
  assert.ok(!explainRequest.safeParse({ ...request, userAnswer: q.answer }).success);
  assert.ok(!deepExplanation.safeParse({ explanationVi: q.explanationVi }).success);
});
