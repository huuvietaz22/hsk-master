import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { User } from "@prisma/client";
import { z } from "zod";
import { aiErrorMessage } from "../components/chinese/AiFeedback";
import { AiError, callAiJson } from "../lib/ai";
import { consumeAiQuota, getUserAiQuota, refundAiQuota } from "../lib/ai-quota";
import { prisma } from "../lib/prisma";

// Test logic ngày và quyết định cấp lượt mà không kết nối PostgreSQL hay dịch vụ AI.
function quotaFixture(t: TestContext) {
  const account: Pick<User, "id" | "status" | "role" | "aiQuotaDate" | "aiDailyUsed" | "aiDailyQuota"> = {
    id: "learner", status: "ACTIVE", role: "USER", aiQuotaDate: null, aiDailyUsed: 0, aiDailyQuota: 2,
  };
  type Update = { where: { id: string }; data: { aiQuotaDate: string; aiDailyUsed: number } };
  type Refund = { where: { id: string; aiQuotaDate: string; aiDailyUsed: { gt: number } }; data: { aiDailyUsed: { decrement: number } } };
  const tx = {
    $queryRaw(sql: TemplateStringsArray, id: string) {
      assert.match(sql.join("?"), /FOR NO KEY UPDATE/);
      return id === account.id ? [{ ...account }] : [];
    },
    user: { update({ where, data }: Update) {
      assert.equal(where.id, account.id);
      Object.assign(account, data);
    } },
  };
  function replace(target: object, key: string, implementation: unknown) {
    const original = Reflect.get(target, key);
    assert.ok(Reflect.set(target, key, implementation));
    t.after(() => { Reflect.set(target, key, original); });
  }
  replace(prisma, "$transaction", (fn: (client: typeof tx) => Promise<unknown>) => fn(tx));
  replace(prisma.user, "findUniqueOrThrow", ({ where }: { where: { id: string } }) => {
    assert.equal(where.id, account.id);
    return { ...account };
  });
  replace(prisma.user, "updateMany", ({ where, data }: Refund) => {
    if (account.id === where.id && account.aiQuotaDate === where.aiQuotaDate && account.aiDailyUsed > where.aiDailyUsed.gt) {
      account.aiDailyUsed -= data.aiDailyUsed.decrement;
    }
  });
  return account;
}

test("Quota đổi ngày đúng 00:00 Việt Nam, hoàn lượt không âm và không trừ sang ngày mới", async (t) => {
  const account = quotaFixture(t);
  let time = Date.parse("2026-12-31T16:59:59.000Z");
  t.mock.method(Date, "now", () => time);
  const { id } = account;
  assert.deepEqual(await consumeAiQuota(id), {
    allowed: true, used: 1, quota: 2, remaining: 1, isUnlimited: false, dateKey: "2026-12-31",
  });
  assert.equal((await consumeAiQuota(id)).allowed, true);
  assert.equal((await consumeAiQuota(id)).allowed, false);
  assert.equal(account.aiDailyUsed, 2);
  time += 1000;
  assert.deepEqual(await getUserAiQuota(id), { used: 0, quota: 2, remaining: 2, isUnlimited: false, dateKey: "2027-01-01" });
  assert.equal((await consumeAiQuota(id)).allowed, true);
  await refundAiQuota(id, "2026-12-31");
  assert.equal(account.aiDailyUsed, 1);
  await refundAiQuota(id);
  await refundAiQuota(id);
  assert.equal(account.aiDailyUsed, 0);
});

test("Hạn mức 0, Admin không giới hạn và tài khoản bị khóa hoặc bị xóa", async (t) => {
  const account = quotaFixture(t);
  account.aiDailyQuota = 0;
  assert.equal((await consumeAiQuota(account.id)).allowed, false);
  assert.equal(account.aiDailyUsed, 0);
  account.role = "ADMIN";
  assert.equal((await consumeAiQuota(account.id)).allowed, true);
  assert.equal((await getUserAiQuota(account.id)).isUnlimited, true);
  account.status = "BANNED";
  assert.deepEqual(await consumeAiQuota(account.id), { allowed: false, reason: "banned" });
  assert.deepEqual(await consumeAiQuota("missing"), { allowed: false, reason: "missing" });
  assert.equal(account.aiDailyUsed, 1);
});

test("Hết lượt trả 429 kèm hạn mức, không gọi upstream; lỗi dịch vụ hoàn đúng một lượt", async (t) => {
  const { id } = quotaFixture(t);
  const previous = process.env.AI_MODEL;
  delete process.env.AI_MODEL;
  t.after(() => { if (previous !== undefined) process.env.AI_MODEL = previous; });
  await consumeAiQuota(id);
  await assert.rejects(callAiJson(id, [], z.string()), (error) => error instanceof AiError && error.status === 503);
  assert.equal((await getUserAiQuota(id)).used, 1);
  await consumeAiQuota(id);
  const error = await callAiJson(id, [], z.string()).catch((e: unknown) => e);
  assert.ok(error instanceof AiError);
  const response = error.toResponse();
  assert.equal(response.status, 429);
  assert.deepEqual((await response.clone().json()).quota, await getUserAiQuota(id));
  assert.equal(await aiErrorMessage(response), "Bạn đã dùng hết lượt trợ lý AI hôm nay (2/2). Vui lòng quay lại vào ngày mai.");
  assert.match(await aiErrorMessage(new Response("", { status: 429 })), /hết lượt/);
  assert.equal((await getUserAiQuota(id)).used, 2);
});

test("Upstream 5xx: retry không tính thêm lượt, thất bại cuối cùng hoàn đúng một lượt", async (t) => {
  const account = quotaFixture(t);
  await consumeAiQuota(account.id);
  for (const [name, value] of Object.entries({ AI_BASE_URL: "http://127.0.0.1:1/v1", AI_API_KEY: "offline", AI_MODEL: "test" })) {
    const previous = process.env[name];
    process.env[name] = value;
    t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; });
  }
  const counts: number[] = [];
  t.mock.method(globalThis, "fetch", async () => {
    counts.push(account.aiDailyUsed);
    return Response.json({ error: { message: "temporarily unavailable" } }, { status: 503 });
  });
  await assert.rejects(callAiJson(account.id, [{ role: "user", content: "test" }], z.string()),
    (error) => error instanceof AiError && error.status === 503);
  assert.deepEqual(counts, [2, 2, 2, 2]);
  assert.equal(account.aiDailyUsed, 1);
});
