import { createHash, randomInt, randomUUID } from 'node:crypto';
import type { Tool } from './engine';

const definitions: Record<string, Tool> = {
  calculator: {
    name: 'neftis_calculator',
    description: 'Evaluate a mathematical expression using arithmetic, parentheses, modulo and powers. No code execution or variables.',
    schema: { type: 'object', properties: { expression: { type: 'string', description: 'A mathematical expression, e.g. (125 * 1.11) / 3' } }, required: ['expression'], additionalProperties: false },
  },
  datetime: {
    name: 'neftis_datetime',
    description: 'Get the current date and time, optionally formatted for an IANA time zone.',
    schema: { type: 'object', properties: { timeZone: { type: 'string', description: 'Optional IANA time zone, e.g. Asia/Jakarta' } }, additionalProperties: false },
  },
  json: {
    name: 'neftis_json',
    description: 'Validate and pretty-print a JSON document.',
    schema: { type: 'object', properties: { json: { type: 'string', description: 'JSON text to validate and format' }, indent: { type: 'integer', enum: [2, 4], description: 'Indentation spaces' } }, required: ['json'], additionalProperties: false },
  },
  text: {
    name: 'neftis_text',
    description: 'Count words, characters, lines and sentences in a text.',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  },
  unit: {
    name: 'neftis_unit',
    description: 'Convert common length, mass, and temperature units.',
    schema: { type: 'object', properties: { value: { type: 'number' }, from: { type: 'string' }, to: { type: 'string' } }, required: ['value', 'from', 'to'], additionalProperties: false },
  },
  base64: {
    name: 'neftis_base64',
    description: 'Encode or decode UTF-8 text using Base64.',
    schema: { type: 'object', properties: { operation: { type: 'string', enum: ['encode', 'decode'] }, text: { type: 'string' } }, required: ['operation', 'text'], additionalProperties: false },
  },
  url: {
    name: 'neftis_url',
    description: 'Parse and inspect a URL without making a network request.',
    schema: { type: 'object', properties: { url: { type: 'string' } }, required: ['url'], additionalProperties: false },
  },
  hash: {
    name: 'neftis_hash',
    description: 'Calculate a SHA-256 digest for supplied UTF-8 text.',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  },
  color: {
    name: 'neftis_color',
    description: 'Convert a six-digit hexadecimal color into RGB and HSL values.',
    schema: { type: 'object', properties: { hex: { type: 'string' } }, required: ['hex'], additionalProperties: false },
  },
  uuid: {
    name: 'neftis_uuid',
    description: 'Generate a cryptographically random UUID v4.',
    schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  slug: {
    name: 'neftis_slug',
    description: 'Create a URL-friendly slug from a title or phrase.',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  },
  timestamp: {
    name: 'neftis_timestamp',
    description: 'Convert an ISO date or Unix timestamp into ISO, Unix seconds and milliseconds.',
    schema: { type: 'object', properties: { value: { type: 'string' } }, required: ['value'], additionalProperties: false },
  },
  text_case: {
    name: 'neftis_text_case',
    description: 'Transform text into uppercase, lowercase, title, snake_case or kebab-case.',
    schema: { type: 'object', properties: { text: { type: 'string' }, style: { type: 'string', enum: ['upper', 'lower', 'title', 'snake', 'kebab'] } }, required: ['text', 'style'], additionalProperties: false },
  },
  url_encode: {
    name: 'neftis_url_encode',
    description: 'Encode or decode a URL component.',
    schema: { type: 'object', properties: { text: { type: 'string' }, operation: { type: 'string', enum: ['encode', 'decode'] } }, required: ['text', 'operation'], additionalProperties: false },
  },
  html_escape: {
    name: 'neftis_html_escape',
    description: 'Escape HTML-sensitive characters in plain text.',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
  },
  date_diff: {
    name: 'neftis_date_diff',
    description: 'Calculate the elapsed time between two ISO dates.',
    schema: { type: 'object', properties: { from: { type: 'string' }, to: { type: 'string' } }, required: ['from', 'to'], additionalProperties: false },
  },
  number_format: {
    name: 'neftis_number_format',
    description: 'Format a number using locale-aware decimal, percent or currency formatting.',
    schema: { type: 'object', properties: { value: { type: 'number' }, locale: { type: 'string' }, style: { type: 'string', enum: ['decimal', 'percent', 'currency'] }, currency: { type: 'string' } }, required: ['value', 'style'], additionalProperties: false },
  },
  list_sort: {
    name: 'neftis_list_sort',
    description: 'Sort a list of strings alphabetically or in reverse order.',
    schema: { type: 'object', properties: { items: { type: 'array', items: { type: 'string' }, maxItems: 500 }, order: { type: 'string', enum: ['asc', 'desc'] } }, required: ['items'], additionalProperties: false },
  },
  markdown_outline: {
    name: 'neftis_markdown_outline',
    description: 'Extract a heading outline from a Markdown document.',
    schema: { type: 'object', properties: { markdown: { type: 'string' } }, required: ['markdown'], additionalProperties: false },
  },
  color_contrast: {
    name: 'neftis_color_contrast',
    description: 'Calculate WCAG contrast ratio between two six-digit HEX colors.',
    schema: { type: 'object', properties: { foreground: { type: 'string' }, background: { type: 'string' } }, required: ['foreground', 'background'], additionalProperties: false },
  },
  random: {
    name: 'neftis_random_integer',
    description: 'Generate a cryptographically secure random integer within an inclusive range.',
    schema: { type: 'object', properties: { min: { type: 'integer' }, max: { type: 'integer' } }, required: ['min', 'max'], additionalProperties: false },
  },
};

export function getBuiltinPluginTools(ids: string[]) {
  const selected = new Set(ids);
  return Object.entries(definitions).filter(([id]) => selected.has(id)).map(([, tool]) => tool);
}

function calculate(source: string): number {
  if (!source || source.length > 300 || !/^[\d\s.+*/%()^\-]+$/.test(source)) throw new Error('Expression contains unsupported characters.');
  let index = 0;
  let depth = 0;
  const skip = () => { while (/\s/.test(source[index] ?? '')) index++; };
  const primary = (): number => {
    skip();
    if (source[index] === '+' || source[index] === '-') {
      const sign = source[index++] === '-' ? -1 : 1;
      return sign * primary();
    }
    if (source[index] === '(') {
      if (++depth > 20) throw new Error('Expression is nested too deeply.');
      index++;
      const value = expression();
      skip();
      if (source[index++] !== ')') throw new Error('Missing closing parenthesis.');
      depth--;
      return value;
    }
    const match = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(source.slice(index));
    if (!match) throw new Error('Expected a number.');
    index += match[0].length;
    return Number(match[0]);
  };
  const power = (): number => {
    const left = primary();
    skip();
    return source[index] === '^' ? (index++, Math.pow(left, power())) : left;
  };
  const term = (): number => {
    let value = power();
    for (;;) {
      skip();
      const op = source[index];
      if (op !== '*' && op !== '/' && op !== '%') return value;
      index++;
      const right = power();
      if ((op === '/' || op === '%') && right === 0) throw new Error('Division by zero.');
      value = op === '*' ? value * right : op === '/' ? value / right : value % right;
    }
  };
  function expression(): number {
    let value = term();
    for (;;) {
      skip();
      const op = source[index];
      if (op !== '+' && op !== '-') return value;
      index++;
      const right = term();
      value = op === '+' ? value + right : value - right;
    }
  }
  const result = expression();
  skip();
  if (index !== source.length || !Number.isFinite(result)) throw new Error('Expression is invalid or outside the supported range.');
  return result;
}

export function executeBuiltinPlugin(id: string, args: Record<string, unknown>): string {
  if (id === 'calculator') {
    const result = calculate(typeof args.expression === 'string' ? args.expression : '');
    return String(result);
  }
  if (id === 'datetime') {
    const zone = typeof args.timeZone === 'string' ? args.timeZone.slice(0, 80) : Intl.DateTimeFormat().resolvedOptions().timeZone;
    const now = new Date();
    return JSON.stringify({ iso: now.toISOString(), timeZone: zone, local: new Intl.DateTimeFormat('en', { dateStyle: 'full', timeStyle: 'long', timeZone: zone }).format(now) });
  }
  if (id === 'json') {
    const source = typeof args.json === 'string' ? args.json : '';
    if (source.length > 100000) throw new Error('JSON input is too large.');
    const value: unknown = JSON.parse(source);
    return JSON.stringify(value, null, args.indent === 4 ? 4 : 2);
  }
  if (id === 'text') {
    const source = typeof args.text === 'string' ? args.text.slice(0, 100000) : '';
    return JSON.stringify({ characters: source.length, charactersWithoutSpaces: source.replace(/\s/g, '').length, words: source.trim() ? source.trim().split(/\s+/).length : 0, lines: source ? source.split(/\r?\n/).length : 0, sentences: (source.match(/[.!?]+(?=\s|$)/g) ?? []).length });
  }

  if (id === 'unit') {
    const value = typeof args.value === 'number' ? args.value : NaN;
    const from = String(args.from ?? '').toLowerCase();
    const to = String(args.to ?? '').toLowerCase();
    const units: Record<string, { group: string; factor: number }> = {
      m: { group: 'length', factor: 1 }, km: { group: 'length', factor: 1000 }, cm: { group: 'length', factor: .01 }, mm: { group: 'length', factor: .001 }, mi: { group: 'length', factor: 1609.344 }, ft: { group: 'length', factor: .3048 }, in: { group: 'length', factor: .0254 },
      kg: { group: 'mass', factor: 1 }, g: { group: 'mass', factor: .001 }, mg: { group: 'mass', factor: .000001 }, lb: { group: 'mass', factor: .45359237 }, oz: { group: 'mass', factor: .028349523125 },
    };
    if (!Number.isFinite(value)) throw new Error('Value must be a finite number.');
    let result: number;
    if (['c', 'celsius', 'f', 'fahrenheit'].includes(from) && ['c', 'celsius', 'f', 'fahrenheit'].includes(to)) {
      const c = from === 'f' || from === 'fahrenheit' ? (value - 32) * 5 / 9 : value;
      result = to === 'f' || to === 'fahrenheit' ? c * 9 / 5 + 32 : c;
    } else {
      const a = units[from], b = units[to];
      if (!a || !b || a.group !== b.group) throw new Error('Unsupported or incompatible units.');
      result = value * a.factor / b.factor;
    }
    return JSON.stringify({ value, from, result, to });
  }
  if (id === 'base64') {
    const text = typeof args.text === 'string' ? args.text : '';
    if (text.length > 100000) throw new Error('Input is too large.');
    if (args.operation === 'encode') return Buffer.from(text, 'utf8').toString('base64');
    if (args.operation === 'decode') {
      if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(text)) throw new Error('Invalid Base64 input.');
      return Buffer.from(text, 'base64').toString('utf8');
    }
    throw new Error('Choose encode or decode.');
  }
  if (id === 'url') {
    const raw = typeof args.url === 'string' ? args.url.slice(0, 2048) : '';
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('Only HTTP and HTTPS URLs are supported.');
    return JSON.stringify({ href: parsed.href, protocol: parsed.protocol, hostname: parsed.hostname, port: parsed.port, pathname: parsed.pathname, queryParameters: [...parsed.searchParams.entries()] });
  }
  if (id === 'hash') {
    const text = typeof args.text === 'string' ? args.text.slice(0, 1000000) : '';
    return createHash('sha256').update(text, 'utf8').digest('hex');
  }
  if (id === 'uuid') return randomUUID();
  if (id === 'slug') {
    const text = typeof args.text === 'string' ? args.text.slice(0, 1000) : '';
    const slug = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return slug;
  }
  if (id === 'timestamp') {
    const raw = String(args.value ?? '').slice(0, 80);
    const numeric = /^-?\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : NaN;
    const date = Number.isFinite(numeric) ? new Date(Math.abs(numeric) < 1e12 ? numeric * 1000 : numeric) : new Date(raw);
    if (!Number.isFinite(date.getTime())) throw new Error('Enter a valid ISO date or Unix timestamp.');
    return JSON.stringify({ iso: date.toISOString(), unixSeconds: Math.floor(date.getTime() / 1000), unixMilliseconds: date.getTime() });
  }
  if (id === 'text_case') {
    const text = typeof args.text === 'string' ? args.text.slice(0, 100000) : '';
    const words = text.trim().split(/\\s+/).filter(Boolean);
    const style = String(args.style ?? '');
    if (style === 'upper') return text.toLocaleUpperCase();
    if (style === 'lower') return text.toLocaleLowerCase();
    if (style === 'title') return words.map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1).toLocaleLowerCase()).join(' ');
    if (style === 'snake' || style === 'kebab') return text.normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().trim().replace(/[^a-z0-9]+/g, style === 'snake' ? '_' : '-').replace(/^[_-]|[_-]$/g, '');
    throw new Error('Choose a supported text style.');
  }
  if (id === 'url_encode') {
    const text = typeof args.text === 'string' ? args.text.slice(0, 100000) : '';
    if (args.operation === 'encode') return encodeURIComponent(text);
    if (args.operation === 'decode') { try { return decodeURIComponent(text); } catch { throw new Error('Invalid encoded URL component.'); } }
    throw new Error('Choose encode or decode.');
  }
  if (id === 'html_escape') {
    const text = typeof args.text === 'string' ? args.text.slice(0, 100000) : '';
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  if (id === 'date_diff') {
    const from = new Date(String(args.from ?? '')), to = new Date(String(args.to ?? ''));
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())) throw new Error('Enter two valid ISO dates.');
    const milliseconds = to.getTime() - from.getTime();
    return JSON.stringify({ milliseconds, seconds: milliseconds / 1000, minutes: milliseconds / 60000, hours: milliseconds / 3600000, days: milliseconds / 86400000 });
  }
  if (id === 'number_format') {
    const value = Number(args.value), style = String(args.style ?? 'decimal');
    if (!Number.isFinite(value) || !['decimal', 'percent', 'currency'].includes(style)) throw new Error('Enter a finite number and supported format.');
    const options: Intl.NumberFormatOptions = { style: style as Intl.NumberFormatOptions['style'], maximumFractionDigits: 6 };
    if (style === 'currency') {
      const currency = String(args.currency ?? 'USD').toUpperCase();
      if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a three-letter ISO code.');
      options.currency = currency;
    }
    return new Intl.NumberFormat(typeof args.locale === 'string' ? args.locale.slice(0, 40) : 'en-US', options).format(value);
  }
  if (id === 'list_sort') {
    if (!Array.isArray(args.items) || args.items.length > 500 || !args.items.every((item) => typeof item === 'string')) throw new Error('Provide a list of up to 500 text items.');
    const items = [...args.items] as string[];
    items.sort((a, b) => a.localeCompare(b));
    if (args.order === 'desc') items.reverse();
    return JSON.stringify(items);
  }
  if (id === 'markdown_outline') {
    const markdown = typeof args.markdown === 'string' ? args.markdown.slice(0, 200000) : '';
    return JSON.stringify(markdown.split(/\\r?\\n/).flatMap((line) => {
      const match = /^(#{1,6})\\s+(.+)$/.exec(line);
      return match ? [{ level: match[1].length, title: match[2].trim() }] : [];
    }));
  }
  if (id === 'color_contrast') {
    const luminance = (input: unknown) => {
      const hex = String(input ?? '').replace(/^#/, '');
      if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('Use six-digit HEX colors.');
      const channels = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((channel) => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
      return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    };
    const a = luminance(args.foreground), b = luminance(args.background);
    const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    return JSON.stringify({ ratio: Number(ratio.toFixed(2)), aaNormal: ratio >= 4.5, aaLarge: ratio >= 3, aaaNormal: ratio >= 7 });
  }
  if (id === 'random') {
    const min = Number(args.min), max = Number(args.max);
    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || Math.abs(min) > 2 ** 48 || Math.abs(max) > 2 ** 48 || min > max || max - min > 1_000_000_000) throw new Error('Enter a valid integer range no wider than one billion.');
    return String(randomInt(min, max + 1));
  }
  if (id === 'color') {
    const hex = String(args.hex ?? '').replace(/^#/, '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('Enter a six-digit hexadecimal color.');
    const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
    const rn = r / 255, gn = g / 255, bn = b / 255, max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const delta = max - min, l = (max + min) / 2;
    let h = 0, sat = 0;
    if (delta) {
      sat = delta / (1 - Math.abs(2 * l - 1));
      if (max === rn) h = ((gn - bn) / delta) % 6;
      else if (max === gn) h = (bn - rn) / delta + 2;
      else h = (rn - gn) / delta + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return JSON.stringify({ hex: '#' + hex.toUpperCase(), rgb: { r, g, b }, hsl: { h: Math.round(h), s: Math.round(sat * 100), l: Math.round(l * 100) } });
  }

  throw new Error('Plugin is not available.');
}
