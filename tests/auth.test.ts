// Khởi tạo AsyncLocalStorage giống Next trước khi nạp module middleware trong Node test runner.
import "next/dist/server/node-environment-baseline";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test, type TestContext } from "node:test";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import nextHeaders from "next/headers";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { compare, getRounds, hash } from "bcryptjs";
import { POST as register } from "../app/api/auth/register/route";
import { credentialsSchema, registrationSchema, safeCallback } from "../lib/auth-validation";
import { googleCredentials } from "../lib/auth-providers";
import { getHskOverview } from "../lib/hsk";
import { prisma } from "../lib/prisma";

const profile = { name: "  Học viên  ", email: " LEARNER@example.test ", password: "HọcTiếngTrung" };
const origin = "http://localhost:3000";
const testSecret = randomUUID();

// Prisma tạo các phương thức qua Proxy nên mock.method không tìm được descriptor.
function stub<Args extends unknown[]>(t: TestContext, target: object, method: string, fn: (...args: Args) => unknown) {
  const previous = Reflect.get(target, method);
  assert.ok(Reflect.set(target, method, fn));
  t.after(() => { Reflect.set(target, method, previous); });
}

function setEnv(t: TestContext, key: string, value: string) {
  const previous = process.env[key];
  process.env[key] = value;
  t.after(() => {
    if (previous === undefined) delete process.env[key];
    else process.env[key] = previous;
  });
}

test("Chuẩn hóa họ tên và email, không nhận quyền hay mật khẩu bị bcrypt cắt bớt", () => {
  assert.deepEqual(registrationSchema.parse(profile), { ...profile, name: "Học viên", email: "learner@example.test" });
  for (const invalid of [{ name: "  " }, { email: "email" }, { password: "1234567" }, { password: "        " },
    { password: "学".repeat(25) }, { role: "ADMIN" }, { status: "ACTIVE" }, { aiDailyQuota: 999 }]) {
    assert.equal(registrationSchema.safeParse({ ...profile, ...invalid }).success, false);
  }
  assert.ok(credentialsSchema.safeParse({ ...profile, password: "学".repeat(24), csrfToken: "form" }).success);
});

test("Chỉ quay lại trang nội bộ và giữ chuỗi truy vấn sau đăng nhập", () => {
  const target = "/exam/hsK-1?mode=reading&part=2#start";
  assert.equal(safeCallback(target), target);
  for (const invalid of [undefined, [target], "https://example.test/", "//example.test", "/\\example.test", "/%2fexample.test",
    "/register?next=x", "/path/../login", "/api/auth/signout", "/%zz"]) {
    assert.equal(safeCallback(invalid), "/");
  }
});

async function checkRoute(path: string, cookie = "") {
  const request = new NextRequest(`${origin}${path}`, { headers: { cookie, host: "localhost:3000", "x-forwarded-proto": "http" } });
  const { default: middleware } = await import("../middleware");
  const response = await middleware(request, { params: Promise.resolve({}) });
  assert.ok(response instanceof Response);
  return response.headers.get("location");
}

test("Middleware chỉ chặn khu vực cá nhân, giữ callback và không chuyển API sang HTML", async (t) => {
  setEnv(t, "AUTH_SECRET", testSecret);
  setEnv(t, "AUTH_TRUST_HOST", "true");
  const { config } = await import("../middleware");
  const matches = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });
  for (const url of ["/", "/login", "/register", "/hsk", "/hsk/unit-1", "/toolbox", "/api/auth/session", "/api/ai/health", "/api/audio", "/api/settings"]) {
    assert.equal(matches(url), false, url);
  }
  for (const url of ["/exam", "/exam/1", "/office", "/office/scenario", "/profile", "/hsk/review", "/admin", "/admin/users"]) {
    assert.equal(matches(url), true, url);
  }
  assert.equal(await checkRoute("/admin/users"), `${origin}/login`);
  const login = new URL((await checkRoute("/office?tab=polish&_rsc=abc"))!);
  assert.equal(login.pathname, "/login");
  assert.equal(login.searchParams.get("callbackUrl"), "/office?tab=polish");
});

test("Google chỉ được bật khi có cả hai biến môi trường", (t) => {
  setEnv(t, "AUTH_GOOGLE_ID", "");
  setEnv(t, "AUTH_GOOGLE_SECRET", "secret");
  assert.equal(googleCredentials(), null);
  process.env.AUTH_GOOGLE_ID = "client";
  assert.deepEqual(googleCredentials(), { clientId: "client", clientSecret: "secret" });
  process.env.AUTH_GOOGLE_SECRET = "  ";
  assert.equal(googleCredentials(), null);
});

