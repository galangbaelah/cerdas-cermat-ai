import { APP_VERSION } from '../constants/appVersion';
import { QuizMode, QuizResult } from '../types';
import { getProviderDisplayName } from './responseTimer';

export interface WrongAnswerChatReportInput {
  result: QuizResult;
  expectedAnswer?: string;
  currentMode?: QuizMode;
}

export interface ErrorChatReportInput {
  kind: 'QUOTA' | 'API_ERROR' | 'TIMEOUT' | 'UI_CRASH';
  question?: string;
  mode?: QuizMode;
  errorMessage?: string;
  detail?: string;
  engine?: string;
  modelUsed?: string;
  httpStatus?: number;
  latencyMs?: number;
  stack?: string;
}

function cleanLine(value?: string | null, maxLen = 400): string {
  if (!value) return '';
  const compact = String(value).replace(/\r\n/g, '\n').trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen)}...`;
}

export function buildWrongAnswerChatReport({
  result,
  expectedAnswer,
  currentMode,
}: WrongAnswerChatReportInput): string {
  const providerName =
    result.engine === 'DEEPSEEK'
      ? result.providerDisplay || 'DEEPSEEK V4.1 FLASH'
      : getProviderDisplayName(result.engine);
  const latencyMs = Math.round(result.totalLatencyMs ?? result.latencyMs ?? 0);
  const sourceLabel = result.cached
    ? 'CACHE'
    : result.liveApi === false
    ? 'LOKAL'
    : 'LIVE API';

  const lines: string[] = [
    `[LAPORAN MASALAH CERDAS CERMAT AI ${APP_VERSION}]`,
    `Jenis: Jawaban Salah / Kurang Tepat`,
    `Mode: ${result.mode || currentMode || 'AUTO'} | Kategori: ${result.category || '-'} | Tipe: ${result.detectedType || '-'}`,
    `Soal: ${cleanLine(result.question, 600) || '-'}`,
    `Jawaban AI: ${cleanLine(result.answer, 400) || '-'}`,
  ];

  const cleanExpected = cleanLine(expectedAnswer, 300);
  if (cleanExpected) {
    lines.push(`Seharusnya: ${cleanExpected}`);
  }

  lines.push(
    `Engine: ${providerName}${result.modelUsed ? ` (${result.modelUsed})` : ''} | Sumber: ${sourceLabel} | Latensi: ${latencyMs}ms`
  );

  if (result.consensusStatus || result.verificationStatus) {
    const parts: string[] = [];
    if (result.consensusStatus) parts.push(`Konsensus=${result.consensusStatus}`);
    else if (result.verificationStatus) parts.push(`Verifikasi=${result.verificationStatus}`);
    if (result.alternativeAnswer) {
      parts.push(
        `Kandidat Lain (${result.alternativeProvider || 'AI'}): ${cleanLine(result.alternativeAnswer, 200)}`
      );
    }
    if (result.previousFastAnswer) {
      parts.push(`Fast Awal: ${cleanLine(result.previousFastAnswer, 200)}`);
    }
    if (result.judgeProvider) {
      parts.push(`Juri=${result.judgeProvider}`);
    }
    lines.push(parts.join(' | '));
  }

  const extraFlags: string[] = [];
  if (result.searchEngineUsed) extraFlags.push(`Search=${result.searchEngineUsed}`);
  if (result.fallbackUsed) {
    extraFlags.push(result.fallbackFrom ? `FallbackDari=${result.fallbackFrom}` : 'Fallback=YA');
  }
  if (result.isTrapQuestion) {
    extraFlags.push(
      result.trapWarning ? `SoalJebakan=${cleanLine(result.trapWarning, 120)}` : 'SoalJebakan=YA'
    );
  }
  if (result.knowledgeGapStatus) extraFlags.push(`Gap=${result.knowledgeGapStatus}`);
  if (extraFlags.length > 0) {
    lines.push(`Detail: ${extraFlags.join(' | ')}`);
  }

  return lines.join('\n');
}

export function buildErrorChatReport(input: ErrorChatReportInput): string {
  const kindLabel =
    input.kind === 'QUOTA'
      ? 'Quota / Rate Limit Habis'
      : input.kind === 'TIMEOUT'
      ? 'Timeout / Waktu Respons Habis'
      : input.kind === 'UI_CRASH'
      ? 'Crash Tampilan Aplikasi'
      : 'Error API / Sistem';

  const lines: string[] = [
    `[LAPORAN ERROR CERDAS CERMAT AI ${APP_VERSION}]`,
    `Jenis: ${kindLabel}`,
  ];

  if (input.mode) {
    lines.push(`Mode: ${input.mode}`);
  }
  if (input.question && input.question.trim()) {
    lines.push(`Soal: ${cleanLine(input.question, 600)}`);
  }

  const metaParts: string[] = [];
  if (input.httpStatus) metaParts.push(`HTTP=${input.httpStatus}`);
  if (input.engine) metaParts.push(`Engine=${input.engine}`);
  if (input.modelUsed) metaParts.push(`Model=${input.modelUsed}`);
  if (typeof input.latencyMs === 'number' && input.latencyMs > 0) {
    metaParts.push(`Latensi=${Math.round(input.latencyMs)}ms`);
  }
  if (metaParts.length > 0) {
    lines.push(`Info Teknis: ${metaParts.join(' | ')}`);
  }

  if (input.errorMessage) {
    lines.push(`Pesan Error: ${cleanLine(input.errorMessage, 400)}`);
  }
  if (input.detail) {
    lines.push(`Detail: ${cleanLine(input.detail, 400)}`);
  }
  if (input.stack) {
    const shortStack = input.stack
      .split('\n')
      .slice(0, 5)
      .map((s) => s.trim())
      .join(' -> ');
    if (shortStack) {
      lines.push(`Stack: ${cleanLine(shortStack, 450)}`);
    }
  }

  return lines.join('\n');
}
