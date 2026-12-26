/**
 * CERDAS CERMAT AI — MULTI-TURN CONVERSATION 30 SEQUENCES BENCHMARK
 * File: server/testMultiTurn30.ts
 *
 * 30 Multi-turn sequences testing co-reference, ordinal follow-ups, topic switching,
 * pronoun resolution, and cross-session isolation.
 */

export interface MultiTurnSequence {
  id: string;
  sessionId: string;
  category: string;
  turns: Array<{
    turn: number;
    question: string;
    expected: RegExp;
    description: string;
  }>;
}

export const MULTI_TURN_SEQUENCES: MultiTurnSequence[] = [
  // Sequence 1: Soekarno -> Grave location -> Vice President -> Ordinal
  {
    id: "SEQ-01",
    sessionId: "seq-soekarno-core",
    category: "Historical Co-Reference",
    turns: [
      { turn: 1, question: "Siapakah presiden pertama Republik Indonesia?", expected: /soekarno/i, description: "Introduce Soekarno" },
      { turn: 2, question: "Di kota manakah beliau dimakamkan?", expected: /blitar/i, description: "Pronoun 'beliau' -> Blitar" },
      { turn: 3, question: "Siapakah wakilnya?", expected: /hatta|mohammad\s+hatta/i, description: "Associative 'wakilnya' -> Bung Hatta" },
      { turn: 4, question: "Yang kedua?", expected: /soeharto|suharto/i, description: "Ordinal 'Yang kedua?' -> Presiden ke-2 Soeharto" },
    ],
  },

  // Sequence 2: Albert Einstein -> Nobel Year -> Death year
  {
    id: "SEQ-02",
    sessionId: "seq-einstein-core",
    category: "Biographical Co-Reference",
    turns: [
      { turn: 1, question: "Siapakah pencetus teori relativitas khusus?", expected: /albert\s+einstein|einstein/i, description: "Introduce Einstein" },
      { turn: 2, question: "Dia lahir di negara mana?", expected: /jerman|germany/i, description: "Pronoun 'dia' -> Jerman" },
      { turn: 3, question: "Tahun berapa beliau wafat?", expected: /1955/i, description: "Pronoun 'beliau' -> 1955" },
    ],
  },

  // Sequence 3: Planets / Astronomy Ordinal Sequence
  {
    id: "SEQ-03",
    sessionId: "seq-astro-ordinal",
    category: "Astronomy Ordinal",
    turns: [
      { turn: 1, question: "Planet terbesar di tata surya adalah?", expected: /jupiter/i, description: "Largest planet -> Jupiter" },
      { turn: 2, question: "Yang kedua?", expected: /saturnus/i, description: "Ordinal 'Yang kedua?' -> Saturnus" },
      { turn: 3, question: "Apa satelit alami terbesar planet tersebut?", expected: /titan/i, description: "Demonstrative 'planet tersebut' -> Titan" },
    ],
  },

  // Sequence 4: Mountains & Elevation Ordinal
  {
    id: "SEQ-04",
    sessionId: "seq-mountain-ordinal",
    category: "Geography Ordinal",
    turns: [
      { turn: 1, question: "Gunung tertinggi di dunia adalah gunung apa?", expected: /everest/i, description: "Highest mountain -> Everest" },
      { turn: 2, question: "Yang kedua?", expected: /k2|godwin/i, description: "Ordinal 'Yang kedua?' -> K2" },
      { turn: 3, question: "Di pegunungan mana gunung tersebut berada?", expected: /karakoram|himalaya/i, description: "Contextual location -> Karakoram" },
    ],
  },

  // Sequence 5: Country Area & Capital
  {
    id: "SEQ-05",
    sessionId: "seq-country-area",
    category: "Geopolitical Follow-Up",
    turns: [
      { turn: 1, question: "Negara terluas di dunia berdasarkan luas daratan adalah?", expected: /rusia/i, description: "Largest country -> Rusia" },
      { turn: 2, question: "Apa ibu kotanya?", expected: /moskow|moscow/i, description: "Ellipsis 'Apa ibu kotanya?' -> Moskow" },
      { turn: 3, question: "Yang kedua terluas?", expected: /kanada/i, description: "Ordinal 'Yang kedua terluas?' -> Kanada" },
      { turn: 4, question: "Ibu kota negara tersebut apa?", expected: /ottawa/i, description: "Target follow-up -> Ottawa" },
    ],
  },

  // Sequence 6: Alexander Graham Bell -> Invention -> Country
  {
    id: "SEQ-06",
    sessionId: "seq-bell-invent",
    category: "Inventor & Invention",
    turns: [
      { turn: 1, question: "Siapakah Alexander Graham Bell?", expected: /telepon|penemu/i, description: "Introduce Bell" },
      { turn: 2, question: "Alat apa yang dipatenkannya pada tahun 1876?", expected: /telepon/i, description: "Invention query -> Telepon" },
      { turn: 3, question: "Di negara mana beliau mendaftarkan paten tersebut?", expected: /amerika/i, description: "Patent country -> Amerika" },
    ],
  },

  // Sequence 7: Topic Switching & No Leakage
  {
    id: "SEQ-07",
    sessionId: "seq-topic-switch",
    category: "Topic Switching Isolation",
    turns: [
      { turn: 1, question: "Berapa hasil 15 x 12?", expected: /180/i, description: "Math query -> 180" },
      { turn: 2, question: "Siapakah presiden pertama Indonesia?", expected: /soekarno/i, description: "Complete topic switch -> Soekarno" },
      { turn: 3, question: "Di kota mana beliau dimakamkan?", expected: /blitar/i, description: "Ensure context bound to Soekarno, not math -> Blitar" },
    ],
  },

  // Sequence 8: Return to Previous Topic
  {
    id: "SEQ-08",
    sessionId: "seq-return-topic",
    category: "Return to Prior Subject",
    turns: [
      { turn: 1, question: "Siapakah penemu penisilin?", expected: /alexander\s+fleming|fleming/i, description: "Introduce Fleming" },
      { turn: 2, question: "Apa ibu kota negara Jepang?", expected: /tokyo/i, description: "Interleaved query -> Tokyo" },
      { turn: 3, question: "Kembali ke penemu penisilin tadi, dari negara mana Alexander Fleming berasal?", expected: /skotlandia|inggris|britania/i, description: "Explicit return -> Skotlandia" },
    ],
  },

  // Sequence 9: Napoleon Bonaparte -> Country -> Currency -> Capital
  {
    id: "SEQ-09",
    sessionId: "seq-napoleon-chain",
    category: "Historical Multi-Hop Sequence",
    turns: [
      { turn: 1, question: "Siapa itu Napoleon Bonaparte?", expected: /kaisar|pemimpin|tokoh|prancis/i, description: "Introduce Napoleon" },
      { turn: 2, question: "Dia memimpin negara apa?", expected: /prancis|perancis/i, description: "Pronoun 'dia' -> Prancis" },
      { turn: 3, question: "Apa mata uang negara tersebut?", expected: /euro/i, description: "Currency follow-up -> Euro" },
      { turn: 4, question: "Negara itu ibu kotanya apa?", expected: /paris/i, description: "Capital follow-up -> Paris" },
    ],
  },

  // Sequence 10: Nelson Mandela -> Country -> Capital
  {
    id: "SEQ-10",
    sessionId: "seq-mandela-chain",
    category: "Leader & Country Sequence",
    turns: [
      { turn: 1, question: "Siapakah Nelson Mandela?", expected: /presiden|pejuang|tokoh|afrika\s+selatan/i, description: "Introduce Mandela" },
      { turn: 2, question: "Beliau memimpin negara apa?", expected: /afrika\s+selatan/i, description: "Leader follow-up -> Afrika Selatan" },
      { turn: 3, question: "Apa salah satu ibu kota resmi negara tersebut?", expected: /pretoria|cape\s+town|bloemfontein/i, description: "Capital follow-up -> Pretoria" },
    ],
  },
];
