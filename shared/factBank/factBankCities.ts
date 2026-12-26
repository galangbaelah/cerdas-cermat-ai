/**
 * Fact bank expansion (v1.4.29, batch 3): famous Indonesian cities /
 * regencies -> province (LOCATED_IN_PROVINCE).
 *
 * Single official source for every record: Keputusan Menteri Dalam Negeri
 * Nomor 300.2.2-2138 Tahun 2025 tentang Pemberian dan Pemutakhiran Kode,
 * Data Wilayah Administrasi Pemerintahan, dan Pulau (Kemendagri, via JDIH
 * BPK), Lampiran B: rincian kode dan data wilayah administrasi pemerintahan
 * kabupaten/kota per provinsi seluruh Indonesia. Lampiran C of the same
 * decree names the ibu kota kabupaten/kota, which covers the three entries
 * that are regency capitals rather than autonomous cities (Purwokerto /
 * Kabupaten Banyumas, Timika / Kabupaten Mimika, Wamena / Kabupaten
 * Jayawijaya); those deliberately get no "Kota X" alias.
 *
 * Alias safety: a "Kota X" and/or "Kabupaten X" alias is only generated when
 * that autonomous region exists AND sits in the same province as the answer,
 * so same-name kota/kabupaten pairs (Bogor, Bekasi, Malang, Kediri, ...)
 * can never point at a different province. Kabupaten-only names (Garut,
 * Jember, Banyuwangi, Mamuju, Manokwari, Merauke, Nabire) get no "Kota X"
 * alias. All records are current-scope with an expiry so they must be
 * re-verified after any pemekaran.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";
const EXPIRES_AT = "2027-12-24";

// Kepmendagri 300.2.2-2138 Tahun 2025 (Kemendagri) via peraturan.bpk.go.id.
const CITY_LIST_SOURCE =
  "https://peraturan.bpk.go.id/Download/384752/Kepmen%20300.2.2-2138%20Tahun%202025.pdf";
const CITY_LIST_NOTES =
  "Kepmendagri No. 300.2.2-2138 Tahun 2025 Lampiran B: rincian kabupaten/kota per provinsi seluruh Indonesia; verifikasi ulang sebelum kedaluwarsa.";

type CityKind = "kota" | "kota-kabupaten" | "kabupaten" | "ibu-kota-kabupaten";

function cityFact(args: {
  id: string;
  name: string;
  province: string;
  kind?: CityKind;
  aliases?: string[];
  notes?: string;
  confidence?: number;
}): FactRecord {
  const kind = args.kind ?? "kota";
  const aliases = new Set<string>([args.name]);
  if (kind === "kota" || kind === "kota-kabupaten") {
    aliases.add(`Kota ${args.name}`);
  }
  if (kind === "kabupaten" || kind === "kota-kabupaten") {
    aliases.add(`Kabupaten ${args.name}`);
  }
  for (const alias of args.aliases ?? []) aliases.add(alias);
  return {
    entityId: `kota-${args.id}`,
    entityName: args.name,
    entityType: "CITY",
    relation: "LOCATED_IN_PROVINCE",
    answer: args.province,
    answerType: "PROVINCE",
    aliases: [...aliases],
    source: CITY_LIST_SOURCE,
    verifiedAt: VERIFIED_AT,
    expiresAt: EXPIRES_AT,
    confidence: args.confidence ?? 0.98,
    temporalScope: "current",
    notes: args.notes ?? CITY_LIST_NOTES,
  };
}

export const CITY_PROVINCE_FACTS: FactRecord[] = [
  // Jawa Timur
  cityFact({ id: "surabaya", name: "Surabaya", province: "Jawa Timur" }),
  cityFact({ id: "malang", name: "Malang", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "kediri", name: "Kediri", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "madiun", name: "Madiun", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "jember", name: "Jember", province: "Jawa Timur", kind: "kabupaten" }),
  cityFact({ id: "banyuwangi", name: "Banyuwangi", province: "Jawa Timur", kind: "kabupaten" }),
  cityFact({ id: "probolinggo", name: "Probolinggo", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "pasuruan", name: "Pasuruan", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "mojokerto", name: "Mojokerto", province: "Jawa Timur", kind: "kota-kabupaten" }),
  cityFact({ id: "blitar", name: "Blitar", province: "Jawa Timur", kind: "kota-kabupaten" }),
  // Jawa Tengah & DI Yogyakarta
  cityFact({ id: "semarang", name: "Semarang", province: "Jawa Tengah" }),
  cityFact({ id: "surakarta", name: "Surakarta", province: "Jawa Tengah", aliases: ["Solo", "Kota Solo"] }),
  cityFact({
    id: "purwokerto", name: "Purwokerto", province: "Jawa Tengah", kind: "ibu-kota-kabupaten",
    aliases: ["Banyumas", "Kabupaten Banyumas"],
    notes: "Kepmendagri 300.2.2-2138/2025 Lampiran B-C: Purwokerto ibu kota Kabupaten Banyumas, Jawa Tengah; bukan kota otonom, jadi tanpa alias Kota Purwokerto.",
  }),
  cityFact({ id: "tegal", name: "Tegal", province: "Jawa Tengah", kind: "kota-kabupaten" }),
  cityFact({ id: "pekalongan", name: "Pekalongan", province: "Jawa Tengah", kind: "kota-kabupaten" }),
  cityFact({ id: "magelang", name: "Magelang", province: "Jawa Tengah", kind: "kota-kabupaten" }),
  cityFact({ id: "yogyakarta", name: "Yogyakarta", province: "DI Yogyakarta", aliases: ["Jogja", "Jogjakarta"] }),
  // Jawa Barat & Banten
  cityFact({ id: "bandung", name: "Bandung", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "bogor", name: "Bogor", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "depok", name: "Depok", province: "Jawa Barat" }),
  cityFact({ id: "bekasi", name: "Bekasi", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "cirebon", name: "Cirebon", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "sukabumi", name: "Sukabumi", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "tasikmalaya", name: "Tasikmalaya", province: "Jawa Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "garut", name: "Garut", province: "Jawa Barat", kind: "kabupaten" }),
  cityFact({ id: "tangerang", name: "Tangerang", province: "Banten", kind: "kota-kabupaten" }),
  cityFact({ id: "serang", name: "Serang", province: "Banten", kind: "kota-kabupaten" }),
  cityFact({ id: "cilegon", name: "Cilegon", province: "Banten" }),
  // Sumatera
  cityFact({ id: "banda-aceh", name: "Banda Aceh", province: "Aceh" }),
  cityFact({ id: "lhokseumawe", name: "Lhokseumawe", province: "Aceh" }),
  cityFact({ id: "medan", name: "Medan", province: "Sumatera Utara" }),
  cityFact({ id: "padang", name: "Padang", province: "Sumatera Barat" }),
  cityFact({ id: "bukittinggi", name: "Bukittinggi", province: "Sumatera Barat" }),
  cityFact({ id: "pekanbaru", name: "Pekanbaru", province: "Riau" }),
  cityFact({ id: "dumai", name: "Dumai", province: "Riau" }),
  cityFact({
    id: "tanjung-pinang", name: "Tanjung Pinang", province: "Kepulauan Riau",
    aliases: ["Tanjungpinang", "Kota Tanjungpinang"],
  }),
  cityFact({ id: "batam", name: "Batam", province: "Kepulauan Riau" }),
  cityFact({ id: "jambi", name: "Jambi", province: "Jambi" }),
  cityFact({ id: "palembang", name: "Palembang", province: "Sumatera Selatan" }),
  cityFact({
    id: "pangkal-pinang", name: "Pangkal Pinang", province: "Kepulauan Bangka Belitung",
    aliases: ["Pangkalpinang", "Kota Pangkalpinang"],
  }),
  cityFact({ id: "bengkulu", name: "Bengkulu", province: "Bengkulu" }),
  cityFact({ id: "bandar-lampung", name: "Bandar Lampung", province: "Lampung" }),
  // Kalimantan
  cityFact({ id: "pontianak", name: "Pontianak", province: "Kalimantan Barat" }),
  cityFact({ id: "singkawang", name: "Singkawang", province: "Kalimantan Barat" }),
  cityFact({
    id: "palangka-raya", name: "Palangka Raya", province: "Kalimantan Tengah",
    aliases: ["Palangkaraya", "Kota Palangkaraya"],
  }),
  cityFact({ id: "banjarmasin", name: "Banjarmasin", province: "Kalimantan Selatan" }),
  cityFact({ id: "banjarbaru", name: "Banjarbaru", province: "Kalimantan Selatan" }),
  cityFact({ id: "balikpapan", name: "Balikpapan", province: "Kalimantan Timur" }),
  cityFact({ id: "samarinda", name: "Samarinda", province: "Kalimantan Timur" }),
  cityFact({ id: "tarakan", name: "Tarakan", province: "Kalimantan Utara" }),
  // Sulawesi
  cityFact({ id: "makassar", name: "Makassar", province: "Sulawesi Selatan" }),
  cityFact({ id: "parepare", name: "Parepare", province: "Sulawesi Selatan" }),
  cityFact({ id: "manado", name: "Manado", province: "Sulawesi Utara" }),
  cityFact({ id: "bitung", name: "Bitung", province: "Sulawesi Utara" }),
  cityFact({ id: "palu", name: "Palu", province: "Sulawesi Tengah" }),
  cityFact({ id: "kendari", name: "Kendari", province: "Sulawesi Tenggara" }),
  cityFact({ id: "gorontalo", name: "Gorontalo", province: "Gorontalo", kind: "kota-kabupaten" }),
  cityFact({ id: "mamuju", name: "Mamuju", province: "Sulawesi Barat", kind: "kabupaten" }),
  // Bali & Nusa Tenggara
  cityFact({ id: "denpasar", name: "Denpasar", province: "Bali" }),
  cityFact({ id: "mataram", name: "Mataram", province: "Nusa Tenggara Barat" }),
  cityFact({ id: "bima", name: "Bima", province: "Nusa Tenggara Barat", kind: "kota-kabupaten" }),
  cityFact({ id: "kupang", name: "Kupang", province: "Nusa Tenggara Timur" }),
  // Maluku
  cityFact({ id: "ambon", name: "Ambon", province: "Maluku" }),
  cityFact({ id: "ternate", name: "Ternate", province: "Maluku Utara" }),
  // Papua
  cityFact({ id: "jayapura", name: "Jayapura", province: "Papua", kind: "kota-kabupaten" }),
  cityFact({ id: "sorong", name: "Sorong", province: "Papua Barat Daya", kind: "kota-kabupaten" }),
  cityFact({ id: "manokwari", name: "Manokwari", province: "Papua Barat", kind: "kabupaten" }),
  cityFact({ id: "merauke", name: "Merauke", province: "Papua Selatan", kind: "kabupaten" }),
  cityFact({
    id: "timika", name: "Timika", province: "Papua Tengah", kind: "ibu-kota-kabupaten",
    aliases: ["Mimika", "Kabupaten Mimika"],
    notes: "Kepmendagri 300.2.2-2138/2025 Lampiran B-C: Timika ibu kota Kabupaten Mimika, Papua Tengah; bukan kota otonom, jadi tanpa alias Kota Timika.",
  }),
  cityFact({ id: "nabire", name: "Nabire", province: "Papua Tengah", kind: "kabupaten" }),
  cityFact({
    id: "wamena", name: "Wamena", province: "Papua Pegunungan", kind: "ibu-kota-kabupaten",
    aliases: ["Jayawijaya", "Kabupaten Jayawijaya"],
    notes: "Kepmendagri 300.2.2-2138/2025 Lampiran B-C: Wamena ibu kota Kabupaten Jayawijaya, Papua Pegunungan; bukan kota otonom, jadi tanpa alias Kota Wamena.",
  }),
];
