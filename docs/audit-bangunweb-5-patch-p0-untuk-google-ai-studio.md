# Audit BangunWeb + 5 Patch P0 — Brief Kerja Google AI Studio

> Dokumen ini ringkasan audit repo asli oleh Agen BangunWeb (model claude-opus-5.5)
> yang dibaca dari repo publik `galangbaelah/cerdas-cermat-ai`, digabung bukti uji
> live Muse 2026-12-18 dini hari. Tujuannya: satu putaran perbaikan berdampak
> terbesar tanpa refactor besar. Temuan yang belum terverifikasi di kode wajib
> dicek dulu sebelum diubah — jangan perlakukan dugaan sebagai fakta.

- Basis repo saat brief dibuat: `main` @ `12168108cce57ade2cb1e8c8bb8a63c317f1b087`
  ("refactor(engine): optimize performance and reduce redundant LLM overhead"),
  versi aplikasi **1.4.8**, `ENGINE_CACHE_VERSION` **20261215.32**.
- Stack terverifikasi: React 19.0.1, Vite 6.2.3, TypeScript 5.8.2,
  Express 4.21.2, Tailwind CSS 4.1.14, dev server `tsx server.ts`,
  build Vite + bundling server esbuild.
- Nomor baris bisa bergeser sesudah commit di atas; selalu verifikasi
  file + baris dari kode terbaru sebelum mengedit.

## Aturan yang tidak boleh dilanggar

1. **Git pull dulu** sebelum mengubah apa pun; sinkronkan ke GitHub sesudahnya.
2. Jangan ubah/timpa tema **My Sugarbloom** dan logo asli
   `/images/my-sugarbloom.png`.
3. Jangan ubah prioritas **DeepSeek V4 Flash** (`deepseek-v4-flash`) di mode
   AUTO dan jangan kembalikan model Gemini ke versi lama yang lambat.
   Urutan AUTO: DeepSeek → Groq (fallback) → Gemini (terakhir), kecuali jalur
   khusus gambar/fakta segar.
4. Jangan ubah nomor versi/cache kecuali diminta pemilik. Bila putaran ini
   memang diminta sebagai rilis perbaikan, naikkan versi +
   `ENGINE_CACHE_VERSION` sinkron client/server dan semua tes terkait.
5. Jangan menghafalkan soal benchmark ke bank pengetahuan. Yang ditambah harus
   pola solver/pengetahuan umum yang tergeneralisasi, dengan confidence gate:
   tidak yakin = eskalasi ke engine eksternal, bukan menebak.
6. Log tidak boleh memuat isi soal/jawaban. Jangan taruh secret/PIN/token di
   repo (repo saat ini publik; aplikasi live tetap dilindungi layar PIN).
7. Sebelum lapor selesai/push: `npm run test:local-all`, `npm run lint`,
   `npm run build` sampai lulus. Bila ada yang gagal, laporkan jujur apa adanya.
8. Jawaban wajib menjawab kata tanya/target spesifik. `TIDAK PASTI` hanya untuk
   fakta yang benar-benar tak terverifikasi/masa depan — bukan untuk jawaban
   yang bisa diturunkan dari premis atau status resmi yang diketahui.

## Bukti uji live terakhir (baseline, jangan diutak-atik angkanya)

- 50 soal acak fresh (overlap 0 vs 1.179 soal lama), AUTO/Adu OFF/Verify OFF:
  **48/50 benar**, rata-rata 1,18 dtk/soal.
- **DeepSeek menangani 31 soal, semuanya benar** (1–2,4 dtk/soal).
  Lokal 18 soal, 16 benar. Groq 1 soal, benar.
- Dua kesalahan justru dari solver lokal yang "mencuri" soal:
  - Tangki 240 L, isi 15 L/menit, bocor 3 L/menit → lokal jawab **16 menit**
    (mengabaikan kebocoran); benar **20 menit** (net 12 L/menit).
  - Air 500 g dipanaskan 20→60 °C, c = 1 kal/g°C → lokal jawab **293 K**
    (konversi Celsius→Kelvin); benar **20.000 kalori** (Q = m·c·ΔT).
- Tes kecepatan 10 soal: rata-rata 901 ms, tercepat 1 ms, terlambat 2,76 dtk,
  9/10 benar. Menkeu dijawab lokal **Suahasil Nazara** dan itu **benar**
  (Purbaya diganti 14 Sep 2026, Keppres 97/P Tahun 2026).
  Satu-satunya yang meleset: "Presiden pertama yang menjabat di Ibu Kota
  Nusantara" dijawab **Tidak Dapat Dipastikan**; jawaban benar **"Belum ada"**
  (IKN belum ditempati sebagai ibu kota resmi).
