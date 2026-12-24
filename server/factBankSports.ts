/**
 * Sports fact bank, batch 4 (v1.4.30 category worker).
 *
 * Bounded, sourced records only:
 * - TEAM_SIZE_FACTS: players of one team on the field/court in the standard
 *   format. Variant-ambiguous sports (rugby union/league/sevens, badminton
 *   and tennis singles/doubles) are deliberately absent.
 * - GOVERNING_BODY_FACTS: world governing body. Ambiguous cases (boxing
 *   with rival amateur/pro bodies, golf with several tours/authorities)
 *   are deliberately absent.
 * - SPORT_TERM_FACTS is not stored: field-term wording (e.g. "lapangan
 *   hijau") is too weak/ambiguous to answer locally with certainty.
 */

import type { FactRecord } from "./factBank";

const VERIFIED_AT = "2026-12-24";

function teamSize(args: {
  id: string;
  name: string;
  aliases: string[];
  players: number;
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: `sport-${args.id}`,
    entityName: args.name,
    entityType: "SPORT",
    relation: "TEAM_SIZE",
    answer: String(args.players),
    answerType: "NUMBER",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
}

export const TEAM_SIZE_FACTS: FactRecord[] = [
  teamSize({
    id: "sepak-bola", name: "Sepak bola", players: 11,
    aliases: ["Sepak bola", "Football", "Soccer"],
    source: "https://www.theifab.com/laws/latest/the-players/",
    notes: "IFAB Laws of the Game, Law 3: a match is played by two teams, each with a maximum of eleven players.",
  }),
  teamSize({
    id: "futsal", name: "Futsal", players: 5,
    aliases: ["Futsal"],
    source: "https://inside.fifa.com/futsal",
    notes: "FIFA futsal: five players per team on the court, including the goalkeeper.",
  }),
  teamSize({
    id: "bola-voli", name: "Bola voli", players: 6,
    aliases: ["Bola voli", "Voli", "Volleyball"],
    source: "https://www.fivb.com/volleyball/",
    notes: "FIVB volleyball: six players per team on the court (indoor format; beach volleyball is a separate variant).",
  }),
  teamSize({
    id: "bola-basket", name: "Bola basket", players: 5,
    aliases: ["Bola basket", "Basket", "Basketball"],
    source: "https://www.fiba.basketball/en",
    notes: "FIBA basketball: five players per team on the court (3x3 is a separate variant).",
  }),
  teamSize({
    id: "baseball", name: "Baseball", players: 9,
    aliases: ["Baseball", "Bisbol"],
    source: "https://www.wbsc.org/en",
    notes: "WBSC baseball: nine players per team on the field.",
  }),
  teamSize({
    id: "softball", name: "Softball", players: 9,
    aliases: ["Softball", "Sofbol"],
    source: "https://www.wbsc.org/en",
    notes: "WBSC softball: nine players per team on the field in the standard fastpitch format.",
  }),
  teamSize({
    id: "sepak-takraw", name: "Sepak takraw", players: 3,
    aliases: ["Sepak takraw", "Takraw"],
    source: "https://www.istaf.org/",
    notes: "ISTAF sepak takraw regu format: three players per team on the court.",
  }),
  teamSize({
    id: "hoki-es", name: "Hoki es", players: 6,
    aliases: ["Hoki es", "Ice hockey"],
    source: "https://www.iihf.com/en",
    notes: "IIHF ice hockey: six players per team on the ice at full strength, including the goaltender.",
  }),
  teamSize({
    id: "bola-tangan", name: "Bola tangan", players: 7,
    aliases: ["Bola tangan", "Handball"],
    source: "https://www.ihf.info/",
    notes: "IHF handball: seven players per team on the court, including the goalkeeper.",
  }),
  teamSize({
    id: "polo-air", name: "Polo air", players: 7,
    aliases: ["Polo air", "Water polo"],
    source: "https://www.worldaquatics.com/water-polo",
    notes: "World Aquatics water polo: seven players per team in the water, including the goalkeeper.",
  }),
  teamSize({
    id: "kriket", name: "Kriket", players: 11,
    aliases: ["Kriket", "Cricket"],
    source: "https://www.icc-cricket.com/",
    notes: "ICC cricket: eleven players per team in the standard format.",
  }),
];

function governingBody(args: {
  id: string;
  name: string;
  aliases: string[];
  body: string;
  source: string;
  notes: string;
}): FactRecord {
  return {
    entityId: `sport-${args.id}`,
    entityName: args.name,
    entityType: "SPORT",
    relation: "GOVERNING_BODY",
    answer: args.body,
    answerType: "ORGANIZATION",
    aliases: args.aliases,
    source: args.source,
    verifiedAt: VERIFIED_AT,
    confidence: 0.98,
    temporalScope: "static",
    notes: args.notes,
  };
}

export const GOVERNING_BODY_FACTS: FactRecord[] = [
  governingBody({
    id: "sepak-bola", name: "Sepak bola", body: "FIFA",
    aliases: ["Sepak bola", "Football", "Soccer"],
    source: "https://inside.fifa.com/",
    notes: "FIFA (Federation Internationale de Football Association) is the world governing body for football.",
  }),
  governingBody({
    id: "futsal", name: "Futsal", body: "FIFA",
    aliases: ["Futsal"],
    source: "https://inside.fifa.com/futsal",
    notes: "FIFA is the world governing body for futsal.",
  }),
  governingBody({
    id: "bola-basket", name: "Bola basket", body: "FIBA",
    aliases: ["Bola basket", "Basket", "Basketball"],
    source: "https://www.fiba.basketball/en",
    notes: "FIBA (International Basketball Federation) is the world governing body for basketball.",
  }),
  governingBody({
    id: "bola-voli", name: "Bola voli", body: "FIVB",
    aliases: ["Bola voli", "Voli", "Volleyball"],
    source: "https://www.fivb.com/",
    notes: "FIVB (International Volleyball Federation) is the world governing body for volleyball.",
  }),
  governingBody({
    id: "bulu-tangkis", name: "Bulu tangkis", body: "BWF",
    aliases: ["Bulu tangkis", "Badminton"],
    source: "https://bwfbadminton.com/",
    notes: "BWF (Badminton World Federation) is the world governing body for badminton.",
  }),
  governingBody({
    id: "tenis-meja", name: "Tenis meja", body: "ITTF",
    aliases: ["Tenis meja", "Pingpong", "Table tennis"],
    source: "https://www.ittf.com/",
    notes: "ITTF (International Table Tennis Federation) is the world governing body for table tennis.",
  }),
  governingBody({
    id: "atletik", name: "Atletik", body: "World Athletics",
    aliases: ["Atletik", "Athletics", "Track and field"],
    source: "https://worldathletics.org/",
    notes: "World Athletics is the world governing body for athletics.",
  }),
  governingBody({
    id: "renang", name: "Renang", body: "World Aquatics",
    aliases: ["Renang", "Swimming"],
    source: "https://www.worldaquatics.com/swimming",
    notes: "World Aquatics is the world governing body for swimming and other aquatic sports.",
  }),
  governingBody({
    id: "polo-air", name: "Polo air", body: "World Aquatics",
    aliases: ["Polo air", "Water polo"],
    source: "https://www.worldaquatics.com/water-polo",
    notes: "World Aquatics is the world governing body for water polo.",
  }),
  governingBody({
    id: "balap-sepeda", name: "Balap sepeda", body: "UCI",
    aliases: ["Balap sepeda", "Sepeda", "Cycling"],
    source: "https://www.uci.org/",
    notes: "UCI (Union Cycliste Internationale) is the world governing body for cycling.",
  }),
  governingBody({
    id: "catur", name: "Catur", body: "FIDE",
    aliases: ["Catur", "Chess"],
    source: "https://fide.com/",
    notes: "FIDE (International Chess Federation) is the world governing body for chess.",
  }),
  governingBody({
    id: "judo", name: "Judo", body: "IJF",
    aliases: ["Judo"],
    source: "https://www.ijf.org/",
    notes: "IJF (International Judo Federation) is the world governing body for judo.",
  }),
  governingBody({
    id: "taekwondo", name: "Taekwondo", body: "World Taekwondo",
    aliases: ["Taekwondo"],
    source: "https://www.worldtaekwondo.org/",
    notes: "World Taekwondo is the world governing body for taekwondo.",
  }),
  governingBody({
    id: "panahan", name: "Panahan", body: "World Archery",
    aliases: ["Panahan", "Archery"],
    source: "https://www.worldarchery.sport/",
    notes: "World Archery is the world governing body for archery.",
  }),
  governingBody({
    id: "angkat-besi", name: "Angkat besi", body: "IWF",
    aliases: ["Angkat besi", "Weightlifting"],
    source: "https://iwf.sport/",
    notes: "IWF (International Weightlifting Federation) is the world governing body for weightlifting.",
  }),
  governingBody({
    id: "senam", name: "Senam", body: "FIG",
    aliases: ["Senam", "Gymnastics"],
    source: "https://www.gymnastics.sport/",
    notes: "FIG (International Gymnastics Federation) is the world governing body for gymnastics.",
  }),
  governingBody({
    id: "tenis", name: "Tenis", body: "ITF",
    aliases: ["Tenis", "Tennis"],
    source: "https://www.itftennis.com/",
    notes: "ITF (International Tennis Federation) is the world governing body for tennis.",
  }),
  governingBody({
    id: "hoki-es", name: "Hoki es", body: "IIHF",
    aliases: ["Hoki es", "Ice hockey"],
    source: "https://www.iihf.com/en",
    notes: "IIHF (International Ice Hockey Federation) is the world governing body for ice hockey.",
  }),
  governingBody({
    id: "baseball", name: "Baseball", body: "WBSC",
    aliases: ["Baseball", "Bisbol"],
    source: "https://www.wbsc.org/en",
    notes: "WBSC (World Baseball Softball Confederation) is the world governing body for baseball.",
  }),
  governingBody({
    id: "softball", name: "Softball", body: "WBSC",
    aliases: ["Softball", "Sofbol"],
    source: "https://www.wbsc.org/en",
    notes: "WBSC (World Baseball Softball Confederation) is the world governing body for softball.",
  }),
  governingBody({
    id: "bola-tangan", name: "Bola tangan", body: "IHF",
    aliases: ["Bola tangan", "Handball"],
    source: "https://www.ihf.info/",
    notes: "IHF (International Handball Federation) is the world governing body for handball.",
  }),
  governingBody({
    id: "sepak-takraw", name: "Sepak takraw", body: "ISTAF",
    aliases: ["Sepak takraw", "Takraw"],
    source: "https://www.istaf.org/",
    notes: "ISTAF (International Sepaktakraw Federation) is the world governing body for sepak takraw.",
  }),
  governingBody({
    id: "kriket", name: "Kriket", body: "ICC",
    aliases: ["Kriket", "Cricket"],
    source: "https://www.icc-cricket.com/",
    notes: "ICC (International Cricket Council) is the world governing body for cricket.",
  }),
];
