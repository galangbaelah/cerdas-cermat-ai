import { recordHandledCatch } from "../shared/catchTelemetry";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import type { Request, Response, NextFunction } from "express";

interface StoredPinCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

interface AuthAttemptRecord {
  failures: number;
  lockLevel: number;
  lockedUntil: number;
  lastFailureAt: number;
  lastSeenAt: number;
}

interface AuthRateRecord {
  count: number;
  windowStartedAt: number;
  lastSeenAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const PIN_STORE_FILE = path.resolve(DATA_DIR, "pin-auth.json");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// PIN policy: new PINs must be at least 6 characters. Existing shorter PINs
// can still log in (so the owner is never locked out by this change) but the
// login response flags pinUpgradeRecommended.
export const MIN_NEW_PIN_LENGTH = 6;
const MAX_NEW_PIN_LENGTH = 24;
const MAX_LOGIN_PIN_LENGTH = 64;

// Brute-force lockout: per-client-IP plus a global counter, so rotating
// headers or source addresses cannot reset the limit. Lockouts get longer
// on repeated lockouts (progressive backoff).
const MAX_FAILED_ATTEMPTS_PER_IP = 5;
const MAX_FAILED_ATTEMPTS_GLOBAL = 20;
const LOCKOUT_DURATIONS_MS = [60_000, 300_000, 900_000, 3_600_000];
const GLOBAL_LOCKOUT_DURATIONS_MS = [60_000, 300_000, 900_000];
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const TRACKER_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_TRACKED_CLIENTS = 5_000;

// Coarse rate limit for the auth endpoints themselves.
const AUTH_RATE_WINDOW_MS = 10 * 60 * 1000;
const AUTH_RATE_MAX_PER_IP = 30;
const AUTH_RATE_MAX_GLOBAL = 300;

// In-memory random HMAC signing secret fallback if PIN_SESSION_SECRET env is absent
const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
// Ephemeral salt for timing-safe env PIN hashing
const ENV_PIN_COMPARE_SALT = crypto.randomBytes(16).toString("hex");

const scryptAsync = promisify(crypto.scrypt) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

let cachedClaimedCredential: StoredPinCredential | null | undefined = undefined;
const attemptTracker = new Map<string, AuthAttemptRecord>();
const authRateTracker = new Map<string, AuthRateRecord>();
let globalAttemptRecord: AuthAttemptRecord = freshAttemptRecord(0);
let globalAuthRateRecord: AuthRateRecord = { count: 0, windowStartedAt: 0, lastSeenAt: 0 };

function freshAttemptRecord(now: number): AuthAttemptRecord {
  return { failures: 0, lockLevel: 0, lockedUntil: 0, lastFailureAt: 0, lastSeenAt: now };
}

function getSessionSecret(): string {
  const envSecret = process.env.PIN_SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : IN_MEMORY_SESSION_SECRET;
}

function getEnvPin(): string {
  return (process.env.APP_ACCESS_PIN || "").trim();
}

/**
 * Parse TRUST_PROXY for Express. Default is false: forwarding headers are
 * ignored and the socket address identifies the client. Behind a known
 * proxy (e.g. Cloud Run) set TRUST_PROXY=1 so Express derives req.ip from
 * the address the proxy appended, which clients cannot spoof by sending
 * their own x-forwarded-for values. A comma-separated list of trusted
 * proxy addresses/subnets is also accepted. Avoid TRUST_PROXY=true unless
 * the app is only reachable through a proxy that overwrites forwarding
 * headers, because it trusts the whole x-forwarded-for chain.
 */
export function parseTrustProxySetting(): boolean | number | string[] {
  const raw = (process.env.TRUST_PROXY || "").trim().toLowerCase();
  if (!raw || raw === "false" || raw === "no" || raw === "0") return false;
  if (raw === "true" || raw === "yes") return true;
  if (/^\d+$/.test(raw)) return Number.parseInt(raw, 10);
  return raw.split(",").map((part) => part.trim()).filter(Boolean);
}

function isTrustProxyEnabled(): boolean {
  return parseTrustProxySetting() !== false;
}

/**
 * Production-like environments: NODE_ENV=production, Cloud Run (K_SERVICE),
 * or a public https APP_URL as injected by AI Studio hosting. Local
 * development (localhost / no APP_URL) is not production-like.
 */
export function isProductionLikeEnvironment(): boolean {
  if ((process.env.NODE_ENV || "").trim().toLowerCase() === "production") return true;
  if ((process.env.K_SERVICE || "").trim().length > 0) return true;
  const appUrl = (process.env.APP_URL || "").trim();
  if (/^https:\/\//i.test(appUrl) && !/^https:\/\/(localhost|127\.0\.0\.1)([:/]|$)/i.test(appUrl)) {
    return true;
  }
  return false;
}

/**
 * First-time PIN setup over HTTP is only allowed in local development, or
 * when the owner explicitly opts in with ALLOW_PIN_SETUP=true. In
 * production the safe path is setting APP_ACCESS_PIN in the hosting
 * secrets: it is configured from the start, so no stranger can claim the
 * app after a restart wipes the local .data store. ALLOW_PIN_SETUP is a
 * recovery switch: turn it on, set the PIN immediately, then turn it off.
 */
export function isPinSetupAllowed(): boolean {
  if ((process.env.ALLOW_PIN_SETUP || "").trim().toLowerCase() === "true") return true;
  return !isProductionLikeEnvironment();
}

function assertSafeStorePath(targetPath: string): void {
  const resolvedBase = path.resolve(DATA_DIR);
  const resolvedTarget = path.resolve(targetPath);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error("Unsafe credential store path");
  }
}

