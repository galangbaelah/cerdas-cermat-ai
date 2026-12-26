// Round21 (2026-12-15): UI tahap B (P1 audit 5 skill) — presentasi saja.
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
const index = read('index.html');
const thread = read('src/components/ChatThread.tsx');
const header = read('src/components/DashboardHeader.tsx');
const pin = read('src/components/PinLockScreen.tsx');
const app = read('src/App.tsx');

console.log('Versi & cache sinkron:');
check("format ENGINE_CACHE_VERSION valid", /^\d{8}\.\d+$/.test(ENGINE_CACHE_VERSION), true);
check("CLIENT == ENGINE cache version", CLIENT_ENGINE_CACHE_VERSION, ENGINE_CACHE_VERSION);
check("format package.json version semver", /^\d+\.\d+\.\d+$/.test(JSON.parse(readFileSync("package.json", "utf8")).version), true);
check("format APP_VERSION_NUMBER semver", /^\d+\.\d+\.\d+$/.test(APP_VERSION_NUMBER), true);
check('changelog v1.4.3 ada', read('src/constants/appVersion.ts').includes("version: 'v1.4.3'"), true);

console.log('P1-1 token warna semantik (My Sugarbloom):');
for (const t of ['--bg: #0D1015','--surface: #141921','--text: #E6ECF5','--muted: #A3B1C6','--accent: #F0B429','--accent-text: #F7C948','--gold: #F0B429','--warn:','--danger:'])
  check(`token ${t.split(':')[0]}`, index.includes(t), true);
check('accent dipakai komponen', thread.includes('var(--accent)'), true);
check('muted dipakai metadata', thread.includes('text-xs font-mono tabular-nums text-[var(--muted-2)]'), true);
check('hex accent mentah hilang dari komponen', [thread,header,pin,app].some(s=>s.includes('#10A37F') || s.includes('#EC4899')), false);
check('abu drift #E8E8E8/#9A9A9A hilang', [thread,header,pin,app].some(s=>s.includes('#E8E8E8')||s.includes('#9A9A9A')), false);
check('bayangan cyan PIN hilang', pin.includes('0,213,242'), false);
check('glow emerald PIN dibuang', pin.includes('rgba(16,163,127,0.22)'), false);

console.log('P1-2 reduced motion:');
check('media prefers-reduced-motion', index.includes('@media (prefers-reduced-motion: reduce)'), true);

console.log('P1-3 streaming stabil + safe-area:');
check('streaming ukuran final answer-hero-text', thread.includes('id="streaming-live-answer"') && thread.includes('answer-hero-text'), true);
check('streaming pakai answer-hero-text', thread.includes('streaming-caret'), true);
check('safe-area composer', read('src/components/QuestionInput.tsx').includes('safe-area-inset-bottom'), true);

console.log('P1-4 aria state + font:');
check('aria-expanded dropdown mode', header.includes('aria-expanded={modeOpen}'), true);
check('aria-haspopup popover mode', header.includes('aria-haspopup="dialog"'), true);
check('aria-pressed chip preset', thread.includes('aria-pressed={isActive}'), true);
check('aria-pressed mode mini di drawer', read('src/components/ChatSidebar.tsx').includes('aria-pressed={!!miniMode}'), true);
check('font mono dipangkas 400;600', index.includes('JetBrains+Mono:wght@400;600'), true);

console.log('ID benchmark tetap:');
check('main-answer-text tetap', thread.includes('main-answer-text'), true);
check('engine-badge tetap', thread.includes('engine-badge'), true);

console.log(`\nRound21: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
