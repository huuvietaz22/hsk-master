import assert from "node:assert/strict";
import { test } from "node:test";
import { forecast, lessonPlan } from "../app/dashboard/progress";
import { skillBreakdown } from "../app/dashboard/skills";
import { dashboardGoal, goalCookie } from "../app/dashboard/goals";

test("Mục tiêu cá nhân không nhận mã người dùng, không nhập nhằng với số phút", () => {
  const valid = { targetHskLevel: 6, dailyWords: 10 };
  assert.ok(dashboardGoal.safeParse(valid).success);
  for (const override of [{ userId: "other" }, { dailyGoalMinutes: 30 }, { dailyWords: 0 }, { dailyWords: 1.5 }, { targetHskLevel: 7 }]) {
    assert.equal(dashboardGoal.safeParse({ ...valid, ...override }).success, false);
  }
  assert.notEqual(goalCookie("learner-a"), goalCookie("learner-b"));
});

test("Dự báo làm tròn lên, xử lý chuyển năm, đủ từ và chưa có học liệu", () => {
  const goal = { level: 1, total: 150, learned: 139 };
  assert.deepEqual(forecast(goal, 10, "2026-12-30"), { days: 2, remaining: 11, date: "2027-01-01" });
  assert.equal(forecast({ ...goal, learned: 150 }, 10, "2026-12-30")?.days, 0);
  assert.equal(forecast({ ...goal, total: 0 }, 10, "2026-12-30"), null);
  assert.equal(forecast(goal, 0, "2026-12-30"), null);
});

test("Ưu tiên bài gần nhất chưa hoàn thành, sau đó dùng lịch ôn của tài khoản", () => {
  const units = ["a", "b", "c", "d"].map((slug, orderIndex) => ({
    slug, orderIndex, title: slug, topic: slug, hskLevel: 2, completed: slug === "a", started: slug !== "d", total: 8, mastered: 0,
  }));
  assert.equal(lessonPlan(units, "b", "c").resume?.slug, "b");
  assert.equal(lessonPlan(units, "a", "c").resume?.slug, "c");
  assert.equal(lessonPlan(units, null, "b").next?.slug, "d");
  assert.equal(lessonPlan(units, "d", "c").newCount, 0);
  assert.equal(lessonPlan([], null, null).completed, false);
});

test("Điểm theo kỹ năng cộng đúng mẫu số, phân biệt điểm 0 và thiếu dữ liệu", () => {
  const attempts = [
    { scoreBreakdownJson: '{"listening":{"score":10,"maxScore":20},"reading":{"score":0,"maxScore":100}}' },
    { scoreBreakdownJson: '{"listening":{"score":80,"maxScore":100}}' },
    { scoreBreakdownJson: 'not json' },
  ];
  const { skills, weakest } = skillBreakdown(attempts, 5, 3);
  assert.deepEqual(skills.map((skill) => skill.percent), [60, 75, 0, null]);
  assert.equal(weakest?.key, "reading");
  assert.equal(skillBreakdown([], 0, 0).weakest, null);
});
