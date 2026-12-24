/**
 * Culture fact bank batch 4 (v1.4.30): gamelan instruments, regional
 * phrases, and additional landmarks.
 *
 * Gamelan: PLAYING_METHOD (how it is played) and FUNCTION (its role in the
 * ensemble) are separate records, mirroring the legacy GAMELAN_INSTRUMENTS
 * trait bank in localGeneralKnowledge.ts; that bank still owns trait-clue
 * identification, these records only answer named-instrument questions.
 * Regional phrases: one clear school-level meaning per phrase, extending
 * the legacy REGIONAL_PHRASES list; greetings whose literal meaning is a
 * blessing are answered as the greeting itself ("Salam sejahtera").
 * Landmarks: LOCATED_IN (answerType COUNTRY) and LOCATED_IN_CITY
 * (answerType CITY) are separate records so a country question can never
 * be answered with a city or vice versa. City is only stored where the
 * landmark sits unambiguously in that city (Machu Picchu, Stonehenge,
 * Prambanan and Penataran get country only). The eight landmarks already
 * in factBank.ts LANDMARK_FACTS are not repeated here.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

const UNESCO_GAMELAN = "https://ich.unesco.org/en/RL/gamelan-01607";
const KEMDIKBUD_GAMELAN_JAWA = "https://budaya.data.kemdikbud.go.id/wbtb/objek/AA000001";
const BRITANNICA_GAMELAN = "https://www.britannica.com/art/gamelan";
const KBBI = "https://kbbi.kemdikbud.go.id/entri/";

function gamelanPair(args: {
  id: string;
  name: string;
  aliases: string[];
  method: string;
  functionAnswer: string;
  source: string;
  notes: string;
}): FactRecord[] {
  const base = {
    entityId: `gamelan-${args.id}`,
    entityName: args.name,
    entityType: "GAMELAN_INSTRUMENT",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.96,
    temporalScope: "static",
    notes: args.notes,
  };
  return [
    { ...base, relation: "PLAYING_METHOD", answer: args.method, answerType: "METHOD" },
    { ...base, relation: "FUNCTION", answer: args.functionAnswer, answerType: "FUNCTION" },
  ];
}

export const GAMELAN_FACTS: FactRecord[] = [
  ...gamelanPair({
    id: "saron", name: "Saron", aliases: ["Saron"],
    method: "Dipukul", functionAnswer: "Memainkan melodi pokok (balungan)",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: saron are thick bronze slabs struck with a mallet, playing the main theme (balungan) in Javanese gamelan.",
  }),
  ...gamelanPair({
    id: "bonang", name: "Bonang", aliases: ["Bonang"],
    method: "Dipukul", functionAnswer: "Menghias melodi gamelan",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: bonang is a set of knobbed kettle gongs laid flat, struck with padded beaters; an elaborating (melody-ornamenting) instrument.",
  }),
  ...gamelanPair({
    id: "gong", name: "Gong", aliases: ["Gong", "Gong ageng"],
    method: "Dipukul", functionAnswer: "Menandai akhir gending",
    source: UNESCO_GAMELAN,
    notes: "UNESCO gamelan inscription: the large hanging gong is struck to mark the end of the gongan/gending cycle.",
  }),
  ...gamelanPair({
    id: "kendang", name: "Kendang", aliases: ["Kendang", "Gendang"],
    method: "Ditepak", functionAnswer: "Mengatur tempo dan irama",
    source: KEMDIKBUD_GAMELAN_JAWA,
    notes: "Kemdikbud Warisan Budaya (Gamelan Jawa): kendang is a skin-membrane drum played with the hands (ditepak) and leads tempo/rhythm.",
  }),
  ...gamelanPair({
    id: "kenong", name: "Kenong", aliases: ["Kenong"],
    method: "Dipukul", functionAnswer: "Menandai pembagian kalimat gending",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: kenong are large kettle gongs struck with padded beaters, punctuating/dividing the melodic phrases (colotomic structure).",
  }),
  ...gamelanPair({
    id: "kempul", name: "Kempul", aliases: ["Kempul"],
    method: "Dipukul", functionAnswer: "Menandai irama gending",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: kempul are smaller hanging gongs struck to subdivide and punctuate the rhythmic cycle between kenong strokes.",
  }),
  ...gamelanPair({
    id: "gender", name: "Gender", aliases: ["Gender"],
    method: "Dipukul", functionAnswer: "Menghias melodi gamelan",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: gender has thin bronze slabs suspended over tube resonators, struck with two padded disc mallets; an elaborating instrument. Not the English word 'gender'.",
  }),
  ...gamelanPair({
    id: "gambang", name: "Gambang", aliases: ["Gambang"],
    method: "Dipukul", functionAnswer: "Menghias melodi gamelan",
    source: KEMDIKBUD_GAMELAN_JAWA,
    notes: "Kemdikbud Warisan Budaya (Gamelan Jawa): gambang is a wooden xylophone struck with two beaters, ornamenting the melody.",
  }),
  ...gamelanPair({
    id: "rebab", name: "Rebab", aliases: ["Rebab"],
    method: "Digesek", functionAnswer: "Memimpin melodi gamelan",
    source: BRITANNICA_GAMELAN,
    notes: "Britannica: rebab is a two-stringed spike fiddle played with a bow (digesek); in Javanese gamelan it leads/guides the melody (pamurba lagu).",
  }),
  ...gamelanPair({
    id: "suling", name: "Suling gamelan", aliases: ["Suling gamelan", "Suling"],
    method: "Ditiup", functionAnswer: "Menghias melodi gamelan",
    source: UNESCO_GAMELAN,
    notes: "UNESCO gamelan inscription: suling is the bamboo end-blown flute (ditiup) that ornaments the melody.",
  }),
];

function phrase(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
  confidence = 0.95,
): FactRecord {
  return {
    entityId: `frasa-${entityId}`,
    entityName,
    entityType: "PHRASE",
    relation: "PHRASE_MEANING",
    answer,
    answerType: "MEANING",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence,
    temporalScope: "static",
    notes,
  };
}

export const REGIONAL_PHRASE_FACTS: FactRecord[] = [
  phrase("horas", "Horas", "Salam sejahtera", ["Horas"],
    `${KBBI}horas`,
    "KBBI: horas (Batak) is an exclamation expressing selamat; the Batak greeting wishing safety/well-being.", 0.96),
  phrase("sampurasun", "Sampurasun", "Salam sejahtera", ["Sampurasun"],
    `${KBBI}sampurasun`,
    "Sundanese traditional greeting (answered 'rampes'); a wish that the other person be whole/well, used as salam."),
  phrase("sugeng-rawuh", "Sugeng rawuh", "Selamat datang", ["Sugeng rawuh"],
    `${KBBI}sugeng`,
    "Javanese (krama) sugeng rawuh = selamat datang, said to a guest on arrival; also in legacy REGIONAL_PHRASES."),
  phrase("matur-nuwun", "Matur nuwun", "Terima kasih", ["Matur nuwun"],
    `${KBBI}matur`,
    "Javanese matur nuwun = terima kasih; also in legacy REGIONAL_PHRASES."),
  phrase("hatur-nuhun", "Hatur nuhun", "Terima kasih", ["Hatur nuhun"],
    `${KBBI}hatur`,
    "Sundanese hatur nuhun = terima kasih; also in legacy REGIONAL_PHRASES."),
  phrase("wilujeng-sumping", "Wilujeng sumping", "Selamat datang", ["Wilujeng sumping"],
    `${KBBI}wilujeng`,
    "Sundanese wilujeng sumping = selamat datang; also in legacy REGIONAL_PHRASES."),
  phrase("suksma", "Suksma", "Terima kasih", ["Suksma", "Matur suksma"],
    "https://basaibubali.org/w/index.php?title=Om_swastyastu&uselang=id",
    "Balinese (matur) suksma = terima kasih; Balai Bahasa Bali-verified Balinese dictionary usage; legacy REGIONAL_PHRASES has 'matur suksma'."),
  phrase("om-swastiastu", "Om swastiastu", "Salam sejahtera", ["Om swastiastu", "Om swastyastu", "Om suastiastu"],
    "https://kemenag.go.id/kamus-keagamaan?page=7",
    "Kementerian Agama Kamus Keagamaan: Om Swastyastu is the Hindu greeting meaning 'ya Tuhan, semoga semua dalam keadaan selamat'; used as salam in Bali."),
  phrase("daeng", "Daeng", "Sapaan hormat untuk kakak", ["Daeng"],
    `${KBBI}daeng`,
    "KBBI: daeng is a Bugis noble title; in Makassar/Bugis everyday use it is a respectful address for an elder (kakak).", 0.92),
  phrase("beta", "Beta", "Saya", ["Beta"],
    `${KBBI}beta`,
    "KBBI: beta is a pronoun meaning saya, used in Maluku (Ambon Malay) among others.", 0.96),
  phrase("katong", "Katong", "Kami", ["Katong"],
    `${KBBI}katong`,
    "Ambon Malay katong (kita + orang) = kami/kita, first-person plural."),
  phrase("mauliate", "Mauliate", "Terima kasih", ["Mauliate"],
    `${KBBI}mauliate`,
    "Batak mauliate = terima kasih; also in legacy REGIONAL_PHRASES."),
  phrase("mator-sakalangkong", "Mator sakalangkong", "Terima kasih",
    ["Mator sakalangkong", "Matur sakalangkong"],
    `${KBBI}sakalangkong`,
    "Madurese mator sakalangkong = terima kasih; also in legacy REGIONAL_PHRASES."),
  phrase("kulanuwun", "Kulanuwun", "Permisi", ["Kulanuwun", "Kula nuwun"],
    `${KBBI}kulanuwun`,
    "Javanese kulanuwun = permisi, said when arriving/entering or passing."),
];

function landmark(args: {
  id: string;
  name: string;
  aliases: string[];
  country: string;
  city?: string;
  source: string;
  notes: string;
}): FactRecord[] {
  const base = {
    entityId: `landmark-${args.id}`,
    entityName: args.name,
    entityType: "LANDMARK",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
  const records: FactRecord[] = [
    { ...base, relation: "LOCATED_IN", answer: args.country, answerType: "COUNTRY" },
  ];
  if (args.city) {
    records.push({ ...base, relation: "LOCATED_IN_CITY", answer: args.city, answerType: "CITY" });
  }
  return records;
}

export const LANDMARK2_FACTS: FactRecord[] = [
  ...landmark({
    id: "menara-pisa", name: "Menara Pisa", aliases: ["Menara Pisa", "Leaning Tower of Pisa"],
    country: "Italia", city: "Pisa",
    source: "https://whc.unesco.org/en/list/395",
    notes: "UNESCO Piazza del Duomo, Pisa (Italy), including the Leaning Tower.",
  }),
  ...landmark({
    id: "big-ben", name: "Big Ben", aliases: ["Big Ben", "Menara Elizabeth", "Elizabeth Tower"],
    country: "Britania Raya", city: "London",
    source: "https://whc.unesco.org/en/list/426",
    notes: "UNESCO Palace of Westminster, London (United Kingdom); Big Ben is the great bell of the Elizabeth Tower.",
  }),
  ...landmark({
    id: "opera-sydney", name: "Gedung Opera Sydney",
    aliases: ["Gedung Opera Sydney", "Opera Sydney", "Sydney Opera House"],
    country: "Australia", city: "Sydney",
    source: "https://whc.unesco.org/en/list/166",
    notes: "UNESCO Sydney Opera House (Australia).",
  }),
  ...landmark({
    id: "burj-khalifa", name: "Burj Khalifa", aliases: ["Burj Khalifa"],
    country: "Uni Emirat Arab", city: "Dubai",
    source: "https://www.burjkhalifa.ae/en/",
    notes: "Official Burj Khalifa site: the tower stands in Downtown Dubai, United Arab Emirates.",
  }),
  ...landmark({
    id: "petronas", name: "Menara Kembar Petronas",
    aliases: ["Menara Kembar Petronas", "Petronas", "Petronas Twin Towers"],
    country: "Malaysia", city: "Kuala Lumpur",
    source: "https://www.petronastwintowers.com.my/",
    notes: "Official PETRONAS Twin Towers site: Kuala Lumpur, Malaysia.",
  }),
  ...landmark({
    id: "merlion", name: "Merlion", aliases: ["Merlion", "Patung Merlion"],
    country: "Singapura", city: "Singapura",
    source: "https://www.visitsingapore.com/see-do-singapore/recreation-leisure/viewpoints/merlion-park/",
    notes: "Visit Singapore (official tourism): Merlion Park at Marina Bay, Singapore.",
  }),
  ...landmark({
    id: "sagrada-familia", name: "Sagrada Familia",
    aliases: ["Sagrada Familia", "Sagrada Família", "La Sagrada Familia"],
    country: "Spanyol", city: "Barcelona",
    source: "https://whc.unesco.org/en/list/320",
    notes: "UNESCO Works of Antoni Gaudí, Barcelona (Spain), including the Sagrada Família.",
  }),
  ...landmark({
    id: "machu-picchu", name: "Machu Picchu", aliases: ["Machu Picchu"],
    country: "Peru",
    source: "https://whc.unesco.org/en/list/274",
    notes: "UNESCO Historic Sanctuary of Machu Picchu (Peru); no single host city stored (Cusco region).",
  }),
  ...landmark({
    id: "kristus-penebus", name: "Patung Kristus Penebus",
    aliases: ["Patung Kristus Penebus", "Kristus Penebus", "Christ the Redeemer", "Cristo Redentor"],
    country: "Brasil", city: "Rio de Janeiro",
    source: "https://www.britannica.com/topic/Christ-the-Redeemer",
    notes: "Britannica: Christ the Redeemer statue on Corcovado, Rio de Janeiro, Brazil.",
  }),
  ...landmark({
    id: "acropolis", name: "Acropolis", aliases: ["Acropolis", "Akropolis", "Acropolis Athena"],
    country: "Yunani", city: "Athena",
    source: "https://whc.unesco.org/en/list/404",
    notes: "UNESCO Acropolis, Athens (Greece).",
  }),
  ...landmark({
    id: "stonehenge", name: "Stonehenge", aliases: ["Stonehenge"],
    country: "Britania Raya",
    source: "https://whc.unesco.org/en/list/373",
    notes: "UNESCO Stonehenge, Avebury and Associated Sites (United Kingdom); rural Wiltshire, no host city stored.",
  }),
  ...landmark({
    id: "katedral-santo-basil", name: "Katedral Santo Basil",
    aliases: ["Katedral Santo Basil", "Saint Basil's Cathedral", "St Basil's Cathedral"],
    country: "Rusia", city: "Moskow",
    source: "https://whc.unesco.org/en/list/545",
    notes: "UNESCO Kremlin and Red Square, Moscow (Russian Federation); St Basil's Cathedral stands on Red Square.",
  }),
  ...landmark({
    id: "gerbang-brandenburg", name: "Gerbang Brandenburg",
    aliases: ["Gerbang Brandenburg", "Brandenburg Gate", "Brandenburger Tor"],
    country: "Jerman", city: "Berlin",
    source: "https://www.britannica.com/topic/Brandenburg-Gate",
    notes: "Britannica: Brandenburg Gate in Berlin, Germany.",
  }),
  ...landmark({
    id: "kuil-emas", name: "Kuil Emas", aliases: ["Kuil Emas", "Golden Temple", "Harmandir Sahib"],
    country: "India", city: "Amritsar",
    source: "https://www.britannica.com/topic/Golden-Temple",
    notes: "Britannica: the Golden Temple (Harmandir Sahib) in Amritsar, Punjab, India.",
  }),
  ...landmark({
    id: "monas", name: "Monas", aliases: ["Monas", "Monumen Nasional"],
    country: "Indonesia", city: "Jakarta",
    source: "https://www.jakarta.go.id/monas",
    notes: "Pemprov DKI Jakarta: Monumen Nasional (Monas) in Central Jakarta, Indonesia.",
  }),
  ...landmark({
    id: "candi-prambanan", name: "Candi Prambanan", aliases: ["Candi Prambanan", "Prambanan"],
    country: "Indonesia",
    source: "https://whc.unesco.org/en/list/642",
    notes: "UNESCO Prambanan Temple Compounds (Indonesia), on the Yogyakarta/Central Java border; no single host city stored.",
  }),
  ...landmark({
    id: "jam-gadang", name: "Jam Gadang", aliases: ["Jam Gadang"],
    country: "Indonesia", city: "Bukittinggi",
    source: "https://balaimedia.kemenbud.go.id/tajuk/100-tahun-jam-gadang-detak-waktu-yang-menyatukan-sejarah-budaya-dan-masa-depan---brsi0240",
    notes: "Balai Media Kebudayaan (Kementerian Kebudayaan): Jam Gadang is the clock tower landmark of Bukittinggi, West Sumatra, Indonesia.",
  }),
  ...landmark({
    id: "lawang-sewu", name: "Lawang Sewu", aliases: ["Lawang Sewu"],
    country: "Indonesia", city: "Semarang",
    source: "https://kaiwisata.id/Lawang-Sewu",
    notes: "KAI Wisata (official manager): Lawang Sewu is the historic railway building in Semarang, Central Java, Indonesia.",
  }),
  ...landmark({
    id: "candi-penataran", name: "Candi Penataran", aliases: ["Candi Penataran", "Penataran"],
    country: "Indonesia",
    source: "https://whc.unesco.org/en/tentativelists/5460/",
    notes: "UNESCO Tentative List: Penataran Temple in Blitar Regency, East Java, Indonesia; regency seat, no host city stored.",
  }),
];
