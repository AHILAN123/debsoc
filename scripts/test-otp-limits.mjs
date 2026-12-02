// Tests the OTP attempt caps, email limits and login lockout. No real email is sent.
//
// Needs a throwaway local Postgres with migrations applied, for example `npx prisma dev`:
//   TEST_DATABASE_URL="postgres://..." node scripts/test-otp-limits.mjs
// Uses one DB connection, since `prisma dev` is single-session. Set TEST_POOL=10 on a real
// Postgres server to run the parallel tests over separate connections.
// A remote database (a Neon branch) also needs ALLOW_REMOTE_TEST_DB=yes, and is refused if
// it is the DATABASE_URL host. DATABASE_URL is only read for that check, never connected to.
// The server's normal cleanup job runs against the test database too.
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { readFileSync } from "node:fs";
import pg from "pg";

const refuse = (message) => { console.error(message); process.exit(1); };

const dbUrl = process.env.TEST_DATABASE_URL;
if (!dbUrl) refuse("Set TEST_DATABASE_URL to a throwaway Postgres.");
const parseUrl = (value) => { try { return new URL(value); } catch { return null; } };
const target = parseUrl(dbUrl);
if (!target?.hostname) refuse("Refusing to run: TEST_DATABASE_URL is not a valid URL.");
// pg lets these query parameters override the host in the URL.
if (["host", "hostaddr", "port"].some((key) => target.searchParams.has(key))) {
  refuse("Refusing to run: TEST_DATABASE_URL must not set the host in its query string.");
}

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
if (!LOCAL_HOSTS.includes(target.hostname.toLowerCase())) {
  if (process.env.ALLOW_REMOTE_TEST_DB !== "yes") {
    refuse("Refusing to run: TEST_DATABASE_URL is not local. Set ALLOW_REMOTE_TEST_DB=yes for a Neon branch.");
  }
  // Every DATABASE_URL we can see: the shell's and the .env files'. Any could be production.
  const readEnv = (path) => { try { return dotenv.parse(readFileSync(new URL(path, import.meta.url))); } catch { return {}; } };
  const production = [process.env, readEnv("../backend/.env"), readEnv("../.env")]
    .map((env) => env.DATABASE_URL).filter(Boolean).map((url) => parseUrl(url)?.hostname.toLowerCase());
  if (!production.length || production.some((host) => !host)) {
    refuse("Refusing to run: can't read the production host from DATABASE_URL.");
  }
  // Neon's pooled (ep-x-pooler) and direct (ep-x) hosts are the same database.
  const haystack = decodeURIComponent(dbUrl).toLowerCase();
  for (const host of production) {
    const endpoint = host.endsWith(".neon.tech") ? host.split(".")[0].replace(/-pooler$/, "") : host;
    if (haystack.includes(host) || haystack.includes(endpoint)) {
      refuse("Refusing to run: TEST_DATABASE_URL points at the DATABASE_URL host.");
    }
  }
}
if (process.env.TEST_GUARD_ONLY) { console.log("Database guard passed."); process.exit(0); }

// Set before importing the server: dotenv never overrides existing variables.
process.env.DATABASE_URL = dbUrl;
process.env.NODE_ENV = "test";
process.env.PORT = process.env.TEST_PORT || "5099";
process.env.EMAIL_DAILY_CAP = "100000"; // out of the way except in the cap tests
process.env.RESEND_API_KEY = "re_test";
process.env.EMAIL_FROM = "test@example.com";
process.env.JWT_SECRET = "test-only-secret-that-is-at-least-32-chars";

const RealPool = pg.Pool;
pg.Pool = class extends RealPool {
  constructor(options) { super({ ...options, max: Number(process.env.TEST_POOL || 1) }); }
};

// Mock Resend: its SDK uses the global fetch.
const realFetch = globalThis.fetch;
const sent = [];
let failEmails = false;
globalThis.fetch = async (url, options) => {
  if (new URL(url).hostname !== "api.resend.com") return realFetch(url, options);
  if (failEmails) return Response.json({ name: "application_error", message: "mock failure" }, { status: 500 });
  const mail = JSON.parse(options.body);
  sent.push({ to: mail.to[0], code: mail.text.match(/\d{6}/)[0] });
  return Response.json({ id: "mock" });
};

const { default: prisma } = await import("../backend/src/config/db.js");
await import("../server.js");
const base = `http://127.0.0.1:${process.env.PORT}`;
for (let i = 0; ; i++) {
  try { await realFetch(`${base}/api/csrf-token`); break; }
  catch (error) { if (i === 50) throw error; await new Promise((r) => setTimeout(r, 100)); }
}

