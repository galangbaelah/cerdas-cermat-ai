/** v1.4.63: aturan untuk soal isian tidak boleh merusak jawaban pilihan ganda yang sudah benar. */
import assert from "node:assert/strict";
import { extractMultipleChoice } from "../shared/math/mathPrimitives";
import { findOptionForAnswer, findOptionNaming, isListedOption, splitListedOptions } from "../shared/listedOptions";
import { verifyAnswerContract } from "../server/answerVerifier";
import { parseUniversalQuestionIR } from "../server/universalQuestionParser";
import { detectUnanchoredAnaphor, resolveFollowUpQuery } from "../server/conversationContext";
import { validateExternalAnswer } from "../server/hedgedExternal";
import { normalizeDiscordInput } from "../server/inputNormalizer";
import { solveDeterministicMath } from "../server/localMath";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { demandsSeveralOptions, ekstrak_huruf_multiple, parseOptionsFromQuestion, solveLocalOptions } from "../server/quizUtils";

// Pembaca pilihan: baris baru, satu baris, dan pilihan yang berupa pertanyaan.
const ASK = "Kecelakaan terjadi di Bogor. Pertanyaan yang tepat untuk kalimat itu adalah A. Siapa korbannya? B. Di mana kecelakaan itu terjadi? C. Kapan terjadinya?";
assert.equal(splitListedOptions(ASK)?.options.size, 3);
assert.ok(isListedOption("B. Di mana kecelakaan itu terjadi?", ASK));
assert.ok(isListedOption("Di mana kecelakaan itu terjadi", ASK));
assert.ok(isListedOption("C", ASK));
assert.ok(!isListedOption("D. Mengapa?", ASK));
assert.ok(!isListedOption("B. Siapa korbannya?", ASK));
assert.ok(!isListedOption("TIDAK PASTI", ASK));
assert.equal(splitListedOptions("Siapa penemu vitamin C. Jelaskan?"), null);
assert.equal(splitListedOptions("Siapa presiden pertama Indonesia?"), null);
assert.ok(verifyAnswerContract("C. Kapan terjadinya?", parseUniversalQuestionIR(ASK), 95).isValid);

// Nama harus sama dengan pilihannya, bukan sekadar termuat.
const many = new Map([["A", "Asia dan Afrika"], ["B", "Benua Asia"], ["C", "Eropa"]]);
assert.deepEqual(findOptionNaming("Asia", many), ["B", "Benua Asia"]);
assert.equal(findOptionNaming("Afrika", many), null);

// Kata ganti di soal yang lengkap bukan "konteks belum cukup".
const STORY = "Rani gemar bernyanyi sejak kecil. Ia sering menjuarai lomba. Sikap Rani patut ditiru karena?";
const MCQ = "Lembaga tersebut didirikan pada tahun 1945.\nA. PBB\nB. ASEAN\nC. NATO";
for (const q of [STORY, MCQ]) assert.equal(detectUnanchoredAnaphor(q), false, q);
assert.equal(detectUnanchoredAnaphor("Kapan ia lahir?"), true);
assert.equal(resolveFollowUpQuery(STORY, "v1463").resolvedQuestion, STORY);

// Satu pilihan diterima kecuali soalnya tegas meminta beberapa.
const ORGANS = "Pernyataan yang benar tentang organ pernapasan adalah\nA. Alveolus tempat pertukaran gas\nB. Hidung menghasilkan urine\nC. Trakea memompa darah";
const PICK = "Pilih dua jawaban yang benar. Planet kebumian adalah\nA. Bumi\nB. Mars\nC. Saturnus";
assert.equal(demandsSeveralOptions(ORGANS, "A. Alveolus tempat pertukaran gas", parseOptionsFromQuestion(ORGANS)), false);
assert.equal(demandsSeveralOptions(PICK, "A. Bumi", parseOptionsFromQuestion(PICK)), true);
const TWO = "Siapakah dua tokoh yang membacakan dan mengetik teks proklamasi?\nA. Dwitunggal\nB. Hatta dan Subardjo";
assert.ok(validateExternalAnswer(TWO, "A. Dwitunggal").valid);