test("Đăng ký tạo USER và thiết lập trong cùng giao dịch, báo trùng email bằng tiếng Việt", async (t) => {
  let existing = false;
  let transactions = 0;
  let savedHash = "";
  let settingsOwner = "";
  stub(t, prisma.user, "findUnique", () => existing ? { id: "learner" } : null);
  const transaction = {
    user: { create({ data }: { data: { name: string; email: string; role: string; passwordHash: string } }) {
      assert.equal(data.name, "Học viên");
      assert.equal(data.email, "learner@example.test");
      assert.equal(data.role, "USER");
      assert.ok(!("password" in data));
      savedHash = data.passwordHash;
      return { id: "learner" };
    } },
    userSettings: { create({ data }: { data: { userId: string } }) { settingsOwner = data.userId; } },
  };
  stub(t, prisma, "$transaction", (run: (tx: typeof transaction) => Promise<void>) => {
    transactions++;
    return run(transaction);
  });
  const post = (data: unknown) => register(new Request(`${origin}/api/auth/register`, { method: "POST", body: JSON.stringify(data) }));
  assert.equal((await post({ ...profile, role: "ADMIN" })).status, 400);
  assert.equal(transactions, 0);
  assert.equal((await post(profile)).status, 201);
  assert.equal(settingsOwner, "learner");
  assert.equal(getRounds(savedHash), 12);
  assert.ok(await compare(profile.password, savedHash));
  existing = true;
  const duplicate = await post(profile);
  assert.equal(duplicate.status, 409);
  assert.match((await duplicate.json()).error, /đã được đăng ký/);
  assert.equal(transactions, 1);
});

test("Hai yêu cầu đăng ký cùng email: xung đột tại thời điểm ghi vẫn trả 409", async (t) => {
  stub(t, prisma.user, "findUnique", () => null);
  stub(t, prisma, "$transaction", () => {
    throw new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: Prisma.prismaVersion.client });
  });
  const response = await register(new Request(`${origin}/api/auth/register`, { method: "POST", body: JSON.stringify(profile) }));
  assert.equal(response.status, 409);
  assert.match((await response.json()).error, /đã được đăng ký/);
});

