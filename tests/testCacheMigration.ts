import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { ENGINE_CACHE_VERSION } from "../server/learnedCache";

test("version cache sync", () => {
  assert.equal(JSON.parse(readFileSync("package.json", "utf8")).version, APP_VERSION_NUMBER);
  assert.equal(CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
  assert.match(ENGINE_CACHE_VERSION, /^\d{8}\.\d+$/);
});

test("runtime learned cache stays out of git and env example keeps fast model", () => {
  const gitignore = readFileSync(".gitignore", "utf8");
  assert.match(gitignore, /^server\/data\/\*\.json$/m);
  assert.match(gitignore, /^server\/data\/\*\.json\.tmp\.\*$/m);

  const envExample = readFileSync(".env.example", "utf8");
  assert.match(envExample, /^BANGUNWEB_MODEL="deepseek-v4-flash"$/m);
});
