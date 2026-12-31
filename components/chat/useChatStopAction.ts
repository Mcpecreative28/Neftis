'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Chat } from './types';

type Dependencies = {
  chat: Pick<Chat, 'id' | 'jobId'> | null;
  abortRef: MutableRefObject<AbortController | null>;
  setPausedJobId: Dispatch<SetStateAction<string | null>>;
  setChats: Dispatch<SetStateAction<Chat[]>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
  toast: (message: string) => void;
};

export function useChatStopAction({ chat, abortRef, setPausedJobId, setChats, setBusy, toast }: Dependencies) {
  return async function stopGeneration() {
    const jobId = chat?.jobId;
    if (!jobId) {
      abortRef.current?.abort();
      return;
    }

    try {
      const response = await fetch('/api/jobs/' + encodeURIComponent(jobId), {
        method: 'DELETE',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error || 'Unable to stop this Work session.');
      }

      setPausedJobId(jobId);
      abortRef.current?.abort();
      setChats((current) => current.map((item) => item.id === chat.id ? { ...item, jobStatus: 'canceled' } : item));
      setBusy(false);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Unable to stop this Work session.');
    }
  };
}
