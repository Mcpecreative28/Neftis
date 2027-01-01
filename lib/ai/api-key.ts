/**
 * Normalizes a pasted provider key before verification, vault storage, or
 * outbound auth headers. Strips repeated "Bearer " prefixes, surrounding
 * whitespace, and control/whitespace characters introduced by copy-paste.
 */
export function sanitizeApiKey(raw: unknown, maxLength = 500): string {
  if (typeof raw !== 'string') return '';
  let value = raw.replace(/[\u0000-\u0020\u007f]+/g, '');
  // Whitespace was removed, so a pasted "Bearer sk-..." becomes "Bearersk-...".
  while (/^bearer/i.test(value)) value = value.slice(6);
  return value.slice(0, maxLength);
}
