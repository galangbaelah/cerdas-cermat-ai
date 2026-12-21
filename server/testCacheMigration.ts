import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { APP_VERSION_NUMBER } from "../src/constants/appVersion";
import { CLIENT_ENGINE_CACHE_VERSION } from "../src/utils/instantCacheVersion";
import { ENGINE_CACHE_VERSION } from "./learnedCache";
test("version cache sync",()=>{assert.equal(JSON.parse(readFileSync("package.json","utf8")).version,APP_VERSION_NUMBER);assert.equal(CLIENT_ENGINE_CACHE_VERSION,ENGINE_CACHE_VERSION);assert.equal(ENGINE_CACHE_VERSION,"20261215.42");});
