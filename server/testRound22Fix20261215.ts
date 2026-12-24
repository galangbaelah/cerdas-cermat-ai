// Round22 (2026-12-15): UI Refit slice tema zinc-950 + P1 — presentasi saja.
// Pure-local: hanya membaca file sumber, tanpa API berbayar.
import { readFileSync } from 'node:fs';
import { ENGINE_CACHE_VERSION } from './learnedCache';
import { CLIENT_ENGINE_CACHE_VERSION } from '../src/utils/instantCacheVersion';
import { APP_VERSION_NUMBER } from '../src/constants/appVersion';

let pass = 0; let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const read = (p: string) => readFileSync(p, 'utf8');
const index = read('index.html');
const thread = read('src/components/ChatThread.tsx');
const header = read('src/components/DashboardHeader.tsx');
const pin = read('src/components/PinLockScreen.tsx');
const app = read('src/App.tsx');
const ui = [index, thread, header, pin, app].join('\n');

function lum(hex: string) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

console.log('Versi & cache sinkron:');
check('cache server .27', ENGINE_CACHE_VERSION, '20261215.45');
check('cache client .27', CLIENT_ENGINE_CACHE_VERSION, '20261215.45');
check('package 1.4.3', JSON.parse(read('package.json')).version, '1.4.21');
check('appVersion 1.4.3', APP_VERSION_NUMBER, '1.4.21');
check('changelog v1.4.3', read('src/constants/appVersion.ts').includes("version: 'v1.4.3'"), true);

console.log('Tema My Sugarbloom (cocoa-plum + pink/gold):');
check('--bg cocoa-plum', index.includes('--bg: #110B14'), true);
check('theme-color cocoa-plum', index.includes('theme-color" content="#110B14"'), true);
check('--surface', index.includes('--surface: #18101C'), true);
check('--surface-2', index.includes('--surface-2: #221727'), true);
check('--border', index.includes('--border: #3A2942'), true);
check('latar lama #0C100F hilang', ui.includes('#0C100F'), false);
check('permukaan lama #212121/#2A2A2A/#343434 hilang', ['#212121', '#2A2A2A', '#343434'].some(h => ui.includes(h)), false);
check('pink accent tetap', index.includes('--accent: #EC4899'), true);
check('gold warn tetap', index.includes('--gold: #F5B841') && index.includes('--warn: #F5B841'), true);
check('amber dipakai peringatan lama', thread.includes('amber-500'), true);
check('tanpa gradient/glow baru di index', /linear-gradient|radial-gradient/.test(index), false);

console.log('Kontras di #110B14 >= 4.5:');
check('teks #F4EAEF', contrast('#F4EAEF', '#110B14') >= 4.5, true);
check('muted #AB93A4', contrast('#AB93A4', '#110B14') >= 4.5, true);
check('muted di surface #18101C', contrast('#AB93A4', '#18101C') >= 4.5, true);
check('accent-text #F472B6', contrast('#F472B6', '#110B14') >= 4.5, true);
check('gold #F5B841', contrast('#F5B841', '#110B14') >= 4.5, true);

console.log('P1 teks kecil + target sentuh sekunder:');
check('text-[10px] hilang dari UI diaudit', ui.includes('text-[10px]'), false);
check('text-[11px] hilang dari UI diaudit', ui.includes('text-[11px]'), false);
check('hint dropdown 12px', header.includes('text-xs text-[var(--muted)] font-normal truncate'), true);
check('footer PIN 12px', pin.includes('font-mono text-xs'), true);
check('tombol sekunder min-h 44px', (thread.match(/min-h-\[44px\]/g) || []).length >= 10, true);
check('tombol sekunder App 44px', app.includes('min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-2)]'), true);

console.log('Preserve-list:');
check('main-answer-text tetap', thread.includes('main-answer-text'), true);
check('engine-badge tetap', thread.includes('engine-badge'), true);
check('aria-live tetap', thread.includes("aria-live={isLatest ? 'polite' : undefined}"), true);
check('kartu jawaban besar tetap', thread.includes('text-[32px] sm:text-5xl'), true);

console.log(`\nRound22: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
