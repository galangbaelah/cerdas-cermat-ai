---
name: security-audit
description: Backend, API, authentication, sandbox, and LLM security checklist (OWASP + OWASP LLM Top 10) for Cerdas Cermat AI. Use when adding or reviewing API routes, auth, file/image handling, web search, or dependencies.
---

# Security Audit & Hardening Skill

## 1. Secrets & Auth Boundaries
- All API keys (`BANGUNWEB_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `TAVILY_API_KEY`, `APP_ACCESS_PIN`) stay strictly server-side in `process.env`. Never place secrets in `src/`, `VITE_*`, or logs.
- Every AI, error-queue, and balance endpoint stays protected by `requirePinAuth` and rate limiting (`server/pinAuth.ts`, `server/requestGuards.ts`).
- Keep `TRUST_PROXY` opt-in so callers cannot spoof `x-forwarded-for` to bypass PIN lockout.
- Never allow wildcard CORS (`*`) on authenticated endpoints.

## 2. Input Validation & Safe Execution
- Validate all new or modified `POST`/`PUT`/`DELETE` payloads with `zod` schemas in `server/validationSchemas.ts` (strict types, bounded string lengths, clean 400 responses without leaking stack traces).
- Keep `server/safeMathEval.ts` (`mathjs`) strictly sandboxed: capture `evaluate` before overriding unsafe dynamic functions, keep character allowlist, block chained powers / extreme exponents / factorials, and never use `eval()` or `new Function()`.
- Keep image upload checks strict (MIME allowlist: JPEG/PNG/WebP/GIF, base64 validation, bounded payload sizes).

## 3. XSS, Path & Network Safety
- Render untrusted question/answer/web-search text via safe React bindings — never use `dangerouslySetInnerHTML`, `innerHTML`, or unvalidated `javascript:`/`data:` URLs.
- Resolve any filesystem writes inside an explicit base directory with `path.resolve` + trailing `path.sep` boundary checks.
- Keep `/api/` excluded from PWA service worker navigation fallback (`navigateFallbackDenylist: [/^\/api\//]`).

## 4. LLM & Prompt-Injection Hygiene (OWASP LLM Top 10)
- Treat Discord pastes, OCR text, and web search snippets as untrusted data — clearly delimit context from system instructions and enforce concise output sanitization (`sanitizeFinalAnswer`).
- Never log raw user Q/A text or secrets in latency/telemetry logs (keep `STAGE TIMING` strictly numeric and categorical).
- Validate dependencies when modifying `package.json` (use `bun audit` if `bun.lock` is the active lockfile, `npm audit` if `package-lock.json` is present) and review external `SKILL.md` files before adopting them.
