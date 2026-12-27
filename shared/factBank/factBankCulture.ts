/**
 * Culture/invention fact bank (v1.4.27 expansion).
 *
 * Inventors: school-level attribution only. Where priority is disputed
 * (telephone, light bulb, radio, television, steam engine, printing), the
 * entity is narrowed to the specific form the credited person actually
 * produced (e.g. mechanical television, Analytical Engine, World Wide Web
 * rather than "the Internet") and the notes name the other contributors, so
 * a generic ambiguous question can abstain instead of answering wrongly.
 * Camera, microscope, telescope and bicycle are deliberately absent: their
 * "inventor" has no single widely accepted school answer.
 *
 * Instruments/regional culture: one characteristic answer per region.
 * A region normally has many dances/houses/weapons; the notes say so, and
 * these records must only answer "what is the traditional X of region Y"
 * style questions, never "the only X".
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

function inventor(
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
    entityType: "INVENTION",
    relation: "INVENTED_BY",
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

const BRITANNICA_TIMELINE = "https://www.britannica.com/story/history-of-technology-timeline";
const BRITANNICA_INVENTION = "https://kids.britannica.com/scholars/article/invention/488834";
const BRITANNICA_INDUSTRIAL =
  "https://www.britannica.com/list/inventors-and-inventions-of-the-industrial-revolution";
const BRITANNICA_PHYSICIANS =
  "https://www.britannica.com/topic/10-influential-physicians-and-medical-researchers";

export const INVENTOR_FACTS: FactRecord[] = [
  inventor(
    "telepon", "Telepon", "Alexander Graham Bell",
    ["Telepon", "Telpon", "Telephone"],
    "https://www.britannica.com/biography/Alexander-Graham-Bell",
    "Britannica: Bell patented the telephone in 1876; Elisha Gray filed a rival caveat the same day and Antonio Meucci/Johann Reis also worked on talking telegraphs, so priority was litigated.",
    0.95,
  ),
  inventor(
    "lampu-pijar", "Lampu pijar", "Thomas Alva Edison",
    ["Lampu pijar", "Lampu listrik pijar", "Bola lampu pijar", "Bola lampu"],
    BRITANNICA_TIMELINE,
    "Britannica timeline: Edison's carbon-filament bulb burned 13.5 hours in 1879; Joseph Swan independently produced a practical incandescent lamp in Britain at about the same time.",
    0.95,
  ),
  inventor(
    "pesawat-terbang-bermotor", "Pesawat terbang bermotor", "Wright Bersaudara",
    ["Pesawat terbang", "Pesawat terbang bermotor", "Pesawat bermotor"],
    BRITANNICA_TIMELINE,
    "Britannica timeline: Orville and Wilbur Wright made the first powered airplane flights on 17 December 1903 near Kitty Hawk.",
    0.98,
  ),
  inventor(
    "radio", "Radio", "Guglielmo Marconi",
    ["Radio", "Telegrafi nirkabel", "Wireless telegraphy"],
    BRITANNICA_TIMELINE,
    "Britannica timeline: Marconi experimented with radio from 1894 and reported a transatlantic Morse transmission in 1901; Hertz demonstrated radio waves and Tesla/Popov/Bose also contributed, so this is the practical wireless-telegraphy attribution.",
    0.94,
  ),
  inventor(
    "televisi-mekanik", "Televisi mekanik", "John Logie Baird",
    ["Televisi mekanik", "Televisi", "TV mekanik"],
    "https://kids.britannica.com/scholars/article/John-Logie-Baird/11831",
    "Britannica: Baird's Televisor, shown 26 January 1926, is considered the first demonstration of television; fully electronic television was developed separately by Farnsworth and Zworykin.",
    0.94,
  ),
  inventor(
    "analytical-engine", "Analytical Engine", "Charles Babbage",
    ["Analytical Engine", "Komputer mekanik", "Mesin analitis"],
    "https://www.britannica.com/technology/computer-control-system",
    "Britannica: the Analytical Engine, generally considered the first computer, was designed and partly built by Charles Babbage; generic 'komputer' has no single inventor, so only this narrowed entity is stored.",
    0.96,
  ),
  inventor(
    "world-wide-web", "World Wide Web", "Tim Berners-Lee",
    ["World Wide Web", "WWW", "Web"],
    "https://home.cern/science/computing/the-birth-of-the-web",
    "CERN: Tim Berners-Lee invented the World Wide Web in 1989 while working at CERN; this is the Web, not the underlying Internet.",
    0.99,
  ),
  inventor(
    "vaksin-polio", "Vaksin polio", "Jonas Salk",
    ["Vaksin polio", "Vaksin poliomielitis"],
    BRITANNICA_PHYSICIANS,
    "Britannica: Jonas Salk developed the first effective (inactivated/IPV) polio vaccine; Albert Sabin later developed the oral live-attenuated vaccine.",
    0.96,
  ),
  inventor(
    "penisilin", "Penisilin", "Alexander Fleming",
    ["Penisilin", "Antibiotik penisilin", "Penicillin"],
    "https://www.nobelprize.org/prizes/medicine/1945/fleming/facts/",
    "NobelPrize.org: Fleming discovered penicillin in 1928; Chain and Florey turned it into a usable medicine and shared the 1945 Nobel Prize.",
    0.98,
  ),
  inventor(
    "mesin-uap", "Mesin uap", "James Watt",
    ["Mesin uap", "Mesin uap Watt"],
    BRITANNICA_TIMELINE,
    "Britannica timeline: Watt improved the Newcomen steam engine with a separate condenser, making it far more efficient; Thomas Newcomen built the earlier commercially successful atmospheric engine, so Watt is the school attribution for the modern steam engine.",
    0.94,
  ),
  inventor(
    "mobil-bensin", "Mobil bertenaga bensin", "Karl Benz",
    ["Mobil", "Mobil bensin", "Mobil bertenaga bensin", "Motorwagen"],
    BRITANNICA_INVENTION,
    "Britannica invention chronology: Karl Friedrich Benz built the practical automobile with an internal-combustion engine (1885, patented 1886); earlier steam vehicles existed.",
    0.96,
  ),
  inventor(
    "baterai-listrik", "Baterai listrik", "Alessandro Volta",
    ["Baterai", "Baterai listrik", "Voltaic pile", "Tumpukan volta"],
    BRITANNICA_INVENTION,
    "Britannica invention chronology: Alessandro Volta invented the electric battery (voltaic pile) in 1800.",
    0.98,
  ),
  inventor(
    "generator-listrik", "Generator listrik", "Michael Faraday",
    ["Generator listrik", "Dinamo", "Generator", "Dinamo listrik"],
    BRITANNICA_INDUSTRIAL,
    "Britannica: Faraday demonstrated electromagnetic induction, the basis of the electric generator/dynamo converting mechanical energy into electrical energy.",
    0.95,
  ),
  inventor(
    "kertas", "Kertas", "Cai Lun",
    ["Kertas", "Paper"],
    "https://www.britannica.com/biography/Cai-Lun",
    "Britannica: Cai Lun is traditionally credited with the invention of paper around 105 CE, forming sheets from bark, hemp waste, rags and fishnets.",
    0.96,
  ),
  inventor(
    "mesin-cetak-gutenberg", "Mesin cetak Gutenberg", "Johannes Gutenberg",
    ["Mesin cetak", "Percetakan", "Mesin cetak Gutenberg", "Printing press"],
    "https://www.britannica.com/biography/How-did-Johannes-Gutenberg-combine-metal-type-and-a-printing-press-into-a-system-for-producing-books",
    "Britannica: Gutenberg integrated durable metal movable type, oil-based ink and a press into a book-production system; movable type and woodblock printing existed earlier in China/Korea.",
    0.95,
  ),
  inventor(
    "lokomotif-uap", "Lokomotif uap", "Richard Trevithick",
    ["Lokomotif uap", "Kereta api lokomotif uap", "Lokomotif kereta api"],
    BRITANNICA_INDUSTRIAL,
    "Britannica: Richard Trevithick is generally recognized as inventor of the steam railway locomotive (1803); George Stephenson built the first locomotive to carry paying passengers (1825).",
    0.95,
  ),
  inventor(
    "dinamit", "Dinamit", "Alfred Nobel",
    ["Dinamit", "Dynamite"],
    "https://www.nobelprize.org/alfred-nobels-life-and-work/",
    "NobelPrize.org: Alfred Nobel invented dynamite in 1866 by mixing nitroglycerine with kieselguhr and patented it in 1867.",
    0.99,
  ),
  inventor(
    "vaksin-cacar", "Vaksin cacar", "Edward Jenner",
    ["Vaksin cacar", "Vaksin smallpox"],
    BRITANNICA_PHYSICIANS,
    "Britannica: Edward Jenner developed the smallpox vaccine, the world's first successful vaccine, using cowpox material.",
    0.97,
  ),
];

function instrument(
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
    entityType: "MUSICAL_INSTRUMENT",
    relation: "INSTRUMENT_ORIGIN",
    answer,
    answerType: "REGION",
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence,
    temporalScope: "static",
    notes,
  };
}

const BRITANNICA_GONG = "https://www.britannica.com/art/gong-musical-instrument";

export const INSTRUMENT_FACTS: FactRecord[] = [
  instrument(
    "angklung", "Angklung", "Jawa Barat",
    ["Angklung"],
    "https://ich.unesco.org/en/decisions/5.COM/6.18",
    "UNESCO ICH decision 5.COM 6.18: angklung is central to the cultural identity of communities in West Java and Banten (Sunda).",
    0.98,
  ),
  instrument(
    "gamelan", "Gamelan", "Jawa",
    ["Gamelan"],
    "https://kwriu.kemendikdasmen.go.id/berita/gamelan-ditetapkan-sebagai-warisan-budaya-tak-benda-unesco/",
    "Kemendikdasmen/KWRI UNESCO: gamelan is estimated to have existed in Java since 404 CE and is also found in Bali, Madura and Lombok; Sundanese (degung) and Balinese variants exist, so 'Jawa' is the origin answer, not the only region.",
    0.93,
  ),
  instrument(
    "sasando", "Sasando", "Nusa Tenggara Timur",
    ["Sasando", "Sasandu"],
    "https://www.indonesia.travel/id/id/travel-ideas/culture/sasando",
    "Indonesia.travel (Kemenpar): sasando is a traditional instrument from Rote Island, East Nusa Tenggara.",
    0.98,
  ),
  instrument(
    "saluang", "Saluang", "Sumatera Barat",
    ["Saluang"],
    "https://sumbarprov.go.id/home/news/12276-saluang-alat-musik-tradisional-minangkabau",
    "Pemprov Sumatera Barat/Dinas Kebudayaan: saluang is a traditional Minangkabau (West Sumatra) bamboo flute.",
    0.97,
  ),
  instrument(
    "kolintang", "Kolintang", "Sulawesi Utara",
    ["Kolintang", "Kulintang"],
    "https://arsip.kemenkopmk.go.id/artikel/kemenko-pmk-dorong-musik-kolintang-kayu-sebagai-warisan-budaya-tak-benda-yang-diakui-unesco",
    "Kemenko PMK: wooden kolintang music grew and developed in Minahasa, North Sulawesi, and was designated intangible cultural heritage in 2013.",
    0.97,
  ),
  instrument(
    "tifa", "Tifa", "Papua dan Maluku",
    ["Tifa"],
    "https://pariwisataindonesia.id/ragam/alunan-merdu-dari-timur/",
    "Pariwisata Indonesia: tifa is found in Maluku and Papua provinces and was designated joint intangible heritage of Maluku and Papua in 2013; either region alone is incomplete.",
    0.96,
  ),
  instrument(
    "kecapi-sunda", "Kecapi Sunda", "Jawa Barat",
    ["Kecapi", "Kacapi", "Kecapi Sunda", "Kacapi Sunda"],
    "https://pariwisataindonesia.id/budaya-dan-sejarah/kecapi-suling-identitas-khas-sunda/",
    "Pariwisata Indonesia: kecapi/kacapi suling comes from Kuningan, West Java, as a Sundanese identity instrument; similarly named zithers exist in other regions, hence the narrowed entity.",
    0.95,
  ),
  instrument(
    "gondang-sabangunan", "Gondang Sabangunan", "Sumatera Utara",
    ["Gondang", "Gondang Sabangunan", "Gondang Bolon"],
    "https://pradangga.com/instrumen/gondang",
    "Gondang sabangunan is the ceremonial ensemble of the Batak Toba people of North Sumatra (sarune bolon, taganing, gordang, ogung, hesek).",
    0.95,
  ),
  instrument(
    "sampe", "Sampe", "Kalimantan",
    ["Sampe", "Sape", "Sampek", "Sapek"],
    "https://pariwisataindonesia.id/budaya-dan-sejarah/nada-yang-menghipnotis/",
    "Pariwisata Indonesia: sape/sampe is a traditional Dayak instrument, especially of East Kalimantan, designated intangible heritage in 2017; names vary by Dayak sub-group.",
    0.96,
  ),
  instrument(
    "serune-kalee", "Serune Kalee", "Aceh",
    ["Serune Kalee", "Serune Kale", "Seurune Kalee"],
    "https://journal.isi-padangpanjang.ac.id/index.php/Ecraft/article/download/4023/1616",
    "Jurnal Educraf/ISI Padang Panjang: serune kalee is a traditional Acehnese wind instrument, played as the lead instrument in Acehnese traditional music.",
    0.96,
  ),
  instrument(
    "arumba", "Arumba", "Jawa Barat",
    ["Arumba"],
    "https://budaya-indonesia.org/Arumba-3",
    "Perpustakaan Digital Budaya Indonesia: arumba, a bamboo ensemble (Alunan Rumpun Bambu), was born around the 1960s in West Java and became a West Javanese signature ensemble.",
    0.95,
  ),
  instrument(
    "bonang", "Bonang", "Jawa",
    ["Bonang"],
    BRITANNICA_GONG,
    "Britannica: the bonang (knobbed kettle gongs laid flat) is an elaborating instrument of Javanese gamelan; related kettle-gong sets exist in Sunda/Bali ensembles.",
    0.94,
  ),
  instrument(
    "saron", "Saron", "Jawa",
    ["Saron"],
    BRITANNICA_GONG,
    "Britannica: saron demung/barung/panerus are the thick bronze slabs playing the main theme in Javanese gamelan.",
    0.94,
  ),
  instrument(
    "talempong", "Talempong", "Sumatera Barat",
    ["Talempong"],
    "https://umsu.ac.id/berita/kenali-9-alat-musik-pukul-tradisional-indonesia/",
    "UMSU: talempong is a traditional percussion instrument of the Minangkabau people of West Sumatra, resembling bonang and played with small beaters.",
    0.95,
  ),
];

type RegionalKind = "HOUSE" | "DANCE" | "WEAPON";

function regional(
  kind: RegionalKind,
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
  confidence = 0.95,
): FactRecord {
  const relation =
    kind === "HOUSE"
      ? "TRADITIONAL_HOUSE_OF"
      : kind === "DANCE"
        ? "DANCE_OF_REGION"
        : "WEAPON_OF_REGION";
  return {
    entityId,
    entityName,
    entityType: "REGION",
    relation,
    answer,
    answerType: kind,
    aliases,
    source,
    verifiedAt: VERIFIED_AT,
    confidence,
    temporalScope: "static",
    notes,
  };
}

const KEMDIKBUD_HOUSES =
  "https://badanbahasa.kemendikdasmen.go.id/resource/doc/files/48._Isi_dan_Sampul_Mengenal_Rancang_Bangun_Rumah_Adat_di_Indonesia.pdf";
const KEMDIKBUD_NURIN = "https://elib.sekolah.co.id/buku/petualangan-nurin-si-anak-elang/unduh";
const UMSU_HOUSES = "https://umsu.ac.id/berita/rumah-adat-indonesia-nama-asal-daerah-dan-keunikannya/";
const GARUDA_DANCES = "https://www.garudacitizen.com/kesenian-tari-tradisional/";
const TRAVELOKA_DANCES =
  "https://www.traveloka.com/id-id/explore/destination/tarian-daerah-beserta-asalnya-acc/494608?adref=69e6da47b808d80001c7aece&clickref=1100lCftY7yL&gad_source=1&partner_id=1100l266088";
const GRAMEDIA_WEAPONS = "https://www.gramedia.com/literasi/daftar-senjata-tradisional-34-provinsi-di-indonesia/";
const GRAMEDIA_WEAPONS_21 = "https://www.gramedia.com/literasi/senjata-tradisional-indonesia/";

const HOUSE_NOTE = "One characteristic traditional house of the region; other house forms also exist there.";
const DANCE_NOTE = "One characteristic dance of the region; the region has many other traditional dances.";
const WEAPON_NOTE = "One characteristic traditional weapon of the region; other weapons also exist there.";

export const REGIONAL_CULTURE_FACTS: FactRecord[] = [
  // Traditional houses
  regional("HOUSE", "sumatera-barat", "Sumatera Barat", "Rumah Gadang",
    ["Sumatera Barat", "Sumbar", "Minangkabau"], UMSU_HOUSES,
    `UMSU: Rumah Gadang is the traditional house of the Minangkabau people in West Sumatra. ${HOUSE_NOTE}`, 0.97),
  regional("HOUSE", "sulawesi-selatan", "Sulawesi Selatan", "Tongkonan",
    ["Sulawesi Selatan", "Sulsel", "Tana Toraja", "Toraja"], UMSU_HOUSES,
    `UMSU: Tongkonan is the traditional house of the Toraja people in South Sulawesi. ${HOUSE_NOTE}`, 0.97),
  regional("HOUSE", "papua", "Papua", "Honai",
    ["Papua", "Papua Pegunungan"], UMSU_HOUSES,
    `UMSU: Honai is the traditional house of communities in the Papua highlands (Dani). ${HOUSE_NOTE}`, 0.95),
  regional("HOUSE", "sumatera-utara", "Sumatera Utara", "Rumah Bolon",
    ["Sumatera Utara", "Sumut"], KEMDIKBUD_NURIN,
    `Kemendikbud children's book: the Batak Toba traditional house of North Sumatra is Rumah Bolon. ${HOUSE_NOTE}`, 0.96),
  regional("HOUSE", "maluku", "Maluku", "Baileo",
    ["Maluku"], KEMDIKBUD_NURIN,
    `Kemendikbud children's book: Maluku's traditional house is Rumah Baileo, a communal/ceremonial hall. ${HOUSE_NOTE}`, 0.95),
  regional("HOUSE", "kalimantan-tengah", "Kalimantan Tengah", "Rumah Betang",
    ["Kalimantan Tengah", "Kalteng"], KEMDIKBUD_NURIN,
    `Kemendikbud children's book: Central Kalimantan's Dayak traditional house is Rumah Betang. ${HOUSE_NOTE}`, 0.96),
  regional("HOUSE", "dki-jakarta", "DKI Jakarta", "Rumah Kebaya",
    ["DKI Jakarta", "Jakarta", "Betawi"], KEMDIKBUD_HOUSES,
    `Kemendikbud (Mengenal Rancang Bangun Rumah Adat): DKI Jakarta's traditional house is Rumah Kebaya, characteristic of the Betawi people. ${HOUSE_NOTE}`, 0.96),
  regional("HOUSE", "jawa-tengah", "Jawa Tengah", "Joglo",
    ["Jawa Tengah", "Jateng"], KEMDIKBUD_HOUSES,
    `Kemendikbud house book lists Rumah Joglo for Central Java; joglo is also found in DI Yogyakarta and East Java. ${HOUSE_NOTE}`, 0.94),
  regional("HOUSE", "kalimantan-timur", "Kalimantan Timur", "Rumah Lamin",
    ["Kalimantan Timur", "Kaltim"], KEMDIKBUD_HOUSES,
    `Kemendikbud house book: Rumah Lamin is the large stilt longhouse of Dayak communities in East Kalimantan. ${HOUSE_NOTE}`, 0.96),
  regional("HOUSE", "aceh", "Aceh", "Rumoh Aceh",
    ["Aceh", "Nanggroe Aceh Darussalam"], "https://id.wikipedia.org/wiki/Daftar_rumah_tradisional_di_Indonesia",
    `Wikipedia fallback (province house list): Aceh's traditional house is Rumoh Aceh. ${HOUSE_NOTE}`, 0.93),

  // Dances
  regional("DANCE", "aceh", "Aceh", "Tari Saman",
    ["Aceh"], GARUDA_DANCES,
    `Tari Saman comes from the Gayo people of Aceh and is on UNESCO's intangible heritage list (2011). ${DANCE_NOTE}`, 0.97),
  regional("DANCE", "sumatera-barat", "Sumatera Barat", "Tari Piring",
    ["Sumatera Barat", "Sumbar", "Minangkabau"], GARUDA_DANCES,
    `Tari Piring/Piriang comes from Minangkabau culture in West Sumatra. ${DANCE_NOTE}`, 0.96),
  regional("DANCE", "sumatera-utara", "Sumatera Utara", "Tari Tor-Tor",
    ["Sumatera Utara", "Sumut", "Batak"], GARUDA_DANCES,
    `Tor Tor is the customary dance of the Batak people of North Sumatra, accompanied by gondang. ${DANCE_NOTE}`, 0.96),
  regional("DANCE", "bali", "Bali", "Tari Kecak",
    ["Bali"], GARUDA_DANCES,
    `Tari Kecak is a Balinese Ramayana dance-drama with a male 'cak' chorus, formed in the 1930s from Sanghyang ritual roots. ${DANCE_NOTE}`, 0.96),
  regional("DANCE", "jawa-barat", "Jawa Barat", "Tari Jaipong",
    ["Jawa Barat", "Jabar", "Sunda"], TRAVELOKA_DANCES,
    `Tari Jaipong is from West Java (Sunda), combining dance, music and pencak silat elements. ${DANCE_NOTE}`, 0.95),
  regional("DANCE", "sulawesi-selatan", "Sulawesi Selatan", "Tari Pakarena",
    ["Sulawesi Selatan", "Sulsel", "Gowa"], TRAVELOKA_DANCES,
    `Tari Kipas Pakarena comes from the Gowa kingdom in South Sulawesi. ${DANCE_NOTE}`, 0.95),
  regional("DANCE", "jawa-timur", "Jawa Timur", "Reog Ponorogo",
    ["Jawa Timur", "Jatim", "Ponorogo"], TRAVELOKA_DANCES,
    `Reog Ponorogo is from Ponorogo, East Java, known for its tiger mask crowned with peacock feathers. ${DANCE_NOTE}`, 0.96),
  regional("DANCE", "papua", "Papua", "Tari Yospan",
    ["Papua"], "https://www.indonesia.travel/id/id/destination/maluku-papua/papua-pegunungan/tarian-yosim-pancar",
    `Indonesia.travel (Kemenpar): Tari Yospan/Yosim Pancar is a Papuan social dance, designated Indonesian intangible heritage from Papua in 2013. ${DANCE_NOTE}`, 0.96),
  regional("DANCE", "di-yogyakarta", "DI Yogyakarta", "Tari Serimpi",
    ["DI Yogyakarta", "Yogyakarta", "Jogja"], "https://www.zalora.co.id/blog/fashion/trend/10-tarian-daerah-indonesia-yang-memukau-penuh-makna/",
    `Tari Serimpi is a classical Yogyakarta court dance; serimpi variants also exist in Surakarta/Central Java. ${DANCE_NOTE}`, 0.93),

  // Weapons
  regional("WEAPON", "aceh", "Aceh", "Rencong",
    ["Aceh"], GRAMEDIA_WEAPONS,
    `Rencong is the traditional dagger of Aceh province. ${WEAPON_NOTE}`, 0.96),
  regional("WEAPON", "jawa-barat", "Jawa Barat", "Kujang",
    ["Jawa Barat", "Jabar", "Sunda"], GRAMEDIA_WEAPONS,
    `Kujang is the traditional weapon of West Java (Sunda). ${WEAPON_NOTE}`, 0.96),
  regional("WEAPON", "sulawesi-selatan", "Sulawesi Selatan", "Badik",
    ["Sulawesi Selatan", "Sulsel", "Bugis", "Makassar"], GRAMEDIA_WEAPONS,
    `Badik is the traditional short dagger of Bugis/Makassar (and Mandar) communities in South and West Sulawesi. ${WEAPON_NOTE}`, 0.95),
  regional("WEAPON", "maluku", "Maluku", "Parang Salawaku",
    ["Maluku"], GRAMEDIA_WEAPONS_21,
    `Parang Salawaku (parang plus shield) is the traditional weapon set of Maluku. ${WEAPON_NOTE}`, 0.95),
  regional("WEAPON", "kalimantan", "Kalimantan", "Mandau",
    ["Kalimantan", "Dayak"], GRAMEDIA_WEAPONS_21,
    `Mandau is the traditional sword-like weapon of the Dayak people of Kalimantan. ${WEAPON_NOTE}`, 0.96),
  regional("WEAPON", "madura", "Madura", "Celurit",
    ["Madura"], GRAMEDIA_WEAPONS_21,
    `Celurit, the crescent-shaped blade, is the traditional weapon of Madura. ${WEAPON_NOTE}`, 0.96),
  regional("WEAPON", "jawa", "Jawa", "Keris",
    ["Jawa"], "https://id.wikipedia.org/wiki/Keris",
    `Wikipedia fallback: the keris is a Javanese dagger recognised by UNESCO as Indonesian intangible heritage since 2005 and spread across the archipelago. ${WEAPON_NOTE}`, 0.94),
  regional("WEAPON", "sumatera-barat", "Sumatera Barat", "Kerambit",
    ["Sumatera Barat", "Sumbar", "Minangkabau"], "https://id.scribd.com/document/377035924/senjata-tradisional",
    `Kerambit (Minangkabau: karambiak/kurambiak) is the curved hand-knife traditional to Minangkabau, West Sumatra. ${WEAPON_NOTE}`, 0.93),
];

function painting(
  entityId: string,
  entityName: string,
  answer: string,
  aliases: string[],
  source: string,
  notes: string,
): FactRecord {
  return {
    entityId: `painting-${entityId}`,
    entityName,
    entityType: "PAINTING",
    relation: "PAINTED_BY",
    answer,
    answerType: "PERSON",
    aliases,
    source,
    verifiedAt: "2026-12-27",
    confidence: 0.99,
    temporalScope: "historical",
    notes,
  };
}

// Hanya karya yang atribusinya dibaca langsung di laman museum pemiliknya.
export const PAINTING_FACTS: FactRecord[] = [
  painting("mona-lisa", "Mona Lisa", "Leonardo da Vinci", ["Mona Lisa", "Monalisa", "La Gioconda"],
    "https://www.louvre.fr/en/explore/the-palace/from-the-mona-lisa-to-the-wedding-feast-at-cana",
    "Louvre: Leonardo da Vinci, Portrait of Lisa Gherardini, known as the Mona Lisa."),
  painting("perjamuan-terakhir", "Perjamuan Terakhir", "Leonardo da Vinci",
    ["Perjamuan Terakhir", "The Last Supper", "Il Cenacolo"],
    "https://cenacolovinciano.org/en/museum/the-works/the-last-supper-leonardo-da-vinci-1452-1519/",
    "Museo del Cenacolo Vinciano: The Last Supper, Leonardo da Vinci. Other artists painted the same theme."),
  painting("jeritan", "Jeritan", "Edvard Munch", ["Jeritan", "The Scream"],
    "https://www.nasjonalmuseet.no/en/collection/object/NG.M.00939",
    "Nasjonalmuseet: The Scream, painting, 1893, artist Edvard Munch."),
  painting("kelahiran-venus", "Kelahiran Venus", "Sandro Botticelli", ["Kelahiran Venus", "The Birth of Venus"],
    "https://www.uffizi.it/en/artworks/birth-of-venus",
    "Uffizi Galleries: Birth of Venus, Sandro Botticelli, about 1485."),
  painting("bunga-matahari", "Bunga Matahari", "Vincent van Gogh", ["Bunga Matahari", "Sunflowers"],
    "https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-sunflowers",
    "National Gallery London: Vincent van Gogh, Sunflowers (NG3863), one of a series by the same artist."),
];

export const CULTURE_FACTS: FactRecord[] = [
  ...INVENTOR_FACTS,
  ...INSTRUMENT_FACTS,
  ...REGIONAL_CULTURE_FACTS,
  ...PAINTING_FACTS,
];
