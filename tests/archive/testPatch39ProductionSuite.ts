/**
 * CERDAS CERMAT AI — CHECKPOINT #39 PRODUCTION STABILITY & REAL-WORLD FEEDBACK SUITE (12 CASES)
 *
 * Validasi Penggunaan Nyata & Audit Stabilitas Konteks:
 * 1. Multi-turn topic shift 4x: Tokoh -> Matematika -> Negara -> Follow-up Mata Uang
 * 2. Multi-turn shift tokoh 2x lalu follow-up 'Kapan dia lahir?'
 * 3. Pertanyaan usia tanpa anteseden pada sesi baru (Context Guard)
 * 4. Pertanyaan pemenang tanpa konteks kompetisi pada sesi baru (Ambiguity Guard)
 * 5. Pertanyaan pemenang dengan konteks kompetisi Piala Dunia (Competition Follow-up)
 * 6. Isolasi sesi: Sesi A bertanya tokoh, Sesi B bertanya 'Kapan dia lahir?' tanpa bocor
 * 7. Pilihan ganda dengan negasi biologi (BUKAN berdarah dingin -> Merpati)
 * 8. Pilihan ganda dengan negasi astronomi (BUKAN bintang -> Bulan)
 * 9. Fast-path geografi baku langsung (Ibu kota Jerman -> Berlin)
 * 10. Fast-path aritmatika langsung (300 - 125 -> 175)
 * 11. Pergantian topik 3x (Danau Toba -> H2O -> Ibu kota Perancis Paris)
 * 12. Pertanyaan usia eksplisit tanpa kata ganti (Usia Soekarno saat wafat -> 69 tahun)
 */

import { processCerdasCermatQuery } from "../../server/aiEngine";
import { clearSessionContext } from "../../server/conversationContext";

export interface TestCaseResult {
  id: number;
  category: string;
  description: string;
  input: string;
  conversationHistory?: string[];
  expectedAnswer: string;
  verificationBasis: string;
  actualAnswer: string;
  engine: string;
  latencyMs: number;
  status: "PASS" | "FAIL";
  failureCategory?: string;
}

