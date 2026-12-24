/**
 * Fact bank batch 3 (v1.4.29): a second country expansion
 * (CAPITAL / CURRENCY / OFFICIAL_LANGUAGE) plus CONTINENT_OF for the
 * countries already in the fact bank and the new ones.
 *
 * Countries: Britannica summary quick facts, same URL pattern as
 * COUNTRY_FACTS in factBank.ts and COUNTRY_EXPANSION_FACTS in
 * factBankProvincesCountries.ts. OFFICIAL_LANGUAGE is only stored when one
 * de jure official language answers the question unambiguously; de facto
 * languages (Denmark, Czechia, Chile, Uruguay) and multi-official states
 * (Pakistan, Iraq, Finland, Belgium, Ireland, Morocco, Algeria, Kenya,
 * Ethiopia, Paraguay, Kazakhstan, Afghanistan, Sudan, Tanzania, Uganda,
 * Zimbabwe) deliberately get no language record. Zimbabwe gets no
 * CURRENCY record either (ZiG transition since 2024). Syria is omitted
 * entirely: capital/currency/language status is still settling after the
 * 2024-2026 changes. Disputed capitals (Israel/Palestine/Western Sahara)
 * are not included. All records are current-scope with an expiry so they
 * must be re-verified.
 *
 * CONTINENT_OF: only unambiguous placements. Transcontinental or
 * boundary-ambiguous countries get no record: Russia, Turkey, Egypt,
 * Indonesia (Asia/Oceania), Timor-Leste (Asia/Oceania), and Kazakhstan
 * (Europe/Asia). Central America and the Caribbean count as Amerika
 * Utara, matching the Indonesian school continent list.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";
const EXPIRES_AT = "2027-12-24";

function countryExpansion2Facts(args: {
  id: string;
  name: string;
  aliases: string[];
  capital: string;
  currency?: string;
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
  ];
  if (args.currency) {
    records.push({
      ...base,
      relation: "CURRENCY",
      answer: args.currency,
      answerType: "CURRENCY",
    });
  }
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

export const COUNTRY_EXPANSION2_FACTS: FactRecord[] = [
  ...countryExpansion2Facts({
    id: "korea-utara", name: "Korea Utara", aliases: ["Korea Utara", "North Korea", "Republik Demokratik Rakyat Korea"],
    capital: "Pyongyang", currency: "Won Korea Utara", language: "Bahasa Korea",
    source: "https://www.britannica.com/summary/North-Korea",
  }),
  ...countryExpansion2Facts({
    id: "pakistan", name: "Pakistan", aliases: ["Pakistan"],
    capital: "Islamabad", currency: "Rupee Pakistan",
    source: "https://www.britannica.com/summary/Pakistan",
    notes: "Britannica quick facts: capital Islamabad, monetary unit Pakistani rupee. No OFFICIAL_LANGUAGE record: Urdu and English are both official.",
  }),
  ...countryExpansion2Facts({
    id: "bangladesh", name: "Bangladesh", aliases: ["Bangladesh"],
    capital: "Dhaka", currency: "Taka Bangladesh", language: "Bahasa Bengali",
    source: "https://www.britannica.com/summary/Bangladesh",
  }),
  ...countryExpansion2Facts({
    id: "nepal", name: "Nepal", aliases: ["Nepal"],
    capital: "Kathmandu", currency: "Rupee Nepal", language: "Bahasa Nepali",
    source: "https://www.britannica.com/summary/Nepal",
  }),
  ...countryExpansion2Facts({
    id: "iran", name: "Iran", aliases: ["Iran"],
    capital: "Teheran", currency: "Rial Iran", language: "Bahasa Persia",
    source: "https://www.britannica.com/summary/Iran",
    notes: "Britannica quick facts: capital Tehran, official language Persian (Farsi), monetary unit Iranian rial.",
  }),
  ...countryExpansion2Facts({
    id: "irak", name: "Irak", aliases: ["Irak", "Iraq"],
    capital: "Baghdad", currency: "Dinar Irak",
    source: "https://www.britannica.com/summary/Iraq",
    notes: "Britannica quick facts: capital Baghdad, monetary unit Iraqi dinar. No OFFICIAL_LANGUAGE record: Arabic and Kurdish are both official.",
  }),
  ...countryExpansion2Facts({
    id: "yunani", name: "Yunani", aliases: ["Yunani", "Greece"],
    capital: "Athena", currency: "Euro", language: "Bahasa Yunani",
    source: "https://www.britannica.com/summary/Greece",
  }),
  ...countryExpansion2Facts({
    id: "portugal", name: "Portugal", aliases: ["Portugal"],
    capital: "Lisbon", currency: "Euro", language: "Bahasa Portugis",
    source: "https://www.britannica.com/summary/Portugal",
  }),
  ...countryExpansion2Facts({
    id: "swedia", name: "Swedia", aliases: ["Swedia", "Sweden"],
    capital: "Stockholm", currency: "Krona Swedia", language: "Bahasa Swedia",
    source: "https://www.britannica.com/summary/Sweden",
  }),
  ...countryExpansion2Facts({
    id: "norwegia", name: "Norwegia", aliases: ["Norwegia", "Norway"],
    capital: "Oslo", currency: "Krone Norwegia", language: "Bahasa Norwegia",
    source: "https://www.britannica.com/summary/Norway",
    notes: "Britannica quick facts: capital Oslo, monetary unit Norwegian krone; Norwegian (Bokmal and Nynorsk written forms) is the national official language, Sami is official locally.",
  }),
  ...countryExpansion2Facts({
    id: "denmark", name: "Denmark", aliases: ["Denmark"],
    capital: "Kopenhagen", currency: "Krone Denmark",
    source: "https://www.britannica.com/summary/Denmark",
    notes: "Britannica quick facts: capital Copenhagen, monetary unit Danish krone. No OFFICIAL_LANGUAGE record: Danish is official de facto only, no law designates an official language.",
  }),
  ...countryExpansion2Facts({
    id: "finlandia", name: "Finlandia", aliases: ["Finlandia", "Finland"],
    capital: "Helsinki", currency: "Euro",
    source: "https://www.britannica.com/summary/Finland",
    notes: "Britannica quick facts: capital Helsinki, monetary unit euro. No OFFICIAL_LANGUAGE record: Finnish and Swedish are co-official.",
  }),
  ...countryExpansion2Facts({
    id: "polandia", name: "Polandia", aliases: ["Polandia", "Poland"],
    capital: "Warsawa", currency: "Zloty Polandia", language: "Bahasa Polandia",
    source: "https://www.britannica.com/summary/Poland",
  }),
  ...countryExpansion2Facts({
    id: "ceko", name: "Ceko", aliases: ["Ceko", "Republik Ceko", "Czechia", "Czech Republic"],
    capital: "Praha", currency: "Koruna Ceko",
    source: "https://www.britannica.com/summary/Czech-Republic",
    notes: "Britannica quick facts: capital Prague, monetary unit Czech koruna. No OFFICIAL_LANGUAGE record: the constitution names no official language, so Czech is official de facto only.",
  }),
  ...countryExpansion2Facts({
    id: "hongaria", name: "Hongaria", aliases: ["Hongaria", "Hungaria", "Hungary"],
    capital: "Budapest", currency: "Forint Hongaria", language: "Bahasa Hongaria",
    source: "https://www.britannica.com/summary/Hungary",
  }),
  ...countryExpansion2Facts({
    id: "austria", name: "Austria", aliases: ["Austria"],
    capital: "Wina", currency: "Euro", language: "Bahasa Jerman",
    source: "https://www.britannica.com/summary/Austria",
  }),
  ...countryExpansion2Facts({
    id: "belgia", name: "Belgia", aliases: ["Belgia", "Belgium"],
    capital: "Brussel", currency: "Euro",
    source: "https://www.britannica.com/summary/Belgium",
    notes: "Britannica quick facts: capital Brussels, monetary unit euro. No OFFICIAL_LANGUAGE record: Dutch, French, and German are official.",
  }),
  ...countryExpansion2Facts({
    id: "irlandia", name: "Irlandia", aliases: ["Irlandia", "Ireland"],
    capital: "Dublin", currency: "Euro",
    source: "https://www.britannica.com/summary/Ireland",
    notes: "Britannica quick facts: capital Dublin, monetary unit euro. No OFFICIAL_LANGUAGE record: Irish and English are both official.",
  }),
  ...countryExpansion2Facts({
    id: "islandia", name: "Islandia", aliases: ["Islandia", "Iceland"],
    capital: "Reykjavik", currency: "Krona Islandia", language: "Bahasa Islandia",
    source: "https://www.britannica.com/summary/Iceland",
  }),
  ...countryExpansion2Facts({
    id: "ukraina", name: "Ukraina", aliases: ["Ukraina", "Ukraine"],
    capital: "Kyiv", currency: "Hryvnia Ukraina", language: "Bahasa Ukraina",
    source: "https://www.britannica.com/summary/Ukraine",
  }),
  ...countryExpansion2Facts({
    id: "rumania", name: "Rumania", aliases: ["Rumania", "Romania"],
    capital: "Bukares", currency: "Leu Rumania", language: "Bahasa Rumania",
    source: "https://www.britannica.com/summary/Romania",
  }),
  ...countryExpansion2Facts({
    id: "serbia", name: "Serbia", aliases: ["Serbia"],
    capital: "Beograd", currency: "Dinar Serbia", language: "Bahasa Serbia",
    source: "https://www.britannica.com/summary/Serbia",
  }),
  ...countryExpansion2Facts({
    id: "maroko", name: "Maroko", aliases: ["Maroko", "Morocco"],
    capital: "Rabat", currency: "Dirham Maroko",
    source: "https://www.britannica.com/summary/Morocco",
    notes: "Britannica quick facts: capital Rabat, monetary unit Moroccan dirham. No OFFICIAL_LANGUAGE record: Arabic and Tamazight are co-official.",
  }),
  ...countryExpansion2Facts({
    id: "aljazair", name: "Aljazair", aliases: ["Aljazair", "Algeria"],
    capital: "Aljir", currency: "Dinar Aljazair",
    source: "https://www.britannica.com/summary/Algeria",
    notes: "Britannica quick facts: capital Algiers, monetary unit Algerian dinar. No OFFICIAL_LANGUAGE record: Arabic and Tamazight are co-official.",
  }),
  ...countryExpansion2Facts({
    id: "kenya", name: "Kenya", aliases: ["Kenya"],
    capital: "Nairobi", currency: "Shilling Kenya",
    source: "https://www.britannica.com/summary/Kenya",
    notes: "Britannica quick facts: capital Nairobi, monetary unit Kenya shilling. No OFFICIAL_LANGUAGE record: English and Swahili are both official.",
  }),
  ...countryExpansion2Facts({
    id: "ghana", name: "Ghana", aliases: ["Ghana"],
    capital: "Accra", currency: "Cedi Ghana", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Ghana",
  }),
  ...countryExpansion2Facts({
    id: "etiopia", name: "Etiopia", aliases: ["Etiopia", "Ethiopia"],
    capital: "Addis Ababa", currency: "Birr Etiopia",
    source: "https://www.britannica.com/summary/Ethiopia",
    notes: "Britannica quick facts: capital Addis Ababa, monetary unit Ethiopian birr. No OFFICIAL_LANGUAGE record: several federal working languages, no single official language.",
  }),
  ...countryExpansion2Facts({
    id: "peru", name: "Peru", aliases: ["Peru"],
    capital: "Lima", currency: "Sol Peru", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Peru",
    notes: "Britannica quick facts: capital Lima, monetary unit sol; Spanish is the official language (Quechua and Aymara are co-official where they predominate).",
  }),
  ...countryExpansion2Facts({
    id: "chili", name: "Chili", aliases: ["Chili", "Chile"],
    capital: "Santiago", currency: "Peso Chili",
    source: "https://www.britannica.com/summary/Chile",
    notes: "Britannica quick facts: capital Santiago, monetary unit Chilean peso. No OFFICIAL_LANGUAGE record: Spanish is official de facto only.",
  }),
  ...countryExpansion2Facts({
    id: "kolombia", name: "Kolombia", aliases: ["Kolombia", "Colombia"],
    capital: "Bogota", currency: "Peso Kolombia", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Colombia",
  }),
  ...countryExpansion2Facts({
    id: "venezuela", name: "Venezuela", aliases: ["Venezuela"],
    capital: "Caracas", currency: "Bolivar Venezuela", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Venezuela",
    notes: "Britannica quick facts: capital Caracas, official language Spanish, monetary unit bolivar (bolivar digital since the 2021 redenomination).",
  }),
  ...countryExpansion2Facts({
    id: "kuba", name: "Kuba", aliases: ["Kuba", "Cuba"],
    capital: "Havana", currency: "Peso Kuba", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Cuba",
  }),
  ...countryExpansion2Facts({
    id: "panama", name: "Panama", aliases: ["Panama"],
    capital: "Kota Panama", currency: "Balboa Panama", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Panama",
    notes: "Britannica quick facts: capital Panama City, official language Spanish, monetary unit balboa (at par with the U.S. dollar, which is also legal tender).",
    confidence: 0.96,
  }),
  ...countryExpansion2Facts({
    id: "guatemala", name: "Guatemala", aliases: ["Guatemala"],
    capital: "Kota Guatemala", currency: "Quetzal Guatemala", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Guatemala",
  }),
  ...countryExpansion2Facts({
    id: "ekuador", name: "Ekuador", aliases: ["Ekuador", "Ecuador"],
    capital: "Quito", currency: "Dolar Amerika Serikat", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Ecuador",
    notes: "Britannica quick facts: capital Quito, official language Spanish, monetary unit U.S. dollar.",
  }),
  ...countryExpansion2Facts({
    id: "paraguay", name: "Paraguay", aliases: ["Paraguay"],
    capital: "Asuncion", currency: "Guarani Paraguay",
    source: "https://www.britannica.com/summary/Paraguay",
    notes: "Britannica quick facts: capital Asuncion, monetary unit guarani. No OFFICIAL_LANGUAGE record: Spanish and Guarani are co-official.",
  }),
  ...countryExpansion2Facts({
    id: "uruguay", name: "Uruguay", aliases: ["Uruguay"],
    capital: "Montevideo", currency: "Peso Uruguay",
    source: "https://www.britannica.com/summary/Uruguay",
    notes: "Britannica quick facts: capital Montevideo, monetary unit Uruguayan peso. No OFFICIAL_LANGUAGE record: Spanish is official de facto only.",
  }),
  ...countryExpansion2Facts({
    id: "mongolia", name: "Mongolia", aliases: ["Mongolia"],
    capital: "Ulaanbaatar", currency: "Tugrik Mongolia", language: "Bahasa Mongolia",
    source: "https://www.britannica.com/summary/Mongolia",
  }),
  ...countryExpansion2Facts({
    id: "kazakhstan", name: "Kazakhstan", aliases: ["Kazakhstan"],
    capital: "Astana", currency: "Tenge Kazakhstan",
    source: "https://www.britannica.com/summary/Kazakhstan",
    notes: "Britannica quick facts: capital Astana, monetary unit tenge. No OFFICIAL_LANGUAGE record: Kazakh is the state language while Russian is also used officially. No CONTINENT_OF record: transcontinental (Europe/Asia).",
  }),
  ...countryExpansion2Facts({
    id: "uzbekistan", name: "Uzbekistan", aliases: ["Uzbekistan"],
    capital: "Tashkent", currency: "Som Uzbekistan", language: "Bahasa Uzbek",
    source: "https://www.britannica.com/summary/Uzbekistan",
  }),
  ...countryExpansion2Facts({
    id: "afghanistan", name: "Afghanistan", aliases: ["Afghanistan"],
    capital: "Kabul", currency: "Afghani",
    source: "https://www.britannica.com/summary/Afghanistan",
    notes: "Britannica quick facts: capital Kabul, monetary unit afghani. No OFFICIAL_LANGUAGE record: Pashto and Dari are both official.",
    confidence: 0.95,
  }),
  ...countryExpansion2Facts({
    id: "yaman", name: "Yaman", aliases: ["Yaman", "Yemen"],
    capital: "Sanaa", currency: "Rial Yaman", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Yemen",
    notes: "Britannica quick facts: capital Sanaa, official language Arabic, monetary unit Yemeni rial; the internationally recognised government has operated from Aden during the civil war, so re-verify before expiry.",
    confidence: 0.94,
  }),
  ...countryExpansion2Facts({
    id: "oman", name: "Oman", aliases: ["Oman"],
    capital: "Muscat", currency: "Rial Oman", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Oman",
  }),
  ...countryExpansion2Facts({
    id: "qatar", name: "Qatar", aliases: ["Qatar"],
    capital: "Doha", currency: "Riyal Qatar", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Qatar",
  }),
  ...countryExpansion2Facts({
    id: "kuwait", name: "Kuwait", aliases: ["Kuwait"],
    capital: "Kota Kuwait", currency: "Dinar Kuwait", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Kuwait",
  }),
  ...countryExpansion2Facts({
    id: "yordania", name: "Yordania", aliases: ["Yordania", "Jordan"],
    capital: "Amman", currency: "Dinar Yordania", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Jordan",
  }),
  ...countryExpansion2Facts({
    id: "lebanon", name: "Lebanon", aliases: ["Lebanon"],
    capital: "Beirut", currency: "Pound Lebanon", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Lebanon",
  }),
  ...countryExpansion2Facts({
    id: "tunisia", name: "Tunisia", aliases: ["Tunisia"],
    capital: "Tunis", currency: "Dinar Tunisia", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Tunisia",
  }),
  ...countryExpansion2Facts({
    id: "libya", name: "Libya", aliases: ["Libya"],
    capital: "Tripoli", currency: "Dinar Libya", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Libya",
  }),
  ...countryExpansion2Facts({
    id: "sudan", name: "Sudan", aliases: ["Sudan"],
    capital: "Khartoum", currency: "Pound Sudan",
    source: "https://www.britannica.com/summary/Sudan",
    notes: "Britannica quick facts: capital Khartoum, monetary unit Sudanese pound. No OFFICIAL_LANGUAGE record: Arabic and English both hold official status. Wartime seat of government has been Port Sudan, so re-verify before expiry.",
    confidence: 0.94,
  }),
  ...countryExpansion2Facts({
    id: "tanzania", name: "Tanzania", aliases: ["Tanzania"],
    capital: "Dodoma", currency: "Shilling Tanzania",
    source: "https://www.britannica.com/summary/Tanzania",
    notes: "Britannica quick facts: capital Dodoma (Dar es Salaam is the former capital and main commercial city), monetary unit Tanzanian shilling. No OFFICIAL_LANGUAGE record: no single de jure official language (Swahili is the national language).",
  }),
  ...countryExpansion2Facts({
    id: "uganda", name: "Uganda", aliases: ["Uganda"],
    capital: "Kampala", currency: "Shilling Uganda",
    source: "https://www.britannica.com/summary/Uganda",
    notes: "Britannica quick facts: capital Kampala, monetary unit Uganda shilling. No OFFICIAL_LANGUAGE record: English and Swahili are both official.",
  }),
  ...countryExpansion2Facts({
    id: "angola", name: "Angola", aliases: ["Angola"],
    capital: "Luanda", currency: "Kwanza Angola", language: "Bahasa Portugis",
    source: "https://www.britannica.com/summary/Angola",
  }),
  ...countryExpansion2Facts({
    id: "zambia", name: "Zambia", aliases: ["Zambia"],
    capital: "Lusaka", currency: "Kwacha Zambia", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Zambia",
  }),
  ...countryExpansion2Facts({
    id: "zimbabwe", name: "Zimbabwe", aliases: ["Zimbabwe"],
    capital: "Harare",
    source: "https://www.britannica.com/summary/Zimbabwe",
    notes: "Britannica quick facts: capital Harare. No CURRENCY record: the ZiG replaced the Zimbabwean dollar in 2024 and the currency is still in transition. No OFFICIAL_LANGUAGE record: 16 official languages.",
  }),
];

function continentFact(args: {
  id: string;
  name: string;
  aliases: string[];
  continent: string;
  source: string;
}): FactRecord {
  return {
    entityId: args.id,
    entityName: args.name,
    entityType: "COUNTRY",
    relation: "CONTINENT_OF",
    answer: args.continent,
    answerType: "CONTINENT",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    expiresAt: EXPIRES_AT,
    confidence: 0.98,
    temporalScope: "current",
    notes: "Encyclopaedia Britannica country summary: unambiguous continent placement; re-verify before expiry.",
  };
}

export const CONTINENT_FACTS: FactRecord[] = [
  // Countries already in the fact bank (COUNTRY_FACTS + COUNTRY_EXPANSION_FACTS).
  // Skipped: Mesir, Indonesia, Timor Leste, Turki, Rusia (transcontinental/ambiguous).
  continentFact({ id: "prancis", name: "Prancis", aliases: ["Prancis", "France"], continent: "Eropa", source: "https://www.britannica.com/summary/France" }),
  continentFact({ id: "jerman", name: "Jerman", aliases: ["Jerman", "Germany"], continent: "Eropa", source: "https://www.britannica.com/facts/Germany" }),
  continentFact({ id: "brasil", name: "Brasil", aliases: ["Brasil", "Brazil"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Brazil" }),
  continentFact({ id: "spanyol", name: "Spanyol", aliases: ["Spanyol", "Spain"], continent: "Eropa", source: "https://www.britannica.com/summary/Spain" }),
  continentFact({ id: "korea-selatan", name: "Korea Selatan", aliases: ["Korea Selatan", "South Korea", "Republik Korea"], continent: "Asia", source: "https://www.britannica.com/summary/South-Korea" }),
  continentFact({ id: "thailand", name: "Thailand", aliases: ["Thailand"], continent: "Asia", source: "https://www.britannica.com/place/Thailand" }),
  continentFact({ id: "vietnam", name: "Vietnam", aliases: ["Vietnam", "Viet Nam"], continent: "Asia", source: "https://www.britannica.com/summary/Vietnam" }),
  continentFact({ id: "malaysia", name: "Malaysia", aliases: ["Malaysia"], continent: "Asia", source: "https://www.britannica.com/summary/Malaysia" }),
  continentFact({ id: "singapura", name: "Singapura", aliases: ["Singapura", "Singapore"], continent: "Asia", source: "https://www.britannica.com/summary/Singapore" }),
  continentFact({ id: "filipina", name: "Filipina", aliases: ["Filipina", "Philippines", "Pilipinas"], continent: "Asia", source: "https://www.britannica.com/summary/Philippines" }),
  continentFact({ id: "brunei-darussalam", name: "Brunei Darussalam", aliases: ["Brunei Darussalam", "Brunei"], continent: "Asia", source: "https://www.britannica.com/summary/Brunei" }),
  continentFact({ id: "laos", name: "Laos", aliases: ["Laos"], continent: "Asia", source: "https://www.britannica.com/summary/Laos" }),
  continentFact({ id: "kamboja", name: "Kamboja", aliases: ["Kamboja", "Cambodia", "Kampuchea"], continent: "Asia", source: "https://www.britannica.com/summary/Cambodia" }),
  continentFact({ id: "myanmar", name: "Myanmar", aliases: ["Myanmar", "Burma"], continent: "Asia", source: "https://www.britannica.com/summary/Myanmar" }),
  continentFact({ id: "jepang", name: "Jepang", aliases: ["Jepang", "Japan"], continent: "Asia", source: "https://www.britannica.com/summary/Japan" }),
  continentFact({ id: "tiongkok", name: "Tiongkok", aliases: ["Tiongkok", "China", "Cina", "Republik Rakyat Tiongkok"], continent: "Asia", source: "https://www.britannica.com/summary/China" }),
  continentFact({ id: "india", name: "India", aliases: ["India"], continent: "Asia", source: "https://www.britannica.com/summary/India" }),
  continentFact({ id: "arab-saudi", name: "Arab Saudi", aliases: ["Arab Saudi", "Saudi Arabia"], continent: "Asia", source: "https://www.britannica.com/summary/Saudi-Arabia" }),
  continentFact({ id: "britania-raya", name: "Britania Raya", aliases: ["Britania Raya", "Inggris", "United Kingdom", "UK"], continent: "Eropa", source: "https://www.britannica.com/summary/United-Kingdom" }),
  continentFact({ id: "italia", name: "Italia", aliases: ["Italia", "Italy"], continent: "Eropa", source: "https://www.britannica.com/summary/Italy" }),
  continentFact({ id: "belanda", name: "Belanda", aliases: ["Belanda", "Netherlands", "Holland"], continent: "Eropa", source: "https://www.britannica.com/summary/Netherlands" }),
  continentFact({ id: "kroasia", name: "Kroasia", aliases: ["Kroasia", "Croatia"], continent: "Eropa", source: "https://www.britannica.com/place/Croatia" }),
  continentFact({ id: "amerika-serikat", name: "Amerika Serikat", aliases: ["Amerika Serikat", "United States", "USA", "AS"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/United-States" }),
  continentFact({ id: "kanada", name: "Kanada", aliases: ["Kanada", "Canada"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Canada" }),
  continentFact({ id: "meksiko", name: "Meksiko", aliases: ["Meksiko", "Mexico"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Mexico" }),
  continentFact({ id: "argentina", name: "Argentina", aliases: ["Argentina"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Argentina" }),
  continentFact({ id: "afrika-selatan", name: "Afrika Selatan", aliases: ["Afrika Selatan", "South Africa"], continent: "Afrika", source: "https://www.britannica.com/facts/South-Africa" }),
  continentFact({ id: "nigeria", name: "Nigeria", aliases: ["Nigeria"], continent: "Afrika", source: "https://www.britannica.com/summary/Nigeria" }),
  continentFact({ id: "australia", name: "Australia", aliases: ["Australia"], continent: "Oseania", source: "https://www.britannica.com/summary/Australia" }),
  continentFact({ id: "selandia-baru", name: "Selandia Baru", aliases: ["Selandia Baru", "New Zealand"], continent: "Oseania", source: "https://www.britannica.com/summary/New-Zealand" }),
  // New countries from COUNTRY_EXPANSION2_FACTS above. Skipped: Kazakhstan (Europe/Asia).
  continentFact({ id: "korea-utara", name: "Korea Utara", aliases: ["Korea Utara", "North Korea", "Republik Demokratik Rakyat Korea"], continent: "Asia", source: "https://www.britannica.com/summary/North-Korea" }),
  continentFact({ id: "pakistan", name: "Pakistan", aliases: ["Pakistan"], continent: "Asia", source: "https://www.britannica.com/summary/Pakistan" }),
  continentFact({ id: "bangladesh", name: "Bangladesh", aliases: ["Bangladesh"], continent: "Asia", source: "https://www.britannica.com/summary/Bangladesh" }),
  continentFact({ id: "nepal", name: "Nepal", aliases: ["Nepal"], continent: "Asia", source: "https://www.britannica.com/summary/Nepal" }),
  continentFact({ id: "iran", name: "Iran", aliases: ["Iran"], continent: "Asia", source: "https://www.britannica.com/summary/Iran" }),
  continentFact({ id: "irak", name: "Irak", aliases: ["Irak", "Iraq"], continent: "Asia", source: "https://www.britannica.com/summary/Iraq" }),
  continentFact({ id: "yunani", name: "Yunani", aliases: ["Yunani", "Greece"], continent: "Eropa", source: "https://www.britannica.com/summary/Greece" }),
  continentFact({ id: "portugal", name: "Portugal", aliases: ["Portugal"], continent: "Eropa", source: "https://www.britannica.com/summary/Portugal" }),
  continentFact({ id: "swedia", name: "Swedia", aliases: ["Swedia", "Sweden"], continent: "Eropa", source: "https://www.britannica.com/summary/Sweden" }),
  continentFact({ id: "norwegia", name: "Norwegia", aliases: ["Norwegia", "Norway"], continent: "Eropa", source: "https://www.britannica.com/summary/Norway" }),
  continentFact({ id: "denmark", name: "Denmark", aliases: ["Denmark"], continent: "Eropa", source: "https://www.britannica.com/summary/Denmark" }),
  continentFact({ id: "finlandia", name: "Finlandia", aliases: ["Finlandia", "Finland"], continent: "Eropa", source: "https://www.britannica.com/summary/Finland" }),
  continentFact({ id: "polandia", name: "Polandia", aliases: ["Polandia", "Poland"], continent: "Eropa", source: "https://www.britannica.com/summary/Poland" }),
  continentFact({ id: "ceko", name: "Ceko", aliases: ["Ceko", "Republik Ceko", "Czechia", "Czech Republic"], continent: "Eropa", source: "https://www.britannica.com/summary/Czech-Republic" }),
  continentFact({ id: "hongaria", name: "Hongaria", aliases: ["Hongaria", "Hungaria", "Hungary"], continent: "Eropa", source: "https://www.britannica.com/summary/Hungary" }),
  continentFact({ id: "austria", name: "Austria", aliases: ["Austria"], continent: "Eropa", source: "https://www.britannica.com/summary/Austria" }),
  continentFact({ id: "belgia", name: "Belgia", aliases: ["Belgia", "Belgium"], continent: "Eropa", source: "https://www.britannica.com/summary/Belgium" }),
  continentFact({ id: "irlandia", name: "Irlandia", aliases: ["Irlandia", "Ireland"], continent: "Eropa", source: "https://www.britannica.com/summary/Ireland" }),
  continentFact({ id: "islandia", name: "Islandia", aliases: ["Islandia", "Iceland"], continent: "Eropa", source: "https://www.britannica.com/summary/Iceland" }),
  continentFact({ id: "ukraina", name: "Ukraina", aliases: ["Ukraina", "Ukraine"], continent: "Eropa", source: "https://www.britannica.com/summary/Ukraine" }),
  continentFact({ id: "rumania", name: "Rumania", aliases: ["Rumania", "Romania"], continent: "Eropa", source: "https://www.britannica.com/summary/Romania" }),
  continentFact({ id: "serbia", name: "Serbia", aliases: ["Serbia"], continent: "Eropa", source: "https://www.britannica.com/summary/Serbia" }),
  continentFact({ id: "maroko", name: "Maroko", aliases: ["Maroko", "Morocco"], continent: "Afrika", source: "https://www.britannica.com/summary/Morocco" }),
  continentFact({ id: "aljazair", name: "Aljazair", aliases: ["Aljazair", "Algeria"], continent: "Afrika", source: "https://www.britannica.com/summary/Algeria" }),
  continentFact({ id: "kenya", name: "Kenya", aliases: ["Kenya"], continent: "Afrika", source: "https://www.britannica.com/summary/Kenya" }),
  continentFact({ id: "ghana", name: "Ghana", aliases: ["Ghana"], continent: "Afrika", source: "https://www.britannica.com/summary/Ghana" }),
  continentFact({ id: "etiopia", name: "Etiopia", aliases: ["Etiopia", "Ethiopia"], continent: "Afrika", source: "https://www.britannica.com/summary/Ethiopia" }),
  continentFact({ id: "peru", name: "Peru", aliases: ["Peru"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Peru" }),
  continentFact({ id: "chili", name: "Chili", aliases: ["Chili", "Chile"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Chile" }),
  continentFact({ id: "kolombia", name: "Kolombia", aliases: ["Kolombia", "Colombia"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Colombia" }),
  continentFact({ id: "venezuela", name: "Venezuela", aliases: ["Venezuela"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Venezuela" }),
  continentFact({ id: "kuba", name: "Kuba", aliases: ["Kuba", "Cuba"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Cuba" }),
  continentFact({ id: "panama", name: "Panama", aliases: ["Panama"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Panama" }),
  continentFact({ id: "guatemala", name: "Guatemala", aliases: ["Guatemala"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Guatemala" }),
  continentFact({ id: "ekuador", name: "Ekuador", aliases: ["Ekuador", "Ecuador"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Ecuador" }),
  continentFact({ id: "paraguay", name: "Paraguay", aliases: ["Paraguay"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Paraguay" }),
  continentFact({ id: "uruguay", name: "Uruguay", aliases: ["Uruguay"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Uruguay" }),
  continentFact({ id: "mongolia", name: "Mongolia", aliases: ["Mongolia"], continent: "Asia", source: "https://www.britannica.com/summary/Mongolia" }),
  continentFact({ id: "uzbekistan", name: "Uzbekistan", aliases: ["Uzbekistan"], continent: "Asia", source: "https://www.britannica.com/summary/Uzbekistan" }),
  continentFact({ id: "afghanistan", name: "Afghanistan", aliases: ["Afghanistan"], continent: "Asia", source: "https://www.britannica.com/summary/Afghanistan" }),
  continentFact({ id: "yaman", name: "Yaman", aliases: ["Yaman", "Yemen"], continent: "Asia", source: "https://www.britannica.com/summary/Yemen" }),
  continentFact({ id: "oman", name: "Oman", aliases: ["Oman"], continent: "Asia", source: "https://www.britannica.com/summary/Oman" }),
  continentFact({ id: "qatar", name: "Qatar", aliases: ["Qatar"], continent: "Asia", source: "https://www.britannica.com/summary/Qatar" }),
  continentFact({ id: "kuwait", name: "Kuwait", aliases: ["Kuwait"], continent: "Asia", source: "https://www.britannica.com/summary/Kuwait" }),
  continentFact({ id: "yordania", name: "Yordania", aliases: ["Yordania", "Jordan"], continent: "Asia", source: "https://www.britannica.com/summary/Jordan" }),
  continentFact({ id: "lebanon", name: "Lebanon", aliases: ["Lebanon"], continent: "Asia", source: "https://www.britannica.com/summary/Lebanon" }),
  continentFact({ id: "tunisia", name: "Tunisia", aliases: ["Tunisia"], continent: "Afrika", source: "https://www.britannica.com/summary/Tunisia" }),
  continentFact({ id: "libya", name: "Libya", aliases: ["Libya"], continent: "Afrika", source: "https://www.britannica.com/summary/Libya" }),
  continentFact({ id: "sudan", name: "Sudan", aliases: ["Sudan"], continent: "Afrika", source: "https://www.britannica.com/summary/Sudan" }),
  continentFact({ id: "tanzania", name: "Tanzania", aliases: ["Tanzania"], continent: "Afrika", source: "https://www.britannica.com/summary/Tanzania" }),
  continentFact({ id: "uganda", name: "Uganda", aliases: ["Uganda"], continent: "Afrika", source: "https://www.britannica.com/summary/Uganda" }),
  continentFact({ id: "angola", name: "Angola", aliases: ["Angola"], continent: "Afrika", source: "https://www.britannica.com/summary/Angola" }),
  continentFact({ id: "zambia", name: "Zambia", aliases: ["Zambia"], continent: "Afrika", source: "https://www.britannica.com/summary/Zambia" }),
  continentFact({ id: "zimbabwe", name: "Zimbabwe", aliases: ["Zimbabwe"], continent: "Afrika", source: "https://www.britannica.com/summary/Zimbabwe" }),
];