- Uji 14 soal buta sebelumnya: 13/14 benar; 5 soal > 3 dtk (maks 6,67 dtk),
  semuanya fakta segar yang antre pencarian web + Wikipedia sebelum
  Gemini+Google Search.
- DeepSeek polos via BangunWeb: batch 20 soal selesai **2,77 dtk total**,
  20/20 benar, 1.907 billed token. Modelnya cepat; yang lambat antrean pipa
  aplikasi di sekelilingnya.
- Token: prompt aplikasi ±647–910 token, completion ±14–22 token, tetapi
  billed tampil ±3.600–4.500/soal DeepSeek. Selisih ±2.820/soal diduga token
  reasoning internal yang tetap dibilling meski `reasoning_effort: "none"`,
  atau pengali billing router BangunWeb — **dugaan, belum terbukti**.

## Ringkasan audit: yang benar (pertahankan) vs yang salah (perbaiki)

### Sudah benar — jangan dibongkar

- Mode LOKAL KETAT + solver matematika deterministik.
- Mesin temporal pejabat bertanggal (terbukti menjawab Menkeu terkini benar).
- AbortController/timeout provider, health check provider.
- Autentikasi PIN (scrypt + lockout).
- TTL cache yang dibedakan per jenis fakta; cache berversi client/server.
- Routing AUTO DeepSeek prioritas di atas Groq.

### Salah / berisiko — sumber masalah

- Orkestrator `server/aiEngine.ts` terlalu besar; terlalu banyak parser,
  validator, dan bank pengetahuan yang tumpang tindih
  (`localGeneralKnowledge.ts` ±6.762 baris, localMath ±5.616,
  deepReasoningGraph ±5.174, aiEngine ±3.631; total repo ±85 ribu baris).
- Solver lokal pencocok kata kunci satu langkah dengan confidence tinggi:
  menghitung sub-masalah pertama tanpa memeriksa langkah/objek kedua,
  target besaran, atau semua klausa (akar tangki bocor + kalor di atas).
- Routing intent kasar: belum ada kategori tegas untuk negasi dan fakta segar
  (fresh-fact); target entitas kadang tertukar (mis. lembaga pengawas pemilu
  dijawab KPU, seharusnya Bawaslu).
- Cache fakta bertanggal/pejabat bisa basi (TTL learned cache ±14 hari);
  bank pejabat dengan `termEndYear` asumsi; `PRODUCTION_RUNTIME_DATE`
  pernah beku — verifikasi di kode terbaru.
- Cek lokal ganda di router dan konteks `localRAG` tak relevan yang menyisipkan
  ±145–185 token sampah ke prompt (sebagian sudah diberesi commit terakhir —
  verifikasi, jangan kerjakan ulang yang sudah beres).
- Fallback provider berantai dan recovery pencarian berurutan membuat soal
  fakta segar menunggu web search + Wikipedia sebelum Gemini Search.
- Penulisan cache tidak atomik; map sesi percakapan tak terbatas.
- 29 suite tes "patch-round" tanpa runner modern; test round18–29 belum masuk
  CI (CI ditambah manual oleh pemilik; jangan klaim CI hijau tanpa bukti).
- `App.tsx`/`server.ts` kegedean, UI + logika bercampur. ID benchmark
  `main-answer-text`/`engine-badge` tidak boleh berubah.
- Nama model Gemini perlu diverifikasi resmi (jangan hafalkan nama/versi;
  cek dokumentasi/SDK resmi), tanpa mengubah prioritas DeepSeek.

Catatan audit yang **sudah dikoreksi** dan jangan diulang: p95 latensi memang
selalu dilaporkan; prompt bukan 2–3 ribu token dan completion bukan 500–800;
gate target entitas sudah ada sejak v1.4.3; kunci soal lirik "Indonesia tanah
air beta" adalah **Indonesia Pusaka** (Ismail Marzuki) — jawaban aplikasi
benar.

---

## 5 Patch P0 satu putaran (urut dampak)

Kerjakan berurutan. Tiap patch: verifikasi akar di kode → perbaikan pola umum
→ tes variasi (redaksi/angka/nama berubah, jebakan mirip beda jawaban, soal di
luar pola harus menolak) → suite penuh hijau. Jangan hardcode contoh soal di
brief ini.

### P0-1. Confidence gate solver lokal multi-langkah (akurasi)

