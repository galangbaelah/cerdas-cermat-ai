import assert from "node:assert/strict";
import test from "node:test";
import { clearCache, processCerdasCermatQuery, tryLocalCerdasCermatFast } from "../server/aiEngine";
import { verifyAnswer } from "../server/semanticVerifier";
import { tryInstantClientSolve } from "../src/utils/instantClientSolver";
import { parseQuestionTarget } from "../shared/questionTargetParser";
import { evaluateLocalAnswerGate } from "../shared/questionTargetGate";
import { lookupFactBank } from "../shared/factBank/factBank";
import {
  solveFactBankNegatedMcq,
  verifyFactBankBooleanStatement,
} from "../shared/factBank/factBankReasoning";

async function autoLocal(question: string) {
  clearCache();
  const client = tryInstantClientSolve(question, "AUTO");
  if (client) {
    return { answer: client.answer, modelUsed: client.modelUsed, stage: "client" as const };
  }
  const server = await processCerdasCermatQuery({
    question,
    mode: "AUTO",
    localOnly: true,
  });
  return { answer: server.answer, modelUsed: server.modelUsed, stage: "server" as const };
}

const isEscalated = (res: { answer: string; modelUsed: string }) =>
  res.modelUsed === "local-only-gate" || /^TIDAK PASTI$/i.test(res.answer.trim());

// ---------------------------------------------------------------------------
// #26 — FIRST_OFFICE_HOLDER via sourced FactBank (temporalScope: "static")
// ---------------------------------------------------------------------------

test("#26: presiden pertama Republik Indonesia terjawab Soekarno via FactBank", async () => {
  for (const q of [
    "Siapa presiden pertama Republik Indonesia?",
    "Siapa presiden pertama Indonesia?",
  ]) {
    const clientHit = tryInstantClientSolve(q, "AUTO");
    assert.equal(clientHit?.answer, "Soekarno", `client ${q}`);
    assert.equal(clientHit?.modelUsed, "local-fact-bank-engine", `client model ${q}`);

    clearCache();
    const serverHit = await tryLocalCerdasCermatFast(q, "AUTO");
    assert.equal(serverHit?.answer, "Soekarno", `server ${q}`);
    assert.equal(serverHit?.modelUsed, "local-fact-bank-engine", `server model ${q}`);
  }
});

test("#26: Target Gate tanpa expectedAnswer tetap menolak FIRST_OFFICE_HOLDER", () => {
  const q = "Siapa presiden pertama Indonesia?";
  const target = parseQuestionTarget(q);
  assert.equal(target.relation, "FIRST_OFFICE_HOLDER");
  assert.equal(target.temporal?.freshness, "static");
  assert.equal(
    evaluateLocalAnswerGate({
      question: q,
      target,
      answer: "Soekarno",
      modelUsed: "local-knowledge-engine",
    }).allowed,
    false,
  );
});

test("#26: entitas tak dikenal, wakil presiden pertama, dan milestone IKN tetap aman", async () => {
  const zarnia = await autoLocal("Siapa presiden pertama negara Zarnia?");
  assert.ok(isEscalated(zarnia), `Zarnia must escalate, got ${JSON.stringify(zarnia)}`);

  clearCache();
  const wapres = await tryLocalCerdasCermatFast("Siapa wakil presiden pertama Indonesia?", "AUTO");
  assert.equal(wapres, null, `wapres pertama must stay null, got ${JSON.stringify(wapres)}`);

  const ikn = await autoLocal("Siapa presiden pertama yang berkantor tetap di IKN?");
  assert.match(ikn.answer, /belum ada/i, `IKN milestone must stay Belum ada, got ${ikn.answer}`);
});

// ---------------------------------------------------------------------------
// #39 — General negated MCQ elimination via FactBank INVENTOR_FACTS
// ---------------------------------------------------------------------------

test("#39: eliminasi negasi MCQ penemu bola lampu & telepon (termasuk opsi acak)", async () => {
  const q1 = "Siapa yang bukan penemu bola lampu? A. Thomas Edison B. Albert Einstein";
  assert.equal(tryInstantClientSolve(q1, "AUTO")?.answer, "B. Albert Einstein");
  clearCache();
  assert.equal((await tryLocalCerdasCermatFast(q1, "AUTO"))?.answer, "B. Albert Einstein");

  // Opsi ditukar / acak
  const qShuffled = "Siapa yang bukan penemu bola lampu? A. Albert Einstein B. Thomas Edison";
  assert.equal(tryInstantClientSolve(qShuffled, "AUTO")?.answer, "A. Albert Einstein");
  clearCache();
  assert.equal((await tryLocalCerdasCermatFast(qShuffled, "AUTO"))?.answer, "A. Albert Einstein");

  // Entitas penemu lain (membuktikan mekanisme umum, bukan hardcode Edison/Einstein)
  const qPhone = "Siapa yang bukan penemu telepon? A. Isaac Newton B. Alexander Graham Bell";
  assert.equal(tryInstantClientSolve(qPhone, "AUTO")?.answer, "A. Isaac Newton");
  clearCache();
  assert.equal((await tryLocalCerdasCermatFast(qPhone, "AUTO"))?.answer, "A. Isaac Newton");
});

