/**
 * Regression tests for the stale-cache leak found live 2026-12-14.
 *
 * After PR #3 versioned the server caches, repeat questions still
 * returned pre-fix wrong answers labelled CACHE ("Peru" for the Lima
 * continent question, "Padang Panjang" for Danau Singkarak, and the old
 * garbled age explanation). Root cause: the browser instant cache
 * (src/utils/instantClientSolver.ts) is checked before the backend,
 * persists in localStorage for 7 days, and carried no engine version in
 * its storage key, entry keys, or entries.
 *
 * Run: npm run test:cache-version (pure local, no paid API calls)
 */
import { readFileSync } from "node:fs";
import { ENGINE_CACHE_KEY_PREFIX, ENGINE_CACHE_VERSION } from "../server/learnedCache";
import { APP_CHANGELOG, APP_VERSION, APP_VERSION_NUMBER } from "../src/constants/appVersion";
import {
  CLIENT_ENGINE_CACHE_VERSION,
  INSTANT_CACHE_STORAGE_KEY,
  LEGACY_INSTANT_CACHE_STORAGE_KEYS,
  isCurrentInstantCacheEntry,
} from "../src/utils/instantCacheVersion";

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = "") {
  if (cond) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const TTL = 7 * 24 * 60 * 60 * 1000;
const now = Date.now();

// 1. Client and server engine versions must stay in sync, otherwise one
//    layer flushes while the other keeps serving stale answers.
check(
  "versi client == versi server",
  CLIENT_ENGINE_CACHE_VERSION === ENGINE_CACHE_VERSION,
  `${CLIENT_ENGINE_CACHE_VERSION} vs ${ENGINE_CACHE_VERSION}`
);
check(
  "prefix kunci server memuat versi",
  ENGINE_CACHE_KEY_PREFIX === `ENG:${ENGINE_CACHE_VERSION}:`,
  ENGINE_CACHE_KEY_PREFIX
);

// 2. Browser storage key is versioned; pre-versioning keys are legacy
//    and removed on hydrate.
check(
  "storage key browser memuat versi",
  INSTANT_CACHE_STORAGE_KEY.includes(CLIENT_ENGINE_CACHE_VERSION),
  INSTANT_CACHE_STORAGE_KEY
);
check(
  "storage key lama terdaftar sebagai legacy",
  LEGACY_INSTANT_CACHE_STORAGE_KEYS.includes("cerdas_cermat_instant_cache_v2" as never) &&
    LEGACY_INSTANT_CACHE_STORAGE_KEYS.includes("cerdas_cermat_instant_cache_v1" as never)
);
check(
  "storage key aktif bukan key legacy",
  !(LEGACY_INSTANT_CACHE_STORAGE_KEYS as readonly string[]).includes(INSTANT_CACHE_STORAGE_KEY)
);

// 3. The exact leaking entries: fresh but written by a previous
//    deployment (no version field) must be unreadable.
check(
  "entri legacy tanpa versi ditolak (kasus Peru)",
  !isCurrentInstantCacheEntry({ answer: "Peru", timestamp: now }, now, TTL)
);
check(
  "entri versi lama ditolak (kasus Padang Panjang)",
  !isCurrentInstantCacheEntry(
    { answer: "Padang Panjang", timestamp: now, engineCacheVersion: "20261214.1" },
    now,
    TTL
  )
);
check(
  "entri versi saat ini diterima",
  isCurrentInstantCacheEntry(
    { answer: "Amerika Selatan", timestamp: now, engineCacheVersion: CLIENT_ENGINE_CACHE_VERSION },
    now,
    TTL
  )
);
check(
  "entri versi saat ini tapi kedaluwarsa ditolak",
  !isCurrentInstantCacheEntry(
    {
      answer: "Padang",
      timestamp: now - TTL - 1,
      engineCacheVersion: CLIENT_ENGINE_CACHE_VERSION,
    },
    now,
    TTL
  )
);
check("entri kosong/null ditolak", !isCurrentInstantCacheEntry(null, now, TTL));
check(
  "entri jawaban kosong ditolak",
  !isCurrentInstantCacheEntry(
    { answer: "  ", timestamp: now, engineCacheVersion: CLIENT_ENGINE_CACHE_VERSION },
    now,
    TTL
  )
);

// 4. Single canonical version & cache synchronization check across all 4 locations
const pkgJson = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
check(
  "package.json version == APP_VERSION_NUMBER",
  pkgJson.version === APP_VERSION_NUMBER && /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER),
  `${pkgJson.version} vs ${APP_VERSION_NUMBER}`
);
check(
  "APP_CHANGELOG teratas sinkron dengan APP_VERSION",
  Array.isArray(APP_CHANGELOG) && APP_CHANGELOG.length > 0 && APP_CHANGELOG[0].version === APP_VERSION,
  `${APP_CHANGELOG[0]?.version} vs ${APP_VERSION}`
);
check(
  "format ENGINE_CACHE_VERSION YYYYMMDD.N valid",
  /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION),
  ENGINE_CACHE_VERSION
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
