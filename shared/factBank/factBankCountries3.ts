/**
 * Fact bank batch 5 (v1.4.31): remaining clear countries
 * (CAPITAL / CURRENCY / OFFICIAL_LANGUAGE) plus CONTINENT_OF for these
 * new countries only.
 *
 * Countries: Britannica summary quick facts, same URL pattern as
 * COUNTRY_FACTS / COUNTRY_EXPANSION_FACTS / COUNTRY_EXPANSION2_FACTS.
 * OFFICIAL_LANGUAGE is only stored when one de jure official language
 * answers the question unambiguously; multi-official states (Luxembourg,
 * Malta, Cyprus, Bosnia and Herzegovina, North Macedonia, Belarus,
 * Kyrgyzstan, Cameroon, Madagascar, Chad, Somalia, Rwanda, Haiti,
 * Seychelles, Fiji, Papua New Guinea, Samoa, Tonga, Vanuatu), states
 * with no de jure official language (Eritrea, Malawi, Mauritius,
 * Bahamas), and states whose official-language status changed recently
 * (Mali, Burkina Faso, Niger) deliberately get no language record.
 * Somalia gets no CURRENCY record (official shilling, dollarized in
 * practice). Omitted entirely: Sri Lanka (dual capital Sri
 * Jayawardenepura Kotte / Colombo) and Burundi (political capital moved
 * to Gitega, Bujumbura still the economic capital). Brunei was already
 * in the fact bank. Pantai Gading and Benin store the official capital
 * with the de facto seat noted. All records are current-scope with an
 * expiry so they must be re-verified.
 *
 * CONTINENT_OF: only unambiguous placements; Siprus gets no record
 * (geographically Asia, politically Europe). Central America and the
 * Caribbean count as Amerika Utara, matching CONTINENT_FACTS.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";
const EXPIRES_AT = "2027-12-24";

function countryExpansion3Facts(args: {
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

export const COUNTRY_EXPANSION3_FACTS: FactRecord[] = [
  ...countryExpansion3Facts({
    id: "luksemburg", name: "Luksemburg", aliases: ["Luksemburg", "Luxembourg"],
    capital: "Luksemburg", currency: "Euro",
    source: "https://www.britannica.com/summary/Luxembourg",
    notes: "Britannica quick facts: capital Luxembourg, monetary unit euro. No OFFICIAL_LANGUAGE record: Luxembourgish, French, and German are all official.",
  }),
  ...countryExpansion3Facts({
    id: "malta", name: "Malta", aliases: ["Malta"],
    capital: "Valletta", currency: "Euro",
    source: "https://www.britannica.com/summary/Malta",
    notes: "Britannica quick facts: capital Valletta, monetary unit euro. No OFFICIAL_LANGUAGE record: Maltese and English are both official.",
  }),
  ...countryExpansion3Facts({
    id: "siprus", name: "Siprus", aliases: ["Siprus", "Cyprus"],
    capital: "Nikosia", currency: "Euro",
    source: "https://www.britannica.com/summary/Cyprus",
    notes: "Britannica quick facts: capital Nicosia, monetary unit euro. No OFFICIAL_LANGUAGE record: Greek and Turkish are both official. No CONTINENT_OF record: geographically Asia, politically Europe.",
  }),
  ...countryExpansion3Facts({
    id: "estonia", name: "Estonia", aliases: ["Estonia"],
    capital: "Tallinn", currency: "Euro", language: "Bahasa Estonia",
    source: "https://www.britannica.com/summary/Estonia",
  }),
  ...countryExpansion3Facts({
    id: "latvia", name: "Latvia", aliases: ["Latvia"],
    capital: "Riga", currency: "Euro", language: "Bahasa Latvia",
    source: "https://www.britannica.com/summary/Latvia",
  }),
  ...countryExpansion3Facts({
    id: "lituania", name: "Lituania", aliases: ["Lituania", "Lithuania"],
    capital: "Vilnius", currency: "Euro", language: "Bahasa Lituania",
    source: "https://www.britannica.com/summary/Lithuania",
  }),
  ...countryExpansion3Facts({
    id: "slovenia", name: "Slovenia", aliases: ["Slovenia"],
    capital: "Ljubljana", currency: "Euro", language: "Bahasa Slovenia",
    source: "https://www.britannica.com/summary/Slovenia",
  }),
  ...countryExpansion3Facts({
    id: "slowakia", name: "Slowakia", aliases: ["Slowakia", "Slovakia"],
    capital: "Bratislava", currency: "Euro", language: "Bahasa Slowakia",
    source: "https://www.britannica.com/summary/Slovakia",
  }),
  ...countryExpansion3Facts({
    id: "bosnia-dan-herzegovina", name: "Bosnia dan Herzegovina", aliases: ["Bosnia dan Herzegovina", "Bosnia-Herzegovina", "Bosnia and Herzegovina"],
    capital: "Sarajevo", currency: "Mark Bosnia dan Herzegovina",
    source: "https://www.britannica.com/summary/Bosnia-and-Herzegovina",
    notes: "Britannica quick facts: capital Sarajevo, monetary unit convertible mark. No OFFICIAL_LANGUAGE record: Bosnian, Croatian, and Serbian usage is constitutionally ambiguous.",
  }),
  ...countryExpansion3Facts({
    id: "montenegro", name: "Montenegro", aliases: ["Montenegro"],
    capital: "Podgorica", currency: "Euro", language: "Bahasa Montenegro",
    source: "https://www.britannica.com/summary/Montenegro",
  }),
  ...countryExpansion3Facts({
    id: "makedonia-utara", name: "Makedonia Utara", aliases: ["Makedonia Utara", "North Macedonia"],
    capital: "Skopje", currency: "Denar Makedonia Utara",
    source: "https://www.britannica.com/summary/North-Macedonia",
    notes: "Britannica quick facts: capital Skopje, monetary unit Macedonian denar. No OFFICIAL_LANGUAGE record: Macedonian and Albanian are both official nationwide.",
  }),
  ...countryExpansion3Facts({
    id: "albania", name: "Albania", aliases: ["Albania"],
    capital: "Tirana", currency: "Lek Albania", language: "Bahasa Albania",
    source: "https://www.britannica.com/summary/Albania",
  }),
  ...countryExpansion3Facts({
    id: "moldova", name: "Moldova", aliases: ["Moldova"],
    capital: "Chișinău", currency: "Leu Moldova", language: "Bahasa Rumania",
    source: "https://www.britannica.com/summary/Moldova",
    notes: "Britannica quick facts: capital Chisinau, monetary unit Moldovan leu, official language Romanian (confirmed by law in 2023).",
  }),
  ...countryExpansion3Facts({
    id: "belarus", name: "Belarus", aliases: ["Belarus", "Belorusia"],
    capital: "Minsk", currency: "Rubel Belarus",
    source: "https://www.britannica.com/summary/Belarus",
    notes: "Britannica quick facts: capital Minsk, monetary unit Belarusian ruble. No OFFICIAL_LANGUAGE record: Belarusian and Russian are both official.",
  }),
  ...countryExpansion3Facts({
    id: "georgia", name: "Georgia", aliases: ["Georgia"],
    capital: "Tbilisi", currency: "Lari Georgia", language: "Bahasa Georgia",
    source: "https://www.britannica.com/summary/Georgia",
  }),
  ...countryExpansion3Facts({
    id: "armenia", name: "Armenia", aliases: ["Armenia"],
    capital: "Yerevan", currency: "Dram Armenia", language: "Bahasa Armenia",
    source: "https://www.britannica.com/summary/Armenia",
  }),
  ...countryExpansion3Facts({
    id: "azerbaijan", name: "Azerbaijan", aliases: ["Azerbaijan"],
    capital: "Baku", currency: "Manat Azerbaijan", language: "Bahasa Azerbaijan",
    source: "https://www.britannica.com/summary/Azerbaijan",
  }),
  ...countryExpansion3Facts({
    id: "bhutan", name: "Bhutan", aliases: ["Bhutan"],
    capital: "Thimphu", currency: "Ngultrum Bhutan", language: "Bahasa Dzongkha",
    source: "https://www.britannica.com/summary/Bhutan",
  }),
  ...countryExpansion3Facts({
    id: "maladewa", name: "Maladewa", aliases: ["Maladewa", "Maldives"],
    capital: "Malé", currency: "Rufiyaa Maladewa", language: "Bahasa Dhivehi",
    source: "https://www.britannica.com/summary/Maldives",
  }),
  ...countryExpansion3Facts({
    id: "kirgizstan", name: "Kirgizstan", aliases: ["Kirgizstan", "Kyrgyzstan"],
    capital: "Bishkek", currency: "Som Kirgizstan",
    source: "https://www.britannica.com/summary/Kyrgyzstan",
    notes: "Britannica quick facts: capital Bishkek, monetary unit Kyrgyz som. No OFFICIAL_LANGUAGE record: Kyrgyz and Russian are both official.",
  }),
  ...countryExpansion3Facts({
    id: "tajikistan", name: "Tajikistan", aliases: ["Tajikistan"],
    capital: "Dushanbe", currency: "Somoni Tajikistan", language: "Bahasa Tajik",
    source: "https://www.britannica.com/summary/Tajikistan",
  }),
  ...countryExpansion3Facts({
    id: "turkmenistan", name: "Turkmenistan", aliases: ["Turkmenistan"],
    capital: "Ashgabat", currency: "Manat Turkmenistan", language: "Bahasa Turkmen",
    source: "https://www.britannica.com/summary/Turkmenistan",
  }),
  ...countryExpansion3Facts({
    id: "bahrain", name: "Bahrain", aliases: ["Bahrain"],
    capital: "Manama", currency: "Dinar Bahrain", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/Bahrain",
  }),
  ...countryExpansion3Facts({
    id: "uni-emirat-arab", name: "Uni Emirat Arab", aliases: ["Uni Emirat Arab", "United Arab Emirates", "UEA", "UAE"],
    capital: "Abu Dhabi", currency: "Dirham Uni Emirat Arab", language: "Bahasa Arab",
    source: "https://www.britannica.com/summary/United-Arab-Emirates",
  }),
  ...countryExpansion3Facts({
    id: "senegal", name: "Senegal", aliases: ["Senegal"],
    capital: "Dakar", currency: "Franc CFA Afrika Barat", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Senegal",
  }),
  ...countryExpansion3Facts({
    id: "kamerun", name: "Kamerun", aliases: ["Kamerun", "Cameroon"],
    capital: "Yaoundé", currency: "Franc CFA Afrika Tengah",
    source: "https://www.britannica.com/summary/Cameroon",
    notes: "Britannica quick facts: capital Yaounde, monetary unit CFA franc. No OFFICIAL_LANGUAGE record: French and English are both official.",
  }),
  ...countryExpansion3Facts({
    id: "pantai-gading", name: "Pantai Gading", aliases: ["Pantai Gading", "Côte d'Ivoire", "Ivory Coast"],
    capital: "Yamoussoukro", currency: "Franc CFA Afrika Barat", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Cote-dIvoire",
    notes: "Britannica quick facts: official capital Yamoussoukro, monetary unit CFA franc, official language French. Abidjan is the de facto seat of government and largest city, not the official capital.",
  }),
  ...countryExpansion3Facts({
    id: "mozambik", name: "Mozambik", aliases: ["Mozambik", "Mozambique"],
    capital: "Maputo", currency: "Metical Mozambik", language: "Bahasa Portugis",
    source: "https://www.britannica.com/summary/Mozambique",
  }),
  ...countryExpansion3Facts({
    id: "madagaskar", name: "Madagaskar", aliases: ["Madagaskar", "Madagascar"],
    capital: "Antananarivo", currency: "Ariary Madagaskar",
    source: "https://www.britannica.com/summary/Madagascar",
    notes: "Britannica quick facts: capital Antananarivo, monetary unit Malagasy ariary. No OFFICIAL_LANGUAGE record: Malagasy and French are both official.",
  }),
  ...countryExpansion3Facts({
    id: "botswana", name: "Botswana", aliases: ["Botswana"],
    capital: "Gaborone", currency: "Pula Botswana", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Botswana",
  }),
  ...countryExpansion3Facts({
    id: "namibia", name: "Namibia", aliases: ["Namibia"],
    capital: "Windhoek", currency: "Dolar Namibia", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Namibia",
  }),
  ...countryExpansion3Facts({
    id: "gabon", name: "Gabon", aliases: ["Gabon"],
    capital: "Libreville", currency: "Franc CFA Afrika Tengah", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Gabon",
  }),
  ...countryExpansion3Facts({
    id: "republik-kongo", name: "Republik Kongo", aliases: ["Republik Kongo", "Kongo-Brazzaville", "Republic of the Congo"],
    capital: "Brazzaville", currency: "Franc CFA Afrika Tengah", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Republic-of-the-Congo",
    notes: "Britannica quick facts: capital Brazzaville, monetary unit CFA franc, official language French. Distinct from the Democratic Republic of the Congo (Kinshasa).",
  }),
  ...countryExpansion3Facts({
    id: "republik-demokratik-kongo", name: "Republik Demokratik Kongo", aliases: ["Republik Demokratik Kongo", "RD Kongo", "Kongo-Kinshasa", "Democratic Republic of the Congo"],
    capital: "Kinshasa", currency: "Franc Kongo", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Democratic-Republic-of-the-Congo",
    notes: "Britannica quick facts: capital Kinshasa, monetary unit Congolese franc, official language French. Distinct from the Republic of the Congo (Brazzaville).",
  }),
  ...countryExpansion3Facts({
    id: "mali", name: "Mali", aliases: ["Mali"],
    capital: "Bamako", currency: "Franc CFA Afrika Barat",
    source: "https://www.britannica.com/summary/Mali",
    notes: "Britannica quick facts: capital Bamako, monetary unit CFA franc. No OFFICIAL_LANGUAGE record: the 2023 constitution elevated national languages and French is no longer the single official language.",
  }),
  ...countryExpansion3Facts({
    id: "burkina-faso", name: "Burkina Faso", aliases: ["Burkina Faso"],
    capital: "Ouagadougou", currency: "Franc CFA Afrika Barat",
    source: "https://www.britannica.com/summary/Burkina-Faso",
    notes: "Britannica quick facts: capital Ouagadougou, monetary unit CFA franc. No OFFICIAL_LANGUAGE record: French was downgraded from official status in 2024 in favour of national languages.",
  }),
  ...countryExpansion3Facts({
    id: "niger", name: "Niger", aliases: ["Niger"],
    capital: "Niamey", currency: "Franc CFA Afrika Barat",
    source: "https://www.britannica.com/summary/Niger",
    notes: "Britannica quick facts: capital Niamey, monetary unit CFA franc. No OFFICIAL_LANGUAGE record: Hausa was made the national language and French a working language in 2025.",
  }),
  ...countryExpansion3Facts({
    id: "chad", name: "Chad", aliases: ["Chad"],
    capital: "N'Djamena", currency: "Franc CFA Afrika Tengah",
    source: "https://www.britannica.com/summary/Chad",
    notes: "Britannica quick facts: capital N'Djamena, monetary unit CFA franc. No OFFICIAL_LANGUAGE record: French and Arabic are both official.",
  }),
  ...countryExpansion3Facts({
    id: "somalia", name: "Somalia", aliases: ["Somalia"],
    capital: "Mogadishu",
    source: "https://www.britannica.com/summary/Somalia",
    notes: "Britannica quick facts: capital Mogadishu. No CURRENCY record: the Somali shilling is official but the economy is heavily dollarized in practice. No OFFICIAL_LANGUAGE record: Somali and Arabic are both official.",
  }),
  ...countryExpansion3Facts({
    id: "eritrea", name: "Eritrea", aliases: ["Eritrea"],
    capital: "Asmara", currency: "Nakfa Eritrea",
    source: "https://www.britannica.com/summary/Eritrea",
    notes: "Britannica quick facts: capital Asmara, monetary unit nakfa. No OFFICIAL_LANGUAGE record: Eritrea has no de jure official language.",
  }),
  ...countryExpansion3Facts({
    id: "sierra-leone", name: "Sierra Leone", aliases: ["Sierra Leone"],
    capital: "Freetown", currency: "Leone Sierra Leone", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Sierra-Leone",
  }),
  ...countryExpansion3Facts({
    id: "liberia", name: "Liberia", aliases: ["Liberia"],
    capital: "Monrovia", currency: "Dolar Liberia", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Liberia",
  }),
  ...countryExpansion3Facts({
    id: "togo", name: "Togo", aliases: ["Togo"],
    capital: "Lomé", currency: "Franc CFA Afrika Barat", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Togo",
  }),
  ...countryExpansion3Facts({
    id: "benin", name: "Benin", aliases: ["Benin"],
    capital: "Porto-Novo", currency: "Franc CFA Afrika Barat", language: "Bahasa Prancis",
    source: "https://www.britannica.com/summary/Benin",
    notes: "Britannica quick facts: official capital Porto-Novo, monetary unit CFA franc, official language French. Cotonou is the de facto seat of government and largest city.",
  }),
  ...countryExpansion3Facts({
    id: "rwanda", name: "Rwanda", aliases: ["Rwanda"],
    capital: "Kigali", currency: "Franc Rwanda",
    source: "https://www.britannica.com/summary/Rwanda",
    notes: "Britannica quick facts: capital Kigali, monetary unit Rwandan franc. No OFFICIAL_LANGUAGE record: Kinyarwanda, English, French, and Swahili are all official.",
  }),
  ...countryExpansion3Facts({
    id: "malawi", name: "Malawi", aliases: ["Malawi"],
    capital: "Lilongwe", currency: "Kwacha Malawi",
    source: "https://www.britannica.com/summary/Malawi",
    notes: "Britannica quick facts: capital Lilongwe, monetary unit Malawian kwacha. No OFFICIAL_LANGUAGE record: English is official in practice but Malawi has no single de jure official language.",
  }),
  ...countryExpansion3Facts({
    id: "mauritius", name: "Mauritius", aliases: ["Mauritius"],
    capital: "Port Louis", currency: "Rupee Mauritius",
    source: "https://www.britannica.com/summary/Mauritius",
    notes: "Britannica quick facts: capital Port Louis, monetary unit Mauritian rupee. No OFFICIAL_LANGUAGE record: Mauritius has no de jure official language.",
  }),
  ...countryExpansion3Facts({
    id: "seychelles", name: "Seychelles", aliases: ["Seychelles"],
    capital: "Victoria", currency: "Rupee Seychelles",
    source: "https://www.britannica.com/summary/Seychelles",
    notes: "Britannica quick facts: capital Victoria, monetary unit Seychellois rupee. No OFFICIAL_LANGUAGE record: Seychellois Creole, English, and French are all official.",
  }),
  ...countryExpansion3Facts({
    id: "honduras", name: "Honduras", aliases: ["Honduras"],
    capital: "Tegucigalpa", currency: "Lempira Honduras", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Honduras",
  }),
  ...countryExpansion3Facts({
    id: "nikaragua", name: "Nikaragua", aliases: ["Nikaragua", "Nicaragua"],
    capital: "Managua", currency: "Córdoba Nikaragua", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Nicaragua",
  }),
  ...countryExpansion3Facts({
    id: "kosta-rika", name: "Kosta Rika", aliases: ["Kosta Rika", "Costa Rica"],
    capital: "San José", currency: "Colón Kosta Rika", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Costa-Rica",
  }),
  ...countryExpansion3Facts({
    id: "el-salvador", name: "El Salvador", aliases: ["El Salvador"],
    capital: "San Salvador", currency: "Dolar Amerika Serikat", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/El-Salvador",
    notes: "Britannica quick facts: capital San Salvador, official language Spanish. Currency is the United States dollar; Bitcoin legal-tender status was removed in 2025.",
  }),
  ...countryExpansion3Facts({
    id: "republik-dominika", name: "Republik Dominika", aliases: ["Republik Dominika", "Dominican Republic"],
    capital: "Santo Domingo", currency: "Peso Dominika", language: "Bahasa Spanyol",
    source: "https://www.britannica.com/summary/Dominican-Republic",
  }),
  ...countryExpansion3Facts({
    id: "haiti", name: "Haiti", aliases: ["Haiti"],
    capital: "Port-au-Prince", currency: "Gourde Haiti",
    source: "https://www.britannica.com/summary/Haiti",
    notes: "Britannica quick facts: capital Port-au-Prince, monetary unit gourde. No OFFICIAL_LANGUAGE record: French and Haitian Creole are both official.",
  }),
  ...countryExpansion3Facts({
    id: "jamaika", name: "Jamaika", aliases: ["Jamaika", "Jamaica"],
    capital: "Kingston", currency: "Dolar Jamaika", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Jamaica",
  }),
  ...countryExpansion3Facts({
    id: "trinidad-dan-tobago", name: "Trinidad dan Tobago", aliases: ["Trinidad dan Tobago", "Trinidad and Tobago"],
    capital: "Port of Spain", currency: "Dolar Trinidad dan Tobago", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Trinidad-and-Tobago",
  }),
  ...countryExpansion3Facts({
    id: "guyana", name: "Guyana", aliases: ["Guyana"],
    capital: "Georgetown", currency: "Dolar Guyana", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Guyana",
  }),
  ...countryExpansion3Facts({
    id: "suriname", name: "Suriname", aliases: ["Suriname"],
    capital: "Paramaribo", currency: "Dolar Suriname", language: "Bahasa Belanda",
    source: "https://www.britannica.com/summary/Suriname",
  }),
  ...countryExpansion3Facts({
    id: "bahama", name: "Bahama", aliases: ["Bahama", "The Bahamas", "Bahamas"],
    capital: "Nassau", currency: "Dolar Bahama",
    source: "https://www.britannica.com/summary/The-Bahamas",
    notes: "Britannica quick facts: capital Nassau, monetary unit Bahamian dollar. No OFFICIAL_LANGUAGE record: English is de facto, with no de jure official language.",
  }),
  ...countryExpansion3Facts({
    id: "barbados", name: "Barbados", aliases: ["Barbados"],
    capital: "Bridgetown", currency: "Dolar Barbados", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Barbados",
  }),
  ...countryExpansion3Facts({
    id: "fiji", name: "Fiji", aliases: ["Fiji"],
    capital: "Suva", currency: "Dolar Fiji",
    source: "https://www.britannica.com/summary/Fiji",
    notes: "Britannica quick facts: capital Suva, monetary unit Fiji dollar. No OFFICIAL_LANGUAGE record: Fijian, English, and Fiji Hindi are all official.",
  }),
  ...countryExpansion3Facts({
    id: "papua-nugini", name: "Papua Nugini", aliases: ["Papua Nugini", "Papua New Guinea"],
    capital: "Port Moresby", currency: "Kina Papua Nugini",
    source: "https://www.britannica.com/summary/Papua-New-Guinea",
    notes: "Britannica quick facts: capital Port Moresby, monetary unit kina. No OFFICIAL_LANGUAGE record: Tok Pisin, English, Hiri Motu, and Papua New Guinean Sign Language are official.",
  }),
  ...countryExpansion3Facts({
    id: "samoa", name: "Samoa", aliases: ["Samoa"],
    capital: "Apia", currency: "Tala Samoa",
    source: "https://www.britannica.com/summary/Samoa",
    notes: "Britannica quick facts: capital Apia, monetary unit tala. No OFFICIAL_LANGUAGE record: Samoan and English are both official.",
  }),
  ...countryExpansion3Facts({
    id: "tonga", name: "Tonga", aliases: ["Tonga"],
    capital: "Nuku'alofa", currency: "Pa'anga Tonga",
    source: "https://www.britannica.com/summary/Tonga",
    notes: "Britannica quick facts: capital Nuku'alofa, monetary unit pa'anga. No OFFICIAL_LANGUAGE record: Tongan and English are both official.",
  }),
  ...countryExpansion3Facts({
    id: "vanuatu", name: "Vanuatu", aliases: ["Vanuatu"],
    capital: "Port Vila", currency: "Vatu Vanuatu",
    source: "https://www.britannica.com/summary/Vanuatu",
    notes: "Britannica quick facts: capital Port Vila, monetary unit vatu. No OFFICIAL_LANGUAGE record: Bislama, English, and French are all official.",
  }),
  ...countryExpansion3Facts({
    id: "kepulauan-solomon", name: "Kepulauan Solomon", aliases: ["Kepulauan Solomon", "Solomon Islands"],
    capital: "Honiara", currency: "Dolar Kepulauan Solomon", language: "Bahasa Inggris",
    source: "https://www.britannica.com/summary/Solomon-Islands",
  }),
];

function continent2Fact(args: {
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

export const CONTINENT2_FACTS: FactRecord[] = [
  // New countries from COUNTRY_EXPANSION3_FACTS above. Skipped: Siprus.
  continent2Fact({ id: "luksemburg", name: "Luksemburg", aliases: ["Luksemburg", "Luxembourg"], continent: "Eropa", source: "https://www.britannica.com/summary/Luxembourg" }),
  continent2Fact({ id: "malta", name: "Malta", aliases: ["Malta"], continent: "Eropa", source: "https://www.britannica.com/summary/Malta" }),
  continent2Fact({ id: "estonia", name: "Estonia", aliases: ["Estonia"], continent: "Eropa", source: "https://www.britannica.com/summary/Estonia" }),
  continent2Fact({ id: "latvia", name: "Latvia", aliases: ["Latvia"], continent: "Eropa", source: "https://www.britannica.com/summary/Latvia" }),
  continent2Fact({ id: "lituania", name: "Lituania", aliases: ["Lituania", "Lithuania"], continent: "Eropa", source: "https://www.britannica.com/summary/Lithuania" }),
  continent2Fact({ id: "slovenia", name: "Slovenia", aliases: ["Slovenia"], continent: "Eropa", source: "https://www.britannica.com/summary/Slovenia" }),
  continent2Fact({ id: "slowakia", name: "Slowakia", aliases: ["Slowakia", "Slovakia"], continent: "Eropa", source: "https://www.britannica.com/summary/Slovakia" }),
  continent2Fact({ id: "bosnia-dan-herzegovina", name: "Bosnia dan Herzegovina", aliases: ["Bosnia dan Herzegovina", "Bosnia-Herzegovina", "Bosnia and Herzegovina"], continent: "Eropa", source: "https://www.britannica.com/summary/Bosnia-and-Herzegovina" }),
  continent2Fact({ id: "montenegro", name: "Montenegro", aliases: ["Montenegro"], continent: "Eropa", source: "https://www.britannica.com/summary/Montenegro" }),
  continent2Fact({ id: "makedonia-utara", name: "Makedonia Utara", aliases: ["Makedonia Utara", "North Macedonia"], continent: "Eropa", source: "https://www.britannica.com/summary/North-Macedonia" }),
  continent2Fact({ id: "albania", name: "Albania", aliases: ["Albania"], continent: "Eropa", source: "https://www.britannica.com/summary/Albania" }),
  continent2Fact({ id: "moldova", name: "Moldova", aliases: ["Moldova"], continent: "Eropa", source: "https://www.britannica.com/summary/Moldova" }),
  continent2Fact({ id: "belarus", name: "Belarus", aliases: ["Belarus", "Belorusia"], continent: "Eropa", source: "https://www.britannica.com/summary/Belarus" }),
  continent2Fact({ id: "georgia", name: "Georgia", aliases: ["Georgia"], continent: "Asia", source: "https://www.britannica.com/summary/Georgia" }),
  continent2Fact({ id: "armenia", name: "Armenia", aliases: ["Armenia"], continent: "Asia", source: "https://www.britannica.com/summary/Armenia" }),
  continent2Fact({ id: "azerbaijan", name: "Azerbaijan", aliases: ["Azerbaijan"], continent: "Asia", source: "https://www.britannica.com/summary/Azerbaijan" }),
  continent2Fact({ id: "bhutan", name: "Bhutan", aliases: ["Bhutan"], continent: "Asia", source: "https://www.britannica.com/summary/Bhutan" }),
  continent2Fact({ id: "maladewa", name: "Maladewa", aliases: ["Maladewa", "Maldives"], continent: "Asia", source: "https://www.britannica.com/summary/Maldives" }),
  continent2Fact({ id: "kirgizstan", name: "Kirgizstan", aliases: ["Kirgizstan", "Kyrgyzstan"], continent: "Asia", source: "https://www.britannica.com/summary/Kyrgyzstan" }),
  continent2Fact({ id: "tajikistan", name: "Tajikistan", aliases: ["Tajikistan"], continent: "Asia", source: "https://www.britannica.com/summary/Tajikistan" }),
  continent2Fact({ id: "turkmenistan", name: "Turkmenistan", aliases: ["Turkmenistan"], continent: "Asia", source: "https://www.britannica.com/summary/Turkmenistan" }),
  continent2Fact({ id: "bahrain", name: "Bahrain", aliases: ["Bahrain"], continent: "Asia", source: "https://www.britannica.com/summary/Bahrain" }),
  continent2Fact({ id: "uni-emirat-arab", name: "Uni Emirat Arab", aliases: ["Uni Emirat Arab", "United Arab Emirates", "UEA", "UAE"], continent: "Asia", source: "https://www.britannica.com/summary/United-Arab-Emirates" }),
  continent2Fact({ id: "senegal", name: "Senegal", aliases: ["Senegal"], continent: "Afrika", source: "https://www.britannica.com/summary/Senegal" }),
  continent2Fact({ id: "kamerun", name: "Kamerun", aliases: ["Kamerun", "Cameroon"], continent: "Afrika", source: "https://www.britannica.com/summary/Cameroon" }),
  continent2Fact({ id: "pantai-gading", name: "Pantai Gading", aliases: ["Pantai Gading", "Côte d'Ivoire", "Ivory Coast"], continent: "Afrika", source: "https://www.britannica.com/summary/Cote-dIvoire" }),
  continent2Fact({ id: "mozambik", name: "Mozambik", aliases: ["Mozambik", "Mozambique"], continent: "Afrika", source: "https://www.britannica.com/summary/Mozambique" }),
  continent2Fact({ id: "madagaskar", name: "Madagaskar", aliases: ["Madagaskar", "Madagascar"], continent: "Afrika", source: "https://www.britannica.com/summary/Madagascar" }),
  continent2Fact({ id: "botswana", name: "Botswana", aliases: ["Botswana"], continent: "Afrika", source: "https://www.britannica.com/summary/Botswana" }),
  continent2Fact({ id: "namibia", name: "Namibia", aliases: ["Namibia"], continent: "Afrika", source: "https://www.britannica.com/summary/Namibia" }),
  continent2Fact({ id: "gabon", name: "Gabon", aliases: ["Gabon"], continent: "Afrika", source: "https://www.britannica.com/summary/Gabon" }),
  continent2Fact({ id: "republik-kongo", name: "Republik Kongo", aliases: ["Republik Kongo", "Kongo-Brazzaville", "Republic of the Congo"], continent: "Afrika", source: "https://www.britannica.com/summary/Republic-of-the-Congo" }),
  continent2Fact({ id: "republik-demokratik-kongo", name: "Republik Demokratik Kongo", aliases: ["Republik Demokratik Kongo", "RD Kongo", "Kongo-Kinshasa", "Democratic Republic of the Congo"], continent: "Afrika", source: "https://www.britannica.com/summary/Democratic-Republic-of-the-Congo" }),
  continent2Fact({ id: "mali", name: "Mali", aliases: ["Mali"], continent: "Afrika", source: "https://www.britannica.com/summary/Mali" }),
  continent2Fact({ id: "burkina-faso", name: "Burkina Faso", aliases: ["Burkina Faso"], continent: "Afrika", source: "https://www.britannica.com/summary/Burkina-Faso" }),
  continent2Fact({ id: "niger", name: "Niger", aliases: ["Niger"], continent: "Afrika", source: "https://www.britannica.com/summary/Niger" }),
  continent2Fact({ id: "chad", name: "Chad", aliases: ["Chad"], continent: "Afrika", source: "https://www.britannica.com/summary/Chad" }),
  continent2Fact({ id: "somalia", name: "Somalia", aliases: ["Somalia"], continent: "Afrika", source: "https://www.britannica.com/summary/Somalia" }),
  continent2Fact({ id: "eritrea", name: "Eritrea", aliases: ["Eritrea"], continent: "Afrika", source: "https://www.britannica.com/summary/Eritrea" }),
  continent2Fact({ id: "sierra-leone", name: "Sierra Leone", aliases: ["Sierra Leone"], continent: "Afrika", source: "https://www.britannica.com/summary/Sierra-Leone" }),
  continent2Fact({ id: "liberia", name: "Liberia", aliases: ["Liberia"], continent: "Afrika", source: "https://www.britannica.com/summary/Liberia" }),
  continent2Fact({ id: "togo", name: "Togo", aliases: ["Togo"], continent: "Afrika", source: "https://www.britannica.com/summary/Togo" }),
  continent2Fact({ id: "benin", name: "Benin", aliases: ["Benin"], continent: "Afrika", source: "https://www.britannica.com/summary/Benin" }),
  continent2Fact({ id: "rwanda", name: "Rwanda", aliases: ["Rwanda"], continent: "Afrika", source: "https://www.britannica.com/summary/Rwanda" }),
  continent2Fact({ id: "malawi", name: "Malawi", aliases: ["Malawi"], continent: "Afrika", source: "https://www.britannica.com/summary/Malawi" }),
  continent2Fact({ id: "mauritius", name: "Mauritius", aliases: ["Mauritius"], continent: "Afrika", source: "https://www.britannica.com/summary/Mauritius" }),
  continent2Fact({ id: "seychelles", name: "Seychelles", aliases: ["Seychelles"], continent: "Afrika", source: "https://www.britannica.com/summary/Seychelles" }),
  continent2Fact({ id: "honduras", name: "Honduras", aliases: ["Honduras"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Honduras" }),
  continent2Fact({ id: "nikaragua", name: "Nikaragua", aliases: ["Nikaragua", "Nicaragua"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Nicaragua" }),
  continent2Fact({ id: "kosta-rika", name: "Kosta Rika", aliases: ["Kosta Rika", "Costa Rica"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Costa-Rica" }),
  continent2Fact({ id: "el-salvador", name: "El Salvador", aliases: ["El Salvador"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/El-Salvador" }),
  continent2Fact({ id: "republik-dominika", name: "Republik Dominika", aliases: ["Republik Dominika", "Dominican Republic"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Dominican-Republic" }),
  continent2Fact({ id: "haiti", name: "Haiti", aliases: ["Haiti"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Haiti" }),
  continent2Fact({ id: "jamaika", name: "Jamaika", aliases: ["Jamaika", "Jamaica"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Jamaica" }),
  continent2Fact({ id: "trinidad-dan-tobago", name: "Trinidad dan Tobago", aliases: ["Trinidad dan Tobago", "Trinidad and Tobago"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Trinidad-and-Tobago" }),
  continent2Fact({ id: "guyana", name: "Guyana", aliases: ["Guyana"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Guyana" }),
  continent2Fact({ id: "suriname", name: "Suriname", aliases: ["Suriname"], continent: "Amerika Selatan", source: "https://www.britannica.com/summary/Suriname" }),
  continent2Fact({ id: "bahama", name: "Bahama", aliases: ["Bahama", "The Bahamas", "Bahamas"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/The-Bahamas" }),
  continent2Fact({ id: "barbados", name: "Barbados", aliases: ["Barbados"], continent: "Amerika Utara", source: "https://www.britannica.com/summary/Barbados" }),
  continent2Fact({ id: "fiji", name: "Fiji", aliases: ["Fiji"], continent: "Oseania", source: "https://www.britannica.com/summary/Fiji" }),
  continent2Fact({ id: "papua-nugini", name: "Papua Nugini", aliases: ["Papua Nugini", "Papua New Guinea"], continent: "Oseania", source: "https://www.britannica.com/summary/Papua-New-Guinea" }),
  continent2Fact({ id: "samoa", name: "Samoa", aliases: ["Samoa"], continent: "Oseania", source: "https://www.britannica.com/summary/Samoa" }),
  continent2Fact({ id: "tonga", name: "Tonga", aliases: ["Tonga"], continent: "Oseania", source: "https://www.britannica.com/summary/Tonga" }),
  continent2Fact({ id: "vanuatu", name: "Vanuatu", aliases: ["Vanuatu"], continent: "Oseania", source: "https://www.britannica.com/summary/Vanuatu" }),
  continent2Fact({ id: "kepulauan-solomon", name: "Kepulauan Solomon", aliases: ["Kepulauan Solomon", "Solomon Islands"], continent: "Oseania", source: "https://www.britannica.com/summary/Solomon-Islands" }),
];
