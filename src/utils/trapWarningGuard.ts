/**
 * Client-side misconception-banner guard.
 *
 * The server strips irrelevant trapWarning centrally, but banners can still
 * reach the screen through client paths the server never sees: instant-cache
 * entries, persisted history, and explanations saved from older deployments
 * (live evidence 2026-12-14: capital-of-NTT showing the US-capital banner).
 * A capital misconception banner is relevant only when THIS question asks
 * for that country's capital as its target — not when the capital is merely
 * an identifier ("negara beribu kota X") or the question is about another
 * place entirely.
 */

const CAPITAL_MISCONCEPTION_RE =
  /ibu\s*kota\s+(?:resmi\s+|de\s+facto\s+)?([a-z][a-z\s]*?)\s+adalah/i;

export function isTrapWarningRelevant(
  question: string,
  warning: string | undefined | null
): boolean {
  if (!warning) return false;
  const q = (question || '').toLowerCase();
  const w = warning.toLowerCase();

  const capMatch = w.match(CAPITAL_MISCONCEPTION_RE);
  if (capMatch || w.includes('miskonsepsi geografi')) {
    // Capital misconception: relevant only if the question targets the
    // capital of the same country named in the warning.
    if (!/\b(?:ibu\s*kota|ibukota)\b/i.test(q)) return false;
    if (/\bberibu\s*kota\b/i.test(q)) return false;
    if (/\b(?:bahasa|mata\s+uang|presiden|perdana\s+menteri|benua|bendera)\b/i.test(q)) return false;
    if (capMatch) {
      const country = capMatch[1].trim();
      // "amerika serikat" also matches a bare "amerika" mention and vice versa.
      const countryHead = country.split(/\s+/)[0];
      if (!q.includes(country) && !q.includes(countryHead)) return false;
    }
    return true;
  }

  // Non-capital warnings are already relevance-checked by the server;
  // keep them unless the question clearly shares no topic word at all.
  return true;
}

/** Remove a leading misconception sentence from an explanation when irrelevant. */
export function stripIrrelevantMisconception(
  question: string,
  explanation: string | undefined | null
): string {
  const text = explanation || '';
  if (!/miskonsepsi/i.test(text)) return text;
  if (isTrapWarningRelevant(question, text)) return text;
  // Drop sentences that carry the misconception banner, keep the rest.
  const kept = text
    .split(/(?<=[.!])\s+/)
    .filter((sentence) => {
      if (/miskonsepsi/i.test(sentence)) return false;
      if (/^bukan\s+.+ibu\s*kota/i.test(sentence.trim())) return false;
      const cap = sentence.toLowerCase().match(CAPITAL_MISCONCEPTION_RE);
      if (cap && !question.toLowerCase().includes(cap[1].trim().split(/\s+/)[0])) return false;
      return true;
    })
    .join(' ')
    .trim();
  return kept;
}

/** Return a copy of a result-like object without an irrelevant banner. */
export function stripIrrelevantTrapWarning<T extends { trapWarning?: string; isTrapQuestion?: boolean; explanation?: string }>(
  question: string,
  result: T
): T {
  const explanation = stripIrrelevantMisconception(question, result.explanation);
  if (isTrapWarningRelevant(question, result.trapWarning)) {
    return explanation === result.explanation ? result : { ...result, explanation };
  }
  const { trapWarning: _tw, isTrapQuestion: _it, ...rest } = result as T & Record<string, unknown>;
  return { ...(rest as T), explanation };
}
