'use client';

export const PROVIDER_ORDER_KEY = 'nf-provider-order';

export function readProviderOrder(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(PROVIDER_ORDER_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string') : [];
  } catch {
    return [];
  }
}

export function saveProviderOrder(ids: string[]) {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(PROVIDER_ORDER_KEY, JSON.stringify(ids)); } catch { /* quota/private mode */ }
}

/** Applies the device's saved priority order; unknown ids keep server order at the end. */
export function sortConnectionsByOrder<T extends { id: string }>(list: T[], order = readProviderOrder()): T[] {
  if (!order.length) return list;
  const rank = new Map(order.map((id, index) => [id, index]));
  return list
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const ra = rank.get(a.item.id);
      const rb = rank.get(b.item.id);
      if (ra === undefined && rb === undefined) return a.index - b.index;
      if (ra === undefined) return 1;
      if (rb === undefined) return -1;
      return ra - rb;
    })
    .map(({ item }) => item);
}