test("Auth.js Credentials: sai mật khẩu, tài khoản bị khóa, JWT và thay đổi quyền trong DB", async (t) => {
  setEnv(t, "AUTH_SECRET", testSecret);
  setEnv(t, "AUTH_TRUST_HOST", "true");
  setEnv(t, "AUTH_GOOGLE_ID", "");
  setEnv(t, "AUTH_GOOGLE_SECRET", "");
  let cookie = "";
  let expectedOwner = "";
  t.mock.method(nextHeaders, "headers", async () => new Headers({
    cookie, host: "localhost:3000", "x-forwarded-proto": "http",
    ...(expectedOwner && { "X-Expected-User": expectedOwner }),
  }));
  const { handlers } = await import("../auth");
  const { requireUser, requireAdmin, optionalUserId } = await import("../lib/auth-guard");
  assert.equal((await requireUser()).status, 401);
  assert.equal((await requireAdmin()).status, 401);
  assert.equal(await optionalUserId(), null);
  const personalReads = [
    (await import("../app/api/settings/route")).GET,
    (await import("../app/api/hsk/overview/route")).GET,
    (await import("../app/api/profile/route")).GET,
    (await import("../app/api/user/quota/route")).GET,
    (await import("../app/api/backup/export/route")).GET,
    (await import("../app/api/srs/due/route")).GET,
  ];
  for (const read of personalReads) assert.equal((await read()).status, 401);
  const account = {
    id: "learner", name: "Học viên", email: "learner@example.test", image: null,
    passwordHash: await hash(profile.password, 4), role: "ADMIN", status: "ACTIVE",
  };
  let exists = true;
  stub(t, prisma.user, "findUnique", ({ where }: { where: { email?: string; id?: string } }) => {
    if (!exists || (where.email !== account.email && where.id !== account.id)) return null;
    return { ...account };
  });
  const cookies = (res: Response) => res.headers.getSetCookie().map((line) => line.split(";", 1)[0]).join("; ");
  const get = (action: string, cookie = "") => handlers.GET(new NextRequest(`${origin}/api/auth/${action}`, { headers: { cookie } }));
  const csrf = await get("csrf");
  const { csrfToken } = await csrf.json();
  const login = (password: string) => handlers.POST(new NextRequest(`${origin}/api/auth/callback/credentials`, {
    method: "POST", headers: { cookie: cookies(csrf), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ email: profile.email, password, csrfToken, callbackUrl: "/profile" }),
  }));
  const providers = await get("providers");
  assert.deepEqual(Object.keys(await providers.json()), ["credentials"]);
  account.status = "BANNED";
  const expectedErrors = t.mock.method(console, "error", () => {});
  const wrong = await login("incorrect");
  assert.match(wrong.headers.get("location") ?? "", /code=credentials/);
  const locked = await login(profile.password);
  assert.match(locked.headers.get("location") ?? "", /code=banned/);
  assert.doesNotMatch(cookies(locked), /session-token=/);
  expectedErrors.mock.restore();
  account.status = "ACTIVE";
  const result = await login(profile.password);
  assert.equal(result.headers.get("location"), `${origin}/profile`);
  const session = async () => (await get("session", cookies(result))).json();
  const initial = await session();
  assert.equal(initial.user.id, account.id);
  assert.equal(initial.user.role, "ADMIN");
  assert.equal(initial.user.status, "ACTIVE");
  assert.ok(!("passwordHash" in initial.user));
  cookie = cookies(result);
  assert.equal(await checkRoute("/admin", cookie), null);
  assert.equal((await requireAdmin()).status, "ACTIVE");
  assert.equal(await optionalUserId(), account.id);
  const { PATCH: changeSettings } = await import("../app/api/settings/route");
  const updateSettings = (body: unknown) => changeSettings(new Request(`${origin}/api/settings`, { method: "PATCH", body: JSON.stringify(body) }));
  const writes: unknown[] = [];
  stub(t, prisma.userSettings, "upsert", (input: unknown) => writes.push(input));
  expectedOwner = "previous-account";
  assert.equal((await updateSettings({ theme: "dark" })).status, 403);
  expectedOwner = account.id;
  assert.equal((await updateSettings({ userId: "other", theme: "dark" })).status, 400);
  assert.equal((await updateSettings({ theme: "dark" })).status, 200);
  assert.deepEqual(writes, [{ where: { userId: account.id }, create: { userId: account.id, theme: "dark" }, update: { theme: "dark" } }]);
  account.role = "USER";
  assert.equal((await requireAdmin()).status, 403);
  const regular = await login(profile.password);
  assert.equal(await checkRoute("/admin/users", cookies(regular)), `${origin}/`);
  assert.equal(await checkRoute("/exam", cookies(regular)), null);
  account.role = "ADMIN";
  assert.equal(await (await get("session", cookies(regular))).json(), null, "Phiên USER cũ không tự nhận quyền ADMIN");
  account.role = "USER";
  account.status = "BANNED";
  const restricted = await session();
  assert.equal(restricted.user.role, "USER");
  assert.equal(restricted.user.status, "BANNED");
  assert.equal((await requireUser()).status, 403);
  assert.equal(await optionalUserId(), null);
  assert.equal((await updateSettings({ theme: "light" })).status, 403);
  for (const read of personalReads) assert.equal((await read()).status, 403);
  exists = false;
  assert.equal(await session(), null);
  assert.equal((await requireUser()).status, 401);
  assert.equal((await updateSettings({ theme: "light" })).status, 401);
  assert.equal(writes.length, 1);
});

async function useLearnerSession(t: TestContext) {
  setEnv(t, "AUTH_SECRET", testSecret);
  setEnv(t, "AUTH_TRUST_HOST", "true");
  const { encode } = await import("next-auth/jwt");
  const salt = "authjs.session-token";
  const session = await encode({ salt, secret: testSecret, token: { sub: "u1", role: "USER", status: "ACTIVE" } });
  t.mock.method(nextHeaders, "headers", async () => new Headers({ cookie: `${salt}=${session}`, host: "localhost:3000", "x-forwarded-proto": "http" }));
}

test("Thẻ và ghi chú ngoài tài khoản trả 404, không cập nhật lịch ôn hoặc ghi chú", async (t) => {
  await useLearnerSession(t);
  stub(t, prisma.user, "findUnique", () => ({ id: "u1", status: "ACTIVE", role: "USER" }));
  const { PATCH, DELETE } = await import("../app/api/mistakes/[id]/route");
  const { POST } = await import("../app/api/srs/review/route");
  const whereSeen: unknown[] = [];
  const absent = ({ where }: { where: unknown }) => {
    whereSeen.push(where);
    throw new Prisma.PrismaClientKnownRequestError("not found", { code: "P2025", clientVersion: Prisma.prismaVersion.client });
  };
  stub(t, prisma.mistakeNote, "update", absent);
  stub(t, prisma.mistakeNote, "delete", absent);
  const context = { params: Promise.resolve({ id: "42" }) };
  const url = `${origin}/api/mistakes/42?userId=u2`;
  assert.equal((await PATCH(new Request(url, { method: "PATCH", body: JSON.stringify({ resolved: true }) }), context)).status, 404);
  assert.equal((await DELETE(new Request(url, { method: "DELETE" }), context)).status, 404);
  const tx = {
    $queryRaw: () => [{ id: "u1" }],
    srsCard: { findUnique({ where }: { where: unknown }) { whereSeen.push(where); return null; } },
  };
  stub(t, prisma, "$transaction", (work: (client: typeof tx) => Promise<unknown>) => work(tx));
  const response = await POST(new Request(`${origin}/api/srs/review`, { method: "POST", body: JSON.stringify({ cardId: 42, rating: 3 }) }));
  assert.equal(response.status, 404);
  assert.deepEqual(whereSeen, Array(3).fill({ id: 42, userId: "u1" }));
});

