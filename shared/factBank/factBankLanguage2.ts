/**
 * Language fact bank expansion (v1.4.31 category worker, batch 5).
 *
 * - STANDARD_FORM2_FACTS: additional nonstandard spellings -> KBBI standard
 *   form, continuing STANDARD_FORM_FACTS in factBankLanguage.ts (whose 20
 *   entries are not repeated here). Pairs come from the legacy
 *   KATA_BAKU_EBI bank (antri, obyek, hutang, silahkan, cabe, nafas, ...)
 *   plus the common nonstandard forms named for this batch (himbau,
 *   materai, kwitansi, prosentase, tehnologi, musholla, sholat, ...).
 *   Source per record is the KBBI (Kemdikbud) entry of the standard form;
 *   the nonstandard form is the one KBBI cross-references as "bentuk tidak
 *   baku". Deliberately absent because ambiguous or already standard:
 *   "rubah" (a standard word for the animal; only the verb sense maps to
 *   "ubah"), "bis" (standard for the vehicle in common use / ambiguous),
 *   "stasiun", "ijazah", "kapten", "mengkaji", "resepsionis" (already the
 *   standard forms).
 * - SYNONYM2_FACTS / ANTONYM2_FACTS: additional clear pairs from the legacy
 *   SINONIM_ANTONIM_TPA bank, continuing SYNONYM_FACTS / ANTONYM_FACTS.
 *   Synonyms/antonyms almost always have other valid answers, so each
 *   record stores the single most standard pairing and the notes say so;
 *   these must not be treated as the only valid synonym/antonym, and a
 *   multiple-choice question whose options do not contain the stored
 *   answer must abstain (the fact-bank lookup already enforces that).
 *   The ambiguous legacy antonyms flagged in factBankLanguage.ts stay
 *   absent (prominen -> "biasa", skeptis -> "yakin", eviksi, and the
 *   legal terms abolisi/amnesti/grasi/rehabilitasi, whose "antonyms" are
 *   not true opposites); where the legacy bank only held one direction of
 *   a clear pair, the reverse direction is stored instead (menetap ->
 *   nomaden, palsu -> autentik, rutin -> insidental, nyata -> maya).
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

const kbbi = (entry: string): string =>
  `https://kbbi.kemdikbud.go.id/entri/${entry}`;

function standardForm(nonstandard: string, standard: string): FactRecord {
  return {
    entityId: `kata-tidak-baku-${nonstandard.replace(/\s+/g, "-")}`,
    entityName: nonstandard,
    entityType: "NONSTANDARD_WORD",
    relation: "STANDARD_FORM",
    answer: standard,
    answerType: "WORD",
    aliases: [nonstandard],
    source: kbbi(standard.toLowerCase()),
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: `KBBI (Kemdikbud) entri "${standard.toLowerCase()}": bentuk baku; "${nonstandard}" adalah bentuk tidak bakunya.`,
  };
}

export const STANDARD_FORM2_FACTS: FactRecord[] = [
  // Remaining pairs from the legacy KATA_BAKU_EBI bank.
  standardForm("antri", "antre"),
  standardForm("obyek", "objek"),
  standardForm("subyek", "subjek"),
  standardForm("kaos", "kaus"),
  standardForm("kwantitas", "kuantitas"),
  standardForm("diagnosa", "diagnosis"),
  standardForm("efektifitas", "efektivitas"),
  standardForm("faham", "paham"),
  standardForm("berfikir", "berpikir"),
  standardForm("merubah", "mengubah"),
  standardForm("standarisasi", "standardisasi"),
  standardForm("trampil", "terampil"),
  standardForm("lobang", "lubang"),
  standardForm("nafas", "napas"),
  standardForm("hisap", "isap"),
  standardForm("hutang", "utang"),
  standardForm("silahkan", "silakan"),
  standardForm("perduli", "peduli"),
  standardForm("cinderamata", "cenderamata"),
  standardForm("cengkeh", "cengkih"),
  standardForm("cabe", "cabai"),
  standardForm("duren", "durian"),
  standardForm("pondasi", "fondasi"),
  // Common nonstandard forms named for this batch.
  standardForm("himbau", "imbau"),
  standardForm("materai", "meterai"),
  standardForm("kongkrit", "konkret"),
  standardForm("kwitansi", "kuitansi"),
  standardForm("fihak", "pihak"),
  standardForm("fikir", "pikir"),
  standardForm("hipotesa", "hipotesis"),
  standardForm("sintesa", "sintesis"),
  standardForm("prosentase", "persentase"),
  standardForm("komplek", "kompleks"),
  standardForm("tehnologi", "teknologi"),
  standardForm("tauladan", "teladan"),
  standardForm("jendral", "jenderal"),
  standardForm("supir", "sopir"),
  standardForm("musholla", "musala"),
  standardForm("mesjid", "masjid"),
  standardForm("ramadhan", "Ramadan"),
  standardForm("idul fitri", "Idulfitri"),
  standardForm("dzikir", "zikir"),
  standardForm("sholat", "salat"),
  standardForm("wudhu", "wudu"),
  standardForm("ustadz", "ustaz"),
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

export const SYNONYM2_FACTS: FactRecord[] = [
  synonym("imigrasi", "perpindahan masuk", "perpindahan penduduk masuk ke negara lain untuk menetap"),
  synonym("emigrasi", "perpindahan keluar", "perpindahan penduduk keluar dari tanah airnya ke negara lain"),
  synonym("statis", "diam", "dalam keadaan diam, tetap, tidak bergerak/berubah"),
  synonym("dinamis", "bergerak aktif", "penuh semangat dan tenaga, selalu bergerak/menyesuaikan diri"),
  synonym("skeptis", "ragu-ragu", "memandang sesuatu dengan ragu-ragu, tidak mudah percaya"),
  synonym("sporadis", "jarang", "terjadi di sana-sini, terpisah-pisah, tidak beraturan/jarang"),
  synonym("insidental", "sewaktu-waktu", "terjadi hanya pada kesempatan tertentu, sewaktu-waktu"),
  synonym("nadir", "titik terendah", "titik paling rendah di bola langit"),
  synonym("zenit", "titik puncak", "titik di langit tepat tegak lurus di atas pengamat, titik puncak"),
  synonym("anulir", "membatalkan", "menganggap tidak sah, membatalkan keputusan"),
  synonym("amnesti", "pengampunan umum", "pengampunan/penghapusan hukuman oleh presiden kepada sekelompok orang"),
  synonym("rehabilitasi", "pemulihan nama baik", "pemulihan hak, kedudukan, dan nama baik seseorang"),
  synonym("friksi", "pergesekan", "pergesekan; kiasannya perselisihan/perpecahan"),
  synonym("eviksi", "pengusiran", "perampasan hak milik atau pengusiran secara hukum"),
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
    notes: `KBBI (Kemdikbud) entri "${word}": ${gloss}. Antonim lain kadang juga sah; "${answer}" adalah pasangan lawan kata paling baku dari bank lama, bukan satu-satunya jawaban yang benar.`,
  };
}

export const ANTONYM2_FACTS: FactRecord[] = [
  antonym("fusi", "pemisahan", "fusi penggabungan/peleburan menjadi satu, lawannya pemisahan"),
  antonym("sporadis", "rutin", "sporadis jarang/tidak menentu, lawannya rutin/teratur"),
  antonym("mangkus", "gagal", "mangkus mujarab/efektif/berhasil guna, lawannya gagal/tidak berhasil guna"),
  antonym("sangkil", "boros", "sangkil efisien/berdaya guna, lawannya boros/tidak berdaya guna"),
  antonym("insinuasi", "terus terang", "insinuasi sindiran tersembunyi, lawannya terus terang"),
  antonym("galat", "ketepatan", "galat kekeliruan/kesalahan, lawannya ketepatan/kebenaran"),
  antonym("anulir", "mengesahkan", "anulir membatalkan/meniadakan, lawannya mengesahkan/menetapkan"),
  antonym("friksi", "kerukunan", "friksi pergesekan/perselisihan, lawannya kerukunan/perdamaian"),
  // Reverse direction of clear pairs the legacy bank held one way only.
  antonym("menetap", "nomaden", "menetap tinggal tetap di satu tempat, lawannya nomaden berpindah-pindah"),
  antonym("palsu", "autentik", "palsu tiruan/tidak asli, lawannya autentik asli/sah"),
  antonym("rutin", "insidental", "rutin teratur/berkala, lawannya insidental sewaktu-waktu"),
  antonym("nyata", "maya", "nyata benar-benar ada, lawannya maya semu/khayalan"),
  antonym("pemisahan", "fusi", "pemisahan memisah/mencerai, lawannya fusi penggabungan"),
  antonym("boros", "sangkil", "boros berlebih-lebihan memakai, lawannya sangkil efisien/berdaya guna"),
];
