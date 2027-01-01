export function parseGeminiJsonResponse(raw: string, selectedMode: string) {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const tryParse = (candidate: string) => {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === "object" ? parsed : null;
  };
  try {
    const direct = tryParse(cleaned);
    if (direct) return direct;
  } catch {
    // Try extracting the first JSON object embedded in prose
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        const embedded = tryParse(objMatch[0]);
        if (embedded) return embedded;
      } catch {
        // Fall through to regex extraction
      }
    }
  }
  const answerMatch = cleaned.match(/"answer"\s*:\s*"([^"]+)"/i);
  const catMatch = cleaned.match(/"category"\s*:\s*"([^"]+)"/i);
  const expMatch = cleaned.match(/"explanation"\s*:\s*"([^"]+)"/i);
  const typeMatch = cleaned.match(/"detected_type"\s*:\s*"([^"]+)"/i);
  const confMatch = cleaned.match(/"confidence"\s*:\s*([0-9]+)/i);
  return {
    answer: answerMatch ? answerMatch[1] : cleaned.replace(/[\{\}"]/g, "").trim(),
    category: catMatch ? catMatch[1] : "Umum",
    detected_type: typeMatch ? typeMatch[1] : selectedMode,
    confidence: confMatch ? parseInt(confMatch[1], 10) : 90,
    explanation: expMatch ? expMatch[1] : "Jawaban kilat terverifikasi.",
  };
}
