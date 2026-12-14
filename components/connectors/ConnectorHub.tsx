'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import { CONNECTOR_CATEGORIES, CONNECTOR_CATALOG, getConnector } from '@/lib/connectors/catalog';
import { useLocale } from '@/components/i18n/LocaleProvider';
import type { McpServer } from '@/components/chat/types';
import { Icon } from '@/components/chat/icons';
import { BentoGrid, BentoPanel, WorkspacePageHeader } from '@/components/workspace/WorkspaceShell';
import './connectors.css';


const connectorId: Record<string, string> = {
  'NEFTIS / INTEGRATIONS':'NEFTIS / INTEGRASI','SEMANTIC MEMORY':'MEMORI SEMANTIK','Cognee Cloud memory bridge':'Jembatan memori Cognee Cloud','Connect a private knowledge graph to Neftis for semantic recall and memory tools.':'Hubungkan knowledge graph pribadi ke Neftis untuk pencarian semantik dan alat memori.','Not connected':'Belum terhubung','saved connections':'koneksi tersimpan','1. Deploy Cognee MCP':'1. Deploy server Cognee MCP','2. Configure the service URL and API key on the Cognee host.':'2. Atur service URL dan API key pada server Cognee.','3. Add the public HTTPS /mcp endpoint below.':'3. Tambahkan endpoint HTTPS /mcp di bawah.','Keep the endpoint behind authentication. Never place the API key in the URL or expose an unauthenticated MCP server.':'Lindungi endpoint dengan autentikasi. Jangan letakkan API key di URL atau membuka server MCP tanpa autentikasi.','Connector directory':'Direktori konektor','Connect the services you use. Browse the directory, inspect integration details and manage discovered tools.':'Hubungkan layanan yang kamu gunakan. Jelajahi direktori, lihat detail integrasi, dan kelola alat yang ditemukan.',
  'All connectors':'Semua konektor','MCP template':'Template MCP','Directory listing':'Daftar direktori','Connection type':'Jenis koneksi','Remote MCP · HTTPS':'MCP jarak jauh · HTTPS','Custom endpoint required':'Perlu endpoint khusus','Authentication':'Autentikasi','OAuth · account authorization':'OAuth · otorisasi akun','No auth':'Tanpa autentikasi','Bearer token':'Token Bearer','X-API-Key':'X-API-Key','Google API key header':'Header API key Google','Depends on provider':'Tergantung provider','Neftis support':'Dukungan Neftis','OAuth authorization':'Otorisasi OAuth','Template available':'Template tersedia','Not yet verified':'Belum diverifikasi','Official remote endpoint':'Endpoint resmi','Authorize with ':'Otorisasi dengan ','Connect now':'Hubungkan sekarang','Use connection template':'Gunakan template koneksi','Manual setup':'Pengaturan manual','Connect without account':'Hubungkan tanpa akun','Custom endpoint needed':'Perlu endpoint khusus','Visit official website ↗':'Kunjungi situs resmi ↗','MCP setup guide ↗':'Panduan pengaturan MCP ↗','No authentication':'Tanpa autentikasi','No account connection exists for ':'Belum ada koneksi akun untuk ','yet.':'saat ini.','Add a custom MCP endpoint':'Tambahkan endpoint MCP khusus',
  'Connection overview':'Ringkasan koneksi','Saved connections':'Koneksi tersimpan','Discovered tools':'Alat ditemukan','Enabled tools':'Alat aktif','SETUP':'PENGATURAN','Connect ':'Hubungkan ','Close':'Tutup','Server URL':'URL server','Display name':'Nama tampilan','Authorization: Bearer':'Authorization: Bearer','Credential':'Kredensial','Paste token or API key':'Tempel token atau API key','Connect and discover tools':'Hubungkan dan temukan alat','Connecting…':'Menghubungkan…','LIVE CONNECTION DATA':'DATA KONEKSI AKTIF','Connected instances':'Koneksi aktif','saved':'tersimpan','Refreshing…':'Memperbarui…','Refresh tools':'Perbarui alat','Disconnect':'Putuskan koneksi','Disconnecting…':'Memutus koneksi…','Pause':'Jeda','Enable':'Aktifkan','Saving…':'Menyimpan…','Paused':'Dijeda','Enabled':'Aktif','Disabled':'Nonaktif','No description supplied.':'Tidak ada deskripsi.','DIRECTORY':'DIREKTORI','services listed':'layanan terdaftar','READY TEMPLATES':'TEMPLATE SIAP PAKAI','official MCP presets':'preset MCP resmi','CONNECTED':'TERHUBUNG','saved instances':'koneksi tersimpan','TOOLS':'ALAT','discovered from servers':'ditemukan dari server','Search services, categories…':'Cari layanan atau kategori…','Filter category':'Filter kategori','Ready':'Siap','Listed':'Terdaftar','connected':'terhubung','Configure connector':'Atur konektor','View integration details':'Lihat detail integrasi','YOUR WORKSPACE':'RUANG KERJAMU','saved to your account':'tersimpan di akunmu','Your connected MCP servers will appear here with their discovered tools and connection controls.':'Server MCP yang terhubung akan tampil di sini bersama alat dan kontrolnya.','Could not update connection status.':'Status koneksi tidak dapat diperbarui.','Could not disconnect this connector.':'Konektor tidak dapat diputus.','Could not update enabled tools.':'Status alat tidak dapat diperbarui.','Account authorized. The connector and its tools are ready.':'Akun berhasil diotorisasi. Konektor dan alatnya siap.','This service does not advertise automatic OAuth. Use its manual token option below.':'Layanan ini tidak menyediakan OAuth otomatis. Gunakan opsi token manual di bawah.','Authorization was cancelled by the provider.':'Otorisasi dibatalkan oleh provider.','Too many authorization attempts. Try again later.':'Terlalu banyak percobaan otorisasi. Coba lagi nanti.','Authorization could not be completed. Check the provider setup or use a manual token.':'Otorisasi gagal diselesaikan. Periksa pengaturan provider atau gunakan token manual.',
};
function connectorText(locale: 'id' | 'en', value: string) {
  if (locale === 'id') return connectorId[value] ?? value;
  const direct = Object.keys(connectorId).find((key) => key === value);
  if (direct) return direct;
  return Object.entries(connectorId).find(([, translated]) => translated === value)?.[0] ?? value;
}

