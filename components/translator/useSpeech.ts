'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface MinimalSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: { readonly transcript: string };
}

interface MinimalSpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: {
    readonly length: number;
    readonly [index: number]: MinimalSpeechRecognitionResult;
  };
}

interface MinimalSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: MinimalSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => MinimalSpeechRecognition;

// Apple macOS/iOS novelty voices (Albert is alphabetically first for en-US!) and
// robotic Linux/legacy synthesizers that should never win over a normal voice.
const NOVELTY_OR_ROBOTIC_VOICE_RE =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|eddy|flo|fred|good news|grandma|grandpa|hysterical|jester|junior|kathy|novelty|organ|pipe organ|princess|ralph|reed|rocko|sandy|shelley|superstar|trinoids|whisper|wobble|zarvox|espeak|festival|mbrola|pico)\b/i;

const NEURAL_VOICE_RE = /\b(natural|neural|wavenet|chirp)\b/i;
const ENHANCED_VOICE_RE = /\b(premium|enhanced)\b/i;
const CURATED_FLAGSHIP_VOICE_RE =
  /\b(aria|jenny|guy|ava|allison|samantha|zoe|serena|daniel|karen|moira|tessa|google us english|google uk english female|google uk english male|xiaoxiao|yunxi|yunjian|xiaoyi|ting-?ting|meijia|sinji|nanami|keita|kyoko|otoya|sun-?hi|yuna|am[eé]lie|thomas|anna|helena|m[oó]nica|paulina|alice|luciana)\b|google\s*(普通话|國語|粤語)/i;
const LEGACY_SAPI_VOICE_RE = /\bmicrosoft\s+(david|zira|mark|hazel|george|susan)\b/i;

const MAX_CHUNK_CHARS = 200;
const DEFAULT_SPEECH_RATE = 0.96;

function normalizeLangTag(lang: string): string {
  return (lang || 'en-US').trim().replace(/_/g, '-').toLowerCase();
}

function getPrimaryLang(normalizedTag: string): string {
  return normalizedTag.split('-')[0] || 'en';
}

function scoreVoice(voice: SpeechSynthesisVoice, targetTag: string, targetPrimary: string): number {
  const voiceTag = normalizeLangTag(voice.lang);
  const voicePrimary = getPrimaryLang(voiceTag);

  if (voicePrimary !== targetPrimary) {
    return Number.NEGATIVE_INFINITY;
  }

  let score = 0;

  if (voiceTag === targetTag) {
    score += 120;
  } else if (
    targetPrimary === 'zh' &&
    ((targetTag.includes('cn') || targetTag.includes('hans')) &&
      (voiceTag.includes('cn') || voiceTag.includes('hans')))
  ) {
    score += 110;
  } else if (
    targetPrimary === 'zh' &&
    ((targetTag.includes('tw') || targetTag.includes('hant') || targetTag.includes('hk')) &&
      (voiceTag.includes('tw') || voiceTag.includes('hant') || voiceTag.includes('hk')))
  ) {
    score += 110;
  } else {
    score += 40;
  }

  const name = voice.name || '';

  if (NOVELTY_OR_ROBOTIC_VOICE_RE.test(name)) {
    score -= 1000;
  }

  if (NEURAL_VOICE_RE.test(name)) {
    score += 90;
  } else if (ENHANCED_VOICE_RE.test(name)) {
    score += 80;
  }

  if (CURATED_FLAGSHIP_VOICE_RE.test(name)) {
    score += 70;
  } else if (/^google\s/i.test(name)) {
    score += 60;
  }

  if (!voice.localService) {
    score += 25;
  }

  if (voice.default) {
    score += 15;
  }

  if (LEGACY_SAPI_VOICE_RE.test(name) && !NEURAL_VOICE_RE.test(name) && !/online/i.test(name)) {
    score -= 15;
  }

  return score;
}

export function selectBestVoice(
  voices: SpeechSynthesisVoice[],
  bcp47Lang: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const targetTag = normalizeLangTag(bcp47Lang);
  const targetPrimary = getPrimaryLang(targetTag);

  let bestVoice: SpeechSynthesisVoice | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const voice of voices) {
    const score = scoreVoice(voice, targetTag, targetPrimary);
    if (score > bestScore) {
      bestScore = score;
      bestVoice = voice;
    }
  }

  return bestVoice;
}

/**
 * Splits long text into natural sentence/clause chunks so Chromium browsers do
 * not silently stall or truncate SpeechSynthesis playback after ~15 seconds.
 */
function splitSpeechChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= MAX_CHUNK_CHARS) return [cleaned];

  const rawSentences = cleaned
    .split(/(?<=[.!?。！？；;\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  const pushOversized = (segment: string) => {
    const parts = segment
      .split(/(?<=[,，、:：])\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    let buf = '';
    for (const part of parts) {
      if (part.length > MAX_CHUNK_CHARS) {
        if (buf) {
          chunks.push(buf);
          buf = '';
        }
        for (let i = 0; i < part.length; i += MAX_CHUNK_CHARS) {
          chunks.push(part.slice(i, i + MAX_CHUNK_CHARS).trim());
        }
      } else if (!buf) {
        buf = part;
      } else if (buf.length + 1 + part.length <= MAX_CHUNK_CHARS) {
        buf = `${buf} ${part}`;
      } else {
        chunks.push(buf);
        buf = part;
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const sentence of rawSentences) {
    if (sentence.length > MAX_CHUNK_CHARS) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushOversized(sentence);
    } else if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= MAX_CHUNK_CHARS) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }

  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useSpeech() {
  const [ttsSupported, setTtsSupported] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<MinimalSpeechRecognition | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const speakSessionRef = useRef(0);

  useEffect(() => {
    const hasTts = typeof window !== 'undefined' && 'speechSynthesis' in window;
    setTtsSupported(hasTts);
    setSttSupported(getSpeechRecognitionCtor() !== null);

    let removeVoicesListener: (() => void) | undefined;

    if (hasTts) {
      const loadVoices = () => {
        try {
          const list = window.speechSynthesis.getVoices();
          if (list.length > 0) {
            voicesRef.current = list;
          }
        } catch {
          // ignore
        }
      };

      loadVoices();
      if (typeof window.speechSynthesis.addEventListener === 'function') {
        window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
        removeVoicesListener = () =>
          window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      } else {
        window.speechSynthesis.onvoiceschanged = loadVoices;
        removeVoicesListener = () => {
          window.speechSynthesis.onvoiceschanged = null;
        };
      }
    }

    return () => {
      speakSessionRef.current += 1;
      removeVoicesListener?.();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    speakSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (id: string, text: string, bcp47Lang: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const trimmed = text.trim();
      if (!trimmed) return;

      if (speakingId === id) {
        stopSpeaking();
        return;
      }

      const chunks = splitSpeechChunks(trimmed);
      if (chunks.length === 0) return;

      const session = speakSessionRef.current + 1;
      speakSessionRef.current = session;

      try {
        window.speechSynthesis.cancel();

        const targetLang = bcp47Lang || 'en-US';
        const liveVoices = window.speechSynthesis.getVoices();
        const voices = liveVoices.length > 0 ? liveVoices : voicesRef.current;
        if (liveVoices.length > 0) {
          voicesRef.current = liveVoices;
        }
        const preferredVoice = selectBestVoice(voices, targetLang);

        setSpeakingId(id);

        const speakChunkAt = (index: number) => {
          if (speakSessionRef.current !== session) return;
          if (index >= chunks.length) {
            setSpeakingId((curr) => (curr === id ? null : curr));
            return;
          }

          const utterance = new SpeechSynthesisUtterance(chunks[index]);
          utterance.lang = preferredVoice?.lang || targetLang;
          utterance.rate = DEFAULT_SPEECH_RATE;
          utterance.pitch = 1.0;
          if (preferredVoice) {
            utterance.voice = preferredVoice;
          }

          utterance.onend = () => {
            if (speakSessionRef.current !== session) return;
            speakChunkAt(index + 1);
          };

          utterance.onerror = () => {
            if (speakSessionRef.current !== session) return;
            setSpeakingId((curr) => (curr === id ? null : curr));
          };

          window.speechSynthesis.speak(utterance);
        };

        speakChunkAt(0);
      } catch {
        if (speakSessionRef.current === session) {
          setSpeakingId(null);
        }
      }
    },
    [speakingId, stopSpeaking],
  );

  const toggleListening = useCallback(
    (bcp47Lang: string, onTranscript: (text: string) => void) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) return;

      if (isListening && recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        setIsListening(false);
        return;
      }

      try {
        const recognition = new Ctor();
        recognition.lang = bcp47Lang || 'en-US';
        recognition.continuous = true;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (res.isFinal && res[0]?.transcript) {
              finalChunk += res[0].transcript;
            }
          }
          if (finalChunk.trim()) {
            onTranscript(finalChunk.trim());
          }
        };

        recognition.onerror = () => {
          setIsListening(false);
          recognitionRef.current = null;
        };

        recognition.onend = () => {
          setIsListening(false);
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch {
        setIsListening(false);
        recognitionRef.current = null;
      }
    },
    [isListening],
  );

  return {
    ttsSupported,
    speakingId,
    speak,
    stopSpeaking,
    sttSupported,
    isListening,
    toggleListening,
  };
}
