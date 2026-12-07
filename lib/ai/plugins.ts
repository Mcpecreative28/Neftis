import type { Tool } from './engine';

const definitions: Record<string, Tool> = {
  calculator: {
    name: 'neftis_calculator',
    description: 'Evaluate a mathematical expression using arithmetic, parentheses, percentages and powers. No code execution or variables.',
    schema: { type: 'object', properties: { expression: { type: 'string', description: 'A mathematical expression, e.g. (125 * 1.11) / 3' } }, required: ['expression'], additionalProperties: false },
  },
  datetime: {
    name: 'neftis_current_time',
    description: 'Get the current date and time, optionally formatted for an IANA time zone.',
    schema: { type: 'object', properties: { timeZone: { type: 'string', description: 'Optional IANA time zone, e.g. Asia/Jakarta' } }, additionalProperties: false },
  },
  json: {
    name: 'neftis_json_format',
    description: 'Validate and pretty-print a JSON document.',
    schema: { type: 'object', properties: { json: { type: 'string', description: 'JSON text to validate and format' }, indent: { type: 'integer', enum: [2, 4], description: 'Indentation spaces' } }, required: ['json'], additionalProperties: false },
  },
  text: {
    name: 'neftis_text_stats',
    description: 'Count words, characters, lines and sentences in a text.',
    schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false },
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
  let expression: () => number;\n  const primary = (): number => {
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
  expression = (): number => {
    let value = term();
    for (;;) {
      skip();
      const op = source[index];
      if (op !== '+' && op !== '-') return value;
      index++;
      const right = term();
      value = op === '+' ? value + right : value - right;
    }
  };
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
  throw new Error('Plugin is not available.');
}
