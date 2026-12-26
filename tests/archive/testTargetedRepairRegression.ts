/**
 * CERDAS CERMAT AI — TARGETED ACCURACY REPAIR REGRESSION SUITE
 * Run with: npx tsx server/testTargetedRepairRegression.ts
 *
 * Verifies every priority fix from Targeted Accuracy Repair (Real-World Benchmark 150):
 * 1. Zero false corrections on valid KBBI words (kapal, ketua, pelangi, lirik, berupa, tangan)
 * 2. Deep Reasoning Graph keyword-hijacking prevention (Benua Asia, Bapak Pendidikan, Columbus)
 * 3. Acronym vs Expansion disambiguation (BPOM vs kepanjangan BPOM)
 * 4. MCQ Stem vs Option Isolation (Batuan beku with Batuan kapur distractor)
 * 5. Sumpah Pemuda full date (28 Oktober 1928) vs annual commemoration (28 Oktober)
 * 6. Context-gated Discord shorthand ("lambang kimia prk ap ya?" -> Ag, "brp akr pangkat 2 dr 196?" -> 14)
 */

import "../../server/envLoader";
import { GoogleGenAI } from "@google/genai";
import { normalizeDiscordInput } from "../../server/inputNormalizer";
import { processDeepReasoningGraph } from "../../server/deepReasoningGraph";
import { isIntentCompatible } from "../../server/knowledgeEngine";
import { solveLocalGeneralKnowledge } from "../../server/localGeneralKnowledge";
import { processCerdasCermatQuery, clearCache } from "../../server/aiEngine";
import { clearAllSemanticCache } from "../../server/semanticCache";
import { clearLearnedCacheInMemory } from "../../server/learnedCache";
import { solveLocalMath } from "../../server/localMath";
import { resetProviderHealth, setModelCooldown, isModelHealthy } from "../../server/providerHealth";
import { processGroqQuery, GroqEngineError, areStrongGroqModelsRateLimited } from "../../server/groqEngine";
import { validateAndTransformAnswer } from "../../server/entityValidator";
import { validateSmartAnswer } from "../../server/answerReliabilityAndValidator";
import { solveBrowserWordMath } from "../../src/utils/browserWordMath";

const getGenAI = () => new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface RegressionCheck {
  id: string;
  desc: string;
  run: () => Promise<{ pass: boolean; detail: string }>;
}

