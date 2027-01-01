import { describe, expect, it } from 'vitest';
import { buildRequestBody, getRoutes, taskForPrefix, toPayload } from '../../components/chat/chat-request';
import type { Conn, McpServer, Msg, Prefs } from '../../components/chat/types';

const connection = (overrides: Partial<Conn> = {}): Conn => ({
  id: 'provider-a',
  label: 'Provider A',
  baseUrl: 'https://api.example.com',
  model: 'model-a',
  models: [
    { id: 'model-a', ok: true, note: '' },
    { id: 'model-b', ok: true, note: '' },
    { id: 'model-c', ok: true, note: '' },
    { id: 'model-d', ok: true, note: '' },
  ],
  on: true,
  state: 'ok',
  note: '',
  balance: '',
  empty: false,
  limits: '',
  skipUntil: 0,
  ...overrides,
});

const prefs: Prefs = {
  preset: 'default',
  about: '',
  custom: '',
  plugins: { time: true, lang: true, brief: false },
  builtinPlugins: ['calculator', 'datetime'],
  maxOut: '2048',
};

describe('chat request context', () => {
  it('maps prefixes to their routing task without changing unknown prefixes', () => {
    expect(taskForPrefix('image-prompt')).toBe('image');
    expect(taskForPrefix('pdf')).toBe('document');
    expect(taskForPrefix('debug')).toBe('code');
    expect(taskForPrefix('compare')).toBe('research');
    expect(taskForPrefix('unknown-mode')).toBe('chat');
  });

  it('keeps verified enabled routes and puts the selected model first', () => {
    const routes = getRoutes('chat', true, [connection()], null);
    expect(routes).toEqual([
      { id: 'provider-a', model: 'model-a' },
      { id: 'provider-a', model: 'model-b' },
      { id: 'provider-a', model: 'model-c' },
    ]);
  });

  it('honors a stored model preference and excludes disabled or empty connections', () => {
    const routes = getRoutes(
      'code',
      true,
      [
        connection(),
        connection({ id: 'disabled', on: false }),
        connection({ id: 'empty', empty: true }),
      ],
      JSON.stringify({ code: { connectionId: 'provider-a', modelId: 'model-c' } }),
    );
    expect(routes[0]).toEqual({ id: 'provider-a', model: 'model-c' });
    expect(routes).toHaveLength(3);
  });

  it('ranks verified models per task in auto mode without inventing routes', () => {
    const auto = getRoutes('code', true, [connection({
      models: [
        { id: 'phi-mini', ok: true, note: '' },
        { id: 'qwen-coder-large', ok: true, note: '' },
        { id: 'unverified-coder', ok: false, note: '' },
      ],
    })], null, 'auto');
    expect(auto.map((route) => route.model)).toEqual(['qwen-coder-large', 'phi-mini']);
  });

  it('does not expose routes when the user is signed out or routing data is malformed', () => {
    expect(getRoutes('chat', false, [connection()], null)).toEqual([]);
    expect(getRoutes('chat', true, [connection()], '{broken')).toHaveLength(3);
  });

  it('preserves the attachment payload rule for latest and earlier messages', () => {
    const history = [
      {
        role: 'user',
        content: 'Earlier',
        files: [
          { id: 'old', kind: 'text', name: 'notes.txt', mime: 'text/plain', size: 10 },
        ],
      },
      {
        role: 'user',
        content: 'Latest',
        files: [
          { id: 'new', kind: 'text', name: 'brief.txt', mime: 'text/plain', size: 12, data: 'data:brief' },
          { id: 'meta', kind: 'text', name: 'metadata.txt', mime: 'text/plain', size: 4 },
        ],
      },
    ] as Msg[];

    expect(toPayload(history)).toEqual([
      { role: 'user', content: 'Earlier\n\n[attached earlier: notes.txt]' },
      {
        role: 'user',
        content: 'Latest',
        files: [{ kind: 'text', name: 'brief.txt', mime: 'text/plain', data: 'data:brief' }],
      },
    ]);
  });

  it('builds the same API request shape with enabled MCP tools and built-in plugins', () => {
    const mcp: McpServer[] = [{
      id: 'mcp-one',
      name: 'MCP One',
      url: 'https://mcp.example.com',
      auth: 'none',
      on: true,
      tools: [
        { name: 'search', description: '', schema: {}, enabled: true },
        { name: 'disabled-tool', description: '', schema: {}, enabled: false },
      ],
    }];
    const request = JSON.parse(buildRequestBody(
      [{ role: 'user', content: 'Hello' }],
      'System context',
      'high',
      [{ id: 'provider-a', model: 'model-a' }],
      prefs,
      mcp,
    ));

    expect(request).toEqual({
      routes: [{ id: 'provider-a', model: 'model-a' }],
      thinking: 'high',
      system: 'System context',
      maxOut: 2048,
      mcp: [{ id: 'mcp-one', tools: ['search'] }],
      plugins: ['calculator', 'datetime'],
      messages: [{ role: 'user', content: 'Hello', files: [] }],
    });
  });
});
