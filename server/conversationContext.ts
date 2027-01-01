/**
 * CONVERSATION CONTEXT & FOLLOW-UP RESOLVER (PATCH #26)
 * Location: server/conversationContext.ts
 *
 * Implements robust multi-turn conversational coreference resolution:
 * 1. Personal pronouns ("dia", "ia", "beliau", "sang tokoh", "tokoh tersebut")
 * 2. Spatial pronouns ("di sana", "ibukotanya", "mata uangnya", "negaranya", "kota tersebut", "negara tersebut")
 * 3. Associative & predicative references ("yang didirikannya", "karyanya", "diciptakannya", "kerajaan tersebut")
 * 4. Dual-slot working memory with canonical entity IDs and types (PERSON, COUNTRY, CITY, ORGANIZATION)
 */

import { splitListedOptions } from "../shared/listedOptions";
import { ConversationTurnContext, ResolvedEntity, UniversalAnswerType } from "./types/universalQuestionIR";
import { resolveAllEntities } from "./entityResolver";

// Bounded session storage (max 200 recent sessions, auto-expiring in 15 minutes)
const sessionContextMap = new Map<string, ConversationTurnContext>();
const SESSION_TTL_MS = 15 * 60 * 1000;

export function getSessionContext(sessionId: string = "default"): ConversationTurnContext | null {
  const ctx = sessionContextMap.get(sessionId);
  if (!ctx) return null;
  if (Date.now() - ctx.timestamp > SESSION_TTL_MS) {
    sessionContextMap.delete(sessionId);
    return null;
  }
  return ctx;
}

export function updateSessionContext(sessionId: string = "default", update: Partial<ConversationTurnContext>) {
  const current = getSessionContext(sessionId) || { timestamp: Date.now(), history: [] };
  const history = current.history || [];

  if (update.previousAnswer) {
    history.push({
      question: (update as any).previousQuestion || update.previousIR?.rawQuestion || "",
      answer: update.previousAnswer,
      entity: update.activeEntity,
      answerType: update.previousAnswerType,
    });
    if (history.length > 10) history.shift();
  }

  // Merge subgraph if provided
  const mergedSubgraph = {
    ...(current.subgraph || {}),
    ...(update.subgraph || {}),
  };

  sessionContextMap.delete(sessionId);
  sessionContextMap.set(sessionId, {
    ...current,
    ...update,
    subgraph: mergedSubgraph,
    history,
    timestamp: Date.now(),
  });
  while (sessionContextMap.size > 200) {
    const oldestKey = sessionContextMap.keys().next().value;
    if (oldestKey === undefined) break;
    sessionContextMap.delete(oldestKey);
  }
}

export function clearSessionContext(sessionId: string = "default") {
  sessionContextMap.delete(sessionId);
}

/**
 * Seeds session context from the client's recent turns. Instant browser
 * answers (knowledge bank, math, cache) return without ever calling the
 * server, so the server session silently misses the most recent turn and
 * follow-ups resolve to stale entities from older questions. The client
 * sends its last few question/answer pairs with every server request; here
 * they are merged as the newest history (deduplicated against turns the
 * server already recorded) and the last turn becomes the active anchor, so
 * the most recent turn always wins over older entities.
 */
export function seedSessionContextFromClientTurns(
  sessionId: string = "default",
  turns: Array<{ question: string; answer: string }>
): void {
  if (!Array.isArray(turns) || turns.length === 0) return;
  const cleanTurns = turns
    .filter((t) => t && typeof t.question === "string" && typeof t.answer === "string")
    .map((t) => ({ question: t.question.trim().slice(0, 500), answer: t.answer.trim().slice(0, 300) }))
    .filter((t) => t.question.length > 0 && t.answer.length > 0)
    .slice(-4);
  if (cleanTurns.length === 0) return;

  const current = getSessionContext(sessionId) || { timestamp: Date.now(), history: [] };
  const history = [...(current.history || [])];
  const knownKey = (q: string, a: string) => `${q.toLowerCase()}|${a.toLowerCase()}`;
  const known = new Set(history.map((h) => knownKey(h.question || "", h.answer || "")));
  // Server history may store the resolved rewrite of a follow-up while the
  // client stores the raw wording; same answer + overlapping question words
  // counts as the same turn.
  const alreadyKnown = (t: { question: string; answer: string }) => {
    if (known.has(knownKey(t.question, t.answer))) return true;
    return history.some(
      (h) =>
        (h.answer || "").toLowerCase() === t.answer.toLowerCase() &&
        (h.question || "").toLowerCase().split(/\s+/).filter((w) => w.length > 3 && t.question.toLowerCase().includes(w)).length >= 2
    );
  };

  let appended = false;
  for (const t of cleanTurns) {
    if (alreadyKnown(t)) {
      // Refresh recency: a turn the client still lists as recent must not
      // keep its stale position behind newer server-recorded turns, or a
      // comparison turn recorded later can outrank the capital chain the
      // user is actually following up on (live: Ekuador chain resolved to
      // Indonesia from an earlier comparison question).
      const idx = history.findIndex(
        (h) =>
          knownKey(h.question || "", h.answer || "") === knownKey(t.question, t.answer) ||
          ((h.answer || "").toLowerCase() === t.answer.toLowerCase() &&
            (h.question || "").toLowerCase().split(/\s+/).filter((w) => w.length > 3 && t.question.toLowerCase().includes(w)).length >= 2)
      );
      if (idx >= 0 && idx < history.length - 1) {
        const [entry] = history.splice(idx, 1);
        history.push(entry);
        appended = true;
      }
      continue;
    }
    const ansType = (() => { const fromQ = inferAnswerTypeFromQuestion(t.question, t.answer); return fromQ !== "UNKNOWN" ? fromQ : inferEntityType(t.answer.replace(/\s*\([^)]*\)/g, "").trim()); })();
    const qEntities = resolveAllEntities(t.question);
    const entity =
      ansType !== "UNKNOWN"
        ? {
            canonicalId: t.answer.toLowerCase(),
            name: t.answer.replace(/\s*\([^)]*\)/g, "").trim(),
            type: ansType as any,
            matchedAlias: t.answer,
            confidence: 1,
          }
        : qEntities.find((e) => e.type === "COUNTRY" || e.type === "CITY" || e.type === "PERSON");
    history.push({ question: t.question, answer: t.answer, entity, answerType: ansType as any });
    appended = true;
  }
  while (history.length > 10) history.shift();

  const last = cleanTurns[cleanTurns.length - 1];
  const lastIsNewest = appended || (current.previousAnswer || "") !== last.answer;
  if (!lastIsNewest) return;

  const lastAnsClean = last.answer.replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
  const lastAnsType = (() => { const fromQ = inferAnswerTypeFromQuestion(last.question, lastAnsClean); return fromQ !== "UNKNOWN" ? fromQ : inferEntityType(lastAnsClean); })();
  const lastQEntities = resolveAllEntities(last.question);
  const qLocation = lastQEntities.find((e) => e.type === "COUNTRY" || e.type === "CITY");
  const qPerson = lastQEntities.find((e) => e.type === "PERSON");

  const activeEntity =
    lastAnsType !== "UNKNOWN"
      ? {
          canonicalId: lastAnsClean.toLowerCase(),
          name: lastAnsClean,
          type: lastAnsType as any,
          matchedAlias: lastAnsClean,
          confidence: 1,
        }
      : qLocation || qPerson || current.activeEntity;
  const activeLocation =
    lastAnsType === "COUNTRY" || lastAnsType === "CITY"
      ? (activeEntity as any)
      : qLocation || current.activeLocation;

  sessionContextMap.set(sessionId, {
    ...current,
    history,
    previousAnswer: lastAnsClean,
    previousQuestion: last.question,
    previousAnswerType: lastAnsType as any,
    activeEntity,
    activeLocation,
    timestamp: Date.now(),
  });
}

/**
 * Infers entity type from string
 */