type SavedServer = McpServer;
type Props = { selectedId?: string; servers: SavedServer[]; setServers: Dispatch<SetStateAction<SavedServer[]>> };
const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };

export default function ConnectorHub({ selectedId, servers, setServers }: Props) {
  const { locale } = useLocale();
  const beginOAuth = (url: string) => {
    // OAuth must leave the SPA so the provider's redirect and callback can complete in the browser.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(url);
  };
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
    <WorkspacePageHeader
      eyebrow={connectorText(locale, 'NEFTIS / INTEGRATIONS')}
      title={selected ? selected.name : connectorText(locale, 'Connector directory')}
      description={selected ? selected.description : connectorText(locale, 'Connect the services you use. Browse the directory, inspect integration details and manage discovered tools.')}
      actions={selected ? <Link href="/connectors" className="ch-back">← {connectorText(locale, 'All connectors')}</Link> : undefined}
    />

    {selected ? <section className={'ch-detail' + (selected.id === 'cognee' ? ' ch-detail-cognee' : '')}>
      {selected.id === 'cognee' && <div className='ch-cognee-hero'><span className='ch-cognee-hero-mark'><Icon name='network' /></span><div className='ch-cognee-hero-copy'><small>{connectorText(locale, 'SEMANTIC MEMORY')}</small><h2>{connectorText(locale, 'Cognee Cloud memory bridge')}</h2><p>{connectorText(locale, 'Connect a private knowledge graph to Neftis for semantic recall and memory tools.')}</p><span>{selectedServers.length ? selectedServers.length + ' ' + connectorText(locale, 'saved connections') : connectorText(locale, 'Not connected')}</span></div><span className={'ch-cognee-status' + (selectedServers.some((server) => server.on) ? ' is-on' : '')}>{selectedServers.some((server) => server.on) ? connectorText(locale, 'Enabled') : connectorText(locale, 'Paused')}</span></div>}
      <div className="ch-detail-main ws-bento-panel">
        <div className="ch-brand"><span>{selected.name.slice(0,2).toUpperCase()}</span><div><small>{selected.category}</small><h2>{selected.name}</h2></div><span className={selected.status === 'ready' ? 'ch-status ready' : 'ch-status'}>{connectorText(locale, selected.status === 'ready' ? 'MCP template' : 'Directory listing')}</span></div>
        <p className="ch-description">{selected.description}</p>
        <div className="ch-facts"><div><small>{connectorText(locale, 'Connection type')}</small><strong>{connectorText(locale, selected.status === 'ready' ? 'Remote MCP · HTTPS' : 'Custom endpoint required')}</strong></div><div><small>{connectorText(locale, 'Authentication')}</small><strong>{connectorText(locale, selected.status === 'ready' ? selected.oauth ? 'OAuth · account authorization' : selected.auth === 'none' ? 'No auth' : selected.auth === 'bearer' ? 'Bearer token' : selected.auth === 'x-api-key' ? 'X-API-Key' : 'Google API key header' : 'Depends on provider')}</strong></div><div><small>{connectorText(locale, 'Neftis support')}</small><strong>{connectorText(locale, selected.status === 'ready' ? selected.oauth ? 'OAuth authorization' : 'Template available' : 'Not yet verified')}</strong></div></div>
        {selected.status === 'ready' ? <div className="ch-endpoint"><small>{connectorText(locale, 'Official remote endpoint')}</small><code>{selected.url}</code><p>{selected.note}</p><div className="ch-connect-actions" >{selected.oauth ? <button className="ch-primary" onClick={() => beginOAuth('/api/mcp/oauth/start?url=' + encodeURIComponent(selected.url ?? '') + '&catalogId=' + encodeURIComponent(selected.id))}>{connectorText(locale, 'Authorize with ')}{selected.name} <span>↗</span></button> : selected.auth === 'none' ? <button className="ch-primary" onClick={() => void connect({ name: selected.name, url: selected.url ?? '', token: '', auth: 'none' })} >{connectorText(locale, 'Connect now')} <span>↗</span></button> : <button className="ch-primary" onClick={() => applyTemplate(selected)}>{connectorText(locale, 'Use connection template')}</button>}<button onClick={() => applyTemplate(selected)} >{connectorText(locale, 'Manual setup')}</button></div></div> : <div className="ch-unavailable"><strong>{connectorText(locale, 'Custom endpoint needed')}</strong>{selected.id === 'cognee' ? <div className='ch-cognee-setup'><p>Cognee Cloud requires your own Cognee API key and a running MCP server. Neftis connects to that server; it does not host the Cognee service.</p><ol><li>{connectorText(locale, '1. Deploy Cognee MCP')} <code>--transport http --path /mcp</code></li><li>{connectorText(locale, '2. Configure the service URL and API key on the Cognee host.')}</li><li>{connectorText(locale, '3. Add the public HTTPS /mcp endpoint below.')}</li></ol><p className='ch-security-note'>{connectorText(locale, 'Keep the endpoint behind authentication. Never place the API key in the URL or expose an unauthenticated MCP server.')}</p></div> : <p>This service is listed for discovery, but Neftis does not have a verified official MCP endpoint and authentication preset for it yet. Use the provider’s official integration documentation before adding a server URL.</p>}<a href={selected.website} target="_blank" rel="noreferrer">{connectorText(locale, 'Visit official website ↗')}</a><button onClick={() => { setForm({ name: selected.name, url: '', token: '', auth: 'bearer' }); setShowForm(true); }}>Add a custom MCP endpoint</button></div>}
        <div className="ch-links">{selected.website && <a href={selected.website} target="_blank" rel="noreferrer">Official website ↗</a>}{selected.docs && <a href={selected.docs} target="_blank" rel="noreferrer">{connectorText(locale, 'MCP setup guide ↗')}</a>}</div>
      </div>
      <aside className="ch-detail-side ws-bento-panel"><h3>{connectorText(locale, 'Connection overview')}</h3><div className="ch-side-stat"><strong>{selectedServers.length}</strong><span>{connectorText(locale, 'Saved connections')}</span></div><div className="ch-side-stat"><strong>{selectedServers.reduce((n,s)=>n+s.tools.length,0)}</strong><span>{connectorText(locale, 'Discovered tools')}</span></div><div className="ch-side-stat"><strong>{selectedServers.reduce((n,s)=>n+s.tools.filter(t=>t.enabled!==false).length,0)}</strong><span>{connectorText(locale, 'Enabled tools')}</span></div></aside>
      {showForm && <section className="ch-form ws-bento-panel"><div className="ch-section-head"><div><small>{connectorText(locale, 'SETUP')}</small><h3>{connectorText(locale, 'Connect ')}{selected.name}</h3></div><button className="ch-text-button" onClick={() => setShowForm(false)} >{connectorText(locale, 'Close')}</button></div>
        <label>{connectorText(locale, 'Server URL')}<input value={form.url} onChange={(e)=>setForm({...form,url:e.target.value})} placeholder="https://service.example.com/mcp" /></label>
        <label>{connectorText(locale, 'Display name')}<input value={form.name} onChange={(e)=>setForm({...form,name:e.target.value})} /></label>
        <label>{connectorText(locale, 'Authentication')}<select value={form.auth} onChange={(e)=>setForm({...form,auth:e.target.value as SavedServer['auth']})}><option value="bearer">{connectorText(locale, 'Authorization: Bearer')}</option><option value="x-api-key">X-API-Key</option><option value="x-goog-api-key">X-Goog-Api-Key</option><option value="none">No authentication</option></select></label>
        {form.auth !== 'none' && <label>{connectorText(locale, 'Credential')}<input type="password" autoComplete="off" value={form.token} onChange={(e)=>setForm({...form,token:e.target.value})} placeholder={connectorText(locale, 'Paste token or API key')} /></label>}
        <button className="ch-primary" disabled={busy==='connect'||!form.url.trim()||(form.auth!=='none'&&!form.token.trim())} onClick={()=>void connect()} >{busy==='connect'?connectorText(locale, 'Connecting…'):connectorText(locale, 'Connect and discover tools')}</button>
      </section>}
      <section className="ch-connected ws-bento-panel">
        <div className="ch-section-head"><div><small>{connectorText(locale, 'LIVE CONNECTION DATA')}</small><h3>{connectorText(locale, 'Connected instances')}</h3></div><span>{selectedServers.length} saved</span></div>
        {selectedServers.length===0 ? <div className="ch-empty">{connectorText(locale, 'No account connection exists for ')}{selected.name} {connectorText(locale, 'yet.')}</div> : selectedServers.map((server)=><article className="ch-instance" key={server.id}>
          <div className="ch-instance-head"><div><strong>{server.name}</strong><small>{host(server.url)} · {server.tools.length} {connectorText(locale, 'Discovered tools')}</small></div><span className={server.on?'ch-status ready':'ch-status'}>{connectorText(locale, server.on?'Enabled':'Paused')}</span></div>
          <div className="ch-instance-actions"><button disabled={Boolean(busy)} onClick={()=>void toggleEnabled(server)}>{busy === 'toggle:' + server.id ? connectorText(locale, 'Saving…') : connectorText(locale, server.on?'Pause':'Enable')}</button><button disabled={busy===server.id} onClick={()=>void refresh(server)}>{busy===server.id?connectorText(locale, 'Refreshing…'):connectorText(locale, 'Refresh tools')}</button><button disabled={Boolean(busy)} onClick={()=>remove(server.id)}>{busy === 'remove:' + server.id ? connectorText(locale, 'Disconnecting…') : connectorText(locale, 'Disconnect')}</button></div>
          <div className="ch-tool-list">{server.tools.map((tool)=><div className="ch-tool" key={tool.name}><div><strong>{tool.name}</strong><small>{tool.description||connectorText(locale, 'No description supplied.')}</small></div><button disabled={Boolean(busy)} aria-pressed={tool.enabled!==false} onClick={()=>toggleTool(server.id,tool.name)}>{busy === 'tool:' + server.id + ':' + tool.name ? connectorText(locale, 'Saving…') : connectorText(locale, tool.enabled===false?'Disabled':'Enabled')}</button></div>)}</div>
        </article>)}
      </section>
    </section> : <>
      <BentoGrid className="ch-overview">
        <BentoPanel span={3} className="ch-overview-item"><small>{connectorText(locale, 'DIRECTORY')}</small><strong>{CONNECTOR_CATALOG.length}</strong><span>{connectorText(locale, 'services listed')}</span></BentoPanel>
        <BentoPanel span={3} className="ch-overview-item"><small>{connectorText(locale, 'READY TEMPLATES')}</small><strong>{CONNECTOR_CATALOG.filter(x=>x.status==='ready').length}</strong><span>{connectorText(locale, 'official MCP presets')}</span></BentoPanel>
        <BentoPanel span={3} className="ch-overview-item"><small>{connectorText(locale, 'CONNECTED')}</small><strong>{servers.length}</strong><span>{connectorText(locale, 'saved instances')}</span></BentoPanel>
        <BentoPanel span={3} className="ch-overview-item"><small>{connectorText(locale, 'TOOLS')}</small><strong>{servers.reduce((n,s)=>n+s.tools.length,0)}</strong><span>{connectorText(locale, 'discovered from servers')}</span></BentoPanel>
      </BentoGrid>
      <div className="ch-toolbar"><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder={connectorText(locale, 'Search services, categories…')} aria-label={connectorText(locale, 'Search services, categories…')} /><select value={category} onChange={(e)=>setCategory(e.target.value)} aria-label={connectorText(locale, 'Filter category')}>{CONNECTOR_CATEGORIES.map((item)=><option key={item}>{item}</option>)}</select></div>
      <BentoGrid className="ch-grid">{filtered.map((item)=><Link className="ch-card ws-bento-card" data-span={4} href={'/connectors/'+item.id} key={item.id}>
        <div className="ch-card-top"><span className="ch-monogram">{item.name.slice(0,2).toUpperCase()}</span><span className={item.status==='ready'?'ch-status ready':'ch-status'}>{connectorText(locale, item.status==='ready'?'Ready':'Listed')}</span></div>
        <strong>{item.name}</strong><small>{item.category}</small><p>{item.description}</p><span className="ch-card-foot">{linked(item.id).length ? linked(item.id).length+' connected' : connectorText(locale, item.status==='ready'?'Configure connector':'View integration details')} <b>↗</b></span>
      </Link>)}</BentoGrid>
      <section className="ch-connected ch-global-connected ws-bento-panel"><div className="ch-section-head"><div><small>{connectorText(locale, 'YOUR WORKSPACE')}</small><h3>{connectorText(locale, 'Connected instances')}</h3></div><span>{servers.length} {connectorText(locale, 'saved to your account')}</span></div>
        {servers.length===0 ? <div className="ch-empty">Your connected MCP servers will appear here with their discovered tools and connection controls.</div> : servers.map((server)=><article className="ch-instance" key={server.id}><div className="ch-instance-head"><div><strong>{server.name}</strong><small>{host(server.url)} · {server.tools.length} discovered tools</small></div><span className={server.on?'ch-status ready':'ch-status'}>{server.on?'Enabled':'Paused'}</span></div><div className="ch-instance-actions"><button onClick={()=>void toggleEnabled(server)}>{server.on?'Pause':'Enable'}</button><button disabled={busy===server.id} onClick={()=>void refresh(server)}>{busy===server.id?'Refreshing…':'Refresh tools'}</button><button onClick={()=>remove(server.id)}>Disconnect</button></div><div className="ch-tool-list">{server.tools.slice(0,8).map((tool)=><div className="ch-tool" key={tool.name}><div><strong>{tool.name}</strong><small>{tool.description||'No description supplied.'}</small></div><button aria-pressed={tool.enabled!==false} onClick={()=>toggleTool(server.id,tool.name)}>{tool.enabled===false?'Disabled':'Enabled'}</button></div>)}</div>{server.tools.length>8&&<small className="ch-more-tools">+{server.tools.length-8} more tools · full list on its connector detail page</small>}</article>)}
      </section>
    </>}
    {notice && <div className="ch-notice" role="status">{notice}</div>}
  </section>;
}
