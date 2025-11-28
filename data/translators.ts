import { Translator, TranslatorSettings } from '../types';
import translatorSettingsData from './translators-setting.json';

// Parse the JSON data
const translatorSettings: TranslatorSettings = translatorSettingsData as TranslatorSettings;

// Extract translators from settings (excluding Hyper Translator temporarily)
export const featuredTranslators: Translator[] = translatorSettings.translators.filter(
  (t) => t.id !== 'hyper-translator'
);

export const getAllTranslators = (): Translator[] => {
  return featuredTranslators;
};

export const getTranslatorById = (id: string): Translator | undefined => {
  return featuredTranslators.find(translator => translator.id === id);
};

// Get prompt template for a translator
export const getPromptTemplate = (id: string): string | undefined => {
  const translator = getTranslatorById(id);
  return translator?.promptTemplate;
};
