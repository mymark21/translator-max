#!/usr/bin/env node
/**
 * Stage 2 / Page-2 Tier-1 SEO enrichment.
 *
 * Applies, for 13 second-page (pos 11–20) translators:
 *   A. seoTitle / seoDescription (decoupled from name / shortDescription)
 *   B. description content enrichment (keywords, reference tables, FAQ)
 *   C. contextual internal links to related translators
 *
 * Idempotent: re-running only rewrites a page when a value actually changes,
 * and the description block is only appended once (guarded by the FAQ heading).
 *
 * Source of truth: migrate_temp/translator_data/<slug>/en.json
 * Key order follows the P0 convention (seoTitle after name, seoDescription after
 * shortDescription) so diffs stay minimal.
 *
 * Usage: node scripts/apply-stage2-seo.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'migrate_temp', 'translator_data');

const PAGES = {
  'sindarin-elvish-translator': {
    seoTitle: 'Sindarin Elvish Translator | English to Elven (Tolkien Lore)',
    seoDescription:
      'Translate English to Sindarin Elvish instantly. Linguistically validated Tolkien Elvish with Tengwar & Cirth script plus IPA pronunciation guides.',
    append: `## Sindarin ↔ English: A Two-Way Quick Reference

Most Elvish tools only translate one direction. Ours keeps the same lexicon for **English to Sindarin** and **Sindarin to English**, so you can move back and forth without switching sites. If your world also has dwarves, pair it with our [Khuzdul Translator](/translator/khuzdul-translator) and [Dwarvish Translator](/translator/dwarvish-translator); for the Noldorin variant of the same tongue, try the [Elvish Sindarin Translator](/translator/elvish-sindarin-translator).

| English | Sindarin | Notes |
|---------|----------|-------|
| hello (well met) | mae govannen | Standard greeting |
| friend | mellon | Also the password of Moria |
| star | elen | Plural: elin |
| moon | ithil | As in Minas Ithil |
| sun | anor | As in Minas Anor |
| water | nen | Seen in Nen Hithoel |
| fire | naur | Root of many fire words |
| home | mar | "My home" = i var |
| king | aran | Aragorn = "royal tree" |
| elf | edhel | Plural: edhil |

| Sindarin | English | Notes |
|----------|---------|-------|
| namárië | farewell | From the Elbereth Gilthoniel hymn |
| hannon le | thank you | Literally "I thank you" |
| gurth | death | "Gurth an Glamhoth!" |
| taur | forest | As in Taur-nu-Fuin |
| roch | horse | Rohirrim share the root |
| orch | orc | Plural: yrch |
| naug | dwarf | Naugrim = the Dwarves |

## Tengwar vs Cirth: Which Elvish Script Should You Use?

The two writing systems you see on rings, tattoos, and bookplates are not interchangeable:

- **Tengwar** — the flowing, cursive script devised by Fëanor. It is the elegant "Elvish handwriting" most people picture, and it writes Sindarin phonetically rather than letter-by-letter.
- **Cirth** — the angular rune alphabet of Daeron, later adopted by the Dwarves for carving into stone. It is the blockier, more geometric option.

Our translator can render either script alongside the Latin (romanized) form, so you can check a spelling before it becomes permanent.

## Frequently Asked Questions

### Is Sindarin the same as Elvish?
Not exactly. "Elvish" is the family; Sindarin is one language inside it. The other major one is Quenya, the formal, archaic "High Elvish" used for ceremony. Sindarin is the everyday Grey-elven tongue spoken across Middle-earth in *The Lord of the Rings*.

### Can I write my name in Sindarin?
Yes, but names are usually *transcribed* rather than translated: your name is respelled into Tengwar or Cirth to match its sound. Translating the literal meaning is a separate, optional step.

### What is the difference between Tengwar and Cirth?
Tengwar is the cursive Elvish script; Cirth is the angular rune system. Tengwar suits writing and calligraphy, while Cirth suits carving and stone inscriptions.

### Is Sindarin or Quenya better for a tattoo?
For a tattoo, Sindarin is the safer, more widely recognised choice because most fans and guides can read it. Quenya looks more ceremonial, but fewer people can verify the grammar — always double-check the rendering before committing.`,
  },

  'person-name-translator': {
    seoTitle: 'Name Translator | Translate Names Across Languages Free',
    seoDescription:
      'Translate any person\'s name across languages instantly. Phonetic and cultural name adaptation for travelers, writers, and genealogy research. Free online.',
    append: `## Name Translation vs. Transliteration: A Two-Way Reference

A name can be handled two ways, and knowing which you need saves a lot of confusion:

- **Transliteration** keeps the *sound* — "Michael" becomes マイケル (Maikeru) in Japanese.
- **Translation / adaptation** keeps the *meaning or cultural equivalent* — "Michael" maps to "Miguel" in Spanish or "Mikhail" in Russian.

Our tool supports both directions: **translate name to English** and **English name translator** output. For script conversion of names, pair it with the [English to Romaji Translator](/translator/english-to-romaji-translator) and the [Malay Jawi Translator](/translator/malay-jawi-translator); for numeral-and-script work, see the [Arabic Numbers Translator](/translator/arabic-numbers-translator).

| English name | Japanese (romaji) | Korean | Arabic |
|--------------|-------------------|--------|--------|
| Michael | Maikeru | Maikeul | Mikail |
| Sarah | Sēra | Sera | Sāra |
| David | Deibiddo | Deibideu | Dāwūd |
| Anna | Anna | Anna | Ānā |
| John | Jon | Jon | Yūhannā |

| Name | Spanish | Russian (Cyrillic) | Chinese |
|------|---------|--------------------|---------|
| Michael | Miguel | Михаил (Mikhail) | 迈克尔 (Màikè'ěr) |
| Sarah | Sara | Сара | 莎拉 (Shālā) |
| David | David | Давид | 大卫 (Dàwèi) |
| Anna | Ana | Анна | 安娜 (Ānnà) |

## Name Translation by Language

- **Japanese** — names are written in katakana and follow the mora system; long vowels often collapse.
- **Korean** — names are transcribed syllable by syllable into Hangul.
- **Chinese** — foreign names are matched by sound to Chinese characters, which is why one name can have several accepted spellings.
- **Arabic** — names are transliterated into the Arabic abjad, and the mapping of vowels varies by region.
- **Cyrillic** — Russian and other Slavic languages have official transliteration tables for passports and documents.

## Frequently Asked Questions

### How do you translate a name?
You either transliterate it (match the sound) or adapt it (match the cultural equivalent). Which one is correct depends on the language and the purpose — travel, documents, fiction, or genealogy.

### Should names be translated or transliterated?
For official documents, transliteration is standard. For literature, film, and everyday use, cultural adaptation usually reads more naturally.

### What is my name in Japanese or Chinese?
Japanese uses katakana (sound-based), while Chinese uses sound-matched characters. Both are phonetic approximations, so expect small variations between tools.

### Is name translation the same as transliteration?
No. Transliteration is a mechanical sound mapping; name translation also considers culture, history, and the closest local equivalent.`,
  },

  'pidgin-english-translator': {
    seoTitle: 'Pidgin English Translator | Nigerian & West African Pidgin',
    seoDescription:
      'Translate English into Nigerian and West African Pidgin instantly. Free online tool for Afrobeats lyrics, Nollywood dialogue, and everyday Naija phrases.',
    append: `## Nigerian vs. Ghanaian vs. Hawaiian Pidgin: What's the Difference?

"Pidgin English" is not one language. The three varieties people search for most are distinct, and mixing them up is the fastest way to sound wrong:

| Variety | Where it's spoken | Signature flavour | Example ("I'm going home") |
|---------|-------------------|-------------------|----------------------------|
| Nigerian Pidgin | Nigeria | Naija slang, Yoruba/Igbo/Hausa loanwords | "I dey go house" |
| Ghanaian Pidgin | Ghana | Twi/Ga influence, softer rhythm | "I dey go house" (different vocabulary and intonation) |
| Hawaiian Pidgin | Hawai'i | Hawaiian, Portuguese, Japanese, Filipino mix | "I going home" |

If you need the Naija variety specifically, use our dedicated [Nigerian Pidgin Translator](/translator/nigerian-pidgin-translator). For the island variety, see the [Hawaiian Pidgin Translator](/translator/hawaiian-pidgin-translator); for a French-lexifier cousin, try the [Saint Lucian Creole Translator](/translator/saint-lucian-creole-translator).

## Common English to Pidgin Phrases

| English | Nigerian Pidgin | Notes |
|---------|-----------------|-------|
| Hello / How are you? | How you dey? | Standard opener |
| I'm fine | I dey fine | "dey" marks an ongoing state |
| Thank you | Thank you / E go better | English loan plus idiom |
| Let's go | Make we go | "make" = let |
| No problem | No wahala | Ubiquitous Naija phrase |
| I don't know | I no know | Negation with "no" |
| What's happening? | Wetin dey happen? | "wetin" = what |

## Frequently Asked Questions

### Is Pidgin English a real language?
Yes. Nigerian Pidgin is a full creole with native speakers, its own grammar, and a growing body of literature and music. It is not merely "bad English".

### What's the difference between Nigerian and Ghanaian Pidgin?
They share roots but differ in vocabulary, intonation, and loanwords — Nigerian Pidgin draws on Yoruba, Igbo, and Hausa, while Ghanaian Pidgin leans on Twi and Ga.

### Can Google Translate do Pidgin?
Coverage is limited and inconsistent, especially for slang and tone. A dedicated **pidgin translator** tuned for West African usage gives far more natural results.

### Is Pidgin the same as broken English?
No. "Broken English" is an outdated, dismissive label. Pidgin follows consistent rules; it simply has different rules from standard English.`,
  },

  'alien-language-translator': {
    seoTitle: 'Alien Language Translator | Extraterrestrial & Sci-Fi Code',
    seoDescription:
      'Turn English into alien language instantly. Free sci-fi translator for alien dialogue, worldbuilding, and D&D campaigns — with a full alien alphabet.',
    append: `## The Alien Alphabet: How the Cipher Works

A convincing alien language needs more than random glyphs — it needs a consistent cipher. Our **alien alphabet** maps every English letter to one symbol, so the same word always produces the same "alien" text and you can decode it again later. Here is a sample mapping that shows the logic:

| A | B | C | D | E | F | G | H | I | J | K | L | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ⌀ | ⏃ | ⏚ | ⏛ | ⏊ | ⌇ | ⌖ | ⌗ | ⌘ | ⌙ | ⌚ | ⌛ | ⌜ |

| N | O | P | Q | R | S | T | U | V | W | X | Y | Z |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ⌝ | ⌞ | ⌟ | ⌠ | ⌡ | ⌢ | ⌣ | ⌤ | ⌥ | ⌦ | ⌧ | ⌨ | 〈 |

Prefer a recognisable sci-fi cipher? Compare with the [Standard Galactic Alphabet Translator](/translator/the-standard-galactic-language-translator), the [R'lyehian Translator](/translator/rlyehian-translator) for Lovecraftian horror, or the [Cybertronian Translator](/translator/cybertronian-translator) for Transformers-style script.

## Alien Phrases for Worldbuilding

Decoded with the sample cipher above:

| English | Alien (sample) | Use case |
|---------|----------------|----------|
| Hello | ⌗⏊⌛⌛⌞ | First contact |
| Friend | ⌇⌡⌘⏊⌝⏛ | Diplomacy |
| Danger | ⏛⌀⌝⌖⏊⌡ | Warning signage |
| Peace | ⌟⏊⌀⏚⏊ | Treaty text |
| Home | ⌗⌞⌜⏊ | Ship's log |

## Frequently Asked Questions

### What is an alien language?
It is a constructed or ciphered communication system used in science fiction. Real conlangs such as Klingon and Na'vi have full grammars; cipher-based "alien" scripts simply substitute symbols for English letters.

### Which alien language is this based on?
The translator uses a consistent symbol-substitution cipher rather than a single fictional canon, so it works as a neutral "alien" look for any story, game, or design.

### Can I use it for sci-fi writing?
Absolutely. Writers use it for signage, ship names, and dialogue flavour. Because the cipher is reversible, you can paste the alien text back in to recover the original English.

### Is there a real alien language?
No verified alien language exists. All "alien" languages in use today are human-made conlangs or ciphers created for fiction.`,
  },

  'english-to-romaji-translator': {
    seoTitle: 'English to Romaji Translator | Japanese Romanization',
    seoDescription:
      'Convert English to Romaji instantly with accurate Japanese romanization. Free tool for pronunciation practice, anime names, and Japanese learners.',
    append: `## Hepburn vs. Kunrei-shiki vs. Nihon-shiki

There is no single "correct" romanization — Japan uses several systems, and picking the right one matters for learners and for anything that will be read aloud:

| Sound (kana) | Hepburn | Kunrei-shiki | Nihon-shiki |
|--------------|---------|--------------|-------------|
| し | shi | si | si |
| ち | chi | ti | ti |
| つ | tsu | tu | tu |
| ふ | fu | hu | hu |
| じ | ji | zi | zi |
| しゃ | sha | sya | sya |

**Hepburn** is the most readable for English speakers and is the standard for passports and place names. **Kunrei-shiki** is taught in Japanese schools for grammar logic. **Nihon-shiki** is the older, purely mechanical system. Working the other way? The [Romaji to English Translator](/translator/romaji-to-english-translator) and [Japanese Romaji Translator](/translator/japanese-romaji-translator) handle the reverse direction, and for names specifically see the [Person Name Translator](/translator/person-name-translator).

## Long Vowels, Small Tsu, and the Syllabic N

These three rules trip up almost every learner:

| Feature | Kana | Romaji options | Example |
|---------|------|----------------|---------|
| Long o | おう / おお | ō / ou / oo | 東京 → Tōkyō / Toukyou |
| Long u | うう | ū / uu | 空気 → kūki / kuuki |
| Small tsu (gemination) | っ | double the next consonant | 学校 → gakkō |
| Syllabic n | ん | n / n' | しんぶん → shinbun |

Use a macron (ō) for clean readability, or the "ou/oo" spelling when macrons are unavailable.

## Frequently Asked Questions

### What is Romaji?
Romaji is Japanese written with Latin letters. It is the bridge between English and Japanese script, used for pronunciation guides, signs, and keyboard input.

### Which romanization system should I use?
Use **Hepburn** for learners, travellers, and anything read aloud; use **Kunrei-shiki** if you are studying Japanese grammar in a Japanese school setting.

### How do you write は as "wa"?
When は is the topic particle it is pronounced "wa" but written は. Romaji reflects the pronunciation, so the particle appears as "wa".

### Is Romaji the same as English spelling?
No. Romaji follows Japanese sounds, not English spelling. "Ra" is a tapped sound between R and L, and every vowel is short and pure.`,
  },

  '100-times-translator': {
    seoTitle: 'Translate 100 Times | Recursive Multi-Layer Translation',
    seoDescription:
      'Translate any text 100 times in a row and watch it mutate. Free recursive translation tool — the original "Google Translate 100 times" generator.',
    append: `## "Translate 100 Times" vs. "100 Times English": Which Do You Need?

These two phrases look identical but mean opposite things, and mixing them up is why many visitors leave confused:

| What you want | What it means | Use this |
|---------------|---------------|----------|
| **Translate 100 times** | Send the same sentence through translation 100 times in a row and watch it mutate | This page's recursive mode |
| **100 Times English** | Blow up a normal sentence with absurd, apocalyptic exaggeration | The exaggeration mode on this page |

The recursive mode is the viral "translate a sentence 100 times and see what happens" game. The exaggeration mode turns "I'm hungry" into "I am experiencing a famine of cosmic proportions". Both live here.

For longer chains, continue with the [Google Translated 100 Times Translator](/translator/google-translated-100-times-translator), the [Google Translate 1000 Times Translator](/translator/google-translate-1000-times-translator), or the ultimate stress test, the [1 Million Times Translator](/translator/1-million-times-translator).

## Recursive Translation: What Actually Happens

Each pass translates your text into a target language and back, then feeds the result into the next pass. Small ambiguities compound, idioms collapse, and after a few dozen rounds the sentence often drifts into something surreal. That drift is the whole point — it is a live demonstration of how translation loss accumulates.

| Pass | Text |
|------|------|
| 0 (original) | The quick brown fox jumps over the lazy dog. |
| ~25 | A fast brown animal leaps above a sleepy canine. |
| ~50 | A quick brown beast hops over an idle dog. |
| ~100 | A swift brown creature vaults a lethargic hound. |

## Frequently Asked Questions

### What happens if you translate a sentence 100 times?
Meaning slowly erodes and re-forms. Common words survive; idioms, jokes, and nuance usually do not. The result is often funny precisely because it is *almost* right.

### Is "translate 100 times" the same as "100 Times English"?
No. "Translate 100 times" is recursive machine translation; "100 Times English" is deliberate exaggeration. This page supports both.

### Can I choose the languages?
Yes. You can set the pivot language, or let the tool cycle through several, to control how chaotic the drift becomes.

### Why does the text change so much?
Every translation round loses a little information and adds a little interpretation. Multiply that by 100 passes and the cumulative drift becomes dramatic.`,
  },

  'pig-latin-translator': {
    seoTitle: 'Pig Latin Translator | Free English to Pig Latin Converter',
    seoDescription:
      'Convert English to Pig Latin instantly with correct rules for consonants, vowels, and "ay" endings. Free online translator — paste text and go.',
    append: `## The Pig Latin Rules (Not Just Examples)

A cheat sheet of sample words is not enough — here are the actual algorithms, so you can convert any word yourself:

| Rule | Condition | Transformation | Example |
|------|-----------|----------------|---------|
| 1 | Word starts with a vowel | Add "-yay" (or "-way") | apple → apple-yay |
| 2 | Word starts with one consonant | Move it to the end, add "-ay" | pig → ig-pay |
| 3 | Word starts with a consonant cluster | Move the whole cluster, add "-ay" | school → ool-schay |
| 4 | Digraph sh / ch / th | Treat the pair as one consonant | think → ink-thay |
| 5 | Word already ends in a vowel | Add "-yay" for clarity | blue → blue-yay |
| 6 | Capitalised or proper noun | Preserve capitalisation | London → Onday-Lay |

The "-ay" vs "-ayay" ending varies by region and era; both are accepted. If you enjoy coded or stylised English, you might also like the [Overly Verbose Posh Translator](/translator/overly-verbose-posh-translator), the [Fancy English Translator](/translator/fancy-english-translator), or the [Gibberish Translator](/translator/gibberish-translator).

## Worked Examples

| English | Pig Latin | Rule used |
|---------|-----------|-----------|
| hello | ello-hay | 2 |
| friend | iend-fray | 3 |
| orange | orange-yay | 1 |
| question | estion-quay | 3 |
| rhythm | ythm-rhay | 3 (y as consonant) |

## Frequently Asked Questions

### How do you say "hello" in Pig Latin?
"Hello" becomes **ello-hay**: the initial "h" moves to the end and "-ay" is added.

### Is Pig Latin a real language?
No. It is a language game or argot used for fun and simple obfuscation, not a language with native speakers.

### What's the rule for words that start with vowels?
Add "-yay" (or "-way") to the end and leave the word otherwise unchanged — for example, "apple" becomes "apple-yay".

### How do you say your name in Pig Latin?
Apply the same rules to each name part: "Sarah" becomes "arah-say" and "David" becomes "avid-day". For names, keep the capital letter on the moved cluster.`,
  },

  'fancy-english-translator': {
    seoTitle: 'Fancy English Translator | Sophisticated & Elegant Words',
    seoDescription:
      'Elevate your writing instantly. Free Fancy English Translator converts plain text into eloquent, sophisticated vocabulary for emails, essays, and posts.',
    append: `## Plain English to Fancy English: A Conversion Table

Here is how everyday words become **sophisticated English** and **elegant English**:

| Plain | Fancy |
|-------|-------|
| get | obtain, procure |
| need | require |
| help | assist, facilitate |
| use | utilise, employ |
| buy | purchase |
| show | demonstrate, illustrate |
| tell | inform, advise |
| ask | enquire, request |
| start | commence, initiate |
| end | conclude, terminate |
| big | substantial, considerable |
| good | excellent, commendable |
| bad | unsatisfactory, detrimental |
| think | believe, opine |
| fix | rectify, remedy |
| make | create, produce |
| go | proceed, depart |
| say | state, remark |
| try | endeavour, attempt |
| a lot | considerably, a great deal |

Because **formal English converter** output is a matter of taste, compare the adjacent styles too: the [Overly Verbose Posh Translator](/translator/overly-verbose-posh-translator), the [Victorian English Translator](/translator/victorian-english-translator), and the [Royal English Translator](/translator/royal-english-translator).

## Fancy English for Real Contexts

| Context | Plain | Fancy |
|---------|-------|-------|
| Email | "Can you help me?" | "Would you be able to assist me?" |
| Essay | "I think it's bad." | "I contend that it is detrimental." |
| Post | "This is really good!" | "This is genuinely commendable!" |

## Frequently Asked Questions

### What is Fancy English?
Fancy English is a more elaborate, refined register of English that swaps everyday words for elevated synonyms and softer phrasing — the written equivalent of dressing up.

### Is Fancy English the same as formal English?
They overlap but are not identical. Formal English follows strict register rules for professional settings; fancy English is more about ornamental word choice and can be used playfully.

### How do I sound more elegant in English?
Favour precise verbs over "get/make/do", prefer one strong adjective to two weak ones, and soften requests with "would you", "might I", or "perhaps".

### Can I use it for emails?
Yes — but match the audience. Fancy phrasing elevates cover letters and formal notes; in a quick message to a colleague it can read as overkill.`,
  },

  'past-tense-translator': {
    seoTitle: 'Past Tense Translator | Convert Present to Past Verb Forms',
    seoDescription:
      'Convert present tense sentences into correct past tense instantly. Free tool for simple past, past continuous, and past perfect — with grammar rules.',
    append: `## Irregular Past Tense Verbs: The Complete Quick Table

Regular verbs simply take "-ed", but the verbs you use most are irregular. This is the reference you actually need when a **past tense converter** gives you a form you want to double-check:

| Base | Simple past | Past participle |
|------|-------------|-----------------|
| be | was / were | been |
| have | had | had |
| do | did | done |
| go | went | gone |
| say | said | said |
| get | got | gotten / got |
| make | made | made |
| know | knew | known |
| think | thought | thought |
| take | took | taken |
| see | saw | seen |
| come | came | come |
| give | gave | given |
| find | found | found |
| tell | told | told |
| become | became | become |
| leave | left | left |
| feel | felt | felt |
| bring | brought | brought |
| begin | began | begun |
| keep | kept | kept |
| hold | held | held |
| write | wrote | written |
| stand | stood | stood |
| hear | heard | heard |
| let | let | let |
| mean | meant | meant |
| set | set | set |
| meet | met | met |
| run | ran | run |
| pay | paid | paid |
| sit | sat | sat |
| speak | spoke | spoken |
| lie | lay | lain |
| lead | led | led |
| read | read | read |
| grow | grew | grown |
| lose | lost | lost |
| fall | fell | fallen |
| send | sent | sent |
| build | built | built |
| understand | understood | understood |
| draw | drew | drawn |
| break | broke | broken |
| spend | spent | spent |
| cut | cut | cut |
| rise | rose | risen |
| drive | drove | driven |
| buy | bought | bought |
| wear | wore | worn |
| choose | chose | chosen |
| eat | ate | eaten |
| drink | drank | drunk |
| sing | sang | sung |
| swim | swam | swum |
| fly | flew | flown |
| throw | threw | thrown |
| catch | caught | caught |
| teach | taught | taught |
| fight | fought | fought |
| sleep | slept | slept |
| win | won | won |
| forget | forgot | forgotten |
| freeze | froze | frozen |
| hide | hid | hidden |
| ride | rode | ridden |
| shake | shook | shaken |
| steal | stole | stolen |
| wake | woke | woken |

Working on older or stylised English? Pair this with the [Early Modern English Translator](/translator/modern-english-to-early-modern-english-translator), the [Archaic Translator](/translator/archaic-translator), or the [Abbreviation Translator](/translator/abbreviation-translator).

## Present to Past: Choosing the Right Form

| Present | Simple past | Past continuous | Past perfect |
|---------|-------------|-----------------|--------------|
| I walk to work. | I walked to work. | I was walking to work. | I had walked to work. |
| She eats lunch. | She ate lunch. | She was eating lunch. | She had eaten lunch. |
| They go home. | They went home. | They were going home. | They had gone home. |

## Frequently Asked Questions

### How do I change a sentence to past tense?
Identify the main verb, check whether it is regular or irregular, then apply the matching form: "-ed" for regular verbs, the simple-past column for irregular verbs, and "was/were + -ing" for ongoing past actions.

### What are irregular past tense verbs?
Verbs that do not form the past with "-ed" — for example go → went, eat → ate, and think → thought. There are roughly 200 in common English use.

### Is "I have went" correct?
No. After "have/has/had" you need the past participle: "I have **gone**", "I had **eaten**", "she has **written**".

### What's the difference between past simple and past perfect?
Past simple states that something happened in the past ("I ate"). Past perfect places one past event before another ("I had eaten before she arrived").`,
  },

  'the-standard-galactic-language-translator': {
    seoTitle: 'Standard Galactic Alphabet Translator | English to SGA',
    seoDescription:
      'Convert English to the Standard Galactic Alphabet (SGA) instantly — the Minecraft enchanting table cipher. Free translator with a full symbol chart.',
    append: `## The Full Standard Galactic Alphabet (A–Z)

This is the complete **Standard Galactic Alphabet translator** key — the same 26 symbols used by the Minecraft enchanting table:

| Letter | Symbol | Letter | Symbol | Letter | Symbol | Letter | Symbol |
|--------|--------|--------|--------|--------|--------|--------|--------|
| A | ⏃ | H | ⊑ | O | ⍜ | V | ⎐ |
| B | ⏚ | I | ⟟ | P | ⌿ | W | ⍙ |
| C | ☊ | J | ⟊ | Q | ⍾ | X | ⌖ |
| D | ⎅ | K | ☍ | R | ⍀ | Y | ⊬ |
| E | ⟒ | L | ⌰ | S | ⌇ | Z | ⋉ |
| F | ⎎ | M | ⋔ | T | ⏁ | | |
| G | ☌ | N | ⋏ | U | ⎍ | | |

Because SGA is a one-to-one substitution cipher, decoding works exactly in reverse: paste the glyphs back in and the English returns.

## Is SGA the Minecraft Enchanting Table Language?

Yes. Minecraft's enchanting table uses SGA for the floating glyphs that appear around the book, and the same alphabet shows up in some splash text. That is why the **Minecraft enchanting table translator** and the **galactic alphabet decoder** are the same tool. For the dedicated Minecraft variant, see the [Standard Galactic Alphabet MC Translator](/translator/standard-galactic-alphabet-mc-translator), and for the looser "alien talk" style try the [Galactic Talk Translator](/translator/galactic-talk-translator). If you are building commands for the game, the [Minecraft Bedrock Command Generator](/translator/minecraft-bedrock-command-generator) is the companion tool.

## Frequently Asked Questions

### What is the Standard Galactic Alphabet?
SGA is a substitution cipher created for the 1990s Commander Keen games, in which every English letter maps to one distinctive symbol. It later became famous as the Minecraft enchanting table script.

### Is SGA the Minecraft enchanting table language?
Yes — the enchanting table glyphs are SGA. Each symbol corresponds to a single English letter.

### Can I use SGA in Minecraft?
Yes. You can use it for signs, map art, book text, and enchantment-themed builds. It is decorative, though — the game does not read it as a command language.

### Is SGA a real alphabet?
It is a real *cipher*, not a natural language. It has a fixed letter-to-symbol mapping but no grammar, pronunciation, or native speakers of its own.`,
  },

  'modern-english-to-early-modern-english-translator': {
    seoTitle: 'Early Modern English Translator | Shakespearean English',
    seoDescription:
      'Transform modern English into Shakespearean Early Modern English instantly. Free tool for thee, thou, doth, and hath in writing, role-play, and study.',
    append: `## Thee, Thou, Thy, Thine: A Quick Grammar Table

Early Modern English is famous for its pronouns, and using them correctly is what separates a convincing line from a parody:

| Modern | Early Modern | Use |
|--------|--------------|-----|
| you (subject, singular) | thou | Informal singular subject |
| you (object, singular) | thee | Informal singular object |
| your (before a consonant) | thy | "thy hand" |
| your (before a vowel) | thine | "thine eyes" |
| you (formal / plural) | you / ye | Formal or plural |
| yours | thine | Possessive pronoun |
| do | dost / doth | "thou dost", "he doth" |
| have | hast / hath | "thou hast", "she hath" |
| will | wilt / will | "thou wilt" |
| are | art | "thou art" |
| -s verb ending | -eth | "he walketh" |

For verb-form work in modern English, pair this with the [Past Tense Translator](/translator/past-tense-translator); for older and more ornate registers, see the [Archaic Translator](/translator/archaic-translator) and the [Victorian English Translator](/translator/victorian-english-translator).

## Modern to Early Modern: Worked Examples

| Modern English | Early Modern English |
|----------------|----------------------|
| You are my friend. | Thou art my friend. |
| Do you love me? | Dost thou love me? |
| Your eyes are beautiful. | Thine eyes are beautiful. |
| He walks to the market. | He walketh to the market. |
| I have seen it. | I have seen it, verily. |

## Frequently Asked Questions

### What is Early Modern English?
It is the English of roughly 1450–1700 — the language of Shakespeare, the King James Bible, and the Renaissance. It sits between Middle English (Chaucer) and modern English.

### When do I use "thee" and "thou"?
"Thou" is the informal singular subject ("thou art"); "thee" is the object ("I love thee"). In Shakespeare's time the choice signalled familiarity, intimacy, or even insult when used downward.

### Is Early Modern English the same as Old English?
No. Old English (Beowulf) is essentially a different language. Early Modern English is close enough to modern English to be read with only a little practice.

### What does "doth" mean?
"Doth" is the third-person singular of "do" — equivalent to modern "does", as in "he doth protest too much".`,
  },

  'high-valyrian': {
    seoTitle: 'High Valyrian Translator | English to Valyrian (GoT)',
    seoDescription:
      'Translate English to High Valyrian instantly for Game of Thrones and House of the Dragon. Free Valyrian translator with the authentic Peterson lexicon.',
    append: `## High Valyrian Essentials: Pronouns, Verbs, and Phrases

High Valyrian is not a cipher — it is a full conlang with cases, four genders, and verb conjugation. These are the building blocks you will meet most often:

| English | High Valyrian | Notes |
|---------|---------------|-------|
| I | nyke | First person singular |
| you | ao | Second person |
| he / she / it | ziry | Gender-neutral third person |
| we | īlon | First person plural |
| they | pōnta | Third person plural |
| I am | iksan | Irregular verb |
| yes / no | kessa / daor | Basic answers |
| fire | perzys | As in "perzys ānogār" |
| blood | ānogar | Blood-magic root |
| dragon | zaldrīzes | As in "Zaldrīzes buzdari iksos daor" |
| king | dārys | "Dārilaros" = prince |
| love | jorrāelagon | "Avy jorrāelan" = I love you |

Exploring other invented languages? Compare with the [Sindarin Elvish Translator](/translator/sindarin-elvish-translator), the [Khuzdul Translator](/translator/khuzdul-translator), or the [Draconic Translator](/translator/draconic-translator).

## Famous High Valyrian Phrases

| High Valyrian | English |
|---------------|---------|
| Valar morghulis | All men must die |
| Valar dohaeris | All men must serve |
| Dracarys | Dragonfire |
| Rytsas | Hello |
| Geros ilas | Goodbye |
| Kirimvose | Thank you |

## Frequently Asked Questions

### Is High Valyrian a real language?
It is a constructed language (conlang) created by linguist David J. Peterson for *Game of Thrones*, based on the few Valyrian words in George R. R. Martin's books. It is fully documented but has no native speakers.

### What's the difference between High Valyrian and Low Valyrian?
High Valyrian is the old, formal, literary tongue of the Freehold. Low Valyrian (such as Astapori and Meereenese) are its descendant dialects, simplified in grammar and mixed with local words.

### Can I learn High Valyrian?
Yes. Peterson published a full grammar, and Duolingo once offered a High Valyrian course. Start with the case system and the verb conjugations — they carry most of the meaning.

### How do you say "I love you" in High Valyrian?
"Avy jorrāelan" — literally "you I love", with the verb agreeing with the object rather than the subject.`,
  },

  'hiligaynon-ilonggo-translator': {
    seoTitle: 'Hiligaynon Ilonggo Translator | English to Kinaray-a Free',
    seoDescription:
      'Translate English to Hiligaynon (Ilonggo) instantly. Free Visayan translator with authentic Western Visayas expressions, everyday phrases, and idioms.',
    append: `## Hiligaynon (Ilonggo) Phrase Reference

Hiligaynon is a Visayan language of the Western Visayas, and it is polite to soften requests and to use the respectful particle **po** with elders:

| English | Hiligaynon (Ilonggo) | Notes |
|---------|----------------------|-------|
| Good morning | Maayong aga | Time-specific greeting |
| Good noon | Maayong ugto | Midday |
| Good afternoon | Maayong hapon | Afternoon |
| Good evening | Maayong gab-i | Evening |
| How are you? | Kumusta ka? | From Spanish "¿cómo está?" |
| I'm fine | Maayo man | Standard reply |
| Thank you | Salamat | Add "gid" for emphasis |
| You're welcome | Wala sing anuman | Literally "nothing at all" |
| Yes / No | Huo / Indi | Basic answers |
| Please | Palihug | Polite request |
| I don't know | Indi ko kabalo | Common phrase |
| Where is...? | Diin ang...? | Asking directions |
| How much? | Pila? | Shopping |
| Delicious | Namit | Food praise |

Comparing Visayan and Philippine languages? See the [Bicol to Tagalog Translator](/translator/bicol-to-tagalog-translator), the [Tagalog to Bicol Translator](/translator/tagalog-bicol-translator), and the [Bisaya Translator](/translator/bisaya-translator).

## Hiligaynon vs. Tagalog vs. Cebuano

| English | Hiligaynon | Tagalog | Cebuano (Bisaya) |
|---------|-----------|---------|------------------|
| Thank you | Salamat | Salamat | Salamat |
| How are you? | Kumusta ka? | Kumusta ka? | Kumusta ka? |
| I'm fine | Maayo man | Mabuti naman | Maayo man |
| Yes | Huo | Oo | Oo |
| No | Indi | Hindi | Dili |
| Where? | Diin? | Saan? | Asa? |

## Frequently Asked Questions

### Is Hiligaynon the same as Ilonggo?
Yes, in everyday use. "Ilonggo" refers to the people and culture of Iloilo, and "Hiligaynon" is the name of the language they speak. Most speakers treat the two terms as interchangeable.

### Where is Hiligaynon spoken?
Mainly in Iloilo, Negros Occidental, and Guimaras in the Western Visayas, as well as in parts of Mindanao where Ilonggo communities settled.

### Is Hiligaynon the same as Cebuano?
No. Both are Visayan languages, but Cebuano (Bisaya) and Hiligaynon are distinct and not mutually intelligible, though they share many words.

### Is Hiligaynon the same as Kinaray-a?
No. Kinaray-a is a separate Western Visayas language spoken mainly in Antique. It is closely related to Hiligaynon, and many speakers understand both.`,
  },
};

const KEY_ORDER = [
  'id',
  'name',
  'seoTitle',
  'shortDescription',
  'seoDescription',
  'description',
  'promptTemplate',
  'category',
  'createdAt',
  'updatedAt',
  'metadata',
];

function reorder(obj) {
  const out = {};
  for (const key of KEY_ORDER) {
    if (key in obj) out[key] = obj[key];
  }
  for (const key of Object.keys(obj)) {
    if (!(key in out)) out[key] = obj[key];
  }
  return out;
}

let changed = 0;
const problems = [];

for (const [slug, cfg] of Object.entries(PAGES)) {
  const file = path.join(DATA_DIR, slug, 'en.json');
  if (!fs.existsSync(file)) {
    problems.push(`missing file: ${slug}`);
    continue;
  }
  const before = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(before);
  let touched = false;

  if (cfg.seoTitle && data.seoTitle !== cfg.seoTitle) {
    data.seoTitle = cfg.seoTitle;
    touched = true;
  }
  if (cfg.seoDescription && data.seoDescription !== cfg.seoDescription) {
    data.seoDescription = cfg.seoDescription;
    touched = true;
  }
  if (cfg.append && !/## Frequently Asked Questions/.test(data.description || '')) {
    data.description = `${(data.description || '').replace(/\s+$/, '')}\n\n${cfg.append.trim()}\n`;
    touched = true;
  }

  if (touched) {
    fs.writeFileSync(file, JSON.stringify(reorder(data), null, 2), 'utf8');
    changed += 1;
    console.log(`updated  ${slug}`);
  } else {
    console.log(`nochange ${slug}`);
  }
}

console.log(`\ndone: ${changed} file(s) changed, ${problems.length} problem(s)`);
if (problems.length) {
  for (const p of problems) console.error(` - ${p}`);
  process.exitCode = 1;
}
