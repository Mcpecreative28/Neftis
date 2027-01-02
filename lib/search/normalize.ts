/** Diacritic-insensitive, token-based matching shared by workspace search UI. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function searchTokens(query: string): string[] {
  const normalized = normalizeSearchText(query);
  return normalized ? normalized.split(' ').filter(Boolean) : [];
}

export function matchesSearch(haystack: string, query: string): boolean {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return true;
  const normalized = normalizeSearchText(haystack);
  return tokens.every((token) => normalized.includes(token));
}

/** 3 = label starts with the full query, 2 = label contains every token, 1 = matches metadata only. */
export function scoreSearch(label: string, haystack: string, query: string): number {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return 1;
  const normalizedLabel = normalizeSearchText(label);
  const normalizedQuery = tokens.join(' ');
  if (normalizedLabel === normalizedQuery) return 4;
  if (normalizedLabel.startsWith(normalizedQuery)) return 3;
  if (tokens.every((token) => normalizedLabel.includes(token))) return 2;
  return matchesSearch(haystack, query) ? 1 : 0;
}
