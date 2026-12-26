/**
 * Language & culinary fact bank (v1.4.28 category worker, batch 2).
 *
 * - STANDARD_FORM_FACTS: common nonstandard spellings -> KBBI standard form.
 *   Source per record is the KBBI (Kemdikbud) entry of the standard form;
 *   the nonstandard form is the one KBBI cross-references as "bentuk tidak
 *   baku". Pairs follow the legacy KATA_BAKU_EBI bank plus the common forms
 *   named for this batch (telpon, tehnik, karir, detil, ekstrim, propinsi,
 *   frekwensi).
 * - SYNONYM_FACTS / ANTONYM_FACTS: only the clearest pairs from the legacy
 *   SINONIM_ANTONIM_TPA bank. Synonyms/antonyms almost always have other
 *   valid answers, so each record stores the single most standard pairing
 *   and the notes say so; these must not be treated as the only valid
 *   synonym/antonym, and a multiple-choice question whose options do not
 *   contain the stored answer must abstain (the fact-bank lookup already
 *   enforces that). Ambiguous legacy pairs are deliberately absent:
 *   abolisi/amnesti/grasi/rehabilitasi (legal terms whose "antonyms" are
 *   not true opposites), friksi (literal vs figurative), prominen antonym
 *   "biasa", skeptis antonym "yakin/optimis", eviksi, insidental/sporadis
 *   synonyms.
 * - PROVERB_FACTS: the legacy PERIBAHASA_DICT set with concise meanings.
 *   Source is the KBBI entry of the proverb's keyword (KBBI marks proverbs
 *   with "pb" inside entries, e.g. entri "tong").
 * - DISH_FACTS: characteristic dish -> province/region of origin, from the
 *   legacy CULINARY_DB set. Several dishes are also known in neighbouring
 *   regions (papeda in Maluku and the Papuan provinces, gudeg in Central
 *   Java); the notes flag that, and the stored answer is the region the
 *   dish is characteristically identified with, never "the only place".
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

const kbbi = (entry: string): string =>
  `https://kbbi.kemdikbud.go.id/entri/${entry}`;

function standardForm(nonstandard: string, standard: string): FactRecord {
  return {
    entityId: `kata-tidak-baku-${nonstandard}`,
    entityName: nonstandard,
    entityType: "NONSTANDARD_WORD",
    relation: "STANDARD_FORM",
    answer: standard,
    answerType: "WORD",
    aliases: [nonstandard],
    source: kbbi(standard),
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: `KBBI (Kemdikbud) entri "${standard}": bentuk baku; "${nonstandard}" adalah bentuk tidak bakunya.`,
  };
}

export const STANDARD_FORM_FACTS: FactRecord[] = [
  standardForm("apotik", "apotek"),
  standardForm("ijin", "izin"),
  standardForm("jadual", "jadwal"),
  standardForm("resiko", "risiko"),
  standardForm("analisa", "analisis"),
  standardForm("sistim", "sistem"),
  standardForm("praktek", "praktik"),
  standardForm("tehnik", "teknik"),
  standardForm("jaman", "zaman"),
  standardForm("nasehat", "nasihat"),
  standardForm("telpon", "telepon"),
  standardForm("aktifitas", "aktivitas"),
  standardForm("kwalitas", "kualitas"),
  standardForm("frekwensi", "frekuensi"),
  standardForm("karir", "karier"),
  standardForm("atlit", "atlet"),
  standardForm("detil", "detail"),
  standardForm("ekstrim", "ekstrem"),
  standardForm("propinsi", "provinsi"),
  standardForm("sekedar", "sekadar"),
];

function synonym(word: string, answer: string, gloss: string): FactRecord {
  return {
    entityId: `kata-${word}`,
    entityName: word,
    entityType: "WORD",
    relation: "SYNONYM_OF",
    answer,
    answerType: "WORD",
    aliases: [word],
    source: kbbi(word),
    verifiedAt: VERIFIED_AT,
    confidence: 0.95,
    temporalScope: "static",
    notes: `KBBI (Kemdikbud) entri "${word}": ${gloss}. Sinonim lain juga bisa sah; "${answer}" adalah pasangan paling baku dari bank lama, bukan satu-satunya jawaban yang benar.`,
  };
}

export const SYNONYM_FACTS: FactRecord[] = [
  synonym("epilog", "penutup", "bagian penutup karya sastra/sandiwara"),
  synonym("prolog", "pembuka", "kata pendahuluan/pengantar dalam drama atau karya sastra"),
  synonym("nomaden", "berpindah-pindah", "hidup berpindah-pindah, tidak menetap"),
  synonym("prominen", "terkemuka", "terkemuka, menonjol, tersohor di bidangnya"),
  synonym("residu", "sisa", "sisa/ampas yang tertinggal sesudah proses"),
  synonym("fusi", "penggabungan", "penggabungan/peleburan menjadi satu kesatuan"),
  synonym("autentik", "asli", "asli dan sah, dapat dipercaya keasliannya"),
  synonym("konvergen", "memusat", "bersifat memusat ke satu titik"),
  synonym("divergen", "menyebar", "bersifat menyebar/bercabang ke berbagai arah"),
  synonym("progresif", "maju", "berhaluan maju ke arah perbaikan"),
  synonym("regresif", "mundur", "bersifat mundur/mengalami kemunduran"),
  synonym("maya", "semu", "hanya ada dalam angan-angan, semu"),
  synonym("mangkus", "efektif", "mujarab, ampuh, berhasil guna (efektif)"),
  synonym("sangkil", "efisien", "berdaya guna, tepat guna (efisien)"),
  synonym("galat", "kesalahan", "kekeliruan, salah hitung, eror"),
  synonym("insinuasi", "sindiran", "sindiran/tuduhan tersembunyi"),
  synonym("akurat", "tepat", "teliti, saksama, cermat, tepat benar"),
];

function antonym(word: string, answer: string, gloss: string): FactRecord {
  return {
    entityId: `kata-${word}`,
    entityName: word,
    entityType: "WORD",
    relation: "ANTONYM_OF",
    answer,
    answerType: "WORD",
    aliases: [word],
    source: kbbi(word),
    verifiedAt: VERIFIED_AT,
    confidence: 0.96,
    temporalScope: "static",
    notes: `KBBI (Kemdikbud) entri "${word}": ${gloss}. Antonim lain kadang juga sah; "${answer}" adalah pasangan lawan kata paling baku dari bank lama.`,
  };
}

export const ANTONYM_FACTS: FactRecord[] = [
  antonym("epilog", "prolog", "epilog bagian penutup, prolog bagian pembuka"),
  antonym("prolog", "epilog", "prolog bagian pembuka, epilog bagian penutup"),
  antonym("nomaden", "menetap", "nomaden berpindah-pindah, lawannya menetap"),
  antonym("imigrasi", "emigrasi", "imigrasi perpindahan masuk, emigrasi perpindahan keluar"),
  antonym("emigrasi", "imigrasi", "emigrasi perpindahan keluar, imigrasi perpindahan masuk"),
  antonym("konvergen", "divergen", "konvergen memusat, divergen menyebar"),
  antonym("divergen", "konvergen", "divergen menyebar, konvergen memusat"),
  antonym("progresif", "regresif", "progresif maju, regresif mundur"),
  antonym("regresif", "progresif", "regresif mundur, progresif maju"),
  antonym("statis", "dinamis", "statis diam/tetap, dinamis bergerak aktif"),
  antonym("dinamis", "statis", "dinamis bergerak aktif, statis diam/tetap"),
  antonym("maya", "nyata", "maya semu/khayalan, lawannya nyata"),
  antonym("nadir", "zenit", "nadir titik terendah, zenit titik puncak di langit"),
  antonym("zenit", "nadir", "zenit titik puncak, nadir titik terendah di langit"),
  antonym("autentik", "palsu", "autentik asli/sah, lawannya palsu/tiruan"),
  antonym("insidental", "rutin", "insidental sewaktu-waktu, lawannya rutin/teratur"),
  antonym("ekspor", "impor", "ekspor pengiriman barang ke luar negeri, impor pemasukan barang dari luar negeri"),
  antonym("impor", "ekspor", "impor pemasukan barang dari luar negeri, ekspor pengiriman barang ke luar negeri"),
];

function proverb(
  id: string,
  text: string,
  meaning: string,
  keyword: string,
  aliases: string[] = [],
): FactRecord {
  return {
    entityId: `peribahasa-${id}`,
    entityName: text,
    entityType: "PROVERB",
    relation: "PROVERB_MEANING",
    answer: meaning,
    answerType: "MEANING",
    aliases: [text.toLowerCase(), ...aliases],
    source: kbbi(keyword),
    verifiedAt: VERIFIED_AT,
    confidence: 0.96,
    temporalScope: "static",
    notes: `Rujukan KBBI (Kemdikbud) entri kata kunci "${keyword}" (peribahasa ditandai "pb" di dalam entri KBBI); makna ringkas sesuai bank lama PERIBAHASA_DICT.`,
  };
}

export const PROVERB_FACTS: FactRecord[] = [
  proverb(
    "tong-kosong-nyaring-bunyinya",
    "Tong kosong nyaring bunyinya",
    "Orang yang banyak bicara biasanya sedikit pengetahuannya",
    "tong",
    ["tong kosong berbunyi nyaring"],
  ),
  proverb(
    "air-beriak-tanda-tak-dalam",
    "Air beriak tanda tak dalam",
    "Orang yang banyak bicara dan sombong biasanya kurang berilmu",
    "air",
  ),
  proverb(
    "air-tenang-menghanyutkan",
    "Air tenang menghanyutkan",
    "Orang yang pendiam bisa berilmu tinggi atau menyimpan bahaya",
    "air",
  ),
  proverb(
    "ada-udang-di-balik-batu",
    "Ada udang di balik batu",
    "Ada maksud atau niat tersembunyi di balik suatu perbuatan",
    "udang",
  ),
  proverb(
    "besar-pasak-daripada-tiang",
    "Besar pasak daripada tiang",
    "Pengeluaran lebih besar daripada pemasukan",
    "pasak",
  ),
  proverb(
    "bagai-air-di-daun-talas",
    "Bagai air di daun talas",
    "Orang yang tidak berpendirian tetap, selalu berubah-ubah",
    "talas",
  ),
  proverb(
    "bagai-pinang-dibelah-dua",
    "Bagai pinang dibelah dua",
    "Dua orang atau hal yang sangat mirip satu sama lain",
    "pinang",
  ),
  proverb(
    "air-susu-dibalas-air-tuba",
    "Air susu dibalas air tuba",
    "Kebaikan yang dibalas dengan kejahatan",
    "susu",
  ),
  proverb(
    "kacang-lupa-kulitnya",
    "Kacang lupa kulitnya",
    "Orang yang melupakan asal-usul atau orang yang telah menolongnya",
    "kacang",
  ),
  proverb(
    "sambil-menyelam-minum-air",
    "Sambil menyelam minum air",
    "Menyelesaikan dua pekerjaan atau meraih dua keuntungan sekaligus",
    "selam",
  ),
  proverb(
    "tak-ada-gading-yang-tak-retak",
    "Tak ada gading yang tak retak",
    "Tidak ada manusia atau hal yang sempurna, semua punya kekurangan",
    "gading",
  ),
  proverb(
    "sepandai-pandai-tupai-melompat",
    "Sepandai-pandai tupai melompat, sekali waktu jatuh juga",
    "Sepandai-pandainya orang berbuat salah, suatu saat pasti ketahuan juga",
    "tupai",
    ["sepandai-pandai tupai melompat"],
  ),
  proverb(
    "nasi-sudah-menjadi-bubur",
    "Nasi sudah menjadi bubur",
    "Sesuatu yang sudah terlanjur terjadi dan tidak dapat diperbaiki lagi",
    "bubur",
  ),
  proverb(
    "gali-lubang-tutup-lubang",
    "Gali lubang tutup lubang",
    "Mencari utang baru untuk membayar utang lama",
    "lubang",
  ),
  proverb(
    "berakit-rakit-ke-hulu",
    "Berakit-rakit ke hulu, berenang-renang ke tepian",
    "Bersusah payah dahulu, bersenang-senang kemudian",
    "rakit",
    ["berakit-rakit ke hulu"],
  ),
];

function dish(
  id: string,
  name: string,
  region: string,
  aliases: string[],
  source: string,
  notes: string,
  confidence = 0.96,
): FactRecord {
  return {
    entityId: `kuliner-${id}`,
    entityName: name,
    entityType: "DISH",
    relation: "DISH_ORIGIN",
    answer: region,
    answerType: "REGION",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence,
    temporalScope: "static",
    notes,
  };
}

// Government / heritage sources found for the dish set. The Lampung
// provincial page republishes the Anugerah Pesona Indonesia 2016
// traditional-dish list with dish -> province pairings (ayam betutu,
// kerak telor, soto Banjar); it is a provincial government page, not the
// originating region, so those three carry slightly lower confidence.
const API_2016_GOV =
  "https://lampungprov.go.id/detail-post/tiga-destinasi-wisata-lampung-masuk-nominasi-anugerah-pesona-indonesia-2016";

export const DISH_FACTS: FactRecord[] = [
  dish(
    "rendang", "Rendang", "Sumatera Barat",
    ["Rendang", "Randang", "Rendang Padang"],
    "https://berita.payakumbuhkota.go.id/kota-randang-tetap-terlibat-dalam-acara-memasak-randang-sedunia/",
    "Pemerintah Kota Payakumbuh: randang ditetapkan Warisan Budaya Takbenda Indonesia dari Provinsi Sumatera Barat tahun 2013 (no. registrasi 201300005), makanan tradisional khas Minangkabau.",
    0.98,
  ),
  dish(
    "pempek", "Pempek", "Sumatera Selatan",
    ["Pempek", "Empek-empek", "Pempek Palembang"],
    "https://repositori.kemendikdasmen.go.id/35095/1/Asal%20Mula%20Pempek%20Final.pdf",
    "Balai Bahasa Provinsi Sumatera Selatan (Kemdikbud), 'Asal Mula Pempek': pempek makanan khas Palembang, Provinsi Sumatera Selatan.",
    0.97,
  ),
  dish(
    "gudeg", "Gudeg", "DI Yogyakarta",
    ["Gudeg", "Gudeg Jogja", "Gudeg Yogyakarta"],
    "https://kebudayaan.jogjakota.go.id/page/index/gudeg",
    "Dinas Kebudayaan Kota Yogyakarta: gudeg karya budaya Kota Yogyakarta, Provinsi Daerah Istimewa Yogyakarta (SK 186/M/2015); gudeg juga dikenal di Jawa Tengah, Yogyakarta yang paling identik.",
    0.95,
  ),
  dish(
    "sate-madura", "Sate Madura", "Jawa Timur",
    ["Sate Madura"],
    "https://kejari-pesisirselatan.kejaksaan.go.id/menyelami-kekayaan-budaya-lokal-yang-memukau",
    "Laman pemerintah (Kejaksaan): di Jawa Timur, sate Madura terkenal dengan cita rasa khasnya; Madura berada di Provinsi Jawa Timur.",
    0.94,
  ),
  dish(
    "papeda", "Papeda", "Papua",
    ["Papeda"],
    "https://tribratanews.polri.go.id/article/berikut-makanan-khas-indonesia-yang-dikenal-dunia",
    "Tribratanews Polri: papeda makanan khas daerah Papua dari sagu. Papeda juga makanan pokok di Maluku dan provinsi-provinsi Papua lain, jadi jawaban ini hanya untuk pertanyaan 'makanan khas Papua', bukan asal tunggal.",
    0.93,
  ),
  dish(
    "coto-makassar", "Coto Makassar", "Sulawesi Selatan",
    ["Coto Makassar", "Coto"],
    "https://makassarkota.go.id/destinasi/4",
    "Pemerintah Kota Makassar: coto Makassar hidangan kuliner tradisional ikonik dari Kota Makassar, Sulawesi Selatan.",
    0.97,
  ),
  dish(
    "ayam-betutu", "Ayam betutu", "Bali",
    ["Ayam betutu", "Betutu"],
    API_2016_GOV,
    "Daftar hidangan tradisional Anugerah Pesona Indonesia 2016 di laman Pemerintah Provinsi Lampung: Ayam Betutu Bali - Bali.",
    0.94,
  ),
  dish(
    "soto-banjar", "Soto Banjar", "Kalimantan Selatan",
    ["Soto Banjar"],
    API_2016_GOV,
    "Daftar hidangan tradisional Anugerah Pesona Indonesia 2016 di laman Pemerintah Provinsi Lampung: Soto Banjar - Kalimantan Selatan.",
    0.94,
  ),
  dish(
    "mie-aceh", "Mie Aceh", "Aceh",
    ["Mie Aceh", "Mi Aceh"],
    "https://perkim.bandaacehkota.go.id/2021/03/30/aminullah-perkenalkan-mie-aceh-pada-tamu-jkpi/",
    "Dinas Perkim Kota Banda Aceh (pemerintah daerah): mie khas Aceh berkuah kari kental, diperkenalkan Wali Kota Banda Aceh sebagai kuliner khas Aceh.",
    0.95,
  ),
  dish(
    "bika-ambon", "Bika ambon", "Sumatera Utara",
    ["Bika ambon", "Bika Ambon Medan"],
    "https://repositori.kemendikdasmen.go.id/5450/1/35.%20Isi%20dan%20Sampul%20Kuliner%20Indonesia%20Barat_0.pdf",
    "Badan Pengembangan dan Pembinaan Bahasa, Kemdikbud (Kuliner Indonesia Barat, 2017): bika ambon dibahas pada bagian Provinsi Sumatra Utara (Medan); namanya merujuk Jalan Ambon di Medan, bukan Kota Ambon.",
    0.95,
  ),
  dish(
    "kerak-telor", "Kerak telor", "DKI Jakarta",
    ["Kerak telor", "Kerak telur"],
    API_2016_GOV,
    "Daftar hidangan tradisional Anugerah Pesona Indonesia 2016 di laman Pemerintah Provinsi Lampung: Kerak Telor Betawi - DKI Jakarta.",
    0.94,
  ),
  dish(
    "rawon", "Rawon", "Jawa Timur",
    ["Rawon"],
    "https://budaya.data.kemdikbud.go.id/wbtb/objek/AA000549",
    "Warisan Budaya Takbenda Kemdikbud (Rawon Nguling Probolinggo, SK 264/M/2018): rawon lauk khas masyarakat Provinsi Jawa Timur.",
    0.97,
  ),
];
