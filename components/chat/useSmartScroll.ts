'use client';

import { useCallback, useEffect, useRef, useState, type UIEvent } from 'react';

type Options = {
  activeId: string | null;
  view: string;
  messageCount: number;
  lastRole?: string;
  lastContentLength: number;
  lastStepsLength: number;
  generationSignature: string;
  busy: boolean;
};

const BOTTOM_EPSILON = 3;

/**
 * Sticky chat scroll: follows new output only while the user is at the bottom.
 * Scrolling up by even a few pixels releases the pin; returning to the bottom
 * (or tapping the jump button) re-pins it. New user messages always re-pin.
 */
export function useSmartScroll({
  activeId, view, messageCount, lastRole, lastContentLength, lastStepsLength, generationSignature, busy,
}: Options) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const awayRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const previousRef = useRef({
    activeId: null as string | null,
    view: '',
    count: 0,
    lastRole: undefined as string | undefined,
  });
  const [away, setAway] = useState(false);

  const publishAway = useCallback((next: boolean) => {
    if (awayRef.current === next) return;
    awayRef.current = next;
    setAway(next);
  }, []);

  const pinToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    pinnedRef.current = true;
    publishAway(false);
    if (smooth) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    else el.scrollTop = el.scrollHeight;
  }, [publishAway]);

  const onScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    const el = event.currentTarget;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance <= BOTTOM_EPSILON;
    pinnedRef.current = nearBottom;
    publishAway(!nearBottom && distance > 0);
  }, [publishAway]);

  useEffect(() => {
    const previous = previousRef.current;
    const chatChanged = previous.activeId !== activeId;
    const viewOpened = view === 'chat' && previous.view !== 'chat';
    const userSent = lastRole === 'user' && (messageCount > previous.count || previous.lastRole !== 'user');
    previousRef.current = { activeId, view, count: messageCount, lastRole };

    if (view !== 'chat') return;

    if (chatChanged || viewOpened || userSent) {
      previousRef.current = { activeId, view, count: messageCount, lastRole };
      pinToBottom(false);
      return;
    }

    if (pinnedRef.current) {
      const el = scrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
      return;
    }

    if (frameRef.current === null) {
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null;
        publishAway(true);
      });
    }
  }, [
    activeId, view, messageCount, lastRole, lastContentLength, lastStepsLength,
    generationSignature, busy, pinToBottom, publishAway,
  ]);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  return {
    scrollRef,
    away,
    pinned: !away,
    onScroll,
    scrollToBottom: () => pinToBottom(true),
  };
}