export function inferEntityType(name: string): "PERSON" | "COUNTRY" | "CITY" | "ORGANIZATION" | "PLANET" | "MOUNTAIN" | "UNKNOWN" {
  if (!name || typeof name !== "string") return "UNKNOWN";
  const cleanName = name.replace(/\s*\([^)]*\)/g, "").trim();
  const lower = cleanName.toLowerCase();
  if (
    !lower ||
    ["benar", "salah", "ya", "tidak", "true", "false", "tidak pasti", "tidak ada"].includes(lower) ||
    /^\d+$/.test(lower) ||
    /\b(?:ambigu|kendala|layanan|tidak\s+pasti|tidak\s+ada|belum|respirasi|proses|karena|adalah|yaitu|merupakan|tempat|penghasil|definisi)\b/i.test(lower) ||
    /[:;!?]/.test(cleanName)
  ) {
    return "UNKNOWN";
  }
  const countries = ["jerman", "indonesia", "amerika serikat", "jepang", "inggris", "prancis", "italia", "polandia", "spanyol", "belanda", "kanada", "australia", "rusia", "mesir", "india", "tanzania", "brazil", "brasil", "china", "tiongkok", "korea selatan", "afrika selatan", "peru", "kolombia", "maroko", "chili", "chile", "argentina", "meksiko", "turki", "vietnam", "thailand", "filipina", "malaysia", "singapura", "selandia baru", "norwegia", "swedia", "denmark", "finlandia", "portugal", "belgia", "austria", "hungaria", "ukraina", "iran", "irak", "pakistan", "bangladesh", "sri lanka", "nepal", "myanmar", "kamboja", "laos", "brunei", "kenya", "etiopia", "nigeria", "ghana", "tunisia", "aljazair", "libya", "sudan", "angola", "mozambik", "madagaskar", "venezuela", "bolivia", "uruguay", "kuba", "panama", "guatemala", "honduras", "nikaragua", "kosta rika", "jamaika", "haiti", "kuwait", "qatar", "oman", "yaman", "yordania", "lebanon", "suriah", "israel", "georgia", "armenia", "azerbaijan", "kazakhstan", "uzbekistan", "mongol", "korea utara", "taiwan", "hong kong", "paraguay", "ekuador", "islandia", "yunani", "swiss", "vatikan"];
  const cities = ["berlin", "jakarta", "tokyo", "london", "paris", "roma", "warsawa", "warsaw", "madrid", "amsterdam", "ottawa", "canberra", "moskow", "kairo", "new delhi", "pretoria", "cape town", "lima", "bogota", "rabat", "santiago", "asuncion", "quito", "reykjavik", "athena", "bern", "ulm", "salzburg", "palangka raya", "blitar", "kuwait city", "panama city", "mexico city", "tunis", "buenos aires", "santiago de chile", "brasilia", "caracas", "havana", "washington d.c.", "washington dc", "stockholm", "oslo", "helsinki", "lisbon", "wina", "budapest", "kyiv", "teheran", "baghdad", "islamabad", "dhaka", "kathmandu", "hanoi", "bangkok", "manila", "kuala lumpur", "wellington", "ankara", "seoul", "beijing", "new delhi", "nairobi", "doha", "muskat", "muscat", "amman", "beirut", "damaskus", "tbilisi", "yerevan", "baku", "ulaanbaatar", "taipei", "abuja", "addis ababa", "kopenhagen", "dublin", "praha", "brussel", "bandar seri begawan", "phnom penh", "naypyidaw", "vientiane", "dili", "suva", "port moresby", "astana", "tashkent", "kabul", "riyadh", "abu dhabi", "manama", "sanaa", "pyongyang", "thimphu", "male"];
  const orgs = ["singasari", "majapahit", "mataram", "sriwijaya", "tarumanegara", "pbb", "who", "unesco", "imf", "bpupki", "ppki"];
  // Continents/regions are multi-word capitalized like person names ("Amerika
  // Selatan"); without this they fall through to the PERSON heuristic below and
  // get used as a person anchor for possessive "-nya" follow-ups.
  const continents = ["amerika selatan", "amerika utara", "amerika tengah", "amerika latin", "asia", "asia tenggara", "asia timur", "asia selatan", "asia barat", "asia tengah", "afrika", "eropa", "oseania", "antartika", "australasia", "eurasia"];
  if (continents.includes(lower) || lower.startsWith("benua ")) return "UNKNOWN";
  const planets = ["merkurius", "venus", "bumi", "mars", "jupiter", "saturnus", "uranus", "neptunus", "pluto"];
  const mountains = ["everest", "k2", "kilimanjaro", "fuji", "rinjani", "semeru", "bromo", "jayawijaya", "elbrus", "aconcagua", "puncak jaya", "kerinci", "agung", "merapi", "lawu", "slamet", "ciremai", "tambora", "latimojong", "binaiya", "leuser", "dempo", "raung", "kelud", "ijen", "batur", "klabat", "soputan", "gamalama", "trikora", "mandala", "krakatau", "galunggung", "papandayan", "tangkuban perahu", "logan", "kosciuszko", "kinabalu", "rantemario", "denali", "apo", "hallasan", "fansipan", "ojos del salado", "aconcagua", "mont blanc", "matterhorn", "vinson", "kilimanjaro", "elbrus", "everest", "k2", "makalu", "lhotse", "cho oyu", "dhaulagiri", "manaslu", "nanga parbat", "annapurna", "gasherbrum", "broad peak", "shishapangma", "puncak jaya", "carstensz", "huascaran", "chimborazo", "cotopaxi", "pico de orizaba", "mount kenya", "mount fuji", "gunung fuji", "table mountain", "mount cook", "aoraki", "gunung tahan", "doi inthanon", "phou bia", "mount victoria", "nat ma taung"];

  if (planets.includes(lower) || lower.startsWith("planet ")) return "PLANET";
  if (mountains.includes(lower) || lower.startsWith("gunung ") || lower.startsWith("puncak ")) return "MOUNTAIN";
  if (lower.startsWith("kota ") || lower.startsWith("kabupaten ") || lower.startsWith("provinsi ") || lower.includes("blitar") || cities.includes(lower)) return "CITY";
  if (lower.startsWith("negara ") || countries.includes(lower) || lower.includes("rusia") || lower.includes("kanada")) return "COUNTRY";
  if (orgs.includes(lower)) return "ORGANIZATION";

  // Check known person entity resolver
  const entities = resolveAllEntities(cleanName);
  if (entities.some((e) => e.type === "PERSON")) return "PERSON";

  // Reject common non-person capitalized nouns, inventions, substances, currencies, and geographical terms
  if (
    /\b(?:telepon|telpon|radio|televisi|komputer|pesawat|baterai|vaksin|penisilin|dinamit|oksigen|hidrogen|nitrogen|karbon|klorofil|pankreas|femur|iris|euro|rupiah|dolar|poundsterling|yen|won|yuan|rubel|sasando|origami|dalang|terusan|selat|palung|danau|sungai|gurun|samudra|laut|gunung|kota|kabupaten|provinsi|karakoram|himalaya|benua|selatan|utara|timur|barat|tenggara|tengah)\b/i.test(lower)
  ) {
    return "UNKNOWN";
  }

  // Check person honorifics or multi-word capitalized proper name heuristics (never classify arbitrary single common nouns as PERSON)
  const words = cleanName.split(/\s+/);
  if (words.length <= 4 && /^(?:ir\.|drs\.|dr\.|prof\.|sultan|raden|pangeran|presiden|raja|kaisar|sir|mr\.|mrs\.)/i.test(words[0])) {
    return "PERSON";
  }
  if (
    words.length >= 2 &&
    words.length <= 4 &&
    words.every((w) => /^[A-Z][a-z]+$/.test(w)) &&
    !/\b(?:dan|di|ke|dari|pada|yang|untuk|sebuah|bagian|planet|bintang|bulan|matahari|penemu|alat)\b/i.test(cleanName)
  ) {
    return "PERSON";
  }

  return "UNKNOWN";
}


/**
 * Infers the type of an answer from the TARGET CLASS of the question that
 * produced it. A capital answer ("Apa ibu kota Bolivia?" -> "Sucre") is a
 * CITY even when the city name is not in any bank; likewise a highest-peak
 * answer is a MOUNTAIN and a department/province answer is a REGION.
 * Without this, follow-ups like "kota tersebut" found no anchor for any
 * capital outside the hard-coded city list and the chain broke
 * (live v1.3.0/v1.3.1: Bolivia chain).
 */
export function inferAnswerTypeFromQuestion(
  question: string,
  answer: string
): "PERSON" | "COUNTRY" | "CITY" | "ORGANIZATION" | "PLANET" | "MOUNTAIN" | "REGION" | "LAKE" | "RIVER" | "ISLAND" | "CONTINENT" | "UNKNOWN" {
  const q = (question || "").toLowerCase();
  const a = (answer || "").replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
  if (!a || /tidak\s+pasti|tidak\s+ada|ambigu/i.test(a) || /^\d/.test(a) || a.split(/\s+/).length > 5) {
    return "UNKNOWN";
  }
  // The answer must look like a proper name for class inference to apply;
  // a lowercase common noun is not an entity anchor.
  if (!/^[A-Z]/.test(a)) return "UNKNOWN";
  if (/\bibu\s*kota\b/.test(q) && !/\bnegara\s+(?:mana|apa)\b/.test(q)) return "CITY";
  if (/\b(?:gunung|puncak)\b/.test(q) && /\b(?:tertinggi|paling\s+tinggi)\b/.test(q)) return "MOUNTAIN";
  if (/\bdanau\b/.test(q) && /\b(?:terbesar|terluas|paling\s+besar|terdalam)\b/.test(q)) return "LAKE";
  if (/\bsungai\b/.test(q) && /\b(?:terpanjang|paling\s+panjang)\b/.test(q)) return "RIVER";
  if (/\b(?:departemen|provinsi|wilayah|negara\s+bagian|prefektur|distrik|county|oblast|kegubernuran|daerah)\s+(?:apa|mana)\b/.test(q)) return "REGION";
  if (/\bpulau\s+(?:apa|mana)\b/.test(q) || /\bpulau\b[^?]*\bterbesar\b/.test(q)) return "ISLAND";
  if (/\bbenua\s+(?:apa|mana)\b/.test(q) || /\bdi\s+benua\s+apa\b/.test(q)) return "CONTINENT";
  if (/\bnegara\s+(?:mana|apa)\b/.test(q)) return "COUNTRY";
  if (/\bkota\s+(?:mana|apa)\b/.test(q)) return "CITY";
  return "UNKNOWN";
}

