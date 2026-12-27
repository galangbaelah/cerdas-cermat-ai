/**
 * CERDAS CERMAT AI — PIN AUTH SECURITY TEST SUITE
 * Location: server/testPinAuthSecurity.ts
 * Run: npm run test:pin-auth
 *
 * Verifies the PIN hardening in server/pinAuth.ts:
 * 1. New PINs shorter than 6 characters (or trivially guessable) are rejected.
 * 2. Spoofed x-forwarded-for headers do not reset the per-IP lockout.
 * 3. A global lockout stops guessing even from rotating source addresses.
 * 4. A legacy short PIN that is already registered can still log in and is
 *    flagged with pinUpgradeRecommended.
 * 5. First-time PIN setup is disabled in production unless ALLOW_PIN_SETUP.
 * 6. The auth rate limiter rejects floods from one client.
 *
 * The suite loads its own copy of pinAuth against a temporary directory, so
 * the owner's real .data/pin-auth.json is never deleted or rewritten.
 */

import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

const realPinStoreFile = path.resolve(".data", "pin-auth.json");
const pinStoreStamp = () => fs.statSync(realPinStoreFile, { throwIfNoEntry: false })?.mtimeMs ?? null;
const realPinStoreStamp = pinStoreStamp();

// pinAuth resolves its store from cwd at load time; the query gives a fresh module.
const testRoot = fs.mkdtempSync(path.join(os.tmpdir(), "cerdas-pin-test-"));
const pinAuthUrl = `${new URL("../server/pinAuth.ts", import.meta.url).href}?isolated=${Date.now()}`;
const originalCwd = process.cwd();
process.chdir(testRoot);
const { authRateLimit, handleSetupFirstPin, handleVerifyPin, __pinAuthTestUtils } = await (
  import(pinAuthUrl) as Promise<typeof import("../server/pinAuth")>
).finally(() => process.chdir(originalCwd));

let passed = 0;
let failed = 0;

