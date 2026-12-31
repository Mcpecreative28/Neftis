'use client';

import { useRef, useState } from 'react';
import type { T } from './i18n';
import type { Toast } from './ui';

type SpeechResult = { transcript: string };
type SpeechResultList = ArrayLike<SpeechResult> & { isFinal: boolean };
type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResultList> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
};

type VoiceOptions = {
  lang: string;
  input: string;
  setInput: (value: string) => void;
  t: T;
  toast: (message: string, action?: Toast['action']) => void;
};

export function useChatVoice({ lang, input, setInput, t, toast }: VoiceOptions) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognition = useRef<SpeechRecognitionInstance | null>(null);

  const toggleMic = () => {
    const browser = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Recognition) {
      toast(t('noMic'));
      return;
    }
    if (listening) {
      recognition.current?.stop();
      return;
    }

    const base = input.trimEnd() ? input.trimEnd() + ' ' : '';
    const instance = new Recognition();
    let latest = '';
    instance.lang = lang.toLowerCase().startsWith('id') ? 'id-ID' : (navigator.language || 'en-US');
    instance.interimResults = true;
    instance.continuous = false;
    instance.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) finalText += transcript;
        else interimText += transcript;
      }
      latest = (finalText + interimText).trim();
      setInput(base + latest);
    };
    instance.onend = () => {
      if (latest) setInput(base + latest);
      setListening(false);
      if (recognition.current === instance) recognition.current = null;
    };
    instance.onerror = (event) => {
      setListening(false);
      setRecognition((current) => current === instance ? null : current);
      const messages: Record<string, string> = {
        'not-allowed': t('micPermission'),
        'service-not-allowed': t('micPermission'),
        'audio-capture': t('micNoAudio'),
        network: t('micNetwork'),
      };
      if (event.error && event.error !== 'no-speech') toast(messages[event.error] ?? t('micError'));
    };
    recognition.current = instance;
    setListening(true);
    try {
      instance.start();
    } catch {
      recognition.current = null;
      setListening(false);
      toast(t('micError'));
    }
  };

  const speak = (value: string) => {
    const synthesis = window.speechSynthesis;
    if (!synthesis) return;
    if (speaking) {
      synthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(value.replace(/[*_`#>~|]/g, ''));
    utterance.lang = navigator.language || 'en';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    synthesis.speak(utterance);
  };

  return { listening, speaking, toggleMic, speak };
}
