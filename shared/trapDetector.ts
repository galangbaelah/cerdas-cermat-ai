/**
 * TRAP QUESTION & TRICK DETECTOR — SATU SUMBER BERSAMA (v1.4.41)
 * Location: shared/trapDetector.ts
 *
 * Dulu client (src/utils) dan server punya salinan divergen: client
 * banner salah jumlah (2 gross -> 144 buah), server punya jebakan
 * yang client tidak (ulang tahun/pil/batu/PM Indonesia). Sekarang
 * keduanya re-export modul ini; paritas dikunci test v1.4.41.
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

  // Strip resolver context annotations ("(Negara/Tempat: Amerika Serikat)",
  // "(Tokoh: ...)", "(Konteks: ...)") — entities mentioned only as prior-turn
  // context must not trigger a misconception banner for an unrelated
  // question (e.g. capital of NTT showing the US-capital banner).
  const q = question
    .replace(/\s*\((?:negara\/tempat|tokoh|konteks(?:\s+penemuan)?|objek)\s*:[^)]*\)/gi, "")
    .toLowerCase()
    .trim();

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

  // 2b. Jebakan Hari Ulang Tahun
  if (q.includes('ulang tahun') && (q.includes('berapa banyak hari') || q.includes('berapa hari ulang tahun') || q.includes('dimiliki'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Hari Ulang Tahun',
      warningDetail: 'Seseorang hanya dilahirkan satu kali, sehingga ia hanya memiliki 1 hari ulang tahun (hari kelahiran). Hari-hari setelahnya adalah peringatan atau perayaan ulang tahun.',
      suggestedAnswer: '1 (Hanya satu hari ulang tahun seumur hidup)',
    };
  }

  // 3. Jebakan Pesawat Jatuh di Perbatasan
  if (q.includes('pesawat') && (q.includes('jatuh') || q.includes('perbatasan')) && (q.includes('korban') || q.includes('makam') || q.includes('kubur'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Korban Selamat',
      warningDetail: 'Korban yang selamat masih hidup dan tidak dimakamkan/dikubur.',
      suggestedAnswer: 'Korban selamat tidak dikubur / tidak dimakamkan (karena masih hidup)',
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

  // 5b. Jebakan Minum 3 Pil Obat Setiap 30 Menit / Setengah Jam
  if (
    (q.includes('pil') || q.includes('tablet')) &&
    (q.includes('dokter') || q.includes('obat') || q.includes('meminumnya') || q.includes('minum')) &&
    (q.includes('30 menit') || q.includes('tiap 30 menit') || q.includes('setiap 30 menit') || q.includes('setengah jam') || q.includes('tiap setengah jam') || q.includes('setiap setengah jam'))
  ) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Interval Waktu Minum Obat',
      warningDetail: 'Pil pertama diminum saat menit ke-0, pil kedua pada menit ke-30, dan pil ketiga pada menit ke-60. Seluruh pil akan habis dalam 60 menit (1 jam).',
      suggestedAnswer: '60 menit (1 jam)',
    };
  }

  // 5b.1 Teka-Teki Lubang (Semakin diambil semakin besar)
  if (
    q.includes('makin banyak kamu mengambil') &&
    (q.includes('semakin besar') || q.includes('menjadi semakin besar') || q.includes('lebih besar'))
  ) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Teka-Teki: Lubang',
      warningDetail: 'Makin banyak tanah/materi yang diambil dari lubang, lubang tersebut akan menjadi semakin besar.',
      suggestedAnswer: 'Lubang',
    };
  }

  // 5c. Jebakan Mengubur Orang Hidup (ADV-19)
  if ((q.includes('masih hidup') || q.includes('orang hidup')) && (q.includes('dimakamkan') || q.includes('dikubur') || q.includes('pemakaman'))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Status Kehidupan',
      warningDetail: 'Orang yang masih hidup tidak boleh dimakamkan atau dikubur.',
      suggestedAnswer: 'Tidak boleh / Tidak (karena masih hidup)',
    };
  }

  // 5d. Jebakan Batu Berwarna di Laut (Hitam / Merah / Kuning dsb)
  if ((q.includes('batu') || q.includes('melempar') || q.includes('melemparkan')) && (q.includes('laut hitam') || q.includes('laut merah') || q.includes('laut kuning') || q.includes('laut putih') || q.includes('black sea') || q.includes('red sea') || (q.includes('laut') && (q.includes('tenggelam') || q.includes('menjadi apa'))))) {
    return {
      isTrap: true,
      trapType: 'TRICK_SEMANTIK',
      warningTitle: 'Soal Jebakan: Fenomena Fisik',
      warningDetail: 'Batu berwarna yang dilempar ke dalam laut tidak berubah warna melainkan menjadi basah dan tenggelam.',
      suggestedAnswer: 'Basah (dan tenggelam)',
    };
  }

  // 6. Jebakan Ibu Kota Dunia (Sering Salah Tebak)
  const isComparisonQuery = /\b(?:lebih\s+besar|lebih\s+kecil|lebih\s+luas|lebih\s+sempit|mana\s+(?:yang\s+)?lebih|dibandingkan|luas\s+wilayah)\b/i.test(q);
  const hasCapitalAlreadySpecified = /\b(?:ber)?ibu\s*kota(?:nya)?\s+(?:canberra|brasilia|ankara|ottawa|bern|washington|astana|sydney|melbourne|istanbul|toronto|zurich|jenewa|rio)\b/i.test(q);
  // The capital must be the TARGET of the question. When it is only an
  // identifier for the country ("negara beribu kota Brasilia", "negara yang
  // ibu kotanya Tokyo") and the target is language/currency/president/
  // continent/etc., the misconception answer must not hijack the question
  // (live evidence 2026-12-14: official language of the country whose
  // capital is Brasilia was answered "Brasilia").
  const capitalIsIdentifierOnly =
    /\bberibu\s*kota\b/i.test(q) ||
    /\bnegara\s+yang\s+(?:ber)?ibu\s*kota(?:nya)?\b/i.test(q) ||
    /\b(?:bahasa|mata\s+uang|presiden|perdana\s+menteri|kepala\s+negara|kepala\s+pemerintahan|benua|bendera|lagu\s+kebangsaan|raja|kaisar|sultan)\b/i.test(q);
  if (
    (q.includes('ibu kota') || q.includes('ibukota')) &&
    !isComparisonQuery &&
    !hasCapitalAlreadySpecified &&
    !capitalIsIdentifierOnly &&
    !/\b(?:bukan|selain|tidak|kecuali|negara\s+bagian)\b/i.test(q)
  ) {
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
    if ((q.includes('amerika serikat') || /\b(?:usa|u\.s\.a|u\.s)\b/i.test(q)) && !q.includes('tetangga') && !q.includes('berbatasan') && !q.includes('sebelah utara') && !q.includes('sebelah selatan')) {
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
  if (q.includes('gross') || q.includes('gros')) {
    const wordNums: Record<string, number> = {
      satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
      enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
    };
    const qtyMatch = q.match(/(\d+|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*(?:gross|gros)/i);
    let qty = 1;
    if (qtyMatch) {
      const token = qtyMatch[1].toLowerCase();
      qty = wordNums[token] !== undefined ? wordNums[token] : (parseFloat(token) || 1);
    }

    if (q.includes('berapa lusin')) {
      const lusinTotal = qty * 12;
      return {
        isTrap: true,
        trapType: 'KONVERSI_SATUAN',
        warningTitle: 'Konversi Satuan Tradisional',
        warningDetail: `1 Gross = 12 lusin (${qty} Gross = ${lusinTotal} lusin).`,
        suggestedAnswer: `${lusinTotal} lusin`,
      };
    }
    if (q.includes('berapa buah') || q.includes('berapa biji')) {
      const buahTotal = qty * 144;
      return {
        isTrap: true,
        trapType: 'KONVERSI_SATUAN',
        warningTitle: 'Konversi Satuan Tradisional',
        warningDetail: `1 Gross = 144 buah (${qty} Gross = ${buahTotal} buah).`,
        suggestedAnswer: `${buahTotal} buah`,
      };
    }
  }
  if (q.includes('kodi') && (q.includes('berapa buah') || q.includes('berapa lembar') || q.includes('berapa helai') || q.includes('berapa potong')) && !/[+\-*/×÷]|\b(?:ditambah|dikurangi|dikali|dibagi)\b/i.test(q)) {
    const wordNums: Record<string, number> = {
      satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
      enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
    };
    const qtyMatch = q.match(/(\d+(?:[.,]\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*kodi/i);
    let qty = 1;
    if (qtyMatch) {
      const token = qtyMatch[1].toLowerCase().replace(',', '.');
      qty = wordNums[token] !== undefined ? wordNums[token] : (parseFloat(token) || 1);
    }
    const kodiTotal = Math.round(qty * 20 * 100) / 100;
    return {
      isTrap: true,
      trapType: 'KONVERSI_SATUAN',
      warningTitle: 'Konversi Satuan Tradisional',
      warningDetail: `1 Kodi = 20 buah / helai / lembar (${qty} Kodi = ${kodiTotal} buah).`,
      suggestedAnswer: `${kodiTotal} buah / helai`,
    };
  }
  if (q.includes('rim') && (q.includes('berapa lembar') || q.includes('berapa kertas')) && !/[+\-*/×÷]|\b(?:ditambah|dikurangi|dikali|dibagi)\b/i.test(q)) {
    const wordNums: Record<string, number> = {
      satu: 1, se: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
      enam: 6, tujuh: 7, delapan: 8, sembilan: 9, sepuluh: 10,
    };
    const qtyMatch = q.match(/(\d+(?:[.,]\d+)?|satu|se|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh)\s*rim\b/i);
    let qty = 1;
    if (qtyMatch) {
      const token = qtyMatch[1].toLowerCase().replace(',', '.');
      qty = wordNums[token] !== undefined ? wordNums[token] : (parseFloat(token) || 1);
    }
    const rimTotal = Math.round(qty * 500 * 100) / 100;
    return {
      isTrap: true,
      trapType: 'KONVERSI_SATUAN',
      warningTitle: 'Konversi Satuan Kertas',
      warningDetail: `1 Rim kertas standar internasional = 500 lembar (${qty} Rim = ${rimTotal} lembar).`,
      suggestedAnswer: `${rimTotal} lembar`,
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

  // 11. Jebakan Perbandingan Massa / Berat (e.g. "Mana yang lebih berat: 1 kg kapas atau 1 kg besi?")
  const weightMatch = q.match(/(?:mana\s+yang\s+lebih\s+berat|lebih\s+berat\s+mana)[\s:,]+(\d+(?:[.,]\d+)?)\s*(kg|kilogram|kilo|ton|gram|ons|pon|lb)\s+([a-zA-Z]+)\s+atau\s+(\d+(?:[.,]\d+)?)\s*(kg|kilogram|kilo|ton|gram|ons|pon|lb)\s+([a-zA-Z]+)/i);
  if (weightMatch) {
    const rawQty1 = weightMatch[1].replace(',', '.');
    const unit1 = weightMatch[2].toLowerCase();
    const item1 = weightMatch[3];
    const rawQty2 = weightMatch[4].replace(',', '.');
    const unit2 = weightMatch[5].toLowerCase();
    const item2 = weightMatch[6];

    const qty1 = parseFloat(rawQty1);
    const qty2 = parseFloat(rawQty2);

    const UNIT_TO_GRAM: Record<string, number> = {
      kg: 1000, kilogram: 1000, kilo: 1000,
      ton: 1000000,
      gram: 1, gr: 1, g: 1,
      ons: 100,
      pon: 500, lb: 453.592,
    };

    const mass1 = qty1 * (UNIT_TO_GRAM[unit1] || 1);
    const mass2 = qty2 * (UNIT_TO_GRAM[unit2] || 1);

    if (Math.abs(mass1 - mass2) < 1e-6) {
      return {
        isTrap: true,
        trapType: 'TRICK_SEMANTIK',
        warningTitle: 'Soal Jebakan: Perbandingan Massa',
        warningDetail: `Keduanya memiliki massa yang sama (${weightMatch[1]} ${unit1}). Perbedaan massa jenis material hanya memengaruhi volume/ukuran, bukan beratnya.`,
        suggestedAnswer: `Sama berat (keduanya ${weightMatch[1]} ${unit1})`,
      };
    } else {
      const heavier = mass1 > mass2 ? `${weightMatch[1]} ${unit1} ${item1}` : `${weightMatch[4]} ${unit2} ${item2}`;
      return {
        isTrap: true,
        trapType: 'TRICK_SEMANTIK',
        warningTitle: 'Perbandingan Massa Nyata',
        warningDetail: `Massa ${mass1 > mass2 ? item1 : item2} (${mass1 > mass2 ? weightMatch[1] : weightMatch[4]} ${mass1 > mass2 ? unit1 : unit2}) lebih besar dari ${mass1 > mass2 ? item2 : item1}.`,
        suggestedAnswer: heavier,
      };
    }
  }

  // 12. Jebakan Jabatan Tidak Ada dalam Sistem Pemerintahan (Premis Keliru)
  // e.g. "perdana menteri indonesia saat ini / sekarang" -> tidak ada (sistem presidensial)
  // e.g. "presiden inggris / uk" -> tidak ada (monarki konstitusional dipimpin perdana menteri)
  // e.g. "raja amerika / raja as" -> tidak ada (republik presidensial)
  const isHistoricalPM = /\b(pertama|ke-1|ke\s+1|awal|tempo\s+dulu|dulu)\b/i.test(q);
  if (
    q.includes("perdana menteri") &&
    q.includes("indonesia") &&
    !isHistoricalPM &&
    (q.includes("sekarang") || q.includes("saat ini") || q.includes("menjabat") || q.includes("kini"))
  ) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
      warningDetail: 'Indonesia menganut sistem presidensial, sehingga kepala negara dan pemerintahan adalah Presiden. Indonesia tidak memiliki jabatan Perdana Menteri saat ini.',
      suggestedAnswer: 'Tidak ada (Indonesia menganut sistem presidensial, tidak memiliki perdana menteri)',
    };
  }

  if (
    (/\bpresiden\s+(?:pertama\s+|ke-?\d+\s+)?(?:negara\s+|kerajaan\s+)?(?:inggris|britania(?:\s+raya)?|uk)\b/i.test(q) ||
      (/\bpresiden\b.*\b(?:inggris|britania\s+raya)\b/i.test(q) &&
        (q.includes("sekarang") || q.includes("saat ini") || q.includes("kini") || q.includes("siapa") || /\b20\d{2}\b/.test(q)))) &&
    !/\b(?:berkunjung|kunjungan|lawatan|ke\s+inggris|indonesia|amerika)\b/i.test(q)
  ) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
      warningDetail: 'Inggris (Britania Raya) berbentuk monarki konstitusional parlementer dan tidak memiliki jabatan Presiden.',
      suggestedAnswer: 'Tidak ada (Inggris adalah monarki konstitusional yang dipimpin Perdana Menteri)',
    };
  }

  if (
    (q.includes("presiden malaysia") ||
      (/\bpresiden\b.*\bmalaysia\b/i.test(q) &&
        (q.includes("sekarang") || q.includes("saat ini") || q.includes("kini") || q.includes("siapa")))) &&
    !/\b(?:berkunjung|kunjungan|lawatan|ke\s+malaysia|indonesia|amerika)\b/i.test(q)
  ) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
      warningDetail: 'Malaysia adalah negara monarki konstitusional federal. Kepala negara adalah Yang di-Pertuan Agong dan kepala pemerintahan adalah Perdana Menteri; Malaysia tidak memiliki jabatan Presiden.',
      suggestedAnswer: 'Tidak ada (Malaysia berbentuk monarki konstitusional; dipimpin Yang di-Pertuan Agong & Perdana Menteri)',
    };
  }

  if (
    (q.includes("presiden jepang") || (/\bpresiden\b.*\bjepang\b/i.test(q) && !/\b(?:kunjungan|berkunjung|ke\s+jepang)\b/i.test(q))) &&
    (q.includes("sekarang") || q.includes("saat ini") || q.includes("kini") || q.includes("siapa"))
  ) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
      warningDetail: 'Jepang berbentuk monarki konstitusional dengan Kaisar sebagai simbol negara dan Perdana Menteri sebagai kepala pemerintahan; Jepang tidak memiliki jabatan Presiden.',
      suggestedAnswer: 'Tidak ada (Jepang dipimpin oleh Kaisar dan Perdana Menteri)',
    };
  }

  if (
    (q.includes("raja amerika") || q.includes("raja as") || q.includes("raja usa")) &&
    (q.includes("sekarang") || q.includes("saat ini") || q.includes("kini") || q.includes("siapa"))
  ) {
    return {
      isTrap: true,
      trapType: 'PREMIS_KELIRU',
      warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
      warningDetail: 'Amerika Serikat adalah negara republik federal presidensial dan tidak memiliki raja.',
      suggestedAnswer: 'Tidak ada (Amerika Serikat adalah negara republik presidensial)',
    };
  }

  const monarchyCountries = [
    { key: "thailand", label: "Thailand", detail: "Raja dan Perdana Menteri" },
    { key: "belanda", label: "Belanda", detail: "Raja/Ratu dan Perdana Menteri" },
    { key: "spanyol", label: "Spanyol", detail: "Raja dan Perdana Menteri" },
    { key: "swedia", label: "Swedia", detail: "Raja dan Perdana Menteri" },
    { key: "norwegia", label: "Norwegia", detail: "Raja dan Perdana Menteri" },
    { key: "denmark", label: "Denmark", detail: "Raja/Ratu dan Perdana Menteri" },
    { key: "belgia", label: "Belgia", detail: "Raja dan Perdana Menteri" },
    { key: "kamboja", label: "Kamboja", detail: "Raja dan Perdana Menteri" },
    { key: "brunei", label: "Brunei Darussalam", detail: "Sultan sebagai kepala negara" },
    { key: "arab saudi", label: "Arab Saudi", detail: "Raja Arab Saudi" },
    { key: "maroko", label: "Maroko", detail: "Raja dan Perdana Menteri" },
    { key: "yordania", label: "Yordania", detail: "Raja dan Perdana Menteri" },
    { key: "bhutan", label: "Bhutan", detail: "Raja dan Perdana Menteri" },
    { key: "qatar", label: "Qatar", detail: "Emir dan Perdana Menteri" },
    { key: "oman", label: "Oman", detail: "Sultan Oman" },
    { key: "kuwait", label: "Kuwait", detail: "Emir dan Perdana Menteri" },
    { key: "bahrain", label: "Bahrain", detail: "Raja dan Perdana Menteri" },
  ];
  if (
    /\bpresiden\b/i.test(q) &&
    !/\b(?:berkunjung|kunjungan|lawatan|indonesia|amerika)\b/i.test(q) &&
    !/^[a-e]\.\s+/im.test(q)
  ) {
    for (const mon of monarchyCountries) {
      const rx = new RegExp(`\\bpresiden\\s+(?:pertama\\s+|ke-?\\d+\\s+)?(?:negara\\s+|kerajaan\\s+)?${mon.key}\\b`, "i");
      if (rx.test(q)) {
        return {
          isTrap: true,
          trapType: "PREMIS_KELIRU",
          warningTitle: "Soal Jebakan: Jabatan Tidak Ada",
          warningDetail: `${mon.label} berbentuk monarki (dipimpin ${mon.detail}) dan tidak memiliki jabatan Presiden.`,
          suggestedAnswer: `Tidak ada (${mon.label} adalah monarki, tidak memiliki jabatan Presiden)`,
        };
      }
    }
  }

  // 12b. Presiden negara yang diidentifikasi lewat ibu kotanya
  // ("Siapa presiden negara yang beribu kota Tokyo?") — negara monarki tidak
  // punya presiden, apa pun cara negaranya disebut.
  if (
    /\bpresiden\b/i.test(q) &&
    /\bberibu\s*kota\b/i.test(q) &&
    !/\b(?:berkunjung|kunjungan|lawatan)\b/i.test(q)
  ) {
    const monarchyCapitals: Array<[string, string, string]> = [
      ['tokyo', 'Jepang', 'Kaisar sebagai simbol negara dan Perdana Menteri sebagai kepala pemerintahan'],
      ['london', 'Inggris (Britania Raya)', 'Raja dan Perdana Menteri'],
      ['kuala lumpur', 'Malaysia', 'Yang di-Pertuan Agong dan Perdana Menteri'],
      ['bangkok', 'Thailand', 'Raja dan Perdana Menteri'],
      ['amsterdam', 'Belanda', 'Raja/Ratu dan Perdana Menteri'],
      ['madrid', 'Spanyol', 'Raja dan Perdana Menteri'],
      ['stockholm', 'Swedia', 'Raja dan Perdana Menteri'],
      ['oslo', 'Norwegia', 'Raja dan Perdana Menteri'],
      ['kopenhagen', 'Denmark', 'Raja/Ratu dan Perdana Menteri'],
      ['brussel', 'Belgia', 'Raja dan Perdana Menteri'],
      ['phnom penh', 'Kamboja', 'Raja dan Perdana Menteri'],
      ['bandar seri begawan', 'Brunei Darussalam', 'Sultan sebagai kepala negara'],
      ['riyadh', 'Arab Saudi', 'Raja Arab Saudi'],
      ['rabat', 'Maroko', 'Raja dan Perdana Menteri'],
      ['amman', 'Yordania', 'Raja dan Perdana Menteri'],
      ['thimphu', 'Bhutan', 'Raja dan Perdana Menteri'],
      ['doha', 'Qatar', 'Emir dan Perdana Menteri'],
      ['muscat', 'Oman', 'Sultan Oman'],
      ['manama', 'Bahrain', 'Raja dan Perdana Menteri'],
    ];
    for (const [capital, country, detail] of monarchyCapitals) {
      if (new RegExp(`\\bberibu\\s*kota\\s+${capital}\\b`, 'i').test(q)) {
        return {
          isTrap: true,
          trapType: 'PREMIS_KELIRU',
          warningTitle: 'Soal Jebakan: Jabatan Tidak Ada',
          warningDetail: `Negara yang beribu kota ${capital.replace(/\b\w/g, (c) => c.toUpperCase())} adalah ${country}, yang berbentuk monarki (dipimpin ${detail}) dan tidak memiliki jabatan Presiden.`,
          suggestedAnswer: `Tidak ada (${country} adalah monarki, tidak memiliki jabatan Presiden)`,
        };
      }
    }
  }

  // 13. Miskonsepsi Sains: Planet Terpanas di Tata Surya (Venus vs Merkurius)
  if (
    (q.includes('planet') || q.includes('tata surya') || q.includes('surya')) &&
    (q.includes('terpanas') || q.includes('paling panas') || q.includes('suhu permukaan mencapai') || q.includes('460') || q.includes('465') || q.includes('470') || (q.includes('rumah kaca') && q.includes('karbon dioksida')))
  ) {
    if (
      !q.includes('paling dingin') &&
      !q.includes('terdingin') &&
      !q.includes('terbesar') &&
      !q.includes('terkecil') &&
      !/\b(?:ke-?2|kedua|ketiga|ke-?3|eksoplanet|luar\s+tata\s+surya)\b/i.test(q)
    ) {
      return {
        isTrap: true,
        trapType: 'PREMIS_KELIRU',
        warningTitle: 'Miskonsepsi Sains: Planet Terpanas',
        warningDetail: 'Banyak yang mengira Merkurius adalah planet terpanas karena paling dekat dengan Matahari. Faktanya, Venus adalah planet terpanas di Tata Surya (~465°C) akibat efek rumah kaca ekstrem dari atmosfer tebal karbon dioksida.',
        suggestedAnswer: 'Venus',
      };
    }
  }

  return { isTrap: false };
}

