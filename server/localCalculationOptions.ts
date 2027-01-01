import { matchMathAnswerToOptions } from "../src/utils/mathOptionMatcher";
import { solveSmartLocalSolvers } from "../src/utils/smartLocalSolvers";
import { solveAdvancedLocalMath } from "../src/utils/advancedLocalMath";
import { solveBrowserWordMath } from "../src/utils/browserWordMath";
import { splitListedOptions } from "../shared/listedOptions";
import { solveDeterministicMath } from "./localMath";

// Jalur cadangan untuk soal hitung pilihan tunggal. Hitung hanya batang
// soal agar angka pengecoh tidak ikut menjadi operand.
export function matchLocalCalculation(question: string) {
  const listed = splitListedOptions(question);
  if (!listed || !/\d/.test(listed.stem) ||
      ![...listed.options.values()].every(v => /^(?:Rp\.?\s*)?[+-]?\d/i.test(v))) return null;
  const { stem, options } = listed;
  const values = Object.fromEntries(options);
  for (const solve of [solveAdvancedLocalMath, solveSmartLocalSolvers, solveBrowserWordMath, solveDeterministicMath]) {
    const hit = solve(stem);
    if (!hit?.answer || !/^(?:Rp\.?\s*)?[+-]?\d/i.test(hit.answer)) continue;
    const match = matchMathAnswerToOptions(hit.answer, values, stem);
    if (match) return { ...hit, answer: match.answer, selectedOption: match.optionKey };
  }
  return null;
}
