---
name: cerdas-cermat-ai
description: Project-specific engineering, UI design, security, routing, and verification rules for Cerdas Cermat AI (My Sugarbloom Arena). Always follow before modifying frontend components, backend solvers, routing, caching, or version numbers.
---

# Cerdas Cermat AI — Project Skill & Guardrails

## 1. Non-Negotiable Brand & UI Invariants (Panggung Tengah Plus)
- Preserve exact 4-theme OKLCH CSS color tokens in `index.html` (`obsidian` default, `kertas` light alternative, plus `arang` & `grafit` definitions):
  - Obsidian (`:root`, `[data-theme="obsidian"]`): `--bg: #0D1015`, `--surface: #141921`, `--surface-2: #1C222D`, `--surface-3: #252D3B`
  - `--border: #333E50`, `--border-strong: #627490`
  - `--text: #E6ECF5`, `--text-strong: #F8FAFC`, `--text-2: #CBD5E1`, `--muted: #A3B1C6`, `--muted-2: #B8C4D6`
  - `--accent: #F0B429`, `--accent-hover: #F7C948`, `--accent-text: #F7C948`, `--gold: #F0B429`, `--warn: #FCD34D`, `--danger: #FDA4AF`
- Preserve `BrandMark` / `BrandLockup` Opsi 03 (`src/components/BrandMark.tsx`), keep legacy `/public/images/my-sugarbloom.png` asset file on disk, and preserve fonts (`Plus Jakarta Sans`, `JetBrains Mono`).
- Keep **anti-slop UI discipline**:
  - No `Sparkles` icons, no `uppercase tracking-wider` micro-labels, no decorative dots next to static headings, no unnecessary `backdrop-blur` or heavy arbitrary shadows.
  - No `text-[9px]`, `text-[10px]`, or `text-[11px]` — minimum readable text size is `12px` (`text-xs`).
  - No `rounded-md` or `rounded-sm` in active components — unify small radii to `rounded-lg`.
  - Keep `min-h-[44px]` touch targets on primary/header/sidebar actions and maintain WCAG contrast `>= 4.5:1`.
  - Keep `PinLockScreen.tsx` card class containing `bg-[var(--surface)] border border-[var(--border)]` (checked by Round 23 tests).
- Keep all benchmark & test DOM IDs untouched:
  - `main-answer-text`, `engine-badge`, `question-textarea`, `btn-mode-selector`, `btn-copy-answer`, `btn-app-version`, `btn-lock-app`, `btn-refresh-balance`, `btn-toggle-balance-details`, `header-avg-latency`, `brand-logo-mysugarbloom`.

## 2. Routing, Solver & Cache Rules
- **Do NOT change DeepSeek V4 Flash priority in `AUTO` mode** unless explicitly requested. Keep `reasoning_effort: 'none'` for BangunWeb DeepSeek calls.
- **Temporal & freshness safety**: Never persist freshness queries, dated officeholders, or `"Belum ada"` answers into `server/learnedCache.ts` or browser instant cache.
- **Local math safety**: Deterministic solvers run first; `server/safeMathEval.ts` (`mathjs` sandbox) runs only as a strict fallback for pure arithmetic expressions and explicit unit conversions (never `eval`, disables dynamic functions, blocks extreme powers/factorials and plain prose/years).
- **Custom knowledge fuzzy safety**: `src/utils/customKnowledgeStore.ts` uses exact match -> Jaccard overlap -> guarded `fuse.js` + normalized Levenshtein confirmation. Always preserve negation parity and numeric-token parity so `"bukan X"` or `"presiden ke 6"` never match `"X"` or `"presiden ke 7"`.
- **Version & cache synchronization**: Only bump versions/cache when explicitly requested, and always update all four together:
  - `package.json` (`version`)
  - `src/constants/appVersion.ts` (`APP_VERSION_NUMBER`, `APP_CHANGELOG`)
  - `server/learnedCache.ts` (`ENGINE_CACHE_VERSION`)
  - `src/utils/instantCacheVersion.ts` (`CLIENT_ENGINE_CACHE_VERSION`)

## 3. Security & Backend Rules
- Keep all API keys and secrets strictly server-side (`process.env`). Never expose secrets to client code or `VITE_*`.
- Keep server-side PIN authentication and rate limiting active (`server/pinAuth.ts`, `server/requestGuards.ts`).
- Validate new/changed API payloads with Zod schemas in `server/validationSchemas.ts`.
- Keep `/api/` excluded from PWA service worker navigation fallback (`navigateFallbackDenylist: [/^\/api\//]` in `vite.config.ts`).

## 4. Installed Stack (Reuse Before Adding Dependencies)
- **Backend / Logic**: `mathjs` (`server/safeMathEval.ts`), `zod` (`server/validationSchemas.ts`), `fuse.js` (`src/utils/customKnowledgeStore.ts`, `src/components/BankSoalView.tsx`).
- **UI & UX**: `cmdk` (`src/components/CommandPalette.tsx`, `Ctrl+K`), `@floating-ui/react` (`DashboardHeader.tsx` dropdown), `@formkit/auto-animate` (`ChatSidebar.tsx` history), `@tanstack/react-virtual` (`BankSoalView.tsx` list), `@number-flow/react` (`DashboardHeader.tsx` latency), `sonner` (toasts), `clsx` + `tailwind-merge` (`src/utils/cn.ts`), `class-variance-authority` (`src/components/ui/buttonVariants.ts`), `motion`, `lucide-react`.
- **PWA**: `vite-plugin-pwa`, `usePWAInstall`, `PWAInstallButton`, `OfflineIndicator`, icons generated from `/public/images/my-sugarbloom.png`.
- **Eval**: `evals/promptfooconfig.yaml` (run externally via `npx promptfoo eval -c evals/promptfooconfig.yaml`).
- Do **not** pull heavy UI kits (MUI/Ant/Chakra), legacy `next-pwa`, or Playwright browser binaries into runtime dependencies.

## 5. Mandatory Verification Before Reporting Done
1. `npm run test:local-all` — all registered local, solver, security, and UI regression suites must pass (exit 0).
2. `npm run lint` (`tsc --noEmit`) — zero TypeScript errors.
3. `npm run build` — production Vite + esbuild server bundle succeeds cleanly.
4. For browser-visible changes, verify in preview/Dev server and check both desktop and mobile viewports.
