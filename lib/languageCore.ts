import languagesData from '../data/languages.json';
import { getLanguageSlug, type Language } from '../utils/languageUtils';

export interface LanguageCore {
  code: string;
  name: string;
  nativeName: string;
  aliases: string[];
  bcp47: string;
  rtl?: boolean;
  samplePhrase: string;
}

export const LANGUAGE_CORE_LIST: LanguageCore[] = [
  {
    "code": "en",
    "name": "English",
    "nativeName": "English",
    "aliases": [
      "eng",
      "us english",
      "uk english",
      "american",
      "british"
    ],
    "bcp47": "en-US",
    "samplePhrase": "Could you share the updated project timeline before Friday afternoon?"
  },
  {
    "code": "zh",
    "name": "Chinese (Simplified)",
    "nativeName": "简体中文",
    "aliases": [
      "chinese",
      "mandarin",
      "putonghua",
      "zh-cn",
      "cn",
      "中文",
      "普通话",
      "简体"
    ],
    "bcp47": "zh-CN",
    "samplePhrase": "请帮我把这份产品说明翻译成自然、专业且适合商务沟通的表达。"
  },
  {
    "code": "zh-TW",
    "name": "Chinese (Traditional)",
    "nativeName": "繁體中文",
    "aliases": [
      "traditional chinese",
      "taiwanese mandarin",
      "cantonese written",
      "hk",
      "tw",
      "繁體",
      "正體中文"
    ],
    "bcp47": "zh-TW",
    "samplePhrase": "這份簡報需要潤飾成更道地、流暢且符合商務禮儀的語氣。"
  },
  {
    "code": "es",
    "name": "Spanish",
    "nativeName": "Español",
    "aliases": [
      "castilian",
      "castellano",
      "latam",
      "espanol",
      "esp"
    ],
    "bcp47": "es-ES",
    "samplePhrase": "¿Podrías enviarme el resumen actualizado de la reunión antes de mañana?"
  },
  {
    "code": "fr",
    "name": "French",
    "nativeName": "Français",
    "aliases": [
      "francais",
      "fra",
      "fre"
    ],
    "bcp47": "fr-FR",
    "samplePhrase": "Merci de bien vouloir confirmer votre disponibilité pour notre point hebdomadaire."
  },
  {
    "code": "de",
    "name": "German",
    "nativeName": "Deutsch",
    "aliases": [
      "deutsch",
      "ger",
      "deu"
    ],
    "bcp47": "de-DE",
    "samplePhrase": "Könnten Sie mir bitte die aktualisierte Fassung des Vertrags bis morgen zusenden?"
  },
  {
    "code": "it",
    "name": "Italian",
    "nativeName": "Italiano",
    "aliases": [
      "italiano",
      "ita"
    ],
    "bcp47": "it-IT",
    "samplePhrase": "Potrebbe confermare l’orario dell’incontro di domani mattina?"
  },
  {
    "code": "pt",
    "name": "Portuguese",
    "nativeName": "Português",
    "aliases": [
      "portugues",
      "brazilian portuguese",
      "pt-br",
      "pt-pt",
      "por"
    ],
    "bcp47": "pt-BR",
    "samplePhrase": "Você poderia revisar este documento e enviar seus comentários ainda hoje?"
  },
  {
    "code": "ru",
    "name": "Russian",
    "nativeName": "Русский",
    "aliases": [
      "russkiy",
      "rus",
      "cyrillic"
    ],
    "bcp47": "ru-RU",
    "samplePhrase": "Пожалуйста, уточните сроки запуска проекта и отправьте финальный отчёт."
  },
  {
    "code": "ja",
    "name": "Japanese",
    "nativeName": "日本語",
    "aliases": [
      "nihongo",
      "jpn",
      "jp",
      "にほんご"
    ],
    "bcp47": "ja-JP",
    "samplePhrase": "明日の打ち合わせの資料をご確認のうえ、ご意見をお聞かせください。"
  },
  {
    "code": "ko",
    "name": "Korean",
    "nativeName": "한국어",
    "aliases": [
      "hangul",
      "hangeul",
      "kor",
      "kr",
      "한국말"
    ],
    "bcp47": "ko-KR",
    "samplePhrase": "내일 회의 전에 수정된 제안서를 확인해 주실 수 있나요?"
  },
  {
    "code": "ar",
    "name": "Arabic",
    "nativeName": "العربية",
    "aliases": [
      "al-arabiyya",
      "msa",
      "ara",
      "عربي"
    ],
    "bcp47": "ar-SA",
    "rtl": true,
    "samplePhrase": "يرجى مراجعة التقرير المرفق وإرسال ملاحظاتك قبل نهاية اليوم."
  },
  {
    "code": "hi",
    "name": "Hindi",
    "nativeName": "हिन्दी",
    "aliases": [
      "hin",
      "devanagari",
      "hindustani"
    ],
    "bcp47": "hi-IN",
    "samplePhrase": "कृपया इस दस्तावेज़ की समीक्षा करें और अपनी प्रतिक्रिया साझा करें।"
  },
  {
    "code": "th",
    "name": "Thai",
    "nativeName": "ไทย",
    "aliases": [
      "thai language",
      "tha",
      "ภาษาไทย"
    ],
    "bcp47": "th-TH",
    "samplePhrase": "กรุณาตรวจสอบรายละเอียดในเอกสารและแจ้งให้เราทราบภายในวันศุกร์"
  },
  {
    "code": "vi",
    "name": "Vietnamese",
    "nativeName": "Tiếng Việt",
    "aliases": [
      "viet",
      "vie",
      "tieng viet"
    ],
    "bcp47": "vi-VN",
    "samplePhrase": "Vui lòng xem lại bản thảo này và gửi phản hồi cho tôi trong hôm nay nhé."
  },
  {
    "code": "id",
    "name": "Indonesian",
    "nativeName": "Bahasa Indonesia",
    "aliases": [
      "bahasa",
      "indo",
      "ind"
    ],
    "bcp47": "id-ID",
    "samplePhrase": "Mohon periksa kembali jadwal peluncuran dan beri tahu kami jika ada perubahan."
  },
  {
    "code": "ms",
    "name": "Malay",
    "nativeName": "Bahasa Melayu",
    "aliases": [
      "melayu",
      "malaysian",
      "msa"
    ],
    "bcp47": "ms-MY",
    "samplePhrase": "Sila semak dokumen ini dan maklumkan kepada kami sekiranya ada pindaan."
  },
  {
    "code": "tl",
    "name": "Filipino",
    "nativeName": "Filipino / Tagalog",
    "aliases": [
      "tagalog",
      "tgl",
      "fil",
      "pilipino"
    ],
    "bcp47": "fil-PH",
    "samplePhrase": "Pakisuri po ang bagong ulat at ipagbigay-alam sa amin ang inyong komento."
  },
  {
    "code": "nl",
    "name": "Dutch",
    "nativeName": "Nederlands",
    "aliases": [
      "nederlands",
      "flemish",
      "vlaams",
      "nld"
    ],
    "bcp47": "nl-NL",
    "samplePhrase": "Kun je de bijgewerkte planning nog voor het einde van de middag delen?"
  },
  {
    "code": "sv",
    "name": "Swedish",
    "nativeName": "Svenska",
    "aliases": [
      "svenska",
      "swe"
    ],
    "bcp47": "sv-SE",
    "samplePhrase": "Kan du skicka den uppdaterade sammanfattningen före klockan tre?"
  },
  {
    "code": "no",
    "name": "Norwegian",
    "nativeName": "Norsk",
    "aliases": [
      "norsk",
      "bokmal",
      "nynorsk",
      "nor"
    ],
    "bcp47": "nb-NO",
    "samplePhrase": "Kan du gå gjennom utkastet og gi oss tilbakemelding i løpet av dagen?"
  },
  {
    "code": "da",
    "name": "Danish",
    "nativeName": "Dansk",
    "aliases": [
      "dansk",
      "dan"
    ],
    "bcp47": "da-DK",
    "samplePhrase": "Vil du sende den endelige version af præsentationen inden frokost?"
  },
  {
    "code": "fi",
    "name": "Finnish",
    "nativeName": "Suomi",
    "aliases": [
      "suomi",
      "fin"
    ],
    "bcp47": "fi-FI",
    "samplePhrase": "Voisitko tarkistaa tämän tekstin ja kertoa, kuulostaako se luontevalta?"
  },
  {
    "code": "pl",
    "name": "Polish",
    "nativeName": "Polski",
    "aliases": [
      "polski",
      "pol"
    ],
    "bcp47": "pl-PL",
    "samplePhrase": "Czy mógłbyś przejrzeć ten dokument i przesłać uwagi do końca dnia?"
  },
  {
    "code": "cs",
    "name": "Czech",
    "nativeName": "Čeština",
    "aliases": [
      "cestina",
      "cesky",
      "ces"
    ],
    "bcp47": "cs-CZ",
    "samplePhrase": "Můžete prosím zkontrolovat přiložený návrh a potvrdit termín schůzky?"
  },
  {
    "code": "sk",
    "name": "Slovak",
    "nativeName": "Slovenčina",
    "aliases": [
      "slovencina",
      "slk"
    ],
    "bcp47": "sk-SK",
    "samplePhrase": "Mohli by ste prosím skontrolovať túto správu pred jej odoslaním?"
  },
  {
    "code": "hu",
    "name": "Hungarian",
    "nativeName": "Magyar",
    "aliases": [
      "magyar",
      "hun"
    ],
    "bcp47": "hu-HU",
    "samplePhrase": "Át tudnád nézni a csatolt anyagot még a mai megbeszélés előtt?"
  },
  {
    "code": "ro",
    "name": "Romanian",
    "nativeName": "Română",
    "aliases": [
      "romana",
      "ron",
      "rum"
    ],
    "bcp47": "ro-RO",
    "samplePhrase": "Ați putea verifica acest text și să ne confirmați dacă totul este clar?"
  },
  {
    "code": "bg",
    "name": "Bulgarian",
    "nativeName": "Български",
    "aliases": [
      "balgarski",
      "bul"
    ],
    "bcp47": "bg-BG",
    "samplePhrase": "Бихте ли прегледали документа и ни изпратили вашите бележки днес?"
  },
  {
    "code": "hr",
    "name": "Croatian",
    "nativeName": "Hrvatski",
    "aliases": [
      "hrvatski",
      "hrv"
    ],
    "bcp47": "hr-HR",
    "samplePhrase": "Možete li pregledati priloženi prijedlog i javiti nam svoje mišljenje?"
  },
  {
    "code": "sr",
    "name": "Serbian",
    "nativeName": "Српски",
    "aliases": [
      "srpski",
      "srp"
    ],
    "bcp47": "sr-RS",
    "samplePhrase": "Можете ли да прегледате овај текст и пошаљете повратне информације?"
  },
  {
    "code": "sl",
    "name": "Slovenian",
    "nativeName": "Slovenščina",
    "aliases": [
      "slovenscina",
      "slovene",
      "slv"
    ],
    "bcp47": "sl-SI",
    "samplePhrase": "Ali lahko preverite ta osnutek in nam sporočite svoje predloge?"
  },
  {
    "code": "et",
    "name": "Estonian",
    "nativeName": "Eesti",
    "aliases": [
      "eesti keel",
      "est"
    ],
    "bcp47": "et-EE",
    "samplePhrase": "Kas saaksite selle teksti üle vaadata ja kinnitada, kas kõik sobib?"
  },
  {
    "code": "lv",
    "name": "Latvian",
    "nativeName": "Latviešu",
    "aliases": [
      "latviesu",
      "lav"
    ],
    "bcp47": "lv-LV",
    "samplePhrase": "Vai jūs varētu pārskatīt šo ziņojumu un sniegt atsauksmes šodien?"
  },
  {
    "code": "lt",
    "name": "Lithuanian",
    "nativeName": "Lietuvių",
    "aliases": [
      "lietuviu",
      "lit"
    ],
    "bcp47": "lt-LT",
    "samplePhrase": "Ar galėtumėte peržiūrėti šį dokumentą ir pasidalinti savo pastabomis?"
  },
  {
    "code": "el",
    "name": "Greek",
    "nativeName": "Ελληνικά",
    "aliases": [
      "ellinika",
      "gre",
      "ell"
    ],
    "bcp47": "el-GR",
    "samplePhrase": "Θα μπορούσατε να ελέγξετε το συνημμένο αρχείο πριν από αύριο;"
  },
  {
    "code": "tr",
    "name": "Turkish",
    "nativeName": "Türkçe",
    "aliases": [
      "turkce",
      "tur"
    ],
    "bcp47": "tr-TR",
    "samplePhrase": "Lütfen ekteki dosyayı inceleyip görüşlerinizi gün içinde bizimle paylaşın."
  },
  {
    "code": "he",
    "name": "Hebrew",
    "nativeName": "עברית",
    "aliases": [
      "ivrit",
      "heb",
      "iw"
    ],
    "bcp47": "he-IL",
    "rtl": true,
    "samplePhrase": "האם תוכל לעבור על המסמך המצורף ולשלוח הערות עד סוף היום?"
  },
  {
    "code": "fa",
    "name": "Persian",
    "nativeName": "فارسی",
    "aliases": [
      "farsi",
      "dari",
      "tajik",
      "per",
      "fas"
    ],
    "bcp47": "fa-IR",
    "rtl": true,
    "samplePhrase": "لطفاً متن زیر را بررسی کرده و نظر خود را تا پایان امروز ارسال کنید."
  },
  {
    "code": "ur",
    "name": "Urdu",
    "nativeName": "اردو",
    "aliases": [
      "urd",
      "nastaliq"
    ],
    "bcp47": "ur-PK",
    "rtl": true,
    "samplePhrase": "براہ کرم اس دستاویز کا جائزہ لیں اور اپنی رائے سے آگاہ کریں۔"
  },
  {
    "code": "bn",
    "name": "Bengali",
    "nativeName": "বাংলা",
    "aliases": [
      "bangla",
      "ben"
    ],
    "bcp47": "bn-BD",
    "samplePhrase": "অনুগ্রহ করে এই নথিটি পর্যালোচনা করে আজকের মধ্যে আপনার মতামত জানান।"
  },
  {
    "code": "ta",
    "name": "Tamil",
    "nativeName": "தமிழ்",
    "aliases": [
      "tam",
      "thamizh"
    ],
    "bcp47": "ta-IN",
    "samplePhrase": "தயவுசெய்து இந்த ஆவணத்தைச் சரிபார்த்து உங்கள் கருத்தைப் பகிரவும்."
  },
  {
    "code": "te",
    "name": "Telugu",
    "nativeName": "తెలుగు",
    "aliases": [
      "tel"
    ],
    "bcp47": "te-IN",
    "samplePhrase": "దయచేసి ఈ పత్రాన్ని పరిశీలించి మీ అభిప్రాయాన్ని తెలియజేయండి."
  },
  {
    "code": "ml",
    "name": "Malayalam",
    "nativeName": "മലയാളം",
    "aliases": [
      "mal"
    ],
    "bcp47": "ml-IN",
    "samplePhrase": "ദയവായി ഈ രേഖ പരിശോധിച്ച് നിങ്ങളുടെ അഭിപ്രായം അറിയിക്കുക."
  },
  {
    "code": "kn",
    "name": "Kannada",
    "nativeName": "ಕನ್ನಡ",
    "aliases": [
      "kan"
    ],
    "bcp47": "kn-IN",
    "samplePhrase": "ದಯವಿಟ್ಟು ಈ ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ನಿಮ್ಮ ಅಭಿಪ್ರಾಯವನ್ನು ತಿಳಿಸಿ."
  },
  {
    "code": "gu",
    "name": "Gujarati",
    "nativeName": "ગુજરાતી",
    "aliases": [
      "guj"
    ],
    "bcp47": "gu-IN",
    "samplePhrase": "કૃપા કરીને આ દસ્તાવેજની સમીક્ષા કરો અને તમારો પ્રતિભાવ મોકલો."
  },
  {
    "code": "mr",
    "name": "Marathi",
    "nativeName": "मराठी",
    "aliases": [
      "mar"
    ],
    "bcp47": "mr-IN",
    "samplePhrase": "कृपया हा दस्तऐवज तपासून तुमचा अभिप्राय आज कळवा."
  },
  {
    "code": "pa",
    "name": "Punjabi",
    "nativeName": "ਪੰਜਾਬੀ",
    "aliases": [
      "panjabi",
      "gurmukhi",
      "shahmukhi",
      "pan"
    ],
    "bcp47": "pa-IN",
    "samplePhrase": "ਕਿਰਪਾ ਕਰਕੇ ਇਸ ਦਸਤਾਵੇਜ਼ ਦੀ ਜਾਂਚ ਕਰੋ ਅਤੇ ਆਪਣੀ ਰਾਏ ਸਾਂਝੀ ਕਰੋ।"
  },
  {
    "code": "ne",
    "name": "Nepali",
    "nativeName": "नेपाली",
    "aliases": [
      "nep",
      "khas kura"
    ],
    "bcp47": "ne-NP",
    "samplePhrase": "कृपया यो कागजात जाँच गरी आजै आफ्नो प्रतिक्रिया पठाउनुहोस्।"
  },
  {
    "code": "si",
    "name": "Sinhala",
    "nativeName": "සිංහල",
    "aliases": [
      "sinhalese",
      "sin"
    ],
    "bcp47": "si-LK",
    "samplePhrase": "කරුණාකර මෙම ලේඛනය පරීක්ෂා කර ඔබගේ අදහස් අදම එවන්න."
  },
  {
    "code": "my",
    "name": "Myanmar (Burmese)",
    "nativeName": "မြန်မာဘာသာ",
    "aliases": [
      "burmese",
      "myanmar",
      "mya",
      "bur"
    ],
    "bcp47": "my-MM",
    "samplePhrase": "ကျေးဇူးပြု၍ ဤစာရွက်စာတမ်းကို စစ်ဆေးပြီး သင့်အမြင်ကို ပြန်ကြားပေးပါ။"
  },
  {
    "code": "km",
    "name": "Khmer",
    "nativeName": "ភាសាខ្មែរ",
    "aliases": [
      "cambodian",
      "khm"
    ],
    "bcp47": "km-KH",
    "samplePhrase": "សូមពិនិត្យឯកសារនេះ ហើយផ្ញើមតិយោបល់របស់អ្នកមកយើងខ្ញុំវិញផង។"
  },
  {
    "code": "lo",
    "name": "Lao",
    "nativeName": "ລາວ",
    "aliases": [
      "laotian",
      "lao"
    ],
    "bcp47": "lo-LA",
    "samplePhrase": "ກະລຸນາກວດເບິ່ງເອກະສານນີ້ ແລ້ວສົ່ງຄຳເຫັນກັບມາໃຫ້ພວກເຮົາແດ່."
  },
  {
    "code": "ka",
    "name": "Georgian",
    "nativeName": "ქართული",
    "aliases": [
      "kartuli",
      "geo",
      "kat"
    ],
    "bcp47": "ka-GE",
    "samplePhrase": "გთხოვთ, გადახედოთ თანდართულ დოკუმენტს და გაგვიზიაროთ თქვენი აზრი."
  },
  {
    "code": "am",
    "name": "Amharic",
    "nativeName": "አማርኛ",
    "aliases": [
      "amh",
      "ethiopian",
      "geez"
    ],
    "bcp47": "am-ET",
    "samplePhrase": "እባክዎን የተያያዘውን ሰነድ ይገምግሙና አስተያየትዎን ያጋሩን።"
  },
  {
    "code": "sw",
    "name": "Swahili",
    "nativeName": "Kiswahili",
    "aliases": [
      "kiswahili",
      "swa"
    ],
    "bcp47": "sw-KE",
    "samplePhrase": "Tafadhali kagua hati hii na utujulishe maoni yako kabla ya jioni."
  },
  {
    "code": "zu",
    "name": "Zulu",
    "nativeName": "isiZulu",
    "aliases": [
      "isizulu",
      "zul"
    ],
    "bcp47": "zu-ZA",
    "samplePhrase": "Sicela ubuyekeze lo mbhalo bese usithumelela imibono yakho namuhla."
  },
  {
    "code": "af",
    "name": "Afrikaans",
    "nativeName": "Afrikaans",
    "aliases": [
      "afr"
    ],
    "bcp47": "af-ZA",
    "samplePhrase": "Kan jy asseblief hierdie konsep hersien en vandag vir ons terugvoer gee?"
  },
  {
    "code": "is",
    "name": "Icelandic",
    "nativeName": "Íslenska",
    "aliases": [
      "islenska",
      "ice",
      "isl"
    ],
    "bcp47": "is-IS",
    "samplePhrase": "Gætirðu farið yfir þetta skjal og sent okkur athugasemdir fyrir lok dags?"
  },
  {
    "code": "mt",
    "name": "Maltese",
    "nativeName": "Malti",
    "aliases": [
      "malti",
      "mlt"
    ],
    "bcp47": "mt-MT",
    "samplePhrase": "Tista’ jekk jogħġbok tirrevedi dan id-dokument u tibgħatilna l-kummenti tiegħek?"
  },
  {
    "code": "cy",
    "name": "Welsh",
    "nativeName": "Cymraeg",
    "aliases": [
      "cymraeg",
      "wel",
      "cym"
    ],
    "bcp47": "cy-GB",
    "samplePhrase": "A allech chi adolygu’r ddogfen hon ac anfon eich sylwadau atom heddiw?"
  },
  {
    "code": "ga",
    "name": "Irish",
    "nativeName": "Gaeilge",
    "aliases": [
      "gaeilge",
      "irish gaelic",
      "gle"
    ],
    "bcp47": "ga-IE",
    "samplePhrase": "An bhféadfá an doiciméad seo a athbhreithniú agus do chuid tuairimí a sheoladh?"
  },
  {
    "code": "eu",
    "name": "Basque",
    "nativeName": "Euskara",
    "aliases": [
      "euskara",
      "baq",
      "eus"
    ],
    "bcp47": "eu-ES",
    "samplePhrase": "Mesedez, berrikusi al dezakezu dokumentu hau eta zure iruzkinak bidali?"
  },
  {
    "code": "ca",
    "name": "Catalan",
    "nativeName": "Català",
    "aliases": [
      "catala",
      "valencian",
      "cat"
    ],
    "bcp47": "ca-ES",
    "samplePhrase": "Podries revisar aquest document i confirmar-nos si la redacció és adequada?"
  },
  {
    "code": "gl",
    "name": "Galician",
    "nativeName": "Galego",
    "aliases": [
      "galego",
      "glg"
    ],
    "bcp47": "gl-ES",
    "samplePhrase": "Poderías revisar este texto e enviarnos os teus comentarios antes da tarde?"
  }
];

