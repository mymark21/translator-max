import { generateLanguagePairUrl, getLanguageSlug, type Language } from '../utils/languageUtils';
import {
  LANGUAGE_CORE_LIST,
  getLanguageCore,
  isRtlLanguage,
  searchLanguages,
  type LanguageCore,
} from './languageCore';

export { isRtlLanguage, searchLanguages };

export interface LanguageMeta extends LanguageCore {
  speakers: string;
  regions: string[];
  family: string;
  script: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
  features: string[];
}

type LanguageSeoFields = Pick<
  LanguageMeta,
  'speakers' | 'regions' | 'family' | 'script' | 'difficulty' | 'features'
>;

const SEO_META_BY_CODE: Record<string, LanguageSeoFields> = {
  "en": {
    "speakers": "1.5 billion",
    "regions": [
      "United States",
      "United Kingdom",
      "Canada",
      "Australia",
      "India"
    ],
    "family": "Indo-European (Germanic)",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "Global lingua franca across business, science, and software",
      "Rich phrasal verbs and context-sensitive idioms",
      "Analytical word order (SVO) with minimal noun inflection"
    ]
  },
  "zh": {
    "speakers": "1.1 billion",
    "regions": [
      "Mainland China",
      "Singapore",
      "Malaysia"
    ],
    "family": "Sino-Tibetan",
    "script": "Han (Simplified)",
    "difficulty": "Very Hard",
    "features": [
      "Tonal language where pitch contours distinguish word meanings",
      "Topic-comment sentence structure with zero verb conjugation",
      "Compact logographic characters expressing dense semantic nuance"
    ]
  },
  "zh-TW": {
    "speakers": "35 million+",
    "regions": [
      "Taiwan",
      "Hong Kong",
      "Macau",
      "Overseas communities"
    ],
    "family": "Sino-Tibetan",
    "script": "Han (Traditional)",
    "difficulty": "Very Hard",
    "features": [
      "Preserves classical character forms and regional vocabulary differences",
      "Distinct terminology across Taiwan and Hong Kong business contexts",
      "Context-dependent honorifics and formal written conventions"
    ]
  },
  "es": {
    "speakers": "560 million",
    "regions": [
      "Spain",
      "Mexico",
      "Colombia",
      "Argentina",
      "United States"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Phonetic orthography with clear tú vs. usted formality registers",
      "Regional vocabulary variation between Spain and Latin America",
      "Rich verb conjugation encoding tense, mood, and person"
    ]
  },
  "fr": {
    "speakers": "310 million",
    "regions": [
      "France",
      "Canada",
      "Belgium",
      "Switzerland",
      "West Africa"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "Strong distinction between formal (vous) and informal (tu) address",
      "Precise diplomatic, legal, and culinary terminology",
      "Grammatical gender and liaison-driven spoken cadence"
    ]
  },
  "de": {
    "speakers": "135 million",
    "regions": [
      "Germany",
      "Austria",
      "Switzerland",
      "Luxembourg"
    ],
    "family": "Indo-European (Germanic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Productive compound nouns that pack complex ideas into single words",
      "Four grammatical cases and verb-final subordinate clauses",
      "Explicit Sie (formal) vs. du (casual) register distinction"
    ]
  },
  "it": {
    "speakers": "85 million",
    "regions": [
      "Italy",
      "Switzerland",
      "San Marino"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Highly phonetic spelling and expressive melodic phrasing",
      "Distinction between informal tu and polite Lei in business writing",
      "Rich cultural, design, culinary, and musical lexicon"
    ]
  },
  "pt": {
    "speakers": "260 million",
    "regions": [
      "Brazil",
      "Portugal",
      "Angola",
      "Mozambique"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Notable lexical and pronoun differences between Brazilian and European usage",
      "Nasal vowels and rich subjunctive mood expressions",
      "Widely used across Latin America and Lusophone Africa"
    ]
  },
  "ru": {
    "speakers": "255 million",
    "regions": [
      "Russia",
      "Kazakhstan",
      "Belarus",
      "Eastern Europe"
    ],
    "family": "Indo-European (Slavic)",
    "script": "Cyrillic",
    "difficulty": "Hard",
    "features": [
      "Six grammatical cases governing flexible, nuance-rich word order",
      "Verbal aspect pairs (perfective vs. imperfective) shaping meaning",
      "Formal вы vs. informal ты registers in technical and everyday prose"
    ]
  },
  "ja": {
    "speakers": "125 million",
    "regions": [
      "Japan"
    ],
    "family": "Japonic",
    "script": "Kanji / Hiragana / Katakana",
    "difficulty": "Very Hard",
    "features": [
      "Three-script writing system blending Kanji, Hiragana, and Katakana",
      "Deep honorific (keigo) levels essential for business and customer copy",
      "Subject-Object-Verb order with frequent context-implied pronouns"
    ]
  },
  "ko": {
    "speakers": "82 million",
    "regions": [
      "South Korea",
      "North Korea"
    ],
    "family": "Koreanic",
    "script": "Hangul",
    "difficulty": "Hard",
    "features": [
      "Featural Hangul alphabet organized into syllabic blocks",
      "Multi-tiered speech levels and honorifics encoded in verb endings",
      "SOV syntax with topic and subject particles carrying nuance"
    ]
  },
  "ar": {
    "speakers": "420 million",
    "regions": [
      "Middle East",
      "North Africa",
      "22 Arab League nations"
    ],
    "family": "Afro-Asiatic (Semitic)",
    "script": "Arabic (RTL)",
    "difficulty": "Very Hard",
    "features": [
      "Right-to-left cursive script with contextual letter shaping",
      "Root-and-pattern morphology deriving words from triconsonantal roots",
      "Modern Standard Arabic coexisting with rich regional dialects"
    ]
  },
  "hi": {
    "speakers": "600 million",
    "regions": [
      "India",
      "Nepal",
      "Fiji"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Devanagari",
    "difficulty": "Hard",
    "features": [
      "Phonetic Devanagari script with postpositions instead of prepositions",
      "Three politeness tiers (तू, तुम, आप) affecting verb agreement",
      "SOV word order blending Sanskrit and Perso-Arabic loanwords"
    ]
  },
  "th": {
    "speakers": "70 million",
    "regions": [
      "Thailand"
    ],
    "family": "Kra-Dai",
    "script": "Thai",
    "difficulty": "Very Hard",
    "features": [
      "Script written without spaces between words, segmented by clause",
      "Five lexical tones and polite sentence-ending particles (ครับ/ค่ะ)",
      "Analytical grammar relying on context and aspect markers"
    ]
  },
  "vi": {
    "speakers": "95 million",
    "regions": [
      "Vietnam"
    ],
    "family": "Austroasiatic",
    "script": "Latin (Chữ Quốc ngữ)",
    "difficulty": "Hard",
    "features": [
      "Latin alphabet with diacritics marking six tones and vowel quality",
      "Relational pronouns reflecting relative age and social closeness",
      "Isolating morphology with clear SVO clause structure"
    ]
  },
  "id": {
    "speakers": "200 million+",
    "regions": [
      "Indonesia"
    ],
    "family": "Austronesian",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "No grammatical gender, plural inflection, or verb tense conjugation",
      "Rich affixation system creating precise verbs and abstract nouns",
      "Clear distinction between formal official style and conversational Bahasa Gaul"
    ]
  },
  "ms": {
    "speakers": "35 million+",
    "regions": [
      "Malaysia",
      "Brunei",
      "Singapore"
    ],
    "family": "Austronesian",
    "script": "Latin (Rumi)",
    "difficulty": "Easy",
    "features": [
      "Closely related to Indonesian with distinct regional lexical preferences",
      "Non-tonal phonology and straightforward SVO sentence order",
      "Polite formal court and administrative vocabulary registers"
    ]
  },
  "tl": {
    "speakers": "85 million+",
    "regions": [
      "Philippines"
    ],
    "family": "Austronesian",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "Austronesian voice-focus system altering verb affixes by topic",
      "Natural integration of Spanish and English vocabulary in daily speech",
      "Polite particles like \"po\" and \"opo\" signaling respect"
    ]
  },
  "nl": {
    "speakers": "30 million",
    "regions": [
      "Netherlands",
      "Belgium (Flanders)",
      "Suriname"
    ],
    "family": "Indo-European (Germanic)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Bridge between English and German in vocabulary and syntax",
      "V2 word order in main clauses and verb-final subordinate clauses",
      "Distinct Dutch and Flemish idioms and formal (u) vs. casual (jij) address"
    ]
  },
  "sv": {
    "speakers": "13 million",
    "regions": [
      "Sweden",
      "Finland"
    ],
    "family": "Indo-European (North Germanic)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Two grammatical genders (common and neuter) with suffixed definite articles",
      "Melodic pitch-accent contours in spoken communication",
      "Direct, egalitarian modern business tone"
    ]
  },
  "no": {
    "speakers": "5.5 million",
    "regions": [
      "Norway"
    ],
    "family": "Indo-European (North Germanic)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Closely mutually intelligible with Swedish and Danish",
      "Two official written standards: Bokmål and Nynorsk",
      "Straightforward verb forms with V2 main-clause word order"
    ]
  },
  "da": {
    "speakers": "6 million",
    "regions": [
      "Denmark",
      "Greenland",
      "Faroe Islands"
    ],
    "family": "Indo-European (North Germanic)",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "Scandinavian syntax with V2 rule and suffixed definite articles",
      "Distinctive stød glottalization in spoken pronunciation",
      "Concise, pragmatic Nordic communication style"
    ]
  },
  "fi": {
    "speakers": "5.5 million",
    "regions": [
      "Finland"
    ],
    "family": "Uralic (Finnic)",
    "script": "Latin",
    "difficulty": "Very Hard",
    "features": [
      "Agglutinative Uralic language unrelated to Indo-European neighbors",
      "15 grammatical cases encoding location, direction, and possession",
      "Vowel harmony and strict phonetic spelling consistency"
    ]
  },
  "pl": {
    "speakers": "45 million",
    "regions": [
      "Poland"
    ],
    "family": "Indo-European (Slavic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Seven grammatical cases with nuanced gender and animacy agreement",
      "Polite Pan/Pani forms widely expected in professional contexts",
      "Expressive consonant clusters and aspectual verb pairs"
    ]
  },
  "cs": {
    "speakers": "11 million",
    "regions": [
      "Czech Republic"
    ],
    "family": "Indo-European (Slavic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Seven grammatical cases and formal Vykání vs. informal Tykání",
      "Gap between literary written Czech and colloquial spoken forms",
      "Rich diacritic system ensuring unambiguous pronunciation"
    ]
  },
  "sk": {
    "speakers": "5.5 million",
    "regions": [
      "Slovakia"
    ],
    "family": "Indo-European (Slavic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Highly mutually intelligible with Czech with softer phonology",
      "Six active cases plus vocative traces and aspectual verbs",
      "Rhythmic vowel length rules in standard orthography"
    ]
  },
  "hu": {
    "speakers": "13 million",
    "regions": [
      "Hungary",
      "Romania",
      "Slovakia"
    ],
    "family": "Uralic (Ugric)",
    "script": "Latin",
    "difficulty": "Very Hard",
    "features": [
      "Uralic agglutinative grammar with 18+ noun cases and vowel harmony",
      "Definite vs. indefinite verb conjugation depending on object specificity",
      "Topic-focus word order emphasizing new information before the verb"
    ]
  },
  "ro": {
    "speakers": "26 million",
    "regions": [
      "Romania",
      "Moldova"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "Eastern Romance language preserving Latin grammatical case endings",
      "Enclitic definite articles attached directly to the end of nouns",
      "Vocabulary blending Latin roots with Slavic and modern European terms"
    ]
  },
  "bg": {
    "speakers": "8 million",
    "regions": [
      "Bulgaria"
    ],
    "family": "Indo-European (Slavic)",
    "script": "Cyrillic",
    "difficulty": "Hard",
    "features": [
      "Analytical Slavic language that replaced noun cases with prepositions",
      "Suffixed definite articles and rich evidential verb forms",
      "Birthplace of the Cyrillic alphabet"
    ]
  },
  "hr": {
    "speakers": "5.5 million",
    "regions": [
      "Croatia",
      "Bosnia and Herzegovina"
    ],
    "family": "Indo-European (South Slavic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Seven grammatical cases and strictly phonetic Latin orthography",
      "Mobile enclitic pronouns governed by second-position syntax rules",
      "Clear Vi (formal) vs. ti (informal) register system"
    ]
  },
  "sr": {
    "speakers": "9 million",
    "regions": [
      "Serbia",
      "Bosnia and Herzegovina",
      "Montenegro"
    ],
    "family": "Indo-European (South Slavic)",
    "script": "Cyrillic / Latin",
    "difficulty": "Hard",
    "features": [
      "Fully digraphic language written in both Cyrillic and Latin scripts",
      "One-to-one phonetic correspondence (\"write as you speak\")",
      "Seven grammatical cases and pitch-accent prosody"
    ]
  },
  "sl": {
    "speakers": "2.5 million",
    "regions": [
      "Slovenia"
    ],
    "family": "Indo-European (South Slavic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Preserves the rare grammatical dual number alongside singular and plural",
      "Six cases with subtle genitive-of-negation rules",
      "Second-position clitic ordering in formal and casual sentences"
    ]
  },
  "et": {
    "speakers": "1.1 million",
    "regions": [
      "Estonia"
    ],
    "family": "Uralic (Finnic)",
    "script": "Latin",
    "difficulty": "Very Hard",
    "features": [
      "14 grammatical cases and three distinct phonemic quantity lengths",
      "No grammatical gender or future verb tense morphology",
      "Digital-first civic and tech terminology widely standardized"
    ]
  },
  "lv": {
    "speakers": "1.7 million",
    "regions": [
      "Latvia"
    ],
    "family": "Indo-European (Baltic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Conservative Baltic language with seven cases and macrons for vowel length",
      "First-syllable stress pattern across native vocabulary",
      "Evidential mood marking reported or indirect information"
    ]
  },
  "lt": {
    "speakers": "3 million",
    "regions": [
      "Lithuania"
    ],
    "family": "Indo-European (Baltic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Retains archaic Proto-Indo-European noun declensions and seven cases",
      "Mobile pitch accent and rich diminutive word-formation suffixes",
      "Extensive participle system expressing nuanced tense and voice"
    ]
  },
  "el": {
    "speakers": "13.5 million",
    "regions": [
      "Greece",
      "Cyprus"
    ],
    "family": "Indo-European (Hellenic)",
    "script": "Greek",
    "difficulty": "Hard",
    "features": [
      "Continuous 3,400-year written tradition using the Greek alphabet",
      "Source of foundational international scientific and medical roots",
      "Four cases, three genders, and aspect-based verb stems"
    ]
  },
  "tr": {
    "speakers": "88 million",
    "regions": [
      "Turkey",
      "Cyprus"
    ],
    "family": "Turkic",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Agglutinative suffix chains governed by front/back vowel harmony",
      "SOV sentence structure with evidential past tense (-miş)",
      "Zero grammatical gender for pronouns and nouns"
    ]
  },
  "he": {
    "speakers": "9.5 million",
    "regions": [
      "Israel"
    ],
    "family": "Afro-Asiatic (Semitic)",
    "script": "Hebrew (RTL)",
    "difficulty": "Hard",
    "features": [
      "Right-to-left abjad script normally written without vowel points (niqqud)",
      "Seven binyanim verb templates deriving verbs from three-letter roots",
      "Gendered second-person and verb forms requiring careful context"
    ]
  },
  "fa": {
    "speakers": "110 million",
    "regions": [
      "Iran",
      "Afghanistan",
      "Tajikistan"
    ],
    "family": "Indo-European (Iranian)",
    "script": "Perso-Arabic (RTL)",
    "difficulty": "Hard",
    "features": [
      "Indo-European grammar written in right-to-left Perso-Arabic script",
      "Gender-neutral pronouns with elaborate taarof politeness registers",
      "Compound light-verb constructions (noun + kardan/shodan)"
    ]
  },
  "ur": {
    "speakers": "230 million",
    "regions": [
      "Pakistan",
      "India"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Perso-Arabic / Nastaliq (RTL)",
    "difficulty": "Hard",
    "features": [
      "Shares everyday grammar with Hindi while drawing formal lexicon from Persian and Arabic",
      "Written right-to-left in calligraphic Nastaliq style",
      "Nuanced honorific pronouns (آپ، تم، تو) shaping polite discourse"
    ]
  },
  "bn": {
    "speakers": "270 million",
    "regions": [
      "Bangladesh",
      "India (West Bengal)"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Bengali-Assamese",
    "difficulty": "Hard",
    "features": [
      "No grammatical gender, with rich honorific pronoun tiers (তুই, তুমি, আপনি)",
      "SOV syntax using postpositions and compound verb constructions",
      "Seventh most spoken language worldwide with rich literary heritage"
    ]
  },
  "ta": {
    "speakers": "85 million",
    "regions": [
      "India (Tamil Nadu)",
      "Sri Lanka",
      "Singapore",
      "Malaysia"
    ],
    "family": "Dravidian",
    "script": "Tamil",
    "difficulty": "Very Hard",
    "features": [
      "Classical Dravidian language with an unbroken 2,000-year literary record",
      "Diglossia between formal written Tamil (Centamil) and spoken forms",
      "Rational vs. irrational noun classification and agglutinative suffixes"
    ]
  },
  "te": {
    "speakers": "96 million",
    "regions": [
      "India (Andhra Pradesh, Telangana)"
    ],
    "family": "Dravidian",
    "script": "Telugu",
    "difficulty": "Very Hard",
    "features": [
      "Vowel-ending words lending a rhythmic cadence (\"Italian of the East\")",
      "Inclusive vs. exclusive first-person plural pronouns (మనము vs. మేము)",
      "Agglutinative Dravidian morphology with SOV clause structure"
    ]
  },
  "ml": {
    "speakers": "38 million",
    "regions": [
      "India (Kerala)",
      "Lakshadweep"
    ],
    "family": "Dravidian",
    "script": "Malayalam",
    "difficulty": "Very Hard",
    "features": [
      "Verbs do not conjugate for person, number, or gender",
      "Curvilinear script encoding aspirated stops and retroflex consonants",
      "Seamless fusion of Dravidian grammar with Sanskrit vocabulary"
    ]
  },
  "kn": {
    "speakers": "60 million",
    "regions": [
      "India (Karnataka)"
    ],
    "family": "Dravidian",
    "script": "Kannada",
    "difficulty": "Very Hard",
    "features": [
      "Agglutinative Dravidian structure with distinct formal and spoken styles",
      "Closely related script structure to Telugu with rounded glyphs",
      "Major language of India’s technology and research hub (Bengaluru)"
    ]
  },
  "gu": {
    "speakers": "62 million",
    "regions": [
      "India (Gujarat)",
      "Global diaspora"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Gujarati",
    "difficulty": "Hard",
    "features": [
      "Devanagari-derived abugida written without the top horizontal bar",
      "Three grammatical genders and inclusive/exclusive \"we\" pronouns",
      "Widely used in international commerce and trade communities"
    ]
  },
  "mr": {
    "speakers": "99 million",
    "regions": [
      "India (Maharashtra)",
      "Goa"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Devanagari (Balbodh)",
    "difficulty": "Hard",
    "features": [
      "Preserves three genders (masculine, feminine, neuter) and clusivity",
      "Uses split ergativity in past-tense transitive clauses",
      "Written in Devanagari with the distinctive retroflex ळ character"
    ]
  },
  "pa": {
    "speakers": "125 million",
    "regions": [
      "India (Punjab)",
      "Pakistan (Punjab)",
      "Global diaspora"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Gurmukhi / Shahmukhi",
    "difficulty": "Hard",
    "features": [
      "One of the few tonal Indo-European languages (three lexical tones)",
      "Written in Gurmukhi in India and Perso-Arabic Shahmukhi in Pakistan",
      "Expressive idioms and direct, warm conversational phrasing"
    ]
  },
  "ne": {
    "speakers": "32 million",
    "regions": [
      "Nepal",
      "India (Sikkim, Darjeeling)",
      "Bhutan"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Devanagari",
    "difficulty": "Hard",
    "features": [
      "Multi-level honorific verb system (तँ, तिमी, तपाईं, हजुर)",
      "SOV clause order with ergative marker \"-ले\" in past tense",
      "Shares Devanagari script with Hindi while maintaining distinct syntax"
    ]
  },
  "si": {
    "speakers": "17 million",
    "regions": [
      "Sri Lanka"
    ],
    "family": "Indo-European (Indo-Aryan)",
    "script": "Sinhala",
    "difficulty": "Hard",
    "features": [
      "Strong diglossia between formal written Sinhala and colloquial speech",
      "Prenasalized consonants and animate vs. inanimate noun declension",
      "Rounded Brahmi-derived abugida unique to Sri Lanka"
    ]
  },
  "my": {
    "speakers": "43 million",
    "regions": [
      "Myanmar"
    ],
    "family": "Sino-Tibetan (Tibeto-Burman)",
    "script": "Burmese",
    "difficulty": "Very Hard",
    "features": [
      "Tonal Sino-Tibetan language using circular Mon-Burmese script",
      "Clear split between formal literary markers and everyday colloquial particles",
      "SOV word order with numeric classifiers for counting nouns"
    ]
  },
  "km": {
    "speakers": "18 million",
    "regions": [
      "Cambodia"
    ],
    "family": "Austroasiatic",
    "script": "Khmer",
    "difficulty": "Very Hard",
    "features": [
      "Non-tonal Austroasiatic language written continuously without word spaces",
      "One of the world’s largest consonant and vowel inventories",
      "Distinct social registers reflecting respect and hierarchy"
    ]
  },
  "lo": {
    "speakers": "7 million",
    "regions": [
      "Laos",
      "Northeastern Thailand"
    ],
    "family": "Kra-Dai",
    "script": "Lao",
    "difficulty": "Very Hard",
    "features": [
      "Six-tone language written in a phonetic Brahmi-derived abugida without spaces",
      "Closely related to Thai with streamlined spelling reforms",
      "Context-rich sentence-final particles conveying politeness and attitude"
    ]
  },
  "ka": {
    "speakers": "4 million",
    "regions": [
      "Georgia"
    ],
    "family": "Kartvelian",
    "script": "Mkhedruli",
    "difficulty": "Very Hard",
    "features": [
      "Unicameral Mkhedruli alphabet (no uppercase/lowercase distinction)",
      "Polypersonal verbs encoding both subject and object in one word",
      "Ergative-absolutive alignment in the aorist tense series"
    ]
  },
  "am": {
    "speakers": "57 million",
    "regions": [
      "Ethiopia"
    ],
    "family": "Afro-Asiatic (Semitic)",
    "script": "Geʽez (Fidel)",
    "difficulty": "Very Hard",
    "features": [
      "Written left-to-right in the syllabic Geʽez (Fidel) abugida",
      "SOV Semitic syntax with rich verb root-and-template derivations",
      "Polite third-person plural forms used for respectful address"
    ]
  },
  "sw": {
    "speakers": "200 million+",
    "regions": [
      "Kenya",
      "Tanzania",
      "Uganda",
      "DRC",
      "Rwanda"
    ],
    "family": "Niger-Congo (Bantu)",
    "script": "Latin",
    "difficulty": "Medium",
    "features": [
      "East African lingua franca with 16+ Bantu noun classes governing agreement",
      "Agglutinative verbs packing subject, tense, and object prefixes together",
      "Clean phonetic Latin spelling with regular penultimate stress"
    ]
  },
  "zu": {
    "speakers": "28 million",
    "regions": [
      "South Africa"
    ],
    "family": "Niger-Congo (Bantu)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Bantu noun-class concord system shaping adjectives and verbs",
      "Distinguished by click consonants (c, q, x) and tonal contrasts",
      "Rich proverbs and respectful hlonipha vocabulary registers"
    ]
  },
  "af": {
    "speakers": "17 million",
    "regions": [
      "South Africa",
      "Namibia"
    ],
    "family": "Indo-European (Germanic)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Analytical Germanic grammar with no grammatical gender or verb conjugation",
      "Characteristic double negation (\"nie ... nie\") at clause boundaries",
      "Closely intelligible with Dutch while incorporating local expressions"
    ]
  },
  "is": {
    "speakers": "370,000",
    "regions": [
      "Iceland"
    ],
    "family": "Indo-European (North Germanic)",
    "script": "Latin (with Þ, Ð)",
    "difficulty": "Very Hard",
    "features": [
      "Closely preserves Old Norse grammar with four cases and three genders",
      "Linguistic purism coining native Icelandic roots for modern tech concepts",
      "Retains historic letters Þ (thorn) and Ð (eth)"
    ]
  },
  "mt": {
    "speakers": "520,000",
    "regions": [
      "Malta"
    ],
    "family": "Afro-Asiatic (Semitic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Only Semitic official language of the EU and only one written in Latin script",
      "Fuses Semitic root grammar with Italian, Sicilian, and English vocabulary",
      "Retains broken plurals alongside Romance-derived noun morphology"
    ]
  },
  "cy": {
    "speakers": "880,000",
    "regions": [
      "Wales (United Kingdom)"
    ],
    "family": "Indo-European (Celtic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "Verb-Subject-Object (VSO) basic clause order",
      "Initial consonant mutations (soft, nasal, aspirate) triggered by context",
      "Conjugated prepositions merging prepositions and personal pronouns"
    ]
  },
  "ga": {
    "speakers": "1.8 million (L1+L2)",
    "regions": [
      "Ireland"
    ],
    "family": "Indo-European (Celtic)",
    "script": "Latin",
    "difficulty": "Hard",
    "features": [
      "VSO word order and slender vs. broad consonant distinction",
      "Initial mutations (lenition and eclipsis) marking grammatical relationships",
      "Prepositional idioms often replacing verbs like \"have\" or \"feel\""
    ]
  },
  "eu": {
    "speakers": "850,000",
    "regions": [
      "Basque Country (Spain & France)"
    ],
    "family": "Language Isolate",
    "script": "Latin",
    "difficulty": "Very Hard",
    "features": [
      "Pre-Indo-European language isolate unrelated to any other known tongue",
      "Ergative-absolutive alignment with polypersonal auxiliary verbs",
      "Rich locative case suffixes and SOV sentence structure"
    ]
  },
  "ca": {
    "speakers": "10 million",
    "regions": [
      "Catalonia",
      "Valencia",
      "Balearic Islands",
      "Andorra"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Western Romance language bridging Iberian and Gallo-Romance features",
      "Distinctive periphrastic past formed with \"anar\" + infinitive",
      "Weak clitic pronoun combinations and geminated \"l·l\""
    ]
  },
  "gl": {
    "speakers": "2.4 million",
    "regions": [
      "Galicia (Spain)"
    ],
    "family": "Indo-European (Romance)",
    "script": "Latin",
    "difficulty": "Easy",
    "features": [
      "Shares common medieval roots with Portuguese (Galician-Portuguese)",
      "Retains the personal infinitive and solidarity dative pronouns",
      "Distinctive Spanish-influenced orthography with rich literary tradition"
    ]
  }
};

const DEFAULT_SEO_FIELDS: LanguageSeoFields = {
  speakers: 'Millions',
  regions: ['Multiple regions'],
  family: 'Global Language',
  script: 'Unicode',
  difficulty: 'Medium',
  features: [
    'Rich cultural and idiomatic expressions',
    'Context-sensitive register and phrasing',
    'Full Unicode script support',
  ],
};

function withSeo(core: LanguageCore): LanguageMeta {
  const seo = SEO_META_BY_CODE[core.code] || DEFAULT_SEO_FIELDS;
  return { ...core, ...seo };
}

const LANGUAGE_META_LIST: LanguageMeta[] = LANGUAGE_CORE_LIST.map(withSeo);

export function getAllLanguageMeta(): LanguageMeta[] {
  return LANGUAGE_META_LIST;
}

export function getLanguageMeta(codeOrName: string): LanguageMeta {
  const core = getLanguageCore(codeOrName);
  return withSeo(core);
}

export function getPairLinguisticTips(
  source: Language,
  target: Language
): Array<{ title: string; body: string }> {
  const src = getLanguageMeta(source.code);
  const tgt = getLanguageMeta(target.code);

  const tips: Array<{ title: string; body: string }> = [];

  // 1. Script & Directionality difference
  if (Boolean(src.rtl) !== Boolean(tgt.rtl)) {
    const rtlSide = src.rtl ? src.name : tgt.name;
    const ltrSide = src.rtl ? tgt.name : src.name;
    tips.push({
      title: `Bidirectional Script (${rtlSide} ↔ ${ltrSide})`,
      body: `${rtlSide} writes right-to-left while ${ltrSide} writes left-to-right. Mixed numbers, brand names, and URLs are automatically aligned in our RTL-aware editor.`,
    });
  } else if (src.script !== tgt.script) {
    tips.push({
      title: `Script Conversion (${src.script} → ${tgt.script})`,
      body: `Moving from ${src.script} to ${tgt.script} shifts punctuation spacing, proper-noun transliteration, and line wrapping. Use Natural or Formal tone for cleaner typography.`,
    });
  } else {
    tips.push({
      title: `Shared ${src.script} Script Precision`,
      body: `Both ${src.name} and ${tgt.name} share ${src.script} roots, so false friends and subtle punctuation conventions matter. Add an optional Context hint to disambiguate lookalike terms.`,
    });
  }

  // 2. Grammar & Word Order
  if (src.family !== tgt.family) {
    tips.push({
      title: 'Cross-Family Grammar Adaptation',
      body: `${src.name} (${src.family}) and ${tgt.name} (${tgt.family}) organize clauses, tense, and modifiers differently. Translating complete sentences rather than isolated words yields much higher accuracy.`,
    });
  } else {
    tips.push({
      title: `${src.family} Nuance & Idioms`,
      body: `Because ${src.name} and ${tgt.name} belong to the ${src.family} family, literal word-for-word swaps can feel stiff. Switch to Natural tone for idiomatic phrasing native speakers expect.`,
    });
  }

  // 3. Register / Formality
  const honorificCodes = new Set(['ja', 'ko', 'de', 'fr', 'es', 'it', 'pt', 'ru', 'pl', 'hi', 'ne', 'th', 'vi', 'ar', 'fa', 'ur']);
  if (honorificCodes.has(tgt.code) || honorificCodes.has(src.code)) {
    tips.push({
      title: 'Politeness & Register Control',
      body: `${tgt.name} distinguishes casual speech from polite or business registers. Select Formal for emails and client copy, or Casual for chats and social posts.`,
    });
  } else {
    tips.push({
      title: 'Context-First Disambiguation',
      body: `Short phrases or UI labels in ${src.name} can carry multiple meanings in ${tgt.name}. Use "+ Context" (e.g. "SaaS button" or "travel booking") to lock in the right sense.`,
    });
  }

  return tips;
}

export interface RelatedPairLink {
  source: string;
  target: string;
  href: string;
  label: string;
  tag: string;
}

const TOP_HUB_LANGUAGES = [
  'English',
  'Chinese (Simplified)',
  'Spanish',
  'French',
  'German',
  'Japanese',
  'Korean',
  'Portuguese',
  'Arabic',
  'Russian',
];

export function getRelatedLanguagePairs(
  source: Language,
  target: Language
): {
  reverse: RelatedPairLink;
  fromSource: RelatedPairLink[];
  toTarget: RelatedPairLink[];
} {
  const srcSlug = getLanguageSlug(source.name);
  const tgtSlug = getLanguageSlug(target.name);

  const reverse: RelatedPairLink = {
    source: target.name,
    target: source.name,
    href: generateLanguagePairUrl(target.name, source.name),
    label: `${target.name} to ${source.name}`,
    tag: 'Reverse direction',
  };

  const seen = new Set<string>([
    `${srcSlug}->${tgtSlug}`,
    `${tgtSlug}->${srcSlug}`,
  ]);

  const fromSource: RelatedPairLink[] = [];
  for (const hub of TOP_HUB_LANGUAGES) {
    if (fromSource.length >= 5) break;
    const hubSlug = getLanguageSlug(hub);
    const key = `${srcSlug}->${hubSlug}`;
    if (hubSlug === srcSlug || seen.has(key)) continue;
    seen.add(key);
    fromSource.push({
      source: source.name,
      target: hub,
      href: generateLanguagePairUrl(source.name, hub),
      label: `${source.name} to ${hub}`,
      tag: `From ${source.name}`,
    });
  }

  const toTarget: RelatedPairLink[] = [];
  for (const hub of TOP_HUB_LANGUAGES) {
    if (toTarget.length >= 5) break;
    const hubSlug = getLanguageSlug(hub);
    const key = `${hubSlug}->${tgtSlug}`;
    if (hubSlug === tgtSlug || seen.has(key)) continue;
    seen.add(key);
    toTarget.push({
      source: hub,
      target: target.name,
      href: generateLanguagePairUrl(hub, target.name),
      label: `${hub} to ${target.name}`,
      tag: `Into ${target.name}`,
    });
  }

  return { reverse, fromSource, toTarget };
}
