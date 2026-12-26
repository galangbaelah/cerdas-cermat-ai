// Round20 (2026-12-15): UI tahap A (P0 audit 5 skill) — aksesibilitas.
// Pure-local: hanya membaca file sumber, tanpa API berbayar.
import { readFileSync } from 'node:fs';
import { ENGINE_CACHE_VERSION } from '../server/learnedCache';
import { CLIENT_ENGINE_CACHE_VERSION } from '../src/utils/instantCacheVersion';
import { APP_VERSION_NUMBER } from '../src/constants/appVersion';

let pass = 0; let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const read = (p: string) => readFileSync(p, 'utf8');
// Kontras WCAG relatif
function lum(hex: string) {
  const c = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)
    .map(v => v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4));
  return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2];
}
const contrast = (a: string, b: string) => (Math.max(lum(a),lum(b))+0.05)/(Math.min(lum(a),lum(b))+0.05);

console.log('Versi & cache sinkron:');
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);

const thread = read('src/components/ChatThread.tsx');
const header = read('src/components/DashboardHeader.tsx');
const pin = read('src/components/PinLockScreen.tsx');
const index = read('index.html');

console.log('P0-1 metadata terbaca:');
check('metadata 12px font-mono tabular-nums', thread.includes('text-xs font-mono tabular-nums'), true);
check('metadata lama 10px hilang', thread.includes('text-[10px] font-mono'), false);
check('kontras --muted #AB93A4 di #110B14 >= 4.5', contrast('#AB93A4','#110B14') >= 4.5, true);

console.log('P0-2 aria-live + fokus terlihat:');
check('aria-live polite jawaban terbaru', thread.includes('aria-live="polite"'), true);
check('aria-atomic jawaban terbaru', thread.includes('aria-atomic'), true);
check('focus-visible global 4 tema', index.includes(':focus-visible:not(#question-textarea)') && index.includes('--accent: #F0B429'), true);
check('tak ada focus:outline-none tanpa ring (thread+pin)',
  !thread.includes('focus:outline-none') && !pin.includes('focus:outline-none'), true);
check('ring fokus input PIN + global focus-visible', index.includes(':focus-visible:not(#question-textarea)') && pin.includes('focus-visible:ring-[var(--accent)]'), true);

console.log('P0-3 target sentuh + opacity sentuh:');
check('aksi jawaban min 44px', (thread.match(/min-h-\[44px\] min-w-\[44px\]/g) || []).length >= 7, true);
check('ikon header min 44px', (header.match(/min-h-\[44px\]/g) || []).length >= 5, true);
check('opacity penuh hover:none', index.includes('@media (hover: none)') && index.includes('.answer-action-row'), true);
check('baris aksi ber-class answer-action-row', thread.includes('answer-action-row'), true);

console.log('ID benchmark & fungsi tetap:');
check('id jawaban/engine tetap', thread.includes('main-answer-text') && thread.includes('engine-badge'), true);
check('tombol aksi tetap', ['btn-copy-answer','btn-speak-answer','btn-report-wrong-answer','btn-copy-chat-report'].every(id => thread.includes(id)), true);
check('panggung jawaban besar tetap', thread.includes('answer-hero-text'), true);

console.log(`\nRound20: ${pass} PASS, ${fail} FAIL`);
if (fail > 0) process.exit(1);
