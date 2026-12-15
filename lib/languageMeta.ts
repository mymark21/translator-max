import languagesData from '../data/languages.json';
import { generateLanguagePairUrl, getLanguageSlug, type Language } from '../utils/languageUtils';

export interface LanguageMeta {
  code: string;
  name: string;
  nativeName: string;
  aliases: string[];
  bcp47: string;
  rtl?: boolean;
  speakers: string;
  regions: string[];
  family: string;
  script: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
  features: string[];
  samplePhrase: string;
}

const LANGUAGE_META_LIST: LanguageMeta[] = [
  {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    aliases: ['eng', 'us english', 'uk english', 'american', 'british'],
    bcp47: 'en-US',
    speakers: '1.5 billion',
    regions: ['United States', 'United Kingdom', 'Canada', 'Australia', 'India'],
    family: 'Indo-European (Germanic)',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'Global lingua franca across business, science, and software',
      'Rich phrasal verbs and context-sensitive idioms',
      'Analytical word order (SVO) with minimal noun inflection',
    ],
    samplePhrase: 'Could you share the updated project timeline before Friday afternoon?',
  },
  {
    code: 'zh',
    name: 'Chinese (Simplified)',
    nativeName: '简体中文',
    aliases: ['chinese', 'mandarin', 'putonghua', 'zh-cn', 'cn', '中文', '普通话', '简体'],
    bcp47: 'zh-CN',
    speakers: '1.1 billion',
    regions: ['Mainland China', 'Singapore', 'Malaysia'],
    family: 'Sino-Tibetan',
    script: 'Han (Simplified)',
    difficulty: 'Very Hard',
    features: [
      'Tonal language where pitch contours distinguish word meanings',
      'Topic-comment sentence structure with zero verb conjugation',
      'Compact logographic characters expressing dense semantic nuance',
    ],
    samplePhrase: '请帮我把这份产品说明翻译成自然、专业且适合商务沟通的表达。',
  },
  {
    code: 'zh-TW',
    name: 'Chinese (Traditional)',
    nativeName: '繁體中文',
    aliases: ['traditional chinese', 'taiwanese mandarin', 'cantonese written', 'hk', 'tw', '繁體', '正體中文'],
    bcp47: 'zh-TW',
    speakers: '35 million+',
    regions: ['Taiwan', 'Hong Kong', 'Macau', 'Overseas communities'],
    family: 'Sino-Tibetan',
    script: 'Han (Traditional)',
    difficulty: 'Very Hard',
    features: [
      'Preserves classical character forms and regional vocabulary differences',
      'Distinct terminology across Taiwan and Hong Kong business contexts',
      'Context-dependent honorifics and formal written conventions',
    ],
    samplePhrase: '這份簡報需要潤飾成更道地、流暢且符合商務禮儀的語氣。',
  },
  {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    aliases: ['castilian', 'castellano', 'latam', 'espanol', 'esp'],
    bcp47: 'es-ES',
    speakers: '560 million',
    regions: ['Spain', 'Mexico', 'Colombia', 'Argentina', 'United States'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Phonetic orthography with clear tú vs. usted formality registers',
      'Regional vocabulary variation between Spain and Latin America',
      'Rich verb conjugation encoding tense, mood, and person',
    ],
    samplePhrase: '¿Podrías enviarme el resumen actualizado de la reunión antes de mañana?',
  },
  {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    aliases: ['francais', 'fra', 'fre'],
    bcp47: 'fr-FR',
    speakers: '310 million',
    regions: ['France', 'Canada', 'Belgium', 'Switzerland', 'West Africa'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'Strong distinction between formal (vous) and informal (tu) address',
      'Precise diplomatic, legal, and culinary terminology',
      'Grammatical gender and liaison-driven spoken cadence',
    ],
    samplePhrase: 'Merci de bien vouloir confirmer votre disponibilité pour notre point hebdomadaire.',
  },
  {
    code: 'de',
    name: 'German',
    nativeName: 'Deutsch',
    aliases: ['deutsch', 'ger', 'deu'],
    bcp47: 'de-DE',
    speakers: '135 million',
    regions: ['Germany', 'Austria', 'Switzerland', 'Luxembourg'],
    family: 'Indo-European (Germanic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Productive compound nouns that pack complex ideas into single words',
      'Four grammatical cases and verb-final subordinate clauses',
      'Explicit Sie (formal) vs. du (casual) register distinction',
    ],
    samplePhrase: 'Könnten Sie mir bitte die aktualisierte Fassung des Vertrags bis morgen zusenden?',
  },
  {
    code: 'it',
    name: 'Italian',
    nativeName: 'Italiano',
    aliases: ['italiano', 'ita'],
    bcp47: 'it-IT',
    speakers: '85 million',
    regions: ['Italy', 'Switzerland', 'San Marino'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Highly phonetic spelling and expressive melodic phrasing',
      'Distinction between informal tu and polite Lei in business writing',
      'Rich cultural, design, culinary, and musical lexicon',
    ],
    samplePhrase: 'Potrebbe confermare l’orario dell’incontro di domani mattina?',
  },
  {
    code: 'pt',
    name: 'Portuguese',
    nativeName: 'Português',
    aliases: ['portugues', 'brazilian portuguese', 'pt-br', 'pt-pt', 'por'],
    bcp47: 'pt-BR',
    speakers: '260 million',
    regions: ['Brazil', 'Portugal', 'Angola', 'Mozambique'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Notable lexical and pronoun differences between Brazilian and European usage',
      'Nasal vowels and rich subjunctive mood expressions',
      'Widely used across Latin America and Lusophone Africa',
    ],
    samplePhrase: 'Você poderia revisar este documento e enviar seus comentários ainda hoje?',
  },
  {
    code: 'ru',
    name: 'Russian',
    nativeName: 'Русский',
    aliases: ['russkiy', 'rus', 'cyrillic'],
    bcp47: 'ru-RU',
    speakers: '255 million',
    regions: ['Russia', 'Kazakhstan', 'Belarus', 'Eastern Europe'],
    family: 'Indo-European (Slavic)',
    script: 'Cyrillic',
    difficulty: 'Hard',
    features: [
      'Six grammatical cases governing flexible, nuance-rich word order',
      'Verbal aspect pairs (perfective vs. imperfective) shaping meaning',
      'Formal вы vs. informal ты registers in technical and everyday prose',
    ],
    samplePhrase: 'Пожалуйста, уточните сроки запуска проекта и отправьте финальный отчёт.',
  },
  {
    code: 'ja',
    name: 'Japanese',
    nativeName: '日本語',
    aliases: ['nihongo', 'jpn', 'jp', 'にほんご'],
    bcp47: 'ja-JP',
    speakers: '125 million',
    regions: ['Japan'],
    family: 'Japonic',
    script: 'Kanji / Hiragana / Katakana',
    difficulty: 'Very Hard',
    features: [
      'Three-script writing system blending Kanji, Hiragana, and Katakana',
      'Deep honorific (keigo) levels essential for business and customer copy',
      'Subject-Object-Verb order with frequent context-implied pronouns',
    ],
    samplePhrase: '明日の打ち合わせの資料をご確認のうえ、ご意見をお聞かせください。',
  },
  {
    code: 'ko',
    name: 'Korean',
    nativeName: '한국어',
    aliases: ['hangul', 'hangeul', 'kor', 'kr', '한국말'],
    bcp47: 'ko-KR',
    speakers: '82 million',
    regions: ['South Korea', 'North Korea'],
    family: 'Koreanic',
    script: 'Hangul',
    difficulty: 'Hard',
    features: [
      'Featural Hangul alphabet organized into syllabic blocks',
      'Multi-tiered speech levels and honorifics encoded in verb endings',
      'SOV syntax with topic and subject particles carrying nuance',
    ],
    samplePhrase: '내일 회의 전에 수정된 제안서를 확인해 주실 수 있나요?',
  },
  {
    code: 'ar',
    name: 'Arabic',
    nativeName: 'العربية',
    aliases: ['al-arabiyya', 'msa', 'ara', 'عربي'],
    bcp47: 'ar-SA',
    rtl: true,
    speakers: '420 million',
    regions: ['Middle East', 'North Africa', '22 Arab League nations'],
    family: 'Afro-Asiatic (Semitic)',
    script: 'Arabic (RTL)',
    difficulty: 'Very Hard',
    features: [
      'Right-to-left cursive script with contextual letter shaping',
      'Root-and-pattern morphology deriving words from triconsonantal roots',
      'Modern Standard Arabic coexisting with rich regional dialects',
    ],
    samplePhrase: 'يرجى مراجعة التقرير المرفق وإرسال ملاحظاتك قبل نهاية اليوم.',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    aliases: ['hin', 'devanagari', 'hindustani'],
    bcp47: 'hi-IN',
    speakers: '600 million',
    regions: ['India', 'Nepal', 'Fiji'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Devanagari',
    difficulty: 'Hard',
    features: [
      'Phonetic Devanagari script with postpositions instead of prepositions',
      'Three politeness tiers (तू, तुम, आप) affecting verb agreement',
      'SOV word order blending Sanskrit and Perso-Arabic loanwords',
    ],
    samplePhrase: 'कृपया इस दस्तावेज़ की समीक्षा करें और अपनी प्रतिक्रिया साझा करें।',
  },
  {
    code: 'th',
    name: 'Thai',
    nativeName: 'ไทย',
    aliases: ['thai language', 'tha', 'ภาษาไทย'],
    bcp47: 'th-TH',
    speakers: '70 million',
    regions: ['Thailand'],
    family: 'Kra-Dai',
    script: 'Thai',
    difficulty: 'Very Hard',
    features: [
      'Script written without spaces between words, segmented by clause',
      'Five lexical tones and polite sentence-ending particles (ครับ/ค่ะ)',
      'Analytical grammar relying on context and aspect markers',
    ],
    samplePhrase: 'กรุณาตรวจสอบรายละเอียดในเอกสารและแจ้งให้เราทราบภายในวันศุกร์',
  },
  {
    code: 'vi',
    name: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    aliases: ['viet', 'vie', 'tieng viet'],
    bcp47: 'vi-VN',
    speakers: '95 million',
    regions: ['Vietnam'],
    family: 'Austroasiatic',
    script: 'Latin (Chữ Quốc ngữ)',
    difficulty: 'Hard',
    features: [
      'Latin alphabet with diacritics marking six tones and vowel quality',
      'Relational pronouns reflecting relative age and social closeness',
      'Isolating morphology with clear SVO clause structure',
    ],
    samplePhrase: 'Vui lòng xem lại bản thảo này và gửi phản hồi cho tôi trong hôm nay nhé.',
  },
  {
    code: 'id',
    name: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    aliases: ['bahasa', 'indo', 'ind'],
    bcp47: 'id-ID',
    speakers: '200 million+',
    regions: ['Indonesia'],
    family: 'Austronesian',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'No grammatical gender, plural inflection, or verb tense conjugation',
      'Rich affixation system creating precise verbs and abstract nouns',
      'Clear distinction between formal official style and conversational Bahasa Gaul',
    ],
    samplePhrase: 'Mohon periksa kembali jadwal peluncuran dan beri tahu kami jika ada perubahan.',
  },
  {
    code: 'ms',
    name: 'Malay',
    nativeName: 'Bahasa Melayu',
    aliases: ['melayu', 'malaysian', 'msa'],
    bcp47: 'ms-MY',
    speakers: '35 million+',
    regions: ['Malaysia', 'Brunei', 'Singapore'],
    family: 'Austronesian',
    script: 'Latin (Rumi)',
    difficulty: 'Easy',
    features: [
      'Closely related to Indonesian with distinct regional lexical preferences',
      'Non-tonal phonology and straightforward SVO sentence order',
      'Polite formal court and administrative vocabulary registers',
    ],
    samplePhrase: 'Sila semak dokumen ini dan maklumkan kepada kami sekiranya ada pindaan.',
  },
  {
    code: 'tl',
    name: 'Filipino',
    nativeName: 'Filipino / Tagalog',
    aliases: ['tagalog', 'tgl', 'fil', 'pilipino'],
    bcp47: 'fil-PH',
    speakers: '85 million+',
    regions: ['Philippines'],
    family: 'Austronesian',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'Austronesian voice-focus system altering verb affixes by topic',
      'Natural integration of Spanish and English vocabulary in daily speech',
      'Polite particles like "po" and "opo" signaling respect',
    ],
    samplePhrase: 'Pakisuri po ang bagong ulat at ipagbigay-alam sa amin ang inyong komento.',
  },
  {
    code: 'nl',
    name: 'Dutch',
    nativeName: 'Nederlands',
    aliases: ['nederlands', 'flemish', 'vlaams', 'nld'],
    bcp47: 'nl-NL',
    speakers: '30 million',
    regions: ['Netherlands', 'Belgium (Flanders)', 'Suriname'],
    family: 'Indo-European (Germanic)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Bridge between English and German in vocabulary and syntax',
      'V2 word order in main clauses and verb-final subordinate clauses',
      'Distinct Dutch and Flemish idioms and formal (u) vs. casual (jij) address',
    ],
    samplePhrase: 'Kun je de bijgewerkte planning nog voor het einde van de middag delen?',
  },
  {
    code: 'sv',
    name: 'Swedish',
    nativeName: 'Svenska',
    aliases: ['svenska', 'swe'],
    bcp47: 'sv-SE',
    speakers: '13 million',
    regions: ['Sweden', 'Finland'],
    family: 'Indo-European (North Germanic)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Two grammatical genders (common and neuter) with suffixed definite articles',
      'Melodic pitch-accent contours in spoken communication',
      'Direct, egalitarian modern business tone',
    ],
    samplePhrase: 'Kan du skicka den uppdaterade sammanfattningen före klockan tre?',
  },
  {
    code: 'no',
    name: 'Norwegian',
    nativeName: 'Norsk',
    aliases: ['norsk', 'bokmal', 'nynorsk', 'nor'],
    bcp47: 'nb-NO',
    speakers: '5.5 million',
    regions: ['Norway'],
    family: 'Indo-European (North Germanic)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Closely mutually intelligible with Swedish and Danish',
      'Two official written standards: Bokmål and Nynorsk',
      'Straightforward verb forms with V2 main-clause word order',
    ],
    samplePhrase: 'Kan du gå gjennom utkastet og gi oss tilbakemelding i løpet av dagen?',
  },
  {
    code: 'da',
    name: 'Danish',
    nativeName: 'Dansk',
    aliases: ['dansk', 'dan'],
    bcp47: 'da-DK',
    speakers: '6 million',
    regions: ['Denmark', 'Greenland', 'Faroe Islands'],
    family: 'Indo-European (North Germanic)',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'Scandinavian syntax with V2 rule and suffixed definite articles',
      'Distinctive stød glottalization in spoken pronunciation',
      'Concise, pragmatic Nordic communication style',
    ],
    samplePhrase: 'Vil du sende den endelige version af præsentationen inden frokost?',
  },
  {
    code: 'fi',
    name: 'Finnish',
    nativeName: 'Suomi',
    aliases: ['suomi', 'fin'],
    bcp47: 'fi-FI',
    speakers: '5.5 million',
    regions: ['Finland'],
    family: 'Uralic (Finnic)',
    script: 'Latin',
    difficulty: 'Very Hard',
    features: [
      'Agglutinative Uralic language unrelated to Indo-European neighbors',
      '15 grammatical cases encoding location, direction, and possession',
      'Vowel harmony and strict phonetic spelling consistency',
    ],
    samplePhrase: 'Voisitko tarkistaa tämän tekstin ja kertoa, kuulostaako se luontevalta?',
  },
  {
    code: 'pl',
    name: 'Polish',
    nativeName: 'Polski',
    aliases: ['polski', 'pol'],
    bcp47: 'pl-PL',
    speakers: '45 million',
    regions: ['Poland'],
    family: 'Indo-European (Slavic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Seven grammatical cases with nuanced gender and animacy agreement',
      'Polite Pan/Pani forms widely expected in professional contexts',
      'Expressive consonant clusters and aspectual verb pairs',
    ],
    samplePhrase: 'Czy mógłbyś przejrzeć ten dokument i przesłać uwagi do końca dnia?',
  },
  {
    code: 'cs',
    name: 'Czech',
    nativeName: 'Čeština',
    aliases: ['cestina', 'cesky', 'ces'],
    bcp47: 'cs-CZ',
    speakers: '11 million',
    regions: ['Czech Republic'],
    family: 'Indo-European (Slavic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Seven grammatical cases and formal Vykání vs. informal Tykání',
      'Gap between literary written Czech and colloquial spoken forms',
      'Rich diacritic system ensuring unambiguous pronunciation',
    ],
    samplePhrase: 'Můžete prosím zkontrolovat přiložený návrh a potvrdit termín schůzky?',
  },
  {
    code: 'sk',
    name: 'Slovak',
    nativeName: 'Slovenčina',
    aliases: ['slovencina', 'slk'],
    bcp47: 'sk-SK',
    speakers: '5.5 million',
    regions: ['Slovakia'],
    family: 'Indo-European (Slavic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Highly mutually intelligible with Czech with softer phonology',
      'Six active cases plus vocative traces and aspectual verbs',
      'Rhythmic vowel length rules in standard orthography',
    ],
    samplePhrase: 'Mohli by ste prosím skontrolovať túto správu pred jej odoslaním?',
  },
  {
    code: 'hu',
    name: 'Hungarian',
    nativeName: 'Magyar',
    aliases: ['magyar', 'hun'],
    bcp47: 'hu-HU',
    speakers: '13 million',
    regions: ['Hungary', 'Romania', 'Slovakia'],
    family: 'Uralic (Ugric)',
    script: 'Latin',
    difficulty: 'Very Hard',
    features: [
      'Uralic agglutinative grammar with 18+ noun cases and vowel harmony',
      'Definite vs. indefinite verb conjugation depending on object specificity',
      'Topic-focus word order emphasizing new information before the verb',
    ],
    samplePhrase: 'Át tudnád nézni a csatolt anyagot még a mai megbeszélés előtt?',
  },
  {
    code: 'ro',
    name: 'Romanian',
    nativeName: 'Română',
    aliases: ['romana', 'ron', 'rum'],
    bcp47: 'ro-RO',
    speakers: '26 million',
    regions: ['Romania', 'Moldova'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'Eastern Romance language preserving Latin grammatical case endings',
      'Enclitic definite articles attached directly to the end of nouns',
      'Vocabulary blending Latin roots with Slavic and modern European terms',
    ],
    samplePhrase: 'Ați putea verifica acest text și să ne confirmați dacă totul este clar?',
  },
  {
    code: 'bg',
    name: 'Bulgarian',
    nativeName: 'Български',
    aliases: ['balgarski', 'bul'],
    bcp47: 'bg-BG',
    speakers: '8 million',
    regions: ['Bulgaria'],
    family: 'Indo-European (Slavic)',
    script: 'Cyrillic',
    difficulty: 'Hard',
    features: [
      'Analytical Slavic language that replaced noun cases with prepositions',
      'Suffixed definite articles and rich evidential verb forms',
      'Birthplace of the Cyrillic alphabet',
    ],
    samplePhrase: 'Бихте ли прегледали документа и ни изпратили вашите бележки днес?',
  },
  {
    code: 'hr',
    name: 'Croatian',
    nativeName: 'Hrvatski',
    aliases: ['hrvatski', 'hrv'],
    bcp47: 'hr-HR',
    speakers: '5.5 million',
    regions: ['Croatia', 'Bosnia and Herzegovina'],
    family: 'Indo-European (South Slavic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Seven grammatical cases and strictly phonetic Latin orthography',
      'Mobile enclitic pronouns governed by second-position syntax rules',
      'Clear Vi (formal) vs. ti (informal) register system',
    ],
    samplePhrase: 'Možete li pregledati priloženi prijedlog i javiti nam svoje mišljenje?',
  },
  {
    code: 'sr',
    name: 'Serbian',
    nativeName: 'Српски',
    aliases: ['srpski', 'srp'],
    bcp47: 'sr-RS',
    speakers: '9 million',
    regions: ['Serbia', 'Bosnia and Herzegovina', 'Montenegro'],
    family: 'Indo-European (South Slavic)',
    script: 'Cyrillic / Latin',
    difficulty: 'Hard',
    features: [
      'Fully digraphic language written in both Cyrillic and Latin scripts',
      'One-to-one phonetic correspondence ("write as you speak")',
      'Seven grammatical cases and pitch-accent prosody',
    ],
    samplePhrase: 'Можете ли да прегледате овај текст и пошаљете повратне информације?',
  },
  {
    code: 'sl',
    name: 'Slovenian',
    nativeName: 'Slovenščina',
    aliases: ['slovenscina', 'slovene', 'slv'],
    bcp47: 'sl-SI',
    speakers: '2.5 million',
    regions: ['Slovenia'],
    family: 'Indo-European (South Slavic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Preserves the rare grammatical dual number alongside singular and plural',
      'Six cases with subtle genitive-of-negation rules',
      'Second-position clitic ordering in formal and casual sentences',
    ],
    samplePhrase: 'Ali lahko preverite ta osnutek in nam sporočite svoje predloge?',
  },
  {
    code: 'et',
    name: 'Estonian',
    nativeName: 'Eesti',
    aliases: ['eesti keel', 'est'],
    bcp47: 'et-EE',
    speakers: '1.1 million',
    regions: ['Estonia'],
    family: 'Uralic (Finnic)',
    script: 'Latin',
    difficulty: 'Very Hard',
    features: [
      '14 grammatical cases and three distinct phonemic quantity lengths',
      'No grammatical gender or future verb tense morphology',
      'Digital-first civic and tech terminology widely standardized',
    ],
    samplePhrase: 'Kas saaksite selle teksti üle vaadata ja kinnitada, kas kõik sobib?',
  },
  {
    code: 'lv',
    name: 'Latvian',
    nativeName: 'Latviešu',
    aliases: ['latviesu', 'lav'],
    bcp47: 'lv-LV',
    speakers: '1.7 million',
    regions: ['Latvia'],
    family: 'Indo-European (Baltic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Conservative Baltic language with seven cases and macrons for vowel length',
      'First-syllable stress pattern across native vocabulary',
      'Evidential mood marking reported or indirect information',
    ],
    samplePhrase: 'Vai jūs varētu pārskatīt šo ziņojumu un sniegt atsauksmes šodien?',
  },
  {
    code: 'lt',
    name: 'Lithuanian',
    nativeName: 'Lietuvių',
    aliases: ['lietuviu', 'lit'],
    bcp47: 'lt-LT',
    speakers: '3 million',
    regions: ['Lithuania'],
    family: 'Indo-European (Baltic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Retains archaic Proto-Indo-European noun declensions and seven cases',
      'Mobile pitch accent and rich diminutive word-formation suffixes',
      'Extensive participle system expressing nuanced tense and voice',
    ],
    samplePhrase: 'Ar galėtumėte peržiūrėti šį dokumentą ir pasidalinti savo pastabomis?',
  },
  {
    code: 'el',
    name: 'Greek',
    nativeName: 'Ελληνικά',
    aliases: ['ellinika', 'gre', 'ell'],
    bcp47: 'el-GR',
    speakers: '13.5 million',
    regions: ['Greece', 'Cyprus'],
    family: 'Indo-European (Hellenic)',
    script: 'Greek',
    difficulty: 'Hard',
    features: [
      'Continuous 3,400-year written tradition using the Greek alphabet',
      'Source of foundational international scientific and medical roots',
      'Four cases, three genders, and aspect-based verb stems',
    ],
    samplePhrase: 'Θα μπορούσατε να ελέγξετε το συνημμένο αρχείο πριν από αύριο;',
  },
  {
    code: 'tr',
    name: 'Turkish',
    nativeName: 'Türkçe',
    aliases: ['turkce', 'tur'],
    bcp47: 'tr-TR',
    speakers: '88 million',
    regions: ['Turkey', 'Cyprus'],
    family: 'Turkic',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Agglutinative suffix chains governed by front/back vowel harmony',
      'SOV sentence structure with evidential past tense (-miş)',
      'Zero grammatical gender for pronouns and nouns',
    ],
    samplePhrase: 'Lütfen ekteki dosyayı inceleyip görüşlerinizi gün içinde bizimle paylaşın.',
  },
  {
    code: 'he',
    name: 'Hebrew',
    nativeName: 'עברית',
    aliases: ['ivrit', 'heb', 'iw'],
    bcp47: 'he-IL',
    rtl: true,
    speakers: '9.5 million',
    regions: ['Israel'],
    family: 'Afro-Asiatic (Semitic)',
    script: 'Hebrew (RTL)',
    difficulty: 'Hard',
    features: [
      'Right-to-left abjad script normally written without vowel points (niqqud)',
      'Seven binyanim verb templates deriving verbs from three-letter roots',
      'Gendered second-person and verb forms requiring careful context',
    ],
    samplePhrase: 'האם תוכל לעבור על המסמך המצורף ולשלוח הערות עד סוף היום?',
  },
  {
    code: 'fa',
    name: 'Persian',
    nativeName: 'فارسی',
    aliases: ['farsi', 'dari', 'tajik', 'per', 'fas'],
    bcp47: 'fa-IR',
    rtl: true,
    speakers: '110 million',
    regions: ['Iran', 'Afghanistan', 'Tajikistan'],
    family: 'Indo-European (Iranian)',
    script: 'Perso-Arabic (RTL)',
    difficulty: 'Hard',
    features: [
      'Indo-European grammar written in right-to-left Perso-Arabic script',
      'Gender-neutral pronouns with elaborate taarof politeness registers',
      'Compound light-verb constructions (noun + kardan/shodan)',
    ],
    samplePhrase: 'لطفاً متن زیر را بررسی کرده و نظر خود را تا پایان امروز ارسال کنید.',
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    aliases: ['urd', 'nastaliq'],
    bcp47: 'ur-PK',
    rtl: true,
    speakers: '230 million',
    regions: ['Pakistan', 'India'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Perso-Arabic / Nastaliq (RTL)',
    difficulty: 'Hard',
    features: [
      'Shares everyday grammar with Hindi while drawing formal lexicon from Persian and Arabic',
      'Written right-to-left in calligraphic Nastaliq style',
      'Nuanced honorific pronouns (آپ، تم، تو) shaping polite discourse',
    ],
    samplePhrase: 'براہ کرم اس دستاویز کا جائزہ لیں اور اپنی رائے سے آگاہ کریں۔',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    aliases: ['bangla', 'ben'],
    bcp47: 'bn-BD',
    speakers: '270 million',
    regions: ['Bangladesh', 'India (West Bengal)'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Bengali-Assamese',
    difficulty: 'Hard',
    features: [
      'No grammatical gender, with rich honorific pronoun tiers (তুই, তুমি, আপনি)',
      'SOV syntax using postpositions and compound verb constructions',
      'Seventh most spoken language worldwide with rich literary heritage',
    ],
    samplePhrase: 'অনুগ্রহ করে এই নথিটি পর্যালোচনা করে আজকের মধ্যে আপনার মতামত জানান।',
  },
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    aliases: ['tam', 'thamizh'],
    bcp47: 'ta-IN',
    speakers: '85 million',
    regions: ['India (Tamil Nadu)', 'Sri Lanka', 'Singapore', 'Malaysia'],
    family: 'Dravidian',
    script: 'Tamil',
    difficulty: 'Very Hard',
    features: [
      'Classical Dravidian language with an unbroken 2,000-year literary record',
      'Diglossia between formal written Tamil (Centamil) and spoken forms',
      'Rational vs. irrational noun classification and agglutinative suffixes',
    ],
    samplePhrase: 'தயவுசெய்து இந்த ஆவணத்தைச் சரிபார்த்து உங்கள் கருத்தைப் பகிரவும்.',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    aliases: ['tel'],
    bcp47: 'te-IN',
    speakers: '96 million',
    regions: ['India (Andhra Pradesh, Telangana)'],
    family: 'Dravidian',
    script: 'Telugu',
    difficulty: 'Very Hard',
    features: [
      'Vowel-ending words lending a rhythmic cadence ("Italian of the East")',
      'Inclusive vs. exclusive first-person plural pronouns (మనము vs. మేము)',
      'Agglutinative Dravidian morphology with SOV clause structure',
    ],
    samplePhrase: 'దయచేసి ఈ పత్రాన్ని పరిశీలించి మీ అభిప్రాయాన్ని తెలియజేయండి.',
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    aliases: ['mal'],
    bcp47: 'ml-IN',
    speakers: '38 million',
    regions: ['India (Kerala)', 'Lakshadweep'],
    family: 'Dravidian',
    script: 'Malayalam',
    difficulty: 'Very Hard',
    features: [
      'Verbs do not conjugate for person, number, or gender',
      'Curvilinear script encoding aspirated stops and retroflex consonants',
      'Seamless fusion of Dravidian grammar with Sanskrit vocabulary',
    ],
    samplePhrase: 'ദയവായി ഈ രേഖ പരിശോധിച്ച് നിങ്ങളുടെ അഭിപ്രായം അറിയിക്കുക.',
  },
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    aliases: ['kan'],
    bcp47: 'kn-IN',
    speakers: '60 million',
    regions: ['India (Karnataka)'],
    family: 'Dravidian',
    script: 'Kannada',
    difficulty: 'Very Hard',
    features: [
      'Agglutinative Dravidian structure with distinct formal and spoken styles',
      'Closely related script structure to Telugu with rounded glyphs',
      'Major language of India’s technology and research hub (Bengaluru)',
    ],
    samplePhrase: 'ದಯವಿಟ್ಟು ಈ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ನಿಮ್ಮ ಅಭಿಪ್ರಾಯವನ್ನು ತಿಳಿಸಿ.',
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    aliases: ['guj'],
    bcp47: 'gu-IN',
    speakers: '62 million',
    regions: ['India (Gujarat)', 'Global diaspora'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Gujarati',
    difficulty: 'Hard',
    features: [
      'Devanagari-derived abugida written without the top horizontal bar',
      'Three grammatical genders and inclusive/exclusive "we" pronouns',
      'Widely used in international commerce and trade communities',
    ],
    samplePhrase: 'કૃપા કરીને આ દસ્તાવેજની સમીક્ષા કરો અને તમારો પ્રતિભાવ મોકલો.',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    aliases: ['mar'],
    bcp47: 'mr-IN',
    speakers: '99 million',
    regions: ['India (Maharashtra)', 'Goa'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Devanagari (Balbodh)',
    difficulty: 'Hard',
    features: [
      'Preserves three genders (masculine, feminine, neuter) and clusivity',
      'Uses split ergativity in past-tense transitive clauses',
      'Written in Devanagari with the distinctive retroflex ळ character',
    ],
    samplePhrase: 'कृपया हा दस्तऐवज तपासून तुमचा अभिप्राय आज कळवा.',
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    aliases: ['panjabi', 'gurmukhi', 'shahmukhi', 'pan'],
    bcp47: 'pa-IN',
    speakers: '125 million',
    regions: ['India (Punjab)', 'Pakistan (Punjab)', 'Global diaspora'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Gurmukhi / Shahmukhi',
    difficulty: 'Hard',
    features: [
      'One of the few tonal Indo-European languages (three lexical tones)',
      'Written in Gurmukhi in India and Perso-Arabic Shahmukhi in Pakistan',
      'Expressive idioms and direct, warm conversational phrasing',
    ],
    samplePhrase: 'ਕਿਰਪਾ ਕਰਕੇ ਇਸ ਦਸਤਾਵੇਜ਼ ਦੀ ਜਾਂਚ ਕਰੋ ਅਤੇ ਆਪਣੀ ਰਾਏ ਸਾਂਝੀ ਕਰੋ।',
  },
  {
    code: 'ne',
    name: 'Nepali',
    nativeName: 'नेपाली',
    aliases: ['nep', 'khas kura'],
    bcp47: 'ne-NP',
    speakers: '32 million',
    regions: ['Nepal', 'India (Sikkim, Darjeeling)', 'Bhutan'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Devanagari',
    difficulty: 'Hard',
    features: [
      'Multi-level honorific verb system (तँ, तिमी, तपाईं, हजुर)',
      'SOV clause order with ergative marker "-ले" in past tense',
      'Shares Devanagari script with Hindi while maintaining distinct syntax',
    ],
    samplePhrase: 'कृपया यो कागजात जाँच गरी आजै आफ्नो प्रतिक्रिया पठाउनुहोस्।',
  },
  {
    code: 'si',
    name: 'Sinhala',
    nativeName: 'සිංහල',
    aliases: ['sinhalese', 'sin'],
    bcp47: 'si-LK',
    speakers: '17 million',
    regions: ['Sri Lanka'],
    family: 'Indo-European (Indo-Aryan)',
    script: 'Sinhala',
    difficulty: 'Hard',
    features: [
      'Strong diglossia between formal written Sinhala and colloquial speech',
      'Prenasalized consonants and animate vs. inanimate noun declension',
      'Rounded Brahmi-derived abugida unique to Sri Lanka',
    ],
    samplePhrase: 'කරුණාකර මෙම ලේඛනය පරීක්ෂා කර ඔබගේ අදහස් අදම එවන්න.',
  },
  {
    code: 'my',
    name: 'Myanmar (Burmese)',
    nativeName: 'မြန်မာဘာသာ',
    aliases: ['burmese', 'myanmar', 'mya', 'bur'],
    bcp47: 'my-MM',
    speakers: '43 million',
    regions: ['Myanmar'],
    family: 'Sino-Tibetan (Tibeto-Burman)',
    script: 'Burmese',
    difficulty: 'Very Hard',
    features: [
      'Tonal Sino-Tibetan language using circular Mon-Burmese script',
      'Clear split between formal literary markers and everyday colloquial particles',
      'SOV word order with numeric classifiers for counting nouns',
    ],
    samplePhrase: 'ကျေးဇူးပြု၍ ဤစာရွက်စာတမ်းကို စစ်ဆေးပြီး သင့်အမြင်ကို ပြန်ကြားပေးပါ။',
  },
  {
    code: 'km',
    name: 'Khmer',
    nativeName: 'ភាសាខ្មែរ',
    aliases: ['cambodian', 'khm'],
    bcp47: 'km-KH',
    speakers: '18 million',
    regions: ['Cambodia'],
    family: 'Austroasiatic',
    script: 'Khmer',
    difficulty: 'Very Hard',
    features: [
      'Non-tonal Austroasiatic language written continuously without word spaces',
      'One of the world’s largest consonant and vowel inventories',
      'Distinct social registers reflecting respect and hierarchy',
    ],
    samplePhrase: 'សូមពិនិត្យឯកសារនេះ ហើយផ្ញើមតិយោបល់របស់អ្នកមកយើងខ្ញុំវិញផង។',
  },
  {
    code: 'lo',
    name: 'Lao',
    nativeName: 'ລາວ',
    aliases: ['laotian', 'lao'],
    bcp47: 'lo-LA',
    speakers: '7 million',
    regions: ['Laos', 'Northeastern Thailand'],
    family: 'Kra-Dai',
    script: 'Lao',
    difficulty: 'Very Hard',
    features: [
      'Six-tone language written in a phonetic Brahmi-derived abugida without spaces',
      'Closely related to Thai with streamlined spelling reforms',
      'Context-rich sentence-final particles conveying politeness and attitude',
    ],
    samplePhrase: 'ກະລຸນາກວດເບິ່ງເອກະສານນີ້ ແລ້ວສົ່ງຄຳເຫັນກັບມາໃຫ້ພວກເຮົາແດ່.',
  },
  {
    code: 'ka',
    name: 'Georgian',
    nativeName: 'ქართული',
    aliases: ['kartuli', 'geo', 'kat'],
    bcp47: 'ka-GE',
    speakers: '4 million',
    regions: ['Georgia'],
    family: 'Kartvelian',
    script: 'Mkhedruli',
    difficulty: 'Very Hard',
    features: [
      'Unicameral Mkhedruli alphabet (no uppercase/lowercase distinction)',
      'Polypersonal verbs encoding both subject and object in one word',
      'Ergative-absolutive alignment in the aorist tense series',
    ],
    samplePhrase: 'გთხოვთ, გადახედოთ თანდართულ დოკუმენტს და გაგვიზიაროთ თქვენი აზრი.',
  },
  {
    code: 'am',
    name: 'Amharic',
    nativeName: 'አማርኛ',
    aliases: ['amh', 'ethiopian', 'geez'],
    bcp47: 'am-ET',
    speakers: '57 million',
    regions: ['Ethiopia'],
    family: 'Afro-Asiatic (Semitic)',
    script: 'Geʽez (Fidel)',
    difficulty: 'Very Hard',
    features: [
      'Written left-to-right in the syllabic Geʽez (Fidel) abugida',
      'SOV Semitic syntax with rich verb root-and-template derivations',
      'Polite third-person plural forms used for respectful address',
    ],
    samplePhrase: 'እባክዎን የተያያዘውን ሰነድ ይገምግሙና አስተያየትዎን ያጋሩን።',
  },
  {
    code: 'sw',
    name: 'Swahili',
    nativeName: 'Kiswahili',
    aliases: ['kiswahili', 'swa'],
    bcp47: 'sw-KE',
    speakers: '200 million+',
    regions: ['Kenya', 'Tanzania', 'Uganda', 'DRC', 'Rwanda'],
    family: 'Niger-Congo (Bantu)',
    script: 'Latin',
    difficulty: 'Medium',
    features: [
      'East African lingua franca with 16+ Bantu noun classes governing agreement',
      'Agglutinative verbs packing subject, tense, and object prefixes together',
      'Clean phonetic Latin spelling with regular penultimate stress',
    ],
    samplePhrase: 'Tafadhali kagua hati hii na utujulishe maoni yako kabla ya jioni.',
  },
  {
    code: 'zu',
    name: 'Zulu',
    nativeName: 'isiZulu',
    aliases: ['isizulu', 'zul'],
    bcp47: 'zu-ZA',
    speakers: '28 million',
    regions: ['South Africa'],
    family: 'Niger-Congo (Bantu)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Bantu noun-class concord system shaping adjectives and verbs',
      'Distinguished by click consonants (c, q, x) and tonal contrasts',
      'Rich proverbs and respectful hlonipha vocabulary registers',
    ],
    samplePhrase: 'Sicela ubuyekeze lo mbhalo bese usithumelela imibono yakho namuhla.',
  },
  {
    code: 'af',
    name: 'Afrikaans',
    nativeName: 'Afrikaans',
    aliases: ['afr'],
    bcp47: 'af-ZA',
    speakers: '17 million',
    regions: ['South Africa', 'Namibia'],
    family: 'Indo-European (Germanic)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Analytical Germanic grammar with no grammatical gender or verb conjugation',
      'Characteristic double negation ("nie ... nie") at clause boundaries',
      'Closely intelligible with Dutch while incorporating local expressions',
    ],
    samplePhrase: 'Kan jy asseblief hierdie konsep hersien en vandag vir ons terugvoer gee?',
  },
  {
    code: 'is',
    name: 'Icelandic',
    nativeName: 'Íslenska',
    aliases: ['islenska', 'ice', 'isl'],
    bcp47: 'is-IS',
    speakers: '370,000',
    regions: ['Iceland'],
    family: 'Indo-European (North Germanic)',
    script: 'Latin (with Þ, Ð)',
    difficulty: 'Very Hard',
    features: [
      'Closely preserves Old Norse grammar with four cases and three genders',
      'Linguistic purism coining native Icelandic roots for modern tech concepts',
      'Retains historic letters Þ (thorn) and Ð (eth)',
    ],
    samplePhrase: 'Gætirðu farið yfir þetta skjal og sent okkur athugasemdir fyrir lok dags?',
  },
  {
    code: 'mt',
    name: 'Maltese',
    nativeName: 'Malti',
    aliases: ['malti', 'mlt'],
    bcp47: 'mt-MT',
    speakers: '520,000',
    regions: ['Malta'],
    family: 'Afro-Asiatic (Semitic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Only Semitic official language of the EU and only one written in Latin script',
      'Fuses Semitic root grammar with Italian, Sicilian, and English vocabulary',
      'Retains broken plurals alongside Romance-derived noun morphology',
    ],
    samplePhrase: 'Tista’ jekk jogħġbok tirrevedi dan id-dokument u tibgħatilna l-kummenti tiegħek?',
  },
  {
    code: 'cy',
    name: 'Welsh',
    nativeName: 'Cymraeg',
    aliases: ['cymraeg', 'wel', 'cym'],
    bcp47: 'cy-GB',
    speakers: '880,000',
    regions: ['Wales (United Kingdom)'],
    family: 'Indo-European (Celtic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'Verb-Subject-Object (VSO) basic clause order',
      'Initial consonant mutations (soft, nasal, aspirate) triggered by context',
      'Conjugated prepositions merging prepositions and personal pronouns',
    ],
    samplePhrase: 'A allech chi adolygu’r ddogfen hon ac anfon eich sylwadau atom heddiw?',
  },
  {
    code: 'ga',
    name: 'Irish',
    nativeName: 'Gaeilge',
    aliases: ['gaeilge', 'irish gaelic', 'gle'],
    bcp47: 'ga-IE',
    speakers: '1.8 million (L1+L2)',
    regions: ['Ireland'],
    family: 'Indo-European (Celtic)',
    script: 'Latin',
    difficulty: 'Hard',
    features: [
      'VSO word order and slender vs. broad consonant distinction',
      'Initial mutations (lenition and eclipsis) marking grammatical relationships',
      'Prepositional idioms often replacing verbs like "have" or "feel"',
    ],
    samplePhrase: 'An bhféadfá an doiciméad seo a athbhreithniú agus do chuid tuairimí a sheoladh?',
  },
  {
    code: 'eu',
    name: 'Basque',
    nativeName: 'Euskara',
    aliases: ['euskara', 'baq', 'eus'],
    bcp47: 'eu-ES',
    speakers: '850,000',
    regions: ['Basque Country (Spain & France)'],
    family: 'Language Isolate',
    script: 'Latin',
    difficulty: 'Very Hard',
    features: [
      'Pre-Indo-European language isolate unrelated to any other known tongue',
      'Ergative-absolutive alignment with polypersonal auxiliary verbs',
      'Rich locative case suffixes and SOV sentence structure',
    ],
    samplePhrase: 'Mesedez, berrikusi al dezakezu dokumentu hau eta zure iruzkinak bidali?',
  },
  {
    code: 'ca',
    name: 'Catalan',
    nativeName: 'Català',
    aliases: ['catala', 'valencian', 'cat'],
    bcp47: 'ca-ES',
    speakers: '10 million',
    regions: ['Catalonia', 'Valencia', 'Balearic Islands', 'Andorra'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Western Romance language bridging Iberian and Gallo-Romance features',
      'Distinctive periphrastic past formed with "anar" + infinitive',
      'Weak clitic pronoun combinations and geminated "l·l"',
    ],
    samplePhrase: 'Podries revisar aquest document i confirmar-nos si la redacció és adequada?',
  },
  {
    code: 'gl',
    name: 'Galician',
    nativeName: 'Galego',
    aliases: ['galego', 'glg'],
    bcp47: 'gl-ES',
    speakers: '2.4 million',
    regions: ['Galicia (Spain)'],
    family: 'Indo-European (Romance)',
    script: 'Latin',
    difficulty: 'Easy',
    features: [
      'Shares common medieval roots with Portuguese (Galician-Portuguese)',
      'Retains the personal infinitive and solidarity dative pronouns',
      'Distinctive Spanish-influenced orthography with rich literary tradition',
    ],
    samplePhrase: 'Poderías revisar este texto e enviarnos os teus comentarios antes da tarde?',
  },
];

