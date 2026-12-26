import { recordHandledCatch } from "../shared/catchTelemetry";
/**
 * CHAT SPEED & FAST-TYPING CHALLENGE DETECTOR
 * Detects dynamic manual giveaway / fast typing challenges often posted in
 * Telegram / WhatsApp / Discord quiz channels:
 * e.g. 'org prtm yg typng “kok sepi 🥹🥹🥹” dpt 20k @salvatore friends'
 * e.g. 'siapa cepat ketik "aku sayang kamu" dapet 10k'
 * e.g. 'kirim pesan: "12345"'
 * e.g. 'reverse text / tebak kata terbalik: !iradnaS'
 */

export interface ChatChallengeResult {
  isChallenge: boolean;
  category: 'CHALLENGE KETIK CEPAT' | 'TEBAK KATA TERBALIK' | 'ANAGRAM KUIS';
  exactAnswer: string;
  explanation: string;
  confidence: number;
}

/**
 * Unicode grapheme-aware string reverse function so surrogate pairs & emojis don't break
 */
export function safeReverseGraphemes(str: string): string {
  if (typeof Intl !== 'undefined' && (Intl as any).Segmenter) {
    try {
      const segmenter = new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' });
      return [...segmenter.segment(str)].map((s: any) => s.segment).reverse().join('');
    } catch (err) { recordHandledCatch("server.chatChallengeDetector.1", err); }
  }
  return Array.from(str).reverse().join('');
}

