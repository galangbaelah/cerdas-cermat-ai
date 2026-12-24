# CI: jalankan test:local-all (langkah manual Galang)

Status v1.4.38: workflow `.github/workflows/ci.yml` baru menjalankan
lint + build, **belum** test. Integrasi GitHub Muse tidak bisa
mengubah file workflow, jadi langkah ini manual oleh Galang (sekali
saja). Selama belum dipasang, CI hijau **bukan** bukti test hijau.

## Snippet persis

Di `.github/workflows/ci.yml`, di job `build-and-check`, sesudah step
"Install Dependencies" dan sebelum "TypeScript Check", tambahkan:

```yaml
      - name: Local Test Suite
        run: bun run test:local-all
```

Hasil urutan step: Checkout → Setup Bun → Install Dependencies →
**Local Test Suite** → TypeScript Check → Build Application.

## Cara pasang (GitHub web)

1. Buka repo `galangbaelah/cerdas-cermat-ai` → folder
   `.github/workflows/` → file `ci.yml` → ikon pensil (Edit).
2. Tempel snippet di atas persis sesudah blok "Install Dependencies".
3. Commit langsung ke `main` (pesan: `ci: jalankan test:local-all`).
4. Buka tab Actions: run berikutnya harus memuat step
   "Local Test Suite". Bila step itu merah, suite lokal memang gagal
   di CI — laporkan, jangan hapus step-nya demi hijau.

Catatan: `test:local-all` tidak memanggil BangunWeb/provider dan
tidak butuh secret; harness AUTO v1.4.38 memakai localOnly.
