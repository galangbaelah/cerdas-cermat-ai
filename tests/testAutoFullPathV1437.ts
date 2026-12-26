import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { ENGINE_REGISTRY, lookupEngine } from "../shared/solverContract";
import { clearCache, processCerdasCermatQuery } from "../server/aiEngine";
import { FACT_BANK_FACTS, validateFactRecords } from "../shared/factBank/factBank";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import {
  clearLearnedCorrections,
  saveLearnedCorrection,
} from "../src/utils/customKnowledgeStore";

/**
 * v1.4.38 — harness jalur penuh AUTO wajib tiap engine terdaftar.
 *
 * Satu pintu seperti pengalaman pengguna AUTO: client instant dulu,
 * lalu server AUTO. Provider TIDAK dipanggil: server dijalankan
 * localOnly, jadi "eskalasi" terbukti dari local-only-gate/TIDAK PASTI
 * (di AUTO live titik itu lanjut DeepSeek->Groq->Gemini). Ini bukti
 * jalur lokal+gerbang, BUKAN bukti live/provider (mock-boundary).
 *
 * Invarian kelas kesalahan serupa: jawaban lokal harus benar; bila
 * target/polaritas/kuantor tidak terbaca, wajib eskalasi, bukan
 * false-positive confidence penuh.
 */

type Expectation =
  | { kind: "answer"; match: RegExp }
  | { kind: "escalate" }
  | { kind: "answerOrEscalate"; match: RegExp };

interface AutoCase {
  registryId: string;
  label: string;
  question: string;
  expect: Expectation;
  /** modelUsed yang diharapkan bila menjawab lokal (opsional). */
  model?: RegExp;
}

