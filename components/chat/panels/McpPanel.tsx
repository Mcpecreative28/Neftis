'use client';

import { useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { hostOf } from '@/lib/ai/meta';
import { Icon, Spinner } from '../icons';
import { Dropdown, IconBtn, Panel, Switch, field, primary } from '../ui';
import type { T } from '../i18n';
import type { McpServer } from '../types';
import { panelText, post } from './shared';

export function McpPanel({ t, mcps, setMcps, toast }: { t: T; mcps: McpServer[]; setMcps: (m: McpServer[]) => void; toast: (s: string) => void }) {
  const { locale } = useLocale();
  const [form, setForm] = useState({ name: '', url: '', token: '', auth: 'bearer' as 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' });
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState('');
  const suggestions = [
    { id: 'github', name: 'GitHub', category: 'Developer', detail: 'Repositories, issues, pull requests and code search', url: 'https://api.githubcopilot.com/mcp/', auth: 'bearer' as const, credential: 'GitHub personal access token', docs: 'https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/customize-copilot/extend-copilot-with-tools-and-context/set-up-the-github-mcp-server', note: 'Token permissions define repository access.' },
    { id: 'linear', name: 'Linear', category: 'Project management', detail: 'Read issues, projects, comments and team workflows', url: 'https://mcp.linear.app/mcp/readonly', auth: 'bearer' as const, credential: 'Linear API key with read permission', docs: 'https://linear.app/docs/mcp', note: 'Read-only endpoint; use a restricted API key.' },
    { id: 'supabase', name: 'Supabase', category: 'Database', detail: 'Inspect project schemas, database and platform tools', url: 'https://mcp.supabase.com/mcp?read_only=true', auth: 'bearer' as const, credential: 'Supabase personal access token', docs: 'https://supabase.com/docs/guides/ai-tools/mcp', note: 'Read-only URL preset. Scope to one project before connecting.' },
    { id: 'context7', name: 'Context7', category: 'Documentation', detail: 'Fetch current, version-aware library documentation', url: 'https://mcp.context7.com/mcp', auth: 'bearer' as const, credential: 'Context7 API key (optional for higher limits)', docs: 'https://github.com/upstash/context7', note: 'Anonymous access is available with lower rate limits.' },
    { id: 'deepwiki', name: 'DeepWiki', category: 'Documentation', detail: 'Explore public GitHub repository documentation and architecture', url: 'https://mcp.deepwiki.com/mcp', auth: 'none' as const, credential: '', docs: 'https://docs.devin.ai/work-with-devin/deepwiki-mcp', note: 'Public repositories; no credential required.' },
    { id: 'upstash', name: 'Upstash', category: 'Database & infrastructure', detail: 'Redis, QStash, Workflow, Vector, Search and cloud boxes', url: 'https://mcp.upstash.com/mcp', auth: 'bearer' as const, credential: 'Upstash developer API key as email:API_KEY', docs: 'https://upstash.com/docs/agent-resources/mcp', note: 'Use a read-only API key when possible.' },
    { id: 'neon', name: 'Neon', category: 'Database', detail: 'Manage Postgres projects, branches, schemas and SQL queries', url: 'https://mcp.neon.tech/mcp?category=projects&category=branches&category=endpoints&category=querying&category=schema', auth: 'bearer' as const, credential: 'Neon API key', docs: 'https://github.com/neondatabase/mcp-server-neon', note: 'Use an organization-scoped API key and review write-capable tools.' },
    { id: 'firecrawl', name: 'Firecrawl', category: 'Web research', detail: 'Search, scrape and parse public web pages', url: 'https://mcp.firecrawl.dev/v2/mcp', auth: 'none' as const, credential: '', docs: 'https://github.com/firecrawl/firecrawl-mcp-server', note: 'Keyless tier exposes search, scrape and parse with rate limits.' },
    { id: 'google-maps', name: 'Google Maps', category: 'Maps & places', detail: 'Search places and access Maps grounding tools', url: 'https://mapstools.googleapis.com/mcp', auth: 'x-goog-api-key' as const, credential: 'Google Maps Experience API key', docs: 'https://developers.google.com/maps/ai/maps-experience-agent-tools', note: 'Requires Maps Experience agent tools enabled; restrict the API key.' },
  ];
  const applySuggestion = (item: typeof suggestions[number]) => {
    setForm({ name: item.name, url: item.url, token: '', auth: item.auth });
    document.querySelector('.nf-connector-add')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const connect = async () => {
    if (!form.url.trim()) return;
    setBusy('connect');
    try {
      const result = await post<{ ok: boolean; error?: string; connection?: McpServer }>('/api/mcp', { name: form.name.trim(), url: form.url.trim(), token: form.token.trim(), auth: form.auth });
      if (!result.ok) { toast(result.error || 'Koneksi MCP gagal.'); return; }
      const server = result.connection;
      if (!server) throw new Error('The server did not return a saved connection.');
      setMcps([...mcps, server]);
      setForm({ name: '', url: '', token: '', auth: 'bearer' });
      toast(server.tools.length + ' tools ditemukan.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Koneksi MCP gagal.');
    } finally { setBusy(''); }
  };
  const refresh = async (server: McpServer) => {
    setBusy(server.id);
    try {
      const result = await post<{ ok: boolean; error?: string; connection?: McpServer }>(`/api/mcp/${server.id}/refresh`, {});
      if (!result.ok) { toast(result.error || 'Gagal memperbarui tools.'); return; }
      if (!result.connection) throw new Error('The server did not return refreshed connection data.');
      setMcps(mcps.map((item) => item.id !== server.id ? item : result.connection!));
      toast('Daftar tools diperbarui.');
    } catch (error) { toast(error instanceof Error ? error.message : 'Gagal memperbarui tools.'); }
    finally { setBusy(''); }
  };
  return (
    <Panel title='Connectors' sub='Connect external tool servers to Neftis. MCP servers expose capabilities that can be selected in Plugins.' active='connectors'>
      <section className='nf-connector-hero nf-bento-panel' data-span={12}><div className='nf-connector-hero-icon'><Icon name='network' /></div><div><span className='nf-section-eyebrow'>SUPPORTED CONNECTION</span><h3>Model Context Protocol</h3><p>MCP over HTTPS with JSON or SSE responses. Bearer, X-API-Key and X-Goog-Api-Key authentication.</p></div><span className='nf-connector-protocol'>MCP</span></section>
      <section className='nf-connector-directory nf-bento-panel' data-span={12}>
        <div className='nf-connector-directory-head'><div><span className='nf-section-eyebrow'>CONNECTOR DIRECTORY</span><h3>Recommended services</h3><p>Vendor-maintained remote MCP endpoints. OAuth-only services are not listed until Neftis supports OAuth.</p></div><span>{suggestions.length} templates</span></div>
        <div className='nf-connector-suggestions ws-bento-grid'>
          {suggestions.map((item) => <article key={item.id} className='nf-connector-suggestion nf-bento-card' data-span={4}>
            <div className='nf-connector-suggestion-icon'><Icon name={item.id === 'github' ? 'github' : item.id === 'linear' ? 'layers' : item.id === 'supabase' ? 'database' : item.id === 'context7' || item.id === 'deepwiki' ? 'book-open' : item.id === 'neon' ? 'database' : item.id === 'firecrawl' ? 'globe' : item.id === 'google-maps' ? 'map-pin' : 'server'} /></div>
            <div className='nf-connector-suggestion-copy'><strong>{item.name}</strong><small>{item.detail}</small><code>{item.url}</code><small>{item.note}</small><a href={item.docs} target='_blank' rel='noreferrer'>Setup documentation <Icon name='external-link' /></a></div>
            <button type='button' onClick={() => applySuggestion(item)}>Use endpoint</button>
          </article>)}
        </div>
      </section>
      <div className='nf-connector-list-head' data-span={12}><div><h3>Connected servers</h3><p>{mcps.length} connections · {mcps.reduce((n, server) => n + server.tools.length, 0)} discovered tools</p></div></div>
      {mcps.length === 0 && <div className='nf-empty-state nf-bento-panel' data-span={12}><Icon name='network' /><strong>No connectors yet</strong><span>Add an MCP server endpoint to discover its available tools.</span></div>}
      <div className='nf-connector-list ws-bento-grid' data-span={12}>
        {mcps.map((server) => <article className='nf-connector-card nf-bento-card' data-span={6} key={server.id}>
          <header><span className='nf-connector-server-icon'><Icon name='server' /></span><div><strong>{server.name}</strong><small>{hostOf(server.url)} · {server.tools.length} tools</small></div><Switch on={server.on} label={panelText(locale, 'Enable ') + server.name} onChange={() => setMcps(mcps.map((item) => item.id === server.id ? { ...item, on: !item.on } : item))} /><IconBtn label='Remove connector' onClick={() => setMcps(mcps.filter((item) => item.id !== server.id))}><Icon name='trash' /></IconBtn></header>
          <footer><button type='button' onClick={() => setOpen(open === server.id ? '' : server.id)}><Icon name='list' />{open === server.id ? 'Hide tools' : 'View tools'}</button><button type='button' disabled={busy === server.id} onClick={() => void refresh(server)}>{busy === server.id ? <Spinner /> : <Icon name='refresh' />}Refresh discovery</button></footer>
          {open === server.id && <div className='nf-connector-tools'>{server.tools.map((tool) => <div key={tool.name}><strong>{tool.name}</strong><small>{tool.description || 'No description provided.'}</small></div>)}</div>}
        </article>)}
      </div>
      <section className='nf-connector-add nf-bento-panel' data-span={12}><div className='nf-connector-add-heading'><Icon name='plus' /><div><strong>Add MCP server</strong><small>Remote MCP over HTTPS. Neftis currently supports Bearer, X-API-Key and X-Goog-Api-Key headers.</small></div></div>
        <label>Server URL<input className={field} value={form.url} placeholder='https://your-server.example.com/mcp' inputMode='url' spellCheck={false} onChange={(e) => setForm({ ...form, url: e.target.value })} /></label>
        <label>Display name <span>Optional</span><input className={field} value={form.name} placeholder='e.g. GitHub tools' onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Authentication method<Dropdown value={form.auth} options={[{ value: 'bearer', label: 'Authorization: Bearer' }, { value: 'x-api-key', label: 'X-API-Key header' }, { value: 'x-goog-api-key', label: 'X-Goog-Api-Key header' }, { value: 'none', label: 'No authentication' }]} onChange={(value) => setForm({ ...form, auth: value as 'bearer' | 'x-api-key' | 'x-goog-api-key' | 'none' })} label='Authentication method' fullWidth /></label>{form.auth !== 'none' && <label>{form.auth === 'bearer' ? 'Bearer token' : form.auth === 'x-goog-api-key' ? 'Google API key' : 'API key'} <span>Required for this connection</span><input className={field} type='password' value={form.token} placeholder='Paste connection credential' autoComplete='off' onChange={(e) => setForm({ ...form, token: e.target.value })} /></label>}
        <button type='button' className={primary} disabled={busy === 'connect' || !form.url.trim() || (form.auth !== 'none' && !form.token.trim())} onClick={() => void connect()}>{busy === 'connect' ? <Spinner /> : <Icon name='plug' />}Connect and discover tools</button>
      </section>
    </Panel>
  );
}
