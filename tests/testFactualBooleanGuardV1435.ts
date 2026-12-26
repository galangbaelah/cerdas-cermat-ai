import assert from "node:assert/strict";
import test from "node:test";
import { analyzeReasoning } from "../server/reasoningEngine";
import { solveLocalGeneralKnowledge } from "../server/localGeneralKnowledge";

/**
 * Held-out v1.4.35 — patch A+B+E (bedah guard lolos live v1.4.34).
 * Semua kasus boolean lewat analyzeReasoning (jalur penuh), bukan fungsi
 * terisolasi: celah v1.4.34 adalah engine lain yang tidak pernah dites.
 */

const ans = (q: string) => analyzeReasoning(q).resolvedAnswer;

test("R42-04 persis: tidak semua di awal bukan YA lokal", () => {
  assert.notEqual(
    ans("Tidak semua burung bisa terbang. Penguin adalah burung. Apakah dari premis itu pasti penguin bisa terbang?"),
    "YA",
  );
});

test("R42-05 persis: apakah menurut premis tidak bisa bukan YA", () => {
  assert.notEqual(
    ans("Jika semua burung bisa terbang dan penguin adalah burung, apakah menurut premis itu penguin tidak bisa terbang?"),
    "YA",
  );
});

test("redaksi test lama A4/A6 lewat jalur penuh bukan YA", () => {
  assert.notEqual(
    ans("Tidak semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?"),
    "YA",
  );
  assert.notEqual(
    ans("Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin tidak bisa terbang?"),
    "YA",
  );
});

test("polaritas taksonomi ternegasi bukan YA", () => {
  assert.notEqual(ans("Apakah penguin bukan burung?"), "YA");
  assert.notEqual(ans("Apakah paus bukan mamalia?"), "YA");
  assert.notEqual(ans("Apakah kelelawar bukan mamalia?"), "YA");
  assert.notEqual(ans("Apakah laba-laba bukan serangga?"), "TIDAK");
});

test("boolean taksonomi sah tetap lokal YA/TIDAK", () => {
  assert.equal(ans("Apakah penguin adalah burung?"), "YA");
  assert.equal(ans("Apakah paus mamalia?"), "YA");
  assert.equal(ans("Apakah paus adalah ikan?"), "TIDAK");
  assert.equal(ans("Apakah hiu adalah mamalia?"), "TIDAK");
  assert.equal(ans("Apakah kelelawar termasuk jenis burung?"), "TIDAK");
  assert.equal(ans("Apakah laba-laba adalah serangga?"), "TIDAK");
});

test("premis boolean sah tetap YA menurut premis jalur penuh", () => {
  assert.equal(
    ans("Semua burung bisa terbang. Penguin adalah burung. Menurut premis, apakah penguin bisa terbang?"),
    "YA",
  );
});

test("entitas baru anti-hafalan: premis+kuantor/negasi abstain", () => {
  assert.notEqual(
    ans("Tidak semua ikan bisa berenang cepat. Lele adalah ikan. Apakah dari premis itu pasti lele bisa berenang cepat?"),
    "YA",
  );
  assert.notEqual(
    ans("Semua mamalia menyusui. Paus adalah mamalia. Menurut premis, apakah paus tidak menyusui?"),
    "YA",
  );
  assert.notEqual(ans("Apakah hiu bukan ikan?"), "YA");
});

test("ibu kota sibling: sah tetap, ternegasi abstain", () => {
  assert.equal(ans("Apakah Jakarta adalah ibu kota Indonesia?"), "YA");
  assert.equal(ans("Apakah Sydney adalah ibu kota resmi negara Australia?"), "TIDAK");
  assert.notEqual(ans("Apakah Jakarta bukan ibu kota Indonesia?"), "YA");
});

test("E: Perang Padri berakhir 1838, Bonjol ditangkap 1837 dibedakan", () => {
  assert.equal(
    solveLocalGeneralKnowledge("Perang Padri di Sumatra Barat berakhir pada tahun berapa?")?.answer,
    "1838",
  );
  const bonjol = solveLocalGeneralKnowledge("Tuanku Imam Bonjol ditangkap Belanda pada tahun berapa?")?.answer;
  assert.ok(bonjol === undefined || bonjol === "1837", `Bonjol: ${bonjol}`);
  // Sibling timeline tidak berubah
  assert.equal(solveLocalGeneralKnowledge("Perang Diponegoro berakhir pada tahun berapa?")?.answer, "1830");
  assert.equal(solveLocalGeneralKnowledge("Tanam Paksa dihapuskan pada tahun berapa?")?.answer, "1870");
});
