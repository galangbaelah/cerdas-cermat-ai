import type { MathResult } from "../localMath";
import { COUNTRY_OFFICIAL_LANGUAGE } from "../entityValidator";
void COUNTRY_OFFICIAL_LANGUAGE;

// ============================================================================
// DATA TABLES
// ============================================================================

// 1. 38 Provinsi Indonesia & Ibukotanya
export const PROVINSI_IBUKOTA: Record<string, string> = {
  // Sumatera
  "aceh": "Banda Aceh",
  "sumatera utara": "Medan",
  "sumatera barat": "Padang",
  "riau": "Pekanbaru",
  "kepulauan riau": "Tanjungpinang",
  "jambi": "Jambi",
  "sumatera selatan": "Palembang",
  "kepulauan bangka belitung": "Pangkalpinang",
  "bangka belitung": "Pangkalpinang",
  "bengkulu": "Bengkulu",
  "lampung": "Bandar Lampung",

  // Jawa
  "dki jakarta": "Jakarta",
  "jakarta": "Jakarta",
  "banten": "Serang",
  "jawa barat": "Bandung",
  "jawa tengah": "Semarang",
  "di yogyakarta": "Yogyakarta",
  "yogyakarta": "Yogyakarta",
  "jawa timur": "Surabaya",

  // Bali & Nusa Tenggara
  "bali": "Denpasar",
  "nusa tenggara barat": "Mataram",
  "ntb": "Mataram",
  "nusa tenggara timur": "Kupang",
  "ntt": "Kupang",

  // Kalimantan
  "kalimantan barat": "Pontianak",
  "kalimantan tengah": "Palangka Raya",
  "kalimantan selatan": "Banjarbaru",
  "kalimantan timur": "Samarinda",
  "kalimantan utara": "Tanjung Selor",

  // Sulawesi
  "sulawesi utara": "Manado",
  "gorontalo": "Gorontalo",
  "sulawesi tengah": "Palu",
  "sulawesi barat": "Mamuju",
  "sulawesi selatan": "Makassar",
  "sulawesi tenggara": "Kendari",

  // Maluku
  "maluku": "Ambon",
  "maluku utara": "Sofifi",

  // Papua (Termasuk 4 pemekaran baru 2022)
  "papua": "Jayapura",
  "papua barat": "Manokwari",
  "papua selatan": "Merauke",
  "papua tengah": "Nabire",
  "papua pegunungan": "Wamena",
  "papua barat daya": "Sorong",
};

