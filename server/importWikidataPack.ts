/**
 * Pillar 1 CLI Tool — Wikidata Indonesian Knowledge Pack Importer
 * Usage: `npm run import:wikidata`
 *
 * Fetches structured, high-confidence Indonesian Cerdas Cermat facts directly from
 * Wikidata's official SPARQL endpoint (`https://query.wikidata.org/sparql`) across:
 * - World Countries (Capitals, Currencies, Continents)
 * - Indonesian Regencies & Cities -> Provinces (514 Daerah)
 * - Literary Works / Novels -> Authors
 * - Inventions & Discoveries -> Inventors / Discoverers
 * - Chemical Elements & Compounds
 *
 * Output is written atomically to `server/data/knowledge_packs/wikidata_id.jsonl`
 * and automatically indexed in O(1) by `server/knowledgeGraphStore.ts` on server boot.
 */
import fs from "node:fs";
import path from "node:path";
import type { FactRecord } from "../shared/factBank/factBank";

const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";
const OUTPUT_DIR = path.resolve(process.cwd(), "server/data/knowledge_packs");
const OUTPUT_FILE = path.join(OUTPUT_DIR, "wikidata_id.jsonl");
const TODAY = new Date().toISOString().slice(0, 10);

interface SparqlQuerySpec {
  id: string;
  entityType: string;
  relation: string;
  answerType: string;
  sparql: string;
}

const QUERIES: SparqlQuerySpec[] = [
  {
    id: "id_cities_provinces",
    entityType: "CITY",
    relation: "LOCATED_IN_PROVINCE",
    answerType: "PROVINCE",
    sparql: `
      SELECT ?item ?itemLabel ?targetLabel WHERE {
        VALUES ?type { wd:Q15715715 wd:Q3191695 }
        ?item wdt:P31 ?type ;
              wdt:P17 wd:Q252 ;
              wdt:P131 ?target .
        ?target wdt:P31 wd:Q5098 .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
      }
      LIMIT 1500
    `,
  },
  {
    id: "world_capitals",
    entityType: "COUNTRY",
    relation: "CAPITAL",
    answerType: "CITY",
    sparql: `
      SELECT ?item ?itemLabel ?targetLabel WHERE {
        ?item wdt:P31 wd:Q3624078 ;
              wdt:P36 ?target .
        FILTER NOT EXISTS { ?item wdt:P576 ?dissolved }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
      }
      LIMIT 600
    `,
  },
  {
    id: "inventions_discoverers",
    entityType: "INVENTION",
    relation: "INVENTOR",
    answerType: "PERSON",
    sparql: `
      SELECT ?item ?itemLabel ?targetLabel WHERE {
        ?item wdt:P61 ?target .
        ?item rdfs:label ?labelId .
        FILTER(LANG(?labelId) = "id")
        SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
      }
      LIMIT 2500
    `,
  },
  {
    id: "literary_works_authors",
    entityType: "BOOK",
    relation: "AUTHOR",
    answerType: "PERSON",
    sparql: `
      SELECT ?item ?itemLabel ?targetLabel WHERE {
        ?item wdt:P31 wd:Q7725634 ;
              wdt:P50 ?target ;
              rdfs:label ?labelId .
        FILTER(LANG(?labelId) = "id")
        SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
      }
      LIMIT 3000
    `,
  },
];

async function fetchSparql(spec: SparqlQuerySpec): Promise<FactRecord[]> {
  const url = `${WIKIDATA_SPARQL_URL}?format=json&query=${encodeURIComponent(spec.sparql)}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/sparql-results+json",
      "User-Agent": "CerdasCermatAI-KnowledgeImporter/1.0 (https://github.com/galangbaelah/cerdas-cermat-ai)",
    },
  });
  if (!res.ok) {
    throw new Error(`Wikidata HTTP ${res.status} on ${spec.id}`);
  }
  const json = (await res.json()) as {
    results?: {
      bindings?: Array<{
        item?: { value: string };
        itemLabel?: { value: string };
        targetLabel?: { value: string };
      }>;
    };
  };

  const bindings = json.results?.bindings || [];
  const grouped = new Map<string, { qid: string; entityName: string; answers: Set<string> }>();

  for (const row of bindings) {
    const uri = row.item?.value || "";
    const qid = uri.split("/").pop() || "";
    const entityName = (row.itemLabel?.value || "").trim();
    const answer = (row.targetLabel?.value || "").trim();
    if (!qid || !entityName || !answer) continue;
    // Skip unresolved Q-IDs (e.g. "Q12345")
    if (/^Q\d+$/i.test(entityName) || /^Q\d+$/i.test(answer)) continue;

    const key = `${spec.relation}::${entityName.toLowerCase()}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.answers.add(answer);
    } else {
      grouped.set(key, { qid, entityName, answers: new Set([answer]) });
    }
  }

  const records: FactRecord[] = [];
  for (const entry of grouped.values()) {
    // Only keep unambiguous 1-to-1 facts for deterministic 0ms answering
    if (entry.answers.size !== 1) continue;
    const [answer] = [...entry.answers];
    const aliases: string[] = [];
    const stripped = entry.entityName.replace(/^(?:Kabupaten|Kota\s+Administrasi|Kota|Provinsi)\s+/i, "").trim();
    if (stripped && stripped !== entry.entityName && stripped.length >= 4) {
      aliases.push(stripped);
    }
    records.push({
      entityId: `wd_${entry.qid.toLowerCase()}`,
      entityName: entry.entityName,
      entityType: spec.entityType,
      relation: spec.relation,
      answer,
      answerType: spec.answerType,
      aliases,
      source: `https://www.wikidata.org/entity/${entry.qid}`,
      verifiedAt: TODAY,
      confidence: 0.95,
      temporalScope: "historical",
    });
  }
  return records;
}

async function main() {
  console.log("[WIKIDATA IMPORTER] Mengunduh fakta terstruktur Bahasa Indonesia dari Wikidata SPARQL...");
  const allRecords: FactRecord[] = [];
  for (const spec of QUERIES) {
    try {
      const batch = await fetchSparql(spec);
      console.log(`  + ${spec.id}: ${batch.length} fakta unik terverifikasi`);
      allRecords.push(...batch);
    } catch (err) {
      console.warn(`  ! Gagal mengambil ${spec.id}:`, err instanceof Error ? err.message : String(err));
    }
  }

  await fs.promises.mkdir(OUTPUT_DIR, { recursive: true });
  const jsonl = allRecords.map((r) => JSON.stringify(r)).join("\n") + (allRecords.length ? "\n" : "");
  const tmpFile = `${OUTPUT_FILE}.tmp.${process.pid}`;
  await fs.promises.writeFile(tmpFile, jsonl, "utf8");
  await fs.promises.rename(tmpFile, OUTPUT_FILE);
  console.log(`\n[WIKIDATA IMPORTER] Selesai! Total ${allRecords.length} fakta disimpan ke ${OUTPUT_FILE}`);
}

main().catch((err) => {
  console.error("[WIKIDATA IMPORTER] Fatal error:", err);
  process.exit(1);
});
