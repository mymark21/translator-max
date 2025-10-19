'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface TranslationResult {
  text: string;
  time: number;
}

interface LogItem {
  message: string;
  isError: boolean;
}

const HyperTranslator: React.FC = () => {
  const { user } = useAuth();
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [endLang, setEndLang] = useState('en');
  const [translateTimes, setTranslateTimes] = useState(20);
  const [isTranslating, setIsTranslating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [hyperClickCount, setHyperClickCount] = useState(0);

  // Language weight configuration
  const LANG_WEIGHTS: Record<string, number> = {
    'ar': 5, 'th': 5, 'vi': 5, 'hi': 5, 'bn': 5, 'id': 5, 'uk': 5, 'bg': 5,
    'hu': 5, 'fi': 5, 'tr': 4, 'cs': 3, 'sk': 3, 'ro': 3, 'sv': 3, 'no': 3,
    'da': 3, 'pl': 3, 'nl': 3, 'el': 3, 'he': 3, 'zh': 1, 'zh-cn': 1,
    'zh-tw': 1, 'ja': 1, 'ko': 1, 'de': 1, 'fr': 1, 'es': 1, 'ru': 1,
    'pt': 1, 'it': 1, 'en': 1, 'ur': 1, 'sw': 1, 'mar': 1, 'te': 1, 'ta': 1
  };

  const LANG_NAMES: Record<string, string> = {
    'ar': 'Arabic', 'th': 'Thai', 'vi': 'Vietnamese', 'hi': 'Hindi', 'bn': 'Bengali',
    'id': 'Indonesian', 'uk': 'Ukrainian', 'bg': 'Bulgarian', 'hu': 'Hungarian',
    'fi': 'Finnish', 'tr': 'Turkish', 'cs': 'Czech', 'sk': 'Slovak', 'ro': 'Romanian',
    'sv': 'Swedish', 'no': 'Norwegian', 'da': 'Danish', 'pl': 'Polish', 'nl': 'Dutch',
    'el': 'Greek', 'he': 'Hebrew', 'zh': 'Chinese (Simplified)', 'zh-cn': 'Chinese (Simplified)',
    'zh-tw': 'Chinese (Traditional)', 'ja': 'Japanese', 'ko': 'Korean', 'de': 'German',
    'fr': 'French', 'es': 'Spanish', 'ru': 'Russian', 'pt': 'Portuguese', 'it': 'Italian',
    'en': 'English', 'ur': 'Urdu', 'sw': 'Swahili', 'mar': 'Marathi', 'te': 'Telugu',
    'ta': 'Tamil', 'auto': 'Auto-detected'
  };

  const SUPPORTED_LANGS = Object.keys(LANG_WEIGHTS);

  // Load and track hyper translator usage
  useEffect(() => {
    const stored = localStorage.getItem('hyperTranslatorClicks');
    if (stored) {
      setHyperClickCount(parseInt(stored, 10));
    }
  }, []);

  const getLanguageName = (langCode: string): string => {
    return LANG_NAMES[langCode] || langCode;
  };

  const getWeightedRandomLang = (): string => {
    const totalWeight = Object.values(LANG_WEIGHTS).reduce((sum, weight) => sum + weight, 0);
    let random = Math.random() * totalWeight;
    
    for (const [lang, weight] of Object.entries(LANG_WEIGHTS)) {
      random -= weight;
      if (random <= 0) {
        return lang;
      }
    }
    
    return SUPPORTED_LANGS[0];
  };

  const translate = async (text: string, sourceLang: string, targetLang: string, retries = 3): Promise<TranslationResult> => {
    return new Promise((resolve, reject) => {
      const attempt = (attemptCount: number) => {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
        const startTime = Date.now();
        const xmlHttp = new XMLHttpRequest();

        xmlHttp.timeout = 10000;

        xmlHttp.onload = function() {
          if (xmlHttp.status === 200) {
            try {
              const responseTime = Date.now() - startTime;
              const result = JSON.parse(xmlHttp.responseText);
              const translatedText = result[0][0][0];
              resolve({ text: translatedText, time: responseTime });
            } catch (e) {
              reject(new Error('Parse error: ' + (e as Error).message));
            }
          } else {
            reject(new Error(`HTTP ${xmlHttp.status}: ${xmlHttp.statusText}`));
          }
        };

        xmlHttp.onerror = function() {
          if (attemptCount < retries) {
            setTimeout(() => attempt(attemptCount + 1), 1000 * attemptCount);
          } else {
            reject(new Error('Network error'));
          }
        };

        xmlHttp.ontimeout = function() {
          if (attemptCount < retries) {
            setTimeout(() => attempt(attemptCount + 1), 1000 * attemptCount);
          } else {
            reject(new Error('Request timeout'));
          }
        };

        xmlHttp.open('GET', url, true);
        xmlHttp.send(null);
      };

      attempt(0);
    });
  };

  const addLog = (message: string, isError = false) => {
    setLogs(prev => [...prev, { message, isError }]);
  };

  const clearLog = () => {
    setLogs([]);
  };

  const updateProgress = (percentage: number, message: string) => {
    setProgress(percentage);
    setStatusText(message);
  };

  const copyResult = () => {
    if (!outputText) {
      return;
    }

    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const startTranslation = async () => {
    if (isTranslating) return;

    // Check if user is blocked due to usage limit
    if (!user && hyperClickCount >= 3) {
      alert('Please login');
      return;
    }

    const text = inputText.trim();
    const startLang = 'auto';
    const times = parseInt(translateTimes.toString());

    if (!text) {
      alert('Please enter text to translate');
      return;
    }

    if (!endLang) {
      alert('Please select a target language');
      return;
    }

    if (times < 1 || times > 20) {
      alert('Translate times must be between 1 and 20');
      return;
    }

    // Track usage for non-logged-in users
    if (!user) {
      const newCount = hyperClickCount + 1;
      setHyperClickCount(newCount);
      localStorage.setItem('hyperTranslatorClicks', newCount.toString());
    }

    setIsTranslating(true);
    setShowProgress(true);
    clearLog();
    setOutputText('');

    let currentText = text;
    let currentLang = startLang;

    try {
      for (let i = 0; i < times; i++) {
        const randomLang = getWeightedRandomLang();

        updateProgress((i / times) * 100, `Step ${i + 1}/${times}: Translating to ${getLanguageName(randomLang)}...`);
        addLog(`Step ${i + 1}: ${getLanguageName(currentLang)} → ${getLanguageName(randomLang)}`);

        try {
          const result = await translate(currentText, currentLang, randomLang);
          currentText = result.text;
          currentLang = randomLang;
          addLog(`Result: ${currentText.substring(0, 100)}${currentText.length > 100 ? '...' : ''}`);
        } catch (error) {
          addLog(`Error at step ${i + 1}: ${(error as Error).message}`, true);
          throw error;
        }
      }

      updateProgress(95, `Final translation to ${getLanguageName(endLang)}...`);
      addLog(`Final step: ${getLanguageName(currentLang)} → ${getLanguageName(endLang)}`);

      const finalResult = await translate(currentText, currentLang, endLang);
      currentText = finalResult.text;
      setOutputText(currentText);

      updateProgress(100, 'Translation complete!');
      addLog('Translation completed successfully!');

      setTimeout(() => {
        setShowProgress(false);
      }, 2000);

    } catch (error) {
      updateProgress(0, 'Translation failed: ' + (error as Error).message);
      addLog(`Translation failed: ${(error as Error).message}`, true);
      alert('Translation failed: ' + (error as Error).message);
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-6">
      <h3 className="text-xl font-bold text-gray-900 mb-6">HyperTranslator</h3>
      
      {/* Warning for non-logged-in users after 3+ uses */}
      {!user && hyperClickCount >= 3 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start">
            <svg className="w-5 h-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="text-red-800 font-medium">Looks like you love using HyperTranslator!</p>
<p className="text-red-700 text-sm mt-1">
                Click Sign in, then you can use it unlimited.
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="text-lg font-medium text-gray-700 mb-3">Original Text</h4>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type or paste your text here..."
            className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg resize-none focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>
        
        <div>
          <h4 className="text-lg font-medium text-gray-700 mb-3">Hyper-Translated</h4>
          <div className="relative">
            <textarea
              value={outputText}
              readOnly
              placeholder="Your hilariously transformed text will appear here..."
              className="w-full h-64 p-4 border-2 border-gray-300 rounded-lg resize-none bg-gray-50"
            />
            <button
              onClick={copyResult}
              disabled={!outputText}
              className="absolute bottom-3 right-3 p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              title="Copy to clipboard"
            >
              {copied ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-center mb-6">
        <div className="relative group">
          <button
            onClick={startTranslation}
            disabled={isTranslating || (!user && hyperClickCount >= 3)}
            className="px-8 py-3 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isTranslating ? 'Creating Chaos...' : 'Start Hyper-Translation!'}
          </button>
          {!user && hyperClickCount >= 3 && (
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none">
              You need to Login
              <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-1">
                <div className="border-4 border-transparent border-t-gray-800"></div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Chaos Level (Steps)</label>
          <input
            type="number"
            value={translateTimes}
            onChange={(e) => setTranslateTimes(parseInt(e.target.value) || 1)}
            min="1"
            max="20"
            className="w-full p-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Final Language</label>
          <select
            value={endLang}
            onChange={(e) => setEndLang(e.target.value)}
            className="w-full p-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
          >
            <option value="en">English</option>
            <option value="zh-cn">Chinese (Simplified)</option>
            <option value="hi">Hindi</option>
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="ar">Arabic</option>
            <option value="bn">Bengali</option>
            <option value="ru">Russian</option>
            <option value="pt">Portuguese</option>
            <option value="ur">Urdu</option>
            <option value="id">Indonesian</option>
            <option value="de">German</option>
            <option value="ja">Japanese</option>
            <option value="sw">Swahili</option>
            <option value="mar">Marathi</option>
            <option value="te">Telugu</option>
            <option value="tr">Turkish</option>
            <option value="ta">Tamil</option>
            <option value="vi">Vietnamese</option>
            <option value="ko">Korean</option>
            <option value="th">Thai</option>
            <option value="it">Italian</option>
            <option value="pl">Polish</option>
            <option value="nl">Dutch</option>
            <option value="uk">Ukrainian</option>
            <option value="zh-tw">Chinese (Traditional)</option>
            <option value="el">Greek</option>
            <option value="cs">Czech</option>
            <option value="ro">Romanian</option>
            <option value="hu">Hungarian</option>
            <option value="sv">Swedish</option>
            <option value="no">Norwegian</option>
            <option value="da">Danish</option>
            <option value="fi">Finnish</option>
            <option value="bg">Bulgarian</option>
            <option value="sk">Slovak</option>
            <option value="he">Hebrew</option>
          </select>
        </div>
      </div>

      {showProgress && (
        <div className="mb-6">
          <div className="w-full h-8 bg-gray-200 rounded-lg overflow-hidden mb-3">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-green-500 flex items-center justify-center text-white font-semibold transition-all duration-300"
              style={{ width: `${progress}%` }}
            >
              {Math.round(progress)}%
            </div>
          </div>
          <div className="text-center text-gray-600 text-sm">{statusText}</div>
        </div>
      )}

      {logs.length > 0 && (
        <div className="max-h-48 overflow-y-auto bg-gray-50 border border-gray-200 rounded-lg p-4">
          {logs.map((log, index) => (
            <div
              key={index}
              className={`p-2 mb-1 text-sm border-l-3 ${log.isError ? 'border-red-500 bg-red-50 text-red-700' : 'border-blue-500 bg-white'}`}
              style={{ borderLeftWidth: '3px' }}
            >
              {log.message}
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 bg-blue-50 rounded-lg">
        <h4 className="font-semibold text-gray-900 mb-3">🌍 HyperTranslator - Google Translate Multiple Times with One Click</h4>
        <div className="text-sm text-gray-700 space-y-2">
          <p><strong>1. Chaos Level:</strong> The higher the steps, the more hilarious and unpredictable your results become. More chaos = more fun, but it takes longer!</p>
          <p><strong>2. 100% Real Translations:</strong> Unlike fake simulators, this tool performs ACTUAL Google Translate submissions. Set it to 100 steps? That's 100 real API calls. No tricks, no shortcuts - just pure linguistic chaos.</p>
          <p><strong>3. Use Responsibly:</strong> Excessive steps may trigger Google's anti-abuse protection and temporarily block your IP. Keep it reasonable to avoid interruptions.</p>
          <p><strong>4. Unlimited & Free:</strong> Sign in to unlock higher usage limits. This tool is completely free with no hidden charges or artificial restrictions.</p>
        </div>
      </div>
      
      <div className="mt-6 p-4 bg-pink-50 rounded-lg">
        <h4 className="font-semibold text-gray-900 mb-3">👇👇👇 What's the next translator for? 👇👇👇</h4>
        <div className="text-sm text-gray-700 space-y-2">
          <p><strong>Can't use HyperTranslator?</strong> If IP restrictions or other issues prevent you from using the HyperTranslator, or if you didn't get the chaos level you wanted, the translators below are always here for you!</p>
          <p><strong>🤖 AI-Powered Fun:</strong> Uses advanced AI technology to deliver genuinely hilarious and chaotic translations</p>
          <p><strong>💰 Completely Free:</strong> No charges, no limits - just pure translation entertainment</p>
          <p><strong>⚡ Lightning Fast:</strong> Get instant results without waiting through 100 translation steps</p>
        </div>
      </div>
    </div>
  );
};

export default HyperTranslator;