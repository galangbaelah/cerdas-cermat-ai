/**
 * Instant English Quiz Solver (0-1 ms), satu sumber untuk browser dan server.
 * Location: shared/english/englishQuickSolver.ts
 *
 * Strictly handles unambiguous, closed-class English quiz targets:
 * 1. Irregular verbs (V1 / V2 past tense / V3 past participle)
 * 2. Common & irregular plurals (singular -> plural)
 * 3. Comparative & superlative adjectives
 * 4. High-frequency unambiguous antonyms & synonyms
 *
 * Anything ambiguous, contextual, negated, multi-sentence, or outside the
 * verified tables returns null so it escalates to DeepSeek V4 Flash.
 */

export interface EnglishQuickHit {
  answer: string;
  explanation: string;
  category: 'BAHASA INGGRIS';
}

const NEGATION_OR_TRAP_RE =
  /\b(bukan|tidak|kecuali|selain|yang\s+salah|not|except|false|incorrect|wrong\s+one|kalimat|cerita|paragraf|dialog|percakapan|teks|terjemahkan|translate|lengkapilah\s+kalimat)\b/i;

// [v1, v2, v3]
const IRREGULAR_VERBS: Array<[string, string, string]> = [
  ['arise', 'arose', 'arisen'],
  ['awake', 'awoke', 'awoken'],
  ['be', 'was/were', 'been'],
  ['bear', 'bore', 'borne'],
  ['beat', 'beat', 'beaten'],
  ['become', 'became', 'become'],
  ['begin', 'began', 'begun'],
  ['bend', 'bent', 'bent'],
  ['bet', 'bet', 'bet'],
  ['bite', 'bit', 'bitten'],
  ['bleed', 'bled', 'bled'],
  ['blow', 'blew', 'blown'],
  ['break', 'broke', 'broken'],
  ['bring', 'brought', 'brought'],
  ['build', 'built', 'built'],
  ['buy', 'bought', 'bought'],
  ['catch', 'caught', 'caught'],
  ['choose', 'chose', 'chosen'],
  ['come', 'came', 'come'],
  ['cost', 'cost', 'cost'],
  ['cut', 'cut', 'cut'],
  ['deal', 'dealt', 'dealt'],
  ['dig', 'dug', 'dug'],
  ['do', 'did', 'done'],
  ['draw', 'drew', 'drawn'],
  ['drink', 'drank', 'drunk'],
  ['drive', 'drove', 'driven'],
  ['eat', 'ate', 'eaten'],
  ['fall', 'fell', 'fallen'],
  ['feed', 'fed', 'fed'],
  ['feel', 'felt', 'felt'],
  ['fight', 'fought', 'fought'],
  ['find', 'found', 'found'],
  ['fly', 'flew', 'flown'],
  ['forbid', 'forbade', 'forbidden'],
  ['forget', 'forgot', 'forgotten'],
  ['forgive', 'forgave', 'forgiven'],
  ['freeze', 'froze', 'frozen'],
  ['get', 'got', 'gotten'],
  ['give', 'gave', 'given'],
  ['go', 'went', 'gone'],
  ['grow', 'grew', 'grown'],
  ['have', 'had', 'had'],
  ['hear', 'heard', 'heard'],
  ['hide', 'hid', 'hidden'],
  ['hit', 'hit', 'hit'],
  ['hold', 'held', 'held'],
  ['hurt', 'hurt', 'hurt'],
  ['keep', 'kept', 'kept'],
  ['know', 'knew', 'known'],
  ['lay', 'laid', 'laid'],
  ['lead', 'led', 'led'],
  ['leave', 'left', 'left'],
  ['lend', 'lent', 'lent'],
  ['let', 'let', 'let'],
  ['lose', 'lost', 'lost'],
  ['make', 'made', 'made'],
  ['mean', 'meant', 'meant'],
  ['meet', 'met', 'met'],
  ['pay', 'paid', 'paid'],
  ['put', 'put', 'put'],
  ['read', 'read', 'read'],
  ['ride', 'rode', 'ridden'],
  ['ring', 'rang', 'rung'],
  ['rise', 'rose', 'risen'],
  ['run', 'ran', 'run'],
  ['say', 'said', 'said'],
  ['see', 'saw', 'seen'],
  ['seek', 'sought', 'sought'],
  ['sell', 'sold', 'sold'],
  ['send', 'sent', 'sent'],
  ['set', 'set', 'set'],
  ['shake', 'shook', 'shaken'],
  ['shine', 'shone', 'shone'],
  ['shoot', 'shot', 'shot'],
  ['show', 'showed', 'shown'],
  ['shut', 'shut', 'shut'],
  ['sing', 'sang', 'sung'],
  ['sink', 'sank', 'sunk'],
  ['sit', 'sat', 'sat'],
  ['sleep', 'slept', 'slept'],
  ['speak', 'spoke', 'spoken'],
  ['spend', 'spent', 'spent'],
  ['spin', 'spun', 'spun'],
  ['spread', 'spread', 'spread'],
  ['stand', 'stood', 'stood'],
  ['steal', 'stole', 'stolen'],
  ['stick', 'stuck', 'stuck'],
  ['sting', 'stung', 'stung'],
  ['strike', 'struck', 'struck'],
  ['swear', 'swore', 'sworn'],
  ['sweep', 'swept', 'swept'],
  ['swim', 'swam', 'swum'],
  ['swing', 'swung', 'swung'],
  ['take', 'took', 'taken'],
  ['teach', 'taught', 'taught'],
  ['tear', 'tore', 'torn'],
  ['tell', 'told', 'told'],
  ['think', 'thought', 'thought'],
  ['throw', 'threw', 'thrown'],
  ['understand', 'understood', 'understood'],
  ['wake', 'woke', 'woken'],
  ['wear', 'wore', 'worn'],
  ['weep', 'wept', 'wept'],
  ['win', 'won', 'won'],
  ['write', 'wrote', 'written'],
];

