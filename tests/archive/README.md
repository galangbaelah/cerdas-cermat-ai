# Archived One-Off Audit & Benchmark Scripts

Direktori ini menampung skrip audit, smoke test, dan benchmark historis satu-pakai (`testPatch*`, `testPhase*`, `runGeneralizationAudit*`, `runFinalReliabilityAudit*`, dll.) yang dipindahkan dari `server/` agar direktori runtime server tetap bersih.

- Seluruh suite regresi aktif untuk CI (`npm run test:local-all` dan `test:local-targets`) berada di `../` (`tests/`).
- `tests/archive` dikecualikan dari `tsconfig.json` agar `tsc --noEmit` tetap cepat dan fokus pada kode aktif (`src/`, `server/`, `shared/`, `tests/*.ts`).
- Impor relatif di dalam file arsip sudah disesuaikan agar tetap mengarah ke `../../server/`, `../../shared/`, atau `../../src/` bila suatu saat perlu dijalankan ulang secara manual.
