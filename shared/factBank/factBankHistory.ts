/**
 * History / national-culture fact bank (v1.4.28 batch 2).
 *
 * Migrated from the legacy banks in localGeneralKnowledge.ts
 * (LAGU_NASIONAL, NOVEL_AUTHORS, LAMBANG_SILA, HARI_BESAR_NASIONAL,
 * KINGDOM_RULERS, HISTORICAL_TIMELINE) and knowledgeGraph.ts
 * (TIMELINE_EVENTS), deduplicated: alias keys of the legacy banks
 * ("17 Agustus" = Hari Merdeka, "Padamu Negeri" = Bagimu Negeri,
 * Hardiknas/Harkitnas abbreviations) became aliases, not records.
 *
 * Deliberately skipped as not clearly answerable: founders of Sriwijaya
 * (Dapunta Hyang is earliest attested ruler, not proven founder),
 * Tarumanagara (Purnawarman is not the founder; Jayasingawarman is
 * legendary), Kutai (Kudungga is earliest attested, status debated),
 * Gowa (Tumanurunga is legendary), Pajajaran/Sunda (Sri Baduga was not
 * the founder), Cirebon (Cakrabuana vs Sunan Gunung Jati), Ternate and
 * Kediri (legendary/derived first kings). Banten keeps the school
 * answer Sultan Hasanuddin (first sultan) with the nuance in notes.
 *
 * Sources prefer Kemendikdasmen/BPIP/Setneg/publisher pages; where no
 * open official page was found the record says "Wikipedia fallback" in
 * its notes, matching the earlier fact-bank batches.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

// Seven compulsory national songs per Instruksi Menteri Muda Pendidikan,
// Pengajaran dan Kebudayaan No. 1 (17 Aug 1959), published by Balai
// Pustaka 1963, as documented in this journal article.
const WAJIB7 =
  "https://jurnal.yudharta.ac.id/v2/index.php/HERITAGE/article/download/1568/1253/";
// Kemendikdasmen (BBPPMPV BisPar) profile of Ismail Marzuki.
const KEMENDIKDASMEN_ISMAIL =
  "https://bbppmpvbispar.kemendikdasmen.go.id/tag/ismailmarzuki/feed/";
// Gramedia (publisher) national-song list with composers.
const GRAMEDIA_SONGS =
  "https://www.gramedia.com/literasi/daftar-lagu-nasional-indonesia/";

function song(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
): FactRecord {
  return {
    entityId,
    entityName,
    entityType: "SONG",
    relation: "COMPOSED_BY",
    answer,
    answerType: "PERSON",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "historical",
    notes,
  };
}

export const SONG_FACTS: FactRecord[] = [
  song("indonesia-raya", "Indonesia Raya", "W. R. Supratman",
    ["Indonesia Raya", "Lagu Kebangsaan Indonesia Raya"], WAJIB7,
    "One of the seven lagu wajib nasional (Instruksi Menteri 1959/Balai Pustaka 1963); composed by Wage Rudolf Supratman."),
  song("hari-merdeka", "Hari Merdeka", "Husein Mutahar",
    ["Hari Merdeka", "17 Agustus", "Tujuh Belas Agustus"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Hari Merdeka (17 Agustus) by Husein Mutahar (H. Mutahar), 1946."),
  song("syukur", "Syukur", "Husein Mutahar",
    ["Syukur", "Lagu Syukur"], "https://id.wikipedia.org/wiki/Syukur_(lagu_nasional)",
    "Wikipedia fallback: Syukur written by Husein Mutahar, introduced January 1945."),
  song("bagimu-negeri", "Bagimu Negeri", "Kusbini",
    ["Bagimu Negeri", "Padamu Negeri"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Kusbini. 'Padamu Negeri' is its opening lyric, same song."),
  song("mengheningkan-cipta", "Mengheningkan Cipta", "Truno Prawit",
    ["Mengheningkan Cipta", "Hymne Pahlawan", "Himne Pahlawan"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Mengheningkan Cipta by Truno Prawit (T. Prawit); some copied lists wrongly credit Ismail Marzuki."),
  song("maju-tak-gentar", "Maju Tak Gentar", "Cornel Simanjuntak",
    ["Maju Tak Gentar"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Cornel Simanjuntak."),
  song("halo-halo-bandung", "Halo-Halo Bandung", "Ismail Marzuki",
    ["Halo-Halo Bandung", "Halo Halo Bandung", "Halo, Halo Bandung"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Ismail Marzuki."),
  song("rayuan-pulau-kelapa", "Rayuan Pulau Kelapa", "Ismail Marzuki",
    ["Rayuan Pulau Kelapa"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Ismail Marzuki."),
  song("gugur-bunga", "Gugur Bunga", "Ismail Marzuki",
    ["Gugur Bunga"], KEMENDIKDASMEN_ISMAIL,
    "Kemendikdasmen Ismail Marzuki profile lists Gugur Bunga among his national songs."),
  song("berkibarlah-benderaku", "Berkibarlah Benderaku", "Ibu Soed",
    ["Berkibarlah Benderaku"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Ibu Soed (Saridjah Niung)."),
  song("tanah-airku", "Tanah Airku", "Ibu Soed",
    ["Tanah Airku"], "https://id.wikipedia.org/wiki/Saridjah_Niung",
    "Wikipedia fallback: Tanah Airku and Berkibarlah Benderaku are Ibu Soed's (Saridjah Niung) lagu wajib nasional; other songs share the Tanah Airku title, so this is the school/national one."),
  song("satu-nusa-satu-bangsa", "Satu Nusa Satu Bangsa", "Liberty Manik",
    ["Satu Nusa Satu Bangsa"], WAJIB7,
    "One of the seven lagu wajib nasional; composed by Liberty Manik (L. Manik)."),
  song("garuda-pancasila", "Garuda Pancasila", "Prohar Sudharnoto",
    ["Garuda Pancasila", "Mars Pancasila"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Garuda Pancasila (Mars Pancasila) by Sudharnoto (Prohar Sudharnoto)."),
  song("dari-sabang-sampai-merauke", "Dari Sabang Sampai Merauke", "R. Soerarjo",
    ["Dari Sabang Sampai Merauke", "Dari Sabang sampai Merauke"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Dari Sabang Sampai Merauke by R. Soerarjo (spelling also written Soeharjo/Suhardjo)."),
  song("ibu-kita-kartini", "Ibu Kita Kartini", "W. R. Supratman",
    ["Ibu Kita Kartini"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Ibu Kita Kartini by W. R. Supratman."),
  song("bangun-pemudi-pemuda", "Bangun Pemudi Pemuda", "Alfred Simanjuntak",
    ["Bangun Pemudi Pemuda", "Bangun Pemudi-Pemuda"], GRAMEDIA_SONGS,
    "Gramedia national-song list: Bangun Pemudi Pemuda by Alfred Simanjuntak (A. Simanjuntak), not Cornel Simanjuntak."),
  song("indonesia-pusaka", "Indonesia Pusaka", "Ismail Marzuki",
    ["Indonesia Pusaka"], KEMENDIKDASMEN_ISMAIL,
    "Kemendikdasmen Ismail Marzuki profile lists Indonesia Pusaka among his national songs."),
];

// Ensiklopedia Sastra Indonesia (Badan Bahasa, Kemendikdasmen) and
// publisher pages first; Wikipedia fallback marked where used.
const BADAN_BAHASA_SASTRA =
  "https://badanbahasa.kemendikdasmen.go.id/artikel-detail/807/keberagaman-sastra-di-indonesia-dalam-membangun-keindonesiaan";
const ENSIKLOPEDIA_HAMKA =
  "https://ensiklopedia.kemendikdasmen.go.id/sastra/artikel/Hamka";
const ENSIKLOPEDIA_KARYA =
  "https://ensiklopedia.kemendikdasmen.go.id/sastra/kategori/Karya_Sastra/3";
const ENSIKLOPEDIA_AYAT =
  "https://ensiklopedia.kemendikdasmen.go.id/sastra/artikel/Ayat-Ayat_Cinta";
const DAPOBAS_BMKN =
  "https://dapobas.kemendikdasmen.go.id/home?show=isidata&id=1499";
const DAPOBAS_PUSTAKA_JAYA =
  "https://dapobas.kemendikdasmen.go.id/home?show=isidata&id=1477";
const GRAMEDIA_NOVEL = "https://www.gramedia.com/best-seller/genre-novel/";
const GRAMEDIA_MENDUNIA =
  "https://www.gramedia.com/blog/rekomendasi-buku-karya-penulis-indonesia-yang-mendunia/";
const WIKI_SASTRA = "https://id.wikipedia.org/wiki/Sastra_Indonesia";

function novel(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
): FactRecord {
  return {
    entityId,
    entityName,
    entityType: "NOVEL",
    relation: "AUTHOR_OF",
    answer,
    answerType: "PERSON",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "historical",
    notes,
  };
}

export const NOVEL_FACTS: FactRecord[] = [
  novel("salah-asuhan", "Salah Asuhan", "Abdul Muis", ["Salah Asuhan"],
    BADAN_BAHASA_SASTRA,
    "Badan Bahasa/Kemendikdasmen: Salah Asuhan (Abdoel Moeis, 1928), Balai Pustaka roman."),
  novel("siti-nurbaya", "Siti Nurbaya", "Marah Rusli",
    ["Siti Nurbaya", "Sitti Nurbaya"], BADAN_BAHASA_SASTRA,
    "Badan Bahasa/Kemendikdasmen: Siti Nurbaya (Marah Rusli, 1922)."),
  novel("layar-terkembang", "Layar Terkembang", "Sutan Takdir Alisjahbana",
    ["Layar Terkembang"], WIKI_SASTRA,
    "Wikipedia fallback: Layar Terkembang (1936) by Sutan Takdir Alisjahbana, Pujangga Baru generation."),
  novel("tenggelamnya-kapal-van-der-wijck", "Tenggelamnya Kapal van der Wijck",
    "Hamka", ["Tenggelamnya Kapal van der Wijck", "Tenggelamnya Kapal Van Der Wijck"],
    ENSIKLOPEDIA_HAMKA,
    "Ensiklopedia Sastra Indonesia (Kemendikdasmen): Hamka's famous novel Tenggelamnya Kapal van der Wijck (1939)."),
  novel("di-bawah-lindungan-kabah", "Di Bawah Lindungan Ka'bah", "Hamka",
    ["Di Bawah Lindungan Ka'bah", "Di Bawah Lindungan Kabah"], ENSIKLOPEDIA_HAMKA,
    "Ensiklopedia Sastra Indonesia (Kemendikdasmen): Di bawah Lindungan Kabah (1938), Hamka's first novel."),
  novel("bumi-manusia", "Bumi Manusia", "Pramoedya Ananta Toer",
    ["Bumi Manusia"], ENSIKLOPEDIA_KARYA,
    "Ensiklopedia Sastra Indonesia (Kemendikdasmen) karya sastra list: Bumi Manusia is a novel by Pramoedya Ananta Toer (Hasta Mitra, 1980)."),
  novel("atheis", "Atheis", "Achdiat Karta Mihardja", ["Atheis"], WIKI_SASTRA,
    "Wikipedia fallback: Atheis (1949) by Achdiat Karta Mihardja, Angkatan '45."),
  novel("belenggu", "Belenggu", "Armijn Pane", ["Belenggu"], WIKI_SASTRA,
    "Wikipedia fallback: Belenggu (1940) by Armijn Pane, Pujangga Baru generation."),
  novel("robohnya-surau-kami", "Robohnya Surau Kami", "A.A. Navis",
    ["Robohnya Surau Kami"], WIKI_SASTRA,
    "Wikipedia fallback: Robohnya Surau Kami by Ali Akbar Navis (A.A. Navis); strictly a short-story collection, kept because the legacy bank lists it with novels and the author answer is the same."),
  novel("azab-dan-sengsara", "Azab dan Sengsara", "Merari Siregar",
    ["Azab dan Sengsara"], WIKI_SASTRA,
    "Wikipedia fallback: Azab dan Sengsara (1920) by Merari Siregar, Balai Pustaka generation."),
  novel("max-havelaar", "Max Havelaar", "Multatuli", ["Max Havelaar"],
    WIKI_SASTRA,
    "Wikipedia fallback: Max Havelaar (1860) by Multatuli (Eduard Douwes Dekker)."),
  novel("sengsara-membawa-nikmat", "Sengsara Membawa Nikmat", "Tulis Sutan Sati",
    ["Sengsara Membawa Nikmat"], WIKI_SASTRA,
    "Wikipedia fallback: Sengsara Membawa Nikmat (1928) by Tulis Sutan Sati, Balai Pustaka generation."),
  novel("harimau-harimau", "Harimau! Harimau!", "Mochtar Lubis",
    ["Harimau! Harimau!", "Harimau Harimau"], DAPOBAS_PUSTAKA_JAYA,
    "Badan Bahasa/Kemendikdasmen (Dapobas, Pustaka Jaya entry): Harimau! Harimau! karya Mochtar Lubis (1975)."),
  novel("jalan-tak-ada-ujung", "Jalan Tak Ada Ujung", "Mochtar Lubis",
    ["Jalan Tak Ada Ujung"], DAPOBAS_BMKN,
    "Badan Bahasa/Kemendikdasmen (Dapobas, BMKN prize entry): novel Jalan Tak Ada Ujung (1952) by Mochtar Lubis."),
  novel("burung-burung-manyar", "Burung-Burung Manyar", "Y.B. Mangunwijaya",
    ["Burung-Burung Manyar", "Burung-burung Manyar"], WIKI_SASTRA,
    "Wikipedia fallback: Burung-burung Manyar (1981) by Y.B. Mangunwijaya."),
  novel("ronggeng-dukuh-paruk", "Ronggeng Dukuh Paruk", "Ahmad Tohari",
    ["Ronggeng Dukuh Paruk"], GRAMEDIA_MENDUNIA,
    "Gramedia (publisher): Ronggeng Dukuh Paruk - Ahmad Tohari."),
  novel("laskar-pelangi", "Laskar Pelangi", "Andrea Hirata",
    ["Laskar Pelangi"], GRAMEDIA_NOVEL,
    "Gramedia (publisher): Laskar Pelangi karya Andrea Hirata."),
  novel("negeri-5-menara", "Negeri 5 Menara", "Ahmad Fuadi",
    ["Negeri 5 Menara", "Negeri Lima Menara"], GRAMEDIA_NOVEL,
    "Gramedia (publisher): Negeri 5 Menara karya A. Fuadi (Ahmad Fuadi)."),
  novel("ayat-ayat-cinta", "Ayat-Ayat Cinta", "Habiburrahman El Shirazy",
    ["Ayat-Ayat Cinta", "Ayat Ayat Cinta"], ENSIKLOPEDIA_AYAT,
    "Ensiklopedia Sastra Indonesia (Kemendikdasmen): Ayat-Ayat Cinta merupakan karya novel Habiburrahman El Shirazy."),
  novel("perahu-kertas", "Perahu Kertas", "Dewi Lestari",
    ["Perahu Kertas"], GRAMEDIA_NOVEL,
    "Gramedia (publisher): Perahu Kertas karya Dewi 'Dee' Lestari."),
];

const BPIP_PANCASILA =
  "https://bpip.go.id/artikel/begini-bunyi-5-sila-pancasila-lambang-dan-maknanya";

function pancasilaPair(
  ordinal: string,
  aliases: string[],
  symbol: string,
  text: string,
): FactRecord[] {
  const base = {
    entityId: `sila-${ordinal}`,
    entityName: `Sila ${ordinal}`,
    entityType: "PANCASILA_PRINCIPLE",
    aliases,
    source: BPIP_PANCASILA,
    verifiedAt: VERIFIED_AT,
    confidence: 0.99,
    temporalScope: "static",
    notes: "BPIP: bunyi lima sila Pancasila beserta lambang/simbolnya pada perisai Garuda Pancasila.",
  };
  return [
    { ...base, relation: "PRINCIPLE_SYMBOL", answer: symbol, answerType: "SYMBOL" },
    { ...base, relation: "PRINCIPLE_TEXT", answer: text, answerType: "PRINCIPLE_TEXT" },
  ];
}

export const PANCASILA_FACTS: FactRecord[] = [
  ...pancasilaPair("pertama",
    ["Sila pertama", "Sila ke-1", "Sila 1", "Sila kesatu", "Sila satu"],
    "Bintang Emas", "Ketuhanan Yang Maha Esa"),
  ...pancasilaPair("kedua",
    ["Sila kedua", "Sila ke-2", "Sila 2", "Sila dua"],
    "Rantai Emas", "Kemanusiaan yang Adil dan Beradab"),
  ...pancasilaPair("ketiga",
    ["Sila ketiga", "Sila ke-3", "Sila 3", "Sila tiga"],
    "Pohon Beringin", "Persatuan Indonesia"),
  ...pancasilaPair("keempat",
    ["Sila keempat", "Sila ke-4", "Sila 4", "Sila empat"],
    "Kepala Banteng",
    "Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan"),
  ...pancasilaPair("kelima",
    ["Sila kelima", "Sila ke-5", "Sila 5", "Sila lima"],
    "Padi dan Kapas", "Keadilan Sosial bagi Seluruh Rakyat Indonesia"),
];

// Government list of national observance dates (KPU Kabupaten Aceh Jaya),
// plus Setneg/BPIP/Kemdikbud pages for the headline days. Current-scope
// with expiry: observance dates are set by government and must be
// re-verified instead of going stale.
const KPU_HARI_BESAR =
  "https://kip-acehjaya.kpu.go.id/blog/read/7791_daftar-hari-hari-besar-nasional-dan-internasional-di-indonesia-ada-hari-liburnya";
const SETNEG_HARI_PAHLAWAN =
  "https://setneg.go.id/baca/index/jaga_keragaman_dengan_hidup_rukun_dan_toleran";
const KEMDIKBUD_HARDIKNAS =
  "https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB000120";
const BPIP_LAHIR_PANCASILA =
  "https://jdih.bpip.go.id/common/dokumen/2024_se_kabpip_2_pedomanperingatanharilahirpancasila2024_signed.pdf";

function commemoration(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
): FactRecord {
  return {
    entityId,
    entityName,
    entityType: "COMMEMORATION",
    relation: "COMMEMORATION_DATE",
    answer,
    answerType: "DATE",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    expiresAt: "2027-12-24",
    confidence: 0.98,
    temporalScope: "current",
    notes,
  };
}

export const COMMEMORATION_FACTS: FactRecord[] = [
  commemoration("hari-pendidikan-nasional", "Hari Pendidikan Nasional", "2 Mei",
    ["Hari Pendidikan Nasional", "Hardiknas", "Hari Pendidikan"], KEMDIKBUD_HARDIKNAS,
    "Kemdikbud cagar budaya data: 2 Mei ditetapkan/diperingati sebagai Hari Pendidikan Nasional (Hardiknas), hari lahir Ki Hajar Dewantara."),
  commemoration("hari-pahlawan", "Hari Pahlawan", "10 November",
    ["Hari Pahlawan"], SETNEG_HARI_PAHLAWAN,
    "Sekretariat Negara: Hari Pahlawan diperingati tanggal 10 November (pertempuran Surabaya 1945)."),
  commemoration("hari-kartini", "Hari Kartini", "21 April",
    ["Hari Kartini"], KPU_HARI_BESAR,
    "Government observance list (KPU): 21 April Hari Kartini."),
  commemoration("hari-kebangkitan-nasional", "Hari Kebangkitan Nasional", "20 Mei",
    ["Hari Kebangkitan Nasional", "Harkitnas"], KPU_HARI_BESAR,
    "Government observance list (KPU): 20 Mei Hari Kebangkitan Nasional, berdirinya Boedi Oetomo 1908."),
  commemoration("hari-sumpah-pemuda", "Hari Sumpah Pemuda", "28 Oktober",
    ["Hari Sumpah Pemuda", "Sumpah Pemuda"], SETNEG_HARI_PAHLAWAN,
    "Sekretariat Negara: Hari Sumpah Pemuda 28 Oktober (Kongres Pemuda II 1928)."),
  commemoration("hari-lahir-pancasila", "Hari Lahir Pancasila", "1 Juni",
    ["Hari Lahir Pancasila", "Hari Lahirnya Pancasila"], BPIP_LAHIR_PANCASILA,
    "BPIP (SE Kepala BPIP 2/2024): Keppres 24/2016 menetapkan 1 Juni sebagai Hari Lahir Pancasila."),
  commemoration("hari-kesaktian-pancasila", "Hari Kesaktian Pancasila", "1 Oktober",
    ["Hari Kesaktian Pancasila"], KPU_HARI_BESAR,
    "Government observance list (KPU): 1 Oktober Hari Kesaktian Pancasila."),
  commemoration("hari-kemerdekaan-ri", "Hari Kemerdekaan Republik Indonesia",
    "17 Agustus",
    ["Hari Kemerdekaan Republik Indonesia", "Hari Kemerdekaan RI",
     "Hari Kemerdekaan Indonesia", "HUT RI", "Hari Ulang Tahun RI"],
    KPU_HARI_BESAR,
    "Government observance list (KPU): 17 Agustus Hari Kemerdekaan RI (Proklamasi 1945)."),
  commemoration("hari-guru-nasional", "Hari Guru Nasional", "25 November",
    ["Hari Guru Nasional", "Hari Guru"], KPU_HARI_BESAR,
    "Government observance list (KPU): 25 November Hari Guru (PGRI)."),
  commemoration("hari-ibu", "Hari Ibu", "22 Desember",
    ["Hari Ibu", "Hari Ibu Nasional"], KPU_HARI_BESAR,
    "Government observance list (KPU): 22 Desember Hari Ibu Nasional (Kongres Perempuan Indonesia I, 1928)."),
  commemoration("hari-pramuka", "Hari Pramuka", "14 Agustus",
    ["Hari Pramuka"], KPU_HARI_BESAR,
    "Government observance list (KPU): 14 Agustus Hari Pramuka."),
  commemoration("hari-tni", "Hari Tentara Nasional Indonesia", "5 Oktober",
    ["Hari Tentara Nasional Indonesia", "Hari TNI", "HUT TNI"], KPU_HARI_BESAR,
    "Government observance list (KPU): 5 Oktober Hari Tentara Nasional Indonesia (TNI)."),
  commemoration("hari-bhayangkara", "Hari Bhayangkara", "1 Juli",
    ["Hari Bhayangkara"], KPU_HARI_BESAR,
    "Government observance list (KPU): 1 Juli Hari Bhayangkara."),
];

// Kemdikbud Paket C history module (Kejayaan Islam di Nusantara, 2017),
// mirrored PDF; Gramedia silsilah Majapahit; official Banjar regency
// culture page; Wikipedia fallback marked for Singasari.
const KEMDIKBUD_MODUL_ISLAM =
  "https://www.widyasentana.com/files/modul/C-Sejarah-5-Kejayaan-Islam-di-Nusantara.pdf";
const GRAMEDIA_MAJAPAHIT =
  "https://www.gramedia.com:443/literasi/silsilah-kerajaan-majapahit/";
const BANJAR_REGENCY =
  "https://simdapokbud.banjarkab.go.id/sejarah-kebudayaan-banjar";
const WIKI_SINGHASARI = "https://id.wikipedia.org/wiki/Singhasari";

function founder(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
  confidence = 0.96,
): FactRecord {
  return {
    entityId,
    entityName,
    entityType: "HISTORICAL_POLITY",
    relation: "FOUNDER_OF",
    answer,
    answerType: "PERSON",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence,
    temporalScope: "historical",
    notes,
  };
}

export const KINGDOM_FOUNDER_FACTS: FactRecord[] = [
  founder("majapahit-founder", "Kerajaan Majapahit", "Raden Wijaya",
    ["Majapahit", "Kemaharajaan Majapahit"], GRAMEDIA_MAJAPAHIT,
    "Gramedia silsilah Majapahit: pendiri Majapahit adalah Raden Wijaya (1293-1309), raja pertama bergelar Kertarajasa Jayawardhana."),
  founder("singasari-founder", "Kerajaan Singasari", "Ken Arok",
    ["Singasari", "Singhasari", "Singosari", "Tumapel", "Kerajaan Tumapel"],
    WIKI_SINGHASARI,
    "Wikipedia fallback: Ken Arok founded Tumapel/Singhasari and became its first king (1222) after defeating Kadiri."),
  founder("demak-founder", "Kesultanan Demak", "Raden Patah",
    ["Demak", "Kerajaan Demak"], GRAMEDIA_MAJAPAHIT,
    "Gramedia silsilah Majapahit: Kesultanan Demak didirikan oleh Raden Patah, kerajaan Islam pertama di Jawa."),
  founder("mataram-islam-founder", "Kesultanan Mataram Islam",
    "Panembahan Senapati",
    ["Mataram Islam", "Kesultanan Mataram", "Kerajaan Mataram Islam"],
    KEMDIKBUD_MODUL_ISLAM,
    "Kemdikbud Paket C module: Sutawijaya memindahkan pusat pemerintahan ke Mataram (1586) dan bergelar Panembahan Senapati; Mataram Islam, bukan Mataram Kuno."),
  founder("aceh-founder", "Kesultanan Aceh Darussalam",
    "Sultan Ali Mughayat Syah",
    ["Aceh Darussalam", "Kesultanan Aceh", "Kerajaan Aceh"],
    KEMDIKBUD_MODUL_ISLAM,
    "Kemdikbud Paket C module: sultan pertama sekaligus pendiri Kerajaan Aceh adalah Sultan Ali Mughayat Syah (1514-1528)."),
  founder("banten-founder", "Kesultanan Banten", "Sultan Hasanuddin",
    ["Banten", "Kerajaan Banten"], KEMDIKBUD_MODUL_ISLAM,
    "Kemdikbud Paket C module: Banten melepaskan diri dari Demak di bawah Hasanuddin, sultan pertamanya; his father Sunan Gunung Jati (Syarif Hidayatullah) had taken Banten earlier, so 'pendiri' wording is the school answer, not undisputed.",
    0.93),
  founder("banjar-founder", "Kesultanan Banjar", "Sultan Suriansyah",
    ["Banjar", "Kerajaan Banjar", "Kesultanan Banjarmasin"], BANJAR_REGENCY,
    "Dinas Kebudayaan dan Pariwisata Kabupaten Banjar: Kerajaan Banjar didirikan oleh Pangeran Samudera, raja pertama yang setelah memeluk Islam bergelar Sultan Suriansyah."),
  founder("samudera-pasai-founder", "Kesultanan Samudera Pasai",
    "Sultan Malik al-Saleh",
    ["Samudera Pasai", "Samudra Pasai", "Kerajaan Samudera Pasai"],
    KEMDIKBUD_MODUL_ISLAM,
    "Kemdikbud Paket C module (Kejayaan Islam di Nusantara): Samudera Pasai, kerajaan Islam pertama di Indonesia, didirikan Sultan Malik al-Saleh (Marah Silu)."),
];

// ISEAS chronology of Indonesian history covers 1908/1928/1945/1966;
// Cimahi city government history page covers G30S/Reformasi; the rest
// are marked Wikipedia fallback or grouped school-history sources.
const ISEAS_CHRONOLOGY =
  "https://bookshop.iseas.edu.sg/component/get/9918";
const CIMAHI_HISTORY =
  "https://cimahikota.go.id/artikel/detail/1221-sejarah-indonesia-pasca-kemerdekaan";

function eventYear(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
): FactRecord {
  return {
    entityId,
    entityName,
    entityType: "HISTORICAL_EVENT",
    relation: "EVENT_YEAR",
    answer,
    answerType: "YEAR",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.97,
    temporalScope: "historical",
    notes,
  };
}

export const EVENT_YEAR_FACTS: FactRecord[] = [
  eventYear("proklamasi-kemerdekaan", "Proklamasi Kemerdekaan Indonesia",
    "1945",
    ["Proklamasi Kemerdekaan Indonesia", "Proklamasi Kemerdekaan", "Proklamasi"],
    ISEAS_CHRONOLOGY,
    "ISEAS chronology: 17 August 1945 Sukarno and Hatta proclaimed the independence of Indonesia."),
  eventYear("sumpah-pemuda-event", "Sumpah Pemuda", "1928",
    ["Sumpah Pemuda", "Kongres Pemuda II"], ISEAS_CHRONOLOGY,
    "ISEAS chronology: 28 October 1928 the Youth Oath (Sumpah Pemuda)."),
  eventYear("boedi-oetomo", "Berdirinya Boedi Oetomo", "1908",
    ["Berdirinya Boedi Oetomo", "Boedi Oetomo", "Budi Utomo",
     "Kebangkitan Nasional"],
    ISEAS_CHRONOLOGY,
    "ISEAS chronology: 20 May 1908 establishment of Boedi Oetomo, taken as Day of National Awakening."),
  eventYear("g30s", "Gerakan 30 September", "1965",
    ["Gerakan 30 September", "G30S", "G30S/PKI"], CIMAHI_HISTORY,
    "Pemerintah Kota Cimahi history page: pada 30 September 1965 enam jenderal senior dibunuh dalam upaya kudeta (G30S)."),
  eventYear("supersemar", "Supersemar", "1966",
    ["Supersemar", "Surat Perintah Sebelas Maret"], ISEAS_CHRONOLOGY,
    "ISEAS chronology: 11 March 1966 Surat Perintah Sebelas Maret (Supersemar) from Sukarno to Soeharto."),
  eventYear("reformasi", "Reformasi", "1998",
    ["Reformasi", "Awal Reformasi", "Era Reformasi"], CIMAHI_HISTORY,
    "Pemerintah Kota Cimahi history page: Soeharto mengundurkan diri 21 Mei 1998, awal era Reformasi."),
  eventYear("perang-diponegoro-awal", "Awal Perang Diponegoro", "1825",
    ["Awal Perang Diponegoro", "Perang Diponegoro", "Perang Jawa"],
    "https://en.wikipedia.org/wiki/Java_War",
    "Wikipedia fallback: Java War (Perang Diponegoro) 1825-1830; this record is the start year, end-year wording must abstain."),
  eventYear("tanam-paksa-awal", "Awal Tanam Paksa", "1830",
    ["Awal Tanam Paksa", "Tanam Paksa", "Cultuurstelsel"],
    "https://en.wikipedia.org/wiki/Cultivation_System",
    "Wikipedia fallback: Cultivation System (Tanam Paksa) introduced by Van den Bosch in 1830; start year."),
  eventYear("voc-berdiri", "Pendirian VOC", "1602",
    ["Pendirian VOC", "VOC berdiri", "Berdirinya VOC"],
    "https://en.wikipedia.org/wiki/Dutch_East_India_Company",
    "Wikipedia fallback: VOC (Vereenigde Oostindische Compagnie) founded 20 March 1602."),
  eventYear("voc-bubar", "Pembubaran VOC", "1799",
    ["Pembubaran VOC", "VOC bubar", "Bubarnya VOC"],
    "https://en.wikipedia.org/wiki/Dutch_East_India_Company",
    "Wikipedia fallback: VOC dissolved 31 December 1799 after bankruptcy."),
  eventYear("konferensi-meja-bundar", "Konferensi Meja Bundar", "1949",
    ["Konferensi Meja Bundar", "KMB"],
    "https://en.wikipedia.org/wiki/Dutch%E2%80%93Indonesian_Round_Table_Conference",
    "Wikipedia fallback: Dutch-Indonesian Round Table Conference (Konferensi Meja Bundar) held in The Hague in 1949."),
  eventYear("dekrit-presiden", "Dekrit Presiden 5 Juli", "1959",
    ["Dekrit Presiden 5 Juli", "Dekrit Presiden", "Dekret Presiden"],
    "https://www.gramedia.com:443/literasi/dekret-presiden-5-juli-1959/",
    "Gramedia (publisher): Dekret Presiden 5 Juli 1959 memberlakukan kembali UUD 1945 dan membubarkan Konstituante."),
  eventYear("pemilu-pertama", "Pemilu Pertama Indonesia", "1955",
    ["Pemilu Pertama Indonesia", "Pemilu pertama", "Pemilihan Umum pertama"],
    "https://en.wikipedia.org/wiki/1955_Indonesian_legislative_election",
    "Wikipedia fallback: Indonesia's first general election was held in 1955 (DPR and Konstituante)."),
  eventYear("konferensi-asia-afrika", "Konferensi Asia Afrika", "1955",
    ["Konferensi Asia Afrika", "Konferensi Asia-Afrika", "KAA", "Konferensi Bandung"],
    "https://en.wikipedia.org/wiki/Bandung_Conference",
    "Wikipedia fallback: Asian-African Conference in Bandung, April 1955."),
  eventYear("ganefo", "GANEFO", "1963",
    ["GANEFO", "Games of the New Emerging Forces"],
    "https://en.wikipedia.org/wiki/GANEFO",
    "Wikipedia fallback: GANEFO games held in Jakarta in 1963."),
  eventYear("asean-berdiri", "Pendirian ASEAN", "1967",
    ["Pendirian ASEAN", "ASEAN berdiri", "Berdirinya ASEAN"],
    "https://en.wikipedia.org/wiki/ASEAN",
    "Wikipedia fallback: ASEAN founded 8 August 1967 by the Bangkok Declaration."),
  eventYear("perang-bubat", "Perang Bubat", "1357",
    ["Perang Bubat"], "https://en.wikipedia.org/wiki/Bubat_war",
    "Wikipedia fallback: Bubat war between Majapahit and Sunda in 1357."),
  eventYear("rengasdengklok", "Peristiwa Rengasdengklok", "1945",
    ["Peristiwa Rengasdengklok", "Rengasdengklok"],
    "https://en.wikipedia.org/wiki/Rengasdengklok_Incident",
    "Wikipedia fallback: Rengasdengklok incident on 16 August 1945, the day before the Proclamation."),
];

export const FIRST_OFFICE_FACTS: FactRecord[] = [
  {
    entityId: "presiden-pertama-republik-indonesia",
    entityName: "Presiden Republik Indonesia",
    entityType: "OFFICE",
    relation: "FIRST_OFFICE_HOLDER",
    answer: "Soekarno",
    answerType: "PERSON",
    aliases: [
      "Presiden Republik Indonesia",
      "Presiden Indonesia",
      "Presiden RI",
      "Presiden Negara Kesatuan Republik Indonesia",
      "Presiden NKRI",
    ],
    source: "https://www.presidenri.go.id/presiden-soekarno/",
    verifiedAt: "2026-12-26",
    confidence: 0.99,
    temporalScope: "static",
    notes: "Sekretariat Presiden RI: Ir. Soekarno adalah Presiden pertama Republik Indonesia (1945-1967).",
  },
  {
    entityId: "presiden-pertama-amerika-serikat",
    entityName: "Presiden Amerika Serikat",
    entityType: "OFFICE",
    relation: "FIRST_OFFICE_HOLDER",
    answer: "George Washington",
    answerType: "PERSON",
    aliases: [
      "Presiden Amerika Serikat",
      "Presiden AS",
      "Presiden United States",
      "Presiden USA",
    ],
    source: "https://www.britannica.com/biography/George-Washington",
    verifiedAt: "2026-12-26",
    confidence: 0.99,
    temporalScope: "static",
    notes: "Encyclopaedia Britannica: George Washington was the first president of the United States (1789-1797).",
  },
];

export const HISTORY_FACTS: FactRecord[] = [
  ...SONG_FACTS,
  ...NOVEL_FACTS,
  ...PANCASILA_FACTS,
  ...COMMEMORATION_FACTS,
  ...KINGDOM_FOUNDER_FACTS,
  ...EVENT_YEAR_FACTS,
  ...FIRST_OFFICE_FACTS,
];