const VERB_BY_V1 = new Map<string, [string, string, string]>();
const VERB_BY_V2 = new Map<string, [string, string, string]>();
const VERB_BY_V3 = new Map<string, [string, string, string]>();
for (const entry of IRREGULAR_VERBS) {
  VERB_BY_V1.set(entry[0], entry);
  if (!VERB_BY_V2.has(entry[1])) VERB_BY_V2.set(entry[1], entry);
  if (!VERB_BY_V3.has(entry[2])) VERB_BY_V3.set(entry[2], entry);
}

const PLURAL_MAP: Record<string, string> = {
  child: 'children',
  person: 'people',
  man: 'men',
  woman: 'women',
  mouse: 'mice',
  louse: 'lice',
  tooth: 'teeth',
  foot: 'feet',
  goose: 'geese',
  ox: 'oxen',
  sheep: 'sheep',
  deer: 'deer',
  fish: 'fish',
  species: 'species',
  series: 'series',
  aircraft: 'aircraft',
  knife: 'knives',
  leaf: 'leaves',
  wolf: 'wolves',
  life: 'lives',
  wife: 'wives',
  half: 'halves',
  loaf: 'loaves',
  shelf: 'shelves',
  thief: 'thieves',
  calf: 'calves',
  scarf: 'scarves',
  potato: 'potatoes',
  tomato: 'tomatoes',
  hero: 'heroes',
  echo: 'echoes',
  box: 'boxes',
  fox: 'foxes',
  bus: 'buses',
  glass: 'glasses',
  class: 'classes',
  dress: 'dresses',
  brush: 'brushes',
  dish: 'dishes',
  watch: 'watches',
  church: 'churches',
  match: 'matches',
  city: 'cities',
  baby: 'babies',
  story: 'stories',
  country: 'countries',
  party: 'parties',
  lady: 'ladies',
  fly: 'flies',
  butterfly: 'butterflies',
  cactus: 'cacti',
  fungus: 'fungi',
  nucleus: 'nuclei',
  radius: 'radii',
  stimulus: 'stimuli',
  syllabus: 'syllabi',
  phenomenon: 'phenomena',
  criterion: 'criteria',
  analysis: 'analyses',
  basis: 'bases',
  crisis: 'crises',
  diagnosis: 'diagnoses',
  hypothesis: 'hypotheses',
  oasis: 'oases',
  parenthesis: 'parentheses',
  thesis: 'theses',
  datum: 'data',
  bacterium: 'bacteria',
  medium: 'media',
  curriculum: 'curricula',
  appendix: 'appendices',
  index: 'indices',
  matrix: 'matrices',
  vertex: 'vertices',
  alumnus: 'alumni',
};