const run = Date.now().toString(36);
const mailbox = (name) => `${name}-${run}@example.com`;
let ipCount = 0;
const newIp = () => `10.1.${Math.floor(++ipCount / 250)}.${(ipCount % 250) + 1}`;

const post = async (path, body, ip = newIp()) => {
  const res = await realFetch(`${base}/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Forwarded-For": `${ip}, 198.51.100.1` },
    body: JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};
const waitForMail = async (to) => {
  for (let i = 0; i < 200; i++) {
    const mail = sent.findLast((m) => m.to === to);
    if (mail) return mail.code;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`No email captured for ${to}`);
};
const wrongFor = (code) => (code === "111111" ? "222222" : "111111");
const makeUser = (name, isVerified = true) => prisma.user.create({
  data: { displayName: name, username: `${name}-${run}`, email: mailbox(name), passwordHash: "x", isVerified }
});
const backdateSends = (email, ms) => prisma.$executeRaw`
  UPDATE otp_email_sends SET created_at = created_at - (${ms} * interval '1 millisecond') WHERE email = ${email}`;
const newPassword = "new-password-1";
const TOO_MANY = "Too many incorrect attempts. Please request a new code.";

let failures = 0;
const test = async (name, fn) => {
  try { await fn(); console.log(`PASS  ${name}`); }
  catch (error) { failures++; console.error(`FAIL  ${name}\n`, error); }
};

for (const path of ["verify-reset-otp", "reset-password"]) {
  await test(`${path}: 5th wrong code locks and deletes it, 6th is rejected`, async () => {
    const user = await makeUser(path);
    await post("forgot-password", { email: user.email });
    const code = await waitForMail(user.email);
    const guess = (otp) => post(path, { email: user.email, otp, newPassword });

    for (let i = 1; i <= 4; i++) {
      assert.deepEqual(await guess(wrongFor(code)), { status: 400, body: { error: "Incorrect OTP code." } });
    }
    assert.deepEqual(await guess(wrongFor(code)), { status: 400, body: { error: TOO_MANY } });
    assert.equal(await prisma.passwordResetOtp.count({ where: { userId: user.id } }), 0);
    assert.equal((await guess(wrongFor(code))).status, 400);
    assert.equal((await guess(code)).status, 400, "the real code must be dead too");
  });
}

await test("verify-reset-otp: 12 parallel wrong codes get at most 4 'incorrect' answers", async () => {
  const user = await makeUser("parallel");
  await post("forgot-password", { email: user.email });
  const code = await waitForMail(user.email);
  const results = await Promise.all(Array.from({ length: 12 }, () =>
    post("verify-reset-otp", { email: user.email, otp: wrongFor(code) })));
  assert.ok(results.every((r) => r.status === 400), JSON.stringify(results));
  assert.equal(results.filter((r) => r.body.error === "Incorrect OTP code.").length, 4);
  assert.equal(await prisma.passwordResetOtp.count({ where: { userId: user.id } }), 0);
});

await test("reset still succeeds after 4 wrong codes", async () => {
  const user = await makeUser("happy");
  await post("forgot-password", { email: user.email });
  const otp = await waitForMail(user.email);
  for (let i = 0; i < 4; i++) await post("verify-reset-otp", { email: user.email, otp: wrongFor(otp) });
  assert.equal((await post("verify-reset-otp", { email: user.email, otp })).status, 200);
  assert.equal((await post("reset-password", { email: user.email, otp, newPassword })).status, 200);
  assert.equal((await post("login", { email: user.email, password: newPassword })).status, 200);
});

const signup = (name) => ({ displayName: name, username: `${name}-${run}`, email: mailbox(name), password: newPassword });

await test("signup: correct code works; 5 wrong codes delete it", async () => {
  const ok = signup("signup-ok");
  assert.deepEqual(await post("register", ok), { status: 200, body: { message: "OTP sent to your email." } });
  const good = await post("verify-otp", { email: ok.email, otp: await waitForMail(ok.email) });
  assert.equal(good.status, 200);

  const bad = signup("signup-bad");
  await post("register", bad);
  const code = await waitForMail(bad.email);
  let last;
  for (let i = 0; i < 5; i++) last = await post("verify-otp", { email: bad.email, otp: wrongFor(code) });
  assert.deepEqual(last, { status: 400, body: { error: TOO_MANY } });
  assert.equal(await prisma.otpVerification.count({ where: { user: { email: bad.email } } }), 0);
  assert.equal((await post("verify-otp", { email: bad.email, otp: code })).status, 400);
  // Deleting the code must not reset the cooldown.
  assert.equal((await post("register", bad)).status, 429);
});

await test("a failed signup email does not use up the cooldown", async () => {
  const user = signup("retry");
  failEmails = true;
  const failed = await post("register", user);
  failEmails = false;
  assert.equal(failed.status, 503);
  assert.equal((await post("register", user)).status, 200);
});

await test("second forgot-password within 60s gets 429, identically for unknown emails", async () => {
  const user = await makeUser("cooldown");
  const unknown = mailbox("nobody");
  const real = [], fake = [];
  for (let i = 0; i < 2; i++) {
    real.push(await post("forgot-password", { email: user.email }));
    fake.push(await post("forgot-password", { email: unknown }));
  }
  assert.deepEqual(real, fake);
  assert.deepEqual(real[0], {
    status: 200, body: { message: "If an account exists for this email, a code has been sent." }
  });
  assert.equal(real[1].status, 429);
  assert.ok(real[1].body.error);
  await waitForMail(user.email);
  assert.equal(sent.filter((m) => m.to === user.email).length, 1);
  assert.equal(sent.filter((m) => m.to === unknown).length, 0);
});

await test("parallel forgot-password for one email sends once", async () => {
  const user = await makeUser("race");
  const results = await Promise.all(Array.from({ length: 5 }, () => post("forgot-password", { email: user.email })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 429, 429, 429, 429]);
  await waitForMail(user.email);
  assert.equal(sent.filter((m) => m.to === user.email).length, 1);
});

await test("6th code for one email within 24h gets 429", async () => {
  const email = mailbox("daily");
  for (let i = 0; i < 5; i++) {
    assert.equal((await post("forgot-password", { email })).status, 200);
    await backdateSends(email, 61_000);
  }
  assert.equal((await post("forgot-password", { email })).status, 429);
});

await test("31st register/forgot request from one IP in an hour gets 429", async () => {
  const ip = newIp();
  for (let i = 0; i < 30; i++) {
    const res = i % 2
      ? await post("register", signup(`flood${i}`), ip)
      : await post("forgot-password", { email: mailbox(`flood${i}`) }, ip);
    assert.equal(res.status, 200);
  }
  const blocked = await post("register", signup("flood-last"), ip);
  assert.equal(blocked.status, 429);
  assert.match(blocked.body.error, /from your network/);
  assert.equal((await post("forgot-password", { email: mailbox("flood-other") }, ip)).status, 429);
  assert.equal((await post("forgot-password", { email: mailbox("other-ip") })).status, 200);
});

await test("61st code check from one IP in 15 minutes gets 429", async () => {
  const ip = newIp();
  const paths = ["verify-reset-otp", "reset-password"];
  for (let i = 0; i < 60; i++) {
    const res = await post(paths[i % 2], { email: mailbox("ghost"), otp: "111111", newPassword }, ip);
    assert.equal(res.status, 400);
  }
  assert.equal((await post("verify-otp", { email: mailbox("ghost"), otp: "111111" }, ip)).status, 429);
});

const CAP_ERROR = { error: "Too many requests right now, please try again later." };
const recentAttempts = () => prisma.otpEmailSend.count({
  where: { attempted: true, createdAt: { gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
});
const captureErrors = () => {
  const real = console.error;
  const lines = [];
  console.error = (...args) => lines.push(args.map(String).join(" "));
  return { lines, restore: () => { console.error = real; } };
};
const withCap = async (value, fn) => {
  const before = process.env.EMAIL_DAILY_CAP;
  if (value === undefined) delete process.env.EMAIL_DAILY_CAP;
  else process.env.EMAIL_DAILY_CAP = String(value);
  try { await fn(); } finally { process.env.EMAIL_DAILY_CAP = before; }
};

await test("EMAIL_DAILY_CAP: unknown emails never consume it, real sends do", async () => {
  const user = await makeUser("cap-real");
  const before = await recentAttempts();
  await withCap(before + 2, async () => {
    for (let i = 0; i < 5; i++) {
      assert.equal((await post("forgot-password", { email: mailbox(`cap-unknown${i}`) })).status, 200);
    }
    assert.equal(await recentAttempts(), before);

    assert.equal((await post("forgot-password", { email: user.email })).status, 200);
    await waitForMail(user.email);
    assert.equal(await recentAttempts(), before + 1);
    assert.equal((await post("register", signup("cap2"))).status, 200);
    assert.equal(await recentAttempts(), before + 2);

    // At the cap, known and unknown emails must look the same.
    const other = await makeUser("cap-other");
    const mailsBefore = sent.length;
    assert.deepEqual(await post("forgot-password", { email: other.email }), { status: 429, body: CAP_ERROR });
    assert.deepEqual(await post("forgot-password", { email: mailbox("cap3") }), { status: 429, body: CAP_ERROR });
    assert.deepEqual(await post("register", signup("cap4")), { status: 429, body: CAP_ERROR });
    assert.equal(sent.length, mailsBefore);
    assert.equal(await prisma.user.count({ where: { email: mailbox("cap4") } }), 0);
  });
});

await test("EMAIL_DAILY_CAP: a failed Resend call still counts", async () => {
  const before = await recentAttempts();
  const errors = captureErrors();
  failEmails = true;
  try { assert.equal((await post("register", signup("cap-fail"))).status, 503); }
  finally { failEmails = false; errors.restore(); }
  assert.equal(await recentAttempts(), before + 1);
});

await test("EMAIL_DAILY_CAP: parallel registers can't overshoot the cap", async () => {
  await withCap((await recentAttempts()) + 3, async () => {
    const results = await Promise.all(Array.from({ length: 8 }, (_, i) => post("register", signup(`caprace${i}`))));
    assert.equal(results.filter((r) => r.status === 200).length, 3);
    assert.equal(results.filter((r) => r.status === 429).length, 5);
  });
});

await test("EMAIL_DAILY_CAP: parallel background resets can't overshoot the cap", async () => {
  const users = [];
  for (let i = 0; i < 6; i++) users.push(await makeUser(`resetrace${i}`));
  const before = await recentAttempts();
  const mailsBefore = sent.length;
  const errors = captureErrors();
  try {
    await withCap(before + 3, async () => {
      const results = await Promise.all(users.map((u) => post("forgot-password", { email: u.email })));
      const accepted = results.filter((r) => r.status === 200).length;
      const settled = () => sent.length - mailsBefore + errors.lines.filter((l) => l.includes("[OTP-SEND-FAILED]")).length;
      for (let i = 0; i < 200 && settled() < accepted; i++) await new Promise((r) => setTimeout(r, 100));
      assert.equal(settled(), accepted, "every accepted reset is either sent or logged");
    });
  } finally { errors.restore(); }
  assert.equal(sent.length - mailsBefore, 3);
  assert.equal(await recentAttempts(), before + 3);
});

await test("default cap: 81st send in 24h gets 429, and old sends stop counting", async () => {
  const existing = await recentAttempts();
  assert.ok(existing < 79, `database already has ${existing} recent sends, so this test can't fill it to 79`);
  await prisma.otpEmailSend.createMany({
    data: Array.from({ length: 79 - existing }, (_, i) => ({ email: mailbox(`fill${i}`), attempted: true }))
  });
  await withCap(undefined, async () => {
    assert.equal((await post("register", signup("send80"))).status, 200);
    assert.deepEqual(await post("register", signup("send81")), { status: 429, body: CAP_ERROR });
    await prisma.$executeRaw`
      UPDATE otp_email_sends SET created_at = created_at - interval '25 hours' WHERE email = ${mailbox("fill0")}`;
    assert.equal((await post("register", signup("send81"))).status, 200);
  });
});

