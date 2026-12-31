export type McpSelection = { id: string; tools: string[] };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseMcpSelections(value: unknown): McpSelection[] {
  if (!Array.isArray(value)) return [];

  const selections = new Map<string, Set<string>>();
  for (const raw of value.slice(0, 6)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as { id?: unknown; tools?: unknown };
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 80) : '';
    if (!UUID.test(id) || !Array.isArray(item.tools)) continue;

    const names = selections.get(id) ?? new Set<string>();
    for (const rawName of item.tools.slice(0, 80)) {
      if (typeof rawName !== 'string') continue;
      const name = rawName.trim().slice(0, 100);
      if (name) names.add(name);
    }
    if (names.size) selections.set(id, names);
  }

  return [...selections].map(([id, tools]) => ({ id, tools: [...tools].slice(0, 80) }));
}