const BY_CODE = new Map<string, LanguageCore>();
const BY_NAME = new Map<string, LanguageCore>();
const BY_SLUG = new Map<string, LanguageCore>();

for (const core of LANGUAGE_CORE_LIST) {
  BY_CODE.set(core.code.toLowerCase(), core);
  BY_NAME.set(core.name.toLowerCase(), core);
  BY_SLUG.set(getLanguageSlug(core.name), core);
}

export function getLanguageCore(codeOrName: string): LanguageCore {
  const key = (codeOrName || '').trim().toLowerCase();
  const direct = BY_CODE.get(key) || BY_NAME.get(key) || BY_SLUG.get(key);
  if (direct) return direct;

  const byAlias = LANGUAGE_CORE_LIST.find((m) =>
    m.aliases.some((a) => a.toLowerCase() === key)
  );
  if (byAlias) return byAlias;

  return {
    code: key || 'en',
    name: codeOrName || 'Unknown Language',
    nativeName: codeOrName || 'Unknown',
    aliases: [],
    bcp47: 'en-US',
    samplePhrase: 'Hello! Could you help review this message before we send it?',
  };
}

export function isRtlLanguage(codeOrName: string): boolean {
  if (!codeOrName || codeOrName === 'auto') return false;
  return Boolean(getLanguageCore(codeOrName).rtl);
}

export function searchLanguages(query: string): Language[] {
  const q = query.trim().toLowerCase();
  const baseList = languagesData.languages;
  if (!q) return baseList;

  const scored: Array<{ lang: Language; score: number }> = [];

  for (const lang of baseList) {
    const core = getLanguageCore(lang.code);
    const name = lang.name.toLowerCase();
    const code = lang.code.toLowerCase();
    const native = core.nativeName.toLowerCase();
    const slug = getLanguageSlug(lang.name);

    let score = 0;
    if (name === q || code === q || native === q || slug === q) {
      score = 100;
    } else if (core.aliases.some((a) => a.toLowerCase() === q)) {
      score = 90;
    } else if (name.startsWith(q) || native.startsWith(q) || code.startsWith(q)) {
      score = 75;
    } else if (core.aliases.some((a) => a.toLowerCase().startsWith(q))) {
      score = 65;
    } else if (
      name.includes(q) ||
      native.includes(q) ||
      code.includes(q) ||
      core.aliases.some((a) => a.toLowerCase().includes(q))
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