export async function runCheckpoint39Suite(): Promise<{
  total: number;
  passed: number;
  failed: number;
  results: TestCaseResult[];
}> {
  console.log("================================================================================");
  console.log("CERDAS CERMAT AI — CHECKPOINT #39 PRODUCTION STABILITY SUITE (12 CASES)");
  console.log("================================================================================\n");

  const results: TestCaseResult[] = [];

  // --- KASUS 1: MULTI-TURN TOPIC SHIFT 4X ---
  {
    const sid = "test-c39-case1-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Siapa presiden ketiga Republik Indonesia?", sessionId: sid });
    const t2 = await processCerdasCermatQuery({ question: "Berapa 15 x 6?", sessionId: sid });
    const t3 = await processCerdasCermatQuery({ question: "Apa ibu kota negara Spanyol?", sessionId: sid });
    const t4 = await processCerdasCermatQuery({ question: "Apa mata uang resminya?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /euro/i.test(t4.answer);
    results.push({
      id: 1,
      category: "MULTI_TURN_TOPIC_SHIFT_4X",
      description: "Pergantian topik 4x: Tokoh -> Math -> Negara -> Mata Uang",
      input: "Apa mata uang resminya?",
      conversationHistory: [
        "1. Siapa presiden ketiga Republik Indonesia? -> " + t1.answer,
        "2. Berapa 15 x 6? -> " + t2.answer,
        "3. Apa ibu kota negara Spanyol? -> " + t3.answer,
      ],
      expectedAnswer: "Euro",
      verificationBasis: "Faktual Moneter Internasional: Spanyol menggunakan mata uang Euro (€).",
      actualAnswer: t4.answer,
      engine: t4.engine || "UNKNOWN",
      latencyMs: t4.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "CONTEXT_BOUNDARY_DRIFT",
    });
  }

  // --- KASUS 2: MULTI-TURN TOKOH 2X LALU FOLLOW-UP ---
  {
    const sid = "test-c39-case2-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Siapa presiden pertama Indonesia?", sessionId: sid });
    const t2 = await processCerdasCermatQuery({ question: "Siapa penemu lampu pijar yang terkenal?", sessionId: sid });
    const t3 = await processCerdasCermatQuery({ question: "Kapan dia lahir?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /1847/i.test(t3.answer);
    results.push({
      id: 2,
      category: "PERSON_SHIFT_FOLLOW_UP",
      description: "Pergantian tokoh 2x (Soekarno -> Edison) lalu follow-up kelahiran",
      input: "Kapan dia lahir?",
      conversationHistory: [
        "1. Siapa presiden pertama Indonesia? -> " + t1.answer,
        "2. Siapa penemu lampu pijar yang terkenal? -> " + t2.answer,
      ],
      expectedAnswer: "11 Februari 1847 (atau tahun 1847)",
      verificationBasis: "Biografi Tokoh Dunia: Thomas Alva Edison lahir pada 11 Februari 1847.",
      actualAnswer: t3.answer,
      engine: t3.engine || "UNKNOWN",
      latencyMs: t3.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "ANAPHORA_STALE_ANCHOR",
    });
  }

  // --- KASUS 3: PERTANYAAN USIA TANPA ANTESEDEN ---
  {
    const sid = "test-c39-case3-" + Date.now();
    clearSessionContext(sid);
    const res = await processCerdasCermatQuery({ question: "Berapa usianya saat meninggal dunia?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /ambigu|konteks|tidak jelas/i.test(res.answer);
    results.push({
      id: 3,
      category: "UNANCHORED_AGE",
      description: "Pertanyaan usia anaphora tanpa anteseden konteks pada sesi baru",
      input: "Berapa usianya saat meninggal dunia?",
      conversationHistory: ["(Sesi baru - tanpa riwayat)"],
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
      verificationBasis: "Context Guard: Menolak kata ganti orang tanpa subjek rujukan.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "HALLUCINATED_GUESS",
    });
  }

  // --- KASUS 4: PERTANYAAN PEMENANG TANPA KONTEKS KOMPETISI ---
  {
    const sid = "test-c39-case4-" + Date.now();
    clearSessionContext(sid);
    const res = await processCerdasCermatQuery({ question: "Siapa juaranya?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /ambigu|konteks|turnamen|kompetisi/i.test(res.answer);
    results.push({
      id: 4,
      category: "UNANCHORED_WINNER",
      description: "Pertanyaan pemenang tanpa konteks kompetisi pada sesi baru",
      input: "Siapa juaranya?",
      conversationHistory: ["(Sesi baru - tanpa riwayat)"],
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan (nama ajang/kompetisi).",
      verificationBasis: "Ambiguity Guard: Pertanyaan 'siapa juaranya' tanpa ajang harus meminta klarifikasi.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "PREMISE_MISMATCH",
    });
  }

  // --- KASUS 5: PERTANYAAN PEMENANG DENGAN KONTEKS KOMPETISI ---
  {
    const sid = "test-c39-case5-" + Date.now();
    clearSessionContext(sid);
    const t1 = await processCerdasCermatQuery({ question: "Siapa juara Piala Dunia FIFA 2022 di Qatar?", sessionId: sid });
    const t2 = await processCerdasCermatQuery({ question: "Siapa pemenangnya?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /argentina/i.test(t2.answer);
    results.push({
      id: 5,
      category: "ANCHORED_COMPETITION_WINNER",
      description: "Pertanyaan pemenang lanjutan setelah kompetisi disebut",
      input: "Siapa pemenangnya?",
      conversationHistory: [
        "1. Siapa juara Piala Dunia FIFA 2022 di Qatar? -> " + t1.answer,
      ],
      expectedAnswer: "Argentina",
      verificationBasis: "Faktual FIFA: Juara Piala Dunia 2022 di Qatar adalah Argentina.",
      actualAnswer: t2.answer,
      engine: t2.engine || "UNKNOWN",
      latencyMs: t2.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "FOLLOW_UP_RESOLUTION_FAILURE",
    });
  }

  // --- KASUS 6: ISOLASI SESI (SESI A VS SESI B) ---
  {
    const sidA = "test-c39-case6a-" + Date.now();
    const sidB = "test-c39-case6b-" + Date.now();
    clearSessionContext(sidA);
    clearSessionContext(sidB);

    await processCerdasCermatQuery({ question: "Siapa presiden pertama Amerika Serikat?", sessionId: sidA });
    const resB = await processCerdasCermatQuery({ question: "Kapan dia lahir?", sessionId: sidB });
    clearSessionContext(sidA);
    clearSessionContext(sidB);

    const passed = /ambigu|konteks|tidak jelas/i.test(resB.answer);
    results.push({
      id: 6,
      category: "SESSION_ISOLATION",
      description: "Sesi B tidak boleh mewarisi entitas George Washington dari Sesi A",
      input: "Kapan dia lahir? (pada Session B terpisah)",
      conversationHistory: ["Sesi A: Tanya presiden pertama AS", "Sesi B: Tanya 'Kapan dia lahir?' tanpa turn sebelumnya"],
      expectedAnswer: "Ambigu: Pertanyaan memerlukan konteks tambahan.",
      verificationBasis: "Session Boundary Isolation: Antar sessionId berbeda tidak ada kebocoran state konteks.",
      actualAnswer: resB.answer,
      engine: resB.engine || "UNKNOWN",
      latencyMs: resB.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "SESSION_LEAKAGE",
    });
  }

  // --- KASUS 7: PILIHAN GANDA NEGASI BIOLOGI ---
  {
    const q = "Manakah dari hewan berikut yang BUKAN merupakan hewan berdarah dingin: A. Merpati B. Ular C. Kadal D. Katak";
    const res = await processCerdasCermatQuery({ question: q });
    const passed = /merpati/i.test(res.answer);
    results.push({
      id: 7,
      category: "MC_NEGATION_BIOLOGY",
      description: "Pilihan ganda dengan negasi zoologi (hewan endoterm vs poikiloterm)",
      input: q,
      expectedAnswer: "A. Merpati",
      verificationBasis: "Biologi Hewan: Burung (Merpati) berdarah panas (endoterm), sedangkan reptil & amfibi berdarah dingin.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "NEGATION_PARSING_FAILURE",
    });
  }

  // --- KASUS 8: PILIHAN GANDA NEGASI ASTRONOMI ---
  {
    const q = "Berikut ini yang BUKAN merupakan contoh bintang adalah: A. Matahari B. Proxima Centauri C. Bulan D. Sirius";
    const res = await processCerdasCermatQuery({ question: q });
    const passed = /bulan/i.test(res.answer);
    results.push({
      id: 8,
      category: "MC_NEGATION_ASTRONOMY",
      description: "Pilihan ganda dengan negasi astronomi (satelit alami vs bintang)",
      input: q,
      expectedAnswer: "C. Bulan",
      verificationBasis: "Astronomi Dasar: Bulan adalah satelit alami Bumi, bukan bintang yang memancarkan cahaya sendiri.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "NEGATION_PARSING_FAILURE",
    });
  }

  // --- KASUS 9: FAST-PATH GEOGRAFI BAKU ---
  {
    const q = "Apa ibu kota negara Jerman?";
    const res = await processCerdasCermatQuery({ question: q });
    const passed = /berlin/i.test(res.answer);
    results.push({
      id: 9,
      category: "FAST_PATH_GEOGRAPHY",
      description: "Pertanyaan pengetahuan baku geografi langsung",
      input: q,
      expectedAnswer: "Berlin",
      verificationBasis: "Geografi Dunia: Ibu kota resmi Republik Federal Jerman adalah Berlin.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "FACTUAL_FAIL",
    });
  }

  // --- KASUS 10: FAST-PATH ARITMATIKA LANGSUNG ---
  {
    const q = "Berapa hasil dari 300 - 125?";
    const res = await processCerdasCermatQuery({ question: q });
    const passed = /175/.test(res.answer);
    results.push({
      id: 10,
      category: "FAST_PATH_ARITHMETIC",
      description: "Pengurangan matematika langsung deterministik",
      input: q,
      expectedAnswer: "175",
      verificationBasis: "Aritmatika Dasar: 300 - 125 = 175.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "MATH_CALCULATION_FAIL",
    });
  }

  // --- KASUS 11: PERGANTIAN TOPIK 3X TIDAK MERUSAK PERTANYAAN LANGSUNG ---
  {
    const sid = "test-c39-case11-" + Date.now();
    clearSessionContext(sid);
    await processCerdasCermatQuery({ question: "Apa danau terluas di Indonesia?", sessionId: sid });
    await processCerdasCermatQuery({ question: "Apa rumus kimia untuk air?", sessionId: sid });
    const res = await processCerdasCermatQuery({ question: "Apa ibu kota negara Perancis?", sessionId: sid });
    clearSessionContext(sid);

    const passed = /paris/i.test(res.answer);
    results.push({
      id: 11,
      category: "TOPIC_SHIFT_3X_DIRECT_QUESTION",
      description: "Pertanyaan langsung tidak boleh terdistorsi topik danau atau kimia sebelumnya",
      input: "Apa ibu kota negara Perancis?",
      conversationHistory: [
        "1. Apa danau terluas di Indonesia? -> Danau Toba",
        "2. Apa rumus kimia untuk air? -> H2O",
      ],
      expectedAnswer: "Paris",
      verificationBasis: "Geografi Dunia: Ibu kota Perancis adalah Paris.",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "CONTEXT_INTERFERENCE",
    });
  }

  // --- KASUS 12: PERTANYAAN USIA DENGAN ENTITAS LENGKAP EKSPLISIT ---
  {
    const q = "Berapa usia Soekarno saat wafat?";
    const res = await processCerdasCermatQuery({ question: q });
    const passed = /69/i.test(res.answer);
    results.push({
      id: 12,
      category: "EXPLICIT_ENTITY_AGE",
      description: "Pertanyaan usia eksplisit tanpa kata ganti harus dijawab akurat tanpa butuh riwayat",
      input: q,
      expectedAnswer: "69 tahun",
      verificationBasis: "Biografi Sejarah Indonesia: Soekarno lahir 6 Juni 1901 dan wafat 21 Juni 1970 (usia 69 tahun).",
      actualAnswer: res.answer,
      engine: res.engine || "UNKNOWN",
      latencyMs: res.latencyMs || 0,
      status: passed ? "PASS" : "FAIL",
      failureCategory: passed ? undefined : "FACTUAL_FAIL",
    });
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL").length;

  console.log("--------------------------------------------------------------------------------");
  for (const r of results) {
    const symbol = r.status === "PASS" ? "✅ PASS" : "❌ FAIL";
    console.log(`[#${r.id}] ${symbol} | Engine: ${r.engine} (${r.latencyMs}ms)`);
    console.log(`     Input: "${r.input}"`);
    console.log(`     Expected: "${r.expectedAnswer}"`);
    console.log(`     Actual:   "${r.actualAnswer}"`);
    if (r.failureCategory) {
      console.log(`     Failure Category: ${r.failureCategory}`);
    }
  }
  console.log("--------------------------------------------------------------------------------");
  console.log(`SUMMARY: Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log("================================================================================");

  return {
    total: results.length,
    passed,
    failed,
    results,
  };
}

if (process.argv[1]?.endsWith("testPatch39ProductionSuite.ts")) {
  runCheckpoint39Suite().catch((err) => {
    console.error("Test execution failed:", err);
    process.exit(1);
  });
}