test("Hồ sơ chỉ sửa tên của chủ phiên; đặt mật khẩu Google và xác minh mật khẩu cũ", async (t) => {
  await useLearnerSession(t);
  const { GET, PATCH } = await import("../app/api/profile/route");
  const { POST } = await import("../app/api/profile/change-password/route");
  const account = { name: "Học viên", email: "one@example.test", role: "USER", status: "ACTIVE",
    accounts: [{ provider: "google" }], passwordHash: null as string | null };
  stub(t, prisma.user, "findUnique", ({ where }: { where: { id: string } }) => where.id === "u1" ? { ...account } : null);
  type Update = { where: { id: string; status: string; passwordHash?: string | null }; data: { name?: string; passwordHash?: string } };
  stub(t, prisma.user, "updateMany", ({ where, data }: Update) => {
    assert.equal(where.id, "u1");
    assert.equal(where.status, "ACTIVE");
    if (data.passwordHash) assert.equal(where.passwordHash, account.passwordHash);
    Object.assign(account, data);
    return { count: 1 };
  });
  const request = (body: unknown, method = "POST") => new Request(`${origin}/api/profile`, {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await (await GET()).json()).hasPassword, false);
  for (const data of [{ name: " X " }, { name: "a".repeat(61) }, { name: "Test", role: "ADMIN" }, { name: "Test", userId: "u2" }]) {
    assert.equal((await PATCH(request(data, "PATCH"))).status, 400);
  }
  assert.equal((await PATCH(request({ name: " Minh " }, "PATCH"))).status, 200);
  assert.equal(account.name, "Minh");
  const first = "password-fixture-1";
  const next = "password-fixture-2";
  assert.equal((await POST(request({ newPassword: "short" }))).status, 400);
  assert.equal((await POST(request({ newPassword: first }))).status, 200);
  assert.ok(account.passwordHash);
  assert.equal(getRounds(account.passwordHash), 12);
  assert.ok(await compare(first, account.passwordHash));
  assert.equal((await POST(request({ newPassword: next }))).status, 400);
  assert.equal((await POST(request({ currentPassword: "incorrect", newPassword: next }))).status, 400);
  assert.equal((await POST(request({ currentPassword: first, newPassword: next }))).status, 200);
  assert.ok(await compare(next, account.passwordHash));
  const profile = await (await GET()).json();
  assert.deepEqual(profile, { name: "Minh", email: account.email, role: "USER", hasPassword: true, googleLinked: true });
});

test("Khách xem HSK không truy vấn tiến độ; hai người dùng có thẻ và mục tiêu riêng", async (t) => {
  stub(t, prisma.unit, "findMany", () => []);
  stub(t, prisma.vocabulary, "findMany", () => [{ hanzi: "我", hsk2Level: 1, hsk3Level: 1 }]);
  const owners: string[] = [];
  type Query = { where: { userId: string } };
  stub(t, prisma.srsCard, "findMany", ({ where }: Query) => {
    owners.push(where.userId);
    return where.userId === "a" ? [{ vocabHanzi: "我", state: 2, due: new Date(0) }] : [];
  });
  stub(t, prisma.userSettings, "findUnique", ({ where }: Query) => {
    owners.push(where.userId);
    return { dailyGoalMinutes: where.userId === "a" ? 30 : 45, targetHskLevel: 1 };
  });
  const guest = await getHskOverview(null);
  assert.deepEqual(owners, []);
  assert.equal(guest.dueCount, 0);
  assert.equal(guest.levels[0].total, 1);
  const a = await getHskOverview("a");
  const b = await getHskOverview("b");
  assert.deepEqual(owners, ["a", "a", "b", "b"]);
  assert.deepEqual([a.dueCount, b.dueCount], [1, 0]);
  assert.deepEqual([a.dailyGoalMinutes, b.dailyGoalMinutes], [30, 45]);
});