// 2. Negara, Ibukota & Mata Uang
export const NEGARA_INFO: Record<string, { ibukota: string; mataUang?: string; benua: string[] }> = {
  // ASEAN
  "indonesia": { ibukota: "Jakarta", mataUang: "Rupiah (IDR)", benua: ["asia"] },
  "malaysia": { ibukota: "Kuala Lumpur", mataUang: "Ringgit (MYR)", benua: ["asia"] },
  "singapura": { ibukota: "Singapura", mataUang: "Dolar Singapura (SGD)", benua: ["asia"] },
  "thailand": { ibukota: "Bangkok", mataUang: "Baht (THB)", benua: ["asia"] },
  "thailan": { ibukota: "Bangkok", mataUang: "Baht (THB)", benua: ["asia"] },
  "filipina": { ibukota: "Manila", mataUang: "Peso (PHP)", benua: ["asia"] },
  "brunei darussalam": { ibukota: "Bandar Seri Begawan", mataUang: "Dolar Brunei (BND)", benua: ["asia"] },
  "brunei": { ibukota: "Bandar Seri Begawan", mataUang: "Dolar Brunei (BND)", benua: ["asia"] },
  "vietnam": { ibukota: "Hanoi", mataUang: "Dong (VND)", benua: ["asia"] },
  "laos": { ibukota: "Vientiane", mataUang: "Kip (LAK)", benua: ["asia"] },
  "kamboja": { ibukota: "Phnom Penh", mataUang: "Riel (KHR)", benua: ["asia"] },
  "myanmar": { ibukota: "Naypyidaw", mataUang: "Kyat (MMK)", benua: ["asia"] },
  "timor leste": { ibukota: "Dili", mataUang: "Dolar Amerika Serikat (USD)", benua: ["asia"] },

  // Asia & Dunia
  "jepang": { ibukota: "Tokyo", mataUang: "Yen (JPY)", benua: ["asia"] },
  "korea selatan": { ibukota: "Seoul", mataUang: "Won (KRW)", benua: ["asia"] },
  "korea utara": { ibukota: "Pyongyang", mataUang: "Won Korea Utara (KPW)", benua: ["asia"] },
  "china": { ibukota: "Beijing", mataUang: "Yuan / Renminbi (CNY)", benua: ["asia"] },
  "tiongkok": { ibukota: "Beijing", mataUang: "Yuan / Renminbi (CNY)", benua: ["asia"] },
  "india": { ibukota: "New Delhi", mataUang: "Rupee (INR)", benua: ["asia"] },
  "arab saudi": { ibukota: "Riyadh", mataUang: "Riyal (SAR)", benua: ["asia"] },
  "turki": { ibukota: "Ankara", mataUang: "Lira (TRY)", benua: ["asia", "eropa"] },
  "amerika serikat": { ibukota: "Washington D.C.", mataUang: "Dolar Amerika Serikat (USD)", benua: ["amerika utara"] },
  "inggris": { ibukota: "London", mataUang: "Poundsterling (GBP)", benua: ["eropa"] },
  "britania raya": { ibukota: "London", mataUang: "Poundsterling (GBP)", benua: ["eropa"] },
  "prancis": { ibukota: "Paris", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "jerman": { ibukota: "Berlin", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "italia": { ibukota: "Roma", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "rusia": { ibukota: "Moskow", mataUang: "Rubel (RUB)", benua: ["eropa", "asia"] },
  "belanda": { ibukota: "Amsterdam", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "australia": { ibukota: "Canberra", mataUang: "Dolar Australia (AUD)", benua: ["australia", "oseania"] },
  "mesir": { ibukota: "Kairo", mataUang: "Pound Mesir (EGP)", benua: ["afrika", "asia"] },
  "brasil": { ibukota: "Brasilia", mataUang: "Real (BRL)", benua: ["amerika selatan"] },
  "kanada": { ibukota: "Ottawa", mataUang: "Dolar Kanada (CAD)", benua: ["amerika utara"] },

  // Asia tambahan
  "papua nugini": { ibukota: "Port Moresby", mataUang: "Kina (PGK)", benua: ["oseania"] },
  "pakistan": { ibukota: "Islamabad", mataUang: "Rupee Pakistan (PKR)", benua: ["asia"] },
  "bangladesh": { ibukota: "Dhaka", mataUang: "Taka (BDT)", benua: ["asia"] },
  "nepal": { ibukota: "Kathmandu", mataUang: "Rupee Nepal (NPR)", benua: ["asia"] },
  "sri lanka": { ibukota: "Sri Jayawardenepura Kotte", mataUang: "Rupee Sri Lanka (LKR)", benua: ["asia"] },
  "bhutan": { ibukota: "Thimphu", mataUang: "Ngultrum (BTN)", benua: ["asia"] },
  "maladewa": { ibukota: "Male", mataUang: "Rufiyaa (MVR)", benua: ["asia"] },
  "afganistan": { ibukota: "Kabul", mataUang: "Afghani (AFN)", benua: ["asia"] },
  "iran": { ibukota: "Teheran", mataUang: "Rial Iran (IRR)", benua: ["asia"] },
  "irak": { ibukota: "Baghdad", mataUang: "Dinar Irak (IQD)", benua: ["asia"] },
  "mongolia": { ibukota: "Ulaanbaatar", mataUang: "Tugrik (MNT)", benua: ["asia"] },
  "kazakhstan": { ibukota: "Astana", mataUang: "Tenge (KZT)", benua: ["asia"] },
  "uzbekistan": { ibukota: "Tashkent", mataUang: "Som Uzbekistan (UZS)", benua: ["asia"] },
  "azerbaijan": { ibukota: "Baku", mataUang: "Manat Azerbaijan (AZN)", benua: ["asia"] },
  "georgia": { ibukota: "Tbilisi", mataUang: "Lari (GEL)", benua: ["asia"] },
  "armenia": { ibukota: "Yerevan", mataUang: "Dram Armenia (AMD)", benua: ["asia"] },
  "yordania": { ibukota: "Amman", mataUang: "Dinar Yordania (JOD)", benua: ["asia"] },
  "lebanon": { ibukota: "Beirut", mataUang: "Pound Lebanon (LBP)", benua: ["asia"] },
  "suriah": { ibukota: "Damaskus", mataUang: "Pound Suriah (SYP)", benua: ["asia"] },
  "qatar": { ibukota: "Doha", mataUang: "Riyal Qatar (QAR)", benua: ["asia"] },
  "kuwait": { ibukota: "Kuwait City", mataUang: "Dinar Kuwait (KWD)", benua: ["asia"] },
  "oman": { ibukota: "Muskat", mataUang: "Rial Oman (OMR)", benua: ["asia"] },
  "yaman": { ibukota: "Sanaa", mataUang: "Rial Yaman (YER)", benua: ["asia"] },
  "bahrain": { ibukota: "Manama", mataUang: "Dinar Bahrain (BHD)", benua: ["asia"] },
  "uni emirat arab": { ibukota: "Abu Dhabi", mataUang: "Dirham UEA (AED)", benua: ["asia"] },

  // Eropa tambahan
  "spanyol": { ibukota: "Madrid", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "portugal": { ibukota: "Lisbon", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "yunani": { ibukota: "Athena", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "swiss": { ibukota: "Bern", mataUang: "Franc Swiss (CHF)", benua: ["eropa"] },
  "swedia": { ibukota: "Stockholm", mataUang: "Krona Swedia (SEK)", benua: ["eropa"] },
  "norwegia": { ibukota: "Oslo", mataUang: "Krone Norwegia (NOK)", benua: ["eropa"] },
  "denmark": { ibukota: "Kopenhagen", mataUang: "Krone Denmark (DKK)", benua: ["eropa"] },
  "finlandia": { ibukota: "Helsinki", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "polandia": { ibukota: "Warsawa", mataUang: "Zloty (PLN)", benua: ["eropa"] },
  "austria": { ibukota: "Wina", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "belgia": { ibukota: "Brussel", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "irlandia": { ibukota: "Dublin", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "islandia": { ibukota: "Reykjavik", mataUang: "Krona Islandia (ISK)", benua: ["eropa"] },
  "hongaria": { ibukota: "Budapest", mataUang: "Forint (HUF)", benua: ["eropa"] },
  "hungaria": { ibukota: "Budapest", mataUang: "Forint (HUF)", benua: ["eropa"] },
  "ceko": { ibukota: "Praha", mataUang: "Koruna Ceko (CZK)", benua: ["eropa"] },
  "slovakia": { ibukota: "Bratislava", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "slowakia": { ibukota: "Bratislava", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "kroasia": { ibukota: "Zagreb", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "slovenia": { ibukota: "Ljubljana", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "serbia": { ibukota: "Beograd", mataUang: "Dinar Serbia (RSD)", benua: ["eropa"] },
  "bosnia dan herzegovina": { ibukota: "Sarajevo", mataUang: "Mark Konvertibel (BAM)", benua: ["eropa"] },
  "bulgaria": { ibukota: "Sofia", mataUang: "Lev Bulgaria (BGN)", benua: ["eropa"] },
  "rumania": { ibukota: "Bukares", mataUang: "Leu Rumania (RON)", benua: ["eropa"] },
  "belarus": { ibukota: "Minsk", mataUang: "Rubel Belarus (BYN)", benua: ["eropa"] },
  "lituania": { ibukota: "Vilnius", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "latvia": { ibukota: "Riga", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "estonia": { ibukota: "Tallinn", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "albania": { ibukota: "Tirana", mataUang: "Lek (ALL)", benua: ["eropa"] },
  "makedonia utara": { ibukota: "Skopje", mataUang: "Denar Makedonia (MKD)", benua: ["eropa"] },
  "montenegro": { ibukota: "Podgorica", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "moldova": { ibukota: "Chisinau", mataUang: "Leu Moldova (MDL)", benua: ["eropa"] },
  "luksemburg": { ibukota: "Luksemburg", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "malta": { ibukota: "Valletta", mataUang: "Euro (EUR)", benua: ["eropa"] },
  "siprus": { ibukota: "Nicosia", mataUang: "Euro (EUR)", benua: ["eropa", "asia"] },
  "ukraina": { ibukota: "Kyiv", mataUang: "Hryvnia (UAH)", benua: ["eropa"] },

  // Amerika, Afrika, Oseania tambahan
  "selandia baru": { ibukota: "Wellington", mataUang: "Dolar Selandia Baru (NZD)", benua: ["oseania"] },
  "fiji": { ibukota: "Suva", mataUang: "Dolar Fiji (FJD)", benua: ["oseania"] },
  "argentina": { ibukota: "Buenos Aires", mataUang: "Peso Argentina (ARS)", benua: ["amerika selatan"] },
  "chili": { ibukota: "Santiago", mataUang: "Peso Chili (CLP)", benua: ["amerika selatan"] },
  "peru": { ibukota: "Lima", mataUang: "Sol (PEN)", benua: ["amerika selatan"] },
  "kolombia": { ibukota: "Bogota", mataUang: "Peso Kolombia (COP)", benua: ["amerika selatan"] },
  "venezuela": { ibukota: "Caracas", mataUang: "Bolivar (VES)", benua: ["amerika selatan"] },
  "meksiko": { ibukota: "Mexico City", mataUang: "Peso Meksiko (MXN)", benua: ["amerika utara"] },
  "kuba": { ibukota: "Havana", mataUang: "Peso Kuba (CUP)", benua: ["amerika utara"] },
  "afrika selatan": { ibukota: "Pretoria", mataUang: "Rand (ZAR)", benua: ["afrika"] },
  "nigeria": { ibukota: "Abuja", mataUang: "Naira (NGN)", benua: ["afrika"] },
  "kenya": { ibukota: "Nairobi", mataUang: "Shilling Kenya (KES)", benua: ["afrika"] },
  "etiopia": { ibukota: "Addis Ababa", mataUang: "Birr Etiopia (ETB)", benua: ["afrika"] },
  "maroko": { ibukota: "Rabat", mataUang: "Dirham Maroko (MAD)", benua: ["afrika"] },
  "aljazair": { ibukota: "Aljir", mataUang: "Dinar Aljazair (DZD)", benua: ["afrika"] },
  "tunisia": { ibukota: "Tunis", mataUang: "Dinar Tunisia (TND)", benua: ["afrika"] },
  "libya": { ibukota: "Tripoli", mataUang: "Dinar Libya (LYD)", benua: ["afrika"] },
  "sudan": { ibukota: "Khartoum", mataUang: "Pound Sudan (SDG)", benua: ["afrika"] },
  "ghana": { ibukota: "Accra", mataUang: "Cedi (GHS)", benua: ["afrika"] },
  "tanzania": { ibukota: "Dodoma", mataUang: "Shilling Tanzania (TZS)", benua: ["afrika"] },
  "angola": { ibukota: "Luanda", mataUang: "Kwanza (AOA)", benua: ["afrika"] },
  "zambia": { ibukota: "Lusaka", mataUang: "Kwacha Zambia (ZMW)", benua: ["afrika"] },
  "zimbabwe": { ibukota: "Harare", benua: ["afrika"] }, // mata uang transisi ZiG: abstain, selaras fact bank
  "madagaskar": { ibukota: "Antananarivo", mataUang: "Ariary (MGA)", benua: ["afrika"] },
};

// 3. Lagu Wajib Nasional & Penciptanya
export const LAGU_NASIONAL: Record<string, string> = {
  "indonesia raya": "W. R. Supratman",
  "hari merdeka": "H. Mutahar (Husein Mutahar)",
  "17 agustus": "H. Mutahar (Husein Mutahar)",
  "syukur": "H. Mutahar (Husein Mutahar)",
  "bagimu negeri": "Kusbini",
  "padamu negeri": "Kusbini",
  "mengheningkan cipta": "T. Prawit (Truno Prawit)",
  "maju tak gentar": "C. Simanjuntak (Cornel Simanjuntak)",
  "halo-halo bandung": "Ismail Marzuki",
  "halo halo bandung": "Ismail Marzuki",
  "rayuan pulau kelapa": "Ismail Marzuki",
  "gugur bunga": "Ismail Marzuki",
  "berkibarlah benderaku": "Ibu Soed (Saridjah Niung)",
  "tanah airku": "Ibu Soed (Saridjah Niung)",
  "satu nusa satu bangsa": "L. Manik (Liberty Manik)",
  "garuda pancasila": "Prohar Sudharnoto",
  "dari sabang sampai merauke": "R. Soerarjo",
  "ibu kita kartini": "W.R. Supratman",
  "bangun pemudi pemuda": "A. Simanjuntak (Alfred Simanjuntak)",
  "indonesia pusaka": "Ismail Marzuki",
};

// 4. Rumus Kimia & Lambang Unsur
export const RUMUS_KIMIA: Record<string, { rumus: string; namaKimia: string }> = {
  "air": { rumus: "H2O", namaKimia: "Dihidrogen monoksida" },
  "garam dapur": { rumus: "NaCl", namaKimia: "Natrium Klorida" },
  "garam": { rumus: "NaCl", namaKimia: "Natrium Klorida" },
  "karbondioksida": { rumus: "CO2", namaKimia: "Karbon dioksida" },
  "karbon dioksida": { rumus: "CO2", namaKimia: "Karbon dioksida" },
  "karbonmonoksida": { rumus: "CO", namaKimia: "Karbon monoksida" },
  "karbon monoksida": { rumus: "CO", namaKimia: "Karbon monoksida" },
  "asam lambung": { rumus: "HCl", namaKimia: "Asam Klorida" },
  "asam klorida": { rumus: "HCl", namaKimia: "Asam Klorida" },
  "asam sulfat": { rumus: "H2SO4", namaKimia: "Asam Sulfat (Air Aki)" },
  "air aki": { rumus: "H2SO4", namaKimia: "Asam Sulfat" },
  "asam cuka": { rumus: "CH3COOH", namaKimia: "Asam Asetat" },
  "asam asetat": { rumus: "CH3COOH", namaKimia: "Asam Asetat" },
  "glukosa": { rumus: "C6H12O6", namaKimia: "Glukosa" },
  "amonia": { rumus: "NH3", namaKimia: "Amonia" },
  "metana": { rumus: "CH4", namaKimia: "Metana (Gas Rawa/Alam)" },
  "soda api": { rumus: "NaOH", namaKimia: "Natrium Hidroksida" },
  "natrium hidroksida": { rumus: "NaOH", namaKimia: "Natrium Hidroksida" },
  "batu kapur": { rumus: "CaCO3", namaKimia: "Kalsium Karbonat" },
  "kalsium karbonat": { rumus: "CaCO3", namaKimia: "Kalsium Karbonat" },
  "karbit": { rumus: "CaC2", namaKimia: "Kalsium Karbida" },
};

export const LAMBANG_UNSUR: Record<string, { simbol: string; namaLatin: string }> = {
  "emas": { simbol: "Au", namaLatin: "Aurum" },
  "aurum": { simbol: "Au", namaLatin: "Aurum" },
  "gold": { simbol: "Au", namaLatin: "Aurum" },
  "perak": { simbol: "Ag", namaLatin: "Argentum" },
  "argentum": { simbol: "Ag", namaLatin: "Argentum" },
  "silver": { simbol: "Ag", namaLatin: "Argentum" },
  "tembaga": { simbol: "Cu", namaLatin: "Cuprum" },
  "cuprum": { simbol: "Cu", namaLatin: "Cuprum" },
  "copper": { simbol: "Cu", namaLatin: "Cuprum" },
  "besi": { simbol: "Fe", namaLatin: "Ferrum" },
  "ferrum": { simbol: "Fe", namaLatin: "Ferrum" },
  "iron": { simbol: "Fe", namaLatin: "Ferrum" },
  "timbal": { simbol: "Pb", namaLatin: "Plumbum" },
  "timbel": { simbol: "Pb", namaLatin: "Plumbum" },
  "plumbum": { simbol: "Pb", namaLatin: "Plumbum" },
  "lead": { simbol: "Pb", namaLatin: "Plumbum" },
  "raksa": { simbol: "Hg", namaLatin: "Hydrargyrum" },
  "merkuri": { simbol: "Hg", namaLatin: "Hydrargyrum" },
  "mercury": { simbol: "Hg", namaLatin: "Hydrargyrum" },
  "hydrargyrum": { simbol: "Hg", namaLatin: "Hydrargyrum" },
  "air raksa": { simbol: "Hg", namaLatin: "Hydrargyrum" },
  "timah": { simbol: "Sn", namaLatin: "Stannum" },
  "stannum": { simbol: "Sn", namaLatin: "Stannum" },
  "tin": { simbol: "Sn", namaLatin: "Stannum" },
  "natrium": { simbol: "Na", namaLatin: "Natrium" },
  "sodium": { simbol: "Na", namaLatin: "Natrium" },
  "kalium": { simbol: "K", namaLatin: "Kalium" },
  "potassium": { simbol: "K", namaLatin: "Kalium" },
  "kalsium": { simbol: "Ca", namaLatin: "Calcium" },
  "calcium": { simbol: "Ca", namaLatin: "Calcium" },
  "karbon": { simbol: "C", namaLatin: "Carbonium" },
  "carbon": { simbol: "C", namaLatin: "Carbonium" },
  "belerang": { simbol: "S", namaLatin: "Sulfur" },
  "sulfur": { simbol: "S", namaLatin: "Sulfur" },
  "oksigen": { simbol: "O", namaLatin: "Oxygenium" },
  "oxygen": { simbol: "O", namaLatin: "Oxygenium" },
  "hidrogen": { simbol: "H", namaLatin: "Hydrogenium" },
  "hydrogen": { simbol: "H", namaLatin: "Hydrogenium" },
  "nitrogen": { simbol: "N", namaLatin: "Nitrogenium" },
  "helium": { simbol: "He", namaLatin: "Helium" },
  "litium": { simbol: "Li", namaLatin: "Lithium" },
  "lithium": { simbol: "Li", namaLatin: "Lithium" },
  "berilium": { simbol: "Be", namaLatin: "Beryllium" },
  "beryllium": { simbol: "Be", namaLatin: "Beryllium" },
  "boron": { simbol: "B", namaLatin: "Borium" },
  "fluor": { simbol: "F", namaLatin: "Fluorum" },
  "fluorin": { simbol: "F", namaLatin: "Fluorum" },
  "fluorine": { simbol: "F", namaLatin: "Fluorum" },
  "neon": { simbol: "Ne", namaLatin: "Neon" },
  "magnesium": { simbol: "Mg", namaLatin: "Magnesium" },
  "aluminium": { simbol: "Al", namaLatin: "Aluminium" },
  "aluminum": { simbol: "Al", namaLatin: "Aluminium" },
  "silikon": { simbol: "Si", namaLatin: "Silicium" },
  "silicon": { simbol: "Si", namaLatin: "Silicium" },
  "fosfor": { simbol: "P", namaLatin: "Phosphorus" },
  "phosphorus": { simbol: "P", namaLatin: "Phosphorus" },
  "klor": { simbol: "Cl", namaLatin: "Chlorum" },
  "klorin": { simbol: "Cl", namaLatin: "Chlorum" },
  "chlorine": { simbol: "Cl", namaLatin: "Chlorum" },
  "argon": { simbol: "Ar", namaLatin: "Argon" },
  "skandium": { simbol: "Sc", namaLatin: "Scandium" },
  "titanium": { simbol: "Ti", namaLatin: "Titanium" },
  "vanadium": { simbol: "V", namaLatin: "Vanadium" },
  "krom": { simbol: "Cr", namaLatin: "Chromium" },
  "kromium": { simbol: "Cr", namaLatin: "Chromium" },
  "mangan": { simbol: "Mn", namaLatin: "Manganum" },
  "kobalt": { simbol: "Co", namaLatin: "Cobaltum" },
  "cobalt": { simbol: "Co", namaLatin: "Cobaltum" },
  "nikel": { simbol: "Ni", namaLatin: "Niccolum" },
  "nickel": { simbol: "Ni", namaLatin: "Niccolum" },
  "seng": { simbol: "Zn", namaLatin: "Zincum" },
  "zinc": { simbol: "Zn", namaLatin: "Zincum" },
  "galium": { simbol: "Ga", namaLatin: "Gallium" },
  "germanium": { simbol: "Ge", namaLatin: "Germanium" },
  "arsen": { simbol: "As", namaLatin: "Arsenicum" },
  "arsenik": { simbol: "As", namaLatin: "Arsenicum" },
  "selenium": { simbol: "Se", namaLatin: "Selenium" },
  "brom": { simbol: "Br", namaLatin: "Bromum" },
  "bromin": { simbol: "Br", namaLatin: "Bromum" },
  "bromine": { simbol: "Br", namaLatin: "Bromum" },
  "kripton": { simbol: "Kr", namaLatin: "Krypton" },
  "rubidium": { simbol: "Rb", namaLatin: "Rubidium" },
  "stronsium": { simbol: "Sr", namaLatin: "Strontium" },
  "itrium": { simbol: "Y", namaLatin: "Yttrium" },
  "zirkonium": { simbol: "Zr", namaLatin: "Zirconium" },
  "niobium": { simbol: "Nb", namaLatin: "Niobium" },
  "molibdenum": { simbol: "Mo", namaLatin: "Molybdenum" },
  "teknesium": { simbol: "Tc", namaLatin: "Technetium" },
  "rutenium": { simbol: "Ru", namaLatin: "Ruthenium" },
  "rodium": { simbol: "Rh", namaLatin: "Rhodium" },
  "paladium": { simbol: "Pd", namaLatin: "Palladium" },
  "kadmium": { simbol: "Cd", namaLatin: "Cadmium" },
  "indium": { simbol: "In", namaLatin: "Indium" },
  "antimon": { simbol: "Sb", namaLatin: "Stibium" },
  "stibium": { simbol: "Sb", namaLatin: "Stibium" },
  "telurium": { simbol: "Te", namaLatin: "Tellurium" },
  "iodin": { simbol: "I", namaLatin: "Iodum" },
  "yodium": { simbol: "I", namaLatin: "Iodum" },
  "iodine": { simbol: "I", namaLatin: "Iodum" },
  "xenon": { simbol: "Xe", namaLatin: "Xenon" },
  "sesium": { simbol: "Cs", namaLatin: "Caesium" },
  "cesium": { simbol: "Cs", namaLatin: "Caesium" },
  "barium": { simbol: "Ba", namaLatin: "Barium" },
  "lantanum": { simbol: "La", namaLatin: "Lanthanum" },
  "serium": { simbol: "Ce", namaLatin: "Cerium" },
  "praseodimium": { simbol: "Pr", namaLatin: "Praseodymium" },
  "neodimium": { simbol: "Nd", namaLatin: "Neodymium" },
  "neodymium": { simbol: "Nd", namaLatin: "Neodymium" },
  "prometium": { simbol: "Pm", namaLatin: "Promethium" },
  "samarium": { simbol: "Sm", namaLatin: "Samarium" },
  "europium": { simbol: "Eu", namaLatin: "Europium" },
  "gadolinium": { simbol: "Gd", namaLatin: "Gadolinium" },
  "terbium": { simbol: "Tb", namaLatin: "Terbium" },
  "disprosium": { simbol: "Dy", namaLatin: "Dysprosium" },
  "holmium": { simbol: "Ho", namaLatin: "Holmium" },
  "erbium": { simbol: "Er", namaLatin: "Erbium" },
  "tulium": { simbol: "Tm", namaLatin: "Thulium" },
  "iterbium": { simbol: "Yb", namaLatin: "Ytterbium" },
  "lutesium": { simbol: "Lu", namaLatin: "Lutetium" },
  "hafnium": { simbol: "Hf", namaLatin: "Hafnium" },
  "tantalum": { simbol: "Ta", namaLatin: "Tantalum" },
  "tungsten": { simbol: "W", namaLatin: "Wolfram" },
  "wolfram": { simbol: "W", namaLatin: "Wolfram" },
  "renium": { simbol: "Re", namaLatin: "Rhenium" },
  "osmium": { simbol: "Os", namaLatin: "Osmium" },
  "iridium": { simbol: "Ir", namaLatin: "Iridium" },
  "platina": { simbol: "Pt", namaLatin: "Platinum" },
  "platinum": { simbol: "Pt", namaLatin: "Platinum" },
  "talium": { simbol: "Tl", namaLatin: "Thallium" },
  "bismut": { simbol: "Bi", namaLatin: "Bismuthum" },
  "polonium": { simbol: "Po", namaLatin: "Polonium" },
  "astatin": { simbol: "At", namaLatin: "Astatinum" },
  "radon": { simbol: "Rn", namaLatin: "Radon" },
  "fransium": { simbol: "Fr", namaLatin: "Francium" },
  "radium": { simbol: "Ra", namaLatin: "Radium" },
  "aktinium": { simbol: "Ac", namaLatin: "Actinium" },
  "torium": { simbol: "Th", namaLatin: "Thorium" },
  "protaktinium": { simbol: "Pa", namaLatin: "Protactinium" },
  "uranium": { simbol: "U", namaLatin: "Uranium" },
  "neptunium": { simbol: "Np", namaLatin: "Neptunium" },
  "plutonium": { simbol: "Pu", namaLatin: "Plutonium" },
  "amerisium": { simbol: "Am", namaLatin: "Americium" },
  "kurium": { simbol: "Cm", namaLatin: "Curium" },
  "berkelium": { simbol: "Bk", namaLatin: "Berkelium" },
  "kalifornium": { simbol: "Cf", namaLatin: "Californium" },
  "einsteinium": { simbol: "Es", namaLatin: "Einsteinium" },
  "fermium": { simbol: "Fm", namaLatin: "Fermium" },
  "mendelevium": { simbol: "Md", namaLatin: "Mendelevium" },
  "nobelium": { simbol: "No", namaLatin: "Nobelium" },
  "lawrensium": { simbol: "Lr", namaLatin: "Lawrencium" },
  "ruterfordium": { simbol: "Rf", namaLatin: "Rutherfordium" },
  "dubnium": { simbol: "Db", namaLatin: "Dubnium" },
  "seaborgium": { simbol: "Sg", namaLatin: "Seaborgium" },
  "bohrium": { simbol: "Bh", namaLatin: "Bohrium" },
  "hasium": { simbol: "Hs", namaLatin: "Hassium" },
  "meitnerium": { simbol: "Mt", namaLatin: "Meitnerium" },
  "darmstadtium": { simbol: "Ds", namaLatin: "Darmstadtium" },
  "roentgenium": { simbol: "Rg", namaLatin: "Roentgenium" },
  "kopernisium": { simbol: "Cn", namaLatin: "Copernicium" },
  "nihonium": { simbol: "Nh", namaLatin: "Nihonium" },
  "flerovium": { simbol: "Fl", namaLatin: "Flerovium" },
  "moskovium": { simbol: "Mc", namaLatin: "Moscovium" },
  "livermorium": { simbol: "Lv", namaLatin: "Livermorium" },
  "tenesin": { simbol: "Ts", namaLatin: "Tennessine" },
  "oganeson": { simbol: "Og", namaLatin: "Oganesson" },
};

export const SIMBOL_KE_UNSUR: Record<string, { nama: string; namaLatin: string }> = {
  "h": { nama: "Hidrogen", namaLatin: "Hydrogenium" },
  "he": { nama: "Helium", namaLatin: "Helium" },
  "li": { nama: "Litium", namaLatin: "Lithium" },
  "be": { nama: "Berilium", namaLatin: "Beryllium" },
  "b": { nama: "Boron", namaLatin: "Borium" },
  "c": { nama: "Karbon", namaLatin: "Carbonium" },
  "n": { nama: "Nitrogen", namaLatin: "Nitrogenium" },
  "o": { nama: "Oksigen", namaLatin: "Oxygenium" },
  "f": { nama: "Fluorin", namaLatin: "Fluorum" },
  "ne": { nama: "Neon", namaLatin: "Neon" },
  "na": { nama: "Natrium", namaLatin: "Natrium" },
  "mg": { nama: "Magnesium", namaLatin: "Magnesium" },
  "al": { nama: "Aluminium", namaLatin: "Aluminium" },
  "si": { nama: "Silikon", namaLatin: "Silicium" },
  "p": { nama: "Fosfor", namaLatin: "Phosphorus" },
  "s": { nama: "Belerang (Sulfur)", namaLatin: "Sulfur" },
  "cl": { nama: "Klorin", namaLatin: "Chlorum" },
  "ar": { nama: "Argon", namaLatin: "Argon" },
  "k": { nama: "Kalium", namaLatin: "Kalium" },
  "ca": { nama: "Kalsium", namaLatin: "Calcium" },
  "sc": { nama: "Skandium", namaLatin: "Scandium" },
  "ti": { nama: "Titanium", namaLatin: "Titanium" },
  "v": { nama: "Vanadium", namaLatin: "Vanadium" },
  "cr": { nama: "Kromium", namaLatin: "Chromium" },
  "mn": { nama: "Mangan", namaLatin: "Manganum" },
  "fe": { nama: "Besi", namaLatin: "Ferrum" },
  "co": { nama: "Kobalt", namaLatin: "Cobaltum" },
  "ni": { nama: "Nikel", namaLatin: "Niccolum" },
  "cu": { nama: "Tembaga", namaLatin: "Cuprum" },
  "zn": { nama: "Seng", namaLatin: "Zincum" },
  "ga": { nama: "Galium", namaLatin: "Gallium" },
  "ge": { nama: "Germanium", namaLatin: "Germanium" },
  "as": { nama: "Arsenik", namaLatin: "Arsenicum" },
  "se": { nama: "Selenium", namaLatin: "Selenium" },
  "br": { nama: "Bromin", namaLatin: "Bromum" },
  "kr": { nama: "Kripton", namaLatin: "Krypton" },
  "rb": { nama: "Rubidium", namaLatin: "Rubidium" },
  "sr": { nama: "Stronsium", namaLatin: "Strontium" },
  "y": { nama: "Itrium", namaLatin: "Yttrium" },
  "zr": { nama: "Zirkonium", namaLatin: "Zirconium" },
  "nb": { nama: "Niobium", namaLatin: "Niobium" },
  "mo": { nama: "Molibdenum", namaLatin: "Molybdenum" },
  "tc": { nama: "Teknesium", namaLatin: "Technetium" },
  "ru": { nama: "Rutenium", namaLatin: "Ruthenium" },
  "rh": { nama: "Rodium", namaLatin: "Rhodium" },
  "pd": { nama: "Paladium", namaLatin: "Palladium" },
  "ag": { nama: "Perak", namaLatin: "Argentum" },
  "cd": { nama: "Kadmium", namaLatin: "Cadmium" },
  "in": { nama: "Indium", namaLatin: "Indium" },
  "sn": { nama: "Timah", namaLatin: "Stannum" },
  "sb": { nama: "Antimon", namaLatin: "Stibium" },
  "te": { nama: "Telurium", namaLatin: "Tellurium" },
  "i": { nama: "Iodin (Yodium)", namaLatin: "Iodum" },
  "xe": { nama: "Xenon", namaLatin: "Xenon" },
  "cs": { nama: "Sesium", namaLatin: "Caesium" },
  "ba": { nama: "Barium", namaLatin: "Barium" },
  "la": { nama: "Lantanum", namaLatin: "Lanthanum" },
  "ce": { nama: "Serium", namaLatin: "Cerium" },
  "pr": { nama: "Praseodimium", namaLatin: "Praseodymium" },
  "nd": { nama: "Neodimium", namaLatin: "Neodymium" },
  "pm": { nama: "Prometium", namaLatin: "Promethium" },
  "sm": { nama: "Samarium", namaLatin: "Samarium" },
  "eu": { nama: "Europium", namaLatin: "Europium" },
  "gd": { nama: "Gadolinium", namaLatin: "Gadolinium" },
  "tb": { nama: "Terbium", namaLatin: "Terbium" },
  "dy": { nama: "Disprosium", namaLatin: "Dysprosium" },
  "ho": { nama: "Holmium", namaLatin: "Holmium" },
  "er": { nama: "Erbium", namaLatin: "Erbium" },
  "tm": { nama: "Tulium", namaLatin: "Thulium" },
  "yb": { nama: "Iterbium", namaLatin: "Ytterbium" },
  "lu": { nama: "Lutesium", namaLatin: "Lutetium" },
  "hf": { nama: "Hafnium", namaLatin: "Hafnium" },
  "ta": { nama: "Tantalum", namaLatin: "Tantalum" },
  "w": { nama: "Tungsten (Wolfram)", namaLatin: "Wolfram" },
  "re": { nama: "Renium", namaLatin: "Rhenium" },
  "os": { nama: "Osmium", namaLatin: "Osmium" },
  "ir": { nama: "Iridium", namaLatin: "Iridium" },
  "pt": { nama: "Platina", namaLatin: "Platinum" },
  "au": { nama: "Emas", namaLatin: "Aurum" },
  "hg": { nama: "Raksa (Merkuri)", namaLatin: "Hydrargyrum" },
  "tl": { nama: "Talium", namaLatin: "Thallium" },
  "pb": { nama: "Timbal", namaLatin: "Plumbum" },
  "bi": { nama: "Bismut", namaLatin: "Bismuthum" },
  "po": { nama: "Polonium", namaLatin: "Polonium" },
  "at": { nama: "Astatin", namaLatin: "Astatinum" },
  "rn": { nama: "Radon", namaLatin: "Radon" },
  "fr": { nama: "Fransium", namaLatin: "Francium" },
  "ra": { nama: "Radium", namaLatin: "Radium" },
  "ac": { nama: "Aktinium", namaLatin: "Actinium" },
  "th": { nama: "Torium", namaLatin: "Thorium" },
  "pa": { nama: "Protaktinium", namaLatin: "Protactinium" },
  "u": { nama: "Uranium", namaLatin: "Uranium" },
  "np": { nama: "Neptunium", namaLatin: "Neptunium" },
  "pu": { nama: "Plutonium", namaLatin: "Plutonium" },
  "am": { nama: "Amerisium", namaLatin: "Americium" },
  "cm": { nama: "Kurium", namaLatin: "Curium" },
  "bk": { nama: "Berkelium", namaLatin: "Berkelium" },
  "cf": { nama: "Kalifornium", namaLatin: "Californium" },
  "es": { nama: "Einsteinium", namaLatin: "Einsteinium" },
  "fm": { nama: "Fermium", namaLatin: "Fermium" },
  "md": { nama: "Mendelevium", namaLatin: "Mendelevium" },
  "no": { nama: "Nobelium", namaLatin: "Nobelium" },
  "lr": { nama: "Lawrensium", namaLatin: "Lawrencium" },
  "rf": { nama: "Ruterfordium", namaLatin: "Rutherfordium" },
  "db": { nama: "Dubnium", namaLatin: "Dubnium" },
  "sg": { nama: "Seaborgium", namaLatin: "Seaborgium" },
  "bh": { nama: "Bohrium", namaLatin: "Bohrium" },
  "hs": { nama: "Hasium", namaLatin: "Hassium" },
  "mt": { nama: "Meitnerium", namaLatin: "Meitnerium" },
  "ds": { nama: "Darmstadtium", namaLatin: "Darmstadtium" },
  "rg": { nama: "Roentgenium", namaLatin: "Roentgenium" },
  "cn": { nama: "Kopernisium", namaLatin: "Copernicium" },
  "nh": { nama: "Nihonium", namaLatin: "Nihonium" },
  "fl": { nama: "Flerovium", namaLatin: "Flerovium" },
  "mc": { nama: "Moskovium", namaLatin: "Moscovium" },
  "lv": { nama: "Livermorium", namaLatin: "Livermorium" },
  "ts": { nama: "Tenesin", namaLatin: "Tennessine" },
  "og": { nama: "Oganeson", namaLatin: "Oganesson" },
};

// 5. Peribahasa Populer & Artinya
export const PERIBAHASA_DICT: Record<string, string> = {
  "tong kosong nyaring bunyinya": "Orang yang banyak bicara biasanya tidak berilmu (sedikit pengetahuannya)",
  "air beriak tanda tak dalam": "Orang yang sombong dan banyak bicara biasanya kurang berilmu",
  "air tenang menghanyutkan": "Orang yang pendiam namun berilmu tinggi atau menyimpan bahaya",
  "ada udang di balik batu": "Ada maksud atau niat tersembunyi di balik suatu perbuatan",
  "besar pasak daripada tiang": "Pengeluaran lebih besar daripada pemasukan / pendapatan",
  "bagai air di daun talas": "Orang yang tidak berpendirian tetap / selalu berubah-ubah",
  "bagai pinang dibelah dua": "Dua orang atau hal yang sangat mirip satu sama lain",
  "air susu dibalas air tuba": "Kebaikan yang dibalas dengan kejahatan atau keburukan",
  "kacang lupa kulitnya": "Orang yang sombong dan melupakan asal-usulnya atau orang yang telah menolongnya",
  "sambil menyelam minum air": "Menyelesaikan dua pekerjaan atau keuntungan sekaligus dalam satu waktu",
  "tak ada gading yang tak retak": "Tidak ada manusia atau hal yang sempurna, semua pasti memiliki kekurangan",
  "sepandai-pandai tupai melompat, sekali waktu jatuh juga": "Sepandai-pandainya orang melakukan kesalahan atau kejahatan, suatu saat pasti akan ketahuan juga",
  "nasi sudah menjadi bubur": "Sesuatu yang sudah terlanjur terjadi dan tidak dapat diperbaiki kembali",
  "gali lubang tutup lubang": "Mencari utang baru untuk membayar utang yang lama",
  "berakit-rakit ke hulu, berenang-renang ke tepian": "Bersakit-sakit dahulu, bersenang-senang kemudian (bersusah payah dulu demi mencapai keberhasilan)",
};

// 6. Lambang Sila Pancasila
export const LAMBANG_SILA: Record<string, { simbol: string; namaSila: string }> = {
  "1": { simbol: "Bintang Emas", namaSila: "Ketuhanan Yang Maha Esa" },
  "pertama": { simbol: "Bintang Emas", namaSila: "Ketuhanan Yang Maha Esa" },
  "kesatu": { simbol: "Bintang Emas", namaSila: "Ketuhanan Yang Maha Esa" },
  "satu": { simbol: "Bintang Emas", namaSila: "Ketuhanan Yang Maha Esa" },
  "2": { simbol: "Rantai Emas", namaSila: "Kemanusiaan yang Adil dan Beradab" },
  "kedua": { simbol: "Rantai Emas", namaSila: "Kemanusiaan yang Adil dan Beradab" },
  "dua": { simbol: "Rantai Emas", namaSila: "Kemanusiaan yang Adil dan Beradab" },
  "3": { simbol: "Pohon Beringin", namaSila: "Persatuan Indonesia" },
  "ketiga": { simbol: "Pohon Beringin", namaSila: "Persatuan Indonesia" },
  "tiga": { simbol: "Pohon Beringin", namaSila: "Persatuan Indonesia" },
  "4": { simbol: "Kepala Banteng", namaSila: "Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan" },
  "keempat": { simbol: "Kepala Banteng", namaSila: "Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan" },
  "empat": { simbol: "Kepala Banteng", namaSila: "Kerakyatan yang Dipimpin oleh Hikmat Kebijaksanaan dalam Permusyawaratan/Perwakilan" },
  "5": { simbol: "Padi dan Kapas", namaSila: "Keadilan Sosial bagi Seluruh Rakyat Indonesia" },
  "kelima": { simbol: "Padi dan Kapas", namaSila: "Keadilan Sosial bagi Seluruh Rakyat Indonesia" },
  "lima": { simbol: "Padi dan Kapas", namaSila: "Keadilan Sosial bagi Seluruh Rakyat Indonesia" },
};

// 7. Hari-Hari Bersejarah Nasional
export const HARI_BESAR_NASIONAL: Record<string, { tanggal: string; nama: string; latarBelakang: string }> = {
  "pendidikan nasional": { tanggal: "2 Mei", nama: "Hari Pendidikan Nasional (Hardiknas)", latarBelakang: "Memperingati hari lahir Ki Hajar Dewantara (Bapak Pendidikan Nasional, pendiri Taman Siswa)." },
  "hardiknas": { tanggal: "2 Mei", nama: "Hari Pendidikan Nasional (Hardiknas)", latarBelakang: "Memperingati hari lahir Ki Hajar Dewantara (2 Mei 1889)." },
  "pahlawan": { tanggal: "10 November", nama: "Hari Pahlawan", latarBelakang: "Memperingati pertempuran sengit di Surabaya pada 10 November 1945 dipimpin oleh Bung Tomo." },
  "kartini": { tanggal: "21 April", nama: "Hari Kartini", latarBelakang: "Memperingati hari lahir R.A. Kartini (21 April 1879), pelopor emansipasi wanita Indonesia." },
  "kebangkitan nasional": { tanggal: "20 Mei", nama: "Hari Kebangkitan Nasional (Harkitnas)", latarBelakang: "Memperingati berdirinya organisasi pergerakan nasional Boedi Oetomo pada 20 Mei 1908." },
  "harkitnas": { tanggal: "20 Mei", nama: "Hari Kebangkitan Nasional", latarBelakang: "Memperingati lahirnya Boedi Oetomo pada 20 Mei 1908." },
  "sumpah pemuda": { tanggal: "28 Oktober", nama: "Hari Sumpah Pemuda", latarBelakang: "Memperingati Kongres Pemuda II tanggal 28 Oktober 1928 yang mengikrarkan satu tanah air, satu bangsa, dan satu bahasa Indonesia." },
  "lahir pancasila": { tanggal: "1 Juni", nama: "Hari Lahir Pancasila", latarBelakang: "Memperingati pidato Ir. Soekarno pada sidang BPUPKI tanggal 1 Juni 1945 yang pertama kali mencetuskan istilah Pancasila." },
  "kesaktian pancasila": { tanggal: "1 Oktober", nama: "Hari Kesaktian Pancasila", latarBelakang: "Diperingati pasca kegagalan Gerakan 30 September (G30S) untuk meneguhkan keteguhan Pancasila." },
  "kemerdekaan": { tanggal: "17 Agustus", nama: "Hari Kemerdekaan RI (HUT RI)", latarBelakang: "Proklamasi Kemerdekaan Republik Indonesia dibacakan oleh Ir. Soekarno didampingi Drs. Moh. Hatta pada 17 Agustus 1945." },
  "guru nasional": { tanggal: "25 November", nama: "Hari Guru Nasional (HGN)", latarBelakang: "Memperingati hari berdirinya Persatuan Guru Republik Indonesia (PGRI) pada 25 November 1945." },
  "guru": { tanggal: "25 November", nama: "Hari Guru Nasional", latarBelakang: "Memperingati berdirinya PGRI pada 25 November 1945." },
  "hari ibu": { tanggal: "22 Desember", nama: "Hari Ibu", latarBelakang: "Memperingati Kongres Perempuan Indonesia I yang diselenggarakan di Yogyakarta pada 22-25 Desember 1928." },
  "pramuka": { tanggal: "14 Agustus", nama: "Hari Pramuka", latarBelakang: "Gerakan Pramuka resmi diperkenalkan kepada rakyat Indonesia pada 14 Agustus 1961." },
  "tni": { tanggal: "5 Oktober", nama: "Hari Tentara Nasional Indonesia (HUT TNI)", latarBelakang: "Memperingati pembentukan Tentara Keamanan Rakyat (TKR) pada 5 Oktober 1945." },
  "bhayangkara": { tanggal: "1 Juli", nama: "Hari Bhayangkara (Kepolisian Negara RI)", latarBelakang: "Penetapan Kepolisian Negara berada langsung di bawah Perdana Menteri pada 1 Juli 1946." },
};

// 8. Rumah Adat Nusantara
export const RUMAH_ADAT: Record<string, { rumah: string; daerah: string }> = {
  "tongkonan": { rumah: "Tongkonan", daerah: "Sulawesi Selatan (Tana Toraja)" },
  "gadang": { rumah: "Rumah Gadang", daerah: "Sumatera Barat (Minangkabau)" },
  "honai": { rumah: "Honai", daerah: "Papua" },
  "bolon": { rumah: "Rumah Bolon", daerah: "Sumatera Utara (Batak)" },
  "joglo": { rumah: "Joglo", daerah: "Jawa Tengah, DI Yogyakarta, dan Jawa Timur" },
  "baileo": { rumah: "Baileo", daerah: "Maluku" },
  "tambi": { rumah: "Tambi", daerah: "Sulawesi Tengah" },
  "lamin": { rumah: "Lamin", daerah: "Kalimantan Timur (Dayak)" },
  "panjang": { rumah: "Rumah Panjang (Betang)", daerah: "Kalimantan Barat / Tengah" },
  "betang": { rumah: "Rumah Betang", daerah: "Kalimantan Tengah" },
  "kebaya": { rumah: "Rumah Kebaya", daerah: "DKI Jakarta (Betawi)" },
  "sasak": { rumah: "Bale Tani (Sasak)", daerah: "Nusa Tenggara Barat (Lombok)" },
};

// 9. Senjata Tradisional
export const SENJATA_TRADISIONAL: Record<string, { senjata: string; daerah: string }> = {
  "rencong": { senjata: "Rencong", daerah: "Aceh" },
  "mandau": { senjata: "Mandau", daerah: "Kalimantan (Suku Dayak)" },
  "kujang": { senjata: "Kujang", daerah: "Jawa Barat (Sunda)" },
  "keris": { senjata: "Keris", daerah: "Jawa" },
  "badik": { senjata: "Badik", daerah: "Sulawesi Selatan (Bugis/Makassar)" },
  "celurit": { senjata: "Celurit", daerah: "Madura (Jawa Timur)" },
  "parang salawaku": { senjata: "Parang Salawaku", daerah: "Maluku" },
  "kariwaya": { senjata: "Kariwaya", daerah: "Maluku" },
};

// 10. Tarian Tradisional
export const TARIAN_TRADISIONAL: Record<string, { tarian: string; daerah: string }> = {
  "saman": { tarian: "Tari Saman", daerah: "Aceh (Suku Gayo)" },
  "seudati": { tarian: "Tari Seudati", daerah: "Aceh" },
  "piring": { tarian: "Tari Piring", daerah: "Sumatera Barat (Minangkabau)" },
  "payung": { tarian: "Tari Payung", daerah: "Sumatera Barat" },
  "tor-tor": { tarian: "Tari Tor-Tor", daerah: "Sumatera Utara (Batak)" },
  "tor tor": { tarian: "Tari Tor-Tor", daerah: "Sumatera Utara (Batak)" },
  "kecak": { tarian: "Tari Kecak", daerah: "Bali" },
  "pendet": { tarian: "Tari Pendet", daerah: "Bali" },
  "jaipong": { tarian: "Tari Jaipong", daerah: "Jawa Barat (Sunda)" },
  "pakarena": { tarian: "Tari Pakarena (Kipas)", daerah: "Sulawesi Selatan (Gowa/Makassar)" },
  "reog": { tarian: "Reog Ponorogo", daerah: "Jawa Timur (Ponorogo)" },
  "serimpi": { tarian: "Tari Serimpi", daerah: "DI Yogyakarta / Jawa Tengah" },
  "legong": { tarian: "Tari Legong", daerah: "Bali" },
  "yospan": { tarian: "Tari Yospan", daerah: "Papua" },
};

// 11. Lapisan Atmosfer Bumi
export const ATMOSFER_BUMI: Record<string, { nama: string; urutan: string; ketinggian: string; fungsi: string }> = {
  "troposfer": {
    nama: "Troposfer",
    urutan: "Lapisan pertama (paling bawah)",
    ketinggian: "0 - 12 km dari permukaan bumi",
    fungsi: "Tempat terjadinya segala fenomena cuaca (hujan, angin, awan, petir, dan badai).",
  },
  "stratosfer": {
    nama: "Stratosfer",
    urutan: "Lapisan kedua",
    ketinggian: "12 - 50 km dari permukaan bumi",
    fungsi: "Terdapat lapisan ozon (O3) penyerap radiasi ultraviolet (UV), serta jalur terbang pesawat jet komersial.",
  },
  "mesosfer": {
    nama: "Mesosfer",
    urutan: "Lapisan ketiga",
    ketinggian: "50 - 85 km dari permukaan bumi",
    fungsi: "Melindungi bumi dengan membakar habis meteor / benda angkasa luar yang jatuh ke bumi; memiliki suhu terdingin (hingga -100°C).",
  },
  "termosfer": {
    nama: "Termosfer (Ionosfer)",
    urutan: "Lapisan keempat",
    ketinggian: "85 - 500 km dari permukaan bumi",
    fungsi: "Tempat terjadinya proses ionisasi gas, memantulkan gelombang radio untuk komunikasi jarak jauh, dan tempat munculnya fenomena Aurora.",
  },
  "ionosfer": {
    nama: "Ionosfer (Termosfer)",
    urutan: "Lapisan keempat",
    ketinggian: "85 - 500 km dari permukaan bumi",
    fungsi: "Memantulkan gelombang radio untuk telekomunikasi serta tempat terjadinya fenomena Aurora (Borealis dan Australis).",
  },
  "eksosfer": {
    nama: "Eksosfer",
    urutan: "Lapisan kelima (terluar)",
    ketinggian: "Di atas 500 km dari permukaan bumi",
    fungsi: "Lapisan atmosfer terluar yang berbatasan langsung dengan ruang angkasa, tempat mengorbitnya satelit buatan bumi.",
  },
};

// 11b. Instrumen Gamelan (dibedakan berdasarkan ciri bentuk, bahan, resonator, & cara main)
export interface GamelanInstrumentSpec {
  name: string;
  aliases: RegExp;
  positive: Array<[RegExp, number]>;
  contradict: RegExp[];
  minScore: number;
  explanation: string;
}

export const GAMELAN_INSTRUMENTS: GamelanInstrumentSpec[] = [
  {
    name: "Saron",
    aliases: /\bsaron\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\b/i, 2],
      [/\b(?:logam|perunggu|kuningan|besi)\b/i, 2],
      [/\b(?:rancakan|kotak\s+kayu|pangkon)\b/i, 2],
      [/\b(?:dipukul|pemukul|tabuh)\b/i, 1],
      [/\b(?:melodi\s+pokok|balungan)\b/i, 2],
      [/\b(?:sedang|barung)\b/i, 1],
    ],
    contradict: [
      /\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris|berderet\s+dua)\b/i,
      /\bbilah(?:-bilah)?\s+kayu\b/i,
      /\b(?:tabung\s+resonator|resonator\s+bambu|digantung\s+tali)\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|berdawai|bersenar|senar|dawai)\b/i,
      /\b(?:ukuran\s+besar|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+besar|paling\s+besar|terbesar|oktaf\s+rendah|beroktaf\s+rendah|nada\s+rendah|bernada\s+rendah|paling\s+rendah)\b/i,
      /\b(?:ukuran\s+kecil|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+kecil|paling\s+kecil|terkecil|oktaf\s+tinggi|beroktaf\s+tinggi|nada\s+tinggi|bernada\s+tinggi|paling\s+tinggi)\b/i,
    ],
    minScore: 4,
    explanation: "Saron adalah instrumen gamelan balungan berupa bilah-bilah logam/perunggu yang diletakkan di atas rancakan kayu dan dimainkan dengan dipukul menggunakan tabuh kayu.",
  },
  {
    name: "Demung",
    aliases: /\bdemung\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\b/i, 2],
      [/\b(?:logam|perunggu|kuningan|besi)\b/i, 2],
      [/\b(?:rancakan|kotak\s+kayu|pangkon)\b/i, 1],
      [/\b(?:ukuran\s+besar|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+besar|paling\s+besar|terbesar|oktaf\s+rendah|beroktaf\s+rendah|nada\s+rendah|bernada\s+rendah|paling\s+rendah)\b/i, 3],
      [/\b(?:balungan|dipukul)\b/i, 1],
    ],
    contradict: [
      /\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris)\b/i,
      /\bbilah(?:-bilah)?\s+kayu\b/i,
      /\b(?:tabung\s+resonator|digantung|ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar)\b/i,
      /\b(?:ukuran\s+kecil|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+kecil|oktaf\s+tinggi|beroktaf\s+tinggi|nada\s+tinggi|bernada\s+tinggi|paling\s+tinggi)\b/i,
    ],
    minScore: 6,
    explanation: "Demung adalah anggota keluarga saron berbilah logam paling besar dengan nada paling rendah (satu oktaf di bawah saron barung).",
  },
  {
    name: "Peking",
    aliases: /\b(?:peking|saron\s+panerus)\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\b/i, 2],
      [/\b(?:logam|perunggu|kuningan|besi)\b/i, 2],
      [/\b(?:rancakan|kotak\s+kayu|pangkon)\b/i, 1],
      [/\b(?:ukuran\s+kecil|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+kecil|paling\s+kecil|terkecil|oktaf\s+tinggi|beroktaf\s+tinggi|nada\s+tinggi|bernada\s+tinggi|paling\s+tinggi|pemukul\s+tanduk)\b/i, 3],
      [/\b(?:balungan|dipukul)\b/i, 1],
    ],
    contradict: [
      /\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris)\b/i,
      /\bbilah(?:-bilah)?\s+kayu\b/i,
      /\b(?:tabung\s+resonator|digantung|ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar)\b/i,
      /\b(?:ukuran\s+besar|bilah(?:\s+(?:logam|perunggu|kuningan|besi))?\s+besar|oktaf\s+rendah|beroktaf\s+rendah|nada\s+rendah|bernada\s+rendah|paling\s+rendah)\b/i,
    ],
    minScore: 6,
    explanation: "Peking (saron panerus) adalah anggota keluarga saron berbilah logam paling kecil dengan nada paling tinggi.",
  },
  {
    name: "Bonang",
    aliases: /\bbonang\b/i,
    positive: [
      [/\b(?:pencon|pencu|periuk|ceret|mangkuk\s+logam)\b/i, 3],
      [/\b(?:kecil|berderet|dua\s+baris|dua\s+deret|plangkan)\b/i, 2],
      [/\b(?:dua\s+pemukul|pemukul\s+berlilit|tabuh\s+berlilit|dipukul)\b/i, 1],
    ],
    contradict: [
      /\bbilah(?:-bilah)?\b/i,
      /\b(?:digantung\s+vertikal|paling\s+besar|terbesar|bergaung)\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar|tabung\s+resonator)\b/i,
    ],
    minScore: 5,
    explanation: "Bonang adalah instrumen gamelan berupa pencon-pencon logam kecil (mirip periuk/gong kecil) yang tersusun berderet dua baris dan dipukul dengan dua pemukul berlilit tali.",
  },
  {
    name: "Slenthem",
    aliases: /\bslenthem\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\b/i, 2],
      [/\b(?:logam|perunggu|tipis|lebar)\b/i, 1],
      [/\b(?:tabung\s+resonator|bumbung|silinder\s+resonator|resonator\s+bambu)\b/i, 3],
      [/\b(?:nada\s+rendah|paling\s+rendah|dengung|balungan|gender\s+panembung)\b/i, 2],
    ],
    contradict: [
      /\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris)\b/i,
      /\bbilah(?:-bilah)?\s+kayu\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar)\b/i,
    ],
    minScore: 6,
    explanation: "Slenthem adalah instrumen gamelan berbilah logam tipis yang digantung di atas tabung resonator dan menghasilkan nada rendah yang berdengung.",
  },
  {
    name: "Gender",
    aliases: /\bgender\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\b/i, 2],
      [/\b(?:logam|perunggu|tipis)\b/i, 1],
      [/\b(?:tabung\s+resonator|bumbung|resonator\s+bambu)\b/i, 3],
      [/\b(?:digantung|tali|senar|dua\s+tabuh|tabuh\s+bundar)\b/i, 2],
    ],
    contradict: [
      /\b(?:pencon|pencu|periuk|mangkuk|ceret|dua\s+baris)\b/i,
      /\bbilah(?:-bilah)?\s+kayu\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|nada\s+paling\s+rendah|balungan)\b/i,
    ],
    minScore: 6,
    explanation: "Gender adalah instrumen gamelan berupa bilah-bilah logam tipis yang digantung dengan tali di atas tabung resonator bambu/seng dan dimainkan dengan dua tabuh bundar.",
  },
  {
    name: "Gambang",
    aliases: /\bgambang\b/i,
    positive: [
      [/\bbilah(?:-bilah)?\s+kayu\b/i, 4],
      [/\b(?:gerobogan|kotak\s+kayu|kayu\s+jati)\b/i, 2],
      [/\b(?:dipukul|dua\s+tabuh|dua\s+pemukul)\b/i, 1],
    ],
    contradict: [
      /\b(?:logam|perunggu|kuningan|besi|pencon|pencu|periuk|tabung\s+resonator)\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar)\b/i,
    ],
    minScore: 4,
    explanation: "Gambang adalah instrumen gamelan berbilah kayu yang disusun di atas kotak kayu (gerobogan) dan dimainkan dengan dua pemukul.",
  },
  {
    name: "Gong",
    aliases: /\bgong(?:\s+ageng)?\b/i,
    positive: [
      [/\b(?:pencon|pencu|bundar\s+besar|gong)\b/i, 2],
      [/\b(?:paling\s+besar|terbesar|besar)\b/i, 2],
      [/\b(?:digantung|vertikal)\b/i, 2],
      [/\b(?:bergaung|dalam|rendah|akhir\s+kalimat|penutup)\b/i, 2],
    ],
    contradict: [
      /\b(?:bilah(?:-bilah)?|dua\s+baris|berderet|lebih\s+kecil\s+dari\s+gong|kecil)\b/i,
      /\b(?:ditepak|membran|kulit|digesek|ditiup|dipetik|dawai|senar|tabung\s+resonator)\b/i,
    ],
    minScore: 5,
    explanation: "Gong (gong ageng) adalah instrumen gamelan berbentuk pencon logam paling besar yang digantung vertikal dan menghasilkan bunyi rendah bergaung sebagai penutup gending.",
  },
  {
    name: "Kendang",
    aliases: /\b(?:kendang|gendang)\b/i,
    positive: [
      [/\b(?:membran|kulit|tabung\s+kayu\s+berongga)\b/i, 3],
      [/\b(?:ditepak|telapak\s+tangan|tangan)\b/i, 2],
      [/\b(?:pengatur\s+tempo|mengatur\s+tempo|irama|pemimpin\s+irama)\b/i, 3],
    ],
    contradict: [
      /\b(?:bilah(?:-bilah)?|pencon|pencu|logam|perunggu|kuningan|digesek|ditiup|dipetik|dawai|senar)\b/i,
    ],
    minScore: 4,
    explanation: "Kendang adalah instrumen gamelan bermembran kulit yang dimainkan dengan ditepak menggunakan tangan untuk mengatur tempo dan irama.",
  },
  {
    name: "Rebab",
    aliases: /\brebab\b/i,
    positive: [
      [/\b(?:digesek|gesek)\b/i, 4],
      [/\b(?:dawai|berdawai|senar|bersenar|dua\s+dawai|dua\s+senar)\b/i, 3],
    ],
    contradict: [
      /\b(?:bilah(?:-bilah)?|pencon|pencu|dipukul|ditepak|ditiup|dipetik|membran|kulit)\b/i,
    ],
    minScore: 5,
    explanation: "Rebab adalah instrumen gamelan berdawai dua yang dimainkan dengan cara digesek.",
  },
  {
    name: "Suling",
    aliases: /\bsuling\b/i,
    positive: [
      [/\b(?:ditiup|tiup)\b/i, 4],
      [/\b(?:bambu|berlubang)\b/i, 2],
    ],
    contradict: [
      /\b(?:bilah(?:-bilah)?|pencon|pencu|dipukul|ditepak|digesek|dipetik|dawai|senar|logam|perunggu|kulit)\b/i,
    ],
    minScore: 5,
    explanation: "Suling adalah instrumen gamelan tiup dari bambu berlubang yang dimainkan dengan cara ditiup.",
  },
  {
    name: "Siter",
    aliases: /\b(?:siter|celempung)\b/i,
    positive: [
      [/\b(?:dipetik|petik)\b/i, 4],
      [/\b(?:dawai|berdawai|senar|bersenar|kawat)\b/i, 3],
    ],
    contradict: [
      /\b(?:bilah(?:-bilah)?|pencon|pencu|dipukul|ditepak|digesek|ditiup|kulit|membran)\b/i,
    ],
    minScore: 5,
    explanation: "Siter/celempung adalah instrumen gamelan berdawai yang dimainkan dengan cara dipetik.",
  },
];

export function solveGamelanInstrumentByTraits(
  clean: string,
  options?: Record<string, string>
): MathResult | null {
  const hasOptions = Boolean(options && Object.keys(options).length > 0);
  const scored: Array<{ spec: GamelanInstrumentSpec; score: number }> = [];

  for (const spec of GAMELAN_INSTRUMENTS) {
    // When MCQ options are present, restrict scoring to instruments offered as options
    if (hasOptions) {
      const presentInOptions = Object.values(options!).some((v) => spec.aliases.test(v));
      if (!presentInOptions) continue;
    }
    if (spec.contradict.some((re) => re.test(clean))) continue;
    let score = 0;
    for (const [re, weight] of spec.positive) {
      if (re.test(clean)) score += weight;
    }
    if (score >= spec.minScore) {
      scored.push({ spec, score });
    }
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);
  // Require a strictly unique winner; if tied, abstain and escalate to DeepSeek
  if (scored.length > 1 && scored[0].score === scored[1].score) return null;

  const winner = scored[0].spec;
  return formatOptionAnswer(winner.name, winner.explanation, "BUDAYA / SENI MUSIK", options);
}

// 12. Pasangan Kata Baku EBI (KBBI)
export const KATA_BAKU_EBI: Record<string, { baku: string; tidakBaku: string }> = {
  "apotik": { baku: "Apotek", tidakBaku: "Apotik" },
  "apotek": { baku: "Apotek", tidakBaku: "Apotik" },
  "praktek": { baku: "Praktik", tidakBaku: "Praktek" },
  "praktik": { baku: "Praktik", tidakBaku: "Praktek" },
  "nasehat": { baku: "Nasihat", tidakBaku: "Nasehat" },
  "nasihat": { baku: "Nasihat", tidakBaku: "Nasehat" },
  "ijin": { baku: "Izin", tidakBaku: "Ijin" },
  "izin": { baku: "Izin", tidakBaku: "Ijin" },
  "antri": { baku: "Antre", tidakBaku: "Antri" },
  "antre": { baku: "Antre", tidakBaku: "Antri" },
  "resiko": { baku: "Risiko", tidakBaku: "Resiko" },
  "risiko": { baku: "Risiko", tidakBaku: "Resiko" },
  "obyek": { baku: "Objek", tidakBaku: "Obyek" },
  "objek": { baku: "Objek", tidakBaku: "Obyek" },
  "subyek": { baku: "Subjek", tidakBaku: "Subyek" },
  "subjek": { baku: "Subjek", tidakBaku: "Subyek" },
  "kaos": { baku: "Kaus", tidakBaku: "Kaos" },
  "kaus": { baku: "Kaus", tidakBaku: "Kaos" },
  "jaman": { baku: "Zaman", tidakBaku: "Jaman" },
  "zaman": { baku: "Zaman", tidakBaku: "Jaman" },
  "kwalitas": { baku: "Kualitas", tidakBaku: "Kwalitas" },
  "kualitas": { baku: "Kualitas", tidakBaku: "Kwalitas" },
  "kwantitas": { baku: "Kuantitas", tidakBaku: "Kwantitas" },
  "kuantitas": { baku: "Kuantitas", tidakBaku: "Kwantitas" },
  "jadual": { baku: "Jadwal", tidakBaku: "Jadual" },
  "jadwal": { baku: "Jadwal", tidakBaku: "Jadual" },
  "analisa": { baku: "Analisis", tidakBaku: "Analisa" },
  "analisis": { baku: "Analisis", tidakBaku: "Analisa" },
  "diagnosa": { baku: "Diagnosis", tidakBaku: "Diagnosa" },
  "diagnosis": { baku: "Diagnosis", tidakBaku: "Diagnosa" },
  "sistim": { baku: "Sistem", tidakBaku: "Sistim" },
  "sistem": { baku: "Sistem", tidakBaku: "Sistim" },
  "aktifitas": { baku: "Aktivitas", tidakBaku: "Aktifitas" },
  "aktivitas": { baku: "Aktivitas", tidakBaku: "Aktifitas" },
  "efektifitas": { baku: "Efektivitas", tidakBaku: "Efektifitas" },
  "efektivitas": { baku: "Efektivitas", tidakBaku: "Efektifitas" },
  "sekedar": { baku: "Sekadar", tidakBaku: "Sekedar" },
  "sekadar": { baku: "Sekadar", tidakBaku: "Sekedar" },
  "faham": { baku: "Paham", tidakBaku: "Faham" },
  "paham": { baku: "Paham", tidakBaku: "Faham" },
  "berfikir": { baku: "Berpikir", tidakBaku: "Berfikir" },
  "berpikir": { baku: "Berpikir", tidakBaku: "Berfikir" },
  "merubah": { baku: "Mengubah", tidakBaku: "Merubah" },
  "mengubah": { baku: "Mengubah", tidakBaku: "Merubah" },
  "standarisasi": { baku: "Standardisasi", tidakBaku: "Standarisasi" },
  "standardisasi": { baku: "Standardisasi", tidakBaku: "Standarisasi" },
  "trampil": { baku: "Terampil", tidakBaku: "Trampil" },
  "terampil": { baku: "Terampil", tidakBaku: "Trampil" },
  "lobang": { baku: "Lubang", tidakBaku: "Lobang" },
  "lubang": { baku: "Lubang", tidakBaku: "Lobang" },
  "nafas": { baku: "Napas", tidakBaku: "Nafas" },
  "napas": { baku: "Napas", tidakBaku: "Nafas" },
  "hisap": { baku: "Isap", tidakBaku: "Hisap" },
  "isap": { baku: "Isap", tidakBaku: "Hisap" },
  "hutang": { baku: "Utang", tidakBaku: "Hutang" },
  "utang": { baku: "Utang", tidakBaku: "Hutang" },
  "silahkan": { baku: "Silakan", tidakBaku: "Silahkan" },
  "silakan": { baku: "Silakan", tidakBaku: "Silahkan" },
  "perduli": { baku: "Peduli", tidakBaku: "Perduli" },
  "peduli": { baku: "Peduli", tidakBaku: "Perduli" },
  "cinderamata": { baku: "Cenderamata", tidakBaku: "Cinderamata" },
  "cenderamata": { baku: "Cenderamata", tidakBaku: "Cinderamata" },
  "atlit": { baku: "Atlet", tidakBaku: "Atlit" },
  "atlet": { baku: "Atlet", tidakBaku: "Atlit" },
  "cengkeh": { baku: "Cengkih", tidakBaku: "Cengkeh" },
  "cengkih": { baku: "Cengkih", tidakBaku: "Cengkeh" },
  "cabe": { baku: "Cabai", tidakBaku: "Cabe" },
  "cabai": { baku: "Cabai", tidakBaku: "Cabe" },
  "duren": { baku: "Durian", tidakBaku: "Duren" },
  "durian": { baku: "Durian", tidakBaku: "Duren" },
  "pondasi": { baku: "Fondasi", tidakBaku: "Pondasi" },
  "fondasi": { baku: "Fondasi", tidakBaku: "Pondasi" },
};

// 13. 7 Besaran Pokok & Satuan Internasional (SI) - Jembatan: JIWA SMP
export const BESARAN_POKOK_SI: Record<string, { besaran: string; satuanSI: string; lambang: string }> = {
  "panjang": { besaran: "Panjang", satuanSI: "meter", lambang: "m" },
  "massa": { besaran: "Massa", satuanSI: "kilogram", lambang: "kg" },
  "waktu": { besaran: "Waktu", satuanSI: "sekon (detik)", lambang: "s" },
  "suhu": { besaran: "Suhu", satuanSI: "Kelvin", lambang: "K" },
  "kuat arus": { besaran: "Kuat Arus Listrik", satuanSI: "ampere", lambang: "A" },
  "arus listrik": { besaran: "Kuat Arus Listrik", satuanSI: "ampere", lambang: "A" },
  "intensitas cahaya": { besaran: "Intensitas Cahaya", satuanSI: "candela", lambang: "cd" },
  "jumlah zat": { besaran: "Jumlah Zat", satuanSI: "mol", lambang: "mol" },
};

// 14. Penemu Terkenal Dunia (Inventors)
export const PENEMU_DUNIA: Record<string, { penemu: string; penemuan: string; info: string }> = {
  "lampu pijar": { penemu: "Thomas Alva Edison", penemuan: "Lampu Pijar", info: "Lampu pijar praktis komersial pertama dikembangkan oleh Thomas Alva Edison pada tahun 1879." },
  "lampu": { penemu: "Thomas Alva Edison", penemuan: "Lampu Pijar", info: "Lampu pijar listrik ditemukan dan disempurnakan oleh Thomas Alva Edison." },
  "telepon": { penemu: "Alexander Graham Bell", penemuan: "Telepon", info: "Telepon pertama kali dipatenkan oleh Alexander Graham Bell pada tahun 1876." },
  "telpon": { penemu: "Alexander Graham Bell", penemuan: "Telepon", info: "Telepon pertama kali dipatenkan oleh Alexander Graham Bell pada tahun 1876." },
  "radio": { penemu: "Guglielmo Marconi", penemuan: "Radio (Telegrafi Nirkabel)", info: "Sistem telegrafi nirkabel/radio ditemukan oleh Guglielmo Marconi (peraih Nobel Fisika 1909)." },
  "mesin uap": { penemu: "James Watt", penemuan: "Mesin Uap Modern", info: "Mesin uap modern disempurnakan oleh James Watt, memicu terjadinya Revolusi Industri." },
  "penisilin": { penemu: "Alexander Fleming", penemuan: "Antibiotik Penisilin", info: "Antibiotik penisilin pertama kali ditemukan oleh Sir Alexander Fleming pada tahun 1928 dari jamur Penicillium notatum." },
  "antibiotik": { penemu: "Alexander Fleming", penemuan: "Antibiotik Penisilin", info: "Antibiotik penisilin pertama kali ditemukan oleh Alexander Fleming pada tahun 1928." },
  "pesawat terbang": { penemu: "Wright Bersaudara (Wilbur & Orville Wright)", penemuan: "Pesawat Terbang Bermotor", info: "Penerbangan pesawat bermotor pertama yang terkontrol berhasil dilakukan oleh Wright Bersaudara pada 17 Desember 1903." },
  "pesawat": { penemu: "Wright Bersaudara (Wilbur & Orville Wright)", penemuan: "Pesawat Terbang Bermotor", info: "Wright Bersaudara (Orville dan Wilbur Wright) menciptakan pesawat terbang bermotor pertama." },
  "dinamit": { penemu: "Alfred Nobel", penemuan: "Dinamit", info: "Dinamit ditemukan oleh Alfred Nobel (yang kemudian mewariskan kekayaannya untuk Hadiah Nobel)." },
  "komputer": { penemu: "Charles Babbage", penemuan: "Komputer Mekanik (Bapak Komputer)", info: "Charles Babbage dijuluki sebagai 'Bapak Komputer' berkat perancangan mesin hitung mekanik Difference Engine & Analytical Engine." },
  "televisi": { penemu: "John Logie Baird", penemuan: "Televisi Mekanik", info: "Televisi mekanik pertama kali didemonstrasikan oleh John Logie Baird pada tahun 1926." },
  "baterai": { penemu: "Alessandro Volta", penemuan: "Baterai Listrik (Voltaic Pile)", info: "Baterai kimia listrik pertama (Voltaic Pile) ditemukan oleh Alessandro Volta pada tahun 1800." },
  "vaksin cacar": { penemu: "Edward Jenner", penemuan: "Vaksin Cacar (Bapak Imunologi)", info: "Edward Jenner menemukan vaksin cacar (smallpox) pertama pada tahun 1796." },
  "vaksin": { penemu: "Edward Jenner", penemuan: "Vaksin Cacar", info: "Edward Jenner dijuluki sebagai pelopor vaksinasi modern dan Bapak Imunologi." },
  "tabel periodik": { penemu: "Dmitri Mendeleev", penemuan: "Tabel Periodik Unsur", info: "Tabel periodik unsur kimia pertama kali disusun berdasarkan kenaikan massa atom oleh Dmitri Mendeleev pada tahun 1869." },
  "hukum gravitasi": { penemu: "Sir Isaac Newton", penemuan: "Hukum Gravitasi Universal", info: "Hukum gravitasi universal dan hukum gerak dirumuskan oleh Sir Isaac Newton." },
  "gravitasi": { penemu: "Sir Isaac Newton", penemuan: "Hukum Gravitasi Universal", info: "Hukum gravitasi universal dan hukum gerak dirumuskan oleh Sir Isaac Newton." },
  "teori relativitas": { penemu: "Albert Einstein", penemuan: "Teori Relativitas (Khusus & Umum)", info: "Teori relativitas khusus dan umum serta rumus kesetaraan massa-energi (E = mc²) dirumuskan oleh Albert Einstein." },
  "mikroskop": { penemu: "Antonie van Leeuwenhoek & Zacharias Janssen", penemuan: "Mikroskop", info: "Mikroskop pertama dibuat oleh Zacharias Janssen, dan disempurnakan oleh Antonie van Leeuwenhoek (Bapak Mikrobiologi)." },
  "termometer": { penemu: "Galileo Galilei / Daniel Gabriel Fahrenheit", penemuan: "Termometer", info: "Termoskop awal diciptakan oleh Galileo Galilei, disempurnakan termometer air raksa oleh Fahrenheit." },
  "mobil": { penemu: "Karl Benz", penemuan: "Mobil Bertenaga Bensin", info: "Mobil pertama bertenaga bensin (Motorwagen) dipatenkan oleh Karl Benz pada tahun 1886." },
};



// 16. Mata Uang Dunia
export const MATA_UANG_DUNIA: Record<string, { negara: string; mataUang: string; kode: string }> = {
  "jepang": { negara: "Jepang", mataUang: "Yen", kode: "JPY" },
  "korea selatan": { negara: "Korea Selatan", mataUang: "Won", kode: "KRW" },
  "korsel": { negara: "Korea Selatan", mataUang: "Won", kode: "KRW" },
  "tiongkok": { negara: "Tiongkok / China", mataUang: "Yuan (Renminbi)", kode: "CNY" },
  "china": { negara: "China / Tiongkok", mataUang: "Yuan (Renminbi)", kode: "CNY" },
  "inggris": { negara: "Inggris (Britania Raya)", mataUang: "Poundsterling", kode: "GBP" },
  "britania": { negara: "Britania Raya", mataUang: "Poundsterling", kode: "GBP" },
  "arab saudi": { negara: "Arab Saudi", mataUang: "Riyal", kode: "SAR" },
  "uni emirat arab": { negara: "Uni Emirat Arab (UEA)", mataUang: "Dirham", kode: "AED" },
  "uea": { negara: "Uni Emirat Arab", mataUang: "Dirham", kode: "AED" },
  "india": { negara: "India", mataUang: "Rupee", kode: "INR" },
  "rusia": { negara: "Rusia", mataUang: "Rubel", kode: "RUB" },
  "malaysia": { negara: "Malaysia", mataUang: "Ringgit", kode: "MYR" },
  "thailand": { negara: "Thailand", mataUang: "Baht", kode: "THB" },
  "filipina": { negara: "Filipina", mataUang: "Peso", kode: "PHP" },
  "vietnam": { negara: "Vietnam", mataUang: "Dong", kode: "VND" },
  "amerika serikat": { negara: "Amerika Serikat (AS)", mataUang: "Dolar AS (US Dollar)", kode: "USD" },
  "amerika": { negara: "Amerika Serikat", mataUang: "Dolar AS", kode: "USD" },
  "australia": { negara: "Australia", mataUang: "Dolar Australia", kode: "AUD" },
  "singapura": { negara: "Singapura", mataUang: "Dolar Singapura", kode: "SGD" },
  "jerman": { negara: "Jerman (Uni Eropa)", mataUang: "Euro", kode: "EUR" },
  "prancis": { negara: "Prancis (Uni Eropa)", mataUang: "Euro", kode: "EUR" },
  "italia": { negara: "Italia (Uni Eropa)", mataUang: "Euro", kode: "EUR" },
  "belanda": { negara: "Belanda (Uni Eropa)", mataUang: "Euro", kode: "EUR" },
  "turki": { negara: "Turki", mataUang: "Lira", kode: "TRY" },
  "mesir": { negara: "Mesir", mataUang: "Pound Mesir", kode: "EGP" },
  "afrika selatan": { negara: "Afrika Selatan", mataUang: "Rand", kode: "ZAR" },
  "brasil": { negara: "Brasil", mataUang: "Real", kode: "BRL" },
};

// 17. Sinonim & Antonim Klasik TPA / CPNS
export const SINONIM_ANTONIM_TPA: Record<string, { kata: string; sinonim: string; antonim: string; definisi: string }> = {
  "epilog": { kata: "Epilog", sinonim: "Penutup / Bagian akhir", antonim: "Prolog (Pembuka)", definisi: "Epilog adalah bagian penutup pada karya sastra/sandiwara yang menyampaikan kesimpulan." },
  "prolog": { kata: "Prolog", sinonim: "Pembuka / Pengantar", antonim: "Epilog (Penutup)", definisi: "Prolog adalah kata pendahuluan atau pengantar dalam drama/karya sastra." },
  "nomaden": { kata: "Nomaden", sinonim: "Berpindah-pindah / Mengembara", antonim: "Menetap (Sedenter)", definisi: "Nomaden adalah pola hidup berpindah-pindah tempat tanpa tempat tinggal tetap." },
  "imigrasi": { kata: "Imigrasi", sinonim: "Perpindahan masuk", antonim: "Emigrasi (Perpindahan keluar)", definisi: "Imigrasi adalah perpindahan penduduk masuk ke dalam suatu negara asing untuk menetap." },
  "emigrasi": { kata: "Emigrasi", sinonim: "Perpindahan keluar", antonim: "Imigrasi (Perpindahan masuk)", definisi: "Emigrasi adalah perpindahan penduduk keluar dari tanah airnya menuju negara lain." },
  "prominen": { kata: "Prominen", sinonim: "Terkemuka / Kondang / Beken", antonim: "Biasa / Rendah / Terbelakang", definisi: "Prominen bermakna terkemuka, menonjol, atau tersohor di bidangnya." },
  "residu": { kata: "Residu", sinonim: "Sisa / Ampas / Endapan", antonim: "Hasil utama / Inti", definisi: "Residu adalah sisa atau ampas yang tertinggal setelah proses penyaringan atau reaksi kimia." },
  "abolisi": { kata: "Abolisi", sinonim: "Penghapusan proses hukum", antonim: "Tuntutan / Dakwaan", definisi: "Abolisi adalah hak presiden untuk menghentikan atau meniadakan penuntutan pidana." },
  "amnesti": { kata: "Amnesti", sinonim: "Pengampunan umum", antonim: "Penghukuman", definisi: "Amnesti adalah pengampunan atau penghapusan hukuman yang diberikan presiden kepada sekelompok orang." },
  "grasi": { kata: "Grasi", sinonim: "Pengampunan hukuman pidana", antonim: "Eksekusi hukuman", definisi: "Grasi adalah wewenang presiden untuk memberikan pemotongan atau pengampunan hukuman pidana." },
  "rehabilitasi": { kata: "Rehabilitasi", sinonim: "Pemulihan nama baik dan kehormatan", antonim: "Pencemaran nama baik", definisi: "Rehabilitasi adalah pemulihan hak, kedudukan, dan nama baik seseorang oleh negara." },
  "friksi": { kata: "Friksi", sinonim: "Pergesekan / Perselisihan", antonim: "Perdamaian / Kerukunan", definisi: "Friksi secara harfiah berarti pergeseran/gesekan, kiasannya bermakna perpecahan atau perselisihan." },
  "fusi": { kata: "Fusi", sinonim: "Penggabungan / Peleburan", antonim: "Pemisahan / Disintegrasi", definisi: "Fusi adalah penggabungan atau peleburan beberapa badan/partai menjadi satu kesatuan." },
  "insidental": { kata: "Insidental", sinonim: "Sewaktu-waktu / Khusus", antonim: "Rutin / Teratur / Kontinu", definisi: "Insidental terjadi hanya pada kesempatan atau peristiwa tertentu saja, tidak berkala." },
  "sporadis": { kata: "Sporadis", sinonim: "Jarang / Kadang-kadang / Tidak menentu", antonim: "Kerap / Rutin / Terus-menerus", definisi: "Sporadis terjadi di sana-sini dalam keadaan terpisah-pisah dan tidak beraturan." },
  "otentik": { kata: "Otentik (Autentik)", sinonim: "Asli / Sah / Tulen", antonim: "Palsu / Tiruan / Imitasi", definisi: "Otentik bermakna dapat dipercaya, asli, sah, dan sesuai bukti aslinya." },
  "autentik": { kata: "Autentik", sinonim: "Asli / Sah / Tulen", antonim: "Palsu / Tiruan / Imitasi", definisi: "Autentik bermakna asli dan sah menurut ketentuan." },
  "konvergen": { kata: "Konvergen", sinonim: "Memusat / Mengumpul", antonim: "Divergen (Menyebar)", definisi: "Konvergen bersifat memusat ke satu titik temu." },
  "divergen": { kata: "Divergen", sinonim: "Menyebar / Memisah", antonim: "Konvergen (Memusat)", definisi: "Divergen bersifat menyebar atau bercabang ke berbagai arah." },
  "progresif": { kata: "Progresif", sinonim: "Maju / Berkembang", antonim: "Regresif (Mundur)", definisi: "Progresif berhaluan maju ke arah perbaikan atau tingkatan yang lebih tinggi." },
  "regresif": { kata: "Regresif", sinonim: "Mundur / Menyusut", antonim: "Progresif (Maju)", definisi: "Regresif bersifat mundur atau mengalami kemunduran ke tahap sebelumnya." },
  "statis": { kata: "Statis", sinonim: "Diam / Tetap / Tak bergerak", antonim: "Dinamis (Bergerak maju)", definisi: "Statis dalam keadaan diam, seimbang, dan tidak mengalami perubahan." },
  "dinamis": { kata: "Dinamis", sinonim: "Penuh energi / Bergerak aktif", antonim: "Statis (Diam)", definisi: "Dinamis penuh semangat dan bertenaga serta selalu bergerak atau menyesuaikan diri." },
  "skeptis": { kata: "Skeptis", sinonim: "Ragu-ragu / Kurang percaya", antonim: "Yakin / Optimis / Percaya", definisi: "Skeptis memandang sesuatu dengan rasa ragu-ragu dan tidak mudah percaya." },
  "maya": { kata: "Maya", sinonim: "Semu / Khayalan / Virtual", antonim: "Nyata / Konkret / Riil", definisi: "Maya bermakna hanya ada dalam angan-angan atau semu." },
  "mangkus": { kata: "Mangkus", sinonim: "Efektif / Mujarab / Berhasil guna", antonim: "Gagal / Sia-sia / Tidak mangkus", definisi: "Dalam KBBI, mangkus berarti mujarab, ampuh, efektif, atau berhasil guna (sering dipadukan: 'mangkus dan sangkil' = efektif dan efisien)." },
  "sangkil": { kata: "Sangkil", sinonim: "Efisien / Berdaya guna / Tepat guna", antonim: "Boros / Tidak berdaya guna", definisi: "Dalam KBBI, sangkil berarti berdaya guna, tepat guna, atau efisien (mangkus dan sangkil = efektif dan efisien)." },
  "insinuasi": { kata: "Insinuasi", sinonim: "Sindiran / Tuduhan tersembunyi", antonim: "Terus terang / Keterusterangan", definisi: "Insinuasi adalah sindiran atau tuduhan tersembunyi yang tidak disampaikan secara terang-terangan." },
  "nadir": { kata: "Nadir", sinonim: "Titik terendah / Dasar", antonim: "Zenit (Titik puncak)", definisi: "Nadir adalah titik paling rendah di bola langit, kebalikan langsung dari zenit." },
  "zenit": { kata: "Zenit", sinonim: "Titik puncak / Puncak tertinggi", antonim: "Nadir (Titik terendah)", definisi: "Zenit adalah titik di langit yang berada tepat tegak lurus di atas pengamat (titik puncak)." },
  "galat": { kata: "Galat", sinonim: "Kekeliruan / Kesalahan / Eror", antonim: "Kebenaran / Ketepatan / Akurasi", definisi: "Galat bermakna kekeliruan, salah hitung, atau eror." },
  "anulir": { kata: "Anulir", sinonim: "Membatalkan / Meniadakan", antonim: "Mengesahkan / Menetapkan", definisi: "Anulir berarti menganggap tidak sah atau membatalkan keputusan." },
  "eviksi": { kata: "Eviksi", sinonim: "Pengusiran / Perampasan hak", antonim: "Penerimaan / Pemberian hak", definisi: "Eviksi adalah perampasan hak milik atau pengusiran secara hukum." },
};

// ============================================================================
// HELPER FOR MULTIPLE CHOICE OPTION MATCHING
// ============================================================================

export function formatOptionAnswer(
  baseAnswer: string,
  explanation: string,
  category: string,
  options?: Record<string, string>
): MathResult {
  if (options && Object.keys(options).length > 0) {
    const cleanBase = baseAnswer.toLowerCase();
    const matchedKeys: string[] = [];
    const matchedItems: { key: string; val: string }[] = [];

    // Split baseAnswer into individual entities if it contains multiple entities (comma, " dan ", " and ")
    const rawEntities = baseAnswer
      .split(/,\s*|\s+dan\s+|\s+and\s+/)
      .map((e) => e.trim().toLowerCase())
      .filter((e) => e.length > 0);

    for (const [key, val] of Object.entries(options)) {
      const cleanVal = val.toLowerCase().trim();
      const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const isWordMatch = (container: string, word: string) => {
        if (!container || !word) return false;
        if (container === word) return true;
        return new RegExp(`(?:^|\\s|[.,;()/-])${esc(word)}(?:$|\\s|[.,;()/-])`, "i").test(container);
      };

      const isMatch =
        cleanBase === cleanVal ||
        isWordMatch(cleanBase, cleanVal) ||
        isWordMatch(cleanVal, cleanBase) ||
        rawEntities.some((e) => cleanVal === e || isWordMatch(cleanVal, e) || isWordMatch(e, cleanVal)) ||
        (cleanBase.includes("paus biru") && cleanVal.includes("paus biru")) ||
        (cleanBase.includes("gajah afrika") && cleanVal.includes("gajah afrika")) ||
        (cleanBase.includes("everest") && cleanVal.includes("everest")) ||
        (cleanBase.includes("jerapah") && cleanVal.includes("jerapah")) ||
        (cleanBase.includes("cheetah") && cleanVal.includes("cheetah")) ||
        (cleanBase.includes("komodo") && cleanVal.includes("komodo"));

      if (isMatch) {
        matchedKeys.push(key);
        matchedItems.push({ key, val });
      }
    }

    if (matchedKeys.length > 1) {
      matchedKeys.sort();
      return {
        answer: matchedKeys.join(", "),
        category,
        confidence: 1,
        explanation: `${explanation} (Cocok dengan opsi ${matchedKeys.join(", ")})`,
        engine: "LOCAL",
        latencyMs: 0,
        selectedOption: matchedKeys.join(", "),
      };
    } else if (matchedKeys.length === 1) {
      const { key, val } = matchedItems[0];
      return {
        answer: `${key}. ${val}`,
        category,
        confidence: 1,
        explanation: `${explanation} (Cocok dengan opsi ${key})`,
        engine: "LOCAL",
        latencyMs: 0,
        selectedOption: key,
      };
    }
  }

  return {
    answer: baseAnswer,
    category,
    confidence: 1,
    explanation,
    engine: "LOCAL",
    latencyMs: 0,
  };
}

// ============================================================================
// MAIN SOLVER DISPATCHER
// ============================================================================


