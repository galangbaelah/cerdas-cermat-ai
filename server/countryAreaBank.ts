// Round18: general country-area bank (km², total area approx.) + binary
// area-comparison solver. General knowledge only; answers must be one of
// the two named candidates (round17 gate), unknown candidates reject.
import { extractBinaryComparisonCandidates } from "./quizUtils";

export const COUNTRY_AREA_KM2: Record<string, number> = {
  rusia: 17098242, kanada: 9984670, tiongkok: 9596961, china: 9596961,
  "amerika serikat": 9833517, amerika: 9833517, as: 9833517, usa: 9833517,
  brasil: 8515767, brazil: 8515767, australia: 7692024, india: 3287263,
  argentina: 2780400, kazakhstan: 2724900, aljazair: 2381741, algeria: 2381741,
  "republik demokratik kongo": 2344858, kongo: 2344858, greenland: 2166086,
  "arab saudi": 2149690, meksiko: 1964375, mexico: 1964375, indonesia: 1904569,
  sudan: 1861484, libya: 1759540, iran: 1648195, mongolia: 1564110,
  peru: 1285216, chad: 1284000, niger: 1267000, angola: 1246700,
  mali: 1240192, "afrika selatan": 1221037, kolombia: 1141748, colombia: 1141748,
  etiopia: 1104300, ethiopia: 1104300, bolivia: 1098581, mauritania: 1030700,
  mesir: 1002450, egypt: 1002450, tanzania: 947303, nigeria: 923768,
  venezuela: 916445, pakistan: 881913, namibia: 824292, mozambik: 801590,
  turki: 783562, turkey: 783562, chili: 756102, chile: 756102, zambia: 752612,
  myanmar: 676578, afganistan: 652867, afghanistan: 652867, somalia: 637657,
  ukraina: 603500, ukraine: 603500, madagaskar: 587041, kenya: 580367,
  prancis: 551695, france: 551695, yaman: 527968, thailand: 513120,
  spanyol: 505990, spain: 505990, swedia: 450295, sweden: 450295,
  maroko: 446550, morocco: 446550, irak: 438317, iraq: 438317,
  paraguay: 406752, zimbabwe: 390757, jepang: 377930, japan: 377930,
  jerman: 357588, germany: 357588, filipina: 300000, philippines: 300000,
  italia: 301340, italy: 301340, vietnam: 331212, malaysia: 330803,
  norwegia: 323802, norway: 323802, polandia: 312696, poland: 312696,
  "pantai gading": 322463, ekuador: 283561, ecuador: 283561,
  "selandia baru": 270467, "new zealand": 270467, "britania raya": 242495,
  inggris: 130279, england: 130279, rumania: 238391, romania: 238391,
  ghana: 238533, laos: 236800, guyana: 214969, belarus: 207600,
  kirgizstan: 199951, senegal: 196722, suriah: 185180, syria: 185180,
  kamboja: 181035, cambodia: 181035, uruguay: 181034, tunisia: 163610,
  bangladesh: 147570, nepal: 147181, yunani: 131957, greece: 131957,
  nikaragua: 130373, "korea utara": 120538, malawi: 118484,
  eritrea: 117600, benin: 112622, honduras: 112492, liberia: 111369,
  bulgaria: 110879, kuba: 109884, cuba: 109884, guatemala: 108889,
  islandia: 103000, iceland: 103000, "korea selatan": 100210,
  hungaria: 93028, hungary: 93028, portugal: 92090, yordania: 89342,
  jordan: 89342, serbia: 88361, azerbaijan: 86600, austria: 83871,
  "uni emirat arab": 83600, ceko: 78867, panama: 75417, irlandia: 70273,
  ireland: 70273, georgia: 69700, "sri lanka": 65610, lituania: 65300,
  latvia: 64589, togo: 56785, kroasia: 56594, croatia: 56594,
  "bosnia dan herzegovina": 51197, "kosta rika": 51100, slovakia: 49037,
  "republik dominika": 48671, estonia: 45228, denmark: 43094,
  belanda: 41850, netherlands: 41850, swiss: 41284, switzerland: 41284,
  bhutan: 38394, "taiwan": 36193, "guinea-bissau": 36125, moldova: 33846,
  belgia: 30528, belgium: 30528, lesotho: 30355, armenia: 29743,
  albania: 28748, "kepulauan solomon": 28896, "guinea ekuatorial": 28051,
  burundi: 27834, haiti: 27750, rwanda: 26338, makedonia: 25713,
  jibuti: 23200, belize: 22966, "el salvador": 21041, israel: 20770,
  slovenia: 20273, fiji: 18274, kuwait: 17818, montenegro: 13812,
  bahama: 13943, vanuatu: 12189, qatar: 11586, gambia: 11295,
  jamaika: 10991, jamaica: 10991, lebanon: 10452, siprus: 9251, cyprus: 9251,
  "puerto riko": 9104, brunei: 5765, "trinidad dan tobago": 5130,
  singapura: 733, singapore: 733, bahrain: 765, malta: 316, maladewa: 300,
  liechtenstein: 160, monako: 2, monaco: 2, vatikan: 1,
};

