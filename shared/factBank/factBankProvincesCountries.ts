/**
 * Fact bank expansion (v1.4.27): Indonesian provinces (CAPITAL) and an
 * expanded country set (CAPITAL / CURRENCY / OFFICIAL_LANGUAGE where the
 * official language is clear de jure and single-answerable).
 *
 * Provinces: one official list (KPU Kabupaten Lanny Jaya, kpu.go.id, opened
 * 2026-12-24) names all 38 provinces and capitals, including Papua
 * Pegunungan = Wamena and Maluku Utara = Sofifi. That list is stale for
 * Kalimantan Selatan (it still says Banjarmasin), so that single record
 * cites UU No. 8 Tahun 2022 via JDIH BPK instead (capital = Banjarbaru).
 *
 * Countries: Britannica summary/facts quick facts, same URL pattern as
 * COUNTRY_FACTS in factBank.ts. OFFICIAL_LANGUAGE is only stored when one
 * de jure official language answers the question unambiguously; de facto
 * languages (Japan, United Kingdom, United States, Australia, Mexico,
 * Argentina) and multi-official states (Singapore, Timor-Leste, India,
 * Canada, New Zealand, South Africa) deliberately get no language record.
 * All records are current-scope with an expiry so they must be re-verified.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";
const EXPIRES_AT = "2027-12-24";

// Official 38-province list (KPU, .go.id). Stale only for Kalimantan
// Selatan; see the per-record override below.
const PROVINCE_LIST_SOURCE =
  "https://kab-lannyjaya.kpu.go.id/blog/read/8555_daftar-38-provinsi-di-indonesia-beserta-ibu-kotanya";
const PROVINCE_LIST_NOTES =
  "KPU Kabupaten Lanny Jaya (kpu.go.id): daftar lengkap 38 provinsi beserta ibu kotanya; verifikasi ulang sebelum kedaluwarsa.";

function provinceFact(args: {
  id: string;
  name: string;
  capital: string;
  aliases?: string[];
  source?: string;
  notes?: string;
  confidence?: number;
}): FactRecord {
  const aliases = new Set<string>([
    args.name,
    `Provinsi ${args.name}`,
    ...(args.aliases ?? []),
  ]);
  return {
    entityId: `provinsi-${args.id}`,
    entityName: args.name,
    entityType: "PROVINCE",
    relation: "CAPITAL",
    answer: args.capital,
    answerType: "CITY",
    aliases: [...aliases],
    source: args.source ?? PROVINCE_LIST_SOURCE,
    verifiedAt: VERIFIED_AT,
    expiresAt: EXPIRES_AT,
    confidence: args.confidence ?? 0.97,
    temporalScope: "current",
    notes: args.notes ?? PROVINCE_LIST_NOTES,
  };
}

export const PROVINCE_FACTS: FactRecord[] = [
  // Sumatera
  provinceFact({ id: "aceh", name: "Aceh", capital: "Banda Aceh", aliases: ["Nanggroe Aceh Darussalam", "NAD"] }),
  provinceFact({ id: "sumatera-utara", name: "Sumatera Utara", capital: "Medan", aliases: ["Sumut", "Sumatra Utara"] }),
  provinceFact({ id: "sumatera-barat", name: "Sumatera Barat", capital: "Padang", aliases: ["Sumbar", "Sumatra Barat"] }),
  provinceFact({ id: "riau", name: "Riau", capital: "Pekanbaru" }),
  provinceFact({ id: "kepulauan-riau", name: "Kepulauan Riau", capital: "Tanjungpinang", aliases: ["Kepri"] }),
  provinceFact({ id: "jambi", name: "Jambi", capital: "Jambi" }),
  provinceFact({ id: "sumatera-selatan", name: "Sumatera Selatan", capital: "Palembang", aliases: ["Sumsel", "Sumatra Selatan"] }),
  provinceFact({ id: "kepulauan-bangka-belitung", name: "Kepulauan Bangka Belitung", capital: "Pangkalpinang", aliases: ["Bangka Belitung", "Babel"] }),
  provinceFact({ id: "bengkulu", name: "Bengkulu", capital: "Bengkulu" }),
  provinceFact({ id: "lampung", name: "Lampung", capital: "Bandar Lampung" }),
  // Jawa
  provinceFact({
    id: "dki-jakarta", name: "DKI Jakarta", capital: "Jakarta",
    aliases: ["Jakarta", "DKI", "Daerah Khusus Ibukota Jakarta"],
    notes: "KPU (kpu.go.id): DKI Jakarta - Jakarta. Provinsi berbentuk kota; jawaban ibu kota provinsi adalah Jakarta.",
  }),
  provinceFact({ id: "banten", name: "Banten", capital: "Serang" }),
  provinceFact({ id: "jawa-barat", name: "Jawa Barat", capital: "Bandung", aliases: ["Jabar"] }),
  provinceFact({ id: "jawa-tengah", name: "Jawa Tengah", capital: "Semarang", aliases: ["Jateng"] }),
  provinceFact({
    id: "di-yogyakarta", name: "DI Yogyakarta", capital: "Yogyakarta",
    aliases: ["DIY", "Daerah Istimewa Yogyakarta", "Yogyakarta"],
  }),
  provinceFact({ id: "jawa-timur", name: "Jawa Timur", capital: "Surabaya", aliases: ["Jatim"] }),
  // Bali & Nusa Tenggara
  provinceFact({ id: "bali", name: "Bali", capital: "Denpasar" }),
  provinceFact({ id: "nusa-tenggara-barat", name: "Nusa Tenggara Barat", capital: "Mataram", aliases: ["NTB"] }),
  provinceFact({ id: "nusa-tenggara-timur", name: "Nusa Tenggara Timur", capital: "Kupang", aliases: ["NTT"] }),
  // Kalimantan
  provinceFact({ id: "kalimantan-barat", name: "Kalimantan Barat", capital: "Pontianak", aliases: ["Kalbar"] }),
  provinceFact({
    id: "kalimantan-tengah", name: "Kalimantan Tengah", capital: "Palangka Raya",
    aliases: ["Kalteng"],
    notes: "KPU (kpu.go.id) menulis ejaan gabung 'Palangkaraya'; ejaan resmi nama kota adalah Palangka Raya.",
  }),
  provinceFact({
    id: "kalimantan-selatan", name: "Kalimantan Selatan", capital: "Banjarbaru",
    aliases: ["Kalsel"],
    source: "https://peraturan.bpk.go.id/Details/202556/uu-no-8-tahun-2022",
    notes: "JDIH BPK, UU No. 8 Tahun 2022 tentang Provinsi Kalimantan Selatan: ibu kota provinsi berada di Kota Banjarbaru (menggantikan Banjarmasin). Daftar KPU yang dipakai provinsi lain masih menulis Banjarmasin, jadi record ini memakai sumber UU.",
    confidence: 0.98,
  }),
  provinceFact({ id: "kalimantan-timur", name: "Kalimantan Timur", capital: "Samarinda", aliases: ["Kaltim"] }),
  provinceFact({ id: "kalimantan-utara", name: "Kalimantan Utara", capital: "Tanjung Selor", aliases: ["Kaltara"] }),
  // Sulawesi
  provinceFact({ id: "sulawesi-utara", name: "Sulawesi Utara", capital: "Manado", aliases: ["Sulut"] }),
  provinceFact({ id: "gorontalo", name: "Gorontalo", capital: "Gorontalo" }),
  provinceFact({ id: "sulawesi-tengah", name: "Sulawesi Tengah", capital: "Palu", aliases: ["Sulteng"] }),
  provinceFact({ id: "sulawesi-barat", name: "Sulawesi Barat", capital: "Mamuju", aliases: ["Sulbar"] }),
  provinceFact({ id: "sulawesi-selatan", name: "Sulawesi Selatan", capital: "Makassar", aliases: ["Sulsel"] }),
  provinceFact({ id: "sulawesi-tenggara", name: "Sulawesi Tenggara", capital: "Kendari", aliases: ["Sultra"] }),
  // Maluku
  provinceFact({ id: "maluku", name: "Maluku", capital: "Ambon" }),
  provinceFact({
    id: "maluku-utara", name: "Maluku Utara", capital: "Sofifi",
    aliases: ["Malut"],
    notes: "KPU (kpu.go.id): Maluku Utara - Sofifi (bukan Ternate, ibu kota lama).",
  }),
  // Papua
  provinceFact({ id: "papua", name: "Papua", capital: "Jayapura" }),
  provinceFact({ id: "papua-barat", name: "Papua Barat", capital: "Manokwari" }),
  provinceFact({ id: "papua-selatan", name: "Papua Selatan", capital: "Merauke" }),
  provinceFact({ id: "papua-tengah", name: "Papua Tengah", capital: "Nabire" }),
  provinceFact({
    id: "papua-pegunungan", name: "Papua Pegunungan", capital: "Wamena",
    notes: "KPU (kpu.go.id): Papua Pegunungan - Wamena. UU pembentukan menetapkan ibu kota di Kabupaten Jayawijaya dengan pusat pemerintahan di Wamena, jadi jawaban kota yang dipakai adalah Wamena (bank lama: 'Jayawijaya (Wamena)').",
    confidence: 0.95,
  }),
  provinceFact({ id: "papua-barat-daya", name: "Papua Barat Daya", capital: "Sorong" }),
];

// Countries: CAPITAL + CURRENCY always; OFFICIAL_LANGUAGE only when a
// single de jure official language is unambiguous (see header). Britannica
// quick facts (capital / monetary unit / official language), current-scope
// with expiry. Countries already in COUNTRY_FACTS (Prancis, Jerman, Brasil,
// Spanyol, Korea Selatan, Thailand, Vietnam, Mesir) are not repeated here.
function countryExpansionFacts(args: {
  id: string;
  name: string;
  aliases: string[];
  capital: string;
  currency: string;
  language?: string;
  source: string;
  notes?: string;
  confidence?: number;
}): FactRecord[] {
  const base = {
    entityId: args.id,
    entityName: args.name,
    entityType: "COUNTRY",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    expiresAt: EXPIRES_AT,
    confidence: args.confidence ?? 0.97,
    temporalScope: "current",
    notes:
      args.notes ??
      "Encyclopaedia Britannica quick facts: capital and monetary unit (and official language where stored); re-verify before expiry.",
  };
  const records: FactRecord[] = [
    { ...base, relation: "CAPITAL", answer: args.capital, answerType: "CITY" },
    { ...base, relation: "CURRENCY", answer: args.currency, answerType: "CURRENCY" },
  ];
  if (args.language) {
    records.push({
      ...base,
      relation: "OFFICIAL_LANGUAGE",
      answer: args.language,
      answerType: "LANGUAGE",
    });
  }
  return records;
}

export const COUNTRY_EXPANSION_FACTS: FactRecord[] = [
  // ASEAN (selain Thailand & Vietnam yang sudah ada di COUNTRY_FACTS)
  ...countryExpansionFacts({
    id: "indonesia", name: "Indonesia", aliases: ["Indonesia", "Republik Indonesia"],
    capital: "Jakarta", currency: "Rupiah", language: "Bahasa Indonesia",
    source: "https://www.britannica.com/summary/Indonesia",
    notes: "Britannica quick facts: capital Jakarta, official language Indonesian, monetary unit rupiah. UU IKN menetapkan Nusantara sebagai ibu kota negara, tetapi Jakarta tetap ibu kota sampai Keppres pemindahan diterbitkan, jadi jawaban saat ini Jakarta; wajib verifikasi ulang sebelum kedaluwarsa.",
    confidence: 0.95,
  }),
  ...countryExpansionFacts({
    id: "malaysia", name: "Malaysia", aliases: ["Malaysia"],
    capital: "Kuala Lumpur", currency: "Ringgit", language: "Bahasa Melayu",
    source: "https://www.britannica.com/summary/Malaysia",
    notes: "Britannica quick facts: capital Kuala Lumpur (administrative centre Putrajaya), official language Malay, monetary unit ringgit.",
  }),
  ...countryExpansionFacts({
    id: "singapura", name: "Singapura", aliases: ["Singapura", "Singapore"],
    capital: "Singapura", currency: "Dolar Singapura",
    source: "https://www.britannica.com/summary/Singapore",
    notes: "Britannica quick facts: capital Singapore, monetary unit Singapore dollar. No OFFICIAL_LANGUAGE record: four official languages (English, Malay, Mandarin, Tamil), so no single answer.",
  }),
  ...countryExpansionFacts({
    id: "filipina", name: "Filipina", aliases: ["Filipina", "Philippines", "Pilipinas"],
    capital: "Manila", currency: "Peso Filipina", language: "Bahasa Filipino",
    source: "https://www.britannica.com/summary/Philippines",
    notes: "Britannica quick facts: capital Manila, monetary unit Philippine peso. Filipino is the national/official language; English is co-official, so dated or 'sebutkan semua' wording must not resolve to this single answer.",
  }),
  ...countryExpansionFacts({
    id: "brunei-darussalam", name: "Brunei Darussalam", aliases: ["Brunei Darussalam", "Brunei"],
    capital: "Bandar Seri Begawan", currency: "Dolar Brunei", language: "Bahasa Melayu",
    source: "https://www.britannica.com/summary/Brunei",
  }),
  ...countryExpansionFacts({
    id: "laos", name: "Laos", aliases: ["Laos"],
    capital: "Vientiane", currency: "Kip Laos", language: "Bahasa Lao",
    source: "https://www.britannica.com/summary/Laos",
  }),
  ...countryExpansionFacts({
    id: "kamboja", name: "Kamboja", aliases: ["Kamboja", "Cambodia", "Kampuchea"],
    capital: "Phnom Penh", currency: "Riel Kamboja", language: "Bahasa Khmer",
    source: "https://www.britannica.com/summary/Cambodia",
  }),
  ...countryExpansionFacts({
    id: "myanmar", name: "Myanmar", aliases: ["Myanmar", "Burma"],
    capital: "Naypyidaw", currency: "Kyat Myanmar", language: "Bahasa Myanmar",
    source: "https://www.britannica.com/summary/Myanmar",
    notes: "Britannica quick facts: capital Nay Pyi Taw (Naypyidaw), official language Myanmar (Burmese), monetary unit Myanmar kyat.",
  }),
  ...countryExpansionFacts({
    id: "timor-leste", name: "Timor Leste", aliases: ["Timor Leste", "Timor-Leste", "East Timor"],
    capital: "Dili", currency: "Dolar Amerika Serikat",
    source: "https://www.britannica.com/summary/East-Timor",
    notes: "Britannica quick facts: capital Dili, monetary unit U.S. dollar. No OFFICIAL_LANGUAGE record: Portuguese and Tetum are co-official.",
  }),
  // Asia
  ...countryExpansionFacts({
    id: "jepang", name: "Jepang", aliases: ["Jepang", "Japan"],
    capital: "Tokyo", currency: "Yen",
    source: "https://www.britannica.com/summary/Japan",
    notes: "Britannica quick facts: capital Tokyo, monetary unit yen. No OFFICIAL_LANGUAGE record: Japanese is official de facto only.",
  }),
  ...countryExpansionFacts({
    id: "tiongkok", name: "Tiongkok", aliases: ["Tiongkok", "China", "Cina", "Republik Rakyat Tiongkok"],
    capital: "Beijing", currency: "Yuan", language: "Bahasa Mandarin",
    source: "https://www.britannica.com/summary/China",
    notes: "Britannica quick facts: capital Beijing, monetary unit yuan (renminbi), official language Mandarin Chinese (Putonghua).",
  }),
  ...countryExpansionFacts({
    id: "india", name: "India", aliases: ["India"],
    capital: "New Delhi", currency: "Rupee India",
    source: "https://www.britannica.com/summary/India",
    notes: "Britannica quick facts: capital New Delhi, monetary unit Indian rupee. No OFFICIAL_LANGUAGE record: Hindi and English are both official at union level.",
  }),
  ...countryExpansionFacts({
    id: "arab-saudi", name: "Arab Saudi", aliases: ["Arab Saudi", "Saudi Arabia"],
    capital: "Riyadh", currency: "Riyal Arab Saudi", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Saudi-Arabia",
  }),
  ...countryExpansionFacts({
    id: "turki", name: "Turki", aliases: ["Turki", "Turkey", "Turkiye", "Türkiye"],
    capital: "Ankara", currency: "Lira Turki", language: "Bahasa Turki",
    source: "https://www.britannica.com/summary/Turkey",
    notes: "Britannica quick facts: capital Ankara (not Istanbul), official language Turkish, monetary unit Turkish lira.",
  }),
  // Eropa
  ...countryExpansionFacts({
    id: "britania-raya", name: "Britania Raya",
    aliases: ["Britania Raya", "Inggris", "United Kingdom", "UK"],
    capital: "London", currency: "Poundsterling",
    source: "https://www.britannica.com/summary/United-Kingdom",
    notes: "Britannica quick facts: capital London, monetary unit pound sterling. No OFFICIAL_LANGUAGE record: English is de facto at UK level.",
  }),
  ...countryExpansionFacts({
    id: "italia", name: "Italia", aliases: ["Italia", "Italy"],
    capital: "Roma", currency: "Euro", language: "Bahasa Italia",
    source: "https://www.britannica.com/summary/Italy",
  }),
  ...countryExpansionFacts({
    id: "rusia", name: "Rusia", aliases: ["Rusia", "Russia", "Federasi Rusia"],
    capital: "Moskow", currency: "Rubel Rusia", language: "Bahasa Rusia",
    source: "https://www.britannica.com/summary/Russia",
  }),
  ...countryExpansionFacts({
    id: "belanda", name: "Belanda", aliases: ["Belanda", "Netherlands", "Holland"],
    capital: "Amsterdam", currency: "Euro", language: "Bahasa Belanda",
    source: "https://www.britannica.com/summary/Netherlands",
    notes: "Britannica quick facts: capital Amsterdam (seat of government The Hague), official language Dutch, monetary unit euro.",
  }),
  ...countryExpansionFacts({
    id: "kroasia", name: "Kroasia", aliases: ["Kroasia", "Croatia"],
    capital: "Zagreb", currency: "Euro", language: "Bahasa Kroasia",
    source: "https://www.britannica.com/place/Croatia",
    notes: "Britannica quick facts: capital Zagreb, official language Croatian, monetary unit euro (adopted 2023, replacing the kuna).",
  }),
  // Amerika
  ...countryExpansionFacts({
    id: "amerika-serikat", name: "Amerika Serikat",
    aliases: ["Amerika Serikat", "United States", "USA", "AS"],
    capital: "Washington D.C.", currency: "Dolar Amerika Serikat",
    source: "https://www.britannica.com/summary/United-States",
    notes: "Britannica quick facts: capital Washington, D.C., monetary unit U.S. dollar. No OFFICIAL_LANGUAGE record: English has no long-standing de jure federal status.",
  }),
  ...countryExpansionFacts({
    id: "kanada", name: "Kanada", aliases: ["Kanada", "Canada"],
    capital: "Ottawa", currency: "Dolar Kanada",
    source: "https://www.britannica.com/summary/Canada",
    notes: "Britannica quick facts: capital Ottawa, monetary unit Canadian dollar. No OFFICIAL_LANGUAGE record: English and French are co-official.",
  }),
  ...countryExpansionFacts({
    id: "meksiko", name: "Meksiko", aliases: ["Meksiko", "Mexico"],
    capital: "Mexico City", currency: "Peso Meksiko",
    source: "https://www.britannica.com/summary/Mexico",
    notes: "Britannica quick facts: capital Mexico City, monetary unit Mexican peso. No OFFICIAL_LANGUAGE record: Spanish is de facto.",
  }),
  ...countryExpansionFacts({
    id: "argentina", name: "Argentina", aliases: ["Argentina"],
    capital: "Buenos Aires", currency: "Peso Argentina",
    source: "https://www.britannica.com/summary/Argentina",
    notes: "Britannica quick facts: capital Buenos Aires, monetary unit Argentine peso. No OFFICIAL_LANGUAGE record: Spanish is de facto.",
  }),
  // Afrika
  ...countryExpansionFacts({
    id: "afrika-selatan", name: "Afrika Selatan", aliases: ["Afrika Selatan", "South Africa"],
    capital: "Pretoria", currency: "Rand Afrika Selatan",
    source: "https://www.britannica.com/facts/South-Africa",
    notes: "Britannica quick facts: de facto capitals Pretoria (executive), Cape Town (legislative), Bloemfontein (judicial); stored answer is the executive/administrative capital Pretoria. Monetary unit rand. No OFFICIAL_LANGUAGE record: 12 official languages.",
    confidence: 0.94,
  }),
  ...countryExpansionFacts({
    id: "nigeria", name: "Nigeria", aliases: ["Nigeria"],
    capital: "Abuja", currency: "Naira Nigeria", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Nigeria",
    notes: "Britannica quick facts: capital Abuja (not Lagos), official language English, monetary unit naira.",
  }),
  // Oseania
  ...countryExpansionFacts({
    id: "australia", name: "Australia", aliases: ["Australia"],
    capital: "Canberra", currency: "Dolar Australia",
    source: "https://www.britannica.com/summary/Australia",
    notes: "Britannica quick facts: capital Canberra (not Sydney), monetary unit Australian dollar. No OFFICIAL_LANGUAGE record: English is de facto.",
  }),
  ...countryExpansionFacts({
    id: "selandia-baru", name: "Selandia Baru", aliases: ["Selandia Baru", "New Zealand"],
    capital: "Wellington", currency: "Dolar Selandia Baru",
    source: "https://www.britannica.com/summary/New-Zealand",
    notes: "Britannica quick facts: capital Wellington, monetary unit New Zealand dollar. No OFFICIAL_LANGUAGE record: English, Maori, and NZ Sign Language have official status.",
  }),
];
