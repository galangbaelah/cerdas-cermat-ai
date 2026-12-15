// Round23 (2026-12-15): UI Refit menyeluruh elegan zinc-950 — presentasi saja.
// Pure-local: hanya membaca file sumber, tanpa API berbayar.
import { readFileSync, readdirSync } from 'node:fs';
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
const compFiles = readdirSync('src/components').filter(f => f.endsWith('.tsx')).sort();
const comps = Object.fromEntries(compFiles.map(f => [f, read(`src/components/${f}`)]));
const app = read('src/App.tsx');
const ui = [index, app, ...Object.values(comps)].join('\n');
const thread = comps['ChatThread.tsx'];

function lum(hex: string) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

console.log('Versi & cache sinkron:');
check('cache server .26', ENGINE_CACHE_VERSION, '20261215.26');
check('cache client .26', CLIENT_ENGINE_CACHE_VERSION, '20261215.26');
check('package 1.4.2', JSON.parse(read('package.json')).version, '1.4.2');
check('appVersion 1.4.2', APP_VERSION_NUMBER, '1.4.2');
check('changelog v1.4.2 teratas', read('src/constants/appVersion.ts').indexOf("version: 'v1.4.2'") < read('src/constants/appVersion.ts').indexOf("version: 'v1.4.1'"), true);

console.log('Semua area komponen hadir:');
for (const f of ['PinLockScreen.tsx','DashboardHeader.tsx','ChatSidebar.tsx','ChatThread.tsx','QuestionInput.tsx','MiniSplitMode.tsx','BankSoalView.tsx','FormulaCalculatorView.tsx','ErrorReviewPanel.tsx'])
  check(`komponen ${f}`, compFiles.includes(f), true);

console.log('Token zinc menyeluruh, hex lama bersih:');
for (const t of ['--bg: #09090B','--surface: #18181B','--surface-2: #27272A','--surface-3: #3F3F46','--text-strong: #FAFAFA','--text-2: #D4D4D8','--muted-2: #A1A1AA','--accent: #10A37F','--accent-hover: #0B8A6A','--warn: #F59E0B'])
  check(`token ${t}`, index.includes(t), true);
check('hex mentah tersisa hanya di token index', (ui.replace(index, '').match(/#[0-9A-Fa-f]{6}/g) || []).length, 0);
check('tanpa gradient', /linear-gradient|radial-gradient|bg-gradient/.test(ui), false);
check('glow emerald PIN dibuang', ui.includes('rgba(16,163,127,0.22)'), false);
check('bayangan berat dilembutkan', /rgba\(0,0,0,0\.75\)|rgba\(0,0,0,0\.65\)/.test(ui), false);

console.log('Tipografi & sentuh:');
check('teks <12px hilang semua area', /text-\[(9|10|11)px\]/.test(ui), false);
check('radius md/sm disatukan ke lg', /rounded-(md|sm)\b/.test(ui), false);
check('chip preset pill 44px', thread.includes('min-h-[44px] px-4 py-2 rounded-full'), true);
check('nav sidebar 44px', comps['ChatSidebar.tsx'].includes('min-h-[44px] px-3 py-2 rounded-lg text-[13px]'), true);
check('composer fokus aksen hemat', comps['QuestionInput.tsx'].includes('focus-within:border-[var(--accent)]/50'), true);

console.log('Elegan: whitespace + hierarki halus:');
check('layar kosong lega space-y-8', thread.includes('max-w-2xl mx-auto text-center space-y-8'), true);
check('judul kosong semibold', thread.includes('text-3xl sm:text-4xl font-semibold tracking-tight'), true);
check('thread lega space-y-8', thread.includes('pt-6 pb-8 space-y-8'), true);
check('kartu contoh border tipis', thread.includes('bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-white/[0.06]'), true);
check('PIN kartu rounded-3xl border tipis', comps['PinLockScreen.tsx'].includes('rounded-3xl bg-[var(--surface)] border border-white/[0.07]'), true);

console.log('Kontras zinc-950 >= 4.5:');
for (const [n, c] of [['text','#ECECEC'],['text-strong','#FAFAFA'],['text-2','#D4D4D8'],['muted','#8E8E8E'],['muted-2','#A1A1AA'],['emerald','#10A37F'],['amber','#F59E0B']] as const)
  check(`kontras ${n}`, contrast(c, '#09090B') >= 4.5, true);
check('muted di surface', contrast('#8E8E8E', '#18181B') >= 4.5, true);

console.log('Preserve-list:');
check('main-answer-text tetap', thread.includes('main-answer-text'), true);
check('engine-badge tetap', thread.includes('engine-badge'), true);
check('aria-live tetap', thread.includes("aria-live={isLatest ? 'polite' : undefined}"), true);
check('kartu jawaban besar tetap', thread.includes('text-[34px] sm:text-5xl'), true);
check('ID composer tetap', comps['QuestionInput.tsx'].includes('question-textarea') || app.includes('question-textarea'), true);
check('sidebar/riwayat/saldo tetap', /Riwayat|Saldo/.test(comps['ChatSidebar.tsx']), true);
check('mode mini tetap', comps['MiniSplitMode.tsx'].length > 1000, true);

console.log(`\nRound23: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
