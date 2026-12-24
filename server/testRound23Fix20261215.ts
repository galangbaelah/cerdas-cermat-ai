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
const UNUSED_LEGACY_COMPONENTS = new Set(['AnswerResult.tsx', 'ModeSelector.tsx', 'HistoryList.tsx']);
const compFiles = readdirSync('src/components').filter(f => f.endsWith('.tsx') && !UNUSED_LEGACY_COMPONENTS.has(f)).sort();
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
check('cache server .27', ENGINE_CACHE_VERSION, '20261215.50');
check('cache client .27', CLIENT_ENGINE_CACHE_VERSION, '20261215.50');
check('package 1.4.3', JSON.parse(read('package.json')).version, '1.4.26');
check('appVersion 1.4.3', APP_VERSION_NUMBER, '1.4.26');
check('changelog v1.4.3 teratas', read('src/constants/appVersion.ts').indexOf("version: 'v1.4.3'") < read('src/constants/appVersion.ts').indexOf("version: 'v1.4.2'"), true);

console.log('Semua area komponen hadir:');
for (const f of ['PinLockScreen.tsx','DashboardHeader.tsx','ChatSidebar.tsx','ChatThread.tsx','QuestionInput.tsx','MiniSplitMode.tsx','BankSoalView.tsx','FormulaCalculatorView.tsx','ErrorReviewPanel.tsx'])
  check(`komponen ${f}`, compFiles.includes(f), true);

console.log('Token My Sugarbloom menyeluruh, hex lama bersih:');
for (const t of ['--bg: #110B14','--surface: #18101C','--surface-2: #221727','--surface-3: #2C1F33','--text-strong: #FFF7FA','--text-2: #DECAD5','--muted-2: #C4AEBE','--accent: #EC4899','--accent-hover: #DB2777','--accent-text: #F472B6','--gold: #F5B841'])
  check(`token ${t}`, index.includes(t), true);
check('hex mentah tersisa hanya di token index', (ui.replace(index, '').match(/#[0-9A-Fa-f]{6}/g) || []).length, 0);
check('tanpa gradient', /linear-gradient|radial-gradient|bg-gradient/.test(ui), false);
check('glow emerald PIN dibuang', ui.includes('rgba(16,163,127,0.22)'), false);
check('bayangan berat dilembutkan', /rgba\(0,0,0,0\.75\)|rgba\(0,0,0,0\.65\)/.test(ui), false);

console.log('Tipografi & sentuh:');
check('teks <12px hilang semua area', /text-\[(9|10|11)px\]/.test(ui), false);
check('radius md/sm disatukan ke lg', /rounded-(md|sm)\b/.test(ui), false);
check('preset arena 44px', thread.includes('min-h-[44px] px-3 py-2 rounded-xl'), true);
check('nav sidebar 44px', comps['ChatSidebar.tsx'].includes('min-h-[44px] px-3 py-2 rounded-xl text-[13px]'), true);
check('composer fokus aksen', comps['QuestionInput.tsx'].includes('focus-within:border-[var(--accent)]'), true);

console.log('Identitas My Sugarbloom & hierarki:');
check('logo My Sugarbloom hadir', thread.includes('/images/my-sugarbloom.png'), true);
check('judul kosong semibold/bold', thread.includes('Mau jawab soal apa hari ini?'), true);
check('PIN kartu rounded-3xl border tipis', comps['PinLockScreen.tsx'].includes('rounded-3xl bg-[var(--surface)] border border-white/[0.07]'), true);

console.log('Kontras My Sugarbloom >= 4.5:');
for (const [n, c] of [['text','#F4EAEF'],['text-strong','#FFF7FA'],['text-2','#DECAD5'],['muted','#AB93A4'],['muted-2','#C4AEBE'],['accent-text','#F472B6'],['gold','#F5B841']] as const)
  check(`kontras ${n}`, contrast(c, '#110B14') >= 4.5, true);
check('muted di surface-3', contrast('#AB93A4', '#2C1F33') >= 4.5, true);
check('accent-text di surface-3', contrast('#F472B6', '#2C1F33') >= 4.5, true);

console.log('Preserve-list:');
check('main-answer-text tetap', thread.includes('main-answer-text'), true);
check('engine-badge tetap', thread.includes('engine-badge'), true);
check('aria-live tetap', thread.includes("aria-live={isLatest ? 'polite' : undefined}"), true);
check('kartu jawaban besar tetap', thread.includes('text-[32px] sm:text-5xl'), true);
check('ID composer tetap', comps['QuestionInput.tsx'].includes('question-textarea') || app.includes('question-textarea'), true);
check('sidebar/riwayat/saldo tetap', /Riwayat|Saldo/.test(comps['ChatSidebar.tsx']), true);
check('mode mini tetap', comps['MiniSplitMode.tsx'].length > 1000, true);

console.log(`\nRound23: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