/** Kalimat pertama soal (di luar pilihannya) sudah memperkenalkan pelakunya sebelum kata ganti dipakai. */
function introducesOwnReferent(rawQuestion: string): boolean {
  const stem = splitListedOptions(rawQuestion)?.stem ?? rawQuestion;
  const sentences = stem.split(/[.!?]["”']?\s+|\n+/).map((s) => s.trim()).filter(Boolean);
  if (sentences.length < 2 || sentences[0].split(/\s+/).length < 4) return false;
  return !detectUnanchoredAnaphor(sentences[0]) && !/[?]/.test(stem.slice(0, stem.indexOf(sentences[0]) + sentences[0].length + 1));
}

/**
 * Detects single hierarchical location answers such as "Kota Blitar, Jawa Timur",
 * "Bandung, Jawa Barat", or "Washington, D.C." so they are NOT misparsed as 2-item ranking lists.
 */
export function isSingleHierarchicalPlace(text: string, question?: string): boolean {
  if (!text) return false;
  const clean = text.trim();
  const q = (question || "").toLowerCase();
  if (/^(?:kota|kabupaten|kab\.|provinsi|kecamatan|desa)\s+[^,]+,\s*[^,]+$/i.test(clean)) {
    return true;
  }
  if (/^[^,]+,\s*(?:jawa\s+(?:barat|tengah|timur)|sumatera\s+(?:utara|barat|selatan)|sumatra\s+(?:utara|barat|selatan)|kalimantan\s+(?:barat|tengah|selatan|timur|utara)|sulawesi\s+(?:utara|tengah|selatan|tenggara|barat)|papua|bali|aceh|banten|yogyakarta|d\.?c\.?|indonesia|amerika\s+serikat|inggris|jerman|prancis|jepang|rusia|mesir|kanada)$/i.test(clean)) {
    return true;
  }
  if (
    /\b(?:di\s+(?:kota|negara|provinsi|wilayah|mana)|kota\s+mana|dimakamkan|dilahirkan)\b/i.test(q) &&
    !/\b(?:sebutkan|daftar|apa\s+saja|siapa\s+saja|\d+)\b/i.test(q) &&
    clean.split(",").length === 2
  ) {
    return true;
  }
  return false;
}

export interface FollowUpResolution {
  resolvedQuestion: string;
  referentEntity?: ResolvedEntity;
  isFollowUp: boolean;
  directAnswer?: string;
  hasUnresolvedAnaphor?: boolean;
  unresolvedReason?: string;
}

export function detectUnanchoredAnaphor(rawQuestion: string): boolean {
  // Pilihan ganda membawa jawabannya sendiri: biar AI yang memilih.
  if (splitListedOptions(rawQuestion)) return false;
  // "Rani suka bernyanyi. Ia sering juara." sudah memuat siapa "ia".
  if (introducesOwnReferent(rawQuestion)) return false;
  const lower = rawQuestion.toLowerCase().trim();
  const hasSelfContainedMath =
    /\d+(?:[.,]\d+)?\s*%\s*(?:dari|of|\*|×|x)\s*\d+/i.test(lower) ||
    /\d+(?:[.,]\d+)?\s*(?:[\+\-\*\/×÷\^]|dikali|dibagi|ditambah|dikurangi)\s*\d+/i.test(lower);
  if (hasSelfContainedMath) {
    return false;
  }

  const explicitEntities = resolveAllEntities(rawQuestion);
  const hasNamedPerson = explicitEntities.some((e) => e.type === "PERSON" && !["dia", "ia", "beliau"].includes(e.matchedAlias.toLowerCase()));
  const hasNamedLocation = explicitEntities.some((e) => e.type === "COUNTRY" || e.type === "CITY");
  const hasNamedPlanet = explicitEntities.some((e) => e.type === "PLANET");
  const hasNamedMountain = explicitEntities.some((e) => e.type === "MOUNTAIN");

  if (!hasNamedPerson && /\b(?:dia|ia|beliau|tokoh\s+tersebut|sang\s+tokoh)\b/i.test(lower)) {
    return true;
  }
  if (!hasNamedPerson && /\b(?:kapan\s+(?:wafat|meninggal|lahir)|di\s+mana\s+(?:wafat|meninggal|lahir)|lahir\s+di\s+mana)\b/i.test(lower)) {
    return true;
  }
  if (!hasNamedLocation && /\b(?:negara\s+(?:tersebut|itu)|kota\s+(?:tersebut|itu)|tempat\s+(?:tersebut|itu)|puncak\s+(?:tersebut|itu)|gunung\s+(?:tersebut|itu)|di\s+sana|di\s+situ)\b/i.test(lower)) {
    return true;
  }
  // Possessive forms only: "Apa mata uang negara tempat Taj Mahal berada?"
  // is a complete standalone question (the antecedent is inside it), not an
  // anaphor. Bare "apa mata uang ..." without "-nya" must never trip this.
  if (!hasNamedLocation && /\b(?:siapa\s+presidennya|apa\s+ibukotanya|apa\s+nama\s+ibukotanya|siapa\s+gubernurnya|siapa\s+walikotanya|apa\s+mata\s+uang(?:nya|\s+resminya)|mata\s+uang(?:\s+resmi)?nya)\b/i.test(lower)) {
    return true;
  }
  // Private subjective/unobservable user state or unmeasurable physical counts
  if (/\b(?:sedang\s+saya\s+(?:pakai|kenakan|pikirkan|inginkan|lihat)|warna\s+baju(?:\s+yang\s+sedang)?\s+saya|baju\s+(?:yang\s+sedang\s+)?saya\s+pakai|jumlah\s+daun\s+pada\s+pohon)\b/i.test(lower)) {
    return true;
  }
  if (!hasNamedPerson && /\b(?:siapa\s+(?:nama\s+)?(?:suaminya|istrinya|wakilnya|anaknya|ayahnya|ibunya|orang\s*tuanya|pelatihnya|manajernya|kaptennya))\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:berapa\s+harga(?:\s+tiket)?nya|harganya\s+berapa|berapa\s+harganya)\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:kapan\s+(?:episode|rapat|acara|pertemuan|konser|sidang)\s*(?:berikutnya|tersebut|itu|dimulai)|(?:rapat|acara|pertemuan|sidang|konser)nya\s+(?:kapan|dimulai|kapan\s+dimulai)|kapan\s+(?:rapat|acara|pertemuan|sidang|konser)nya\s+(?:dimulai)?)\b/i.test(lower)) {
    return true;
  }
  const isGeometryDimensionQuery =
    /\b(?:segitiga|persegi|balok|kubus|tabung|kerucut|prisma|limas|jajar\s*genjang|trapesium|lingkaran|alas(?:nya)?|sisi\s+miring|hipotenusa|jari-jari|diameter|luas|volume)\b/i.test(lower);
  if (
    !hasNamedPerson &&
    !isGeometryDimensionQuery &&
    /\b(?:berapa\s+(?:usianya|umurnya|tingginya|beratnya|nomornya|nomor\s*[?!.]*\s*$|nomor\s+(?:sepatu|telepon|hp|rekening|rumah|wa|whatsapp|induk|punggung)nya)|usianya|umurnya|nomornya|nomor\s+teleponnya)\b/i.test(lower)
  ) {
    return true;
  }
  if (!hasNamedPerson && /\b(?:siapa\s+pelatih\s+(?:baru)?nya|pelatih\s+(?:baru)?nya\s+siapa)\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:berapa\s+skor\s+(?:akhir)?nya|skor\s+(?:akhir)?nya\s+berapa)\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:siapa(?:kah)?\s+(?:yang\s+|yg\s+)?menang\s+(?:semalam|semalem|tadi\s*malam|kemarin(?:\s*malam)?)|siapa(?:kah)?\s+pemenang(?:nya)?\s+(?:semalam|semalem|tadi\s*malam|kemarin(?:\s*malam)?))\b/i.test(lower)) {
    return true;
  }
  if (!hasNamedPerson && /\b(?:presiden\s+itu\s+siapa\s+namanya|siapa\s+(?:nama\s+)?presiden\s+(?:itu|tersebut))\b/i.test(lower)) {
    return true;
  }
  if (
    /\b(?:siapa(?:kah)?\s+(?:pemenangnya|juaranya)|berapa\s+skornya|siapa(?:kah)?\s+(?:yang\s+)?mencetak\s+gol(?:\s+terakhir)?|pencetak\s+gol(?:nya|\s+terakhir)?|siapa(?:kah)?\s+(?:yang\s+)?(?:dapat|kena|diberi)\s+kartu\s+merah|siapa(?:kah)?\s+(?:yang\s+)?memenangkan\s+(?:pemilihan|pertandingan|laga|turnamen)(?:\s+tersebut|\s+itu)?|pemenang\s+(?:pemilihan|pertandingan|laga)(?:\s+tersebut|\s+itu))\b/i.test(lower) &&
    !/\b(?:piala\s+dunia|world\s+cup|olimpiade|olympics|liga|champion|pemilu|pilpres|pilkada|nobel|tahun\s+\d{4}|\d{4})\b/i.test(lower)
  ) {
    return true;
  }
  if (
    /\b(?:di\s*mana(?:kah)?\s+(?:letak\s+)?(?:kantornya|rumahnya|lokasinya|alamatnya|tempatnya|asalnya)|(?:letak\s+)?(?:kantornya|rumahnya|tempatnya|asalnya)\s+di\s*mana)\b/i.test(lower) &&
    !explicitEntities.some((e) => e.type === "ORGANIZATION" || e.type === "PERSON" || e.type === "LOCATION" || e.type === "CITY" || e.type === "COUNTRY")
  ) {
    return true;
  }
  if (/^(?:siapa(?:kah)?|apa(?:kah)?|kapan(?:kah)?|di\s*mana(?:kah)?|dimana(?:kah)?|berapa(?:kah)?|kenapa|mengapa|bagaimana(?:kah)?)[?!.\s]*$/i.test(lower)) {
    return true;
  }
  if (!hasNamedPlanet && /\b(?:planet\s+tersebut|planet\s+itu)\b/i.test(lower)) {
    return true;
  }
  if (!hasNamedMountain && /\b(?:gunung|puncak)\s+(?:tersebut|itu)\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:sungai|danau|pulau|benua|wilayah|provinsi|departemen|daerah)\s+(?:tersebut|itu)\b/i.test(lower)) {
    return true;
  }
  if (/\b(?:filmnya|film\s+(?:tersebut|itu))\b/i.test(lower) && !explicitEntities.some((e) => e.type === "CREATIVE_WORK" || e.type === "ORGANIZATION")) {
    return true;
  }
  if (/\b(?:kerajaan\s+tersebut|kerajaan\s+yang\s+didirikannya)\b/i.test(lower) && !explicitEntities.some((e) => e.type === "ORGANIZATION" || e.type === "PERSON")) {
    return true;
  }
  if (/\b(?:lembaga|organisasi|perusahaan|institusi|instansi|yayasan|universitas|sekolah|partai|klub)\s+(?:tersebut|itu)\b/i.test(lower) && !explicitEntities.some((e) => e.type === "ORGANIZATION")) {
    return true;
  }
  return false;
}

/**
 * Checks if question is a follow-up referring to the previous entity or location
 */
