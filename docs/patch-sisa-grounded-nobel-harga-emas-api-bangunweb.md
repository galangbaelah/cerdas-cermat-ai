# Patch Sisa: Grounded Candidate + Harga Dinamis + Rekomendasi API BangunWeb per Jalur

Dokumen kerja untuk Google AI Studio / engineer berikutnya. Ini **hanya dokumen** — bukan perubahan kode. Kerjakan dua patch kecil di bawah sebagai pola umum, **bukan hardcode jawaban soal uji**.

## Aturan yang tidak boleh dilanggar

- `git pull` versi terbaru dulu sebelum mengubah apa pun.
- Jangan ubah/timpa tema **My Sugarbloom** dan logo asli `/images/my-sugarbloom.png`.
- Jangan ubah prioritas **DeepSeek V4 Flash** di mode AUTO dan jangan kembalikan model Gemini ke versi lama yang lambat.
- Jangan ubah nomor versi / `ENGINE_CACHE_VERSION` kecuali diminta pengguna (dalam loop latihan otomatis, bump versi+cache tiap PR perbaikan adalah permintaan tetap pengguna; sinkronkan ke semua tes terkait).
- Jangan menghafalkan soal/jawaban benchmark ke bank pengetahuan. Yang ditambah harus pola umum + tes variasi/jebakan.
- Log tidak boleh memuat isi soal/jawaban.
- Sebelum lapor selesai/push: `npm run test:local-all`, `npm run lint`, `npm run build` sampai lulus. Bila checkout parsial membuat lint/build gagal karena file absen, laporkan jujur — jangan klaim lulus.

## Baseline bukti live (sesudah 5 patch P0)

- Regression 10/10 benar, rata-rata ±738 ms: tangki bocor 20 menit, kalor 20.000 kal, IKN “Belum ada”, Menkeu Suahasil Nazara, Bawaslu — semua yang sebelumnya salah kini benar.
- Fakta terbaru 8/10 benar, rata-rata ±1,24 detik. Benar: Spanyol juara Piala Dunia 2026, Paus Leo XIV, Kapolri Suyudi Ario Seto, Oscar Film Terbaik 2026, 38 provinsi, AS tuan rumah Olimpiade 2028, Macron, PSG juara Liga Champions 2025–2026.
- Dua sisa meleset di bawah inilah yang harus diberesi. Keduanya satu akar: **jawaban akhir tidak terikat (grounded) ke bukti pencarian yang sudah diambil aplikasi sendiri.**

---

## Patch 1 — Grounded candidate: jangan “Tidak Dapat Dipastikan” bila bukti sudah menyebut kandidatnya

### Gejala

Soal pemenang Nobel Sastra 2026 dijawab **Tidak Dapat Dipastikan**, padahal referensi web yang ditampilkan aplikasi sendiri menyebut nama pemenangnya (Anne Carson). Bukti ada, jawaban menyerah.

### Akar pola

Jalur fakta segar mengambil hasil pencarian, tetapi gerbang keyakinan/promosi kandidat tidak mengangkat nama yang sudah disebut bukti menjadi jawaban. Model/validator terlalu takut menjawab, atau kandidat dari snippet tidak pernah diekstrak dan dibandingkan dengan target soal (penghargaan + kategori + tahun).

### Perbaikan pola umum (bukan hardcode Nobel/Anne Carson)

1. Untuk soal berbentuk “siapa pemenang/penerima/juara `<ajang>` `<kategori>` tahun `<YYYY>`” (dan pola target-entitas sejenis), ekstrak **kandidat** dari judul/snippet hasil pencarian yang memuat ajang+kategori+tahun yang sama.
2. Promosikan kandidat menjadi jawaban bila:
   - minimal dua sumber independen menyebut kandidat yang sama untuk ajang+kategori+tahun yang sama, **atau** satu sumber otoritatif (situs resmi ajang/lembaga) menyebutnya; dan
   - tidak ada kandidat pesaing dengan dukungan setara; dan
   - tahun pada bukti sama dengan tahun yang ditanyakan (jangan promosikan pemenang tahun lain).