// Huruf di dalam isi pilihan bukan pilihan kedua.
assert.deepEqual(ekstrak_huruf_multiple("A. ½ (c - a)"), ["A"]);
assert.deepEqual(ekstrak_huruf_multiple("B. Kuat arus – ampere (A)"), ["B"]);
assert.deepEqual(ekstrak_huruf_multiple("E. 240 C."), ["E"]);
assert.deepEqual(ekstrak_huruf_multiple("A. Kucing, B. Paus"), ["A", "B"]);
assert.deepEqual(ekstrak_huruf_multiple("A, C, D"), ["A", "C", "D"]);

// Menyebut "burung" atau "planet" belum berarti menanyakan jenisnya.
const solve = (q: string) => solveLocalOptions(q, parseOptionsFromQuestion(q), "SINGLE_CHOICE", 1)?.answer ?? null;
assert.equal(solve("Burung terbang memakai sayap. Gaya yang mengangkatnya disebut\nA. gaya angkat\nB. gaya ayam\nC. gaya magnet"), null);
assert.match(solve("Hewan berikut yang termasuk unggas adalah\nA. Ayam\nB. Kambing\nC. Sapi") ?? "", /^A/);

// Kata baku tidak diganti; salah ketik sungguhan tetap diperbaiki.
const clean = (q: string) => normalizeDiscordInput(q).normalizedQuery;
for (const [q, kept] of [
  ["Apa fungsi anggaran rumah tangga?", "rumah tangga"], ["Apa contoh perubahan fisik?", "fisik"],
  ["Berapa jumlah korban tsunami Aceh?", "korban"], ["Apa bahan pembuat pasir kuarsa?", "pasir"],
] as const) assert.ok(clean(q).includes(kept), clean(q));
assert.ok(clean("Apa nama gua tersebut?\nA. Gua Jatijajar\nB. Gua Gong").startsWith("Apa nama gua"));
assert.ok(/fotosintesis/i.test(clean("apa itu fotosintesiss?")));

// Satuan yang diminta setelah titik-titik dipakai.
assert.equal(solveDeterministicMath("Motor menempuh jarak 108 km dalam waktu 2 jam, maka kecepatannya adalah … m/s\nA. 110\nB. 60\nC. 54\nD. 15")?.answer, "D. 15");

// Browser mencocokkan pilihan dengan angka utuh, dan gerak bolak-balik bukan penjumlahan satuan.
assert.equal(tryInstantClientSolve("1 g/cm3 = .... kg/m3\nA. 100\nB. 1.000\nC. 10.000\nD. 100.000", "AUTO")?.answer, "B. 1.000");
assert.equal(tryInstantClientSolve("Budi berjalan ke utara sejauh 150 meter, kemudian berbalik ke selatan sejauh 50 meter. Besar perpindahan Budi adalah ... m\nA. 200\nB. 150\nC. 100", "AUTO"), null);

// Periksa hasil kedua jalur, bukan hanya fungsi pencocokan.
for (const bad of ["5%", "5²", "5½", "5 + 1", "5/2", "5^2", "5,1", "-5"]) {
  const q = "2 + 3 = ? A. " + bad + " B. 4 + 1";
  assert.equal(findOptionForAnswer("5", { A: bad, B: "4 + 1" }), null, bad);
  assert.equal(isListedOption("A. 5", q), false, bad);
  assert.equal(solveDeterministicMath(q), null, q);
  assert.equal(tryInstantClientSolve(q, "AUTO"), null, q);
}
assert.ok(isListedOption("A. −5", "Pilih? A. -5 B. 5"));
assert.ok(!isListedOption("A. 5", "Pilih? A. -5 B. 5"));
assert.equal(findOptionForAnswer("54", { A: "54 km/jam", B: "540" }), "A");
assert.equal(findOptionForAnswer("5", { A: "5 cm", B: "5 m" }), null);
assert.equal(findOptionForAnswer("5", { A: "5%", B: "5" }), "B");
for (const q of ["Pilih? A. Vitamin B. B. Vitamin C. C. Vitamin D.", "Pilih?\na. Vitamin B.\nb. Vitamin C.\nc. Vitamin D."]) {
  const expected = { A: "Vitamin B.", B: "Vitamin C.", C: "Vitamin D." };
  assert.deepEqual(Object.fromEntries(splitListedOptions(q)!.options), expected);
  assert.deepEqual(Object.fromEntries(parseOptionsFromQuestion(q)), expected);
  assert.deepEqual(extractMultipleChoice(q).options, expected);
  assert.ok(isListedOption("B. Vitamin C", q));
}
console.log("ALL v1.4.63 REGRESSION TESTS PASSED");
