import { describe, expect, it } from 'vitest';
import { buildSystemContext } from '../../components/chat/chat-system-context';
import type { McpServer, Prefs, Skill } from '../../components/chat/types';
import type { ProjectContext } from '../../components/chat/useChatPersistence';

const prefs: Prefs = {
  preset: 'friendly',
  about: 'Prefers concise technical explanations.',
  custom: 'Do not invent deployment status.',
  plugins: { time: true, lang: true, brief: true },
  builtinPlugins: ['calculator'],
  maxOut: '',
};

describe('chat system context', () => {
  it('combines user, project, mode, environment, memory, and enabled skill context', () => {
    const projects: ProjectContext[] = [{
      id: 'project-1',
      name: 'Neftis',
      description: 'AI workspace',
      instructions: 'Preserve existing auth behavior.',
    }];
    const mcps: McpServer[] = [{
      id: 'cognee-1',
      name: 'Cognee',
      url: 'https://memory.example.com',
      auth: 'none',
      on: true,
      catalogId: 'cognee',
      tools: [
        { name: 'memory_recall', description: '', schema: {}, enabled: true },
        { name: 'memory_remember', description: '', schema: {}, enabled: true },
        { name: 'disabled_tool', description: '', schema: {}, enabled: false },
      ],
    }];
    const skills: Skill[] = [
      { id: 'skill-on', name: 'Code review', text: 'Check edge cases.', on: true },
      { id: 'skill-off', name: 'Disabled skill', text: 'Ignore this.', on: false },
    ];

    const result = buildSystemContext({
      prefix: 'code',
      prefs,
      projects,
      activeProjectId: 'project-1',
      mcps,
      skills,
      currentDate: 'Thu Dec 31 2026',
      timeZone: 'Asia/Jakarta',
      navigatorLanguage: 'id-ID',
      localMemory: 'Local memory context.',
    });

    expect(result).toContain('Be warm, kind and encouraging.');
    expect(result).toContain('About the user: Prefers concise technical explanations.');
    expect(result).toContain('Active project: Neftis');
    expect(result).toContain('Preserve existing auth behavior.');
    expect(result).toContain('Work as a careful software engineer.');
    expect(result).toContain('Cognee semantic memory is connected.');
    expect(result).toContain('use Cognee recall');
    expect(result).toContain('Use Cognee remember');
    expect(result).toContain('Thu Dec 31 2026 (Asia/Jakarta)');
    expect(result).toContain('id-ID');
    expect(result).toContain('Prefer short answers.');
    expect(result).toContain('Local memory context.');
    expect(result).toContain('Check edge cases.');
    expect(result).not.toContain('Ignore this.');
  });

  it('omits inactive project, disabled memory server, and disabled plugins', () => {
    const result = buildSystemContext({
      prefs: { ...prefs, about: '', custom: '', plugins: { time: false, lang: false, brief: false } },
      projects: [{ id: 'other', name: 'Other project' }],
      activeProjectId: 'missing',
      mcps: [{
        id: 'cognee-off',
        name: 'Cognee',
        url: 'https://memory.example.com',
        auth: 'none',
        on: false,
        catalogId: 'cognee',
        tools: [{ name: 'memory_recall', description: '', schema: {}, enabled: true }],
      }],
      skills: [],
      currentDate: 'ignored date',
      timeZone: 'ignored zone',
      navigatorLanguage: 'ignored language',
      localMemory: '',
    });

    expect(result).not.toContain('Active project:');
    expect(result).not.toContain('Cognee semantic memory');
    expect(result).not.toContain('ignored date');
    expect(result).not.toContain('ignored language');
    expect(result).not.toContain('Prefer short answers.');
  });
});
