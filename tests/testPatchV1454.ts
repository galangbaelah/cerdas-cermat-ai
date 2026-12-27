/** v1.4.54: Auto-Baca tidak melewatkan soal yang disalin tepat setelah jawaban keluar. */
import assert from "node:assert/strict";
import { isAppClipboardWriteInFlight, isJustAnsweredQuestion, safeCopyToClipboard } from "../src/utils/clipboardOutput";

const docWith = (writeText: () => Promise<void>) =>
  ({ defaultView: { navigator: { clipboard: { writeText } } } }) as unknown as Document;

let finishWrite = () => {};
const pending = safeCopyToClipboard("Jakarta", docWith(() => new Promise((resolve) => { finishWrite = resolve; })));
assert.equal(isAppClipboardWriteInFlight(), true, "baca ditunda selama jawaban sedang ditulis");
finishWrite();
assert.equal(await pending, true);
assert.equal(isAppClipboardWriteInFlight(), false);

assert.equal(isJustAnsweredQuestion("Siapa penemu telepon?", "Apa ibu kota Indonesia?"), false, "soal baru tetap terbaca");
assert.equal(isJustAnsweredQuestion("Apa ibu  kota Indonesia? ", "Apa ibu kota Indonesia?"), true, "soal yang baru dijawab tidak diulang");
assert.equal(isJustAnsweredQuestion("Apa ibu kota Indonesia?", "Apa ibu kota Indonesia?", 0), false, "di luar jendela waktu boleh ditanya lagi");
assert.equal(isJustAnsweredQuestion("Apa ibu kota Indonesia?", undefined), false);

console.log("ALL v1.4.54 REGRESSION TESTS PASSED");
