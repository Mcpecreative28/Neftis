'use client';

import { createContext, useCallback, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type ToastItem = {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'danger';
};

type ToastCtx = { toast: (t: Omit<ToastItem, 'id'>) => void };

const Ctx = createContext<ToastCtx | null>(null);

export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const subscribeHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const mounted = useSyncExternalStore(subscribeHydration, clientReady, serverReady);

  const toast = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    setItems((prev) => [...prev, { ...t, id }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((i) => i.id !== id));
    }, 4000);
  }, []);

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      {mounted &&
        createPortal(
          <div
            className="fixed bottom-[calc(var(--safe-bottom)+1rem)] right-4 z-[var(--z-toast)] flex flex-col gap-2 max-w-sm"
            aria-live="polite"
          >
            {items.map((item) => (
              <div
                key={item.id}
                className={[
                  'px-4 py-3 rounded-[var(--radius-lg)] border shadow-[var(--shadow-md)]',
                  'bg-[var(--elevated)] text-[var(--text)] border-[var(--line)]',
                  item.variant === 'success' && 'border-[var(--success)]',
                  item.variant === 'danger' && 'border-[var(--danger)]',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <p className="text-[var(--text-sm)] font-medium">{item.title}</p>
                {item.description && (
                  <p className="text-[var(--text-xs)] text-[var(--muted)] mt-0.5">{item.description}</p>
                )}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </Ctx.Provider>
  );
}