const COMPARATIVE_MAP: Record<string, [string, string]> = {
  good: ['better', 'best'],
  well: ['better', 'best'],
  bad: ['worse', 'worst'],
  ill: ['worse', 'worst'],
  far: ['farther', 'farthest'],
  little: ['less', 'least'],
  many: ['more', 'most'],
  much: ['more', 'most'],
  old: ['older', 'oldest'],
  big: ['bigger', 'biggest'],
  hot: ['hotter', 'hottest'],
  fat: ['fatter', 'fattest'],
  thin: ['thinner', 'thinnest'],
  sad: ['sadder', 'saddest'],
  wet: ['wetter', 'wettest'],
  tall: ['taller', 'tallest'],
  short: ['shorter', 'shortest'],
  small: ['smaller', 'smallest'],
  fast: ['faster', 'fastest'],
  slow: ['slower', 'slowest'],
  long: ['longer', 'longest'],
  high: ['higher', 'highest'],
  low: ['lower', 'lowest'],
  strong: ['stronger', 'strongest'],
  weak: ['weaker', 'weakest'],
  young: ['younger', 'youngest'],
  rich: ['richer', 'richest'],
  poor: ['poorer', 'poorest'],
  clean: ['cleaner', 'cleanest'],
  cold: ['colder', 'coldest'],
  warm: ['warmer', 'warmest'],
  large: ['larger', 'largest'],
  nice: ['nicer', 'nicest'],
  safe: ['safer', 'safest'],
  wide: ['wider', 'widest'],
  smart: ['smarter', 'smartest'],
  cheap: ['cheaper', 'cheapest'],
  deep: ['deeper', 'deepest'],
  happy: ['happier', 'happiest'],
  easy: ['easier', 'easiest'],
  busy: ['busier', 'busiest'],
  heavy: ['heavier', 'heaviest'],
  pretty: ['prettier', 'prettiest'],
  angry: ['angrier', 'angriest'],
  early: ['earlier', 'earliest'],
  lazy: ['lazier', 'laziest'],
  beautiful: ['more beautiful', 'most beautiful'],
  expensive: ['more expensive', 'most expensive'],
  interesting: ['more interesting', 'most interesting'],
  intelligent: ['more intelligent', 'most intelligent'],
  important: ['more important', 'most important'],
  difficult: ['more difficult', 'most difficult'],
  dangerous: ['more dangerous', 'most dangerous'],
  comfortable: ['more comfortable', 'most comfortable'],
  famous: ['more famous', 'most famous'],
  careful: ['more careful', 'most careful'],
  honest: ['more honest', 'most honest'],
  modern: ['more modern', 'most modern'],
  popular: ['more popular', 'most popular'],
};

