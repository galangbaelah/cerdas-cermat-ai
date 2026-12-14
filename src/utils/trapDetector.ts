/**
 * TRAP QUESTION & TRICK DETECTOR (Cerdas Cermat Engine)
 * Location: src/utils/trapDetector.ts
 *
 * Mendeteksi soal-soal tipuan / jebakan semantik, kekeliruan premis,
 * dan miskonsepsi umum yang sering keluar di babak rebutan cerdas cermat.
 */

export interface TrapCheckResult {
  isTrap: boolean;
  trapType?: 'PREMIS_KELIRU' | 'TRICK_SEMANTIK' | 'MISKONSEPSI_GEOGRAFI' | 'PERBEDAAN_ISTILAH' | 'KATA_BAKU_EYD' | 'KONVERSI_SATUAN';
  warningTitle?: string;
  warningDetail?: string;
  suggestedAnswer?: string;
}

export function detectTrapQuestion(question: string): TrapCheckResult {
  if (!question || typeof question !== 'string') {
    return { isTrap: false };
  }

  const q = question.toLowerCase().trim();

  // 1. Jebakan Musa & Bahtera
  if ((q.includes('musa') || q.includes('nabi musa')) && (q.includes('bahtera') || q.includes('hewan') || q.includes('kapal'))) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Tokoh Keliru',
      warningDetail: 'Yang membuat bahtera dan membawa pasangan hewan adalah Nabi Nuh AS, bukan Nabi Musa.',
      suggestedAnswer: 'Tidak ada / 0 (Yang membawa bahtera adalah Nabi Nuh)',
    };
  }

  // 2. Jebakan Bulan yang Punya 28 Hari
  if (
    q.includes('bulan') &&
    q.includes('28 hari') &&
    !/\b(?:kabisat|persis|tepat|hanya)\b/i.test(q) &&
    /(?:berapa|bulan\s+apa(?:\s+saja)?|manakah\s+bulan|bulan\s+mana(?:\s+saja)?)/i.test(q)
  ) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Trik Semantik',
      warningDetail: 'Semua 12 bulan memiliki setidaknya 28 hari (bukan hanya Februari).',
      suggestedAnswer: 'Semua bulan (12 bulan)',
    };
  }

  // 3. Jebakan Pesawat Jatuh di Perbatasan
  if (q.includes('pesawat') && (q.includes('jatuh') || q.includes('perbatasan')) && (q.includes('korban') || q.includes('makam') || q.includes('kubur'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Korban Selamat',
      warningDetail: 'Korban yang selamat masih hidup dan tidak dimakamkan.',
      suggestedAnswer: 'Tidak dimakamkan (karena selamat/hidup)',
    };
  }

  // 4. Jebakan Menyalip Posisi Kedua
  if (q.includes('menyalip') && (q.includes('posisi kedua') || q.includes('posisi ke-2') || q.includes('juara 2') || q.includes('orang kedua'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Logika Urutan',
      warningDetail: 'Ketika Anda menyalip orang di posisi kedua, Anda menempati posisinya (posisi kedua), bukan pertama.',
      suggestedAnswer: 'Posisi kedua (ke-2)',
    };
  }

  // 5. Jebakan Anak Kelima Mary
  if ((q.includes('ayah mary') || q.includes('ibu mary')) && (q.includes('nana') || q.includes('anak kelima') || q.includes('kelima'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Nama di Soal',
      warningDetail: 'Nama anak kelima sudah disebutkan di awal pertanyaan: Mary.',
      suggestedAnswer: 'Mary',
    };
  }

  // 6. Jebakan Ibu Kota Dunia (Sering Salah Tebak)
  // Capital must be the TARGET: identifier-only mentions ("negara beribu
  // kota Brasilia", target bahasa/mata uang/presiden/benua) must not banner.
  const capitalIsIdentifierOnly =
    /\bberibu\s*kota\b/i.test(q) ||
    /\bnegara\s+yang\s+(?:ber)?ibu\s*kota(?:nya)?\b/i.test(q) ||
    /\b(?:bahasa|mata\s+uang|presiden|perdana\s+menteri|kepala\s+negara|benua|bendera)\b/i.test(q);
  if ((q.includes('ibu kota') || q.includes('ibukota')) && !capitalIsIdentifierOnly) {
    if (q.includes('australia')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Banyak peserta salah menebak Sydney atau Melbourne. Ibu kota resmi Australia adalah Canberra.',
        suggestedAnswer: 'Canberra',
      };
    }
    if (q.includes('brazil') || q.includes('brasil')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Bukan Rio de Janeiro atau Sao Paulo. Ibu kota Brasil adalah Brasilia.',
        suggestedAnswer: 'Brasilia',
      };
    }
    if (q.includes('turki') || q.includes('turkiye')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Bukan Istanbul. Ibu kota resmi Turki adalah Ankara.',
        suggestedAnswer: 'Ankara',
      };
    }
    if (q.includes('kanada') || q.includes('canada')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Bukan Toronto atau Vancouver. Ibu kota Kanada adalah Ottawa.',
        suggestedAnswer: 'Ottawa',
      };
    }
    if (q.includes('swiss') || q.includes('switzerland')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Bukan Zurich atau Jenewa. Ibu kota de facto Swiss adalah Bern.',
        suggestedAnswer: 'Bern',
      };
    }
    if (q.includes('amerika serikat') || /\b(?:usa|u\.s\.a|u\.s)\b/i.test(q)) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Miskonsepsi Geografi',
        warningDetail: 'Bukan New York City. Ibu kota Amerika Serikat adalah Washington D.C.',
        suggestedAnswer: 'Washington D.C.',
      };
    }
    if (q.includes('kazakhstan')) {
      return {
        isTrap: true,
        trapType: 'MISKONSEPSI_GEOGRAFI',
        warningTitle: 'Pembaruan Nama Kota',
        warningDetail: 'Sempat diubah menjadi Nur-Sultan (2019-2022), kini resmi kembali bernama Astana.',
        suggestedAnswer: 'Astana',
      };
    }
  }

  // 7. Jebakan Pembaruan Provinsi Indonesia (38 Provinsi)
  if ((q.includes('jumlah provinsi') || q.includes('berapa provinsi')) && q.includes('indonesia')) {
    return {
      isTrap: true,
      trapType: 'MISKONSEPSI_GEOGRAFI',
      warningTitle: 'Pembaruan Data 2022-2026',
      warningDetail: 'Bukan 34 provinsi lagi. Sejak pemekaran 4 provinsi baru di Papua pada 2022, Indonesia memiliki 38 provinsi.',
      suggestedAnswer: '38 Provinsi',
    };
  }

  // 8. Jebakan Hari Lahir vs Hari Kesaktian Pancasila
  if (q.includes('pancasila')) {
    if (q.includes('lahir') || q.includes('kelahiran')) {
      return {
        isTrap: true,
        trapType: 'PERBEDAAN_ISTILAH',
        warningTitle: 'Perbedaan Hari Pancasila',
        warningDetail: 'Hari Lahir Pancasila adalah 1 Juni (Pidato Soekarno 1945). Jangan tertukar dengan Hari Kesaktian Pancasila (1 Oktober).',
        suggestedAnswer: '1 Juni',
      };
    }
    if (q.includes('kesaktian')) {
      return {
        isTrap: true,
        trapType: 'PERBEDAAN_ISTILAH',
        warningTitle: 'Perbedaan Hari Pancasila',
        warningDetail: 'Hari Kesaktian Pancasila adalah 1 Oktober (Peringatan pasca G30S). Jangan tertukar dengan Hari Lahir Pancasila (1 Juni).',
        suggestedAnswer: '1 Oktober',
      };
    }
  }

  // 9. Konversi Satuan Tradisional Indonesia
  if (q.includes('gross') && (q.includes('berapa buah') || q.includes('berapa lusin') || q.includes('berapa biji'))) {
    return {
      isTrap: true,
      trapType: 'KONVERSI_SATUAN',
      warningTitle: 'Konversi Satuan Tradisional',
      warningDetail: '1 Gross = 144 buah = 12 lusin.',
      suggestedAnswer: '144 buah (12 lusin)',
    };
  }
  if (q.includes('kodi') && (q.includes('berapa buah') || q.includes('berapa lembar') || q.includes('berapa helai') || q.includes('berapa potong'))) {
    return {
      isTrap: true,
      trapType: 'KONVERSI_SATUAN',
      warningTitle: 'Konversi Satuan Tradisional',
      warningDetail: '1 Kodi = 20 buah / helai / lembar (sering digunakan untuk pakaian/tekstil).',
      suggestedAnswer: '20 buah / helai',
    };
  }
  if (q.includes('rim') && (q.includes('berapa lembar') || q.includes('berapa kertas'))) {
    return {
      isTrap: true,
      trapType: 'KONVERSI_SATUAN',
      warningTitle: 'Konversi Satuan Kertas',
      warningDetail: '1 Rim kertas standar internasional = 500 lembar.',
      suggestedAnswer: '500 lembar',
    };
  }

  // 10. Kata Baku EYD V
  const eydPairs: Record<string, string> = {
    apotik: 'Apotek',
    praktek: 'Praktik',
    antri: 'Antre',
    sekedar: 'Sekadar',
    resiko: 'Risiko',
    nasehat: 'Nasihat',
    silahkan: 'Silakan',
    ijin: 'Izin',
    jaman: 'Zaman',
    kwalitas: 'Kualitas',
    analisa: 'Analisis',
    obyek: 'Objek',
    subyek: 'Subjek',
    cabe: 'Cabai',
    aktifitas: 'Aktivitas',
    kreatifitas: 'Kreativitas',
  };

  for (const [nonBaku, baku] of Object.entries(eydPairs)) {
    if ((q.includes('kata baku') || q.includes('manakah yang baku') || q.includes('ejaan yang benar') || q.includes('penulisan yang benar')) && (q.includes(nonBaku) || q.includes(baku.toLowerCase()))) {
      return {
        isTrap: true,
        trapType: 'KATA_BAKU_EYD',
        warningTitle: 'Kaidah Kata Baku (KBBI / EYD V)',
        warningDetail: `Bentuk yang baku menurut KBBI adalah '${baku}' (bukan '${nonBaku}').`,
        suggestedAnswer: baku,
      };
    }
  }

  return { isTrap: false };
}