const DISPLAY: Record<string, string> = {
  as: "Amerika Serikat", usa: "Amerika Serikat", amerika: "Amerika Serikat",
  china: "Tiongkok", brazil: "Brasil", mexico: "Meksiko", algeria: "Aljazair",
  egypt: "Mesir", turkey: "Turki", chile: "Chili", spain: "Spanyol",
  france: "Prancis", germany: "Jerman", japan: "Jepang", italy: "Italia",
  norway: "Norwegia", poland: "Polandia", greece: "Yunani", hungary: "Hungaria",
  ireland: "Irlandia", croatia: "Kroasia", romania: "Rumania", ukraine: "Ukraina",
  colombia: "Kolombia", ecuador: "Ekuador", ethiopia: "Etiopia", syria: "Suriah",
  iraq: "Irak", jordan: "Yordania", iceland: "Islandia", austria: "Austria",
  belgium: "Belgia", switzerland: "Swiss", netherlands: "Belanda",
  singapore: "Singapura", cyprus: "Siprus", jamaica: "Jamaika", cuba: "Kuba",
  england: "Inggris", sweden: "Swedia", morocco: "Maroko", cambodia: "Kamboja",
  philippines: "Filipina", afghanistan: "Afganistan", "new zealand": "Selandia Baru",
};

function norm(x: string): string {
  return x.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^negara\s+/, "");
}

export interface CountryAreaResult {
  answer: string; explanation: string; winner: string; loser: string;
  winnerArea: number; loserArea: number;
}

export function solveBinaryCountryAreaComparison(question: string): CountryAreaResult | null {
  const q = String(question || "").toLowerCase();
  // Only area/size dimension; reject population/height/etc traps.
  if (!/\b(?:lebih\s+(?:luas|besar)|paling\s+luas|terluas|luas\s+(?:wilayah|negara|daratan)|wilayahnya\s+lebih|lebih\s+(?:kecil|sempit)|paling\s+(?:kecil|sempit))\b/.test(q)) return null;
  if (/\b(?:penduduk|populasi|tinggi|panjang|kaya|miskin|padat|jumlah\s+penduduk)\b/.test(q)) return null;
  const cands = extractBinaryComparisonCandidates(question);
  if (!cands) return null;
  const [a, b] = cands.map(norm);
  const areaA = COUNTRY_AREA_KM2[a];
  const areaB = COUNTRY_AREA_KM2[b];
  if (areaA === undefined || areaB === undefined || areaA === areaB) return null;
  const wantSmaller = /\b(?:lebih\s+(?:kecil|sempit)|paling\s+(?:kecil|sempit)|tersempit|terkecil)\b/.test(q);
  const winnerKey = wantSmaller ? (areaA < areaB ? a : b) : (areaA > areaB ? a : b);
  const loserKey = winnerKey === a ? b : a;
  const disp = (k: string) => DISPLAY[k] || k.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const fmt = (n: number) => n.toLocaleString("id-ID");
  return {
    answer: disp(winnerKey),
    explanation: `Luas ${disp(a)} sekitar ${fmt(areaA)} km² dan ${disp(b)} sekitar ${fmt(areaB)} km², jadi yang ${wantSmaller ? "lebih kecil" : "lebih luas"} adalah ${disp(winnerKey)}.`,
    winner: disp(winnerKey), loser: disp(loserKey),
    winnerArea: COUNTRY_AREA_KM2[winnerKey], loserArea: COUNTRY_AREA_KM2[loserKey],
  };
}
