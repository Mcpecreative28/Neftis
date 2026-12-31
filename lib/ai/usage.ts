export function estimateTokensFromText(value: string): number {
  const text = value.trim();
  if (!text) return 0;
  return Math.ceil(Array.from(text).length / 4);
}