const BY_CODE = new Map<string, LanguageMeta>();
const BY_NAME = new Map<string, LanguageMeta>();
const BY_SLUG = new Map<string, LanguageMeta>();

for (const meta of LANGUAGE_META_LIST) {
  BY_CODE.set(meta.code.toLowerCase(), meta);
  BY_NAME.set(meta.name.toLowerCase(), meta);
  BY_SLUG.set(getLanguageSlug(meta.name), meta);
}

export function getAllLanguageMeta(): LanguageMeta[] {
  return LANGUAGE_META_LIST;
}

export function getLanguageMeta(codeOrName: string): LanguageMeta {
  const key = (codeOrName || '').trim().toLowerCase();
  const direct = BY_CODE.get(key) || BY_NAME.get(key) || BY_SLUG.get(key);
  if (direct) return direct;

  const byAlias = LANGUAGE_META_LIST.find((m) =>
    m.aliases.some((a) => a.toLowerCase() === key)
  );
  if (byAlias) return byAlias;

  return {
    code: key || 'en',
    name: codeOrName || 'Unknown Language',
    nativeName: codeOrName || 'Unknown',
    aliases: [],
    bcp47: 'en-US',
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
    samplePhrase: 'Hello! Could you help review this message before we send it?',
  };
}

export function isRtlLanguage(codeOrName: string): boolean {
  if (!codeOrName || codeOrName === 'auto') return false;
  return Boolean(getLanguageMeta(codeOrName).rtl);
}

export function searchLanguages(query: string): Language[] {
  const q = query.trim().toLowerCase();
  const baseList = languagesData.languages;
  if (!q) return baseList;

  const scored: Array<{ lang: Language; score: number }> = [];

  for (const lang of baseList) {
    const meta = getLanguageMeta(lang.code);
    const name = lang.name.toLowerCase();
    const code = lang.code.toLowerCase();
    const native = meta.nativeName.toLowerCase();
    const slug = getLanguageSlug(lang.name);

    let score = 0;
    if (name === q || code === q || native === q || slug === q) {
      score = 100;
    } else if (meta.aliases.some((a) => a.toLowerCase() === q)) {
      score = 90;
    } else if (name.startsWith(q) || native.startsWith(q) || code.startsWith(q)) {
      score = 75;
    } else if (meta.aliases.some((a) => a.toLowerCase().startsWith(q))) {
      score = 65;
    } else if (
      name.includes(q) ||
      native.includes(q) ||
      code.includes(q) ||
      meta.aliases.some((a) => a.toLowerCase().includes(q))
    ) {
      score = 50;
    }

    if (score > 0) {
      scored.push({ lang, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.lang);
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
