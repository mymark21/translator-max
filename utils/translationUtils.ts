import OpenAI from 'openai';
import { TranslationResult } from '../types';
import { getPromptTemplate } from '../data/translators';

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY,
  baseURL: process.env.NEXT_PUBLIC_AI_API_URL || 'https://api.deepseek.com/v1',
  dangerouslyAllowBrowser: true, // 允许在浏览器环境中使用
});

export const performTranslation = async (
  text: string,
  translatorId: string,
  onStream: (chunk: string) => void
): Promise<TranslationResult> => {
  if (!text.trim()) {
    return { original: text, translated: '' };
  }

  // Get the prompt template from the settings
  const promptTemplate = getPromptTemplate(translatorId);

  // If no prompt template is found, return the original text
  if (!promptTemplate) {
    return { original: text, translated: text };
  }

  // Replace {text} placeholder with the actual text
  const translationPrompt = promptTemplate.replace('{text}', text);

  // 检查API密钥是否存在
  if (!process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY) {
    console.error('API key is missing');
    return {
      original: text,
      translated: 'Translation failed: API key is missing. Please check your environment variables.'
    };
  }

  try {
    const stream = await openai.chat.completions.create({
      model: 'deepseek-chat', // 使用 Deepseek 的模型
      messages: [{ role: 'user', content: translationPrompt }],
      stream: true,
      temperature: 0.7,
      max_tokens: 500
    });

    let translatedText = '';

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        translatedText += content;
        onStream(content);
      }
    }

    return {
      original: text,
      translated: translatedText
    };
  } catch (error) {
    console.error('Translation error:', error);
    return {
      original: text,
      translated: 'Translation failed. Please try again later.'
    };
  }
};
