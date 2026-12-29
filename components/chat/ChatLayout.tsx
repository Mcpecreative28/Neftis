'use client';

import type { ReactNode } from 'react';

/** Full-viewport chat layout: history rail + scrollable main + sticky composer. */
export function ChatLayout({
  history,
  header,
  messages,
  composer,
  historyOpen,
  onHistoryClose,
}: {
  history?: ReactNode;
  header?: ReactNode;
  messages: ReactNode;
  composer?: ReactNode;
  historyOpen?: boolean;
  onHistoryClose?: () => void;
}) {
  return (
    <div
      className="flex h-[100dvh] w-full overflow-hidden bg-[var(--bg)] text-[var(--text)]"
      style={{ paddingTop: 'var(--safe-top)', paddingBottom: 'var(--safe-bottom)' }}
    >
      {history && (
        <aside className="hidden md:flex w-[260px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--surface)]">
          {history}
        </aside>
      )}

      {history && historyOpen && (
        <>
          <button
            type="button"
            aria-label="Close"
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            onClick={onHistoryClose}
          />
          <aside className="fixed inset-y-0 left-0 z-40 flex w-[min(84vw,320px)] flex-col border-r border-[var(--line)] bg-[var(--surface)] md:hidden">
            {history}
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {header && (
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--line)] bg-[var(--surface)] px-3">
            {header}
          </header>
        )}
        <div className="flex min-h-0 flex-1 flex-col">{messages}</div>
        {composer}
      </div>
    </div>
  );
}