function readClaimedCredential(): StoredPinCredential | null {
  if (cachedClaimedCredential !== undefined) {
    return cachedClaimedCredential;
  }

  try {
    assertSafeStorePath(PIN_STORE_FILE);
    if (!fs.existsSync(PIN_STORE_FILE)) {
      cachedClaimedCredential = null;
      return null;
    }
    const raw = fs.readFileSync(PIN_STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.salt === "string" &&
      typeof parsed.hash === "string" &&
      parsed.salt.length >= 16 &&
      parsed.hash.length >= 64
    ) {
      cachedClaimedCredential = {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : new Date().toISOString(),
      };
      return cachedClaimedCredential;
    }
  } catch (err) { recordHandledCatch("server.pinAuth.1", err); }

  cachedClaimedCredential = null;
  return null;
}

function writeClaimedCredential(credential: StoredPinCredential): void {
  assertSafeStorePath(PIN_STORE_FILE);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  fs.writeFileSync(PIN_STORE_FILE, JSON.stringify(credential, null, 2), {
    encoding: "utf8",
    mode: 0o600,
  });
  cachedClaimedCredential = credential;
}

async function hashPinWithScrypt(pin: string, saltHex: string): Promise<Buffer> {
  // Async scrypt runs on the libuv thread pool instead of blocking the
  // event loop for every PIN attempt.
  return scryptAsync(pin, saltHex, 64);
}

async function verifyPinAgainstActiveConfig(candidatePin: string): Promise<boolean> {
  const envPin = getEnvPin();
  if (envPin.length > 0) {
    const expectedDigest = crypto
      .createHmac("sha256", ENV_PIN_COMPARE_SALT)
      .update(envPin, "utf8")
      .digest();
    const candidateDigest = crypto
      .createHmac("sha256", ENV_PIN_COMPARE_SALT)
      .update(candidatePin, "utf8")
      .digest();
    return crypto.timingSafeEqual(expectedDigest, candidateDigest);
  }

  const claimed = readClaimedCredential();
  if (!claimed) {
    return false;
  }

  const expectedBuf = Buffer.from(claimed.hash, "hex");
  const candidateBuf = await hashPinWithScrypt(candidatePin, claimed.salt);
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

function getActiveCredentialVersion(): string {
  const envPin = getEnvPin();
  if (envPin.length > 0) {
    return crypto
      .createHmac("sha256", getSessionSecret())
      .update(`env:${envPin}`, "utf8")
      .digest("hex")
      .slice(0, 16);
  }
  const claimed = readClaimedCredential();
  if (claimed) {
    return crypto
      .createHash("sha256")
      .update(`${claimed.salt}:${claimed.hash}`, "utf8")
      .digest("hex")
      .slice(0, 16);
  }
  return "none";
}

function signSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + TOKEN_TTL_MS;
  const payloadObj = {
    sub: "owner",
    iat: now,
    exp: expiresAt,
    v: getActiveCredentialVersion(),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64url");
  const sigB64 = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64, "utf8")
    .digest("base64url");
  return {
    token: `${payloadB64}.${sigB64}`,
    expiresAt,
  };
}