3. Bila syarat promosi terpenuhi, jawaban **wajib** kandidat itu — dilarang “Tidak Dapat Dipastikan” / “TIDAK PASTI”. Penjelasan singkat menyebut sumbernya.
4. Bila bukti saling bertentangan, tahun tidak cocok, atau hanya ada daftar nominasi/prediksi (belum pengumuman), tetap abstain/eskalasi — jangan menebak.
5. Terapkan pola yang sama ke ajang lain (Oscar, Nobel kategori lain, juara turnamen, pemenang lomba) lewat tabel ajang/kategori generik, bukan cabang khusus satu nama.
6. Catat di ledger/telemetri (tanpa isi soal/jawaban): jumlah sumber pendukung, ada/tidaknya kandidat pesaing, keputusan promosi/abstain, dan tahap yang memutuskan — supaya kegagalan berikutnya bisa dibedah dari angka, bukan tebakan.

### Tes penerimaan

- Variasi redaksi soal pemenang ajang+kategori+tahun dengan bukti dua sumber sepakat → jawaban kandidat, bukan TIDAK PASTI.
- Bukti hanya nominasi/prediksi sebelum pengumuman → abstain/eskalasi, bukan nama tebakan.
- Bukti tahun berbeda dari yang ditanyakan → tidak dipromosikan.
- Dua kandidat sama kuat dari sumber berbeda → abstain/eskalasi, bukan pilih acak.
- Jebakan kategori mirip (mis. Nobel Sastra vs Nobel Perdamaian tahun sama) → kandidat kategori yang ditanyakan saja.
- Soal di luar pola (opini, masa depan belum diumumkan) → perilaku lama tidak berubah.
- Regression lama tetap hijau; tidak ada panggilan provider tambahan untuk soal yang sudah terjawab lokal pasti.

### Risiko

Snippet pencarian bisa basi/salah kutip. Karena itu promosi butuh kesepakatan sumber + kecocokan tahun/kategori; satu blog acak tidak cukup.

---

## Patch 2 — Harga dinamis: angka jawaban wajib berasal dari referensi, bukan karangan model

### Gejala

Soal harga emas per gram di Indonesia hari ini dijawab **Rp2.645.000**, padahal referensi web yang ditampilkan aplikasi sendiri berada di kisaran ±Rp2,19–2,46 juta (spot 24K ±Rp2,19 juta; Antam 1 gram Rp2.458.000 pada 17 Des 2026). Angka jawaban tidak cocok dengan buktinya sendiri.

### Akar pola

Soal harga/kurs/nilai dinamis diperlakukan seperti soal fakta biasa: model bebas menulis angka dari ingatan/estimasi, tanpa gerbang yang memeriksa angka jawaban terhadap angka pada referensi, tanpa membedakan jenis harga (spot dunia vs Antam vs Pegadaian/UBS/Galeri 24), kadar (24K/22K), dan tanggal berlakunya.

### Perbaikan pola umum (bukan hardcode harga emas hari ini)

