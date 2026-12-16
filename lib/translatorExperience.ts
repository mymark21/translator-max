export type TranslatorCategoryId =
  | 'historical'
  | 'fictional'
  | 'dialect'
  | 'slang'
  | 'converter'
  | 'creative'
  | 'general';

export interface TranslatorCategoryMeta {
  id: TranslatorCategoryId;
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  isEntertainment: boolean;
}

export interface TryPill {
  label: string;
  text: string;
}

export interface SamplePair {
  source: string;
  target: string;
  note?: string;
}

export interface StyleModeOption {
  id: 'standard' | 'authentic' | 'playful' | 'concise';
  label: string;
  hint: string;
}

export interface TranslatorExperienceProfile {
  category: TranslatorCategoryMeta;
  sourceLabel: string;
  targetLabel: string;
  reverseSlug?: string;
  /** BCP-47 speech synthesis code when browser TTS can authentically pronounce the target; null to hide TTS. */
  ttsBcp47: string | null;
  tryPills: TryPill[];
  samplePairs: SamplePair[];
  styleModes: StyleModeOption[];
  isEntertainment: boolean;
  seoOverride?: {
    title: string;
    description: string;
  };
}

export const TRANSLATOR_CATEGORIES: Record<TranslatorCategoryId, TranslatorCategoryMeta> = {
  historical: {
    id: 'historical',
    slug: 'historical',
    label: 'Historical & Ancient',
    shortLabel: 'Historical',
    description:
      'Old English, Shakespearean, Victorian, Old Prussian, Ancient Norse, and classical languages reconstructed for study and creative writing.',
    isEntertainment: false,
  },
  fictional: {
    id: 'fictional',
    slug: 'fictional',
    label: 'Fictional & Lore',
    shortLabel: 'Fictional',
    description:
      'Constructed tongues from Middle-earth, Transformers, Star Wars, Dune, Undertale, and tabletop RPG worlds.',
    isEntertainment: true,
  },
  dialect: {
    id: 'dialect',
    slug: 'dialect',
    label: 'Regional Dialects',
    shortLabel: 'Dialects',
    description:
      'Heritage dialects, creoles, and regional varieties—including Hokkien, Teochew, Bicol, St Lucian Kwéyòl, and Argentinian Spanish.',
    isEntertainment: false,
  },
  slang: {
    id: 'slang',
    slug: 'slang',
    label: 'Slang & Internet',
    shortLabel: 'Slang',
    description:
      'Street vernacular, Gen-Z and Gen-Alpha slang, corporate jargon, and expressive internet dialects.',
    isEntertainment: true,
  },
  converter: {
    id: 'converter',
    slug: 'converter',
    label: 'Scripts & Ciphers',
    shortLabel: 'Converters',
    description:
      'Numeral systems, Morse code, binary, ciphers, runes, Wingdings, and script-to-script converters.',
    isEntertainment: false,
  },
  creative: {
    id: 'creative',
    slug: 'creative',
    label: 'Creative & Fun',
    shortLabel: 'Creative',
    description:
      'Multi-round translation chaos, Victorian floriography, anime dialogue styling, pirate talk, and playful persona voices.',
    isEntertainment: true,
  },
  general: {
    id: 'general',
    slug: 'general',
    label: 'Specialty Translators',
    shortLabel: 'Specialty',
    description:
      'Focused translation tools, document converters, and niche language utilities.',
    isEntertainment: false,
  },
};

export const PUBLIC_CATEGORY_IDS: TranslatorCategoryId[] = [
  'historical',
  'fictional',
  'dialect',
  'slang',
  'converter',
  'creative',
];

/**
 * Look up a category metadata entry by its URL slug.
 */
export function getCategoryBySlug(slug: string): TranslatorCategoryMeta | undefined {
  const normalized = slug.trim().toLowerCase();
  return Object.values(TRANSLATOR_CATEGORIES).find((meta) => meta.slug === normalized);
}

const CONVERTER_KEYWORDS = [
  'arabic-numbers',
  'number',
  'numeral',
  'morse',
  'binary',
  'braille',
  'hex',
  'ascii',
  'wingdings',
  'wing-ding',
  'wingding',
  'gaster',
  'glyph',
  'rune',
  'hieroglyph',
  'cipher',
  'caesar',
  'pig-latin',
  'leet',
  'l33t',
  'unicode',
  'fancy-text',
  'upside-down',
  'mirror',
  'zalgo',
  'symbol',
  'a1z26',
  '3-letters-back',
  'cuneiform',
  'ipa',
  'romaji',
  'katakana',
  'baybayin',
  'abbreviation',
  'acronym',
  'cyrillic-alphabet',
  'javascript',
  'code-to-english',
  'sign-language',
  'phonetic',
  'transliterat',
];

const FICTIONAL_KEYWORDS = [
  'sindarin',
  'elvish',
  'elven',
  'quenya',
  'khuzdul',
  'dwarvish',
  'dwarf',
  'klingon',
  'cybertronian',
  'dothraki',
  'valyrian',
  'minion',
  'minions',
  'yoda',
  'mando',
  'huttese',
  'aurebesh',
  'na-vi',
  'navi',
  'parseltongue',
  'dragon',
  'draconic',
  'skyrim',
  'dovahzul',
  'minecraft',
  'enchanting',
  'pokemon',
  'simlish',
  'undertale',
  'hollow-knight',
  'genshin',
  'hyrule',
  'hylian',
  'kryptonian',
  'vulcan',
  'ferengi',
  'orc',
  'goblin',
  'fairy',
  'alien',
  'fictional',
  'high-gothic',
  'warhammer',
  'fremen',
  'abyssal',
  'demon',
  'demonic',
  'angel-language',
  'enochian',
  'elder-scrolls',
  'daedric',
  'atlantean',
  'wakandan',
  'black-speech',
  'mordor',
  'lotr',
  'orcish',
  'ithkuil',
  'newspeak',
  'jawa',
  'bellsybabble',
  'toki-pona',
  'esperanto',
];

const HISTORICAL_KEYWORDS = [
  'old-english',
  'middle-english',
  'early-modern',
  'shakespeare',
  'shakespearean',
  'elizabethan',
  'victorian',
  'medieval',
  'ancient',
  'latin',
  'prussian',
  'norse',
  'viking',
  'saxon',
  'biblical',
  'archaic',
  'ye-old',
  '500-years-ago',
  'sanskrit',
  'sumerian',
  'babylonian',
  'egyptian',
  '1800s',
  '1920s',
  '1930s',
  'classical-greek',
  'koine-greek',
  'old-french',
  'akkadian',
  'coptic',
  'aramaic',
  'phoenician',
  'etruscan',
  'hittite',
  'revolutionary-war',
  'old-church',
  'english-to-gothic',
  'proto-indo-european',
  'bridgerton',
  'mayan',
  'taino',
  'manchu',
];

const SLANG_KEYWORDS = [
  'slang',
  'hood',
  'gen-z',
  'gen-alpha',
  'brainrot',
  'skibidi',
  'rizz',
  'corporate',
  'jargon',
  'bro',
  'gamer',
  'twitch',
  'tiktok',
  'internet',
  'meme',
  'ebonics',
  'aave',
  'african-american-english',
  'roadman',
  'chav',
  'bogan',
  'valley-girl',
  'valley-speech',
  'bimbo',
  'surfer',
  'hip-hop',
  'rap',
  'street',
  'zoomer',
  'millennial',
  'boomer',
  'karen',
  'sarcastic',
  'passive-aggressive',
  'polite',
  'rude',
  'roast',
  'flirt',
  'ganglish',
  'jive',
  'sigma',
  'yn',
];

