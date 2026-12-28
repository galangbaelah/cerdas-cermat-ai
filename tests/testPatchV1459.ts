/** v1.4.59: two-slot local gate (client+server), rank follow-up whitelist, word-bounded ordinals. */
import assert from "node:assert/strict";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() {
    return store.size;
  },
};

let passed = 0;
let failed = 0;
const failures: string[] = [];

async function check(name: string, fn: () => void | Promise<void>): Promise<void> {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err: any) {
    failed++;
    const msg = err?.message || String(err);
    failures.push(`${name}: ${msg}`);
    console.log(`[FAIL] ${name} -> ${msg}`);
  }
}

async function main(): Promise<void> {
  const { clearCache, processCerdasCermatQuery } = await import("../server/aiEngine");
  const { requiredAnswerSlots } = await import("../server/hedgedExternal");
  const { evaluateLocalAnswerGate } = await import("../shared/questionTargetGate");
  const { parseQuestionTarget } = await import("../shared/questionTargetParser");
  const { solveLocalGeneralKnowledge } = await import("../server/localGeneralKnowledge");
  const {
    clearSessionContext,
    resolveFollowUpQuery,
    seedSessionContextFromClientTurns,
  } = await import("../server/conversationContext");
  const { saveToInstantCache, tryInstantClientSolve } = await import("../src/utils/instantClientSolver");

  const gate = (question: string, answer: string, modelUsed = "local-unified-knowledge", expectedAnswer?: string) =>
    evaluateLocalAnswerGate({
      question,
      target: parseQuestionTarget(question),
      answer,
      modelUsed,
      expectedAnswer,
    });

  // 1. Server full path: two-slot questions MUST NOT return a single-slot local answer.
  await check("server full path menolak 1-slot Patung Liberty + tahun peresmian (normal & lowercase)", async () => {
    for (const q of [
      "Patung Liberty hadiah dari negara mana dan diresmikan tahun berapa",
      "patung liberty hadiah dari negara mana dan diresmikan tahun berapa",
    ]) {
      clearCache();
      const res = await processCerdasCermatQuery({ question: q, mode: "AUTO", localOnly: true });
      const ans = (res.answer || "").trim();
      assert.ok(
        !/^prancis$/i.test(ans),
        `seharusnya tidak menjawab "Prancis" saja untuk "${q}", dapat: "${ans}" (engine=${res.engine})`,
      );
    }
  });

  await check("server full path menolak 1-slot organel ATP + pigmen hijau daun (lowercase)", async () => {
    for (const q of [
      "organel penghasil atp dan pigmen hijau daun adalah?",
      "sebutkan organel pembentuk atp dan organel tempat fotosintesis",
    ]) {
      clearCache();
      const res = await processCerdasCermatQuery({ question: q, mode: "AUTO", localOnly: true });
      const ans = (res.answer || "").trim();
      assert.ok(
        !/^mitokondria$/i.test(ans),
        `seharusnya tidak menjawab "Mitokondria" saja untuk "${q}", dapat: "${ans}" (engine=${res.engine})`,
      );
    }
  });

  await check("server full path & requiredAnswerSlots menolak jebakan dua-slot dengan kata berbeda", async () => {
    const twoSlotTraps: Array<[string, string]> = [
      ["Menara Eiffel terletak di kota mana dan dibangun tahun berapa?", "Paris"],
      ["menara eiffel terletak di kota mana dan dibangun tahun berapa?", "Paris"],
      ["siapa penemu lampu pijar dan apa ibu kota jepang?", "Tokyo"],
      ["ibu kota prancis dan mata uang jepang apa?", "Paris"],
      ["siapa penulisnya dan kapan diterbitkan?", "Andrea Hirata"],
      ["organel penghasil atp dan pigmen hijau daun adalah?", "Mitokondria"],
      ["patung liberty hadiah dari negara mana dan diresmikan tahun berapa", "Prancis"],
    ];
    for (const [q, singleAns] of twoSlotTraps) {
      assert.equal(requiredAnswerSlots(q), 2, `requiredAnswerSlots harus 2 untuk: ${q}`);
      assert.equal(gate(q, singleAns).allowed, false, `gate harus menolak 1-slot "${singleAns}" untuk: ${q}`);
    }
    clearCache();
    const eiffel = await processCerdasCermatQuery({
      question: "Menara Eiffel terletak di kota mana dan dibangun tahun berapa?",
      mode: "AUTO",
      localOnly: true,
    });
    assert.ok(!/^paris$/i.test((eiffel.answer || "").trim()), `Menara Eiffel tidak boleh "Paris" saja, dapat "${eiffel.answer}"`);
  });

  // 2. Client full path: tryInstantClientSolve & saveToInstantCache reject 1-slot answers for 2-slot queries.
  await check("client full path menolak instant solve & cache write untuk jawaban 1-slot pada soal 2-slot", () => {
    store.clear();
    const cases: Array<[string, string]> = [
      ["patung liberty hadiah dari negara mana dan diresmikan tahun berapa", "Prancis"],
      ["organel penghasil atp dan pigmen hijau daun adalah?", "Mitokondria"],
      ["menara eiffel terletak di kota mana dan dibangun tahun berapa?", "Paris"],
      ["siapa penemu lampu pijar dan apa ibu kota jepang?", "Tokyo"],
    ];
    for (const [q, singleAns] of cases) {
      saveToInstantCache(q, "AUTO", {
        id: `test-${Math.random()}`,
        question: q,
        answer: singleAns,
        explanation: "",
        category: "FAKTUAL",
        detectedType: "FAKTUAL",
        confidence: 99,
        mode: "AUTO",
        engine: "LOCAL",
        modelUsed: "local-unified-knowledge",
        fallbackUsed: false,
        cached: false,
        latencyMs: 1,
        timestamp: new Date().toISOString(),
      } as any);
      const hit = tryInstantClientSolve(q, "AUTO");
      assert.equal(hit, null, `tryInstantClientSolve harus null (eskalasi) untuk "${q}", dapat: "${hit?.answer}"`);
    }
  });

  // 3. Multi-slot answer format checks (comma decimal / title suffix must NOT fake 2 slots).
  await check("gerbang menolak koma desimal / akhiran lokasi sebagai 2-slot palsu, menerima jawaban 2-slot sah", () => {
    assert.deepEqual(gate("siapa penemunya dan kapan ditemukan?", "2,5"), {
      allowed: false,
      reason: "two_entity_single_answer",
    });
    assert.deepEqual(gate("terletak di kota mana dan dibangun tahun berapa?", "Washington, D.C."), {
      allowed: false,
      reason: "two_entity_single_answer",
    });
    // Proper 2-slot answers pass the multi-slot check (with FactBank expectedAnswer on risky relations,
    // or directly on non-risky relations).
    assert.equal(
      gate("patung liberty hadiah dari negara mana dan diresmikan tahun berapa", "Prancis dan 1886", "fact-bank", "Prancis").allowed,
      true,
    );
    assert.equal(
      gate("patung liberty hadiah dari negara mana dan diresmikan tahun berapa", "Prancis, 1886", "fact-bank", "Prancis").allowed,
      true,
    );
    assert.equal(
      gate("organel penghasil atp dan pigmen hijau daun adalah?", "Mitokondria; Klorofil", "fact-bank", "Mitokondria").allowed,
      true,
    );
    assert.equal(
      gate("organel penghasil atp dan pigmen hijau daun adalah?", "Mitokondria, Klorofil", "fact-bank", "Mitokondria").allowed,
      true,
    );
    assert.equal(gate("siapa penemunya dan kapan ditemukan?", "Edison dan 1879").allowed, true);
  });

  // 4. False-reject guard controls: singular questions with "dan" MUST remain 1-slot & allowed.
  await check("kontrol false-reject: soal 1-slot dengan 'dan' tetap diterima", async () => {
    const oneSlotControls = [
      "Siapa pemenang final Piala Dunia 2022 antara Argentina dan Prancis?",
      "Kapan perang antara Pangeran Diponegoro dan Belanda dimulai?",
      "Apa perbedaan antara mitosis dan meiosis?",
      "Ibu kota Trinidad dan Tobago apa?",
      "Berapa jumlah 5 dan 7?",
      "Patung Liberty hadiah dari negara mana?",
      "Organel penghasil ATP adalah?",
    ];
    for (const q of oneSlotControls) {
      assert.equal(requiredAnswerSlots(q), 1, `requiredAnswerSlots harus 1 untuk kontrol: ${q}`);
    }
    assert.equal(gate("Patung Liberty hadiah dari negara mana?", "Prancis", "fact-bank", "Prancis").allowed, true);
    assert.equal(gate("Organel penghasil ATP adalah?", "Mitokondria", "fact-bank", "Mitokondria").allowed, true);
    assert.equal(gate("Berapa jumlah 5 dan 7?", "12", "local-deterministic-engine").allowed, true);

    clearCache();
    const sumRes = await processCerdasCermatQuery({
      question: "Berapa hasil 5 + 7?",
      mode: "AUTO",
      localOnly: true,
    });
    assert.equal(sumRes.answer, "12");
  });

  // 5. Rank follow-up full path: self-contained ordinal questions MUST NOT rewrite from president history.
  await check("follow-up full path tidak menulis ulang soal mandiri ber-ordinal ke riwayat presiden", async () => {
    const sid = "v1459-rank-self-contained";
    clearSessionContext(sid);
    seedSessionContextFromClientTurns(sid, [
      { question: "Siapa presiden pertama Republik Indonesia?", answer: "Ir. Soekarno" },
    ]);

    const selfContained = [
      "Bilangan prima ke-25 apa?",
      "Huruf alfabet ke-10 apa?",
      "Surah ke-36 dalam Al-Quran apa?",
      "Unsur kimia bernomor atom ke-26 apa?",
      "Siapa presiden ke-16 Amerika Serikat?",
    ];
    for (const q of selfContained) {
      const resolved = resolveFollowUpQuery(q, sid);
      assert.equal(resolved.isFollowUp, false, `tidak boleh dianggap follow-up: "${q}" -> "${resolved.resolvedQuestion}"`);
      assert.equal(resolved.resolvedQuestion, q, `tidak boleh ditulis ulang: "${q}" -> "${resolved.resolvedQuestion}"`);
    }

    clearCache();
    const primeRes = await processCerdasCermatQuery({
      question: "Bilangan prima ke-25 apa?",
      mode: "AUTO",
      sessionId: sid,
      localOnly: true,
    });
    assert.ok(!/soeharto/i.test(primeRes.answer || ""), `Bilangan prima ke-25 tidak boleh "Soeharto", dapat "${primeRes.answer}"`);
  });

  await check("follow-up eliptik sah tetap diselesaikan dari riwayat presiden", () => {
    const sid = "v1459-rank-elliptical";
    clearSessionContext(sid);
    seedSessionContextFromClientTurns(sid, [
      { question: "Siapa presiden pertama Republik Indonesia?", answer: "Ir. Soekarno" },
    ]);
    const expectations: Array<[string, string]> = [
      ["Yang kedua?", "Siapakah presiden ke-2 Republik Indonesia?"],
      ["Ke-3 siapa?", "Siapakah presiden ke-3 Republik Indonesia?"],
      ["Kalau yang ke-5?", "Siapakah presiden ke-5 Republik Indonesia?"],
    ];
    for (const [q, expected] of expectations) {
      const resolved = resolveFollowUpQuery(q, sid);
      assert.equal(resolved.isFollowUp, true, `harus follow-up: "${q}"`);
      assert.equal(resolved.resolvedQuestion, expected, `rewrite salah untuk "${q}"`);
    }
  });

  // 6. Word-bounded ordinals in gkDomainIndonesiaHistory (ke-25 must NOT match ke-2, etc.).
  await check("ordinal ke-N di gkDomainIndonesiaHistory wajib berbatas kata", async () => {
    const mustNotMatch: Array<[string, RegExp]> = [
      ["Siapakah presiden ke-25 Republik Indonesia?", /soeharto/i],
      ["Siapakah presiden ke-21 Republik Indonesia?", /soeharto/i],
      ["Siapakah presiden ke-12 Republik Indonesia?", /soekarno/i],
      ["Siapakah presiden ke-31 Republik Indonesia?", /habibie/i],
      ["Siapakah presiden Indonesia yang BUKAN presiden ke-25?", /presiden ke-2\b|soekarno.*habibie/i],
    ];
    for (const [q, forbidden] of mustNotMatch) {
      const gk = solveLocalGeneralKnowledge(q);
      const ans = `${gk?.answer || ""} ${gk?.explanation || ""}`;
      assert.ok(
        !gk || !forbidden.test(ans),
        `solveLocalGeneralKnowledge salah cocok prefix untuk "${q}" -> "${gk?.answer}"`,
      );
      clearCache();
      const res = await processCerdasCermatQuery({ question: q, mode: "AUTO", localOnly: true });
      assert.ok(
        !forbidden.test(`${res.answer || ""} ${res.explanation || ""}`),
        `full path salah cocok prefix untuk "${q}" -> "${res.answer}"`,
      );
    }

    // Valid exact ordinals must keep working.
    const exact2 = solveLocalGeneralKnowledge("Siapakah presiden ke-2 Republik Indonesia?");
    assert.equal(exact2?.answer, "Soeharto");
    const neg2 = solveLocalGeneralKnowledge("Siapakah presiden Indonesia yang BUKAN presiden ke-2?");
    assert.ok(neg2 && /soekarno|habibie/i.test(neg2.answer), `negasi ke-2 harus tetap bekerja, dapat: ${neg2?.answer}`);
  });

  console.log(`\nv1.4.59 RESULTS: ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
}

await main();
