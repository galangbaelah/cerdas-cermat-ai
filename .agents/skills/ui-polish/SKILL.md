---
name: ui-polish
description: Anti-slop UI design, accessibility, typography, and mobile polish rules for Cerdas Cermat AI (My Sugarbloom Arena). Use whenever building, auditing, or restyling frontend components.
---

# UI Polish & Anti-Slop Checklist (Panggung Tengah Plus)

## 1. Visual Restraint & Brand Fidelity
- Use CSS custom properties exclusively (`--bg`, `--surface`, `--surface-2`, `--surface-3`, `--border`, `--text`, `--text-strong`, `--text-2`, `--muted`, `--muted-2`, `--accent`, `--accent-hover`, `--accent-text`, `--gold`, `--warn`, `--danger`). Never introduce stray raw hex colors in components outside `index.html` tokens and `BrandMark.tsx` swatches.
- Forbidden AI-slop clichés in active UI: `Sparkles` icons, `uppercase tracking-wider` micro-labels, decorative dots next to static headings, `backdrop-blur` noise on solid surfaces, and heavy arbitrary glowing shadows.
- Unify small border radii to `rounded-lg` (never `rounded-md` or `rounded-sm`). Keep card elevation flat with crisp hairline borders; reserve `shadow-lg shadow-black/30`–`40` strictly for floating popovers, command palette, and modals.

## 2. Typography & Readability
- Fonts: `Plus Jakarta Sans` for UI copy and `JetBrains Mono` (`tabular-nums`) for latency, counts, categories, and versions.
- Minimum readable font size is `12px` (`text-xs`). Never use `text-[9px]`, `text-[10px]`, or `text-[11px]`.
- Keep `text-wrap: balance` on headings (`h1`–`h3`) and maintain WCAG contrast `>= 4.5:1` for text against dark plum surfaces.

## 3. Interaction & Accessibility States
- Minimum touch target: `min-h-[44px]` for primary actions, header triggers, sidebar nav, and mobile controls.
- Use `@floating-ui/react` (`flip`, `shift`, `FloatingPortal`) for header/edge dropdowns so menus never clip off-screen.
- Keep `cmdk` (`Ctrl+K`) synced whenever adding a new tab, mode, or top-level action.
- Show crisp `sonner` toasts for quick confirmations (copy, import, save correction) — never use `window.alert` or `window.confirm`.
- Always provide keyboard focus rings (`:focus-visible`), `Escape` close handlers on dialogs/popovers, `aria-live="polite"` on `#main-answer-text`, and explicit `aria-expanded` / `aria-pressed` states.

## 4. Layout & Mobile Readiness
- Test both mobile (`~390px`) and desktop (`>= 1280px`) viewports using `100dvh` and safe-area padding (`env(safe-area-inset-bottom)`).
- Keep the Mode Mini / floating / PiP layouts uncluttered and draggable without clipping header buttons.