export function verifySessionToken(token: string): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSigB64 = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64, "utf8")
    .digest("base64url");

  const actualSigBuf = Buffer.from(sigB64, "utf8");
  const expectedSigBuf = Buffer.from(expectedSigB64, "utf8");
  if (actualSigBuf.length !== expectedSigBuf.length) {
    return false;
  }
  if (!crypto.timingSafeEqual(actualSigBuf, expectedSigBuf)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!decoded || decoded.sub !== "owner") return false;
    if (typeof decoded.exp !== "number" || Date.now() >= decoded.exp) return false;
    const currentVersion = getActiveCredentialVersion();
    if (currentVersion === "none" || decoded.v !== currentVersion) return false;
    return true;
  } catch {
    return false;
  }
}

export function getPinAuthStatus(): {
  configured: boolean;
  source: "env" | "claimed" | "unconfigured";
} {
  if (getEnvPin().length > 0) {
    return { configured: true, source: "env" };
  }
  if (readClaimedCredential()) {
    return { configured: true, source: "claimed" };
  }
  return { configured: false, source: "unconfigured" };
}

/**
 * Identify the client for lockout/rate-limit purposes. Forwarding headers
 * are never read directly here: they are client-controlled. Only when the
 * owner explicitly enables TRUST_PROXY (and Express is configured with it)
 * is req.ip used, because Express then derives it from the trusted proxy
 * chain. Otherwise the raw socket address is used.
 */
function getClientKey(req: Request): string {
  const raw = isTrustProxyEnabled()
    ? req.ip || req.socket?.remoteAddress || "local"
    : req.socket?.remoteAddress || "local";
  return raw.replace(/^::ffff:/i, "").toLowerCase();
}

function pruneTrackers(now: number): void {
  for (const [key, record] of attemptTracker) {
    if (record.lockedUntil <= now && now - record.lastSeenAt > TRACKER_TTL_MS) {
      attemptTracker.delete(key);
    }
  }
  // Hard cap so spoofed/rotating source addresses cannot grow memory
  // without bound. Evict the least recently seen unlocked records first;
  // the global counter still limits guessing even if a record is evicted.
  if (attemptTracker.size > MAX_TRACKED_CLIENTS) {
    const evictable = [...attemptTracker.entries()]
      .filter(([, record]) => record.lockedUntil <= now)
      .sort((a, b) => a[1].lastSeenAt - b[1].lastSeenAt);
    for (const [key] of evictable) {
      if (attemptTracker.size <= MAX_TRACKED_CLIENTS) break;
      attemptTracker.delete(key);
    }
  }
  for (const [key, record] of authRateTracker) {
    if (now - record.lastSeenAt > AUTH_RATE_WINDOW_MS) {
      authRateTracker.delete(key);
    }
  }
  if (authRateTracker.size > MAX_TRACKED_CLIENTS) {
    const evictable = [...authRateTracker.entries()].sort(
      (a, b) => a[1].lastSeenAt - b[1].lastSeenAt,
    );
    for (const [key] of evictable) {
      if (authRateTracker.size <= MAX_TRACKED_CLIENTS) break;
      authRateTracker.delete(key);
    }
  }
  if (globalAttemptRecord.lockedUntil <= now && now - globalAttemptRecord.lastSeenAt > TRACKER_TTL_MS) {
    globalAttemptRecord = freshAttemptRecord(now);
  }
}

function currentLockoutMs(clientKey: string, now: number): number {
  const record = attemptTracker.get(clientKey);
  const perIpMs = record && record.lockedUntil > now ? record.lockedUntil - now : 0;
  const globalMs = globalAttemptRecord.lockedUntil > now ? globalAttemptRecord.lockedUntil - now : 0;
  return Math.max(perIpMs, globalMs);
}

function recordFailure(
  record: AuthAttemptRecord,
  now: number,
  maxFailures: number,
  durationsMs: number[],
): { lockedUntil: number; remaining: number } {
  // Failures older than the window no longer count toward the next lockout,
  // but the lock level (backoff memory) is kept until the record expires.
  if (record.lastFailureAt > 0 && now - record.lastFailureAt > FAILURE_WINDOW_MS) {
    record.failures = 0;
  }
  record.failures += 1;
  record.lastFailureAt = now;
  record.lastSeenAt = now;
  if (record.failures >= maxFailures) {
    const duration = durationsMs[Math.min(record.lockLevel, durationsMs.length - 1)];
    record.lockedUntil = now + duration;
    record.lockLevel += 1;
    record.failures = 0;
    return { lockedUntil: record.lockedUntil, remaining: 0 };
  }
  return { lockedUntil: 0, remaining: maxFailures - record.failures };
}

function isWeakNewPin(pin: string): boolean {
  if (/^(.)\1+$/.test(pin)) return true; // 111111, aaaaaa, ...
  const digits = "01234567890123456789";
  const reversedDigits = "98765432109876543210";
  if (/^\d+$/.test(pin) && (digits.includes(pin) || reversedDigits.includes(pin))) return true;
  return false;
}