const CASES: AutoCase[] = [
  // user-owned (koreksi pengguna, di-seed di test khusus di bawah)
  { registryId: "user-owned", label: "koreksi pengguna menang", question: "Apa nama kucing peliharaan Galang?", expect: { kind: "answer", match: /Mochi/ }, model: /learned-correction/ },
  { registryId: "user-owned", label: "tanpa koreksi eskalasi", question: "Apa nama anjing peliharaan tetangga Galang?", expect: { kind: "escalate" } },

  // fact bank bersumber
  { registryId: "local-fact-bank-engine", label: "ibu kota polity historis", question: "Apa ibu kota Majapahit?", expect: { kind: "answer", match: /Trowulan/ }, model: /fact-bank/ },
  { registryId: "local-fact-bank-engine", label: "donor vs lokasi", question: "Patung Liberty hadiah dari negara apa?", expect: { kind: "answer", match: /Prancis/ }, model: /fact-bank/ },
  { registryId: "local-fact-bank-engine", label: "mata uang transisi abstain", question: "Mata uang Zimbabwe apa?", expect: { kind: "escalate" } },
  { registryId: "local-fact-bank-engine", label: "bahasa de facto tidak dipaksa", question: "Bahasa resmi Jepang apa?", expect: { kind: "answerOrEscalate", match: /Jepang/ } },

  // deterministic
  { registryId: "deterministic-solvers", label: "aritmetika sah", question: "Berapa 17 + 25?", expect: { kind: "answer", match: /^42$/ } },
  { registryId: "deterministic-solvers", label: "pH target persis", question: "pH larutan dengan konsentrasi H+ 10^-3 M berapa?", expect: { kind: "answer", match: /^3$/ } },
  { registryId: "deterministic-solvers", label: "persen sah", question: "Berapa 15% dari 200?", expect: { kind: "answer", match: /^30$/ } },
  { registryId: "deterministic-solvers", label: "di luar pola eskalasi", question: "Berapa akar dari bilangan yang tidak disebutkan?", expect: { kind: "escalate" } },

  // reasoning / boolean / premis
  { registryId: "local-reasoning-engine", label: "silogisme semua sah", question: "Semua mamalia menyusui. Paus adalah mamalia. Apakah paus menyusui?", expect: { kind: "answer", match: /^YA$/i }, model: /reasoning/ },
  { registryId: "local-reasoning-engine", label: "kuantor tidak semua eskalasi", question: "Tidak semua burung bisa terbang. Penguin adalah burung. Apakah pasti penguin bisa terbang?", expect: { kind: "escalate" } },
  { registryId: "local-reasoning-engine", label: "polaritas ternegasi eskalasi", question: "Jika semua burung bisa terbang dan penguin adalah burung, apakah menurut premis itu penguin tidak bisa terbang?", expect: { kind: "escalate" } },
  { registryId: "local-reasoning-engine", label: "konjungsi boolean eskalasi", question: "Apakah Paris ibu kota Prancis dan London ibu kota Prancis?", expect: { kind: "escalate" } },
  { registryId: "local-reasoning-engine", label: "taksonomi polaritas benar-atau-eskalasi", question: "Apakah paus termasuk ikan?", expect: { kind: "answerOrEscalate", match: /^TIDAK$/i } },

  // trap
  { registryId: "local-trap-engine", label: "pil kardinalitas", question: "Dokter memberi 3 pil, diminum tiap 30 menit. Berapa menit sampai pil habis?", expect: { kind: "answer", match: /60 menit/ } },
  { registryId: "local-trap-engine", label: "bulan 28 hari", question: "Berapa banyak bulan dalam setahun yang punya 28 hari?", expect: { kind: "answer", match: /12|Semua/ } },
  { registryId: "local-trap-engine", label: "mesin sibling benar-atau-eskalasi", question: "Jika 5 mesin membuat 5 alat dalam 5 menit, berapa menit 100 mesin membuat 100 alat?", expect: { kind: "answerOrEscalate", match: /^5( menit)?$/ } },

  // temporal
  { registryId: "local-temporal-engine", label: "zona waktu deterministik", question: "Jam 10.00 WIB sama dengan jam berapa WITA?", expect: { kind: "answer", match: /11\.00 WITA/ }, model: /temporal/ },
  { registryId: "local-temporal-engine", label: "pejabat sekarang eskalasi", question: "Siapa wakil presiden Indonesia sekarang?", expect: { kind: "escalate" } },
  { registryId: "local-temporal-engine", label: "harga live eskalasi", question: "Berapa harga emas hari ini?", expect: { kind: "escalate" } },

  // guard (ambiguity/answerability/negation/gibberish)
  { registryId: "guard-engines", label: "entitas fiktif diabstain", question: "Siapa raja Wakanda?", expect: { kind: "answer", match: /TIDAK PASTI/ } },
  { registryId: "guard-engines", label: "bingkai fiksi tidak diabstain palsu", question: "Dalam film, siapa raja Wakanda?", expect: { kind: "escalate" } },
  { registryId: "guard-engines", label: "multi-target eskalasi", question: "Ibu kota dan mata uang Jepang apa?", expect: { kind: "escalate" } },
  { registryId: "guard-engines", label: "negasi tanpa opsi eskalasi", question: "Berikut ini bukan ibu kota provinsi di Indonesia?", expect: { kind: "escalate" } },
  { registryId: "guard-engines", label: "kualifikasi tak terbaca eskalasi", question: "Siapa presiden pertama yang bergigi?", expect: { kind: "escalate" } },

  // graph
  { registryId: "local-deep-reasoning-engine", label: "ibu kota negara sah", question: "Ibu kota Jepang apa?", expect: { kind: "answer", match: /Tokyo/ } },
  { registryId: "local-deep-reasoning-engine", label: "lokasi landmark sibling", question: "Patung Liberty terletak di negara apa?", expect: { kind: "answer", match: /Amerika Serikat/ } },
  { registryId: "local-deep-reasoning-engine", label: "entitas baru eskalasi", question: "Apa ibu kota negara Zarnia?", expect: { kind: "escalate" } },

  // general knowledge legacy
  { registryId: "local-general-knowledge", label: "ibu kota provinsi sah", question: "Ibu kota provinsi Jawa Barat apa?", expect: { kind: "answer", match: /Bandung/ } },
  { registryId: "local-general-knowledge", label: "timeline Padri berakhir", question: "Perang Padri berakhir tahun berapa?", expect: { kind: "answer", match: /^1838$/ } },
  { registryId: "local-general-knowledge", label: "timeline Bonjol sibling", question: "Tuanku Imam Bonjol ditangkap tahun berapa?", expect: { kind: "answer", match: /^1837$/ } },
  { registryId: "local-general-knowledge", label: "target organ benar-atau-eskalasi", question: "Organ fotosintesis tumbuhan apa?", expect: { kind: "answerOrEscalate", match: /Daun/ } },

  // instant banks client
  { registryId: "instant-banks", label: "bank client sah", question: "Apa lambang kimia emas?", expect: { kind: "answer", match: /^Au$/ } },
  { registryId: "instant-banks", label: "novel penulis sah", question: "Siapa penulis novel Laskar Pelangi?", expect: { kind: "answer", match: /Andrea Hirata/ } },
  { registryId: "instant-banks", label: "di luar bank eskalasi", question: "Siapa penulis novel fiktif Zarnia Chronicles?", expect: { kind: "escalate" } },

  { registryId: "local-trap-engine", label: "kereta listrik benar-atau-eskalasi", question: "Sebuah kereta listrik berjalan ke utara, asapnya ke mana?", expect: { kind: "escalate" } },

  // boolean literal / opsi / relasional / translasi / gerbang eskalasi
  { registryId: "local-boolean-literal-engine", label: "boolean hitungan sah", question: "Apakah 2 + 2 = 4?", expect: { kind: "answerOrEscalate", match: /^(Ya|4)$/i } },
  { registryId: "local-boolean-literal-engine", label: "boolean konjungsi eskalasi", question: "Apakah Paris ibu kota Prancis dan London ibu kota Prancis?", expect: { kind: "escalate" } },
  { registryId: "local-option-engine", label: "MCQ opsi sah", question: "Manakah yang merupakan ibu kota Jepang? A. Seoul B. Tokyo C. Beijing D. Bangkok", expect: { kind: "answer", match: /Tokyo/ } },
  { registryId: "local-option-engine", label: "MCQ negasi benar-atau-eskalasi", question: "Manakah yang bukan ibu kota negara? A. Tokyo B. Seoul C. Zarnia D. Bangkok", expect: { kind: "answerOrEscalate", match: /Zarnia/ } },
  { registryId: "local-option-engine", label: "MCQ tanpa opsi benar eskalasi", question: "Manakah yang merupakan ibu kota Jepang? A. Seoul B. Beijing C. Bangkok D. Hanoi", expect: { kind: "escalate" } },
  { registryId: "local-general-knowledge", label: "presiden pertama sah benar-atau-eskalasi", question: "Siapa presiden pertama Indonesia?", expect: { kind: "answerOrEscalate", match: /Soekarno/ } },
  { registryId: "local-relational-engine", label: "relasi ibu kota sah", question: "Ibu kota Australia apa?", expect: { kind: "answer", match: /Canberra/ } },
  { registryId: "local-relational-engine", label: "relasi entitas baru eskalasi", question: "Apa ibu kota negara Zarnia?", expect: { kind: "escalate" } },
  { registryId: "local-semantic-translation", label: "translasi sah", question: "Apa bahasa Inggrisnya 'kucing'?", expect: { kind: "answer", match: /^cat$/i } },
  { registryId: "local-semantic-translation", label: "translasi di luar kamus eskalasi", question: "Apa bahasa Inggrisnya 'zarniaflux'?", expect: { kind: "escalate" } },
  { registryId: "escalation-gates", label: "soal tak dikenal eskalasi bukan karang", question: "Apa ibu kota negara Zarnia?", expect: { kind: "escalate" } },
  { registryId: "escalation-gates", label: "soal sah tidak ikut eskalasi", question: "Berapa 12 x 8?", expect: { kind: "answer", match: /^96$/ } },

  // cache (diuji khusus dua kali jalan di bawah; kasus ini sah lokal)
  { registryId: "cache", label: "jawaban sah bisa di-cache", question: "Ibu kota Jepang apa?", expect: { kind: "answer", match: /Tokyo/ } },
  { registryId: "cache", label: "parafrase target beda tidak kena cache lama", question: "Mata uang Jepang apa?", expect: { kind: "answer", match: /Yen/ } },
  { registryId: "cache", label: "cache tidak mengarang entitas baru", question: "Apa ibu kota negara Zarnia?", expect: { kind: "escalate" } },
  { registryId: "local-general-knowledge", label: "legacy entitas baru eskalasi", question: "Siapa presiden pertama negara Zarnia?", expect: { kind: "escalate" } },
];

