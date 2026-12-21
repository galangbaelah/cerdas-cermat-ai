---
name: visual-mobile-qa
description: Viewport, mobile PWA, touch-target, clipping, and visual QA verification checklist (390px mobile, 768px tablet, 1280px/1440px desktop, plus Mode Mini / PiP) for Cerdas Cermat AI. Use after any UI redesign, layout tweak, modal/popover change, or before release.
---

# Visual & Mobile QA Skill (My Sugarbloom Arena)

Use this skill to verify real rendered layouts and interactive ergonomics across phone, tablet, desktop, and Discord Mode Mini — not just static source scans.

## 1. Viewport Matrix (Check Every Changed Surface)
| Profile | Viewport | What Must Hold |
| --- | --- | --- |
| Mobile phone | `390 x 844` | Zero horizontal overflow (`scrollWidth <= innerWidth`), single-line header without clipping, primary actions `min-h-[44px]`, sticky/fixed UI height `<= 15%` of viewport, safe-area padding (`env(safe-area-inset-bottom)`) honored |
| Small narrow | `320 x 640` | PIN card, Bank Soal filters, Command Palette, and Mode Mini header remain usable with zero unreachable or overlapping controls |
| Tablet | `768 x 1024` | Two-column splits (`FormulaCalculatorView`) stack or fit cleanly without cramped inputs |
| Desktop | `1280 x 800` & `1440 x 900` | Full workspace balance, sidebar collapse transition smooth, floating dropdowns (`@floating-ui/react`) never clip off-screen |
| Zoom 200% | `1280 x 800` @ 200% | Text wraps cleanly; no truncated critical answers without a way to read full text |

## 2. Surface-by-Surface Interactive Checks
- **PIN Lock Screen (`PinLockScreen.tsx`)**:
  - Logo `/images/my-sugarbloom.png` renders crisp and square (`object-contain`).
  - Show/hide PIN toggle hit target `>= 44x44px` and toggles input type cleanly.
  - Focus ring visible (`focus-visible:ring-[var(--accent)]`) on input, toggle, and submit.
  - Error / cooldown banner wraps cleanly on `390px`.
- **Arena & Header (`DashboardHeader.tsx`, `ChatThread.tsx`, `QuestionInput.tsx`)**:
  - Mode dropdown opens via `FloatingPortal` and stays within viewport bounds on `390px` and `1280px`.
  - `#main-answer-text` keeps `aria-live="polite"`, readable contrast, and wraps long answers cleanly.
  - Composer toolbar buttons fit without overflowing; `Ctrl+K` Command Palette traps focus cleanly and closes on `Escape`.
- **Bank Soal (`BankSoalView.tsx`)**:
  - Sub-tabs, filter chips, search box, and row action buttons (`min-h-[40px]`–`44px`) remain tappable on touch screens.
  - Virtualized list scrolls smoothly with zero overlapping row heights (check multiline questions & long explanations).
- **Kalkulator Rumus & Panel Error (`FormulaCalculatorView.tsx`, `ErrorReviewPanel.tsx`)**:
  - Category tabs wrap evenly; result card stays visible without horizontal scroll.
  - Error review modal fits `90vh` with scrollable body and accessible close button.
- **Mode Mini / Pop-out Discord (`MiniSplitMode.tsx`)**:
  - Floating panel stays within viewport (`w-[min(410px,calc(100vw-24px))]`) and drags smoothly without getting lost off-screen.
  - Collapsed strip shows truncated question/answer + accessible `Tempel` button.
  - Split-screen and PiP variants hide irrelevant controls cleanly.
- **PWA & Offline States**:
  - Manifest icons (`/pwa-192x192.png`, `/pwa-512x512.png`, `/pwa-maskable-512x512.png`, `/apple-touch-icon.png`) load with HTTP 200.
  - `OfflineIndicator` appears clearly without obscuring primary CTA when `navigator.onLine === false`.
  - `prefers-reduced-motion: reduce` disables jarring animations/transitions.

## 3. External Playwright Smoke Script Pattern
When Playwright is available outside the runtime container, verify programmatically:
```ts
for (const [w, h] of [[390, 844], [320, 640], [1280, 800], [1440, 900]]) {
  await page.setViewportSize({ width: w, height: h });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  if (overflow > 1) throw new Error(`Horizontal overflow ${overflow}px at ${w}x${h}`);
}
```
Also assert:
1. Zero console errors or uncaught page errors (ignoring disabled-HMR WebSocket noise in preview).
2. All visible icon-only `<button>` elements have non-empty `aria-label` or `title`.
3. `computedStyle(btn)` height `>= 40` (`>= 44` for primary mobile actions).

## 4. Reporting Rule
- Distinguish **source-verified** checks (CSS/JSX classes, declared widths, token presence) from **runtime-verified** checks (actual browser screenshots / Playwright runs). Never claim a viewport was visually rendered if you only read source code.