export function resolveFollowUpQuery(
  rawQuestion: string,
  sessionId: string = "default"
): FollowUpResolution {
  // Kata ganti di soal yang sudah bercerita sendiri tidak merujuk ke soal sebelumnya.
  if (introducesOwnReferent(rawQuestion)) return { resolvedQuestion: rawQuestion, isFollowUp: false };
  const listed = splitListedOptions(rawQuestion);
  if (listed) {
    const stem = listed.stem ? resolveFollowUpQuery(listed.stem, sessionId) : null;
    if (!stem?.isFollowUp || (stem as any).directAnswer) return { resolvedQuestion: rawQuestion, isFollowUp: false };
    return { ...stem, resolvedQuestion: `${stem.resolvedQuestion}\n${listed.tail}`, hasUnresolvedAnaphor: false };
  }
  const ctx = getSessionContext(sessionId);
  if (!ctx || (!ctx.activeEntity && !ctx.previousAnswer && !ctx.activeLocation)) {
    if (detectUnanchoredAnaphor(rawQuestion)) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Pertanyaan memuat kata ganti atau anaphora tanpa anteseden konteks.",
      };
    }
    return { resolvedQuestion: rawQuestion, isFollowUp: false };
  }

  const q = rawQuestion.trim();
  const lower = q.toLowerCase();

  // Check if the current question has explicit non-pronoun entities of high confidence
  const explicitEntities = resolveAllEntities(rawQuestion);

  // Find candidate person, location, and organization from context and history
  let personEntity: ResolvedEntity | null = null;
  let locationEntity: ResolvedEntity | null = null;
  let organizationEntity: ResolvedEntity | null = null;

  if (ctx.activeEntity) {
    if (ctx.activeEntity.type === "PERSON") personEntity = ctx.activeEntity;
    else if (ctx.activeEntity.type === "COUNTRY" || ctx.activeEntity.type === "CITY") locationEntity = ctx.activeEntity;
    else if (ctx.activeEntity.type === "ORGANIZATION") organizationEntity = ctx.activeEntity;
  }
  if (ctx.activeLocation) {
    locationEntity = ctx.activeLocation;
  }
  if (ctx.activeOrganization) {
    organizationEntity = ctx.activeOrganization;
  }

  // Check if the most recent turn in history was a disjoint topic (e.g. math calculation)
  const lastHistoryTurn = ctx.history && ctx.history.length > 0 ? ctx.history[ctx.history.length - 1] : null;
  const lastWasDisjointTopic = Boolean(
    lastHistoryTurn && (
      lastHistoryTurn.answerType === ("MATH" as any) ||
      /^\d+$/.test(lastHistoryTurn.answer || "") ||
      /\b(?:\d+\s*[\+\-\*\/x÷]\s*\d+|berapa\s+hasil\s+dari)\b/i.test(lastHistoryTurn.question || "")
    )
  );

  // Also search history for most recent person, location, or organization
  if (ctx.history && ctx.history.length > 0 && !lastWasDisjointTopic) {
    for (let i = ctx.history.length - 1; i >= 0; i--) {
      const h = ctx.history[i];
      if (!personEntity && h.entity && h.entity.type === "PERSON") {
        personEntity = h.entity;
      }
      if (!locationEntity && h.entity && (h.entity.type === "COUNTRY" || h.entity.type === "CITY")) {
        locationEntity = h.entity;
      }
      if (!organizationEntity && h.entity && h.entity.type === "ORGANIZATION") {
        organizationEntity = h.entity;
      }
    }
  }

  const prevAnswer = ctx.previousAnswer || "";
  const prevType = inferEntityType(prevAnswer);
  if (!locationEntity && (prevType === "COUNTRY" || prevType === "CITY")) {
    locationEntity = {
      canonicalId: prevAnswer.toLowerCase(),
      name: prevAnswer,
      type: prevType,
      matchedAlias: prevAnswer,
      confidence: 1,
    };
  }
  if (!personEntity && prevType === "PERSON" && prevAnswer && !lastWasDisjointTopic) {
    personEntity = {
      canonicalId: prevAnswer.toLowerCase(),
      name: prevAnswer,
      type: "PERSON",
      matchedAlias: prevAnswer,
      confidence: 1,
    };
  }
  if (!organizationEntity && prevType === "ORGANIZATION" && prevAnswer) {
    organizationEntity = {
      canonicalId: prevAnswer.toLowerCase(),
      name: prevAnswer,
      type: "ORGANIZATION",
      matchedAlias: prevAnswer,
      confidence: 1,
    };
  }

  // Extract from history questions if still unresolved
  if (ctx.history && ctx.history.length > 0 && !lastWasDisjointTopic) {
    for (let i = ctx.history.length - 1; i >= 0; i--) {
      const qText = ctx.history[i].question || "";
      if (!personEntity) {
        if (/einstein/i.test(qText)) {
          personEntity = { canonicalId: "albert_einstein", name: "Albert Einstein", type: "PERSON", matchedAlias: "Albert Einstein", confidence: 1 };
        } else if (/soekarno|sukarno/i.test(qText) || /presiden\s+pertama\s+(?:ri|indonesia)\b/i.test(qText)) {
          personEntity = { canonicalId: "soekarno", name: "Ir. Soekarno", type: "PERSON", matchedAlias: "Ir. Soekarno", confidence: 1 };
        }
      }
    }
  }

  // 1. Personal pronoun resolution ("dia", "ia", "beliau", "tokoh tersebut", "sang tokoh")
  const personMatch = /\b(?:dia|ia|beliau|tokoh\s+tersebut|sang\s+tokoh)\b/i.test(lower);
  if (personMatch) {
    // If question explicitly introduces a different person by name, that person takes priority
    const explicitPerson = explicitEntities.find((e) => e.type === "PERSON" && !["dia", "ia", "beliau"].includes(e.matchedAlias.toLowerCase()));
    let targetName = personEntity?.name;
    if (targetName && /\b(?:kaisar|presiden|raja|pemimpin|perdana\s+menteri)\b/i.test(targetName)) {
      targetName = undefined;
    }
    if (!targetName && ctx.activeEntity && ctx.activeEntity.type === "PERSON" && !/\b(?:kaisar|presiden|raja|pemimpin)\b/i.test(ctx.activeEntity.name)) {
      targetName = ctx.activeEntity.name;
    }
    if (!targetName && inferEntityType(prevAnswer) === "PERSON" && !/\b(?:kaisar|presiden|raja|pemimpin)\b/i.test(prevAnswer)) {
      targetName = prevAnswer;
    }
    if (!targetName && ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && h.entity.type === "PERSON" && !/\b(?:kaisar|presiden|raja|pemimpin)\b/i.test(h.entity.name)) {
          targetName = h.entity.name;
          break;
        }
        if (/napoleon/i.test(h.question) || /napoleon/i.test(h.answer)) {
          targetName = "Napoleon Bonaparte";
          break;
        }
        if (/einstein/i.test(h.question) || /einstein/i.test(h.answer)) {
          targetName = "Albert Einstein";
          break;
        }
        if (/soekarno|sukarno/i.test(h.question) || /soekarno|sukarno/i.test(h.answer)) {
          targetName = "Ir. Soekarno";
          break;
        }
        if (/alexander\s+graham\s+bell|graham\s+bell/i.test(h.question) || /alexander\s+graham\s+bell/i.test(h.answer)) {
          targetName = "Alexander Graham Bell";
          break;
        }
        const entInHist = resolveAllEntities(`${h.question} ${h.answer}`).find((e) => e.type === "PERSON");
        if (entInHist) {
          targetName = entInHist.name;
          break;
        }
      }
    }
    if (targetName && targetName.toLowerCase() !== explicitPerson?.name.toLowerCase()) {
      let resolved = q.replace(/\b(dia|ia|beliau|tokoh\s+tersebut|sang\s+tokoh)\b/gi, targetName);
      if (/\bpaten\s+(?:tersebut|itu)\b/i.test(resolved)) {
        const inv =
          ctx.activeInvention?.name ||
          (ctx.subgraph && ctx.subgraph["INVENTED"]) ||
          (/telepon/i.test(`${ctx.previousAnswer || ""} ${ctx.previousQuestion || ""}`) ? "telepon" : "");
        if (inv) {
          resolved = resolved.replace(/\bpaten\s+(?:tersebut|itu)\b/gi, `paten ${inv}`);
        }
      }
      return {
        resolvedQuestion: resolved,
        referentEntity: personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
  }

  // 1b. Ellipsis & life-event continuation queries ("Dan kapan wafat?", "Kapan wafat?", "Kapan meninggal?", "Lahir di mana?")
  if (/\b(?:(?:dan\s+|lalu\s+)?kapan\s+(?:wafat|meninggal|lahir)|(?:dan\s+|lalu\s+)?di\s+mana\s+(?:wafat|meninggal|lahir)|lahir\s+di\s+mana)\b/i.test(lower)) {
    let targetName = personEntity?.name || ctx.activeEntity?.name;
    if (!targetName && ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && h.entity.type === "PERSON") {
          targetName = h.entity.name;
          break;
        }
        if (/einstein/i.test(h.question)) {
          targetName = "Albert Einstein";
          break;
        }
        if (/soekarno|sukarno/i.test(h.question)) {
          targetName = "Ir. Soekarno";
          break;
        }
      }
    }
    if (targetName) {
      if (/\bwafat\b|\bmeninggal\b/i.test(lower)) {
        return {
          resolvedQuestion: `Kapan ${targetName} wafat?`,
          referentEntity: personEntity || ctx.activeEntity,
          isFollowUp: true,
        };
      }
      if (/\blahir\b/i.test(lower)) {
        return {
          resolvedQuestion: `Di mana ${targetName} lahir?`,
          referentEntity: personEntity || ctx.activeEntity,
          isFollowUp: true,
        };
      }
    }
  }

  // 2. Spatial / Location pronoun resolution ("di sana", "di situ", "negara tersebut", "kota tersebut", "tempat itu")
  // The anchor must match the anaphor's type and come from the most recent
  // turn: after "Apa ibu kota Jepang?" -> "Tokyo", "kota itu" is Tokyo (the
  // previous answer), while "negara tersebut" is Jepang (the country named
  // in that question). A stale activeLocation slot must never win over the
  // last thing actually discussed.
  const spatialMatch = /\b(?:di\s+sana|di\s+situ|negara\s+(?:kelahiran\s+)?beliau\s+tersebut|negara\s+tersebut|negara\s+yang\s+sama|kota\s+tersebut|negara\s+itu|kota\s+itu|tempat\s+itu|tempat\s+tersebut|(?:wilayah|provinsi|departemen|daerah|county)\s+(?:tersebut|itu))\b/i.test(lower);
  if (spatialMatch) {
    const historyTurns = ctx.history || [];
    // Capital city -> its country, so a capital-answer chain anchors
    // "negara itu" even when the country itself was never the answer.
    const CAPITAL_COUNTRY: Record<string, string> = {
      santiago: "Chili", ottawa: "Kanada", canberra: "Australia", tokyo: "Jepang",
      jakarta: "Indonesia", london: "Inggris", paris: "Prancis", berlin: "Jerman",
      roma: "Italia", madrid: "Spanyol", amsterdam: "Belanda", moskow: "Rusia",
      kairo: "Mesir", lima: "Peru", bogota: "Kolombia", rabat: "Maroko",
      asuncion: "Paraguay", quito: "Ekuador", reykjavik: "Islandia", athena: "Yunani",
      bern: "Swiss", warsawa: "Polandia", stockholm: "Swedia", oslo: "Norwegia",
      helsinki: "Finlandia", lisbon: "Portugal", wina: "Austria", budapest: "Hungaria",
      kyiv: "Ukraina", teheran: "Iran", baghdad: "Irak", islamabad: "Pakistan",
      dhaka: "Bangladesh", kathmandu: "Nepal", hanoi: "Vietnam", bangkok: "Thailand",
      manila: "Filipina", "kuala lumpur": "Malaysia", singapura: "Singapura",
      wellington: "Selandia Baru", ankara: "Turki", seoul: "Korea Selatan",
      beijing: "Tiongkok", "new delhi": "India", nairobi: "Kenya", tunis: "Tunisia",
      "buenos aires": "Argentina", "mexico city": "Meksiko", havana: "Kuba",
      "kuwait city": "Kuwait", doha: "Qatar", muscat: "Oman", amman: "Yordania",
      beirut: "Lebanon", damaskus: "Suriah", tbilisi: "Georgia", yerevan: "Armenia",
      baku: "Azerbaijan", "ulaanbaatar": "Mongol", taipei: "Taiwan",
      sucre: "Bolivia", "la paz": "Bolivia", montevideo: "Uruguay",
      dodoma: "Tanzania", "dar es salaam": "Tanzania", brasília: "Brasil",
      brasilia: "Brasil", "addis abeba": "Etiopia", pretoria: "Afrika Selatan",
      "cape town": "Afrika Selatan", naypyidaw: "Myanmar", "sri jayawardenepura": "Sri Lanka",
      tegucigalpa: "Honduras", managua: "Nikaragua", "san salvador": "El Salvador",
      "guatemala city": "Guatemala", "kota guatemala": "Guatemala",
      "panama city": "Panama", "kota panama": "Panama", "san jose": "Kosta Rika",
      "santo domingo": "Republik Dominika", "port-au-prince": "Haiti",
      kingston: "Jamaika", "addis ababa": "Etiopia", accra: "Ghana",
      luanda: "Angola", maputo: "Mozambik", lusaka: "Zambia", harare: "Zimbabwe",
      windhoek: "Namibia", gaborone: "Botswana", antananarivo: "Madagaskar",
      kampala: "Uganda", kigali: "Rwanda", dakar: "Senegal", abidjan: "Pantai Gading",
      ouagadougou: "Burkina Faso", bamako: "Mali", niamey: "Niger",
      khartoum: "Sudan", algiers: "Aljazair", tripoli: "Libya",
      kabul: "Afganistan", colombo: "Sri Lanka", "sri jayawardenepura kotte": "Sri Lanka",
      male: "Maladewa", thimphu: "Bhutan", pyongyang: "Korea Utara",
      "bandar seri begawan": "Brunei", dili: "Timor Leste", suva: "Fiji",
      "port moresby": "Papua Nugini", apia: "Samoa", "nuku'alofa": "Tonga",
      riyadh: "Arab Saudi", "abu dhabi": "Uni Emirat Arab", manama: "Bahrain",
      sanaa: "Yaman", jerusalem: "Israel", nicosia: "Siprus",
      astana: "Kazakhstan", tashkent: "Uzbekistan",
      bishkek: "Kirgizstan", dushanbe: "Tajikistan", ashgabat: "Turkmenistan",
      bratislava: "Slowakia", ljubljana: "Slovenia", zagreb: "Kroasia",
      belgrade: "Serbia", sarajevo: "Bosnia dan Herzegovina", podgorica: "Montenegro",
      skopje: "Makedonia Utara", tirana: "Albania", sofia: "Bulgaria",
      bucharest: "Rumania", chisinau: "Moldova", minsk: "Belarus",
      vilnius: "Lituania", riga: "Latvia", tallinn: "Estonia",
      dublin: "Irlandia", brussel: "Belgia", luxembourg: "Luksemburg",
      valletta: "Malta", monaco: "Monako", "andorra la vella": "Andora",
      "san marino": "San Marino", vaduz: "Liechtenstein", "vatikan": "Vatikan",
    };
    const findInHistory = (type: "COUNTRY" | "CITY"): string => {
      // Pass 0 (absolute): the capital chain ("Apa ibu kota X?" -> capital)
      // is the country being discussed; it wins over every mere mention,
      // including comparison questions ("lebih besar, Meksiko atau
      // Indonesia?") recorded before or after it.
      if (type === "COUNTRY") {
        // Recency-unified scan: the newest country-establishing turn wins,
        // whether it is a capital chain ("Apa ibu kota Bolivia?" -> Sucre),
        // an explicit country answer on a non-comparison turn (wilayah
        // follow-up answered "Chile"), or a capital answer in the bank.
        // Scanning all explicit-country answers first let an OLDER country
        // identification (Guatemala, 4 turns back) steal the anchor from
        // the current Bolivia chain (live v1.3.0/v1.3.1).
        for (let i = historyTurns.length - 1; i >= 0; i--) {
          const h = historyTurns[i];
          const hq = (h.question || "").toLowerCase();
          const isComparison = /\b(?:lebih\s+(?:besar|kecil|luas|tinggi|panjang)|terbesar|terluas)\b/.test(hq) && /\batau\b/.test(hq);
          if (isComparison) continue;
          const capMatch = hq.match(/ibu\s*kota\s+(?:negara\s+)?([a-z][a-z\s]*?)(?:\s+(?:adalah|terletak|berada|namanya)\b|\?|$)/);
          if (capMatch && inferEntityType(capMatch[1].trim()) === "COUNTRY") return capMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
          if (inferEntityType((h.answer || "").trim()) === "COUNTRY" || inferAnswerTypeFromQuestion(h.question || "", h.answer || "") === "COUNTRY") return (h.answer || "").trim().replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
          const ansCity = (h.answer || "").trim().toLowerCase().replace(/\s*\([^)]*\)/g, "").trim();
          if (CAPITAL_COUNTRY[ansCity]) return CAPITAL_COUNTRY[ansCity];
        }
      }
      // Then non-comparison mentions; comparison questions merely mention
      // countries and only anchor as a last resort.
      for (const skipComparison of [true, false]) {
        for (let i = historyTurns.length - 1; i >= 0; i--) {
          const h = historyTurns[i];
          const hq = (h.question || "").toLowerCase();
          const isComparison = /\b(?:lebih\s+(?:besar|kecil|luas|tinggi|panjang)|terbesar|terluas)\b/.test(hq) && /\batau\b/.test(hq);
          if (skipComparison && isComparison) continue;
          if (type === "COUNTRY") {
            const capMatch = hq.match(/ibu\s*kota\s+(?:negara\s+)?([a-z][a-z\s]*?)(?:\s+(?:adalah|terletak|berada|namanya)\b|\?|$)/);
            if (capMatch && inferEntityType(capMatch[1].trim()) === "COUNTRY") return capMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
            const ansCity = (h.answer || "").trim().toLowerCase();
            if (CAPITAL_COUNTRY[ansCity]) return CAPITAL_COUNTRY[ansCity];
          }
          if (h.entity && h.entity.type === type) return h.entity.name;
          if (inferEntityType(h.answer || "") === type || inferAnswerTypeFromQuestion(h.question || "", h.answer || "") === type) return (h.answer || "").trim().replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
          const inQuestion = resolveAllEntities(h.question || "").find((e) => e.type === type);
          if (inQuestion) return inQuestion.name;
        }
      }
      return "";
    };
    const prevAnswerType = (() => { const fromQ = inferAnswerTypeFromQuestion(ctx.previousQuestion || "", prevAnswer); return fromQ !== "UNKNOWN" ? fromQ : inferEntityType(prevAnswer); })();
    const cityAnchor =
      (prevAnswerType === "CITY" ? prevAnswer : "") ||
      findInHistory("CITY") ||
      (locationEntity?.type === "CITY" ? locationEntity.name : "") ||
      (ctx.activeLocation?.type === "CITY" ? ctx.activeLocation.name : "");
    const countryAnchor =
      findInHistory("COUNTRY") ||
      (prevAnswerType === "COUNTRY" ? prevAnswer : "") ||
      (locationEntity?.type === "COUNTRY" ? locationEntity.name : "") ||
      (ctx.activeLocation?.type === "COUNTRY" ? ctx.activeLocation.name : "");
    const anyLocAnchor =
      (["COUNTRY", "CITY"].includes(prevAnswerType) ? prevAnswer : "") ||
      cityAnchor ||
      countryAnchor ||
      locationEntity?.name ||
      ctx.activeLocation?.name ||
      "";

    const regionAnchor = (() => {
      if (prevAnswerType === "REGION") return prevAnswer;
      for (let i = historyTurns.length - 1; i >= 0; i--) {
        const h = historyTurns[i];
        if (inferAnswerTypeFromQuestion(h.question || "", h.answer || "") === "REGION") {
          return (h.answer || "").trim().replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
        }
      }
      return "";
    })();

    let resolved = q;
    let usedAnchor = "";
    if (/\b(?:wilayah|provinsi|departemen|daerah)\s+(?:tersebut|itu)\b/i.test(lower) && regionAnchor) {
      resolved = resolved.replace(/\b(?:wilayah|provinsi|departemen|daerah)\s+(?:tersebut|itu)\b/gi, regionAnchor);
      usedAnchor = regionAnchor;
    }
    if (/\b(?:kota\s+tersebut|kota\s+itu)\b/i.test(lower) && cityAnchor) {
      resolved = resolved.replace(/\b(?:kota\s+tersebut|kota\s+itu)\b/gi, cityAnchor);
      usedAnchor = cityAnchor;
    }
    if (/\b(?:negara\s+(?:kelahiran\s+)?beliau\s+tersebut|negara\s+tersebut|negara\s+yang\s+sama|negara\s+itu)\b/i.test(lower) && countryAnchor) {
      resolved = resolved.replace(/\b(?:negara\s+(?:kelahiran\s+)?beliau\s+tersebut|negara\s+tersebut|negara\s+yang\s+sama|negara\s+itu)\b/gi, countryAnchor);
      usedAnchor = countryAnchor;
    }
    if (/\b(?:di\s+sana|di\s+situ|tempat\s+itu|tempat\s+tersebut)\b/i.test(lower) && anyLocAnchor) {
      resolved = resolved
        .replace(/\b(?:di\s+sana|di\s+situ)\b/gi, `di ${anyLocAnchor}`)
        .replace(/\b(?:tempat\s+itu|tempat\s+tersebut)\b/gi, anyLocAnchor);
      usedAnchor = anyLocAnchor;
    }
    if (usedAnchor && resolved !== q) {
      return {
        resolvedQuestion: resolved,
        referentEntity: locationEntity || ctx.activeLocation,
        isFollowUp: true,
      };
    }
    if (detectUnanchoredAnaphor(rawQuestion)) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Rujukan tempat/kota/negara tidak memiliki anteseden yang sesuai dalam konteks percakapan.",
      };
    }
    return { resolvedQuestion: rawQuestion, isFollowUp: false };
  }

  // 2b. Demonstrative object reference ("planet tersebut", "gunung tersebut")
  if (/\b(?:planet\s+tersebut|planet\s+itu)\b/i.test(lower)) {
    const planetAnchor = (ctx.activeEntity?.type === "PLANET" ? ctx.activeEntity.name : "") || (inferEntityType(prevAnswer) === "PLANET" ? prevAnswer : "");
    if (!planetAnchor) {
      if (detectUnanchoredAnaphor(rawQuestion)) {
        return {
          resolvedQuestion: rawQuestion,
          isFollowUp: false,
          hasUnresolvedAnaphor: true,
          unresolvedReason: "Rujukan 'planet tersebut' tidak memiliki anteseden planet dalam konteks percakapan.",
        };
      }
      return { resolvedQuestion: rawQuestion, isFollowUp: false };
    }
    const resolved = q.replace(/\b(?:planet\s+tersebut|planet\s+itu)\b/gi, planetAnchor);
    return {
      resolvedQuestion: `${resolved} (Objek: ${planetAnchor})`,
      referentEntity: ctx.activeEntity,
      isFollowUp: true,
    };
  }

  // Synonym demonstratives map to the most recent entity of the matching
  // type: "puncak itu" is the last mountain (not a stale city/person),
  // "sungai itu" the last river, "danau itu" the last lake, etc.
  const demonstrativeTypes: Array<{ re: RegExp; label: string; answerRe: RegExp; entityType?: string }> = [
    { re: /\b(?:gunung|puncak)\s+(?:tersebut|itu)\b/i, label: "gunung", answerRe: /^(?:gunung|puncak)\s+\S+/i, entityType: "MOUNTAIN" },
    { re: /\bsungai\s+(?:tersebut|itu)\b/i, label: "sungai", answerRe: /^sungai\s+\S+/i },
    { re: /\bdanau\s+(?:tersebut|itu)\b/i, label: "danau", answerRe: /^danau\s+\S+/i },
    { re: /\bpulau\s+(?:tersebut|itu)\b/i, label: "pulau", answerRe: /^(?:pulau\s+)?(?:jawa|sumatera|sumatra|kalimantan|sulawesi|papua|bali|lombok|honshu|hokkaido|kyushu|shikoku|luzon|mindanao|timor|seram|halmahera|flores|madura)\b/i },
    { re: /\bbenua\s+(?:tersebut|itu)\b/i, label: "benua", answerRe: /^(?:benua\s+)?(?:asia|afrika|eropa|amerika\s+(?:utara|selatan|tengah)|australia|oseania|antartika)\b/i },
  ];
  for (const demo of demonstrativeTypes) {
    if (!demo.re.test(lower)) continue;
    let anchor = "";
    // Newest answered object wins: scan history newest-first BEFORE the
    // active/previous slots, which can hold a stale entity from an older
    // chain (e.g. Logan) after a newer peak (Ojos del Salado) was answered.
    if (ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        const ans = (h.answer || "").trim();
        if (demo.entityType && h.entity && h.entity.type === demo.entityType) { anchor = h.entity.name; break; }
        if (demo.answerRe.test(ans)) { anchor = ans; break; }
        if (demo.entityType && inferEntityType(ans) === demo.entityType) { anchor = ans; break; }
        if (inferAnswerTypeFromQuestion(h.question || "", ans) ===
            (demo.label === "gunung" ? "MOUNTAIN" : demo.label === "danau" ? "LAKE" : demo.label === "sungai" ? "RIVER" : demo.label === "pulau" ? "ISLAND" : "CONTINENT")) {
          const bare = ans.replace(/^[A-H]\.\s*/i, "").replace(/\s*\([^)]*\)/g, "").trim();
          anchor = new RegExp(`^${demo.label}\\b`, "i").test(bare) || demo.label === "pulau" || demo.label === "benua"
            ? bare
            : `${demo.label.charAt(0).toUpperCase()}${demo.label.slice(1)} ${bare}`;
          break;
        }
        if (demo.entityType) {
          const inQuestion = resolveAllEntities(h.question || "").find((e) => e.type === demo.entityType);
          if (inQuestion) { anchor = inQuestion.name; break; }
        }
      }
    }
    if (!anchor && demo.answerRe.test((prevAnswer || "").trim())) anchor = prevAnswer.trim();
    if (!anchor && demo.entityType && inferEntityType(prevAnswer) === demo.entityType) anchor = prevAnswer.trim();
    if (!anchor && demo.entityType && ctx.activeEntity?.type === demo.entityType) anchor = ctx.activeEntity.name;
    if (!anchor) {
      if (detectUnanchoredAnaphor(rawQuestion)) {
        return {
          resolvedQuestion: rawQuestion,
          isFollowUp: false,
          hasUnresolvedAnaphor: true,
          unresolvedReason: `Rujukan '${demo.label} tersebut' tidak memiliki anteseden ${demo.label} dalam konteks percakapan.`,
        };
      }
      return { resolvedQuestion: rawQuestion, isFollowUp: false };
    }
    // Bare names ("Sajama" from a highest-peak answer) get their class
    // prefix so downstream solvers see the object type.
    if (
      (demo.label === "gunung" || demo.label === "danau" || demo.label === "sungai") &&
      !new RegExp(`^${demo.label}\\b`, "i").test(anchor) &&
      !/^(?:puncak|bukit|cerro|pico|mont|mount)\b/i.test(anchor) && !/\b(?:del|de|la|das|do)\b/i.test(anchor)
    ) {
      anchor = `${demo.label.charAt(0).toUpperCase()}${demo.label.slice(1)} ${anchor}`;
    }
    const resolved = q.replace(new RegExp(demo.re.source, "gi"), anchor);
    return {
      resolvedQuestion: `${resolved} (Objek: ${anchor})`,
      referentEntity: ctx.activeEntity,
      isFollowUp: true,
    };
  }

  // 3. Associative & predicative references ("yang didirikannya", "karyanya", "diciptakannya", "dipatenkannya", "kerajaan tersebut")
  if (/\b(?:yang\s+didirikannya|didirikannya\s+itu|kerajaan\s+tersebut|karyanya|diciptakannya|dipatenkannya|ditemukannya|dirancangnya|dibuatnya|ditulisnya|dikemukakannya|penemuan(?:\s+tersebut|\s+itu)?|penemuannya(?:\s+tersebut)?)\b/i.test(lower)) {
    // 3a. Passive "-kannya" creator verbs (e.g. "Alat apa yang dipatenkannya pada tahun 1876?")
    const passiveVerbMatch = lower.match(/\b(dipatenkan|ditemukan|diciptakan|dirancang|dibuat|ditulis|dikemukakan)nya\b/i);
    if (passiveVerbMatch) {
      let creator =
        personEntity?.name ||
        (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : "") ||
        (inferEntityType(prevAnswer) === "PERSON" ? prevAnswer : "");
      if (!creator && ctx.history) {
        for (let i = ctx.history.length - 1; i >= 0; i--) {
          const h = ctx.history[i];
          if (h.entity?.type === "PERSON") {
            creator = h.entity.name;
            break;
          }
          const entHist = resolveAllEntities(`${h.question} ${h.answer}`).find((e) => e.type === "PERSON");
          if (entHist) {
            creator = entHist.name;
            break;
          }
        }
      }
      if (creator) {
        const resolved = q.replace(
          /\b(dipatenkan|ditemukan|diciptakan|dirancang|dibuat|ditulis|dikemukakan)nya\b/gi,
          (_, stem) => `${stem} oleh ${creator}`
        );
        return {
          resolvedQuestion: `${resolved} (Tokoh: ${creator})`,
          referentEntity: personEntity || ctx.activeEntity,
          isFollowUp: true,
        };
      }
    }

    // Check subgraph first
    if (/\b(?:karyanya|diciptakannya|penemuan(?:\s+tersebut|\s+itu)?|penemuannya(?:\s+tersebut)?)\b/i.test(lower)) {
      let invention = ctx.activeInvention?.name || (ctx.subgraph && ctx.subgraph["INVENTED"]);
      if (!invention && ctx.previousQuestion) {
        const invMatch = ctx.previousQuestion.match(/\b(?:penemu|menemukan|pencipta|merancang)\s+([a-z0-9\s\-]+?)(?:\s+dari|\s+pada|\s+di|\s*\?|$)/i);
        if (invMatch) {
          invention = invMatch[1].trim();
        }
      }
      if (invention) {
        const resolved = q.replace(/\b(?:karya\s+penemuannya(?:\s+tersebut)?|penemuan(?:\s+tersebut|\s+itu)?|penemuannya(?:\s+tersebut)?|karyanya|diciptakannya)\b/gi, `penemuan ${invention}`);
        return {
          resolvedQuestion: `${resolved} (Konteks penemuan: ${invention})`,
          referentEntity: ctx.activeInvention || personEntity || ctx.activeEntity,
          isFollowUp: true,
        };
      }
      const inventor = personEntity?.name || (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : undefined);
      if (inventor) {
        const resolved = q.replace(/\b(?:karya\s+penemuannya(?:\s+tersebut)?|penemuan(?:\s+tersebut|\s+itu)?|penemuannya(?:\s+tersebut)?|karyanya|diciptakannya)\b/gi, `penemuan dari ${inventor}`);
        return {
          resolvedQuestion: `${resolved} (Tokoh: ${inventor})`,
          referentEntity: personEntity || ctx.activeEntity,
          isFollowUp: true,
        };
      }
      if (detectUnanchoredAnaphor(rawQuestion)) {
        return {
          resolvedQuestion: rawQuestion,
          isFollowUp: false,
          hasUnresolvedAnaphor: true,
          unresolvedReason: "Rujukan penemuan atau karya tidak memiliki anteseden dalam konteks percakapan.",
        };
      }
      return { resolvedQuestion: rawQuestion, isFollowUp: false };
    }

    const anchorKingdom = (ctx.subgraph && ctx.subgraph["FOUNDED"]) || (organizationEntity?.name && /kerajaan/i.test(organizationEntity.name) ? organizationEntity.name : undefined);
    if (anchorKingdom) {
      const resolved = q.replace(/\b(?:kerajaan\s+tersebut|kerajaan\s+yang\s+didirikannya(?:\s+itu)?|yang\s+didirikannya(?:\s+itu)?)\b/gi, `${anchorKingdom}`);
      return {
        resolvedQuestion: `${resolved} (Konteks: ${anchorKingdom})`,
        referentEntity: organizationEntity || personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
    const founder = personEntity?.name || (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : undefined);
    if (founder) {
      const resolved = q.replace(/\b(?:kerajaan\s+tersebut|kerajaan\s+yang\s+didirikannya(?:\s+itu)?|yang\s+didirikannya(?:\s+itu)?)\b/gi, `kerajaan yang didirikan oleh ${founder}`);
      return {
        resolvedQuestion: `${resolved} (Tokoh: ${founder})`,
        referentEntity: personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
    if (detectUnanchoredAnaphor(rawQuestion)) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Rujukan kerajaan atau entitas yang didirikan tidak memiliki anteseden dalam konteks percakapan.",
      };
    }
    return { resolvedQuestion: rawQuestion, isFollowUp: false };
  }

  // 3b. Demonstrative person reference ("presiden tersebut", "tokoh tersebut", "ilmuwan tersebut", "pahlawan tersebut", "raja tersebut")
  if (/\b(?:presiden|tokoh|ilmuwan|pahlawan|raja|sultan|penemu|penulis|arsitek)\s+(?:tersebut|itu)\b/i.test(lower)) {
    let personAnchor = personEntity?.name || (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : "") || (inferEntityType(prevAnswer) === "PERSON" ? prevAnswer : "");
    if (!personAnchor && ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && h.entity.type === "PERSON") {
          personAnchor = h.entity.name;
          break;
        }
        if (inferEntityType(h.answer) === "PERSON") {
          personAnchor = h.answer;
          break;
        }
      }
    }
    if (personAnchor) {
      const resolved = q.replace(
        /\b(?:presiden|tokoh|ilmuwan|pahlawan|raja|sultan|penemu|penulis|arsitek)\s+(?:tersebut|itu)\b/gi,
        personAnchor
      );
      return {
        resolvedQuestion: `${resolved} (Tokoh: ${personAnchor})`,
        referentEntity: personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
  }

  // 4. Standalone Wh-questions with "-nya" ("Ibukotanya?", "Mata uangnya apa?", "Istrinya?", "Presidennya?", "Wakilnya?", "Usianya?")
  // Guard: possessive "-nya" inside a complete, self-contained question refers
  // to an antecedent in that same question ("Ibu berusia 40 tahun dan anaknya
  // 10 tahun..."), not to the previous turn's answer. Only elliptical
  // follow-ups that actually ask about the possessive target ("Siapakah
  // wakilnya?", "Berapa usianya?", "Istrinya?") may be resolved from context.
  const possessiveNyaPattern = /\b(?:istrinya|suaminya|anaknya|ayahnya|ibunya|pasangannya|penerusnya|pendahulunya|wakilnya|usianya|umurnya|tingginya|beratnya)\b/i;
  const asksPossessiveTarget =
    // Possessive must be the direct target of the question word ("Siapakah
    // wakilnya?", "Berapa usianya?"), not merely appear later in a longer
    // question ("Berapa tahun lagi ... usia anaknya?").
    /\b(?:siapa(?:kah)?\s+(?:nama\s+)?|berapa(?:kah)?\s+|apa(?:kah)?\s+)(?:istrinya|suaminya|anaknya|ayahnya|ibunya|pasangannya|penerusnya|pendahulunya|wakilnya|usianya|umurnya|tingginya|beratnya)\b/i.test(lower) ||
    /^\s*(?:istrinya|suaminya|anaknya|ayahnya|ibunya|pasangannya|penerusnya|pendahulunya|wakilnya|usianya|umurnya|tingginya|beratnya)\b/i.test(lower) ||
    /\b(?:istrinya|suaminya|anaknya|ayahnya|ibunya|pasangannya|penerusnya|pendahulunya|wakilnya|usianya|umurnya|tingginya|beratnya)\s+(?:siapa|berapa|apa)\b/i.test(lower);
  const hasLocalAntecedent =
    /\b(?:ibu|ayah|bapak|kakak|adik|suami|istri|anak|paman|bibi|kakek|nenek|presiden|wakil\s+presiden)\b/i.test(lower) && !asksPossessiveTarget;
  const isSelfContainedStoryProblem = /\d/.test(lower) && !asksPossessiveTarget;
  const isEllipticalPossessiveFollowUp =
    possessiveNyaPattern.test(lower) && asksPossessiveTarget && !hasLocalAntecedent && !isSelfContainedStoryProblem;
  if (isEllipticalPossessiveFollowUp) {
    let personAnchor = personEntity?.name || (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : "") || (inferEntityType(prevAnswer) === "PERSON" ? prevAnswer : "");
    if (!personAnchor && ctx.history && !lastWasDisjointTopic) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && h.entity.type === "PERSON") {
          personAnchor = h.entity.name;
          break;
        }
        if (inferEntityType(h.answer) === "PERSON") {
          personAnchor = h.answer;
          break;
        }
        const entHist = resolveAllEntities(`${h.question} ${h.answer}`).find((e) => e.type === "PERSON");
        if (entHist) {
          personAnchor = entHist.name;
          break;
        }
      }
    }
    // A non-person anchor (continent, place, thing) must never replace a
    // personal possessive, even if an older session stored it mistyped.
    if (personAnchor && inferEntityType(personAnchor) !== "PERSON") {
      personAnchor = "";
    }
    if (personAnchor) {
      const resolved = q.replace(/\b(istrinya|suaminya|anaknya|ayahnya|ibunya|pasangannya|penerusnya|pendahulunya|wakilnya|usianya|umurnya|tingginya|beratnya)\b/gi, (m) => {
        const base = m.endsWith("nya") ? m.slice(0, -3) : m;
        return `${base} ${personAnchor}`;
      });
      return {
        resolvedQuestion: `${resolved} (Tokoh: ${personAnchor})`,
        referentEntity: personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
    if (detectUnanchoredAnaphor(rawQuestion)) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Pertanyaan relasional keluarga/wakil/atribut personal tidak memiliki tokoh rujukan dalam konteks percakapan.",
      };
    }
    return { resolvedQuestion: rawQuestion, isFollowUp: false };
  }

  // 4b. Facility / property / studio / laboratory reference of active person
  if (/\b(?:laboratorium(?:\s+riset)?(?:nya|\s+terkenalnya)?|bengkel(?:nya)?|studio(?:nya)?|kantor(?:nya)?)\b/i.test(lower)) {
    let personAnchor = personEntity?.name || (ctx.activeEntity?.type === "PERSON" ? ctx.activeEntity.name : "") || (inferEntityType(prevAnswer) === "PERSON" ? prevAnswer : "");
    if (!personAnchor && ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && h.entity.type === "PERSON") {
          personAnchor = h.entity.name;
          break;
        }
        if (/edison/i.test(h.question) || /edison/i.test(h.answer)) {
          personAnchor = "Thomas Alva Edison";
          break;
        }
      }
    }
    if (personAnchor) {
      const resolved = q.replace(
        /\b(?:laboratorium(?:\s+riset)?(?:nya|\s+terkenalnya)|laboratorium\s+terkenalnya)\b/gi,
        `laboratorium riset ${personAnchor}`
      );
      return {
        resolvedQuestion: `${resolved} (Tokoh: ${personAnchor})`,
        referentEntity: personEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
  }

  // 4c. Sports unanchored question check
  if (/\b(?:siapa\s+(?:yang\s+)?mencetak\s+gol(?:\s+terakhir)?|pencetak\s+gol(?:nya|\s+terakhir)?)\b/i.test(lower)) {
    const hasMatchContext = /\b(?:piala\s+dunia|world\s+cup|olimpiade|olympics|liga|champion|turnamen|pertandingan|laga|final|derbi|derby)\b/i.test(lower);
    if (!hasMatchContext && !ctx.history?.some((h) => /\b(?:piala\s+dunia|liga|pertandingan|laga|gol|skor)\b/i.test(h.question))) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Pertanyaan pencetak gol memerlukan konteks pertandingan atau laga yang dimaksud.",
      };
    }
  }

  // 4d. Military base / pangkalan militer reference
  if (/\b(?:pangkalan(?:\s+militer)?(?:\s+tersebut|\s+itu))\b/i.test(lower)) {
    const lastQ = ctx.history && ctx.history.length > 0 ? ctx.history[ctx.history.length - 1].question : "";
    if (/pearl\s+harbor/i.test(lastQ)) {
      return {
        resolvedQuestion: q.replace(/\b(?:pangkalan(?:\s+militer)?(?:\s+tersebut|\s+itu))\b/gi, "pangkalan militer Pearl Harbor"),
        isFollowUp: true,
      };
    }
  }

  const hasExplicitGeoEntity = explicitEntities.some((e) => e.type === "COUNTRY" || e.type === "CITY");
  const isRelativeClauseTrivia =
    /\b(?:negara|provinsi|kota|kerajaan|daerah|pulau)?\s*yang\s+(?:ibukotanya|ibu\s*kotanya|mata\s+uang(?:nya|\s+resminya)|benderanya|bendaranya|bahasanya|presidennya)\b/i.test(lower);

  if (!hasExplicitGeoEntity && !isRelativeClauseTrivia && /\b(?:ibukotanya|ibu\s*kotanya|mata\s+uang(?:\s+resminya|nya)|bendaranya|benderanya|bahasanya|presidennya)\b/i.test(lower)) {
    let anchor = (locationEntity?.type === "COUNTRY" ? locationEntity.name : "") ||
                   ctx.activeLocation?.name ||
                   (locationEntity?.type === "CITY" ? locationEntity.name : "") ||
                   (organizationEntity?.type === "ORGANIZATION" ? organizationEntity.name : "") ||
                   (["COUNTRY", "CITY"].includes(inferEntityType(prevAnswer)) ? prevAnswer : "");
    if (!anchor && ctx.history) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const h = ctx.history[i];
        if (h.entity && ["COUNTRY", "CITY"].includes(h.entity.type)) {
          anchor = h.entity.name;
          break;
        }
        const found = resolveAllEntities(h.question).find((e) => e.type === "COUNTRY" || e.type === "CITY");
        if (found) {
          anchor = found.name;
          break;
        }
      }
    }
    if (anchor) {
      let resolved = q;
      if (/\bpresidennya\b/i.test(resolved)) {
        resolved = resolved.replace(/\bpresidennya\b/gi, `presiden ${anchor}`);
      } else if (/\bibukotanya\b/i.test(resolved)) {
        resolved = resolved.replace(/\bibukotanya\b/gi, `ibu kota ${anchor}`);
      } else if (/\bibu\s*kotanya\b/i.test(resolved)) {
        resolved = resolved.replace(/\bibu\s*kotanya\b/gi, `ibu kota ${anchor}`);
      } else if (/\bmata\s+uang(?:\s+resminya|nya)\b/i.test(resolved)) {
        resolved = resolved.replace(/\bmata\s+uang(?:\s+resminya|nya)\b/gi, `mata uang ${anchor}`);
      } else {
        resolved = `${q} (Negara/Tempat: ${anchor})`;
      }
      return {
        resolvedQuestion: resolved,
        referentEntity: locationEntity || ctx.activeEntity,
        isFollowUp: true,
      };
    }
    if (detectUnanchoredAnaphor(rawQuestion)) {
      return {
        resolvedQuestion: rawQuestion,
        isFollowUp: false,
        hasUnresolvedAnaphor: true,
        unresolvedReason: "Rujukan entitas wilayah atau negara tidak memiliki anteseden dalam konteks percakapan.",
      };
    }
    return { resolvedQuestion: rawQuestion, isFollowUp: false };
  }

  // 4b. Competition winner follow-up resolution ("Siapa pemenangnya?", "Siapa juaranya?")
  if (/\b(?:siapa\s+(?:pemenangnya|juaranya)|siapa\s+yang\s+(?:menang|juara)|pemenangnya\s+siapa)\b/i.test(lower)) {
    let competitionMatch = "";
    if (ctx.history && ctx.history.length > 0) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const histQ = ctx.history[i].question || "";
        const m = histQ.match(/\b(?:piala\s+dunia(?:\s+[a-z0-9]+)*|world\s+cup(?:\s+[a-z0-9]+)*|olimpiade(?:\s+[a-z0-9]+)*|liga(?:\s+[a-z0-9]+)*|turnamen(?:\s+[a-z0-9]+)*|kejuaraan(?:\s+[a-z0-9]+)*|lomba(?:\s+[a-z0-9]+)*)\b/i);
        if (m) {
          competitionMatch = m[0];
          break;
        }
      }
    }
    if (competitionMatch) {
      if (ctx.previousAnswer && !["UNKNOWN", "TIDAK PASTI"].includes(ctx.previousAnswer)) {
        return {
          resolvedQuestion: `Siapa pemenang ${competitionMatch}?`,
          directAnswer: ctx.previousAnswer,
          isFollowUp: true,
        };
      }
      return {
        resolvedQuestion: `Siapa pemenang ${competitionMatch}?`,
        isFollowUp: true,
      };
    }
    return {
      resolvedQuestion: rawQuestion,
      isFollowUp: false,
      hasUnresolvedAnaphor: true,
      unresolvedReason: "Pertanyaan memerlukan konteks kompetisi atau perlombaan yang dimaksud.",
    };
  }

  // 5. Ranking & Ordinal follow-up resolution ("Yang kedua?", "Terbesar kedua?", "Urutan kedua apa?")
  // Must ONLY match short elliptical follow-up fragments without MCQ options or their own subject domain.
  const hasMcqOptions = /\bA[\.\)\:]\s+[\s\S]*\bB[\.\)\:]\s+/i.test(q);
  const hasSelfContainedSubject =
    /\b(?:benua|samudra|laut|sungai|gunung|danau|planet|presiden|wakil\s+presiden|raja|kaisar|menteri|negara|kota|provinsi|pulau|hewan|tumbuhan|unsur|organ|suku|abad|dekade|hukum|newton|perang|sila|pancasila|pasal|ayat|bab|bagian|juara|olimpiade|piala\s+dunia|peringkat|barisan|deret|tanggal|bulan|hari|kecepatan|jarak|luas|volume|keliling|harga|nilai|orang|anak|saudara|telur)\b/i.test(lower);
  const isEllipticalRankFollowUp =
    /^(?:(?:kalau|kalo|trus|terus|lalu|nah|dan|lantas)\s+)?(?:(?:yang|yg|urutan|nomor|no\.?|posisi|peringkat)\s+)?(?:(?:terbesar|terkecil|tertinggi|terpanjang|terluas|terdekat|terjauh|tercepat|terlambat)\s+)?(?:ke-?\d+|pertama|kedua|ketiga|keempat|kelima|keenam|ketujuh|kedelapan|kesembilan|kesepuluh|selanjutnya|berikutnya|setelahnya|setelah\s+itu)(?:\s+(?:siapa|siapakah|apa|apakah|mana|manakah|berapa|di\s*mana|dimana|kapan|ya|dong|nya|itu))?\s*[?!.]*$/i.test(lower);
  const rankMatch = lower.match(/\b(?:yang\s+)?(?:ke-?(\d+)|kedua|ketiga|keempat|kelima)\b/i);
  const isEllipticalContinuation = /\b(?:setelah\s+itu(?:\s+apa)?|berikutnya(?:\s+apa)?)\b/i.test(lower);
  if (!hasMcqOptions && !hasSelfContainedSubject && isEllipticalRankFollowUp && q.split(/\s+/).length <= 10 && (rankMatch || isEllipticalContinuation)) {
    let rankNum = rankMatch?.[1] || "2";
    if (!rankMatch?.[1]) {
      if (/ketiga|ke-?3/i.test(lower)) rankNum = "3";
      else if (/keempat|ke-?4/i.test(lower)) rankNum = "4";
      else if (/kelima|ke-?5/i.test(lower)) rankNum = "5";
    }

    // Check active list from previous turn first (e.g. "Jupiter, Saturnus" -> Yang kedua -> Saturnus)
    const targetIdx = parseInt(rankNum, 10) - 1;
    if (
      ctx.activeList &&
      ctx.activeList.length > targetIdx &&
      !isSingleHierarchicalPlace(ctx.activeList.join(", "), ctx.previousQuestion)
    ) {
      return {
        resolvedQuestion: ctx.activeList[targetIdx],
        directAnswer: ctx.activeList[targetIdx],
        isFollowUp: true,
      };
    }
    const prevRawForList = ctx.previousAnswer || "";
    const listFromPrev = isSingleHierarchicalPlace(prevRawForList, ctx.previousQuestion)
      ? []
      : prevRawForList
          .split(/[,;]|\s+dan\s+/i)
          .map((s) => s.trim().replace(/^[A-H]\.\s*/i, ""))
          .filter((s) => s.length > 0);
    if (listFromPrev && listFromPrev.length > 1 && listFromPrev.length > targetIdx) {
      return {
        resolvedQuestion: listFromPrev[targetIdx],
        directAnswer: listFromPrev[targetIdx],
        isFollowUp: true,
      };
    }

    // Search backward through history for ranking anchor query (e.g. presiden pertama, planet terbesar, gunung tertinggi)
    let rankAnchorQ = "";
    if (ctx.history && ctx.history.length > 0) {
      for (let i = ctx.history.length - 1; i >= 0; i--) {
        const histQ = ctx.history[i].question || "";
        if (/\b(?:presiden\s+ke|presiden\s+pertama|planet|gunung|negara|samudra|sungai|raja|kaisar|terbesar|tertinggi|terluas|terpanjang)\b/i.test(histQ)) {
          rankAnchorQ = histQ;
          break;
        }
      }
    }
    const lastQ = rankAnchorQ || (ctx.history && ctx.history.length > 0 ? ctx.history[ctx.history.length - 1].question : "");
    if (lastQ) {
      if (/\b(?:presiden\s+pertama|presiden\s+ke-?1|presiden\s+republik\s+indonesia)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Siapakah presiden ke-${rankNum} Republik Indonesia?`,
          isFollowUp: true,
        };
      }
      if (/\b(?:planet\s+terbesar|planet\s+paling\s+besar)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Planet terbesar ke-${rankNum} di tata surya?`,
          isFollowUp: true,
        };
      }
      if (/\b(?:gunung\s+tertinggi|puncak\s+tertinggi)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Gunung tertinggi ke-${rankNum} di dunia?`,
          isFollowUp: true,
        };
      }
      if (/\b(?:negara\s+terluas|negara\s+terbesar)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Negara terluas ke-${rankNum} di dunia?`,
          isFollowUp: true,
        };
      }
      if (/\b(?:samudra\s+terluas|samudra\s+terbesar)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Samudra terluas ke-${rankNum} di dunia?`,
          isFollowUp: true,
        };
      }
      if (/\b(?:sungai\s+terpanjang)\b/i.test(lastQ)) {
        return {
          resolvedQuestion: `Sungai terpanjang ke-${rankNum} di dunia?`,
          isFollowUp: true,
        };
      }
    }
  }

  if (detectUnanchoredAnaphor(rawQuestion)) {
    return {
      resolvedQuestion: rawQuestion,
      isFollowUp: false,
      hasUnresolvedAnaphor: true,
      unresolvedReason: "Pertanyaan memuat kata ganti atau anaphora tanpa anteseden konteks.",
    };
  }

  return { resolvedQuestion: rawQuestion, isFollowUp: false };
}