const ANTONYM_PAIRS: Array<[string, string]> = [
  ['happy', 'sad'],
  ['big', 'small'],
  ['large', 'small'],
  ['hot', 'cold'],
  ['fast', 'slow'],
  ['quick', 'slow'],
  ['tall', 'short'],
  ['young', 'old'],
  ['new', 'old'],
  ['rich', 'poor'],
  ['dark', 'light'],
  ['heavy', 'light'],
  ['hard', 'soft'],
  ['clean', 'dirty'],
  ['wet', 'dry'],
  ['empty', 'full'],
  ['open', 'close'],
  ['start', 'finish'],
  ['begin', 'end'],
  ['win', 'lose'],
  ['love', 'hate'],
  ['true', 'false'],
  ['right', 'wrong'],
  ['early', 'late'],
  ['near', 'far'],
  ['high', 'low'],
  ['deep', 'shallow'],
  ['wide', 'narrow'],
  ['thick', 'thin'],
  ['strong', 'weak'],
  ['brave', 'cowardly'],
  ['polite', 'rude'],
  ['honest', 'dishonest'],
  ['ancient', 'modern'],
  ['expand', 'shrink'],
  ['increase', 'decrease'],
  ['accept', 'reject'],
  ['arrive', 'depart'],
  ['borrow', 'lend'],
  ['buy', 'sell'],
  ['push', 'pull'],
  ['remember', 'forget'],
  ['teach', 'learn'],
  ['give', 'take'],
  ['noisy', 'quiet'],
  ['loud', 'quiet'],
  ['lazy', 'diligent'],
  ['cheap', 'expensive'],
  ['dangerous', 'safe'],
  ['difficult', 'easy'],
  ['generous', 'stingy'],
  ['optimistic', 'pessimistic'],
  ['transparent', 'opaque'],
  ['permanent', 'temporary'],
  ['victory', 'defeat'],
  ['innocent', 'guilty'],
  ['scarce', 'abundant'],
  ['humble', 'arrogant'],
  ['alive', 'dead'],
  ['awake', 'asleep'],
  ['best', 'worst'],
  ['better', 'worse'],
  ['bright', 'dim'],
  ['calm', 'anxious'],
  ['clear', 'blurry'],
  ['common', 'rare'],
  ['complex', 'simple'],
  ['create', 'destroy'],
  ['enter', 'exit'],
  ['export', 'import'],
  ['failure', 'success'],
  ['friend', 'enemy'],
  ['gain', 'loss'],
  ['giant', 'tiny'],
  ['glad', 'sad'],
  ['include', 'exclude'],
  ['inner', 'outer'],
  ['major', 'minor'],
  ['maximum', 'minimum'],
  ['more', 'less'],
  ['natural', 'artificial'],
  ['positive', 'negative'],
  ['private', 'public'],
  ['profit', 'loss'],
  ['sharp', 'blunt'],
  ['smooth', 'rough'],
  ['sour', 'sweet'],
  ['up', 'down'],
  ['useful', 'useless'],
  ['vertical', 'horizontal'],
  ['visible', 'invisible'],
  ['wise', 'foolish'],
  ['always', 'never'],
  ['above', 'below'],
  ['before', 'after'],
  ['inside', 'outside'],
  ['male', 'female'],
  ['master', 'servant'],
  ['north', 'south'],
  ['east', 'west'],
  ['peace', 'war'],
  ['question', 'answer'],
  ['rural', 'urban'],
  ['silent', 'noisy'],
  ['summer', 'winter'],
  ['tight', 'loose'],
  ['tough', 'gentle'],
  ['wild', 'tame'],
];

const ANTONYM_MAP = new Map<string, string>();
for (const [a, b] of ANTONYM_PAIRS) {
  if (!ANTONYM_MAP.has(a)) ANTONYM_MAP.set(a, b);
  if (!ANTONYM_MAP.has(b)) ANTONYM_MAP.set(b, a);
}

