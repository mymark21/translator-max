export interface Translator {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  imageSrc: string;
  promptTemplate?: string;
}

export interface TranslationResult {
  original: string;
  translated: string;
}

export interface TranslatorSettings {
  translators: Translator[];
}