function check(name: string, condition: boolean, detail = ""): void {
  if (condition) {
    passed += 1;
    console.log(`[PASS] ${name}`);
  } else {
    failed += 1;
    console.error(`[FAIL] ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

interface MockResult {
  statusCode: number;
  body: any;
  nextCalled: boolean;
}

function mockReqRes(options: {
  pin?: string;
  socketIp?: string;
  forwardedFor?: string;
  reqIp?: string;
}): { req: any; res: any; result: MockResult } {
  const result: MockResult = { statusCode: 200, body: null, nextCalled: false };
  const req: any = {
    body: options.pin === undefined ? {} : { pin: options.pin },
    headers: options.forwardedFor ? { "x-forwarded-for": options.forwardedFor } : {},
    ip: options.reqIp,
    socket: { remoteAddress: options.socketIp || "203.0.113.10" },
  };
  const res: any = {
    setHeader: () => res,
    status: (code: number) => {
      result.statusCode = code;
      return res;
    },
    json: (body: any) => {
      result.body = body;
      return res;
    },
  };
  return { req, res, result };
}

async function callSetup(pin: string, socketIp = "203.0.113.10"): Promise<MockResult> {
  const { req, res, result } = mockReqRes({ pin, socketIp });
  await handleSetupFirstPin(req, res);
  return result;
}

async function callVerify(
  pin: string,
  options: { socketIp?: string; forwardedFor?: string } = {},
): Promise<MockResult> {
  const { req, res, result } = mockReqRes({ pin, ...options });
  await handleVerifyPin(req, res);
  return result;
}

const ENV_KEYS = [
  "APP_ACCESS_PIN",
  "ALLOW_PIN_SETUP",
  "TRUST_PROXY",
  "NODE_ENV",
  "APP_URL",
  "K_SERVICE",
] as const;
const savedEnv = new Map<string, string | undefined>(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);
const dataDir = path.join(testRoot, ".data");
const pinStoreFile = path.join(dataDir, "pin-auth.json");

function clearPinStore(): void {
  try {
    fs.rmSync(pinStoreFile, { force: true });
  } catch {
    // ignore
  }
  __pinAuthTestUtils.resetStateForTests();
}

function setDevEnv(): void {
  delete process.env.APP_ACCESS_PIN;
  delete process.env.ALLOW_PIN_SETUP;
  delete process.env.TRUST_PROXY;
  delete process.env.APP_URL;
  delete process.env.K_SERVICE;
  process.env.NODE_ENV = "test";
}

async function run(): Promise<void> {
  // 1. Setup validation in development.
  setDevEnv();
  clearPinStore();
  let result = await callSetup("12345");
  check("setup rejects PIN shorter than 6 characters", result.statusCode === 400, JSON.stringify(result.body));
  result = await callSetup("123456");
  check("setup rejects sequential PIN", result.statusCode === 400, JSON.stringify(result.body));
  result = await callSetup("111111");
  check("setup rejects repeated-character PIN", result.statusCode === 400, JSON.stringify(result.body));
  result = await callSetup("482916");
  check(
    "setup accepts a 6-character PIN in development",
    result.statusCode === 200 && Boolean(result.body?.data?.token),
    JSON.stringify(result.body),
  );

  // 2. Spoofed x-forwarded-for must not reset the lockout. The socket IP
  // stays the same while the header rotates on every attempt.
  __pinAuthTestUtils.resetStateForTests();
  let lastWrong: MockResult | null = null;
  for (let i = 0; i < 5; i += 1) {
    lastWrong = await callVerify("000000", {
      socketIp: "203.0.113.10",
      forwardedFor: `198.51.100.${i + 1}`,
    });
  }
  check(
    "fifth wrong PIN triggers lockout despite rotating x-forwarded-for",
    lastWrong?.statusCode === 401 && typeof lastWrong.body?.retryAfterSec === "number",
    JSON.stringify(lastWrong?.body),
  );
  result = await callVerify("482916", {
    socketIp: "203.0.113.10",
    forwardedFor: "198.51.100.99",
  });
  check(
    "correct PIN is refused while locked out (header spoof does not bypass)",
    result.statusCode === 429,
    JSON.stringify(result.body),
  );

  // 3. Global lockout: failures spread across many source addresses still
  // lock guessing for everyone.
  setDevEnv();
  process.env.APP_ACCESS_PIN = "482916";
  clearPinStore();
  for (let i = 0; i < 20; i += 1) {
    result = await callVerify("000000", { socketIp: `203.0.113.${20 + i}` });
  }
  check(
    "twentieth distributed failure triggers the global lockout",
    result.statusCode === 401 && typeof result.body?.retryAfterSec === "number",
    JSON.stringify(result.body),
  );
  result = await callVerify("482916", { socketIp: "203.0.113.200" });
  check(
    "correct PIN from a fresh address is refused during global lockout",
    result.statusCode === 429,
    JSON.stringify(result.body),
  );

  // 4. Legacy short PIN already registered: login still works, with the
  // upgrade warning flag.
  setDevEnv();
  clearPinStore();
  fs.mkdirSync(dataDir, { recursive: true });
  const legacySalt = crypto.randomBytes(16).toString("hex");
  const legacyHash = crypto.scryptSync("1234", legacySalt, 64).toString("hex");
  fs.writeFileSync(
    pinStoreFile,
    JSON.stringify({ salt: legacySalt, hash: legacyHash, createdAt: new Date().toISOString() }),
    "utf8",
  );
  __pinAuthTestUtils.resetStateForTests();
  result = await callVerify("1234", { socketIp: "203.0.113.10" });
  check(
    "legacy 4-character PIN can still log in",
    result.statusCode === 200 && Boolean(result.body?.data?.token),
    JSON.stringify(result.body),
  );
  check(
    "legacy PIN login is flagged pinUpgradeRecommended",
    result.body?.data?.pinUpgradeRecommended === true,
    JSON.stringify(result.body),
  );

  // 5. Production setup gate.
  setDevEnv();
  clearPinStore();
  process.env.NODE_ENV = "production";
  result = await callSetup("482916");
  check(
    "first-time setup is disabled in production by default",
    result.statusCode === 403 && result.body?.errorType === "PIN_SETUP_DISABLED",
    JSON.stringify(result.body),
  );
  process.env.ALLOW_PIN_SETUP = "true";
  result = await callSetup("482916");
  check(
    "ALLOW_PIN_SETUP=true re-enables setup for owner recovery",
    result.statusCode === 200 && Boolean(result.body?.data?.token),
    JSON.stringify(result.body),
  );

  // 6. Auth rate limiter flood protection.
  setDevEnv();
  __pinAuthTestUtils.resetStateForTests();
  let nextCount = 0;
  let rateLimited: MockResult | null = null;
  for (let i = 0; i < 40; i += 1) {
    const { req, res, result: r } = mockReqRes({ socketIp: "203.0.113.10" });
    authRateLimit(req, res, () => {
      nextCount += 1;
      r.nextCalled = true;
    });
    if (r.statusCode === 429) {
      rateLimited = r;
      break;
    }
  }
  check(
    "auth rate limiter rejects floods from one client",
    rateLimited !== null && nextCount === 30,
    `nextCount=${nextCount}`,
  );

  check("berkas PIN asli tidak tersentuh", pinStoreStamp() === realPinStoreStamp);

  console.log(`\nPIN AUTH SECURITY RESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

await run()
  .catch((err) => {
    console.error("Test execution failed:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    // Restore environment and drop the temporary PIN store.
    for (const key of ENV_KEYS) {
      const value = savedEnv.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fs.rmSync(testRoot, { recursive: true, force: true });
  });
