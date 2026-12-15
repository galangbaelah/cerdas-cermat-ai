// Round21 (2026-12-15): UI tahap B (P1 audit 5 skill) — presentasi saja.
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

console.log('Versi & cache sinkron:');
check('cache server .25', ENGINE_CACHE_VERSION, '20261215.26');
check('cache client .25', CLIENT_ENGINE_CACHE_VERSION, '20261215.26');
check('package 1.4.2', JSON.parse(read('package.json')).version, '1.4.2');
check('appVersion 1.4.2', APP_VERSION_NUMBER, '1.4.2');
check('changelog v1.4.2 teratas', read('src/constants/appVersion.ts').includes("version: 'v1.4.2'"), true);

console.log('P1-1 token warna semantik:');
for (const t of ['--bg: #09090B','--surface: #18181B','--text: #ECECEC','--muted: #8E8E8E','--accent: #10A37F','--warn:','--danger:'])
  check(`token ${t.split(':')[0]}`, index.includes(t), true);
check('accent dipakai komponen', thread.includes('var(--accent)'), true);
check('muted dipakai metadata', thread.includes('text-[12px] font-mono tabular-nums text-[var(--muted)]'), true);
check('hex accent mentah hilang dari komponen', [thread,header,pin,app].some(s=>s.includes('#10A37F')), false);
check('abu drift #E8E8E8/#9A9A9A hilang', [thread,header,pin,app].some(s=>s.includes('#E8E8E8')||s.includes('#9A9A9A')), false);
check('bayangan cyan PIN hilang', pin.includes('0,213,242'), false);
check('glow PIN dibuang (round23 elegan)', pin.includes('rgba(16,163,127,0.22)'), false);

console.log('P1-2 reduced motion:');
check('media prefers-reduced-motion', index.includes('@media (prefers-reduced-motion: reduce)'), true);

console.log('P1-3 streaming stabil + safe-area:');
check('streaming ukuran final 34px/5xl', thread.includes('id="streaming-live-answer"') && thread.includes('text-[34px] sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[var(--text)]'), true);
check('streaming lama 2xl/4xl hilang', thread.includes('text-2xl sm:text-4xl'), false);
check('safe-area composer', app.includes('pb-[env(safe-area-inset-bottom)]'), true);

console.log('P1-4 aria state + font:');
check('aria-expanded dropdown mode', header.includes('aria-expanded={modeOpen}'), true);
check('aria-haspopup dropdown mode', header.includes('aria-haspopup="menu"'), true);
check('aria-pressed chip preset', thread.includes('aria-pressed={isActive}'), true);
check('aria-pressed mode mini', header.includes('aria-pressed={!!miniMode}'), true);
check('font mono dipangkas 400;600', index.includes('JetBrains+Mono:wght@400;600'), true);

console.log('ID benchmark tetap:');
check('main-answer-text tetap', thread.includes('main-answer-text'), true);
check('engine-badge tetap', thread.includes('engine-badge'), true);

console.log(`\nRound21: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