1. Klasifikasikan soal **nilai dinamis** (harga, kurs, indeks, tarif, stok, jadwal berubah) sebagai intent tersendiri yang wajib grounded: jawaban angka hanya boleh berasal dari hasil pencarian/API data, tidak dari ingatan model.
2. Ekstrak dari referensi: nilai, satuan, mata uang, jenis/kadar bila relevan (mis. emas Antam 1 gram vs spot 24K per gram), dan tanggal/jam berlaku.
3. **Gerbang konsistensi angka:** angka pada jawaban akhir harus sama (dalam toleransi pembulatan kecil, mis. ≤1%) dengan salah satu angka referensi yang jenis+satuannya cocok. Bila model menulis angka di luar rentang referensi, tolak dan ganti dengan angka referensi terpilih — atau abstain bila referensi tidak cukup.
4. **Prioritas sumber untuk Indonesia:** untuk “harga emas di Indonesia”, utamakan sumber resmi/otoritatif lokal (Logam Mulia/Antam untuk batangan Antam; Pegadaian untuk Galeri 24/UBS) di atas agregator spot dunia. Jawaban menyebut jenisnya, mis. “Antam 1 gram Rp… (per `<tanggal>`)”, bukan angka telanjang tanpa konteks.
5. Bila referensi berbeda jenis (spot vs Antam) sama-sama valid, pilih satu jenis secara konsisten sesuai redaksi soal dan labeli; jangan mencampur/mengrata-rata diam-diam.
6. Bila tidak ada referensi segar yang bisa diekstrak, jawab tidak dapat dipastikan + arahkan ke sumber resmi — jangan mengarang angka yang terlihat meyakinkan.
7. Jangan simpan jawaban harga dinamis ke cache persisten/learned cache; TTL sangat pendek atau tanpa cache, karena nilainya berubah harian.
8. Telemetri tanpa isi soal/jawaban: jumlah referensi, rentang nilai referensi, apakah gerbang konsistensi menolak angka model, jenis sumber terpilih.

### Tes penerimaan

- Soal harga dengan referensi jelas → angka jawaban sama dengan referensi terpilih + label jenis/tanggal.
- Model (mock) menulis angka di luar rentang referensi → gerbang menolak dan memakai angka referensi/abstain.
- Referensi spot vs Antam berbeda → jawaban melabeli jenis yang dipilih, tidak mencampur.
- Satuan/kadar berbeda (per gram vs per troy ounce, 24K vs 22K) → tidak tertukar; konversi eksplisit bila dilakukan.
- Tanpa referensi segar → abstain, bukan angka karangan.
- Jawaban harga tidak masuk cache persisten; soal sama esok hari mengambil data baru.
- Soal angka statis (konstanta, hitungan) tidak ikut diperlambat jalur dinamis.

### Risiko

Sumber harga bisa berbeda karena jam pembaruan dan premium ritel. Label jenis+tanggal membuat perbedaan itu jujur; gerbang rentang mencegah angka yang tidak punya dasar sama sekali.

---

## Rekomendasi API BangunWeb per jalur (dari bukti uji, bukan katalog semata)

Prinsip pengguna: aplikasi harus seperti Google — cepat dan jawabannya benar. Artinya bukan memakai semua API sekaligus untuk tiap soal (itu lambat + boros), melainkan **tiap jalur memakai API yang terbukti paling cocok**, dengan batas fallback yang ketat. Urutan AUTO yang berlaku tetap: lokal pasti → DeepSeek → Groq → Gemini terakhir (kecuali fakta segar/gambar).

