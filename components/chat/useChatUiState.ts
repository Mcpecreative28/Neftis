'use client';

import { useEffect, useRef, useState } from 'react';
import type { Att } from './files';
import type { View } from './ChatSidebar';
import type { Toast } from './ui';
import type { Msg } from './types';

type SpeechResult = { transcript: string };
type SpeechResultList = ArrayLike<SpeechResult> & { isFinal: boolean };
export type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResultList> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
};

export function useChatUiState(initialView: View, busy: boolean) {
  const [view, setView] = useState<View>(initialView);
  const [menu, setMenu] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [composerFocused, setComposerFocused] = useState(false);
  const [online, setOnline] = useState(true);
  const [detailMessage, setDetailMessage] = useState<Msg | null>(null);
  const [input, setInput] = useState('');
  const [selectedPrefix, setSelectedPrefix] = useState('');
  const [atts, setAtts] = useState<Att[]>([]);
  const [attErr, setAttErr] = useState('');
  const [reading, setReading] = useState(false);
  const [pausedJobId, setPausedJobId] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const [search, setSearch] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [editing, setEditing] = useState<{ i: number; text: string } | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [runStartedAt, setRunStartedAt] = useState(0);

  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const syncOnline = () => setOnline(navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [busy]);

  return {
    view, setView,
    menu, setMenu,
    commandOpen, setCommandOpen,
    quickSettingsOpen, setQuickSettingsOpen,
    composerFocused, setComposerFocused,
    online,
    detailMessage, setDetailMessage,
    input, setInput,
    selectedPrefix, setSelectedPrefix,
    atts, setAtts,
    attErr, setAttErr,
    reading, setReading,
    pausedJobId, setPausedJobId,
    now, setNow,
    search, setSearch,
    toasts, setToasts,
    editing, setEditing,
    listening, setListening,
    speaking, setSpeaking,
    runStartedAt, setRunStartedAt,
    endRef, taRef, abortRef, recRef,
  };
}