const DIALECT_KEYWORDS = [
  'teochew',
  'hokkien',
  'taishanese',
  'bicol',
  'bikol',
  'tagalog',
  'cebuano',
  'ilocano',
  'hiligaynon',
  'waray',
  'kapampangan',
  'creole',
  'patois',
  'cantonese',
  'hakka',
  'shanghainese',
  'kansai',
  'scots',
  'irish',
  'welsh',
  'gaelic',
  'scottish',
  'cajun',
  'appalachian',
  'southern',
  'yorkshire',
  'cockney',
  'aussie',
  'australian',
  'british',
  'indian-english',
  'african-english',
  'english-liberia',
  'jamaican',
  'nigerian',
  'pidgin',
  'singlish',
  'manglish',
  'taglish',
  'spanglish',
  'chinglish',
  'swahili',
  'yoruba',
  'igbo',
  'zulu',
  'amharic',
  'kinyarwanda',
  'malagasy',
  'maori',
  'hawaiian',
  'samoan',
  'cherokee',
  'navajo',
  'lakota',
  'dakota',
  'apache',
  'mohawk',
  'comanche',
  'chickasaw',
  'hopi',
  'shoshone',
  'inupiaq',
  'yupik',
  'aleut',
  'algonquian',
  'algonquin',
  'athabaskan',
  'blackfoot',
  'miwok',
  'osage',
  'tlingit',
  'tarahumara',
  'mixteco',
  'akateko',
  'qanjobal',
  'chamorro',
  'pohnpeian',
  'micronesian',
  'native-american',
  'eskimo',
  'pulaar',
  'berber',
  'quechua',
  'nahuatl',
  'basque',
  'catalan',
  'galician',
  'breton',
  'corsican',
  'sardinian',
  'sicilian',
  'neapolitan',
  'bavarian',
  'swiss',
  'flemish',
  'frisian',
  'occitan',
  'luxembourgish',
  'yiddish',
  'ladino',
  'romani',
  'kurdish',
  'pashto',
  'dari',
  'balochi',
  'sindhi',
  'punjabi',
  'marathi',
  'gujarati',
  'tamil',
  'telugu',
  'kannada',
  'malayalam',
  'odia',
  'assamese',
  'nepali',
  'sinhala',
  'burmese',
  'khmer',
  'lao',
  'hmong',
  'mongolian',
  'tibetan',
  'uyghur',
  'kazakh',
  'uzbek',
  'tajik',
  'turkmen',
  'kyrgyz',
  'azerbaijani',
  'georgian',
  'armenian',
  'chechen',
  'tatar',
  'bashkir',
  'chuvash',
  'yakut',
  'inuktitut',
  'greenlandic',
  'sami',
  'faroese',
  'icelandic',
  'maltese',
  'albanian',
  'macedonian',
  'bosnian',
  'montenegrin',
  'slovenian',
  'slovak',
  'czech',
  'polish',
  'ukrainian',
  'belarusian',
  'lithuanian',
  'latvian',
  'estonian',
  'finnish',
  'hungarian',
  'romanian',
  'bulgarian',
  'serbian',
  'croatian',
  'greek',
  'turkish',
  'arabic',
  'hebrew',
  'persian',
  'farsi',
  'urdu',
  'hindi',
  'bengali',
  'indonesian',
  'malay',
  'vietnamese',
  'thai',
  'japanese',
  'korean',
  'chinese',
  'spanish',
  'french',
  'german',
  'italian',
  'portuguese',
  'russian',
  'dutch',
  'swedish',
  'norwegian',
  'danish',
  'hillbilly',
  'dialect',
  'amish',
  'choctaw',
  'creek',
  'muscogee',
  'iroquoian',
  'ojibwe',
  'mixtec',
  'kiche',
  'mandinka',
  'soninke',
  'palauan',
  'rohingya',
  'zomi',
  'ndakaga',
];

const CREATIVE_KEYWORDS = [
  '100-times',
  '1000-times',
  '1000x',
  'million-times',
  'million-words',
  'multiple-times',
  'flower',
  'hanakotoba',
  'pirate',
  'uwu',
  'owo',
  'cat',
  'dog',
  'meow',
  'bark',
  't-rex',
  'emoji',
  'anime',
  'weeb',
  'kawaii',
  'goth',
  'emo',
  'vampire',
  'wizard',
  'knight',
  'royal',
  'posh',
  'fancy',
  'poetic',
  'haiku',
  'song',
  'baby',
  'toddler',
  'caveman',
  'robot',
  'hacker',
  'formal',
  'professional',
  'email',
  'academic',
  'legal',
  'medical',
  'funny',
  'hilarious',
  'cursed',
  'weird',
  'gibberish',
  'reverse',
  'backwards',
  'opposite',
  'gagged',
  'muffled',
  'scary',
  'roblox',
  'rickroll',
  'cheerleader',
  'donald-trump',
  'really-bad-translator',
  'verbose',
  'cockatiel',
  'crayola',
  'drunk-speak',
  'egg-language',
  'horror',
  'monkey',
  'strange',
  'speaking-in-tongues',
  'maoist',
  'fire-letters',
];

/**
 * Short or ambiguous keywords that must match whole hyphen-delimited tokens
 * to avoid substring false positives (e.g., `cat` inside `akateko`, `emo` inside `demonic`).
 */
const EXACT_TOKEN_ONLY = new Set([
  'cat',
  'dog',
  'emo',
  'orc',
  'rap',
  'bro',
  'hex',
  'ipa',
  'lao',
  'goth',
  'yn',
]);

