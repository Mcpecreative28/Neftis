import { describe, expect, it } from 'vitest';
import { parseMcpSelections } from '@/lib/mcp/chat-selection';

const first = '550e8400-e29b-41d4-a716-446655440000';
const second = '550e8400-e29b-41d4-a716-446655440001';

describe('parseMcpSelections', () => {
  it('keeps only valid connection IDs and selected tool names', () => {
    expect(parseMcpSelections([
      { id: first, tools: ['search', 'fetch'] },
      { id: 'not-a-uuid', url: 'https://attacker.example', token: 'secret', tools: ['run'] },
      { id: second, tools: ['lookup', 12, ''] },
    ])).toEqual([
      { id: first, tools: ['search', 'fetch'] },
      { id: second, tools: ['lookup'] },
    ]);
  });

  it('merges duplicate selections and removes duplicate tool names', () => {
    expect(parseMcpSelections([
      { id: first, tools: ['search'] },
      { id: first, tools: ['fetch', 'search'] },
    ])).toEqual([{ id: first, tools: ['search', 'fetch'] }]);
  });

  it('limits the number of servers and tools per server', () => {
    const servers = Array.from({ length: 7 }, (_, index) => ({
      id: `550e8400-e29b-41d4-a716-44665544000${index}`,
      tools: Array.from({ length: 90 }, (_, tool) => `tool-${tool}`),
    }));
    const parsed = parseMcpSelections(servers);
    expect(parsed).toHaveLength(6);
    expect(parsed[0].tools).toHaveLength(80);
  });

  it('returns an empty selection for malformed input', () => {
    expect(parseMcpSelections(null)).toEqual([]);
    expect(parseMcpSelections({ id: first, tools: ['search'] })).toEqual([]);
  });
});