function validateNewPinFormat(rawPin: unknown): { valid: boolean; pin: string; error?: string } {
  if (typeof rawPin !== "string") {
    return { valid: false, pin: "", error: "PIN harus berupa teks atau angka." };
  }
  const trimmed = rawPin.trim();
  if (trimmed.length < MIN_NEW_PIN_LENGTH || trimmed.length > MAX_NEW_PIN_LENGTH) {
    return {
      valid: false,
      pin: "",
      error: `PIN baru harus terdiri dari ${MIN_NEW_PIN_LENGTH} hingga ${MAX_NEW_PIN_LENGTH} karakter.`,
    };
  }
  if (isWeakNewPin(trimmed)) {
    return {
      valid: false,
      pin: "",
      error: "PIN terlalu mudah ditebak. Hindari angka berurutan atau karakter yang sama semua.",
    };
  }
  return { valid: true, pin: trimmed };
}

function validateLoginPinFormat(rawPin: unknown): { valid: boolean; pin: string } {
  // Login accepts existing PINs, including legacy PINs shorter than the
  // current minimum, so tightening the policy never locks the owner out.
  if (typeof rawPin !== "string") return { valid: false, pin: "" };
  const trimmed = rawPin.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_LOGIN_PIN_LENGTH) {
    return { valid: false, pin: "" };
  }
  return { valid: true, pin: trimmed };
}

/**
 * Coarse per-IP + global rate limit for POST /api/auth/* endpoints.
 * The stricter failure lockout in handleVerifyPin still applies on top.
 */
export function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  pruneTrackers(now);
  const clientKey = getClientKey(req);

  let record = authRateTracker.get(clientKey);
  if (!record || now - record.windowStartedAt >= AUTH_RATE_WINDOW_MS) {
    record = { count: 0, windowStartedAt: now, lastSeenAt: now };
    authRateTracker.set(clientKey, record);
  }
  if (now - globalAuthRateRecord.windowStartedAt >= AUTH_RATE_WINDOW_MS) {
    globalAuthRateRecord = { count: 0, windowStartedAt: now, lastSeenAt: now };
  }

  record.count += 1;
  record.lastSeenAt = now;
  globalAuthRateRecord.count += 1;
  globalAuthRateRecord.lastSeenAt = now;

  if (record.count > AUTH_RATE_MAX_PER_IP || globalAuthRateRecord.count > AUTH_RATE_MAX_GLOBAL) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((record.windowStartedAt + AUTH_RATE_WINDOW_MS - now) / 1000),
    );
    res.setHeader("Retry-After", String(retryAfterSec));
    return res.status(429).json({
      success: false,
      errorType: "RATE_LIMITED",
      retryAfterSec,
      error: `Terlalu banyak permintaan autentikasi. Tunggu ${retryAfterSec} detik sebelum mencoba lagi.`,
    });
  }

  return next();
}

export function handleGetAuthStatus(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const status = getPinAuthStatus();
  const now = Date.now();
  pruneTrackers(now);
  const lockedOutMs = currentLockoutMs(getClientKey(req), now);

  return res.json({
    success: true,
    data: {
      configured: status.configured,
      source: status.source,
      lockedOutMs,
      setupAllowed: isPinSetupAllowed(),
      minPinLength: MIN_NEW_PIN_LENGTH,
    },
  });
}

export async function handleSetupFirstPin(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  try {
    const currentStatus = getPinAuthStatus();
    if (currentStatus.configured) {
      return res.status(409).json({
        success: false,
        error: "PIN pribadi sudah terdaftar. Silakan masukkan PIN Anda untuk membuka aplikasi.",
      });
    }

    if (!isPinSetupAllowed()) {
      return res.status(403).json({
        success: false,
        errorType: "PIN_SETUP_DISABLED",
        error:
          "Pembuatan PIN lewat aplikasi dimatikan di production. Pemilik aplikasi: atur APP_ACCESS_PIN (minimal 6 karakter) di secret hosting, atau aktifkan ALLOW_PIN_SETUP=true sementara, buat PIN, lalu matikan lagi.",
      });
    }

    const validation = validateNewPinFormat(req.body?.pin);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.error || "Format PIN tidak valid.",
      });
    }

    const saltHex = crypto.randomBytes(16).toString("hex");
    const hashHex = (await hashPinWithScrypt(validation.pin, saltHex)).toString("hex");
    // Re-check after the await: a concurrent setup may have won the race.
    if (getPinAuthStatus().configured) {
      return res.status(409).json({
        success: false,
        error: "PIN pribadi sudah terdaftar. Silakan masukkan PIN Anda untuk membuka aplikasi.",
      });
    }
    writeClaimedCredential({
      salt: saltHex,
      hash: hashHex,
      createdAt: new Date().toISOString(),
    });

    const session = signSessionToken();
    return res.json({
      success: true,
      data: {
        token: session.token,
        expiresAt: session.expiresAt,
        source: "claimed",
        pinUpgradeRecommended: false,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Gagal menyimpan PIN. Silakan coba lagi.",
    });
  }
}