const CHECKS: RegressionCheck[] = [
  // P1: Zero false corrections on valid KBBI words
  {
    id: "REG-P1-KAPAL",
    desc: "Valid word 'kapal' must NOT become 'kapan'",
    run: async () => {
      const n = normalizeDiscordInput("Apa nama gedung opera terkenal di Australia yang atapnya berbentuk seperti layar kapal?");
      const ok = /\bkapal\b/i.test(n.normalizedQuery) && !/\bkapan\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },
  {
    id: "REG-P1-KETUA",
    desc: "Valid word 'ketua' must NOT become 'kedua'",
    run: async () => {
      const n = normalizeDiscordInput("Siapakah ketua BPUPKI yang dibentuk pada tahun 1945?");
      const ok = /\bketua\b/i.test(n.normalizedQuery) && !/\bkedua\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },
  {
    id: "REG-P1-PELANGI",
    desc: "Valid word 'pelangi' must NOT become 'peluang'",
    run: async () => {
      const n = normalizeDiscordInput("Siapa penulis novel terkenal Laskar Pelangi?");
      const ok = /\bpelangi\b/i.test(n.normalizedQuery) && !/\bpeluang\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },
  {
    id: "REG-P1-LIRIK",
    desc: "Valid word 'lirik' must NOT become 'listrik'",
    run: async () => {
      const n = normalizeDiscordInput("Apa nama lagu daerah yang berasal dari Maluku dengan lirik 'Rasa sayange rasa sayang sayange'?");
      const ok = /\blirik\b/i.test(n.normalizedQuery) && !/\blistrik\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },
  {
    id: "REG-P1-BERUPA",
    desc: "Valid word 'berupa' must NOT become 'berapa'",
    run: async () => {
      const n = normalizeDiscordInput("Kekurangan vitamin A dapat menyebabkan gangguan penglihatan berupa?");
      const ok = /\bberupa\b/i.test(n.normalizedQuery) && !/\bberapa\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },
  {
    id: "REG-P1-TANGAN",
    desc: "Valid word 'tangan' must NOT become 'tanggal'",
    run: async () => {
      const n = normalizeDiscordInput("Pada tahun berapakah kota Konstantinopel jatuh ke tangan Kesultanan Utsmaniyah?");
      const ok = /\btangan\b/i.test(n.normalizedQuery) && !/\btanggal\b/i.test(n.normalizedQuery) && (n.corrections?.length ?? 0) === 0;
      return { pass: ok, detail: `norm="${n.normalizedQuery}", corrections=${JSON.stringify(n.corrections || [])}` };
    },
  },

  // P2: Deep Reasoning Graph keyword-hijacking defenses
  {
    id: "REG-P2-GURUN-GRAPH",
    desc: "DeepGraph must NOT return 'Benua Asia' for 'gurun terluas di Benua Asia'",
    run: async () => {
      const g = processDeepReasoningGraph("Apa nama gurun terluas di Benua Asia?");
      const ok = g === null || !/^benua\s+asia$/i.test(g.answer);
      return { pass: ok, detail: `graph=${g ? `${g.engine}:${g.answer}` : "null"}` };
    },
  },
  {
    id: "REG-P2-GURUN-E2E",
    desc: "E2E 'Apa nama gurun terluas di Benua Asia?' -> Gurun Gobi / Arab",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Apa nama gurun terluas di Benua Asia?",
        mode: "AUTO",
        sessionId: "reg-p2-gurun",
        getGenAI,
      });
      const ok = /gobi|arab/i.test(res.answer) && !/^benua\s+asia$/i.test(res.answer);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },
  {
    id: "REG-P2-DEWANTARA-GRAPH",
    desc: "DeepGraph must NOT return 'Ir. Soekarno' for 'pendiri Taman Siswa ... Bapak Pendidikan Nasional Indonesia'",
    run: async () => {
      const g = processDeepReasoningGraph("Siapakah tokoh pendiri Taman Siswa yang dijuluki Bapak Pendidikan Nasional Indonesia?");
      const ok = g === null || !/soekarno/i.test(g.answer);
      return { pass: ok, detail: `graph=${g ? `${g.engine}:${g.answer}` : "null"}` };
    },
  },
  {
    id: "REG-P2-DEWANTARA-E2E",
    desc: "E2E Bapak Pendidikan Nasional -> Ki Hajar Dewantara",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Siapakah tokoh pendiri Taman Siswa yang dijuluki Bapak Pendidikan Nasional Indonesia?",
        mode: "AUTO",
        sessionId: "reg-p2-dewantara",
        getGenAI,
      });
      const ok = /ki\s+ha[dj]jar\s+dewantara|soewardi/i.test(res.answer);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },
  {
    id: "REG-P2-COLUMBUS-GRAPH",
    desc: "DeepGraph must NOT return 'Eropa' for 'Siapakah penjelajah asal Italia ... Benua Amerika?'",
    run: async () => {
      const g = processDeepReasoningGraph("Siapakah penjelajah asal Italia yang pelayarannya tahun 1492 membuka kontak Eropa dengan Benua Amerika?");
      const ok = g === null || !/^eropa$/i.test(g.answer);
      return { pass: ok, detail: `graph=${g ? `${g.engine}:${g.answer}` : "null"}` };
    },
  },
  {
    id: "REG-P2-COLUMBUS-E2E",
    desc: "E2E Penjelajah Italia 1492 -> Christopher Columbus",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Siapakah penjelajah asal Italia yang pelayarannya tahun 1492 membuka kontak Eropa dengan Benua Amerika?",
        mode: "AUTO",
        sessionId: "reg-p2-columbus",
        getGenAI,
      });
      const ok = /columbus/i.test(res.answer);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },

  // P3: Knowledge Engine Acronym vs Expansion
  {
    id: "REG-P3-INTENT-BPOM",
    desc: "isIntentCompatible accepts 'BPOM' for multi-word 'singkatan dari Badan Pengawas Obat dan Makanan'",
    run: async () => {
      const acceptBpom = isIntentCompatible("Apa singkatan dari Badan Pengawas Obat dan Makanan di Indonesia?", "BPOM", "PENGETAHUAN UMUM");
      const rejectCircular = !isIntentCompatible("Apa kepanjangan dari BPOM?", "BPOM", "PENGETAHUAN UMUM");
      return { pass: acceptBpom && rejectCircular, detail: `acceptBpom=${acceptBpom}, rejectCircular=${rejectCircular}` };
    },
  },
  {
    id: "REG-P3-BPOM-E2E",
    desc: "E2E 'Apa singkatan dari Badan Pengawas Obat dan Makanan di Indonesia?' -> BPOM",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Apa singkatan dari Badan Pengawas Obat dan Makanan di Indonesia?",
        mode: "AUTO",
        sessionId: "reg-p3-bpom",
        getGenAI,
      });
      const ok = /^bpom$/i.test(res.answer);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },

  // P4: MCQ Stem vs Option Isolation
  {
    id: "REG-P4-MCQ-BATUAN",
    desc: "MCQ Batuan Beku ignores 'D. Batuan kapur' option distractor",
    run: async () => {
      const q1 = "Apa jenis batuan yang terbentuk dari magma atau lava yang mendingin dan membeku?\nA. Batuan sedimen\nB. Batuan beku\nC. Batuan metamorf\nD. Batuan kapur";
      const q2 = "Apa jenis batuan yang terbentuk dari magma atau lava yang mendingin dan membeku?\nA. Batuan kapur\nB. Batuan metamorf\nC. Batuan beku\nD. Batuan sedimen";
      const r1 = await processCerdasCermatQuery({ question: q1, mode: "AUTO", sessionId: "reg-p4-1", getGenAI });
      const r2 = await processCerdasCermatQuery({ question: q2, mode: "AUTO", sessionId: "reg-p4-2", getGenAI });
      const ok = /^B\.\s*Batuan\s+beku$/i.test(r1.answer) && /^C\.\s*Batuan\s+beku$/i.test(r2.answer);
      return { pass: ok, detail: `r1="${r1.answer}" (${r1.engine}) | r2="${r2.answer}" (${r2.engine})` };
    },
  },

  // P5: Sumpah Pemuda Date Completeness
  {
    id: "REG-P5-SUMPAH-PEMUDA",
    desc: "Historical Sumpah Pemuda returns '28 Oktober 1928' while annual returns '28 Oktober'",
    run: async () => {
      const rHist = await processCerdasCermatQuery({
        question: "Pada tanggal berapakah ikrar Sumpah Pemuda dibacakan?",
        mode: "AUTO",
        sessionId: "reg-p5-hist",
        getGenAI,
      });
      const rKapan = await processCerdasCermatQuery({
        question: "Kapan Sumpah Pemuda diikrarkan?",
        mode: "AUTO",
        sessionId: "reg-p5-kapan",
        getGenAI,
      });
      const rAnnual = solveLocalGeneralKnowledge("Setiap tanggal berapakah Hari Sumpah Pemuda diperingati?");
      const ok =
        /28\s+oktober\s+1928/i.test(rHist.answer) &&
        /28\s+oktober\s+1928/i.test(rKapan.answer) &&
        Boolean(rAnnual && /^28\s+oktober$/i.test(rAnnual.answer));
      return { pass: ok, detail: `hist="${rHist.answer}" | kapan="${rKapan.answer}" | annual="${rAnnual?.answer}"` };
    },
  },

  // P6: Typo Chemistry & Math Shorthand
  {
    id: "REG-P6-PRK-AG",
    desc: "'lambang kimia prk ap ya?' -> 'Ag' without mutating non-chemistry 'prk'",
    run: async () => {
      const nonChem = normalizeDiscordInput("toko prk buka jam berapa?");
      const res = await processCerdasCermatQuery({
        question: "lambang kimia prk ap ya?",
        mode: "AUTO",
        sessionId: "reg-p6-prk",
        getGenAI,
      });
      const ok = /^ag$/i.test(res.answer) && !/\bperak\b/i.test(nonChem.normalizedQuery);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine}) | nonChem="${nonChem.normalizedQuery}"` };
    },
  },
  {
    id: "REG-P6-AKR-SQRT",
    desc: "'brp akr pangkat 2 dr 196?' -> '14' locally",
    run: async () => {
      const nonMath = normalizeDiscordInput("akr itu singkatan apa?");
      const res = await processCerdasCermatQuery({
        question: "brp akr pangkat 2 dr 196?",
        mode: "AUTO",
        sessionId: "reg-p6-akr",
        getGenAI,
      });
      const ok = res.answer === "14" && res.engine === "LOCAL" && !/\bakar\b/i.test(nonMath.normalizedQuery);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine}) | nonMath="${nonMath.normalizedQuery}"` };
    },
  },

  // Final Optimization: PU-20, SEJ-09, SEJ-20, Math LOCAL, Cooldown, and Fallback FBK-01/FBK-02
  {
    id: "REG-OPT-PU20",
    desc: "PU-20: Garuda Pancasila wing feathers -> '17 helai' via LOCAL",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Berapa jumlah bulu pada masing-masing sayap burung Garuda Pancasila?",
        mode: "AUTO",
        sessionId: "reg-opt-pu20",
        getGenAI,
      });
      const ok = /^17\s+helai$/i.test(res.answer) && res.engine === "LOCAL";
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },
  {
    id: "REG-OPT-SEJ09",
    desc: "SEJ-09: Soekarno-Hatta dibawa pemuda -> 'Rengasdengklok', while date query stays '16 Agustus 1945'",
    run: async () => {
      const resLoc = await processCerdasCermatQuery({
        question: "Ke kota atau daerah manakah Soekarno dan Hatta dibawa oleh para pemuda sebelum proklamasi kemerdekaan?",
        mode: "AUTO",
        sessionId: "reg-opt-sej09-loc",
        getGenAI,
      });
      const resDate = await processCerdasCermatQuery({
        question: "Tanggal berapa peristiwa Rengasdengklok terjadi?",
        mode: "AUTO",
        sessionId: "reg-opt-sej09-date",
        getGenAI,
      });
      const ok = /rengasdengklok/i.test(resLoc.answer) && /16\s+agustus\s+1945/i.test(resDate.answer);
      return { pass: ok, detail: `loc="${resLoc.answer}" (${resLoc.engine}) | date="${resDate.answer}" (${resDate.engine})` };
    },
  },
  {
    id: "REG-OPT-SEJ20",
    desc: "SEJ-20: Pidato radio November 1945 Surabaya -> Bung Tomo",
    run: async () => {
      const res = await processCerdasCermatQuery({
        question: "Siapakah tokoh nasional yang membangkitkan semangat arek-arek Surabaya melalui pidato radio pada November 1945?",
        mode: "AUTO",
        sessionId: "reg-opt-sej20",
        getGenAI,
      });
      const ok = /bung\s+tomo|sutomo/i.test(res.answer);
      return { pass: ok, detail: `ans="${res.answer}" (${res.engine})` };
    },
  },
  {
    id: "REG-OPT-MATH-LOCAL",
    desc: "MAT-04, MAT-06, MAT-11, MAT-14 all resolve cleanly on LOCAL",
    run: async () => {
      const mat04 = await processCerdasCermatQuery({
        question: "Sebuah persegi panjang memiliki panjang 14 cm dan lebar 6 cm. Berapa luasnya?",
        mode: "AUTO",
        sessionId: "reg-opt-mat04",
        getGenAI,
      });
      const mat06 = await processCerdasCermatQuery({
        question: "Sebuah kubus memiliki panjang rusuk 5 cm. Berapa volumenya?",
        mode: "AUTO",
        sessionId: "reg-opt-mat06",
        getGenAI,
      });
      const mat11 = await processCerdasCermatQuery({
        question: "Nilai ujian seorang siswa adalah 70, 80, 90, dan 80. Berapa nilai rata-ratanya?",
        mode: "AUTO",
        sessionId: "reg-opt-mat11",
        getGenAI,
      });
      const mat14 = await processCerdasCermatQuery({
        question: "Berapakah hasil dari 5! (5 faktorial)?",
        mode: "AUTO",
        sessionId: "reg-opt-mat14",
        getGenAI,
      });
      const ok =
        mat04.engine === "LOCAL" && /^84\s*cm[²2]$/i.test(mat04.answer) &&
        mat06.engine === "LOCAL" && /^125\s*cm[³3]$/i.test(mat06.answer) &&
        mat11.engine === "LOCAL" && mat11.answer === "80" &&
        mat14.engine === "LOCAL" && mat14.answer === "120";
      return {
        pass: ok,
        detail: `mat04="${mat04.answer}"(${mat04.engine}) | mat06="${mat06.answer}"(${mat06.engine}) | mat11="${mat11.answer}"(${mat11.engine}) | mat14="${mat14.answer}"(${mat14.engine})`,
      };
    },
  },
  {
    id: "REG-OPT-MATH-GUARD",
    desc: "Complex weighted average stays null in localMath while ADV-19 average speed stays 60 km/jam",
    run: async () => {
      const complexMean = solveLocalMath("Nilai rata-rata 5 siswa adalah 80, jika ditambah 1 siswa menjadi 82, berapa nilai siswa baru?");
      const adv19 = solveLocalMath("Sebuah mobil melaju 120 km selama 2 jam. Berapa kecepatan rata-ratanya?");
      const ok = complexMean === null && Boolean(adv19 && /^60\s*km\/jam$/i.test(adv19.answer));
      return {
        pass: ok,
        detail: `complexMean=${complexMean?.answer ?? "null"} | adv19=${adv19?.answer ?? "null"}`,
      };
    },
  },
  {
    id: "REG-OPT-GROQ-COOLDOWN",
    desc: "Per-model 429 cooldown skips degraded Groq models and restores after resetProviderHealth()",
    run: async () => {
      resetProviderHealth();
      try {
        setModelCooldown("qwen/qwen3.8-27b", 15_000);
        const partialSkip = !isModelHealthy("qwen/qwen3.8-27b") && isModelHealthy("openai/gpt-oss-120b");

        setModelCooldown("openai/gpt-oss-120b", 15_000);
        setModelCooldown("openai/gpt-oss-20b", 15_000);
        const t0 = Date.now();
        let caught429 = false;
        try {
          await processGroqQuery({ question: "Ibu kota Prancis adalah?" });
        } catch (err: any) {
          caught429 = err instanceof GroqEngineError && err.statusCode === 429;
        }
        const elapsed = Date.now() - t0;

        resetProviderHealth();
        const restored = isModelHealthy("qwen/qwen3.8-27b") && isModelHealthy("openai/gpt-oss-120b");
        const ok = partialSkip && caught429 && elapsed < 100 && restored;
        return {
          pass: ok,
          detail: `partialSkip=${partialSkip}, caught429=${caught429} (${elapsed}ms), restored=${restored}`,
        };
      } finally {
        resetProviderHealth();
      }
    },
  },
  {
    id: "REG-OPT-GROQ-STRONG-FAILOVER",
    desc: "When qwen3.8 & gpt-oss-120b are in 429 cooldown, allowWeakFallback=false rejects fast (<100ms) and E2E fails over to DEEPSEEK/GEMINI instead of 20B",
    run: async () => {
      resetProviderHealth();
      try {
        setModelCooldown("qwen/qwen3.8-27b", 15_000);
        setModelCooldown("openai/gpt-oss-120b", 15_000);
        const strongLimited = areStrongGroqModelsRateLimited();

        const t0 = Date.now();
        let skipped20b = false;
        try {
          await processGroqQuery({ question: "Ibu kota Prancis adalah?", allowWeakFallback: false });
        } catch (err: any) {
          skipped20b = err instanceof GroqEngineError && err.statusCode === 429;
        }
        const elapsed = Date.now() - t0;

        const e2e = await processCerdasCermatQuery({
          question: "Siapakah tokoh pemimpin Perang Padri di Sumatra Barat?",
          mode: "AUTO",
          sessionId: `reg-opt-strong-failover-${Date.now()}`,
          getGenAI,
        });
        const ok =
          strongLimited &&
          skipped20b &&
          elapsed < 100 &&
          e2e.engine !== "GROQ" &&
          /imam\s+bonjol/i.test(e2e.answer);
        return {
          pass: ok,
          detail: `strongLimited=${strongLimited}, skipped20b=${skipped20b} (${elapsed}ms), e2e="${e2e.answer}"(${e2e.engine})`,
        };
      } finally {
        resetProviderHealth();
      }
    },
  },
  {
    id: "REG-OPT-FBK",
    desc: "FBK-01 and FBK-02 complete cleanly via GEMINI fallback when Groq error is simulated",
    run: async () => {
      const fbk1 = await processCerdasCermatQuery({
        question: "Siapa penulis trilogi fiksi ilmiah Three-Body Problem?",
        mode: "AUTO",
        sessionId: "reg-opt-fbk1",
        getGenAI,
        simulateGroqError: true,
      });
      const fbk2 = await processCerdasCermatQuery({
        question: "Manakah yang BUKAN merupakan negara pulau? A. Jepang B. Islandia C. Bolivia D. Madagaskar",
        mode: "AUTO",
        sessionId: "reg-opt-fbk2",
        getGenAI,
        simulateGroqError: true,
      });
      const ok =
        fbk1.engine === "GEMINI" && /^(?:liu\s+cixin|cixin\s+liu)$/i.test(fbk1.answer) &&
        fbk2.engine === "GEMINI" && /^C\.\s*Bolivia$/i.test(fbk2.answer);
      return {
        pass: ok,
        detail: `FBK-01="${fbk1.answer}"(${fbk1.engine}, ${fbk1.latencyMs}ms) | FBK-02="${fbk2.answer}"(${fbk2.engine}, ${fbk2.latencyMs}ms)`,
      };
    },
  },
  {
    id: "REG-OPT-SEJ03",
    desc: "Year range '1825–1830' in factual history question is NOT extracted as subtraction while '2025 - 1945' still computes 80",
    run: async () => {
      const sej03 = await processCerdasCermatQuery({
        question: "Siapakah pahlawan nasional yang memimpin Perang Jawa pada tahun 1825–1830?",
        mode: "AUTO",
        sessionId: "reg-opt-sej03",
        getGenAI,
      });
      const validSub = solveLocalMath("Berapakah hasil dari 2025 - 1945?");
      const ok = /diponegoro/i.test(sej03.answer) && sej03.answer !== "-5" && validSub?.answer === "80";
      return {
        pass: ok,
        detail: `SEJ-03="${sej03.answer}"(${sej03.engine}) | validSub=${validSub?.answer ?? "null"}`,
      };
    },
  },
  {
    id: "REG-OPT-KIM-NORM",
    desc: "Normalizes English IUPAC compound 'Sulfuric acid' -> 'Asam sulfat' and integer float '7.0' -> '7' without touching versions or English translations",
    run: async () => {
      const h2so4 = validateAndTransformAnswer("Senyawa kimia dengan rumus H2SO4 dikenal sebagai?", "Sulfuric acid", "SAINS");
      const engPrompt = validateAndTransformAnswer("Apa bahasa Inggrisnya senyawa asam sulfat?", "Sulfuric acid", "SAINS");
      const ph = validateSmartAnswer({
        question: "Apa nilai pH untuk larutan netral murni pada suhu 25 derajat Celcius?",
        answer: "7.0",
        category: "SAINS",
        engine: "GROQ",
      });
      const ver = validateSmartAnswer({
        question: "Apa nama versi protokol HTTP yang diperkenalkan Google SPDY?",
        answer: "2.0",
        category: "TEKNOLOGI",
        engine: "GROQ",
      });
      const ok =
        h2so4.transformedAnswer === "Asam sulfat" &&
        !engPrompt.transformedAnswer &&
        ph.sanitizedAnswer === "7" &&
        ver.sanitizedAnswer === "2.0";
      return {
        pass: ok,
        detail: `h2so4=${h2so4.transformedAnswer ?? "none"} | eng=${engPrompt.transformedAnswer ?? "kept"} | ph=${ph.sanitizedAnswer} | ver=${ver.sanitizedAnswer}`,
      };
    },
  },
  {
    id: "REG-OPT-WH-APAKAH",
    desc: "WH-'apakah' ('disebut apakah tumbuhan yang berbiji satu? @everyone') returns 'Monokotil' while true boolean stays boolean",
    run: async () => {
      const compatTrue = isIntentCompatible("disebut apakah tumbuhan yang berbiji satu?", "Monokotil", "BIOLOGI");
      const boolStillChecked = !isIntentCompatible("Apakah paus adalah mamalia?", "Paus", "BIOLOGI");
      const e2e = await processCerdasCermatQuery({
        question: "disebut apakah tumbuhan yang berbiji satu? @everyone",
        mode: "AUTO",
        sessionId: `reg-opt-wh-apakah-${Date.now()}`,
        getGenAI,
      });
      const ok = compatTrue && boolStillChecked && /monokotil/i.test(e2e.answer) && !/tidak\s+pasti/i.test(e2e.answer);
      return {
        pass: ok,
        detail: `compat=${compatTrue}, boolGuard=${boolStillChecked}, e2e="${e2e.answer}"(${e2e.engine})`,
      };
    },
  },
  {
    id: "REG-OPT-SEQ-NUM",
    desc: "Sequential unknown-number word problems solve deterministically (e.g. 'dibagi 2, hasilnya ditambah 10 menjadi 25' -> '30', never '2' or '12')",
    run: async () => {
      const q1 = "Ada sebuah angka. Jika angka tersebut dibagi 2, hasilnya ditambah 10 menjadi 25. Berapa angka tersebut?";
      const q2 = "Ada sebuah angka dibagi 2 ditambah 10 menjadi 25";
      const q3 = "Suatu bilangan jika dikalikan 3 lalu dikurangi 5 hasilnya adalah 16. Berapakah bilangan tersebut?";
      const r1 = await processCerdasCermatQuery({
        question: q1,
        mode: "AUTO",
        sessionId: `reg-opt-seq-${Date.now()}-1`,
        getGenAI,
      });
      const r2 = solveLocalMath(q2);
      const r3 = solveLocalMath(q3);
      const browserHit = solveBrowserWordMath(q1);
      const ok =
        r1.answer === "30" &&
        r1.engine === "LOCAL" &&
        r2?.answer === "30" &&
        r3?.answer === "7" &&
        browserHit?.answer === "30";
      return {
        pass: ok,
        detail: `r1="${r1.answer}"(${r1.engine}) | r2="${r2?.answer}" | r3="${r3?.answer}" | browser="${browserHit?.answer}"`,
      };
    },
  },
  {
    id: "REG-OPT-CHEM-WH-APAKAH",
    desc: "WH-'apakah' chemical symbol & general WH-apakah queries resolve accurately while preserving boolean & property guards",
    run: async () => {
      const rW = await processCerdasCermatQuery({
        question: "Unsur kimia apakah yang memiliki simbol W?",
        mode: "AUTO",
        sessionId: `reg-chem-w-${Date.now()}`,
        getGenAI,
      });
      const rHg = await processCerdasCermatQuery({
        question: "Logam cair apakah yang memiliki simbol Hg?",
        mode: "AUTO",
        sessionId: `reg-chem-hg-${Date.now()}`,
        getGenAI,
      });
      const rAlpha = await processCerdasCermatQuery({
        question: "Apakah huruf pertama dalam alfabet Yunani?",
        mode: "AUTO",
        sessionId: `reg-alpha-${Date.now()}`,
        getGenAI,
      });
      const rBool = await processCerdasCermatQuery({
        question: "Apakah unsur kimia dengan simbol W adalah Besi?",
        mode: "AUTO",
        sessionId: `reg-chem-bool-${Date.now()}`,
        getGenAI,
      });
      const rAtomNum = await processCerdasCermatQuery({
        question: "Berapa nomor atom unsur W?",
        mode: "AUTO",
        sessionId: `reg-chem-atom-${Date.now()}`,
        getGenAI,
      });
      const ok =
        /tungsten|wolfram/i.test(rW.answer) &&
        rW.engine === "LOCAL" &&
        /raksa|merkuri/i.test(rHg.answer) &&
        rHg.engine === "LOCAL" &&
        /alpha|alfa/i.test(rAlpha.answer) &&
        !/tidak\s+pasti/i.test(rAlpha.answer) &&
        /tidak|bukan|salah/i.test(rBool.answer) &&
        /\b74\b/.test(rAtomNum.answer);
      return {
        pass: ok,
        detail: `W="${rW.answer}"(${rW.engine}) | Hg="${rHg.answer}"(${rHg.engine}) | Alpha="${rAlpha.answer}"(${rAlpha.engine}) | Bool="${rBool.answer}" | AtomW="${rAtomNum.answer}"`,
      };
    },
  },
];

async function main() {
  clearCache();
  clearAllSemanticCache(true);
  clearLearnedCacheInMemory();

  let passed = 0;
  console.log("================================================================================");
  console.log("TARGETED ACCURACY REPAIR — REGRESSION SUITE");
  console.log("================================================================================");

  for (const chk of CHECKS) {
    const out = await chk.run();
    if (out.pass) passed++;
    console.log(`[${out.pass ? "PASS" : "FAIL"}] ${chk.id}: ${chk.desc} -> ${out.detail}`);
  }

  console.log("--------------------------------------------------------------------------------");
  console.log(`TOTAL REGRESSION PASS: ${passed}/${CHECKS.length}`);
  if (passed !== CHECKS.length) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Regression suite fatal:", err);
  process.exit(1);
});
