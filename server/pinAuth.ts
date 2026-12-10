import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Request, Response, NextFunction } from "express";

interface StoredPinCredential {
  salt: string;
  hash: string;
  createdAt: string;
}

interface AuthAttemptRecord {
  failures: number;
  lockedUntil: number;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const PIN_STORE_FILE = path.resolve(DATA_DIR, "pin-auth.json");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60 * 1000; // 60 seconds cooldown

// In-memory random HMAC signing secret fallback if PIN_SESSION_SECRET env is absent
const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32).toString("hex");
// Ephemeral salt for timing-safe env PIN hashing
const ENV_PIN_COMPARE_SALT = crypto.randomBytes(16).toString("hex");

let cachedClaimedCredential: StoredPinCredential | null | undefined = undefined;
const attemptTracker = new Map<string, AuthAttemptRecord>();

function getSessionSecret(): string {
  const envSecret = process.env.PIN_SESSION_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : IN_MEMORY_SESSION_SECRET;
}

function getEnvPin(): string {
  return (process.env.APP_ACCESS_PIN || "").trim();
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
  } catch {
    // Fall back to unconfigured if file unreadable/corrupt
  }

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

function hashPinWithScrypt(pin: string, saltHex: string): Buffer {
  return crypto.scryptSync(pin, saltHex, 64);
}

function verifyPinAgainstActiveConfig(candidatePin: string): boolean {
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
  const candidateBuf = hashPinWithScrypt(candidatePin, claimed.salt);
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

function getClientKey(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim().length > 0) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "local";
}

function validatePinFormat(rawPin: unknown): { valid: boolean; pin: string; error?: string } {
  if (typeof rawPin !== "string") {
    return { valid: false, pin: "", error: "PIN harus berupa teks atau angka." };
  }
  const trimmed = rawPin.trim();
  if (trimmed.length < 4 || trimmed.length > 24) {
    return { valid: false, pin: "", error: "PIN harus terdiri dari 4 hingga 24 karakter." };
  }
  return { valid: true, pin: trimmed };
}

export function handleGetAuthStatus(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const status = getPinAuthStatus();
  const clientKey = getClientKey(req);
  const record = attemptTracker.get(clientKey);
  const now = Date.now();
  const lockedOutMs = record && record.lockedUntil > now ? record.lockedUntil - now : 0;

  return res.json({
    success: true,
    data: {
      configured: status.configured,
      source: status.source,
      lockedOutMs,
    },
  });
}

export function handleSetupFirstPin(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  const currentStatus = getPinAuthStatus();
  if (currentStatus.configured) {
    return res.status(409).json({
      success: false,
      error: "PIN pribadi sudah terdaftar. Silakan masukkan PIN Anda untuk membuka aplikasi.",
    });
  }

  const validation = validatePinFormat(req.body?.pin);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: validation.error || "Format PIN tidak valid.",
    });
  }

  const saltHex = crypto.randomBytes(16).toString("hex");
  const hashHex = hashPinWithScrypt(validation.pin, saltHex).toString("hex");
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
    },
  });
}

export function handleVerifyPin(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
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
  const record = attemptTracker.get(clientKey);
  if (record && record.lockedUntil > now) {
    const retryAfterSec = Math.ceil((record.lockedUntil - now) / 1000);
    return res.status(429).json({
      success: false,
      errorType: "RATE_LIMITED",
      retryAfterSec,
      error: `Terlalu banyak percobaan PIN salah. Tunggu ${retryAfterSec} detik sebelum mencoba lagi.`,
    });
  }

  const validation = validatePinFormat(req.body?.pin);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      error: "Masukkan PIN yang valid.",
    });
  }

  const matched = verifyPinAgainstActiveConfig(validation.pin);
  if (!matched) {
    const nextFailures = (record && record.lockedUntil <= now ? record.failures : 0) + 1;
    const lockedUntil = nextFailures >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0;
    attemptTracker.set(clientKey, {
      failures: lockedUntil > 0 ? 0 : nextFailures,
      lockedUntil,
    });
    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - nextFailures);
    return res.status(401).json({
      success: false,
      errorType: "INVALID_PIN",
      error:
        lockedUntil > 0
          ? "Terlalu banyak percobaan salah. Terkunci selama 60 detik."
          : `PIN salah. Sisa percobaan: ${remaining} kali.`,
    });
  }

  attemptTracker.delete(clientKey);
  const session = signSessionToken();
  return res.json({
    success: true,
    data: {
      token: session.token,
      expiresAt: session.expiresAt,
      source: currentStatus.source,
    },
  });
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