test("#39: negasi MCQ ambigu (4 opsi) dan tanpa opsi tetap eskalasi", async () => {
  const qAmbiguous =
    "Siapa yang bukan penemu bola lampu? A. Thomas Edison B. Albert Einstein C. Isaac Newton D. Galileo Galilei";
  assert.equal(solveFactBankNegatedMcq(qAmbiguous, (t) => lookupFactBank(t)), null);
  const rAmbig = await autoLocal(qAmbiguous);
  assert.ok(isEscalated(rAmbig), `4-option ambiguous negated MCQ must escalate, got ${JSON.stringify(rAmbig)}`);

  const qNoOptions = "Siapa yang bukan penemu bola lampu?";
  assert.equal(solveFactBankNegatedMcq(qNoOptions, (t) => lookupFactBank(t)), null);
  const rNoOpt = await autoLocal(qNoOptions);
  assert.ok(isEscalated(rNoOpt), `optionless negated query must escalate, got ${JSON.stringify(rNoOpt)}`);
});

// ---------------------------------------------------------------------------
// #40 — General boolean statement verification via FactBank / KnowledgeGraph
// ---------------------------------------------------------------------------

test("#40: verifikasi Benar/Salah umum terhadap FactBank (positif & negatif)", async () => {
  const cases: Array<[string, string]> = [
    ["Ibu kota Jepang adalah Tokyo. Benar atau Salah?", "Benar"],
    ["Tokyo adalah ibu kota Jepang. Benar atau Salah?", "Benar"],
    ["Penemu bola lampu adalah Thomas Edison. Benar atau Salah?", "Benar"],
    ["Ibu kota Jepang adalah Osaka. Benar atau Salah?", "Salah"],
    ["Ibu kota Prancis adalah Berlin. Benar atau Salah?", "Salah"],
    ["Telepon ditemukan oleh Thomas Edison. Benar atau Salah?", "Salah"],
  ];

  for (const [q, expected] of cases) {
    const clientHit = tryInstantClientSolve(q, "AUTO");
    assert.equal(clientHit?.answer, expected, `client: ${q}`);
    assert.equal(clientHit?.modelUsed, "local-fact-bank-engine", `client model: ${q}`);

    clearCache();
    const serverHit = await tryLocalCerdasCermatFast(q, "AUTO");
    assert.equal(serverHit?.answer, expected, `server: ${q}`);
    assert.equal(serverHit?.modelUsed, "local-fact-bank-engine", `server model: ${q}`);
  }
});

test("#40: entitas di luar FactBank tetap eskalasi dan verifier AI tidak menimpa Benar/Salah", async () => {
  const qUnknown = "Ibu kota negara Zarnia adalah Zorblax. Benar atau Salah?";
  assert.equal(verifyFactBankBooleanStatement(qUnknown, (t) => lookupFactBank(t)), null);
  assert.equal(tryInstantClientSolve(qUnknown, "AUTO"), null);
  const rUnknown = await autoLocal(qUnknown);
  assert.ok(isEscalated(rUnknown), `unknown boolean statement must escalate, got ${JSON.stringify(rUnknown)}`);

  // Guard verifier agar jawaban AI "Benar"/"Salah" tidak ditimpa entity fallback
  const verTrue = verifyAnswer({
    question: "Ibu kota Jepang adalah Tokyo. Benar atau Salah?",
    answer: "Benar",
  });
  assert.notEqual(verTrue.status, "CONFLICT");

  const verFalse = verifyAnswer({
    question: "Ibu kota Jepang adalah Osaka. Benar atau Salah?",
    answer: "Salah",
  });
  assert.notEqual(verFalse.status, "CONFLICT");

  // Guard multi-slot verifier
  const verMulti = verifyAnswer({
    question: "Apa bahasa resmi dari Jepang dan Korea Selatan secara berurutan?",
    answer: "Bahasa Jepang, Bahasa Korea",
  });
  assert.notEqual(verMulti.status, "CONFLICT");
});
