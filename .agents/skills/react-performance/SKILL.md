---
name: react-performance
description: React 19 and Vite performance rules for Cerdas Cermat AI. Use when adding components, optimizing rendering latency, managing client state, or auditing bundle size and request waterfalls.
---

# React 19 & Vite Performance Rules

## 1. Keep Input & Answer Latency Minimal
- Never block answer rendering on secondary fetches (error queue count, token balance, or history saves). Fire non-critical updates asynchronously after painting `#main-answer-text`.
- Avoid sequential `await` chains for independent requests; use `Promise.all()` instead.
- Prefer local deterministic checks and cached lookups before calling `/api/cerdas-cermat/*`.

## 2. Re-Render & List Discipline
- Keep **Bank Soal** virtualized with `@tanstack/react-virtual` (`measureElement` enabled) — never replace it with an unbounded `.map()`.
- Keep **ChatSidebar** history list animated via `@formkit/auto-animate` and capped smoothly (avoid mounting hundreds of heavy DOM nodes in the sidebar).
- Memoize expensive derived filtering/search (`useMemo`) when pairing `Fuse.js` with tag filters.
- Do not put rapidly changing timers (like `liveElapsedMs`) into high-level context providers that re-render the entire sidebar or Bank Soal.

## 3. Bundle & Dependency Discipline
- Never import server-only heavy libraries (`mathjs`, `express`, `dotenv`, `@google/genai`, `groq-sdk`) inside `src/`.
- Reuse already-installed utilities (`cn()`, `buttonVariants`, `lucide-react`, `motion`, `sonner`, `cmdk`, `@floating-ui/react`, `@number-flow/react`) before adding new npm packages.
- Prefer lazy loading (`React.lazy`) for rarely opened heavy views if the main client bundle grows noticeably.

## 4. Cleanup & Memory Safety
- Always clean up `window` event listeners, `AbortController` requests, timers, and PiP windows inside `useEffect` return callbacks.
- Respect `prefers-reduced-motion` (already enforced globally in `index.html`).