const SYNONYM_MAP: Record<string, string> = {
  big: 'large',
  large: 'big',
  small: 'tiny',
  tiny: 'small',
  happy: 'joyful',
  joyful: 'happy',
  glad: 'happy',
  sad: 'unhappy',
  unhappy: 'sad',
  fast: 'quick',
  quick: 'fast',
  rapid: 'fast',
  smart: 'intelligent',
  intelligent: 'smart',
  clever: 'smart',
  brave: 'courageous',
  courageous: 'brave',
  rich: 'wealthy',
  wealthy: 'rich',
  poor: 'needy',
  start: 'begin',
  begin: 'start',
  finish: 'end',
  end: 'finish',
  buy: 'purchase',
  purchase: 'buy',
  sell: 'vend',
  help: 'assist',
  assist: 'help',
  ask: 'inquire',
  answer: 'reply',
  reply: 'answer',
  angry: 'furious',
  furious: 'angry',
  scared: 'afraid',
  afraid: 'scared',
  quiet: 'silent',
  silent: 'quiet',
  ancient: 'old',
  beautiful: 'pretty',
  pretty: 'beautiful',
  gorgeous: 'beautiful',
  difficult: 'hard',
  easy: 'simple',
  simple: 'easy',
  gift: 'present',
  present: 'gift',
  error: 'mistake',
  mistake: 'error',
  job: 'occupation',
  tired: 'exhausted',
  exhausted: 'tired',
  shout: 'yell',
  yell: 'shout',
  shut: 'close',
  leap: 'jump',
  jump: 'leap',
  annual: 'yearly',
  yearly: 'annual',
  brief: 'short',
  calm: 'peaceful',
  certain: 'sure',
  dangerous: 'hazardous',
  eager: 'keen',
  enormous: 'huge',
  huge: 'enormous',
  faithful: 'loyal',
  loyal: 'faithful',
  famous: 'well-known',
  fortunate: 'lucky',
  lucky: 'fortunate',
  gentle: 'kind',
  honest: 'truthful',
  polite: 'courteous',
  repair: 'fix',
  fix: 'repair',
  select: 'choose',
  choose: 'select',
  vacant: 'empty',
  wealth: 'riches',
  allow: 'permit',
  permit: 'allow',
  stop: 'halt',
  halt: 'stop',
  speak: 'talk',
  look: 'glance',
  see: 'observe',
  create: 'make',
  destroy: 'ruin',
  strange: 'unusual',
  correct: 'right',
  false: 'untrue',
  safe: 'secure',
  secure: 'safe',
  thin: 'slim',
  fat: 'chubby',
  strong: 'powerful',
  weak: 'feeble',
  clean: 'neat',
  dirty: 'filthy',
  cold: 'chilly',
  hot: 'warm',
  sadness: 'sorrow',
  idea: 'thought',
  important: 'essential',
  essential: 'important',
};