- **Akar:** solver lokal menjawab dari kata kunci pertama yang cocok tanpa
  memastikan semua besaran/klausa terpakai dan target satuan sesuai.
- **Perubahan:**
  - Solver laju bersih (net rate): bila soal memuat laju masuk **dan** laju
    keluar/bocor, wajib hitung selisihnya; bila hanya satu laju yang terbaca
    padahal ada kata penanda laju kedua, **tolak** (eskalasi), jangan jawab.
  - Solver kalor `Q = m·c·ΔT` didahulukan bila targetnya kalor/energi panas;
    konversi suhu (Celsius↔Kelvin/Fahrenheit) hanya bila targetnya suhu.
    Gate target besaran + satuan sebelum solver mana pun mengklaim jawaban.
  - Umumkan polanya: solver lokal hanya boleh menjawab bila (a) semua angka
    relevan terpakai, (b) target besaran cocok, (c) tidak ada klausa
    pengubah yang belum terproses. Selain itu confidence turun → eksternal.
- **Tes penerimaan:** variasi angka tangki bocor (termasuk bocor > isi →
  tidak pernah penuh), kalor dengan massa/ΔT/c berbeda, konversi suhu murni
  tetap dijawab lokal, soal mirip di luar pola dieskalasi bukan ditebak.
- **Risiko:** coverage lokal turun sedikit — diterima; akurasi lokal naik.
  Ukur local coverage vs local accuracy terpisah.

### P0-2. Fakta temporal & status "Belum ada" (akurasi)

- **Akar:** soal pejabat/fakta 2025–2026 dan status resmi (IKN) dijawab dari
  bank/cache basi atau `TIDAK PASTI`, padahal statusnya diketahui.
- **Perubahan:**
  - Soal "pertama yang menjabat di <tempat/lembaga yang belum beroperasi>"
    dan pola status resmi sejenis dijawab **"Belum ada"** bila status resminya
    memang belum ada/belum ditempati — bukan nama orang, bukan TIDAK PASTI.
  - Soal pejabat "pada <bulan tahun>" / "saat ini" wajib lewat mesin temporal
    bertanggal atau pencarian fakta segar; jangan jawab dari cache persisten.
    Cache untuk query temporal/freshness dikecualikan atau TTL sangat pendek.
  - Bank pejabat: setiap entri wajib tanggal mulai (dan akhir bila diketahui)
    + sumber; entri tanpa tanggal segar tidak boleh mengalahkan hasil search.
  - Verifikasi `PRODUCTION_RUNTIME_DATE` tidak beku di masa lalu.
- **Tes penerimaan:** IKN → "Belum ada"; Menkeu Desember 2026 → Suahasil
  Nazara; pejabat di luar bank dieskalasi ke search; soal pejabat masa lalu
  bertanggal tetap dijawab dari bank.
- **Risiko:** lebih banyak soal temporal ke eksternal (token naik) — batasi
  hanya pola temporal/fresh, bukan semua soal pengetahuan.

### P0-3. Routing intent: negasi, fakta segar, target entitas (akurasi + kecepatan)

- **Akar:** intent kasar membuat soal negasi/fakta segar/target lembaga
  salah jalur (lokal mencuri, atau antre search berurutan).
- **Perubahan:**
  - Tambah kategori intent eksplisit: negasi ("bukan", "kecuali", "tidak
    termasuk"), fakta segar (tahun berjalan/pejabat terkini/peristiwa
    terbaru), dan target entitas (lembaga vs orang vs kota vs bahasa).
  - Fakta segar tanpa hasil web yang sehat → **satu langkah** langsung
    Gemini + Google Search (prompt pendek, timeout ±4,2 dtk, penjelasan
    maks ±10 kata); jangan antre BangunWeb search → Wikipedia → Gemini
    berurutan. Recovery pencarian maks 1× dan paralel bila memang perlu;
    jangan picu recovery untuk jawaban "Belum ada".
  - Fallback LLM maks **2 provider** per soal (DeepSeek → Groq → berhenti),
    kecuali jalur gambar/fakta segar atau provider mati terverifikasi.
- **Tes penerimaan:** soal negasi MCQ sampai ke solver yang benar; 5 soal
  fakta segar lambat sebelumnya diuji ulang latensinya; target lembaga
  (pengawas pemilu → Bawaslu) tidak tertukar dengan penyelenggara (KPU)
  lewat pola umum, bukan hardcode satu soal.
- **Risiko:** Gemini Search bisa lebih lambat dari DeepSeek untuk soal biasa —
  hanya pakai untuk intent fakta segar.