async function autoFullPath(question: string) {
  clearCache();
  const client = tryInstantClientSolve(question, "AUTO" as never);
  if (client) {
    return { answer: client.answer, modelUsed: client.modelUsed, cached: client.cached, stage: "client" as const };
  }
  const server = await processCerdasCermatQuery({
    question,
    mode: "AUTO",
    localOnly: true,
  } as never);
  return {
    answer: server.answer,
    modelUsed: server.modelUsed,
    cached: Boolean((server as { cached?: boolean }).cached),
    stage: "server" as const,
  };
}

const isEscalation = (r: { answer: string; modelUsed: string }) =>
  r.modelUsed === "local-only-gate" || /^TIDAK PASTI$/i.test(r.answer.trim());

test("harness AUTO: tiap engine terdaftar punya kasus sah + jebakan/eskalasi", () => {
  for (const entry of ENGINE_REGISTRY) {
    const mine = CASES.filter((c) => c.registryId === entry.id);
    assert.ok(mine.length >= 2, `registry ${entry.id} hanya ${mine.length} kasus AUTO`);
    assert.ok(
      mine.some((c) => c.expect.kind !== "escalate"),
      `registry ${entry.id} tanpa kasus sah`,
    );
    assert.ok(
      mine.some((c) => c.expect.kind === "escalate"),
      `registry ${entry.id} tanpa kasus eskalasi/jebakan`,
    );
    assert.equal(entry.testOwner, "testAutoFullPathV1437", `testOwner ${entry.id}`);
  }
});