function cleanTokenWord(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .replace(/['"`’‘“”?.!,;:()]+/g, '')
    .trim();
}

export function solveEnglishQuick(rawQuestion: string): EnglishQuickHit | null {
  const q = (rawQuestion || '').trim();
  if (!q || q.length < 6 || q.length > 140) return null;
  if (NEGATION_OR_TRAP_RE.test(q)) return null;

  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 14) return null;

  const normalized = q
    .toLowerCase()
    .replace(/[’‘“”"']/g, '')
    .replace(/[?!.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const qPrefix = '(?:(?:apa|apakah|sebutkan)\\s+|what\\s+is\\s+(?:the\\s+)?)?';
  const qConn =
    '(?:\\s+(?:dari|of|for))?(?:\\s+(?:kata(?:\\s+(?:kerja|benda|sifat))?|verb|noun|adjective))?(?:\\s+(?:(?:dalam\\s+)?bahasa\\s+inggris|inggris|english))?';

  // 1. Verb forms (V1 / V2 / V3 / past tense / past participle)
  const v2Match = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:verb\\s*2|v2|past\\s+tense(?:\\s*\\(v2\\))?|bentuk\\s+lampau(?:\\s*\\(v2\\))?|lampau(?:\\s*\\(v2\\))?|simple\\s+past(?:\\s*\\(v2\\))?)${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (v2Match) {
    const w = cleanTokenWord(v2Match[1]);
    const entry = VERB_BY_V1.get(w) || VERB_BY_V2.get(w) || VERB_BY_V3.get(w);
    if (entry) {
      return {
        answer: entry[1],
        explanation: `Bentuk V2 (past tense) dari "${entry[0]}" adalah "${entry[1]}" (V1-V2-V3: ${entry[0]} - ${entry[1]} - ${entry[2]}).`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  const v3Match = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:verb\\s*3|v3|past\\s+participle(?:\\s*\\(v3\\))?)${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (v3Match) {
    const w = cleanTokenWord(v3Match[1]);
    const entry = VERB_BY_V1.get(w) || VERB_BY_V2.get(w) || VERB_BY_V3.get(w);
    if (entry) {
      return {
        answer: entry[2],
        explanation: `Bentuk V3 (past participle) dari "${entry[0]}" adalah "${entry[2]}" (V1-V2-V3: ${entry[0]} - ${entry[1]} - ${entry[2]}).`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  const v1Match = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:verb\\s*1|v1|base\\s+form(?:\\s*\\(v1\\))?|infinitive(?:\\s*\\(v1\\))?|bentuk\\s+dasar(?:\\s*\\(v1\\))?)${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (v1Match) {
    const w = cleanTokenWord(v1Match[1]);
    const entry = VERB_BY_V1.get(w) || VERB_BY_V2.get(w) || VERB_BY_V3.get(w);
    if (entry) {
      return {
        answer: entry[0],
        explanation: `Bentuk V1 (base form) dari "${w}" adalah "${entry[0]}" (V1-V2-V3: ${entry[0]} - ${entry[1]} - ${entry[2]}).`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  // 2. Plurals (singular -> plural)
  const pluralMatch = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:plural|jamak)(?:\\s*\\((?:plural|jamak)\\))?(?:\\s+(?:form|bentuk))?${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (pluralMatch) {
    const w = cleanTokenWord(pluralMatch[1]);
    if (PLURAL_MAP[w]) {
      return {
        answer: PLURAL_MAP[w],
        explanation: `Bentuk jamak (plural) dari "${w}" adalah "${PLURAL_MAP[w]}".`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  // 3. Comparative & Superlative
  const compMatch = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:comparative|komparatif)(?:\\s+(?:form|degree))?${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (compMatch) {
    const w = cleanTokenWord(compMatch[1]);
    const entry = COMPARATIVE_MAP[w];
    if (entry) {
      return {
        answer: entry[0],
        explanation: `Bentuk comparative dari "${w}" adalah "${entry[0]}" (superlative: "${entry[1]}").`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  const supMatch = normalized.match(
    new RegExp(
      `${qPrefix}(?:bentuk\\s+)?(?:superlative|superlatif)(?:\\s+(?:form|degree))?${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (supMatch) {
    const w = cleanTokenWord(supMatch[1]);
    const entry = COMPARATIVE_MAP[w];
    if (entry) {
      return {
        answer: entry[1],
        explanation: `Bentuk superlative dari "${w}" adalah "${entry[1]}" (comparative: "${entry[0]}").`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  // 4. Antonyms & Synonyms
  const antMatch = normalized.match(
    new RegExp(
      `${qPrefix}(?:antonym|antonim|opposite|lawan\\s+kata)${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (antMatch) {
    const w = cleanTokenWord(antMatch[1]);
    const ans = ANTONYM_MAP.get(w);
    if (ans) {
      return {
        answer: ans,
        explanation: `Antonim (lawan kata) dari "${w}" adalah "${ans}".`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  const synMatch = normalized.match(
    new RegExp(
      `${qPrefix}(?:synonym|sinonim|persamaan\\s+kata)${qConn}\\s+([a-z]+)$`,
      'i'
    )
  );
  if (synMatch) {
    const w = cleanTokenWord(synMatch[1]);
    const ans = SYNONYM_MAP[w];
    if (ans) {
      return {
        answer: ans,
        explanation: `Sinonim (persamaan kata) dari "${w}" adalah "${ans}".`,
        category: 'BAHASA INGGRIS',
      };
    }
    return null;
  }

  return null;
}

const HABITUAL_PRESENT_RE =
  /\b(?:every\s+(?:morning|afternoon|evening|night|day|week|month|year|weekend|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|always|usually|often|frequently|sometimes|seldom|rarely|never)\b/i;

function toThirdPersonSingular(base: string): string {
  if (base === 'be') return 'is';
  if (base === 'have') return 'has';
  if (base === 'do') return 'does';
  if (base === 'go') return 'goes';
  if (/[bcdfghjklmnpqrstvwxyz]y$/.test(base)) return `${base.slice(0, -1)}ies`;
  if (/(?:s|sh|ch|x|z|o)$/.test(base)) return `${base}es`;
  return `${base}s`;
}

/**
 * Strictly unambiguous Simple Present subject-verb agreement MCQ solver
 * (e.g. "She ____ to school every morning. A. go B. goes C. going D. gone").
 * Only resolves when a habitual time marker is present and options contain
 * both the base verb and its matching 3rd-person singular inflection.
 */
export function solveSimplePresentMcq(
  stem: string,
  options: Record<string, string>
): EnglishQuickHit | null {
  const cleanStem = (stem || '').trim();
  if (!cleanStem || !/(?:_{2,}|\.{3}|…)/.test(cleanStem)) return null;
  if (!HABITUAL_PRESENT_RE.test(cleanStem)) return null;
  if (/\b(?:not|never\s+mind|did|was|were|will|would|can|could|should|must|have|has|had|yesterday|tomorrow|last\s+\w+|next\s+\w+)\b/i.test(cleanStem)) {
    return null;
  }

  const subjectMatch = cleanStem.match(/(?:^|[.,;:]\s*)(i|you|we|they|he|she|it)\s+(?:(?:always|usually|often|sometimes|seldom|rarely|never)\s+)?(?:_{2,}|\.{3}|…)/i);
  if (!subjectMatch) return null;
  const subject = subjectMatch[1].toLowerCase();
  const isThirdSingular = subject === 'he' || subject === 'she' || subject === 'it';

  const entries = Object.entries(options)
    .map(([key, val]) => [key, (val || '').trim()] as const)
    .filter(([, val]) => /^[a-z]+$/i.test(val));
  if (entries.length < 2) return null;

  const lowerValues = new Set(entries.map(([, val]) => val.toLowerCase()));
  const baseCandidates = [...lowerValues].filter((base) => {
    if (base.length < 2) return false;
    if (/(?:ing|ed)$/.test(base)) return false;
    const third = toThirdPersonSingular(base);
    return third !== base && lowerValues.has(third);
  });
  if (baseCandidates.length !== 1) return null;

  const base = baseCandidates[0];
  const expected = isThirdSingular ? toThirdPersonSingular(base) : base;
  const matches = entries.filter(([, val]) => val.toLowerCase() === expected);
  if (matches.length !== 1) return null;

  const [key, val] = matches[0];
  return {
    answer: `${key}. ${val}`,
    explanation: isThirdSingular
      ? `Simple Present dengan subjek tunggal orang ketiga "${subjectMatch[1]}" membutuhkan kata kerja berakhiran -s/-es ("${val}").`
      : `Simple Present dengan subjek "${subjectMatch[1]}" menggunakan bentuk dasar kata kerja V1 ("${val}").`,
    category: 'BAHASA INGGRIS',
  };
}

export interface EnglishQuizHit extends EnglishQuickHit {
  detectedType: 'BAHASA INGGRIS' | 'PILIHAN GANDA';
  confidence: number;
}

/**
 * Pintu masuk bersama: jawaban singkat, pilihan ganda yang salah satu opsinya
 * persis jawaban itu, lalu tata bahasa Simple Present. Opsi tanpa kecocokan
 * persis membuat solver abstain.
 */
export function solveEnglishQuiz(
  stem: string,
  options: Readonly<Record<string, string>> = {}
): EnglishQuizHit | null {
  const hasOptions = Object.keys(options).length >= 2;
  const hit = solveEnglishQuick(stem);
  if (hit && !hasOptions) return { ...hit, detectedType: 'BAHASA INGGRIS', confidence: 99 };
  if (!hasOptions) return null;

  const option = hit && Object.entries(options).find(([, v]) => v.toLowerCase().trim() === hit.answer.toLowerCase());
  if (hit && option) {
    return {
      ...hit,
      answer: `${option[0]}. ${option[1]}`,
      explanation: `${hit.explanation} (Opsi ${option[0]})`,
      detectedType: 'PILIHAN GANDA',
      confidence: 99,
    };
  }
  const grammarHit = solveSimplePresentMcq(stem, options);
  return grammarHit && { ...grammarHit, detectedType: 'PILIHAN GANDA', confidence: 98 };
}