export async function handleVerifyPin(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  try {
    const currentStatus = getPinAuthStatus();
    if (!currentStatus.configured) {
      return res.status(400).json({
        success: false,
        errorType: "PIN_NOT_CONFIGURED",
        error: "PIN belum dibuat. Silakan buat PIN pribadi terlebih dahulu.",
      });
    }

    const clientKey = getClientKey(req);
    const now = Date.now();
    pruneTrackers(now);
    const lockedOutMs = currentLockoutMs(clientKey, now);
    if (lockedOutMs > 0) {
      const retryAfterSec = Math.ceil(lockedOutMs / 1000);
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        errorType: "RATE_LIMITED",
        retryAfterSec,
        error: `Terlalu banyak percobaan PIN salah. Tunggu ${retryAfterSec} detik sebelum mencoba lagi.`,
      });
    }

    const validation = validateLoginPinFormat(req.body?.pin);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: "Masukkan PIN yang valid.",
      });
    }

    const matched = await verifyPinAgainstActiveConfig(validation.pin);
    if (!matched) {
      const failedAt = Date.now();
      let record = attemptTracker.get(clientKey);
      if (!record) {
        record = freshAttemptRecord(failedAt);
        attemptTracker.set(clientKey, record);
      }
      const perIp = recordFailure(record, failedAt, MAX_FAILED_ATTEMPTS_PER_IP, LOCKOUT_DURATIONS_MS);
      const global = recordFailure(
        globalAttemptRecord,
        failedAt,
        MAX_FAILED_ATTEMPTS_GLOBAL,
        GLOBAL_LOCKOUT_DURATIONS_MS,
      );
      const lockedUntil = Math.max(perIp.lockedUntil, global.lockedUntil);
      if (lockedUntil > failedAt) {
        const retryAfterSec = Math.ceil((lockedUntil - failedAt) / 1000);
        res.setHeader("Retry-After", String(retryAfterSec));
        return res.status(401).json({
          success: false,
          errorType: "INVALID_PIN",
          retryAfterSec,
          error: `Terlalu banyak percobaan salah. Terkunci selama ${retryAfterSec} detik.`,
        });
      }
      return res.status(401).json({
        success: false,
        errorType: "INVALID_PIN",
        error: `PIN salah. Sisa percobaan: ${perIp.remaining} kali.`,
      });
    }

    attemptTracker.delete(clientKey);
    // A successful owner login clears the global failure count, but not
    // its backoff level, so interleaved guessing keeps getting slower.
    globalAttemptRecord.failures = 0;
    globalAttemptRecord.lastSeenAt = Date.now();
    const session = signSessionToken();
    return res.json({
      success: true,
      data: {
        token: session.token,
        expiresAt: session.expiresAt,
        source: currentStatus.source,
        pinUpgradeRecommended: validation.pin.length < MIN_NEW_PIN_LENGTH,
      },
    });
  } catch {
    return res.status(500).json({
      success: false,
      error: "Gagal memverifikasi PIN. Silakan coba lagi.",
    });
  }
}

export function requirePinAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      errorType: "AUTH_REQUIRED",
      error: "Akses terkunci. Masukkan PIN pribadi Anda terlebih dahulu.",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!verifySessionToken(token)) {
    return res.status(401).json({
      success: false,
      errorType: "AUTH_REQUIRED",
      error: "Sesi PIN kedaluwarsa atau tidak valid. Silakan masukkan ulang PIN Anda.",
    });
  }

  return next();
}

// Test-only helpers. Not used by the running server.
export const __pinAuthTestUtils = {
  resetStateForTests(): void {
    cachedClaimedCredential = undefined;
    attemptTracker.clear();
    authRateTracker.clear();
    globalAttemptRecord = freshAttemptRecord(0);
    globalAuthRateRecord = { count: 0, windowStartedAt: 0, lastSeenAt: 0 };
  },
  getClientKey,
  validateNewPinFormat,
  isPinSetupAllowed,
  attemptTrackerSize: () => attemptTracker.size,
};
