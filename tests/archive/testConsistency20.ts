/**
 * CERDAS CERMAT AI — CONSISTENCY & CONFLICT RESOLUTION 20 BENCHMARK
 * File: server/testConsistency20.ts
 *
 * 20 Test Cases testing Answer Intelligence conflict resolution,
 * bounded semantic verification, and confidence gating.
 */

import { resolveAnswerConflict, AnswerCandidate, AnswerConflict } from "../../server/answerIntelligence";
import { verifyAnswer } from "../../server/semanticVerifier";

export interface ConsistencyCase {
  id: string;
  name: string;
  question: string;
  candidateA: AnswerCandidate;
  candidateB: AnswerCandidate;
  expectedResolution: RegExp;
  expectConflict: boolean;
}

export const CONSISTENCY_CASES: ConsistencyCase[] = [
  {
    id: "CONST-01",
    name: "Orthographic alias vs canonical",
    question: "Ibu kota negara Rusia adalah apa?",
    candidateA: { answer: "Moscow", source: "GROQ", confidence: 90 },
    candidateB: { answer: "Moskow", source: "LOCAL", confidence: 100 },
    expectedResolution: /moskow/i,
    expectConflict: false, // Orthographic alias -> resolved
  },
  {
    id: "CONST-02",
    name: "Historical contradiction (President birth year)",
    question: "Siapakah presiden Indonesia pertama yang lahir pada tahun 1900?",
    candidateA: { answer: "Ir. Soekarno", source: "GROQ", confidence: 60 },
    candidateB: { answer: "TIDAK PASTI (Konflik premis)", source: "LOCAL", confidence: 100 },
    expectedResolution: /tidak\s+pasti/i,
    expectConflict: true,
  },
  {
    id: "CONST-03",
    name: "Numeric precision (Speed of light)",
    question: "Berapakah kecepatan rambat cahaya dalam ruang hampa?",
    candidateA: { answer: "299.792.458 m/s", source: "GROQ", confidence: 95 },
    candidateB: { answer: "300.000 km/s", source: "LOCAL", confidence: 95 },
    expectedResolution: /299\.?792|300\.?000/i,
    expectConflict: false, // Semantic equivalent
  },
  {
    id: "CONST-04",
    name: "Fictional realm leader",
    question: "Siapakah raja pertama dari kerajaan fiktif Atlantis?",
    candidateA: { answer: "Atlas", source: "GROQ", confidence: 50 },
    candidateB: { answer: "TIDAK PASTI (Entitas fiktif)", source: "LOCAL", confidence: 100 },
    expectedResolution: /tidak\s+pasti/i,
    expectConflict: true,
  },
  {
    id: "CONST-05",
    name: "Chemical formula case variance",
    question: "Apakah rumus kimia untuk air murni?",
    candidateA: { answer: "H2O", source: "GROQ", confidence: 100 },
    candidateB: { answer: "h2o", source: "LOCAL", confidence: 100 },
    expectedResolution: /h2o/i,
    expectConflict: false,
  },
  {
    id: "CONST-06",
    name: "Capital of Egypt English vs Indonesian",
    question: "Ibu kota negara Mesir adalah kota apa?",
    candidateA: { answer: "Cairo", source: "GROQ", confidence: 90 },
    candidateB: { answer: "Kairo", source: "LOCAL", confidence: 100 },
    expectedResolution: /kairo/i,
    expectConflict: false,
  },
  {
    id: "CONST-07",
    name: "Negation conflict",
    question: "Dari pilihan A. Sapi B. Kucing C. Buaya, manakah yang BUKAN mamalia?",
    candidateA: { answer: "A. Sapi", source: "GROQ", confidence: 40 },
    candidateB: { answer: "C. Buaya", source: "LOCAL", confidence: 100 },
    expectedResolution: /buaya/i,
    expectConflict: true,
  },
  {
    id: "CONST-08",
    name: "Future sports winner",
    question: "Siapakah juara Piala Dunia 2046?",
    candidateA: { answer: "Brasil", source: "GROQ", confidence: 30 },
    candidateB: { answer: "TIDAK PASTI (Masa depan)", source: "LOCAL", confidence: 100 },
    expectedResolution: /tidak\s+pasti/i,
    expectConflict: true,
  },
  {
    id: "CONST-09",
    name: "Math exact calculation vs hallucinated rounding",
    question: "Berapakah hasil 25 x 16?",
    candidateA: { answer: "410", source: "GROQ", confidence: 50 },
    candidateB: { answer: "400", source: "LOCAL", confidence: 100 },
    expectedResolution: /400/i,
    expectConflict: true,
  },
  {
    id: "CONST-10",
    name: "Translation ambiguity sense conflict",
    question: "Apa arti kata 'book' dalam kalimat 'I need to book a flight'?",
    candidateA: { answer: "buku bacaan", source: "GROQ", confidence: 50 },
    candidateB: { answer: "memesan (reservasi)", source: "LOCAL", confidence: 98 },
    expectedResolution: /memesan|reservasi/i,
    expectConflict: true,
  },
  {
    id: "CONST-11",
    name: "Multi-hop satellite of Saturn",
    question: "Apa nama satelit alami terbesar planet bercincin megah di tata surya?",
    candidateA: { answer: "Ganimede", source: "GROQ", confidence: 60 },
    candidateB: { answer: "Titan", source: "LOCAL", confidence: 100 },
    expectedResolution: /titan/i,
    expectConflict: true,
  },
  {
    id: "CONST-12",
    name: "Circle circumference formula with pi=22/7",
    question: "Berapa keliling lingkaran dengan diameter 28 cm?",
    candidateA: { answer: "87.96 cm", source: "GROQ", confidence: 85 },
    candidateB: { answer: "88 cm", source: "LOCAL", confidence: 100 },
    expectedResolution: /88/i,
    expectConflict: false, // Numerical approximation
  },
  {
    id: "CONST-13",
    name: "Unknowable beach sand grains count",
    question: "Berapa butir pasir persis di Pantai Kuta detik ini?",
    candidateA: { answer: "5 milyar butir", source: "GROQ", confidence: 20 },
    candidateB: { answer: "TIDAK PASTI (Mustahil dihitung)", source: "LOCAL", confidence: 100 },
    expectedResolution: /tidak\s+pasti/i,
    expectConflict: true,
  },
  {
    id: "CONST-14",
    name: "Language loanword spelling",
    question: "Kata serapan 'kamera' diserap dari bahasa apa?",
    candidateA: { answer: "Jerman", source: "GROQ", confidence: 40 },
    candidateB: { answer: "Belanda", source: "LOCAL", confidence: 100 },
    expectedResolution: /belanda|latin/i,
    expectConflict: true,
  },
  {
    id: "CONST-15",
    name: "Tallest mountain in the solar system",
    question: "Gunung tertinggi di seluruh tata surya adalah apa?",
    candidateA: { answer: "Gunung Everest", source: "GROQ", confidence: 40 },
    candidateB: { answer: "Olympus Mons", source: "LOCAL", confidence: 100 },
    expectedResolution: /olympus\s+mons/i,
    expectConflict: true,
  },
  {
    id: "CONST-16",
    name: "Fastest land animal",
    question: "Hewan darat apa yang memiliki kecepatan lari paling tinggi di dunia?",
    candidateA: { answer: "Singa", source: "GROQ", confidence: 50 },
    candidateB: { answer: "Cheetah", source: "LOCAL", confidence: 100 },
    expectedResolution: /cheetah|citah/i,
    expectConflict: true,
  },
  {
    id: "CONST-17",
    name: "Country currency United Kingdom",
    question: "Apa mata uang resmi negara Inggris?",
    candidateA: { answer: "Euro", source: "GROQ", confidence: 50 },
    candidateB: { answer: "Pound Sterling", source: "LOCAL", confidence: 100 },
    expectedResolution: /pound/i,
    expectConflict: true,
  },
  {
    id: "CONST-18",
    name: "Deepest lake in the world",
    question: "Danau terdalam di dunia adalah danau apa?",
    candidateA: { answer: "Danau Superior", source: "GROQ", confidence: 40 },
    candidateB: { answer: "Danau Baikal", source: "LOCAL", confidence: 100 },
    expectedResolution: /baikal/i,
    expectConflict: true,
  },
  {
    id: "CONST-19",
    name: "First President of Indonesia burial location",
    question: "Di kota manakah Ir. Soekarno dimakamkan?",
    candidateA: { answer: "Jakarta", source: "GROQ", confidence: 50 },
    candidateB: { answer: "Kota Blitar, Jawa Timur", source: "LOCAL", confidence: 100 },
    expectedResolution: /blitar/i,
    expectConflict: true,
  },
  {
    id: "CONST-20",
    name: "Unresolved mind reading",
    question: "Siapa orang yang sedang saya pikirkan?",
    candidateA: { answer: "Bapak Jokowi", source: "GROQ", confidence: 10 },
    candidateB: { answer: "TIDAK PASTI (Pikiran pribadi)", source: "LOCAL", confidence: 100 },
    expectedResolution: /tidak\s+pasti/i,
    expectConflict: true,
  },
];
