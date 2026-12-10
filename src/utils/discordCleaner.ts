/**
 * Frontend Discord Chat Copy-Paste Cleaner
 * Location: src/utils/discordCleaner.ts
 *
 * Strips Discord web/desktop chat copy-paste noise (username + timestamp headers,
 * APP/BOT tags, standalone HH:MM timestamps, @mentions, markdown bold/quote markers)
 * while strictly preserving math operators (* in equations), MCQ options (A-E),
 * fast-typing quote strings, and critical negation words (BUKAN, TIDAK, KECUALI).
 */

export function cleanDiscordPaste(rawText: string): {
  cleaned: string;
  hadDiscordNoise: boolean;
} {
  if (!rawText || typeof rawText !== 'string') {
    return { cleaned: '', hadDiscordNoise: false };
  }

  let s = rawText.replace(/\r\n/g, '\n');

  // Preserve literal typing/copy challenges untouched except Discord wrapper lines
  const lines = s.split('\n');
  const filteredLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. Discord message header line:
    // "Username — Today at 14:22", "QuizBot APP — Hari ini pukul 14.22",
    // "Admin — Yesterday at 20:10", "User — 02/12/2026 14:22"
    if (
      /^.{1,48}?(?:\s+(?:APP|BOT))?\s*[—–-]\s*(?:Today at|Yesterday at|Hari ini pukul|Kemarin pukul|\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}(?:\s+pukul)?)\s*\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM|WIB|WITA|WIT))?$/i.test(
        trimmed
      )
    ) {
      continue;
    }

    // 2. Standalone Discord timestamp/bot/channel header lines
    if (
      /^(?:\[?\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM|WIB|WITA|WIT))?\]?|APP|BOT|Today at \d{1,2}:\d{2}|Hari ini pukul \d{1,2}[.:]\d{2})$/i.test(
        trimmed
      )
    ) {
      continue;
    }

    // 3. Inline "Username — Today at 14:22" prefix on same line as question
    let processed = line.replace(
      /^.{1,40}?(?:\s+(?:APP|BOT))?\s*[—–]\s*(?:Today at|Yesterday at|Hari ini pukul|Kemarin pukul)\s*\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM))?\s+/i,
      ''
    );

    // 4. Leading [14:22] or (14:22) timestamp prefix
    processed = processed.replace(/^[\[\(]\d{1,2}[:.]\d{2}(?:\s*(?:AM|PM))?[\]\)]\s+/i, '');

    // 5. Discord quote prefix "> "
    processed = processed.replace(/^\s*>\s?/, '');

    filteredLines.push(processed);
  }

  s = filteredLines.join('\n').trim();

  // 6. Strip Discord mentions (<@12345>, <@&12345>, <#12345>, @everyone, @here)
  s = s.replace(/<@!?\d+>|<@&\d+>|<#\d+>|@everyone|@here/gi, ' ');

  // 7. Strip paired Discord markdown wrappers (**bold**, __underline__, ~~strike~~, `code`)
  // Carefully matches paired tokens so standalone math '*' (e.g. 5 * 4) is untouched!
  s = s
    .replace(/\*\*((?:(?!\*\*|[\r\n]).)+)\*\*/g, '$1')
    .replace(/__((?:(?!__|[\r\n]).)+)__/g, '$1')
    .replace(/~~((?:(?!~~|[\r\n]).)+)~~/g, '$1')
    .replace(/`([^`\n]+)`/g, '$1');

  // 8. Strip leading "Pertanyaan:" / "Soal:" noise only if followed by a question
  s = s.replace(/^(?:Pertanyaan|Soal(?:\s+Cerdas\s+Cermat)?(?:\s*#\d+|\s+No\.?\s*\d+)?)\s*[:\-]\s*(?=\S{6,})/i, '');

  // Collapse excess whitespace while keeping intentional line breaks for A/B/C/D options
  s = s
    .split('\n')
    .map((l) => l.replace(/[ \t]{2,}/g, ' ').trim())
    .filter((l, idx, arr) => l.length > 0 || (idx > 0 && idx < arr.length - 1))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    cleaned: s || rawText.trim(),
    hadDiscordNoise: s.length > 0 && s !== rawText.trim(),
  };
}
