import assert from "node:assert/strict";
import test from "node:test";
import { hedgeDelayMs, externalDeadlineMs, validateExternalAnswer } from "../server/hedgedExternal";
test("v1.4.43 hedging default mati, env eksplisit bisa menyalakan", () => {
  assert.equal(hedgeDelayMs({}), 0);
  assert.equal(hedgeDelayMs({ CERDAS_HEDGE_MS: "2400" }), 2400);
});
test("v1.4.43 deadline eksternal 6 detik", () => {
  assert.equal(externalDeadlineMs(), 6000);
});
test("validator eksternal tetap aktif", () => {
  assert.equal(validateExternalAnswer("Bahasa resmi Jepang dan Korea Selatan apa?", "Bahasa Korea").valid, false);
  assert.equal(validateExternalAnswer("Bahasa resmi Jepang dan Korea Selatan apa?", "Bahasa Jepang dan Bahasa Korea").valid, true);
});