function toSlugForm(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function matchesKeyword(slugText: string, keyword: string): boolean {
  if (!slugText) return false;
  const padded = `-${slugText}-`;
  if (EXACT_TOKEN_ONLY.has(keyword)) {
    return padded.includes(`-${keyword}-`);
  }
  // Match at token start so plurals/inflections like `hieroglyphics` or `numbers` still hit cleanly.
  return padded.includes(`-${keyword}-`) || padded.includes(`-${keyword}`);
}

function matchesAnyKeyword(slugText: string, keywords: string[]): boolean {
  return keywords.some((kw) => matchesKeyword(slugText, kw));
}

function classifyFromSlugText(slugText: string): TranslatorCategoryId | null {
  if (matchesAnyKeyword(slugText, CONVERTER_KEYWORDS)) return 'converter';
  if (matchesAnyKeyword(slugText, FICTIONAL_KEYWORDS)) return 'fictional';
  if (matchesAnyKeyword(slugText, HISTORICAL_KEYWORDS)) return 'historical';
  if (matchesAnyKeyword(slugText, SLANG_KEYWORDS)) return 'slang';
  if (matchesAnyKeyword(slugText, DIALECT_KEYWORDS)) return 'dialect';
  if (matchesAnyKeyword(slugText, CREATIVE_KEYWORDS)) return 'creative';
  return null;
}

/**
 * Deterministic keyword-based classifier covering all specialty translators.
 * Evaluates primary identifiers (`id` and `name`) before falling back to `shortDescription`.
 * Ordering: converter -> fictional -> historical -> slang -> dialect -> creative -> general.
 */
export function classifyTranslator(
  id: string,
  name: string,
  shortDescription?: string,
): TranslatorCategoryId {
  const idSlug = toSlugForm(id);
  const nameSlug = toSlugForm(name);
  const primary = `${idSlug}-${nameSlug}`.replace(/^-+|-+$/g, '');

  // Explicit disambiguations where historical/dialect/fictional/creative terms overlap.
  if (matchesKeyword(primary, 'latin-american')) return 'dialect';
  if (matchesKeyword(primary, 'anime-language')) return 'creative';
  if (matchesKeyword(primary, 'cybertronian')) return 'fictional';
  if (matchesKeyword(primary, 'undertale-gaster') || matchesKeyword(primary, 'undertale')) {
    return 'fictional';
  }
  if (matchesKeyword(primary, 'english-to-gothic')) return 'historical';

  const primaryMatch = classifyFromSlugText(primary);
  if (primaryMatch) return primaryMatch;

  if (shortDescription) {
    const full = `${primary}-${toSlugForm(shortDescription)}`;
    const descMatch = classifyFromSlugText(full);
    if (descMatch) return descMatch;
  }

  return 'general';
}

/**
 * Verified reverse-direction translator slugs existing in `migrate_temp/translator_data/`.
 */
const VERIFIED_REVERSE_SLUGS: Record<string, string> = {
  'old-english-translator': 'old-english-to-modern-english-translator',
  'old-english-to-modern-english-translator': 'modern-english-to-old-english-translator',
  'modern-english-to-old-english-translator': 'old-english-to-modern-english-translator',
  'bicol-to-tagalog-translator': 'tagalog-bicol-translator',
  'tagalog-bicol-translator': 'bicol-to-tagalog-translator',
  'english-to-romaji-translator': 'romaji-to-english-translator',
  'romaji-to-english-translator': 'english-to-romaji-translator',
  'american-to-british-english-translator': 'british-english-to-american-english-translator',
  'british-english-to-american-english-translator': 'american-to-british-english-translator',
  'akkadian-translator': 'akkadian-to-english-translator',
  'akkadian-to-english-translator': 'akkadian-translator',
  'ancient-norse-translator': 'ancient-norse-to-english-translator',
  'ancient-norse-to-english-translator': 'ancient-norse-translator',
  'old-norse-translator': 'old-norse-to-english-translator',
  'old-norse-to-english-translator': 'old-norse-translator',
  'brainrot-english-translator': 'brainrot-to-english-translator',
  'brainrot-to-english-translator': 'brainrot-english-translator',
  'dothraki-language-translator': 'dothraki-to-english',
  'dothraki-to-english': 'dothraki-language-translator',
  'gen-alpha-slang-translator': 'gen-alpha-to-english-translator',
  'gen-alpha-to-english-translator': 'gen-alpha-slang-translator',
  'high-valyrian': 'high-valyrian-to-normal',
  'high-valyrian-to-normal': 'high-valyrian',
  'simlish-translator': 'simlish-to-english-translator',
  'simlish-to-english-translator': 'simlish-translator',
  'wingdings-translator': 'wing-ding-to-english-translator',
  'wing-ding-to-english-translator': 'wingdings-translator',
  'alien-language-translator': 'alien-to-english-translator',
  'alien-to-english-translator': 'alien-language-translator',
  'katakana-to-english-translator': 'japanese-katakana-translator',
  'japanese-katakana-translator': 'katakana-to-english-translator',
};

const STYLE_MODES_BY_CATEGORY: Record<TranslatorCategoryId, StyleModeOption[]> = {
  historical: [
    { id: 'standard', label: 'Balanced Era', hint: 'Clear historical phrasing with readable cadence' },
    { id: 'authentic', label: 'Strict Period', hint: 'Archaic grammar, orthography, and period vocabulary' },
    { id: 'playful', label: 'Theatrical', hint: 'Poetic flourish suited for scripts and roleplay' },
    { id: 'concise', label: 'Inscription', hint: 'Short mottoes, epitaphs, and engraved lines' },
  ],
  fictional: [
    { id: 'standard', label: 'Lore Standard', hint: 'Canon-faithful vocabulary and tone' },
    { id: 'authentic', label: 'Deep Canon', hint: 'Strict morphological rules and script/pronunciation notes' },
    { id: 'playful', label: 'Roleplay Voice', hint: 'Dramatic in-universe cadence for tabletop & cosplay' },
    { id: 'concise', label: 'Battle Cry', hint: 'Short titles, oaths, and callouts' },
  ],
  dialect: [
    { id: 'standard', label: 'Natural', hint: 'Everyday conversational phrasing' },
    { id: 'authentic', label: 'Native Idioms', hint: 'Authentic regional expressions and tone markers' },
    { id: 'playful', label: 'Street / Casual', hint: 'Warm, colloquial phrasing with local flavor' },
    { id: 'concise', label: 'Quick Phrase', hint: 'Compact replies for chat and travel' },
  ],
  slang: [
    { id: 'standard', label: 'Natural Slang', hint: 'Current everyday vernacular without overdoing it' },
    { id: 'authentic', label: 'Full Vernacular', hint: 'Deep idiom rhythm and cultural phrasing' },
    { id: 'playful', label: 'Meme / Roast', hint: 'High-energy banter built for group chats' },
    { id: 'concise', label: 'One-Liner', hint: 'Short punchy captions and replies' },
  ],
  converter: [
    { id: 'standard', label: 'Exact Output', hint: 'Direct 1-to-1 conversion preserving structure' },
    { id: 'authentic', label: 'Annotated', hint: 'Converted output with formatting or script notes' },
    { id: 'concise', label: 'Raw Symbols', hint: 'Clean output only for instant copy-paste' },
  ],
  creative: [
    { id: 'standard', label: 'Signature Style', hint: 'Balanced transformation keeping core meaning' },
    { id: 'playful', label: 'Maximum Chaos', hint: 'Amplified humor, drama, and creative flair' },
    { id: 'authentic', label: 'Rich Detail', hint: 'Extended imagery and expressive nuance' },
    { id: 'concise', label: 'Short Punch', hint: 'Compact shareable lines' },
  ],
  general: [
    { id: 'standard', label: 'Standard', hint: 'Clear, accurate everyday translation' },
    { id: 'authentic', label: 'Idiomatic', hint: 'Natural phrasing tailored to context' },
    { id: 'concise', label: 'Concise', hint: 'Short, direct wording' },
  ],
};

const FALLBACK_TRY_PILLS: Record<TranslatorCategoryId, TryPill[]> = {
  historical: [
    { label: 'Greeting', text: 'Hello, traveler! May peace follow your footsteps.' },
    { label: 'Oath', text: 'I swear by honor and truth never to yield.' },
    { label: 'Farewell', text: 'Farewell until the dawn breaks anew.' },
  ],
  fictional: [
    { label: 'Battle cry', text: 'Stand firm! Today we defend our realm together.' },
    { label: 'Greeting', text: 'Well met, stranger from beyond the mountains.' },
    { label: 'Prophecy', text: 'When the twin stars align, the ancient gate shall open.' },
  ],
  dialect: [
    { label: 'Greeting', text: 'Good morning! Have you eaten yet today?' },
    { label: 'Directions', text: 'Excuse me, how do I get to the market?' },
    { label: 'Gratitude', text: 'Thank you so much for helping my family.' },
  ],
  slang: [
    { label: 'Compliment', text: 'That new outfit looks genuinely impressive today.' },
    { label: 'Weekend vibe', text: 'I am completely exhausted and ready for the weekend.' },
    { label: 'Check-in', text: 'Let me know when you arrive so we can leave.' },
  ],
  converter: [
    { label: 'Greeting', text: 'Hello world! Meet at Gate 4 at 18:30.' },
    { label: 'Numbers & date', text: 'Order #2048 confirmed for 12/05/2026.' },
    { label: 'Secret note', text: 'The hidden key is under the old stone.' },
  ],
  creative: [
    { label: 'Daily gripe', text: 'I forgot my umbrella and now it is pouring rain.' },
    { label: 'Coffee run', text: 'Could you grab me an iced coffee on your way?' },
    { label: 'Celebration', text: 'Congratulations on finishing that massive project!' },
  ],
  general: [
    { label: 'Greeting', text: 'Hello! How can I help you today?' },
    { label: 'Polite request', text: 'Could you please explain how this works?' },
    { label: 'Thank you', text: 'Thank you very much for your time and support.' },
  ],
};

interface CuratedTranslatorSpec {
  categoryId?: TranslatorCategoryId;
  sourceLabel: string;
  targetLabel: string;
  reverseSlug?: string;
  ttsBcp47: string | null;
  tryPills: TryPill[];
  samplePairs: SamplePair[];
  styleModes?: StyleModeOption[];
  seoOverride?: {
    title: string;
    description: string;
  };
}

const CURATED_EXPERIENCES: Record<string, CuratedTranslatorSpec> = {
  'old-english-translator': {
    categoryId: 'historical',
    sourceLabel: 'Modern English',
    targetLabel: 'Old English',
    reverseSlug: 'old-english-to-modern-english-translator',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Hello, friend! How fare you this morning?' },
      { label: 'Traveler', text: 'I am a traveler from afar seeking shelter.' },
      { label: 'Gratitude', text: 'Thank you kindly for your hospitality.' },
    ],
    samplePairs: [
      { source: 'Hello, friend!', target: 'Wes hāl, frēond!', note: 'Traditional Anglo-Saxon greeting' },
      { source: 'Good morning', target: 'Gōdne morgen', note: 'Early West Saxon phrasing' },
      { source: 'I am a traveler from afar.', target: 'Ic eom wegferend of feorran.', note: 'Historical prose word order' },
      { source: 'Thank you kindly.', target: 'Ic þancie þē holdlīce.', note: 'Uses thorn (þ) for "th"' },
    ],
    seoOverride: {
      title: 'Old English Translator — Modern English to Anglo-Saxon (450–1150 AD)',
      description:
        'Translate Modern English into authentic Old English (Anglo-Saxon) with þ, ð, and æ orthography, historical grammar, and period-accurate vocabulary.',
    },
  },
  'old-english-to-modern-english-translator': {
    categoryId: 'historical',
    sourceLabel: 'Old English',
    targetLabel: 'Modern English',
    reverseSlug: 'modern-english-to-old-english-translator',
    ttsBcp47: 'en-US',
    tryPills: [
      { label: 'Salutation', text: 'Wes hāl, frēond! Hū fērst þū?' },
      { label: 'Beowulf line', text: 'Hwæt! Wē Gār-Dena in gēardagum' },
      { label: 'Thanks', text: 'Ic þancie þē mid ealre heortan.' },
    ],
    samplePairs: [
      { source: 'Wes hāl, frēond!', target: 'Be well, friend! (Hello, friend!)', note: 'Classic Anglo-Saxon salutation' },
      { source: 'Hwæt! Wē Gār-Dena in gēardagum', target: 'Listen! We Spear-Danes in days of yore', note: 'Opening line of Beowulf' },
      { source: 'Ic þancie þē.', target: 'I thank you.', note: 'West Saxon verb conjugation' },
      { source: 'Fæder ūre þū þe eart on heofonum', target: 'Our Father, who art in heaven', note: 'Historical manuscript prose' },
    ],
    seoOverride: {
      title: 'Old English to Modern English Translator — Anglo-Saxon Decoder',
      description:
        'Translate Old English (Anglo-Saxon, Beowulf-era texts) into clear Modern English while preserving historical tone and meaning.',
    },
  },
  'modern-english-to-old-english-translator': {
    categoryId: 'historical',
    sourceLabel: 'Modern English',
    targetLabel: 'Old English',
    reverseSlug: 'old-english-to-modern-english-translator',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Hail, friend! Good fortune upon your house.' },
      { label: 'Motto', text: 'Strength in winter, wisdom in council.' },
      { label: 'Departure', text: 'Ride safely through the dark forest.' },
    ],
    samplePairs: [
      { source: 'Hello, friend!', target: 'Wes hāl, frēond!', note: 'West Saxon standard greeting' },
      { source: 'Good morning', target: 'Gōdne morgen', note: 'Period-accurate salutation' },
      { source: 'I am a traveler from afar.', target: 'Ic eom wegferend of feorran.', note: 'Authentic Anglo-Saxon syntax' },
      { source: 'Thank you kindly.', target: 'Ic þancie þē holdlīce.', note: 'Preserves þ/ð characters' },
    ],
    seoOverride: {
      title: 'Modern English to Old English Translator — Authentic Anglo-Saxon',
      description:
        'Convert Modern English into historical Old English with West Saxon grammar, þ/ð runes, and authentic medieval vocabulary.',
    },
  },
  'shakespearean-translator': {
    categoryId: 'historical',
    sourceLabel: 'Modern English',
    targetLabel: 'Shakespearean English',
    ttsBcp47: null,
    tryPills: [
      { label: 'Question', text: 'Where are you going so late tonight?' },
      { label: 'Dramatic line', text: 'I do not trust a single word he says.' },
      { label: 'Compliment', text: 'You look radiant under the moonlight.' },
    ],
    samplePairs: [
      { source: 'Where are you going?', target: 'Whither dost thou wander?', note: 'Early Modern "whither" & "thou"' },
      { source: 'Thank you very much.', target: 'Gramercy, good my friend!', note: 'Authentic Elizabethan gratitude' },
      { source: 'I do not believe you.', target: 'Thou speakest naught but folly!', note: 'Dramatic iambic cadence' },
      { source: 'Good night, sleep well.', target: 'Good morrow till dawn, sweet rest attend thee.', note: 'Poetic parting phrase' },
    ],
    seoOverride: {
      title: 'Shakespearean Translator — Modern English to Elizabethan Prose',
      description:
        'Transform Modern English into poetic Shakespearean English with Early Modern pronouns (thou/thee), Elizabethan idioms, and dramatic cadence.',
    },
  },
  'prussian-translator': {
    categoryId: 'historical',
    sourceLabel: 'Modern English',
    targetLabel: 'Old Prussian',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Good morning, brother!' },
      { label: 'Nature', text: 'Water, bread, and fire by the oak.' },
      { label: 'Resolve', text: 'Stay strong and guard the border.' },
    ],
    samplePairs: [
      { source: 'Good morning', target: 'Kails ankstināi', note: 'Reconstructed Old Prussian greeting' },
      { source: 'Thank you', target: 'Dīnkauja', note: 'Attested Baltic gratitude root' },
      { source: 'Water and bread', target: 'Wundan bhe geits', note: 'Elbing Vocabulary attested nouns' },
      { source: 'Brother, stay strong.', target: 'Brāti, būsais spārtas.', note: 'West Baltic imperative form' },
    ],
    seoOverride: {
      title: 'Old Prussian Translator — Reconstructed West Baltic Language',
      description:
        'Translate Modern English into reconstructed Old Prussian using attested Elbing Vocabulary and Basel Epigram West Baltic roots.',
    },
  },
  '1800s-english-translator': {
    categoryId: 'historical',
    sourceLabel: 'Modern English',
    targetLabel: '1800s Victorian English',
    ttsBcp47: null,
    tryPills: [
      { label: 'Polite request', text: 'Can you help me carry these books?' },
      { label: 'Praise', text: 'That dinner party was awesome!' },
      { label: 'Excuse', text: 'Sorry I am late, traffic was terrible.' },
    ],
    samplePairs: [
      { source: 'I am really tired today.', target: 'I find myself quite fatigued this afternoon.', note: 'Victorian understatement' },
      { source: 'That was awesome!', target: 'That was truly most splendid!', note: '19th-century polite praise' },
      { source: 'Can you help me out?', target: 'Might I impose upon your kind assistance?', note: 'Formal parlor etiquette' },
      { source: 'See you later.', target: 'I bid you good day until we meet again.', note: 'Refined Victorian farewell' },
    ],
    seoOverride: {
      title: '1800s English Translator — Victorian & Regency Era Prose',
      description:
        'Transform modern text into authentic 1800s Victorian English with refined etiquette, period vocabulary, and formal 19th-century phrasing.',
    },
  },
  'cybertronian-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Cybertronian',
    ttsBcp47: null,
    tryPills: [
      { label: 'Autobot rally', text: 'Autobots, transform and hold the line!' },
      { label: 'Greeting', text: 'May your spark burn bright, warrior.' },
      { label: 'Mission', text: 'We must protect the AllSpark before sunset.' },
    ],
    samplePairs: [
      { source: 'We must protect Earth.', target: 'By the AllSpark, we must defend this world, Autobots!', note: 'Heroic Cybertronian cadence' },
      { source: 'Good morning, warrior.', target: 'Greetings, spark-brother. Prime cycles await.', note: 'Mechanical-lore salutation' },
      { source: 'Do not retreat!', target: 'Hold the line! Till all are one!', note: 'Iconic Transformers battle cry' },
      { source: 'Thank you for your help.', target: 'Your optics and loyalty honor Primus.', note: 'Lore-infused gratitude' },
    ],
    seoOverride: {
      title: 'Cybertronian Translator — English to Transformers Lore Language',
      description:
        'Translate English into Cybertronian with mechanical precision, Autobot & Decepticon cadence, and Transformers lore terminology.',
    },
  },
  'sindarin-elvish-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Sindarin Elvish',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Well met, my dear friend!' },
      { label: 'Gratitude', text: 'Thank you for guiding us safely.' },
      { label: 'Moria gate', text: 'Speak friend and enter.' },
    ],
    samplePairs: [
      { source: 'Well met, friend', target: 'Mae govannen, mellon', note: 'Canonical Tolkien greeting' },
      { source: 'Good night', target: 'Dû vae', note: 'Evening parting in Sindarin' },
      { source: 'Thank you', target: 'Hannon le', note: 'Canonical Elvish gratitude' },
      { source: 'Speak friend and enter', target: 'Pedo mellon a minno', note: 'Doors of Durin inscription' },
    ],
    seoOverride: {
      title: 'Sindarin Elvish Translator — English to Tolkien Elven & Tengwar',
      description:
        'Translate English to Sindarin Elvish with linguistically grounded Tolkien vocabulary, consonant mutations, and Elven lore accuracy.',
    },
  },
  'khuzdul-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Khuzdul (Dwarvish)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Battle cry', text: 'Axes of the Dwarves! Stand strong!' },
      { label: 'Craft', text: 'Forged in deep stone and ancient fire.' },
      { label: 'Salute', text: 'Hail, king beneath the mountain!' },
    ],
    samplePairs: [
      { source: 'Axes of the Dwarves!', target: 'Baruk Khazâd!', note: 'Canonical Tolkien battle cry' },
      { source: 'The Dwarves are upon you!', target: 'Khazâd ai-mênu!', note: 'Traditional Khuzdul challenge' },
      { source: 'Iron and stone', target: 'Angar du Khazad-dûm', note: 'Neo-Khuzdul triliteral root style' },
      { source: 'Hail, mountain king!', target: 'Shathûr, uzbad Khazâd!', note: 'Dwarvish honorific cadence' },
    ],
    seoOverride: {
      title: 'Khuzdul Translator — English to Tolkien Dwarvish (Baruk Khazâd!)',
      description:
        'Translate English into Khuzdul, Tolkien’s secret Dwarvish tongue, built with triliteral roots, guttural consonants, and mountain-lore honorifics.',
    },
  },
  'dwarvish-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Dwarvish (Khuzdul)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Battle cry', text: 'Raise your axes and guard the gate!' },
      { label: 'Tavern toast', text: 'To stone, gold, and loyal kin!' },
      { label: 'Oath', text: 'No dragon shall claim our halls.' },
    ],
    samplePairs: [
      { source: 'Axes of the Dwarves!', target: 'Baruk Khazâd!', note: 'Canonical Middle-earth cry' },
      { source: 'The Dwarves are upon you!', target: 'Khazâd ai-mênu!', note: 'Ancient Khuzdul challenge' },
      { source: 'Iron and stone', target: 'Angar du Khazad-dûm', note: 'Root-based Dwarvish compound' },
      { source: 'Hail, mountain king!', target: 'Shathûr, uzbad Khazâd!', note: 'Formal hall greeting' },
    ],
  },
  'undertale-gaster-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Gaster-Speak (Wingdings)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Entry 17', text: 'Dark, darker, yet darker' },
      { label: 'Warning', text: 'Beware the man who speaks in hands' },
      { label: 'Observation', text: 'This next experiment seems very interesting.' },
    ],
    samplePairs: [
      { source: 'Dark, darker, yet darker', target: '👎︎✌︎☼︎😐︎ 👎︎✌︎☼︎😐︎☜︎☼︎ ✡︎☜︎❄︎ 👎︎✌︎☼︎😐︎☜︎☼︎', note: 'Entry Number Seventeen motif' },
      { source: 'Beware the man who speaks in hands', target: '👌︎☜︎🕈︎✌︎☼︎☜︎ ❄︎☟︎☜︎ 💣︎✌︎☠︎ 🕈︎☟︎⚐︎ 💧︎🏱︎☜︎✌︎😐︎💧︎ ✋︎☠︎ ☟︎✌︎☠︎👎︎💧︎', note: 'Wingdings glyph encoding' },
      { source: 'Hello', target: '☟︎☜︎☹︎☹︎⚐︎', note: 'Void-touched symbol output' },
      { source: 'Very interesting', target: '✞︎☜︎☼︎✡︎ ✋︎☠︎❄︎☜︎☼︎☜︎💧︎❄︎✋︎☠︎☝︎', note: 'Royal Scientist cadence' },
    ],
    seoOverride: {
      title: 'Undertale Gaster Translator — English to Wingdings & Void-Speak',
      description:
        'Convert English into W.D. Gaster’s cryptic Wingdings glyph style and glitch-lore Undertale phrasing.',
    },
  },
  'kryptonian-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Kryptonian',
    ttsBcp47: null,
    tryPills: [
      { label: 'Crest motto', text: 'Hope shines brighter than any sun.' },
      { label: 'Greeting', text: 'Welcome to the Fortress of Solitude.' },
      { label: 'Vow', text: 'Truth, justice, and courage endure.' },
    ],
    samplePairs: [
      { source: 'Hope never dies', target: 'El-lorath ka-vel', note: 'House of El motto cadence' },
      { source: 'Welcome to Earth', target: 'Zor-ven Rao-krel', note: 'Formal Kryptonian greeting' },
      { source: 'Strength through unity', target: 'Krypton-va dar-el', note: 'Ceremonial DC lore phrasing' },
      { source: 'Stand tall, hero', target: 'Vex-ora, kal-el', note: 'Inspirational Kryptonian address' },
    ],
  },
  'high-gothic-warhammer-40k-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'High Gothic (40K)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Litany', text: 'For the Emperor, hold the bastion!' },
      { label: 'Inquisition', text: 'Innocence proves nothing under scrutiny.' },
      { label: 'Prayer', text: 'May the Astronomican light our void-path.' },
    ],
    samplePairs: [
      { source: 'For the Emperor!', target: 'Pro Imperatore! Gloria Aeterna!', note: 'Ecclesiarchy liturgical Latin' },
      { source: 'Do not falter, soldier.', target: 'Sta firmiter, miles Imperii.', note: 'High Gothic military command' },
      { source: 'Knowledge is power.', target: 'Scientia est potestas, ignis fidei.', note: 'Inquisition ceremonial motto' },
      { source: 'May light guide our path.', target: 'Lux Astronomican viam nostram dirigat.', note: 'Imperial High Gothic prayer' },
    ],
  },
  'fremen-translator': {
    categoryId: 'fictional',
    sourceLabel: 'English',
    targetLabel: 'Fremen (Chakobsa)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Desert law', text: 'Water belongs to the tribe on Arrakis.' },
      { label: 'Walk silent', text: 'Walk without rhythm across the open sand.' },
      { label: 'Honor', text: 'May your crysknife never fail you.' },
    ],
    samplePairs: [
      { source: 'May your knife chip and shatter.', target: 'Bi-la kaifa — may your crysknife fail in the sand.', note: 'Canonical Dune Sietch phrase' },
      { source: 'Water is life.', target: 'Water belongs to the tribe, the sacred bond of Arrakis.', note: 'Desert-first Fremen worldview' },
      { source: 'Walk without rhythm.', target: 'Move like the shifting dune, unseen by Shai-Hulud.', note: 'Deep-desert survival wisdom' },
      { source: 'Thank you, friend.', target: 'You have shared your water-bond with me, sietch-kin.', note: 'Honorific Fremen gratitude' },
    ],
  },
  'arabic-numbers-translator': {
    categoryId: 'converter',
    sourceLabel: 'English Digits (0-9)',
    targetLabel: 'Eastern Arabic Numerals (٠-٩)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Phone number', text: 'Call 123-456-7890' },
      { label: 'Date & year', text: 'December 16, 2026' },
      { label: 'Price & percent', text: 'Save 25.5% on order #408' },
    ],
    samplePairs: [
      { source: '2026', target: '٢٠٢٦', note: 'Standard 4-digit year' },
      { source: '123-456-7890', target: '١٢٣-٤٥٦-٧٨٩٠', note: 'Preserves hyphens and separators' },
      { source: '98.5%', target: '٩٨.٥%', note: 'Decimals and percent signs intact' },
      { source: 'Room 404, Floor 12', target: 'Room ٤٠٤, Floor ١٢', note: 'Converts inline digits only' },
    ],
    seoOverride: {
      title: 'English to Arabic Numbers Converter (123 to ١٢٣) — Instant & Free',
      description:
        'Convert English digits (0-9) to Eastern Arabic numerals (٠-٩) instantly. Preserves phone numbers, dates, decimals, and mixed text with one-click copy.',
    },
  },
  'teochew-translator': {
    categoryId: 'dialect',
    sourceLabel: 'English',
    targetLabel: "Teochew (Peng'im + Hanzi)",
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Hello! Have you eaten yet?' },
      { label: 'Thanks', text: 'Thank you very much for your kindness.' },
      { label: 'Preference', text: 'I really like drinking tea here.' },
    ],
    samplePairs: [
      { source: 'Hello / How are you?', target: '汝好嗎？ (Le² ho² mo⁵?)', note: "Peng'im with 8-tone numbering" },
      { source: 'Thank you', target: '多謝 (Do¹ sia⁷)', note: 'Everyday polite thanks' },
      { source: 'Have you eaten yet?', target: '食飯未？ (Jiah⁸ bung⁷ bue⁷?)', note: 'Traditional Chaoshan greeting' },
      { source: 'I really like this.', target: '我真歡喜者個。 (Wa³ zing¹ huã¹ hi² jia² gai⁵.)', note: 'Colloquial Teochew phrasing' },
    ],
    seoOverride: {
      title: 'Teochew Translator — English to Teochew (Peng’im & Hanzi)',
      description:
        'Translate English to Teochew dialect with numbered Peng’im romanization (8 tones), Hanzi characters, and authentic Chaoshan expressions.',
    },
  },
  'hokkien-translator': {
    categoryId: 'dialect',
    sourceLabel: 'English',
    targetLabel: 'Hokkien (TW / MY / SG)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Have you eaten yet today?' },
      { label: 'Market', text: 'How much does this bowl cost?' },
      { label: 'Reply', text: 'I do not know, let me ask Grandma.' },
    ],
    samplePairs: [
      { source: 'Have you eaten?', target: '食飽未？ (Chia̍h-pá--bē?)', note: 'Classic Taiwanese/Minnan greeting' },
      { source: 'Thank you', target: '多謝 (To-siā)', note: 'Standard Pe̍h-ōe-jī romanization' },
      { source: 'I do not know', target: '我毋知 (Guá m̄-tsai)', note: 'Tâi-lô tonal spelling' },
      { source: 'How much does this cost?', target: '這偌濟錢？ (Che guā-chē chîⁿ?)', note: 'Common across TW, MY, and SG' },
    ],
    seoOverride: {
      title: 'Hokkien Translator — Taiwanese, Malaysian & Singaporean Minnan',
      description:
        'Translate English to Hokkien with Pe̍h-ōe-jī / Tâi-lô romanization, Hanzi, and regional phrasing for Taiwanese, Malaysian, and Singaporean Hokkien.',
    },
  },
  'bicol-to-tagalog-translator': {
    categoryId: 'dialect',
    sourceLabel: 'Bicol (Bikolano)',
    targetLabel: 'Tagalog (Filipino)',
    reverseSlug: 'tagalog-bicol-translator',
    ttsBcp47: 'fil-PH',
    tryPills: [
      { label: 'Greeting', text: 'Marhay na aga saimo!' },
      { label: 'Gratitude', text: 'Dios mabalos sa tabang mo.' },
      { label: 'Question', text: 'Sain ka maduman ngunyan?' },
    ],
    samplePairs: [
      { source: 'Marhay na aga', target: 'Magandang umaga', note: 'Good morning (Central Bikol -> Tagalog)' },
      { source: 'Dios mabalos', target: 'Maraming salamat', note: 'Thank you (lit. May God repay you)' },
      { source: 'Sain ka maduman?', target: 'Saan ka pupunta?', note: 'Where are you going?' },
      { source: 'Namumutan taka', target: 'Mahal kita', note: 'I love you' },
    ],
    seoOverride: {
      title: 'Bicol to Tagalog Translator — Free Instant Bikolano to Filipino',
      description:
        'Translate Bicol (Bikolano) to Tagalog and Filipino accurately in seconds. Covers Central Bikol phrases, everyday idioms, and natural Tagalog phrasing.',
    },
  },
  'tagalog-bicol-translator': {
    categoryId: 'dialect',
    sourceLabel: 'Tagalog (Filipino)',
    targetLabel: 'Bicol (Bikolano)',
    reverseSlug: 'bicol-to-tagalog-translator',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Magandang umaga po sa inyo!' },
      { label: 'Gratitude', text: 'Maraming salamat sa tulong mo.' },
      { label: 'Question', text: 'Saan ka pupunta mamaya?' },
    ],
    samplePairs: [
      { source: 'Magandang umaga', target: 'Marhay na aga', note: 'Good morning (Tagalog -> Central Bikol)' },
      { source: 'Maraming salamat', target: 'Dios mabalos', note: 'Warm Bicolano gratitude' },
      { source: 'Saan ka pupunta?', target: 'Sain ka maduman?', note: 'Everyday Naga/Legazpi Bicol' },
      { source: 'Mahal kita', target: 'Namumutan taka', note: 'Expressing affection in Bikolano' },
    ],
    seoOverride: {
      title: 'Tagalog to Bicol Translator — Free Filipino to Bikolano Converter',
      description:
        'Translate Tagalog and Filipino into authentic Bicol (Bikolano) dialects instantly. Supports Albay, Naga, and conversational regional expressions.',
    },
  },
  'st-lucian-creole-translator': {
    categoryId: 'dialect',
    sourceLabel: 'English',
    targetLabel: 'St Lucian Creole (Kwéyòl)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Good morning! How are you doing?' },
      { label: 'Gratitude', text: 'Thank you very much for your welcome.' },
      { label: 'Reply', text: 'Everything is good, see you tomorrow.' },
    ],
    samplePairs: [
      { source: 'Good morning', target: 'Bonmaten', note: 'Kwéyòl daytime greeting' },
      { source: 'How are you?', target: 'Sa ka fèt?', note: 'Everyday St Lucian greeting' },
      { source: 'Thank you very much', target: 'Mèsi anpil', note: 'French-lexifier Kwéyòl phrase' },
      { source: 'I am doing fine', target: 'Mwen la, tou byen', note: 'Natural conversational reply' },
    ],
    seoOverride: {
      title: 'St Lucian Creole Translator — English to Kwéyòl Phrases',
      description:
        'Translate English into authentic St Lucian Creole (Kwéyòl) with Caribbean idioms, French-African roots, and warm everyday phrasing.',
    },
  },
  'argentinian-spanish-translator': {
    categoryId: 'dialect',
    sourceLabel: 'English',
    targetLabel: 'Argentinian Spanish',
    ttsBcp47: 'es-AR',
    tryPills: [
      { label: 'Greeting', text: 'Hey friend, how are things going?' },
      { label: 'Invite', text: 'Come over here for a minute!' },
      { label: 'Praise', text: 'That concert last night was amazing!' },
    ],
    samplePairs: [
      { source: 'Hey friend, how are you?', target: 'Che boludo, ¿cómo andás?', note: 'Rioplatense "che" & voseo conjugation' },
      { source: 'Come here for a second', target: 'Vení para acá un toque', note: 'Voseo imperative ("vení") + Lunfardo' },
      { source: 'That party was amazing!', target: '¡Esa fiesta estuvo re piola!', note: 'Buenos Aires colloquial slang' },
      { source: 'I am going to work now', target: 'Me voy a laburar ahora', note: 'Lunfardo "laburar" (to work)' },
    ],
    seoOverride: {
      title: 'Argentinian Spanish Translator — Voseo & Lunfardo Slang',
      description:
        'Translate English to authentic Argentinian Spanish (Castellano Rioplatense) with natural voseo, che expressions, and Buenos Aires Lunfardo slang.',
    },
  },
  'cape-verdean-creole-translator': {
    categoryId: 'dialect',
    sourceLabel: 'English',
    targetLabel: 'Cape Verdean Creole (Kriolu)',
    ttsBcp47: null,
    tryPills: [
      { label: 'Greeting', text: 'Good morning! How are you?' },
      { label: 'Thanks', text: 'Thank you very much, my friend.' },
      { label: 'Reply', text: 'Everything is going well today.' },
    ],
    samplePairs: [
      { source: 'Good morning', target: 'Bon dia', note: 'Kriolu morning greeting' },
      { source: 'How are you?', target: 'Modi ki bu sta?', note: 'Common Kriolu phrasing' },
      { source: 'Thank you very much', target: 'Obrigadu txeu', note: 'Everyday expression of thanks' },
      { source: 'Everything is fine', target: 'Tudo dretu', note: 'Warm conversational reply' },
    ],
  },
  'hood-slang-translator': {
    categoryId: 'slang',
    sourceLabel: 'Standard English',
    targetLabel: 'Hood Slang',
    ttsBcp47: null,
    tryPills: [
      { label: 'Compliment', text: 'That outfit looks really good today.' },
      { label: 'Tired', text: 'I am completely exhausted after that shift.' },
      { label: 'Leaving', text: 'Let us leave right now before traffic starts.' },
    ],
    samplePairs: [
      { source: 'That outfit looks really good.', target: 'Yo, that fit is straight fire, no cap.', note: 'Modern urban compliment' },
      { source: 'I am exhausted after work.', target: 'Bruh, I’m deadass beat after that shift.', note: 'Casual conversational tone' },
      { source: 'Let us leave right now.', target: 'Bet, we boutta slide right now.', note: 'Action-oriented slang phrasing' },
      { source: 'He is telling the truth.', target: 'He keeping it a buck, for real.', note: 'Idiomatic expression' },
    ],
    seoOverride: {
      title: 'Hood Slang Translator — Standard English to Authentic Street Slang',
      description:
        'Convert standard English into natural hood slang and modern street vernacular with authentic rhythm, idioms, and tone options.',
    },
  },
  'anime-language-japanese-translator': {
    categoryId: 'creative',
    sourceLabel: 'English',
    targetLabel: 'Anime Japanese',
    ttsBcp47: 'ja-JP',
    tryPills: [
      { label: 'Shonen vow', text: 'I will never give up on my friends!' },
      { label: 'Shock', text: 'What?! That is completely impossible!' },
      { label: 'Senpai', text: 'Wait for me, senpai!' },
    ],
    samplePairs: [
      { source: 'I will never give up!', target: '絶対に諦めない！ (Zettai ni akiramenai!)', note: 'Shonen protagonist resolve' },
      { source: 'Wait for me, senpai!', target: '待ってください、先輩！ (Matte kudasai, senpai!)', note: 'Classic honorific phrasing' },
      { source: 'What?! Impossible!', target: 'な、なんだって！？ありえない！ (Na, nandatte!? Arienai!)', note: 'Dramatic anime reaction' },
      { source: 'Thank you so much!', target: '本当にありがとう！ (Hontō ni arigatō!)', note: 'Warm heartfelt expression' },
    ],
    seoOverride: {
      title: 'Anime Japanese Translator — English to Dramatic Anime Phrases',
      description:
        'Turn everyday English into expressive anime-style Japanese with honorifics, romaji, and shonen/shojo dramatic flair.',
    },
  },
  'flower-translator': {
    categoryId: 'creative',
    sourceLabel: 'English',
    targetLabel: 'Victorian Floriography',
    ttsBcp47: null,
    tryPills: [
      { label: 'Apology', text: 'I am truly sorry, please forgive me.' },
      { label: 'Admiration', text: 'I admire your quiet strength and grace.' },
      { label: 'Remembrance', text: 'Remember me wherever life takes you.' },
    ],
    samplePairs: [
      { source: 'I admire your strength.', target: 'Oak Leaf & Gladiolus — Quiet strength and unwavering devotion.', note: 'Victorian floriography pairing' },
      { source: 'I am sorry, please forgive me.', target: 'Purple Hyacinth — Deep sorrow and a humble plea for forgiveness.', note: 'Classic apology symbolism' },
      { source: 'Remember me always.', target: 'Forget-Me-Not & Rosemary — Faithful remembrance across time.', note: 'Traditional memory motif' },
      { source: 'You bring me joy.', target: 'Yellow Tulip & Sunflower — Cheerful radiance and pure warmth.', note: 'Expressive bouquet language' },
    ],
    seoOverride: {
      title: 'Flower Language Translator — Victorian Floriography Bouquet Meanings',
      description:
        'Translate messages, emotions, and confessions into Victorian floriography—symbolic flowers and bouquet meanings.',
    },
  },
  'google-translated-100-times-translator': {
    categoryId: 'creative',
    sourceLabel: 'English',
    targetLabel: '100x Translate Chaos',
    ttsBcp47: null,
    tryPills: [
      { label: 'Umbrella', text: 'I forgot my umbrella at home.' },
      { label: 'Coffee order', text: 'Can I order a cup of hot coffee?' },
      { label: 'Birthday', text: 'Happy birthday! Wishing you a great year.' },
    ],
    samplePairs: [
      { source: 'I forgot my umbrella at home.', target: 'The protective rain-dome was abandoned inside the dwelling.', note: 'Multi-hop semantic drift' },
      { source: 'Can I order a cup of coffee?', target: 'Permit me to summon one vessel of dark bean elixir.', note: 'Chaotic round-trip phrasing' },
      { source: 'Happy birthday to you!', target: 'Joyful anniversary of your initial planetary arrival!', note: 'Machine-loop literalism' },
      { source: 'Let us meet at five o’clock.', target: 'We shall collide when the clock strikes the fifth hour.', note: 'Comedic over-translation' },
    ],
    seoOverride: {
      title: 'Google Translated 100 Times Translator — Hilarious Multi-Hop Chaos',
      description:
        'Simulate 100 rounds of back-and-forth translation for hilariously warped, meme-worthy results in one click.',
    },
  },
  'google-translate-1000-times-translator': {
    categoryId: 'creative',
    sourceLabel: 'English',
    targetLabel: '1000x Translate Chaos',
    ttsBcp47: null,
    tryPills: [
      { label: 'Errand', text: 'I am going to the grocery store.' },
      { label: 'Door', text: 'Please close the door behind you.' },
      { label: 'Cat nap', text: 'My cat is sleeping on the sofa.' },
    ],
    samplePairs: [
      { source: 'I am going to the grocery store.', target: 'I march toward the vegetable cathedral of sustenance.', note: 'Extreme 1000-round drift' },
      { source: 'Please close the door.', target: 'Kindly seal the wooden portal of wind.', note: 'Absurdist multi-hop mutation' },
      { source: 'My cat is sleeping on the sofa.', target: 'The miniature velvet tiger slumbers atop the cushioned throne.', note: 'Surreal poetic distortion' },
      { source: 'Good luck on your exam!', target: 'May victorious stars bless your parchment interrogation!', note: 'Chaotic meme-ready output' },
    ],
    seoOverride: {
      title: 'Google Translate 1000 Times Translator — Maximum Semantic Chaos',
      description:
        'Push ordinary sentences through 1000 simulated translation loops for gloriously absurd, viral meme text.',
    },
  },
  '100-times-translator': {
    categoryId: 'creative',
    sourceLabel: 'English',
    targetLabel: '100x Exaggerated English',
    ttsBcp47: null,
    tryPills: [
      { label: 'Weather', text: 'It is a little hot outside today.' },
      { label: 'Review', text: 'That movie was actually pretty good.' },
      { label: 'Nap time', text: 'I really need a quick nap.' },
    ],
    samplePairs: [
      { source: 'It is a little hot today.', target: 'THE SUN HAS PERSONALLY DECLARED WAR ON MY EXISTENCE TODAY!', note: '100x hyperbolic amplification' },
      { source: 'That movie was pretty good.', target: 'THAT CINEMATIC MASTERPIECE REWIRED MY ENTIRE SOUL FOREVER!', note: 'Dramatic meme exaggeration' },
      { source: 'I need a nap.', target: 'MY SPIRIT DEMANDS ONE HUNDRED YEARS OF UNINTERRUPTED SLUMBER!', note: 'Comedic overstatement' },
      { source: 'Thanks for the coffee.', target: 'YOU HAVE BESTOWED THE SACRED NECTAR OF IMMORTALITY UPON ME!', note: 'Over-the-top gratitude' },
    ],
  },
};

