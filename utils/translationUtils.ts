import { TranslationResult } from '../types';

export const performCustomTranslation = async (
  text: string,
  rules: string,
  onStream: (chunk: string) => void
): Promise<TranslationResult> => {
  if (!text.trim()) {
    return { original: text, translated: '' };
  }
  try {
    const res = await fetch('/api/translate/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, rules }),
    });

    if (!res.ok || !res.body) {
      const msg = await res.text().catch(() => '');
      return { original: text, translated: `Translation failed: ${msg || res.statusText}` };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let translatedText = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) {
        translatedText += chunk;
        onStream(chunk);
      }
    }

    return { original: text, translated: translatedText };
  } catch (error) {
    console.error('Translation error:', error);
    return { original: text, translated: 'Translation failed. Please try again later.' };
  }
};

export const performTranslation = async (
  text: string,
  translatorId: string,
  onStream: (chunk: string) => void
): Promise<TranslationResult> => {
  if (!text.trim()) {
    return { original: text, translated: '' };
  }
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, translatorId }),
    });

    if (!res.ok || !res.body) {
      const msg = await res.text().catch(() => '');
      return { original: text, translated: `Translation failed: ${msg || res.statusText}` };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let translatedText = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      if (chunk) {
        translatedText += chunk;
        onStream(chunk);
      }
    }

    return { original: text, translated: translatedText };
  } catch (error) {
    console.error('Translation error:', error);
    return { original: text, translated: 'Translation failed. Please try again later.' };
  }
};
