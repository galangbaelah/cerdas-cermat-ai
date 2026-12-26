/**
 * Local General Knowledge & Quiz Solver Orchestrator
 * Server-side deterministic 0ms knowledge engine for Cerdas Cermat.
 * Domain tables and rule sets live under `server/gk/*` and execute in strict original order.
 */
import type { MathResult } from "./localMath";
import { validateAndTransformAnswer } from "./entityValidator";
import { formatOptionAnswer } from "./gk/gkTables";
import { solveCityRegion } from "./gk/gkCityAndHelpers";
import { solveGkIndonesiaHistory } from "./gk/gkDomainIndonesiaHistory";
import { solveGkScienceAndCulture } from "./gk/gkDomainScienceAndCulture";
import { solveGkSuperlativesAndGeo } from "./gk/gkDomainSuperlativesAndGeo";
import { solveGkWorldCivicsEvents } from "./gk/gkDomainWorldCivicsEvents";
import { solveNegationMembership } from "./gk/gkNegationMembership";

export { solveCityRegion, solveNegationMembership };

function solveLocalGeneralKnowledgeInternal(
  text: string,
  options?: Record<string, string>
): MathResult | null {
  if (!text || typeof text !== "string") return null;
  const clean = text.toLowerCase().trim();
  for (const fn of [
    solveGkIndonesiaHistory,
    solveGkScienceAndCulture,
    solveGkSuperlativesAndGeo,
    solveGkWorldCivicsEvents,
  ]) {
    const res = fn(text, clean, options);
    if (res === "ESCALATE") return null;
    if (res) return res;
  }
  return null;
}

export function solveLocalGeneralKnowledge(
  text: string,
  options?: Record<string, string>
): MathResult | null {
  if (!text || typeof text !== "string") return null;
  const rawResult = solveLocalGeneralKnowledgeInternal(text, options);
  if (!rawResult || !rawResult.answer) return null;

  const validation = validateAndTransformAnswer(text, rawResult.answer, rawResult.category);
  if (!validation.isValid) {
    return null;
  }

  if (validation.transformedAnswer && validation.transformedAnswer !== rawResult.answer) {
    return formatOptionAnswer(
      validation.transformedAnswer,
      validation.reason || rawResult.explanation,
      rawResult.category,
      options
    );
  }

  return rawResult;
}