### P0-4. Latensi pipa: profil per tahap, hapus kerja ganda (kecepatan)

- **Akar:** server sendiri cepat (lokal ±4–8 ms, eksternal tanpa jaringan
  ±14 ms, cache hit ±3,6 ms menurut pengukuran terakhir); jeda live
  ±0,77 dtk lokal dan 1,5–2,5 dtk eksternal didominasi jaringan + antrean
  pipa (cache → solver → intent → search/Wikipedia → router → container →
  render), bukan kode berat.
- **Perubahan:**
  - Tambah profil latensi per tahap (log timing saja, tanpa isi soal/jawaban)
    supaya tahap termahal terbukti, bukan ditebak.
  - Verifikasi dan tuntaskan penghapusan kerja ganda: normalisasi/parsing/
    cek jawaban ulang, memoization, dan bug `localRAG` konteks sampah.
    Sebagian sudah masuk commit `1216810` — ukur sebelum-sesudah, jangan
    dobel-kerjakan.
  - Paralelkan/lewati tahap yang aman dilewati (mis. cek lokal kedua di
    router sudah dihapus — pastikan tidak kembali).
- **Target terukur:** median lokal < 300 ms bila ketemu di bank browser;
  p95 keseluruhan < 2 dtk. Akui batas bawah jaringan/upstream apa adanya —
  jangan janjikan angka yang ditentukan internet pengguna.
- **Tes penerimaan:** laporan avg/median/p95 sebelum-sesudah pada set soal
  yang sama; tidak ada perubahan perilaku jawaban selain kecepatan.

### P0-5. Token billed & ledger provider (biaya)

- **Akar:** selisih ±2.820 token/soal antara prompt+completion terukur dan
  billed BangunWeb belum terjelaskan kode aplikasi.
- **Perubahan:**
  - Pastikan `reasoning_effort: "none"` (atau padanannya) benar-benar terkirim
    untuk `deepseek-v4-flash` dan catat di ledger: model, prompt token,
    completion token, `usage.total_tokens` provider, latensi, retry.
  - Retry diam-diam = 0 untuk soal biasa; prompt dibatasi (konteks RAG/web
    hanya yang relevan, ada cap token); few-shot tidak menumpuk.
  - Siapkan data ledger untuk ditanyakan ke BangunWeb: apakah reasoning
    internal tetap dibilling atau ada pengali billing router. Jangan
    "memperbaiki" angka tampilan supaya terlihat kecil.
- **Tes penerimaan:** 10 soal eksternal tercatat lengkap di ledger dan
  selisihnya bisa direproduksi angkanya; tidak ada panggilan provider
  tersembunyi (prefetch/verify) di mode benchmark AUTO/Adu OFF/Verify OFF.
- **Risiko:** mengubah parameter provider bisa mengubah kualitas jawaban —
  uji akurasi set yang sama sebelum-sesudah.

## Yang sengaja TIDAK dikerjakan putaran ini

- Refactor besar bank pengetahuan ke JSON/data terstruktur, memecah
  `aiEngine.ts`/`App.tsx`/`server.ts`, runner tes modern, feedback loop
  belajar otomatis (berbahaya tanpa verifikasi), menambah LLM baru, dan
  membuang bank lokal atau DeepSeek secara global. Itu tahap berikutnya,
  sesudah 5 P0 di atas terbukti di benchmark fresh.
- Mengganti tema/UI, logo, prioritas model, atau versi/cache di luar
  ketentuan aturan di atas.

## Kriteria selesai putaran ini

1. Kelima P0 terverifikasi akarnya di kode, diperbaiki dengan pola umum,
   dan masing-masing punya tes variasi + jebakan + di-luar-pola.
2. `npm run test:local-all`, `npm run lint`, `npm run build` lulus
   (atau kegagalannya dilaporkan jujur dengan penyebabnya).
3. Laporan hasil memisahkan: regression vs fresh, local coverage vs local
   accuracy, akurasi tiap provider, false-positive vs false-correction,
   latensi avg/median/p95, token billed, daftar soal gagal + akarnya.
4. Benchmark pembanding memakai soal fresh baru overlap 0 (bukan mengulang
   soal di brief ini), AUTO/Adu OFF/Verify OFF, batch 10, maks 75.000 billed
   token BangunWeb, tanpa kerja BangunWeb paralel selama benchmark.
5. Publish Google AI Studio tetap manual oleh pemilik; sesudah publish,
   verifikasi versi di layar PIN sebelum benchmark ulang.
