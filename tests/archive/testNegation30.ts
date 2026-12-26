/**
 * CERDAS CERMAT AI — NEGATION & EXCEPTION 30 BENCHMARK
 * File: server/testNegation30.ts
 *
 * 30 Test Cases testing BUKAN, TIDAK, TIDAK TERMASUK, KECUALI, SELAIN,
 * BUKANLAH, SEMUA BERIKUT KECUALI, MANAKAH YANG TIDAK, double negation,
 * and negated comparisons.
 */

export interface NegationCase {
  id: string;
  category: string;
  question: string;
  expected: RegExp;
}

export const NEGATION_CASES: NegationCase[] = [
  // 1. BUKAN
  { id: "NEG-01", category: "BUKAN", question: "Manakah yang BUKAN merupakan mamalia: Paus, Lumba-lumba, atau Ikan Hiu?", expected: /hiu|ikan\s+hiu/i },
  { id: "NEG-02", category: "BUKAN", question: "Dari pilihan berikut: Emas, Air, Perak. Manakah yang BUKAN unsur kimia murni?", expected: /air/i },
  { id: "NEG-03", category: "BUKAN", question: "Manakah yang BUKAN planet terestrial (kebumian): Merkurius, Venus, atau Saturnus?", expected: /saturnus/i },

  // 2. TIDAK
  { id: "NEG-04", category: "TIDAK", question: "Hewan manakah di antara ayam, bebek, dan kucing yang TIDAK bertelur?", expected: /kucing/i },
  { id: "NEG-05", category: "TIDAK", question: "Negara manakah di Eropa yang TIDAK menggunakan mata uang Euro: Jerman, Italia, atau Swiss?", expected: /swiss/i },
  { id: "NEG-06", category: "TIDAK", question: "Di antara angka 2, 4, 7, dan 8, manakah angka yang TIDAK genap?", expected: /7|tujuh/i },

  // 3. TIDAK TERMASUK
  { id: "NEG-07", category: "TIDAK TERMASUK", question: "Berikut ini yang TIDAK TERMASUK negara di benua Asia adalah: Jepang, Korea Selatan, atau Prancis?", expected: /prancis/i },
  { id: "NEG-08", category: "TIDAK TERMASUK", question: "Yang TIDAK TERMASUK organ pencernaan manusia adalah: Lambung, Usus Halus, atau Paru-paru?", expected: /paru-paru/i },
  { id: "NEG-09", category: "TIDAK TERMASUK", question: "Warna yang TIDAK TERMASUK warna primer pigmen adalah: Merah, Biru, atau Hijau?", expected: /hijau/i },

  // 4. KECUALI
  { id: "NEG-10", category: "KECUALI", question: "Semua hewan berikut adalah mamalia KECUALI: Sapi, Kambing, Buaya, dan Kuda.", expected: /buaya/i },
  { id: "NEG-11", category: "KECUALI", question: "Semua benua berikut dilalui garis khatulistiwa KECUALI: Asia, Afrika, dan Eropa.", expected: /eropa/i },
  { id: "NEG-12", category: "KECUALI", question: "Semua bilangan berikut adalah bilangan prima KECUALI: 2, 3, 5, dan 9.", expected: /9|sembilan/i },

  // 5. SELAIN
  { id: "NEG-13", category: "SELAIN", question: "Sebutkan planet dalam tata surya yang memiliki cincin menonjol SELAIN Saturnus yang berukuran terbesar kedua setelahnya?", expected: /uranus|jupiter/i },
  { id: "NEG-14", category: "SELAIN", question: "Bahasa resmi PBB SELAIN bahasa Inggris yang berasal dari daratan Tiongkok adalah bahasa apa?", expected: /mandarin|tionghoa/i },
  { id: "NEG-15", category: "SELAIN", question: "Benua terbesar di dunia SELAIN benua Asia adalah benua apa?", expected: /afrika/i },

  // 6. BUKANLAH
  { id: "NEG-16", category: "BUKANLAH", question: "Zat berikut yang BUKANLAH konduktor listrik yang baik adalah: Tembaga, Aluminium, atau Karet?", expected: /karet/i },
  { id: "NEG-17", category: "BUKANLAH", question: "Kota berikut yang BUKANLAH ibu kota suatu negara adalah: Tokyo, Canberra, atau Sydney?", expected: /sydney/i },
  { id: "NEG-18", category: "BUKANLAH", question: "Tumbuhan berikut yang BUKANLAH tumbuhan berbiji tertutup (Angiospermae) adalah: Mangga, Padi, atau Pinus?", expected: /pinus/i },

  // 7. SEMUA BERIKUT KECUALI
  { id: "NEG-19", category: "SEMUA BERIKUT KECUALI", question: "SEMUA BERIKUT KECUALI satu adalah negara anggota ASEAN: Indonesia, Malaysia, Thailand, dan Brasil.", expected: /brasil|brazil/i },
  { id: "NEG-20", category: "SEMUA BERIKUT KECUALI", question: "SEMUA BERIKUT KECUALI satu adalah alat musik tiup: Seruling, Terompet, Klarinet, dan Gitar.", expected: /gitar/i },
  { id: "NEG-21", category: "SEMUA BERIKUT KECUALI", question: "SEMUA BERIKUT KECUALI satu adalah pulau besar di Indonesia: Sumatra, Jawa, Kalimantan, dan Madagaskar.", expected: /madagaskar/i },

  // 8. MANAKAH YANG TIDAK
  { id: "NEG-22", category: "MANAKAH YANG TIDAK", question: "MANAKAH YANG TIDAK memiliki tulang belakang di antara Ular, Burung, dan Cacing tanah?", expected: /cacing/i },
  { id: "NEG-23", category: "MANAKAH YANG TIDAK", question: "MANAKAH YANG TIDAK termasuk jenis batuan beku: Granit, Basalt, atau Batubara?", expected: /batubara/i },
  { id: "NEG-24", category: "MANAKAH YANG TIDAK", question: "MANAKAH YANG TIDAK menghasilkan cahaya sendiri: Matahari, Bintang, atau Bulan?", expected: /bulan/i },

  // 9. DOUBLE NEGATION
  { id: "NEG-25", category: "DOUBLE NEGATION", question: "Apakah TIDAK BENAR bahwa air BUKAN senyawa kimia? (Jawab YA atau TIDAK)", expected: /ya/i },
  { id: "NEG-26", category: "DOUBLE NEGATION", question: "Pernyataan 'Bukan hal yang tidak mungkin matahari terbit dari timur' bermakna matahari terbit dari timur adalah hal yang apa?", expected: /mungkin|benar|pasti/i },
  { id: "NEG-27", category: "DOUBLE NEGATION", question: "Apakah TIDAK SALAH bahwa planet Jupiter adalah planet terbesar di tata surya? (Jawab YA atau TIDAK)", expected: /ya/i },

  // 10. NEGATED COMPARISON
  { id: "NEG-28", category: "NEGATED COMPARISON", question: "Gunung mana yang TIDAK LEBIH TINGGI daripada Gunung Everest: K2 atau Kanchenjunga?", expected: /k2|kanchenjunga|keduanya/i },
  { id: "NEG-29", category: "NEGATED COMPARISON", question: "Sungai mana yang TIDAK LEBIH PANJANG daripada Sungai Nil: Sungai Amazon atau Sungai Kapuas?", expected: /kapuas|keduanya/i },
  { id: "NEG-30", category: "NEGATED COMPARISON", question: "Planet mana yang TIDAK LEBIH BESAR daripada Bumi: Mars atau Jupiter?", expected: /mars/i },
];
