/** v1.4.55: Verify DeepSeek hanya aktif lewat ?verify=1, apa pun pilihan lama yang tersimpan. */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { AUTO_VERIFY_STORAGE_KEY, useQuizPreferences } from "../src/hooks/useQuizPreferences";

const saved: Record<string, string> = { [AUTO_VERIFY_STORAGE_KEY]: "true" };
const define = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
define("localStorage", { getItem: (key: string) => saved[key] ?? null, setItem: () => {}, removeItem: () => {} });

function readPreferences(search: string) {
  define("window", { location: { search } });
  let prefs!: ReturnType<typeof useQuizPreferences>;
  renderToString(createElement(() => {
    prefs = useQuizPreferences(false);
    return null;
  }));
  return prefs;
}

const normal = readPreferences("");
assert.equal(normal.autoVerifyDeepSeek, false, "pilihan lama yang tersimpan diabaikan");
assert.equal(normal.handleToggleAutoVerifyDeepSeek, undefined, "tombol tidak ditampilkan");
assert.equal(normal.deepSeekOnlyMode, false);

const testing = readPreferences("?verify=1");
assert.equal(testing.autoVerifyDeepSeek, true);
assert.equal(typeof testing.handleToggleAutoVerifyDeepSeek, "function");
assert.equal(readPreferences("?deepseekOnly=1").deepSeekOnlyMode, true);

console.log("ALL v1.4.55 REGRESSION TESTS PASSED");