const STANDARD_TTS_MAP: Array<[RegExp, string]> = [
  [/\benglish\b/i, 'en-US'],
  [/\bjapanese\b/i, 'ja-JP'],
  [/\bkorean\b/i, 'ko-KR'],
  [/\bchinese\b/i, 'zh-CN'],
  [/\bspanish\b/i, 'es-ES'],
  [/\bfrench\b/i, 'fr-FR'],
  [/\bgerman\b/i, 'de-DE'],
  [/\bitalian\b/i, 'it-IT'],
  [/\bportuguese\b/i, 'pt-BR'],
  [/\brussian\b/i, 'ru-RU'],
  [/\barabic\b/i, 'ar-SA'],
  [/\bhindi\b/i, 'hi-IN'],
  [/\bvietnamese\b/i, 'vi-VN'],
  [/\bthai\b/i, 'th-TH'],
  [/\bindonesian\b/i, 'id-ID'],
  [/\bdutch\b/i, 'nl-NL'],
  [/\bpolish\b/i, 'pl-PL'],
  [/\bturkish\b/i, 'tr-TR'],
  [/\bswedish\b/i, 'sv-SE'],
  [/\bnorwegian\b/i, 'nb-NO'],
  [/\bdanish\b/i, 'da-DK'],
  [/\bfinnish\b/i, 'fi-FI'],
  [/\bgreek\b/i, 'el-GR'],
  [/\bhebrew\b/i, 'he-IL'],
  [/\bukrainian\b/i, 'uk-UA'],
  [/\bczech\b/i, 'cs-CZ'],
  [/\bromanian\b/i, 'ro-RO'],
  [/\bhungarian\b/i, 'hu-HU'],
  [/\btagalog\b/i, 'fil-PH'],
  [/\bfilipino\b/i, 'fil-PH'],
];

