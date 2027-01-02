'use client';

import { useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import Link from 'next/link';
import { Icon } from '../icons';
import { Panel, Switch } from '../ui';
import type { McpServer, Prefs } from '../types';
import { panelText } from './shared';
import { BUILTIN_PLUGINS as builtins } from '@/lib/plugins/catalog';

export function PluginsPanel({ mcps, setMcps, prefs, setPrefs, toast }: { mcps: McpServer[]; setMcps: (m: McpServer[]) => void; prefs: Prefs; setPrefs: (p: Prefs) => void; toast: (message: string) => void }) {
  const { locale } = useLocale();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [busy, setBusy] = useState('');
  const enabled = prefs.builtinPlugins ?? [];
  const externalCount = mcps.reduce((count, server) => count + server.tools.length, 0);
  const total = builtins.length + externalCount;
  const active = builtins.filter((plugin) => enabled.includes(plugin.id)).length + mcps.reduce((count, server) => count + (server.on ? server.tools.filter((tool) => tool.enabled !== false).length : 0), 0);
  const normalized = query.trim().toLowerCase();
  const visibleBuiltins = builtins.filter((plugin) =>
    (category === 'All' || category === plugin.category) &&
    (!normalized || (plugin.name + ' ' + plugin.detail).toLowerCase().includes(normalized)));
  const visibleServers = mcps.map((server) => ({
    ...server,
    tools: server.tools.filter((tool) => (category === 'All' || category === 'Connected') &&
      (!normalized || (tool.name + ' ' + tool.description + ' ' + server.name).toLowerCase().includes(normalized))),
  })).filter((server) => server.tools.length > 0);
  const toggleBuiltin = (id: string) => setPrefs({ ...prefs, builtinPlugins: enabled.includes(id) ? enabled.filter((item) => item !== id) : [...enabled, id] });
  const toggleServer = async (server: McpServer) => {
    if (busy) return;
    setBusy(server.id);
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(server.id), {
        method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: !server.on }),
      });
      const result = await response.json() as { connection?: McpServer; error?: string };
      if (!response.ok || !result.connection) throw new Error(result.error || 'Could not update connector.');
      setMcps(mcps.map((item) => item.id === server.id ? result.connection! : item));
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update connector.');
    } finally { setBusy(''); }
  };
  const toggleTool = async (server: McpServer, toolName: string) => {
    if (busy) return;
    const enabledTools = server.tools.filter((tool) => tool.name !== toolName ? tool.enabled !== false : tool.enabled === false).map((tool) => tool.name);
    setBusy(server.id + ':' + toolName);
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(server.id), {
        method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabledTools }),
      });
      const result = await response.json() as { connection?: McpServer; error?: string };
      if (!response.ok || !result.connection) throw new Error(result.error || 'Could not update tool.');
      setMcps(mcps.map((item) => item.id === server.id ? result.connection! : item));
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update tool.');
    } finally { setBusy(''); }
  };
  const filters = ['All', 'Utility', 'Developer', 'Connected'];
  return (
    <Panel title={panelText(locale, 'Plugins')} sub={panelText(locale, 'Tools available to the assistant during a conversation.')} active='plugins'>
      <section className='nf-plugin-hero nf-bento-panel' data-span={12}>
        <div className='nf-plugin-hero-mark'><Icon name='puzzle' /></div>
        <div><span className='nf-section-eyebrow'>{panelText(locale, 'TOOL WORKSPACE')}</span><h3>{panelText(locale, 'Extend what Neftis can do')}</h3><p>{panelText(locale, 'Enable built-ins or connect services to expose their tools.')}</p></div>
        <Link href='/connectors' className='nf-plugin-add-link'><Icon name='plus' />{panelText(locale, 'Connect')}</Link>
      </section>
      <div className='nf-plugin-metrics nf-bento-panel' data-span={12}>
        <div><strong>{total}</strong><span>{panelText(locale, 'Available')}</span></div>
        <div><strong>{active}</strong><span>{panelText(locale, 'Enabled')}</span></div>
        <div><strong>{mcps.filter((server) => server.on).length}</strong><span>{panelText(locale, 'Connected')}</span></div>
      </div>
      <label className='nf-plugin-search nf-bento-card' data-span={8}><Icon name='search' /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={panelText(locale, 'Search tools and plugins')} aria-label={panelText(locale, 'Search tools and plugins')} /></label>
      <div className='nf-plugin-filters nf-bento-card' data-span={4} role='group' aria-label={panelText(locale, 'Filter plugins')}>
        {filters.map((filter) => <button type='button' key={filter} aria-pressed={category === filter} onClick={() => setCategory(filter)}>{panelText(locale, filter)}</button>)}
      </div>
      {(category === 'All' || category === 'Utility' || category === 'Developer') && visibleBuiltins.length > 0 && (
        <section className='nf-plugin-group nf-bento-panel' data-span={12}>
          <header><div><strong>{panelText(locale, 'Neftis tools')}</strong><small>{visibleBuiltins.length} {panelText(locale, 'tools')} · {panelText(locale, 'Run in the Neftis runtime')}</small></div><span className='nf-plugin-source-tag'>{panelText(locale, 'BUILT-IN')}</span></header>
          <div className='nf-plugin-grid ws-bento-grid'>
            {visibleBuiltins.map((plugin) => <article className='nf-plugin-card nf-bento-card' data-span={6} key={plugin.id}>
              <span className='nf-plugin-tool-icon'><Icon name={plugin.icon} /></span>
              <div className='nf-plugin-card-copy'><strong>{plugin.name}</strong><small>{plugin.detail}</small><span>{plugin.category}</span></div>
              <Switch on={enabled.includes(plugin.id)} label={'Enable ' + plugin.name} onChange={() => toggleBuiltin(plugin.id)} />
            </article>)}
          </div>
        </section>
      )}
      {(category === 'All' || category === 'Connected') && visibleServers.map((server) => (
        <section className='nf-plugin-group nf-bento-panel' data-span={12} key={server.id} aria-busy={busy === server.id}>
          <header><div><strong>{server.name}</strong><small>{server.tools.length} {panelText(locale, 'tools')} · {panelText(locale, server.on ? 'Connected' : 'Paused')}</small></div><div className='nf-plugin-server-actions'><Switch on={server.on} label={'Enable ' + server.name} onChange={() => void toggleServer(server)} /><Link href='/connectors'>{panelText(locale, 'Manage')}</Link></div></header>
          <div className='nf-plugin-grid'>
            {server.tools.map((tool) => <article className='nf-plugin-card nf-bento-card' data-span={6} key={tool.name} aria-busy={busy === server.id + ':' + tool.name}>
              <span className='nf-plugin-tool-icon'><Icon name='terminal' /></span>
              <div className='nf-plugin-card-copy'><strong>{tool.name}</strong><small>{tool.description || panelText(locale, 'No description provided by the server.')}</small><span>{server.name}</span></div>
              <Switch on={tool.enabled !== false} label={panelText(locale, 'Enable ') + tool.name} onChange={() => void toggleTool(server, tool.name)} />
            </article>)}
          </div>
        </section>
      ))}
      {visibleBuiltins.length === 0 && visibleServers.length === 0 && !(mcps.length === 0 && category === 'Connected') && <div className='nf-empty-state nf-bento-panel' data-span={12}><Icon name='search' /><strong>{panelText(locale, 'No matching tools')}</strong><span>{panelText(locale, 'Try another search or category.')}</span></div>}
      {mcps.length === 0 && category === 'Connected' && <div className='nf-empty-state nf-bento-panel' data-span={12}><Icon name='network' /><strong>{panelText(locale, 'No connected tools yet')}</strong><span>{panelText(locale, 'Add a service from the connector directory.')}</span><Link href='/connectors'>{panelText(locale, 'Browse connectors')} <Icon name='arrow-right' /></Link></div>}
    </Panel>
  );
}