export function detectChatChallenge(rawQuestion: string): ChatChallengeResult | null {
  if (!rawQuestion || typeof rawQuestion !== 'string') return null;
  const originalText = rawQuestion.trim();
  const lower = originalText.toLowerCase();

  // Guard against false positives: questions asking for meaning/definition or normal interrogatives
  // e.g., 'apa arti kata "ketik"?', 'apa makna tulisan...', 'mengapa kita mengetik...'
  if (
    /^(apa|siapa|mengapa|kenapa|bagaimana|kapan|dimana|berapa)\s+(arti|makna|pengertian|definisi|tujuan|maksud)\b/i.test(lower) ||
    /^(apa|apakah)\s+(yang\s+harus|arti|makna)\b/i.test(lower)
  ) {
    return null;
  }

  // 1. REVERSE TEXT CHALLENGE (Kata / Kalimat Terbalik)
  // e.g. "balikkan kata: !iradnasi", "balikkan: 123abc", "reverse: hello world"
  if (/\b(balikkan|baca\s+terbalik|kata\s+terbalik|kalimat\s+terbalik|reverse)\b/i.test(lower)) {
    const quoteMatch = originalText.match(/["“'‘]([^"“'‘]+)["”'’]/);
    let target = quoteMatch ? quoteMatch[1] : '';
    if (!target) {
      const afterColon = originalText.split(/[:\n]/).pop()?.trim();
      if (afterColon && afterColon !== originalText) {
        target = afterColon;
      } else {
        const wordMatch = originalText.match(/\b(?:balikkan|reverse)(?:\s+kata|\s+teks|\s+kalimat)?\s*[:\s]\s*(.+)$/i);
        if (wordMatch) target = wordMatch[1].trim();
      }
    }
    // Clean target quotes if any
    target = target.replace(/^["“'‘]|["”'’]$/g, '').trim();
    if (target && target.length > 0) {
      const reversed = safeReverseGraphemes(target);
      return {
        isChallenge: true,
        category: 'TEBAK KATA TERBALIK',
        exactAnswer: reversed,
        explanation: `Pembalikan teks: "${target}" dibaca terbalik menjadi "${reversed}".`,
        confidence: 100,
      };
    }
  }

  // 2. FAST TYPING CHALLENGE / COPY-PASTE CHALLENGE
  // Triggers indicating typing / sending action:
  // e.g. ketik, ngetik, mengetik, typng, typing, type, tulis, nulis, menulis, write, nyalin, copy, paste, send, kirim
  const hasTypingTrigger =
    /\b(typng|typing|type|ketik|ngetik|mengetik|tulis|nulis|menulis|write|nyalin|copy|paste|send|kirim|chat|spelling|eja)\b/i.test(lower);

  // Triggers indicating competition / speed / first person / reward / imperative:
  // e.g. org prtm, orang pertama, siapa cepat, siapa duluan, siapa cpt, yg prtm, yg pertama, yang pertama, first, fastest, cepetan, tercepat, duluan, pertama, dpt, dapat, dapet, hadiah, reward, giveaway, pesan, persis, exactly
  const hasChallengeTrigger =
    /\b(org\s+prtm|orang\s+pertama|siapa\s+cepat|siapa\s+paling\s+cepat|siapa\s+paling\s+cepet|siapa\s+duluan|siapa\s+cpt|yg\s+prtm|yg\s+pertama|yang\s+pertama|first(\s+to|\s+yg)?|fastest|cepetan|tercepat|paling\s+cepat|paling\s+cepet|duluan|pertama|dpt|dapat|dapet|dapetin|dapetkan|mendapatkan|giveaway|hadiah|reward|bonus|pulsa|saldo|gopay|dana|k|pesan|persis|exactly|sama\s+persis)\b/i.test(lower);

  // Direct imperative typing triggers: "Ketik persis: ...", "Type exactly: ...", "Repeat exactly: ..."
  const directImperativeMatch = originalText.match(/^(?:ketik\s+(?:persis|sama\s+persis)|tulis\s+(?:persis|sama\s+persis)|type\s+exactly|repeat\s+exactly|salin\s+(?:persis|teks))\s*[:=]\s*(.+)$/i);
  if (directImperativeMatch && directImperativeMatch[1].trim().length > 0) {
    const extracted = directImperativeMatch[1].trim().replace(/^["“'‘]|["”'’]$/g, '');
    return {
      isChallenge: true,
      category: 'CHALLENGE KETIK CEPAT',
      exactAnswer: extracted,
      explanation: `Instruksi challenge ketik persis. Teks target: "${extracted}".`,
      confidence: 100,
    };
  }
  // Standalone imperative with quoted target: "Ketik 'TARGET'", "Tulis 'TARGET'", "Type 'TARGET'"
  const directQuotedImperativeMatch = originalText.match(/^(?:ketik|tulis|type|repeat|salin)\s*(?:persis|sama\s+persis)?\s*[:=]?\s*["“'‘]([^"“'‘]+)["”'’]$/i);
  if (directQuotedImperativeMatch && directQuotedImperativeMatch[1].trim().length > 0) {
    const extracted = directQuotedImperativeMatch[1];
    return {
      isChallenge: true,
      category: "CHALLENGE KETIK CEPAT",
      exactAnswer: extracted,
      explanation: `Instruksi challenge ketik persis. Teks target: "${extracted}".`,
      confidence: 100,
    };
  }

  if (hasTypingTrigger && hasChallengeTrigger) {
    // Priority A: Target explicitly wrapped in quotation marks
    // PRESERVE EXACT target (including case, emojis, internal punctuation & spacing)
    const quoteMatch = originalText.match(/["“'‘]([^"“'‘]+)["”'’]/);
    if (quoteMatch && quoteMatch[1].trim().length > 0) {
      const extracted = quoteMatch[1];
      return {
        isChallenge: true,
        category: 'CHALLENGE KETIK CEPAT',
        exactAnswer: extracted,
        explanation: `Instruksi challenge kecepatan mengetik. Segera salin teks target: "${extracted}" persis seperti yang diminta admin.`,
        confidence: 100,
      };
    }

    // Priority B: Target following colon: ketik: <target> or tulis: <target>
    const colonMatch = originalText.match(/(?:typng|typing|type|ketik|ngetik|mengetik|tulis|nulis|menulis|kirim|pesan)\s*[:=]\s*([^,\n\r]+?)(?=(?:\s+(?:dpt|dapat|reward|hadiah|bonus|prize|@)|$))/i);
    if (colonMatch && colonMatch[1].trim().length > 0) {
      const extracted = colonMatch[1].trim().replace(/^["“'‘]|["”'’]$/g, '');
      return {
        isChallenge: true,
        category: 'CHALLENGE KETIK CEPAT',
        exactAnswer: extracted,
        explanation: `Instruksi tantangan ketik cepat. Target teks: "${extracted}". Salin dan kirimkan segera ke chat.`,
        confidence: 98,
      };
    }

    // Priority C: Target in between action and reward: ketik <target> dpt/dapat/dapet...
    const betweenMatch = originalText.match(/(?:typng|typing|type|ketik|ngetik|mengetik|tulis|nulis|menulis|kirim)\s+(?:dan\s+(?:kirim|ketik)\s+)?([^,]+?)\s+(?:dpt|dapat|dapet|dapetin|dapetkan|mendapatkan|hadiah|bonus|prize|reward|winner)/i);
    if (betweenMatch && betweenMatch[1].trim().length > 0) {
      const extracted = betweenMatch[1].trim().replace(/^["“'‘]|["”'’]$/g, '');
      return {
        isChallenge: true,
        category: 'CHALLENGE KETIK CEPAT',
        exactAnswer: extracted,
        explanation: `Instruksi kuis kecepatan respon. Teks target: "${extracted}".`,
        confidence: 95,
      };
    }
  }

  // 3. STANDALONE QUOTED REFLEX CHALLENGE
  // Admin directly drops a quoted target into chat (e.g., '"READY!!!"' or '“START!”')
  const standaloneQuoteMatch = originalText.match(/^["“'‘]([^"“'‘]+)["”'’]$/);
  if (standaloneQuoteMatch && standaloneQuoteMatch[1].trim().length > 0) {
    const extracted = standaloneQuoteMatch[1];
    return {
      isChallenge: true,
      category: 'CHALLENGE KETIK CEPAT',
      exactAnswer: extracted,
      explanation: `Target reflex chat challenge: "${extracted}". Salin dan kirim segera persis seperti aslinya.`,
      confidence: 100,
    };
  }

  return null;
}

