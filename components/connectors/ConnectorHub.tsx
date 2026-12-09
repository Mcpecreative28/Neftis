'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { CONNECTOR_CATEGORIES, CONNECTOR_CATALOG, getConnector } from '@/lib/connectors/catalog';
import type { McpServer } from '@/components/chat/types';
import './connectors.css';

type SavedServer = McpServer;
type Props = { selectedId?: string; servers: SavedServer[]; setServers: Dispatch<SetStateAction<SavedServer[]>> };
const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };

export default function ConnectorHub({ selectedId, servers, setServers }: Props) {
  const { locale } = useLocale();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({ name: '', url: '', token: '', auth: 'bearer' as SavedServer['auth'] });
  const selected = selectedId ? getConnector(selectedId) : undefined;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get('connected') === '1') setNotice('Account authorized. The connector and its tools are ready.');
      const oauth = params.get('oauth');
      if (oauth) {
        setNotice(oauth === 'unsupported'
          ? 'This service does not advertise automatic OAuth. Use its manual token option below.'
          : oauth === 'denied' ? 'Authorization was cancelled by the provider.'
          : oauth === 'rate-limited' ? 'Too many authorization attempts. Try again later.'
          : 'Authorization could not be completed. Check the provider setup or use a manual token.');
        if (oauth === 'unsupported') setShowForm(true);
      }
      if (params.has('connected') || params.has('oauth')) window.history.replaceState({}, '', window.location.pathname);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filtered = useMemo(() => CONNECTOR_CATALOG.filter((item) =>
    (category === 'All' || item.category === category) &&
    (item.name.toLowerCase().includes(query.toLowerCase()) || item.description.toLowerCase().includes(query.toLowerCase()))
  ), [category, query]);
  const linked = (id: string) => servers.filter((server) => server.catalogId === id || (getConnector(id)?.url && server.url === getConnector(id)?.url));
  const selectedServers = selected ? linked(selected.id) : [];
  const applyTemplate = (item: NonNullable<typeof selected>) => {
    setForm({ name: item.name, url: item.url ?? '', token: '', auth: item.auth });
    setShowForm(true);
    setNotice('');
  };
  const connect = async (override?: typeof form) => {
    const current = override ?? form;
    if (!current.url.trim()) return;
    setBusy('connect'); setNotice('');
    try {
      const response = await fetch('/api/mcp', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: current.name.trim(), url: current.url.trim(), token: current.token.trim(), auth: current.auth, catalogId: selected?.id }),
      });
      if (response.status === 401) throw new Error('Sign in to Neftis before connecting an MCP server.');
      const result = await response.json() as { ok: boolean; error?: string; connection?: SavedServer };
      if (!response.ok || !result.ok) throw new Error(result.error || 'Connection failed.');
      const server = result.connection;
      if (!server) throw new Error('The server did not return a saved connection.');
      setServers((current) => [...current, server]);
      setForm({ name: '', url: '', token: '', auth: 'bearer' });
      setShowForm(false);
      setNotice(server.tools.length + ' tools discovered and connected.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Connection failed.');
    } finally { setBusy(''); }
  };
  const refresh = async (server: SavedServer) => {
    setBusy(server.id); setNotice('');
    try {
      const response = await fetch('/api/mcp/' + encodeURIComponent(server.id) + '/refresh', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
      });
      if (response.status === 401) throw new Error('Sign in to Neftis before refreshing a connection.');
      const result = await response.json() as { ok: boolean; error?: string; connection?: SavedServer };
      if (!response.ok || !result.ok) throw new Error(result.error || 'Tool discovery failed.');
      if (!result.connection) throw new Error('The server did not return refreshed connection data.');
      setServers((current) => current.map((entry) => entry.id === server.id ? result.connection! : entry));
      setNotice('Tool discovery refreshed.');
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Refresh failed.'); }
    finally { setBusy(''); }
  };
  const toggleEnabled = async (server: SavedServer) => {
    if (busy) return;
    setBusy('toggle:' + server.id);
    try {
    const response = await fetch('/api/mcp/' + encodeURIComponent(server.id), {
      method: 'PATCH', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: !server.on }),
    });
    if (!response.ok) { setNotice('Could not update connection status.'); return; }
    const data = await response.json() as { connection: SavedServer };
    setServers((current) => current.map((entry) => entry.id === server.id ? data.connection : entry));
    } catch { setNotice('Could not update connection status.'); }
    finally { setBusy(''); }
  };
  const remove = async (id: string) => {
    if (busy) return;
    setBusy('remove:' + id);
    try {
    const response = await fetch('/api/mcp/' + encodeURIComponent(id), { method: 'DELETE', credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) { setNotice('Could not disconnect this connector.'); return; }
    setServers((current) => current.filter((server) => server.id !== id));
    } catch { setNotice('Could not disconnect this connector.'); }
    finally { setBusy(''); }
  };
  const toggleTool = async (serverId: string, toolName: string) => {
    if (busy) return;
    setBusy('tool:' + serverId + ':' + toolName);
    try {
    const server = servers.find((item) => item.id === serverId);
    if (!server) return;
    const enabledTools = server.tools.filter((tool) => tool.name !== toolName ? tool.enabled !== false : tool.enabled === false).map((tool) => tool.name);
    const response = await fetch('/api/mcp/' + encodeURIComponent(serverId), { method: 'PATCH', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabledTools }) });
    if (!response.ok) { setNotice('Could not update enabled tools.'); return; }
    const data = await response.json() as { connection: SavedServer };
    setServers((current) => current.map((item) => item.id === serverId ? data.connection : item));
    } catch { setNotice('Could not update enabled tools.'); }
    finally { setBusy(''); }
  };

  return <section className="ch-page">
    <header className="ch-top">
      <div><div className="ch-kicker">NEFTIS / INTEGRATIONS</div><h1>{selected ? selected.name : 'Connector directory'}</h1><p>{selected ? selected.description : 'Connect the services you use. Browse the directory, inspect integration details and manage discovered tools.'}</p></div>
      {selected && <Link href="/connectors" className="ch-back">← All connectors</Link>}
    </header>

    {selected ? <section className="ch-detail">
      <div className="ch-detail-main">
        <div className="ch-brand"><span>{selected.name.slice(0,2).toUpperCase()}</span><div><small>{selected.category}</small><h2>{selected.name}</h2></div><span className={selected.status === 'ready' ? 'ch-status ready' : 'ch-status'}>{selected.status === 'ready' ? 'MCP template' : 'Directory listing'}</span></div>
        <p className="ch-description">{selected.description}</p>
        <div className="ch-facts"><div><small>Connection type</small><strong>{selected.status === 'ready' ? 'Remote MCP · HTTPS' : 'Custom endpoint required'}</strong></div><div><small>Authentication</small><strong>{selected.status === 'ready' ? selected.oauth ? 'OAuth · account authorization' : selected.auth === 'none' ? 'No auth' : selected.auth === 'bearer' ? 'Bearer token' : selected.auth === 'x-api-key' ? 'X-API-Key' : 'Google API key header' : 'Depends on provider'}</strong></div><div><small>Neftis support</small><strong>{selected.status === 'ready' ? selected.oauth ? 'OAuth authorization' : 'Template available' : 'Not yet verified'}</strong></div></div>
        {selected.status === 'ready' ? <div className="ch-endpoint"><small>Official remote endpoint</small><code>{selected.url}</code><p>{selected.note}</p><div className="ch-connect-actions">{selected.oauth ? <button className="ch-primary" onClick={() => window.location.assign('/api/mcp/oauth/start?url=' + encodeURIComponent(selected.url ?? '') + '&catalogId=' + encodeURIComponent(selected.id))}>Authorize with {selected.name} <span>↗</span></button> : selected.auth === 'none' ? <button className="ch-primary" onClick={() => void connect({ name: selected.name, url: selected.url ?? '', token: '', auth: 'none' })}>Connect now <span>↗</span></button> : <button className="ch-primary" onClick={() => applyTemplate(selected)}>Use connection template</button>}<button onClick={() => applyTemplate(selected)}>Manual setup</button></div></div> : <div className="ch-unavailable"><strong>Custom endpoint needed</strong><p>{selected.id === 'cognee' ? 'Cognee Cloud requires a Cognee API key and a running MCP server. Deploy Cognee with Streamable HTTP at /mcp (for example, --transport http --path /mcp), configure COGNEE_SERVICE_URL and COGNEE_API_KEY on that server, then add its HTTPS endpoint here. Put it behind an authenticated reverse proxy; never expose an unauthenticated public MCP endpoint or put the API key in its URL. Neftis can then discover remember, recall and forget.' : 'This service is listed for discovery, but Neftis does not have a verified official MCP endpoint and authentication preset for it yet. Use the provider’s official integration documentation before adding a server URL.'}</p><a href={selected.website} target="_blank" rel="noreferrer">Visit official website ↗</a><button onClick={() => { setForm({ name: selected.name, url: '', token: '', auth: 'bearer' }); setShowForm(true); }}>Add a custom MCP endpoint</button></div>}
        <div className="ch-links">{selected.website && <a href={selected.website} target="_blank" rel="noreferrer">Official website ↗</a>}{selected.docs && <a href={selected.docs} target="_blank" rel="noreferrer">MCP setup guide ↗</a>}</div>
      </div>
      <aside className="ch-detail-side"><h3>Connection overview</h3><div className="ch-side-stat"><strong>{selectedServers.length}</strong><span>Saved connections</span></div><div className="ch-side-stat"><strong>{selectedServers.reduce((n,s)=>n+s.tools.length,0)}</strong><span>Discovered tools</span></div><div className="ch-side-stat"><strong>{selectedServers.reduce((n,s)=>n+s.tools.filter(t=>t.enabled!==false).length,0)}</strong><span>Enabled tools</span></div></aside>
      {showForm && <section className="ch-form"><div className="ch-section-head"><div><small>SETUP</small><h3>Connect {selected.name}</h3></div><button className="ch-text-button" onClick={() => setShowForm(false)}>Close</button></div>
        <label>Server URL<input value={form.url} onChange={(e)=>setForm({...form,url:e.target.value})} placeholder="https://service.example.com/mcp" /></label>
        <label>Display name<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></label>
        <label>Authentication<select value={form.auth} onChange={(e)=>setForm({...form,auth:e.target.value as SavedServer['auth']})}><option value="bearer">Authorization: Bearer</option><option value="x-api-key">X-API-Key</option><option value="x-goog-api-key">X-Goog-Api-Key</option><option value="none">No authentication</option></select></label>
        {form.auth !== 'none' && <label>Credential<input type="password" autoComplete="off" value={form.token} onChange={(e)=>setForm({...form,token:e.target.value})} placeholder="Paste token or API key" /></label>}
        <button className="ch-primary" disabled={busy==='connect'||!form.url.trim()||(form.auth!=='none'&&!form.token.trim())} onClick={()=>void connect()}>{busy==='connect'?'Connecting…':'Connect and discover tools'}</button>
      </section>}
      <section className="ch-connected">
        <div className="ch-section-head"><div><small>LIVE CONNECTION DATA</small><h3>Connected instances</h3></div><span>{selectedServers.length} saved</span></div>
        {selectedServers.length===0 ? <div className="ch-empty">No account connection exists for {selected.name} yet.</div> : selectedServers.map((server)=><article className="ch-instance" key={server.id}>
          <div className="ch-instance-head"><div><strong>{server.name}</strong><small>{host(server.url)} · {server.tools.length} tools</small></div><span className={server.on?'ch-status ready':'ch-status'}>{server.on?'Enabled':'Paused'}</span></div>
          <div className="ch-instance-actions"><button disabled={Boolean(busy)} onClick={()=>void toggleEnabled(server)}>{busy === 'toggle:' + server.id ? 'Saving…' : server.on?'Pause':'Enable'}</button><button disabled={busy===server.id} onClick={()=>void refresh(server)}>{busy===server.id?'Refreshing…':'Refresh tools'}</button><button disabled={Boolean(busy)} onClick={()=>remove(server.id)}>{busy === 'remove:' + server.id ? 'Disconnecting…' : 'Disconnect'}</button></div>
          <div className="ch-tool-list">{server.tools.map((tool)=><div className="ch-tool" key={tool.name}><div><strong>{tool.name}</strong><small>{tool.description||'No description supplied.'}</small></div><button disabled={Boolean(busy)} aria-pressed={tool.enabled!==false} onClick={()=>toggleTool(server.id,tool.name)}>{busy === 'tool:' + server.id + ':' + tool.name ? 'Saving…' : tool.enabled===false?'Disabled':'Enabled'}</button></div>)}</div>
        </article>)}
      </section>
    </section> : <>
      <section className="ch-overview"><div><small>DIRECTORY</small><strong>{CONNECTOR_CATALOG.length}</strong><span>services listed</span></div><div><small>READY TEMPLATES</small><strong>{CONNECTOR_CATALOG.filter(x=>x.status==='ready').length}</strong><span>official MCP presets</span></div><div><small>CONNECTED</small><strong>{servers.length}</strong><span>saved instances</span></div><div><small>TOOLS</small><strong>{servers.reduce((n,s)=>n+s.tools.length,0)}</strong><span>discovered from servers</span></div></section>
      <div className="ch-toolbar"><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search services, categories…" aria-label="Search connectors" /><select value={category} onChange={(e)=>setCategory(e.target.value)} aria-label="Filter category">{CONNECTOR_CATEGORIES.map((item)=><option key={item}>{item}</option>)}</select></div>
      <div className="ch-grid">{filtered.map((item)=><Link className="ch-card" href={'/connectors/'+item.id} key={item.id}>
        <div className="ch-card-top"><span className="ch-monogram">{item.name.slice(0,2).toUpperCase()}</span><span className={item.status==='ready'?'ch-status ready':'ch-status'}>{item.status==='ready'?'Ready':'Listed'}</span></div>
        <strong>{item.name}</strong><small>{item.category}</small><p>{item.description}</p><span className="ch-card-foot">{linked(item.id).length ? linked(item.id).length+' connected' : item.status==='ready'?'Configure connector':'View integration details'} <b>↗</b></span>
      </Link>)}</div>
      <section className="ch-connected ch-global-connected"><div className="ch-section-head"><div><small>YOUR WORKSPACE</small><h3>Connected instances</h3></div><span>{servers.length} saved to your account</span></div>
        {servers.length===0 ? <div className="ch-empty">Your connected MCP servers will appear here with their discovered tools and connection controls.</div> : servers.map((server)=><article className="ch-instance" key={server.id}><div className="ch-instance-head"><div><strong>{server.name}</strong><small>{host(server.url)} · {server.tools.length} discovered tools</small></div><span className={server.on?'ch-status ready':'ch-status'}>{server.on?'Enabled':'Paused'}</span></div><div className="ch-instance-actions"><button onClick={()=>void toggleEnabled(server)}>{server.on?'Pause':'Enable'}</button><button disabled={busy===server.id} onClick={()=>void refresh(server)}>{busy===server.id?'Refreshing…':'Refresh tools'}</button><button onClick={()=>remove(server.id)}>Disconnect</button></div><div className="ch-tool-list">{server.tools.slice(0,8).map((tool)=><div className="ch-tool" key={tool.name}><div><strong>{tool.name}</strong><small>{tool.description||'No description supplied.'}</small></div><button aria-pressed={tool.enabled!==false} onClick={()=>toggleTool(server.id,tool.name)}>{tool.enabled===false?'Disabled':'Enabled'}</button></div>)}</div>{server.tools.length>8&&<small className="ch-more-tools">+{server.tools.length-8} more tools · full list on its connector detail page</small>}</article>)}
      </section>
    </>}
    {notice && <div className="ch-notice" role="status">{notice}</div>}
  </section>;
}
