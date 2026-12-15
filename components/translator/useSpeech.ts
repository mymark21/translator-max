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

  useEffect(() => {
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    setSttSupported(getSpeechRecognitionCtor() !== null);

    return () => {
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

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(trimmed);
        utterance.lang = bcp47Lang || 'en-US';

        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          const exact = voices.find(
            (v) => v.lang.toLowerCase() === utterance.lang.toLowerCase()
          );
          const prefix = voices.find((v) =>
            v.lang.toLowerCase().startsWith(utterance.lang.split('-')[0].toLowerCase())
          );
          if (exact) utterance.voice = exact;
          else if (prefix) utterance.voice = prefix;
        }

        utterance.onend = () => setSpeakingId((curr) => (curr === id ? null : curr));
        utterance.onerror = () => setSpeakingId((curr) => (curr === id ? null : curr));

        setSpeakingId(id);
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeakingId(null);
      }
    },
    [speakingId, stopSpeaking]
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
    [isListening]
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