await test("failed background send logs [OTP-SEND-FAILED] and still returns 200", async () => {
  const user = await makeUser("sendfail");
  const realError = console.error;
  const lines = [];
  console.error = (...args) => lines.push(args.map(String).join(" "));
  failEmails = true;
  try {
    assert.equal((await post("forgot-password", { email: user.email })).status, 200);
    for (let i = 0; i < 200 && !lines.some((l) => l.includes("[OTP-SEND-FAILED]")); i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
  } finally { failEmails = false; console.error = realError; }
  const line = lines.find((l) => l.includes("[OTP-SEND-FAILED]"));
  assert.match(line ?? "", /mock failure/);
});

const password = "correct-password";
const passwordHash = await bcrypt.hash(password, 4);
const makeLogin = async (name) => {
  const user = await makeUser(name);
  return prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
};
const login = (user, pass) => post("login", { email: user.email, password: pass });
const reload = (user) => prisma.user.findUnique({ where: { id: user.id } });
const INVALID = { status: 400, body: { error: "Invalid credentials." } };

await test("login: 10th wrong password locks; correct password gets the same error; lock expires", async () => {
  const user = await makeLogin("lock");
  for (let i = 1; i <= 9; i++) assert.deepEqual(await login(user, "wrong-password"), INVALID);
  let row = await reload(user);
  assert.equal(row.failedLoginCount, 9);
  assert.equal(row.lockedUntil, null);

  assert.deepEqual(await login(user, "wrong-password"), INVALID);
  row = await reload(user);
  assert.equal(row.failedLoginCount, 0);
  const minutes = (row.lockedUntil - Date.now()) / 60_000;
  assert.ok(minutes > 14 && minutes <= 15.1, `locked for ${minutes} minutes`);

  assert.deepEqual(await login(user, password), INVALID);
  assert.deepEqual(await login({ email: mailbox("no-such-user") }, password), INVALID);
  assert.deepEqual((await reload(user)).lockedUntil, row.lockedUntil, "attempts while locked must not extend it");

  await prisma.user.update({ where: { id: user.id }, data: { lockedUntil: new Date(Date.now() - 1000) } });
  assert.equal((await login(user, password)).status, 200);
  row = await reload(user);
  assert.equal(row.failedLoginCount, 0);
  assert.equal(row.lockedUntil, null);
});

await test("login: success resets the count, including on the 10th attempt", async () => {
  const user = await makeLogin("reset-count");
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 9; i++) await login(user, "wrong-password");
    assert.equal((await login(user, password)).status, 200);
    const row = await reload(user);
    assert.equal(row.failedLoginCount, 0);
    assert.equal(row.lockedUntil, null);
  }
});