| Jalur soal | API/model rekomendasi | Alasan dari bukti uji | Batas pakai |
|---|---|---|---|
| Solver lokal deterministik (hitung, konversi, bank fakta pasti) | Tanpa API (lokal) | 1–8 ms, pasti benar bila gate ketat; regression 10/10 sesudah P0 | Hanya bila yakin penuh; ragu = eskalasi, jangan mencuri soal |
| Soal umum/penalaran/cerita (jalur utama eksternal) | **DeepSeek V4 Flash** via BangunWeb (`deepseek-v4-flash`) | Adu 20 soal: 20/20, batch 2,77 dtk, 1.907 billed; fresh 50 soal: 31/31 benar; termurah di antara yang akurat | Prioritas AUTO nomor satu; cap token per kategori; `reasoning_effort:"none"`; maks 1 panggilan sebelum fallback |
| Cadangan cepat bila DeepSeek gagal/timeout | **Groq** (model cepat yang sedang dipakai aplikasi) | Terbukti menjawab juara Liga Champions saat jalur lain gagal; latensi rendah | Fallback saja, bukan jalur utama; tetap maks total 2 provider LLM per soal |
| Fakta segar 2025–2026 / peristiwa terbaru | **Gemini + Google Search** satu langkah | Jalur tercepat yang terbukti untuk fakta segar sesudah perbaikan; menghindari search berurutan BangunWeb+Wikipedia yang menambah ±3,4 dtk | Hanya intent fakta segar/gambar atau provider lain mati; prompt pendek, timeout ±4,2 dtk |
| Verifikasi angka dinamis (harga/kurs) | Pencarian web/API data (Tavily/web yang sudah terpasang) + gerbang konsistensi Patch 2 | Angka harus dari referensi, bukan ingatan model mana pun | Wajib label jenis+tanggal; tanpa referensi = abstain |
| Audit/arsitektur/debug buntu (bukan runtime soal) | Claude Opus kelas atas via BangunWeb (mis. `claude-opus-5.5`) | Tes coding sulit 5/5, audit repo paling tajam | Mahal (±85 ribu billed untuk 5 soal coding); hanya konsultasi offline, **jangan** masuk routing soal |
| Kandidat murah cadangan (uji dulu, belum ganti) | `glm-4.7-flash` | Adu 20 soal: 16/20, 2,74 dtk, 1.457 billed — lebih murah, kurang akurat dari DeepSeek | Jangan ganti DeepSeek; boleh diuji berkala sebagai fallback hemat bila akurasi naik |
| Hindari untuk runtime soal | `deepseek-v4-pro`/`v4-pro-0813`, Sonnet/Qwen flash yang billed-nya meledak, model reasoning yang jawabannya kepotong token | Terbukti kosong/kepotong, sangat lambat, atau billed puluhan ribu per soal pada probe | Jangan masuk routing AUTO tanpa adu ulang yang membuktikan sebaliknya |

Catatan kejujuran:

- Katalog BangunWeb besar (±154 model saat dicek) dan berubah; nama/ketersediaan model di tabel ini adalah yang **sudah diuji** dalam project ini. Model baru dari katalog hanya boleh masuk routing sesudah adu head-to-head pada soal yang sama (akurasi + latensi + billed token), bukan karena klaim katalog.
- Selisih billed ±2.820 token/soal DeepSeek di atas prompt+completion masih belum terjelaskan (dugaan: reasoning internal tetap dibilling meski `reasoning_effort:"none"`, atau pengali router). Ledger sesudah P0-5 (`billingDeltaTokens`, `rawUsageKeys`) adalah alat buktinya — cek `GET /api/bangunweb/ledger` sesudah benchmark live dan tanyakan ke BangunWeb dengan data itu sebelum menyimpulkan.
- Menambah provider baru tidak otomatis menaikkan akurasi. Audit menyimpulkan: jangan tambah LLM lagi sebelum routing intent, gerbang grounded, dan cache temporal beres — dua patch di dokumen ini adalah kelanjutannya.

## Urutan kerja yang disarankan

1. Patch 1 (grounded candidate) + tesnya.
2. Patch 2 (harga dinamis + gerbang konsistensi) + tesnya.
3. `npm run test:local-all` + `npm run lint` + `npm run build` lulus, sinkron GitHub, publish manual oleh pengguna.
4. Uji live: regression lama + 10 fakta terbaru + variasi soal pemenang ajang dan harga dinamis (soal baru, bukan mengulang kunci uji), catat jawaban/engine/latensi/token, bandingkan baseline 8/10 fakta terbaru.
5. Cek ledger BangunWeb untuk `billingDeltaTokens`/`rawUsageKeys` asli.

## Kriteria selesai

- Soal pemenang ajang dengan bukti sepakat tidak lagi dijawab Tidak Dapat Dipastikan.
- Angka harga dinamis selalu cocok dengan referensi berlabel jenis+tanggal, atau abstain jujur.
- Tidak ada regresi: regression tetap 10/10, tema Sugarbloom/logo/prioritas DeepSeek utuh, latensi rata-rata tidak memburuk dari baseline.
