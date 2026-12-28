/**
 * Mengenali soal yang jawabannya bisa berganti walaupun soalnya tidak menyebut waktu:
 * "Siapa CEO Apple?", "Siapa juara dunia MotoGP?", "Berapa jumlah negara anggota ASEAN?".
 * Ingatan model untuk soal seperti ini cepat basi, jadi jawabannya harus dicari dulu.
 *
 * Yang dinilai adalah bentuk soalnya, bukan nama orang atau lembaganya.
 */

const ASKS_WHO =
  /^(?:siapa(?:kah)?)\s+(?:nama\s+)?(?:(?:orang\s+)?yang\s+(?:menjabat|menjadi|memegang)\s+)?(?:sebagai\s+|jabatan\s+)?/;

const OFFICE =
  /^(?:wakil\s+)?(?:presiden|perdana\s+menteri|pm|kanselir|menteri|menko|menkeu|menlu|menhan|mendagri|gubernur|wagub|bupati|wali\s?kota|kapolri|kapolda|panglima|kepala|ketua|sekretaris\s+jenderal|sekjen|direktur|dirut|ceo|rektor|jaksa\s+agung|pelatih|manajer|kapten\s+(?:tim|timnas)|(?:sri\s+)?paus|duta\s+besar|pemimpin)\b/;

/** Raja dan ratu hanya untuk monarki yang masih ada; sisanya soal sejarah. */
const REIGNING =
  /^(?:raja|ratu|kaisar|sultan|yang\s+di-?pertuan\s+agong)\s+(?:kerajaan\s+)?(?:inggris|britania|belanda|belgia|spanyol|swedia|norwegia|denmark|jepang|thailand|kamboja|malaysia|brunei|arab\s+saudi|yordania|maroko|bahrain|yogyakarta|jogja)\b/;

const TITLE_HOLDER =
  /^(?:juara\s+(?:bertahan|dunia)|juara\s+(?:liga|piala|euro|copa)|pemegang\s+(?:rekor|gelar)|pemenang\s+(?:liga|piala|ballon|nobel)|peraih\s+(?:ballon|nobel|sepatu\s+emas)|pencetak\s+gol\s+terbanyak|top\s+skor|(?:orang|manusia|pria|wanita|atlet)\s+(?:ter(?:kaya|tua|cepat|tinggi)))\b/;

const CHANGING_COUNT =
  /^(?:(?:ada\s+)?berapa(?:kah)?\s+)(?:jumlah\s+|banyak\s+)?(?:(?:negara\s+)?anggota\s+(?:asean|pbb|uni\s+eropa|nato|brics|g20|opec|oki|apec|commonwealth)|(?:penduduk|populasi)\s+\S)/;

/** Penanda bahwa soal menunjuk satu peristiwa atau masa tertentu, sehingga jawabannya tetap. */
const FIXED_IN_TIME =
  /\b(?:pertama|kedua|ketiga|ke(?:empat|lima|enam|tujuh|delapan|sembilan|sepuluh)|terakhir|mendatang|berikutnya|tersebut|itu|ke\s?-?\s?\d+|[12]\d{3}|mantan|bekas|terdahulu|sebelum(?:nya)?|setelah|sesudah|pengganti|menggantikan|digantikan|ketika|semasa|saat\s+(?!ini)|pada\s+(?:masa|saat|zaman|waktu|era|perang)|masa\s+\S|zaman|era|abad|perang|proklamasi|kemerdekaan|pendiri|sejarah|terlama|termuda|orde|revolusi|darurat|sementara|pemberi|pemberontakan|perlawanan|gerakan|kudeta|ekspedisi|delegasi|perundingan|konferensi|panglima\s+besar)\b/;

/** Lembaga dan negara yang sudah tidak ada: jabatannya tidak akan berganti lagi. */
const DEFUNCT =
  /\b(?:bpupki|ppki|panitia\s+sembilan|konstituante|pki|knip|budi\s+utomo|boedi\s+oetomo|sarekat\s+islam|indische\s+partij|kongres|voc|hindia\s+belanda|gubernur\s+jenderal|gubernur-jenderal|ris|republik\s+indonesia\s+serikat|pdri|prri|permesta|uni\s+soviet|yugoslavia|cekoslowakia|jerman\s+(?:timur|barat|nazi)|nazi|vietnam\s+(?:selatan|utara)|majapahit|sriwijaya|mataram|demak|samudra\s+pasai|ottoman|usmaniyah|romawi|liga\s+bangsa)\b/;

/** "yang ..." di belakang jabatan menunjuk orang tertentu, kecuali hanya menyatakan masih menjabat. */
const DESCRIBES_ONE_PERSON =
  /\byang\s+(?!(?:sedang\s+|masih\s+)?(?:menjabat|berkuasa|memimpin|aktif)(?:\s+(?:saat\s+ini|sekarang))?\s*$)|\b(?:di|dalam|pada)\s+(?:film|novel|cerita|dongeng|kartun|anime|gim|game|serial)\b/;

function normalize(question: string): string {
  return (question || "")
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[?!.,"“”]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True bila jawaban soal ini bisa berganti seiring waktu padahal soalnya tidak menyebut waktu. */
export function asksChangingFact(question: string): boolean {
  if (!question || /\n|\b[A-E][.)]\s+\S/.test(question.trim())) return false;
  const q = normalize(question);
  if (q.length > 110 || FIXED_IN_TIME.test(q) || DEFUNCT.test(q) || DESCRIBES_ONE_PERSON.test(q.replace(ASKS_WHO, ""))) return false;
  if (CHANGING_COUNT.test(q)) return true;
  if (!ASKS_WHO.test(q)) return false;
  const subject = q.replace(ASKS_WHO, "");
  return OFFICE.test(subject) || REIGNING.test(subject) || TITLE_HOLDER.test(subject);
}

/** Menambahkan tahun berjalan supaya mesin pencari tidak mengembalikan halaman lama. */
export function toCurrentSearchQuery(question: string, now: Date = new Date()): string {
  const clean = (question || "").trim();
  if (/\b(?:19|20)\d{2}\b/.test(clean)) return clean;
  if (!asksChangingFact(clean) && !(/\bsaat\s+ini\b|\bsekarang\b/i.test(clean) && /^\s*siapa/i.test(clean))) return clean;
  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Jakarta" }).format(now);
  const base = clean.replace(/[?\s]+$/, "");
  return /\b(?:saat\s+ini|sekarang)\b/i.test(base) ? `${base} ${year}` : `${base} saat ini ${year}`;
}