await test("login: 25 parallel wrong passwords lock the account", async () => {
  const user = await makeLogin("login-race");
  const results = await Promise.all(Array.from({ length: 25 }, () => login(user, "wrong-password")));
  assert.ok(results.every((r) => r.status === 400));
  const row = await reload(user);
  assert.equal(row.failedLoginCount, 0);
  assert.ok(row.lockedUntil > new Date());
  assert.deepEqual(await login(user, password), INVALID);
});

await test("reset-password clears the failed count and the lock", async () => {
  const user = await makeLogin("reset-unlock");
  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginCount: 7, lockedUntil: new Date(Date.now() + 15 * 60_000) }
  });
  assert.deepEqual(await login(user, password), INVALID);
  await post("forgot-password", { email: user.email });
  const otp = await waitForMail(user.email);
  assert.equal((await post("reset-password", { email: user.email, otp, newPassword })).status, 200);
  const row = await reload(user);
  assert.equal(row.failedLoginCount, 0);
  assert.equal(row.lockedUntil, null);
  assert.equal((await login(user, newPassword)).status, 200);
});

await test("login: unknown, wrong-password and locked paths each call bcrypt.compare once", async () => {
  const user = await makeLogin("timing");
  const locked = await makeLogin("timing-locked");
  await prisma.user.update({ where: { id: locked.id }, data: { lockedUntil: new Date(Date.now() + 15 * 60_000) } });

  const realCompare = bcrypt.compare;
  let hashes = [];
  bcrypt.compare = (data, hash) => { hashes.push(hash); return realCompare(data, hash); };
  const hashUsedBy = async (account, pass) => {
    hashes = [];
    assert.deepEqual(await login(account, pass), INVALID);
    assert.equal(hashes.length, 1);
    return hashes[0];
  };
  try {
    assert.equal(await hashUsedBy(user, "wrong-password"), passwordHash);
    const dummy = await hashUsedBy({ email: mailbox("timing-unknown") }, password);
    assert.equal(bcrypt.getRounds(dummy), 10);
    assert.notEqual(dummy, passwordHash);
    // Same fixed hash every time, and a locked account's real hash is never checked.
    assert.equal(await hashUsedBy({ email: mailbox("timing-unknown") }, password), dummy);
    assert.equal(await hashUsedBy(locked, password), dummy);
  } finally { bcrypt.compare = realCompare; }
});

await prisma.user.deleteMany({ where: { email: { endsWith: `-${run}@example.com` } } });
await prisma.otpEmailSend.deleteMany({ where: { email: { endsWith: `-${run}@example.com` } } });
console.log(failures ? `\n${failures} test(s) failed` : "\nAll tests passed");
process.exit(failures ? 1 : 0);
