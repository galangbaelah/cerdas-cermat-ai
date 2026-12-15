// Round19 (2026-12-15): rombak UI minimalis fokus jawaban + versi.
// Pure-local: hanya membaca file sumber, tanpa API berbayar.
import { readFileSync } from 'node:fs';
import { ENGINE_CACHE_VERSION } from './learnedCache';
import { CLIENT_ENGINE_CACHE_VERSION } from '../src/utils/instantCacheVersion';
import { APP_VERSION_NUMBER } from '../src/constants/appVersion';

let pass = 0;
let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  if (actual === expected) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}: dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`); }
}
const read = (p: string) => readFileSync(p, 'utf8');

console.log('Versi & cache sinkron:');
check('cache server .22', ENGINE_CACHE_VERSION, '20261215.24');
check('cache client .22', CLIENT_ENGINE_CACHE_VERSION, '20261215.24');
check('package 1.4.0', JSON.parse(read('package.json')).version, '1.4.0');
check('appVersion 1.4.0', APP_VERSION_NUMBER, '1.4.0');
check('changelog v1.4.0 teratas', read('src/constants/appVersion.ts').includes("version: 'v1.4.0'"), true);

console.log('UI fokus jawaban:');
const thread = read('src/components/ChatThread.tsx');
check('jawaban terbaru kartu besar', thread.includes('border-l-4 border-l-[var(--accent)]') && thread.includes('sm:text-5xl'), true);
check('jawaban lama lebih kecil', thread.includes('text-xl sm:text-2xl font-bold'), true);
check('metadata terbaca 12px (round20 P0)', thread.includes('text-[12px] font-mono tabular-nums text-[var(--muted)]'), true);
check('aksi sekunder tenang', thread.includes('opacity-55 hover:opacity-100'), true);
check('gelembung soal ringkas', thread.includes('rounded-br-md bg-white/[0.05]'), true);
check('id jawaban utama tetap', thread.includes("'main-answer-text'"), true);
check('id engine badge tetap', thread.includes("'engine-badge'"), true);
check('tombol aksi tetap ada', ['btn-copy-answer', 'btn-speak-answer', 'btn-report-wrong-answer', 'btn-copy-chat-report'].every((id) => thread.includes(id)), true);

console.log('Header, App, PIN, index:');
const header = read('src/components/DashboardHeader.tsx');
check('header ramping h-12', header.includes('h-12 border-b'), true);
check('pemilih mode pill tetap', header.includes('btn-mode-selector') && header.includes('rounded-full border'), true);
check('mode LOKAL KETAT tetap', header.includes('LOKAL KETAT'), true);
const app = read('src/App.tsx');
check('layout 100dvh mobile', app.includes('h-[100dvh] bg-[var(--bg)]'), true);
check('sidebar tetap bisa dilipat (toggle handler)', app.includes('onToggleSidebar'), true);
check('toggle Adu/Verify diteruskan tetap', app.includes('duelMode={duelMode}') && app.includes('autoVerifyDeepSeek={autoVerifyDeepSeek}'), true);
const pin = read('src/components/PinLockScreen.tsx');
check('PIN aksen emerald, tanpa cyan lama', pin.includes('var(--accent)') && !pin.includes('#00D5F2'), true);
const index = read('index.html');
check('theme-color + viewport-fit', index.includes('theme-color') && index.includes('viewport-fit=cover'), true);

console.log(`\nRound19: ${pass} PASS, ${fail} FAIL`);
if (fail > 0) process.exit(1);