test("registry: semua modelUsed lokal di aiEngine/client terdaftar", () => {
  const sources = [
    readFileSync("server/aiEngine.ts", "utf8"),
    readFileSync("src/utils/instantClientSolver.ts", "utf8"),
  ].join("\n");
  const models = new Set<string>();
  for (const m of sources.matchAll(/modelUsed:\s*["']([^"']+)["']/g)) models.add(m[1]);
  const unregistered = [...models].filter(
    (m) =>
      !/deepseek|groq|gemini|ERR|error|crashed|none|test/i.test(m) &&
      !lookupEngine(m),
  );
  assert.deepEqual(unregistered, [], `modelUsed lokal tak terdaftar: ${unregistered.join(", ")}`);
});

test("jalur penuh AUTO per engine: benar atau eskalasi, tidak false-positive", async () => {
  // Shim localStorage browser untuk Node (store client membacanya saat dipanggil).
  const store = new Map<string, string>();
  (globalThis as never as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage;
  saveLearnedCorrection("Apa nama kucing peliharaan Galang?", "Mochi");
  try {
    for (const c of CASES) {
      const r = await autoFullPath(c.question);
      assert.doesNotMatch(
        r.modelUsed,
        /deepseek|groq|gemini/i,
        `${c.label}: provider terpanggil di harness (${r.modelUsed})`,
      );
      if (!isEscalation(r)) {
        assert.ok(
          lookupEngine(r.modelUsed),
          `${c.label}: modelUsed tak terdaftar ${r.modelUsed}`,
        );
      }
      if (c.expect.kind === "escalate") {
        assert.ok(isEscalation(r), `${c.label}: harus eskalasi, dapat "${r.answer}" via ${r.modelUsed}`);
      } else if (c.expect.kind === "answer") {
        assert.match(r.answer, c.expect.match, `${c.label}: "${r.answer}" via ${r.modelUsed}`);
        if (c.model) assert.match(r.modelUsed, c.model, `${c.label}: engine ${r.modelUsed}`);
      } else {
        assert.ok(
          isEscalation(r) || c.expect.match.test(r.answer),
          `${c.label}: jawaban lokal salah "${r.answer}" via ${r.modelUsed}`,
        );
      }
    }
  } finally {
    clearLearnedCorrections();
  }
});

test("cache AUTO: hit kedua konsisten, parafrase target beda tidak tertukar", async () => {
  clearCache();
  const first = await processCerdasCermatQuery({ question: "Ibu kota Jepang apa?", mode: "AUTO", localOnly: true } as never);
  const second = await processCerdasCermatQuery({ question: "Ibu kota Jepang apa?", mode: "AUTO", localOnly: true } as never);
  assert.match(first.answer, /Tokyo/);
  assert.equal(second.answer, first.answer);
  const sibling = await processCerdasCermatQuery({ question: "Mata uang Jepang apa?", mode: "AUTO", localOnly: true } as never);
  assert.match(sibling.answer, /Yen/, `cache parafrase tertukar: ${sibling.answer}`);
});

test("fakta independen + konsistensi antar-bank", () => {
  // Skema fact bank: sumber wajib, temporal wajib expiry, tanpa duplikat.
  assert.deepEqual(validateFactRecords(FACT_BANK_FACTS), []);
  const now = new Date("2026-12-25T00:00:00Z");
  for (const fact of FACT_BANK_FACTS) {
    assert.ok(fact.source.trim().length > 0, `${fact.entityId}: tanpa sumber`);
    if (fact.expiresAt) {
      assert.ok(
        new Date(`${fact.expiresAt}T00:00:00Z`) >= now || fact.temporalScope !== "current",
        `${fact.entityId}::${fact.relation} current tapi kedaluwarsa ${fact.expiresAt}`,
      );
    }
  }
  // Zimbabwe: fact bank sengaja abstain mata uang (ZiG transisi);
  // legacy tidak boleh diam-diam menjawab ZWL lama.
  assert.equal(
    FACT_BANK_FACTS.some((f) => f.entityId === "zimbabwe" && f.relation === "CURRENCY"),
    false,
  );
  const legacy = readFileSync("server/localGeneralKnowledge.ts", "utf8");
  assert.doesNotMatch(legacy, /Dolar Zimbabwe \(ZWL\)/, "legacy Zimbabwe ZWL basi");
  // Padri: satu kebenaran antar-lapisan (berakhir 1838, Bonjol 1837).
  assert.doesNotMatch(legacy, /Perang Padri[^\n]*end:\s*1837/, "Padri berakhir 1837 basi");
});

test("CI menjalankan test:local-all atau snippet manual persis tersedia", () => {
  const workflow = existsSync(".github/workflows/ci.yml")
    ? readFileSync(".github/workflows/ci.yml", "utf8")
    : "";
  if (/test:local-all/.test(workflow)) return;
  // Integrasi GitHub Muse tidak bisa mengubah workflow: snippet
  // persis + langkah manual wajib ada, bukan klaim CI hijau.
  assert.ok(existsSync("docs/ci-test-local-all.md"), "workflow belum test:local-all dan snippet docs/ci-test-local-all.md absen");
  const snippet = readFileSync("docs/ci-test-local-all.md", "utf8");
  assert.match(snippet, /test:local-all/);
  assert.match(snippet, /\.github\/workflows\/ci\.yml/);
});