function inferFallbackTts(categoryId: TranslatorCategoryId, targetLabel: string): string | null {
  // Never guess Web Speech voices for non-standard, historical, fictional, converter, or regional dialect scripts.
  if (
    categoryId === 'historical' ||
    categoryId === 'fictional' ||
    categoryId === 'converter' ||
    categoryId === 'slang' ||
    categoryId === 'creative'
  ) {
    return targetLabel.toLowerCase() === 'english' || targetLabel.toLowerCase() === 'modern english'
      ? 'en-US'
      : null;
  }

  if (categoryId === 'dialect') {
    // Only use TTS if target explicitly resolves to a standard national language with Web Speech support.
    const trimmed = targetLabel.trim();
    for (const [pattern, bcp47] of STANDARD_TTS_MAP) {
      if (new RegExp(`^${pattern.source}$`, 'i').test(trimmed)) {
        return bcp47;
      }
    }
    return null;
  }

  for (const [pattern, bcp47] of STANDARD_TTS_MAP) {
    if (pattern.test(targetLabel)) {
      return bcp47;
    }
  }
  return null;
}

function titleCaseFromId(id: string): string {
  return id
    .replace(/-(translator|converter|decoder|dictionary)$/i, '')
    .split('-')
    .filter(Boolean)
    .map((part) => {
      if (/^\d+s$/i.test(part)) return part.toLowerCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

function normalizeDisplayTitle(raw: string): string {
  return raw
    .replace(/\b(\d{3,4})S\b/g, '$1s')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseSourceAndTarget(id: string, name: string): { sourceLabel: string; targetLabel: string } {
  const baseName = normalizeDisplayTitle(
    (name || titleCaseFromId(id))
      .split(/\s*[|—–]\s*/)[0]
      .replace(/\s*\([^)]*\)\s*$/g, '')
      .trim(),
  );

  const stripped = baseName
    .replace(/\s+(?:Language\s+)?(?:Translator|Converter|Decoder|Dictionary)$/i, '')
    .trim();

  const toMatch = stripped.match(/^(.+?)\s+to\s+(.+)$/i);
  if (toMatch) {
    return {
      sourceLabel: normalizeDisplayTitle(toMatch[1]),
      targetLabel: normalizeDisplayTitle(toMatch[2]),
    };
  }

  const slugMatch = id
    .replace(/-(?:translator|converter|decoder|dictionary)$/i, '')
    .match(/^(.+?)-to-(.+)$/);
  if (slugMatch) {
    return {
      sourceLabel: titleCaseFromId(slugMatch[1]),
      targetLabel: titleCaseFromId(slugMatch[2]),
    };
  }

  return {
    sourceLabel: 'English',
    targetLabel: stripped || titleCaseFromId(id),
  };
}

/**
 * Build the complete UX, categorization, sample-pair, TTS, and SEO profile for any translator.
 * Curated top-traffic translators receive tailored examples, speech settings, and SEO overrides;
 * all remaining translators receive deterministic fallbacks with empty `samplePairs` (never fabricated).
 */
export function getTranslatorExperience(
  id: string,
  name: string,
  shortDescription?: string,
): TranslatorExperienceProfile {
  const normalizedId = id.trim().toLowerCase();
  const curated = CURATED_EXPERIENCES[normalizedId];

  const categoryId = curated?.categoryId ?? classifyTranslator(normalizedId, name, shortDescription);
  const category = TRANSLATOR_CATEGORIES[categoryId];
  const parsed = parseSourceAndTarget(normalizedId, name);
  const reverseSlug = curated?.reverseSlug ?? VERIFIED_REVERSE_SLUGS[normalizedId];

  if (curated) {
    return {
      category,
      sourceLabel: curated.sourceLabel,
      targetLabel: curated.targetLabel,
      ...(reverseSlug ? { reverseSlug } : {}),
      ttsBcp47: curated.ttsBcp47,
      tryPills: curated.tryPills,
      samplePairs: curated.samplePairs,
      styleModes: curated.styleModes ?? STYLE_MODES_BY_CATEGORY[categoryId],
      isEntertainment: category.isEntertainment,
      ...(curated.seoOverride ? { seoOverride: curated.seoOverride } : {}),
    };
  }

  return {
    category,
    sourceLabel: parsed.sourceLabel,
    targetLabel: parsed.targetLabel,
    ...(reverseSlug ? { reverseSlug } : {}),
    ttsBcp47: inferFallbackTts(categoryId, parsed.targetLabel),
    tryPills: FALLBACK_TRY_PILLS[categoryId],
    samplePairs: [],
    styleModes: STYLE_MODES_BY_CATEGORY[categoryId],
    isEntertainment: category.isEntertainment,
  };
}
