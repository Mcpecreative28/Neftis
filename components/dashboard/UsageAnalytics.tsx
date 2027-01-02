'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Icon } from '@/components/chat/icons';
import { SkeletonBlock } from '@/components/workspace/WorkspaceLoading';
import './usage-analytics.css';

type UsageEvent = { id: string; at: string; inTok: number; outTok: number; via: string; provider?: string; model?: string; source?: 'provider' | 'estimated' };
type UsageResponse = { usage?: UsageEvent[]; now?: string };
type Bucket = { key: string; label: string; full: string; input: number; output: number; total: number };
type ModelRow = { key: string; provider: string; model: string; input: number; output: number; total: number; count: number; estimatedOnly: boolean };

const copy = {
  en: {
    title: 'Token usage', subtitle: 'Requests recorded by provider, plus text estimates that are clearly marked.',
    input: 'Input', output: 'Output', total: 'Total tokens', requests: 'Requests', range: 'Period',
    loading: 'Loading usage…', empty: 'No completed usage in this period.', unavailable: 'Usage data is temporarily unavailable.', retry: 'Retry',
    day: '24 hours', week: '7 days', fortnight: '14 days', month: '30 days', year: '1 year',
    chart: 'Token usage over time', breakdown: 'Provider & model', breakdownHint: 'Sorted by total tokens in this period',
    count: '{n} requests', noModel: 'Model not recorded', providerUnknown: 'Unknown provider', estimatedBadge: 'estimate',
    source: 'Data source', providerData: 'Provider reported', estimatedData: 'Text estimate',
    sourceNote: 'Provider-reported values come from model usage metadata. Estimated values are calculated from prompt and answer text and are not billing records.',
    allProvider: 'All recorded usage in this period comes from provider metadata.',
    allEstimated: 'All recorded usage in this period is estimated from text. Numbers may differ from provider billing.',
    mixNote: 'Some requests had no token metadata, so their tokens are estimated and marked separately.',
    requestsNote: 'Completed requests with recorded usage',
    share: '{p}% of tokens', periodNow: 'Updated {time}',
  },
  id: {
    title: 'Penggunaan token', subtitle: 'Permintaan yang tercatat dari provider, ditambah perkiraan teks yang ditandai jelas.',
    input: 'Input', output: 'Output', total: 'Total token', requests: 'Permintaan', range: 'Periode',
    loading: 'Memuat penggunaan…', empty: 'Belum ada penggunaan selesai pada periode ini.', unavailable: 'Data penggunaan sementara tidak tersedia.', retry: 'Coba lagi',
    day: '24 jam', week: '7 hari', fortnight: '14 hari', month: '30 hari', year: '1 tahun',
    chart: 'Pemakaian token dari waktu ke waktu', breakdown: 'Provider & model', breakdownHint: 'Diurutkan dari total token pada periode ini',
    count: '{n} permintaan', noModel: 'Model tidak dicatat', providerUnknown: 'Provider tidak dikenal', estimatedBadge: 'perkiraan',
    source: 'Sumber data', providerData: 'Laporan provider', estimatedData: 'Perkiraan teks',
    sourceNote: 'Angka laporan provider berasal dari metadata pemakaian model. Angka perkiraan dihitung dari teks perintah dan jawaban, bukan catatan tagihan.',
    allProvider: 'Semua pemakaian tercatat pada periode ini berasal dari metadata provider.',
    allEstimated: 'Semua pemakaian tercatat pada periode ini diperkirakan dari teks. Angkanya bisa berbeda dari tagihan provider.',
    mixNote: 'Sebagian permintaan tidak punya metadata token, jadi tokennya diperkirakan dan ditandai terpisah.',
    requestsNote: 'Permintaan selesai yang pemakaiannya tercatat',
    share: '{p}% token', periodNow: 'Diperbarui {time}',
  },
} as const;

export default function UsageAnalytics() {
  const [days, setDays] = useState<1 | 7 | 14 | 30 | 365>(7);
  const [usage, setUsage] = useState<UsageEvent[]>([]);
  const [asOf, setAsOf] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const { locale } = useLocale();
  const t = copy[locale === 'id' ? 'id' : 'en'];
  const tag = locale === 'id' ? 'id-ID' : 'en-US';

  useEffect(() => {
    let active = true;
    void fetch('/api/usage?days=' + days, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('usage unavailable');
        return response.json() as Promise<UsageResponse>;
      })
      .then((data) => {
        if (!active) return;
        setUsage(Array.isArray(data.usage) ? data.usage : []);
        setAsOf(typeof data.now === 'string' ? data.now : '');
        setFailed(false);
      })
      .catch(() => {
        if (!active) return;
        setUsage([]); setAsOf(''); setFailed(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days, reload]);

  const series = useMemo(() => {
    const now = Date.parse(asOf);
    if (!Number.isFinite(now)) return [];
    const hourly = days === 1;
    const yearly = days === 365;
    const count = hourly ? 24 : yearly ? 12 : days;
    const interval = hourly ? 60 * 60 * 1000 : yearly ? days * 24 * 60 * 60 * 1000 / count : 24 * 60 * 60 * 1000;
    const start = now - days * 24 * 60 * 60 * 1000;
    const formatter = new Intl.DateTimeFormat(tag, hourly
      ? { hour: 'numeric', minute: '2-digit' }
      : yearly ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' });
    const buckets: Bucket[] = Array.from({ length: count }, (_, index) => {
      const rangeStart = new Date(start + index * interval);
      const rangeEnd = new Date(Math.min(now, start + (index + 1) * interval - 1));
      const label = hourly
        ? index % 4 === 0 ? new Intl.DateTimeFormat(tag, { hour: 'numeric' }).format(rangeEnd) : ''
        : days === 7 || (days === 14 ? index % 2 === 0 : days === 30 ? index % 5 === 0 : index % 1 === 0)
          ? new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' }).format(rangeEnd)
          : '';
      return { key: String(index), label, full: formatter.format(rangeStart) + ' – ' + formatter.format(rangeEnd), input: 0, output: 0, total: 0 };
    });
    for (const event of usage) {
      const at = new Date(event.at).getTime();
      if (!Number.isFinite(at)) continue;
      if (at < start) continue;
      const rawIndex = Math.floor((at - start) / interval);
      const index = Math.min(buckets.length - 1, Math.max(0, rawIndex));
      buckets[index].input += event.inTok;
      buckets[index].output += event.outTok;
      buckets[index].total += event.inTok + event.outTok;
    }
    return buckets;
  }, [days, usage, asOf, tag]);

  const totals = useMemo(() => usage.reduce((sum, item) => ({
    input: sum.input + Math.max(0, item.inTok || 0),
    output: sum.output + Math.max(0, item.outTok || 0),
    requests: sum.requests + 1,
    reported: sum.reported + (item.source === 'estimated' ? 0 : Math.max(0, (item.inTok || 0) + (item.outTok || 0))),
    estimated: sum.estimated + (item.source === 'estimated' ? Math.max(0, (item.inTok || 0) + (item.outTok || 0)) : 0),
  }), { input: 0, output: 0, requests: 0, reported: 0, estimated: 0 }), [usage]);
  const grandTotal = totals.input + totals.output;
  const estimatedShare = grandTotal ? Math.round((totals.estimated / grandTotal) * 100) : 0;
  const reportedShare = 100 - estimatedShare;

  const breakdown = useMemo<ModelRow[]>(() => {
    const rows = new Map<string, ModelRow & { reported: number; estimated: number; totalForMix: number }>();
    for (const event of usage) {
      const provider = (event.provider || event.via || t.providerUnknown).trim();
      const model = (event.model || '').trim();
      const key = provider + ' / ' + model;
      const total = Math.max(0, event.inTok || 0) + Math.max(0, event.outTok || 0);
      const existing = rows.get(key) ?? {
        key, provider, model, input: 0, output: 0, total: 0, count: 0, estimatedOnly: true,
        reported: 0, estimated: 0, totalForMix: 0,
      };
      existing.input += Math.max(0, event.inTok || 0);
      existing.output += Math.max(0, event.outTok || 0);
      existing.total += total;
      existing.count += 1;
      existing.totalForMix += total;
      if (event.source === 'estimated') existing.estimated += total; else existing.reported += total;
      existing.estimatedOnly = existing.reported === 0 && existing.estimated > 0;
      rows.set(key, existing);
    }
    return Array.from(rows.values())
      .sort((a, b) => b.total - a.total || a.provider.localeCompare(b.provider))
      .map((row) => ({ key: row.key, provider: row.provider, model: row.model, input: row.input, output: row.output, total: row.total, count: row.count, estimatedOnly: row.estimatedOnly }));
  }, [usage, t.providerUnknown]);

  const max = Math.max(1, ...series.map((bucket) => bucket.total));
  const compact = new Intl.NumberFormat(tag, { notation: 'compact', maximumFractionDigits: 1 });
  const full = new Intl.NumberFormat(tag);
  const maxBreakdown = Math.max(1, ...breakdown.map((row) => row.total));

  const selectPeriod = (value: 1 | 7 | 14 | 30 | 365) => {
    if (days === value) return;
    setUsage([]); setAsOf(''); setFailed(false); setLoading(true); setDays(value);
  };
  const retry = () => {
    setUsage([]); setAsOf(''); setFailed(false); setLoading(true); setReload((value) => value + 1);
  };

  const value = (amount: number | null, kind: 'total' | 'small' = 'total') => {
    if (kind === 'total') {
      if (loading) return <SkeletonBlock className='nd-usagex-skeleton is-total' />;
      if (failed) return <span className='nd-usagex-muted-value'>—</span>;
      return compact.format(amount ?? 0);
    }
    if (loading) return <SkeletonBlock className='nd-usagex-skeleton' />;
    if (failed) return <span className='nd-usagex-muted-value'>—</span>;
    return full.format(amount ?? 0);
  };

  return (
    <section className='nd-panel nd-usagex ws-bento-panel' aria-busy={loading} aria-label={t.title}>
      <div className='nd-usagex-head'>
        <div>
          <h2>{t.title}</h2>
          <p>{t.subtitle}</p>
        </div>
        <div className='nd-usagex-period' role='group' aria-label={t.range}>
          {([1, 7, 14, 30, 365] as const).map((option) => (
            <button type='button' key={option} disabled={loading && days === option} className={days === option ? 'is-active' : ''} aria-pressed={days === option} onClick={() => selectPeriod(option)}>
              {option === 1 ? t.day : option === 7 ? t.week : option === 14 ? t.fortnight : option === 30 ? t.month : t.year}
            </button>
          ))}
        </div>
      </div>

      <div className='nd-usagex-stats'>
        <div className='nd-usagex-stat is-primary'>
          <small>{t.total}</small>
          <strong>{value(grandTotal)}</strong>
          <span>{loading || failed ? '\u00a0' : full.format(grandTotal) + ' tokens'}</span>
        </div>
        <div className='nd-usagex-stat'>
          <small><i className='is-input' />{t.input}</small>
          <strong>{value(totals.input)}</strong>
          <span>{loading || failed ? '\u00a0' : full.format(totals.input)}</span>
        </div>
        <div className='nd-usagex-stat'>
          <small><i className='is-output' />{t.output}</small>
          <strong>{value(totals.output)}</strong>
          <span>{loading || failed ? '\u00a0' : full.format(totals.output)}</span>
        </div>
        <div className='nd-usagex-stat'>
          <small><Icon name='chart' className='nd-usagex-stat-icon' />{t.requests}</small>
          <strong>{loading ? <SkeletonBlock className='nd-usagex-skeleton' /> : failed ? <span className='nd-usagex-muted-value'>—</span> : full.format(totals.requests)}</strong>
          <span>{loading || failed ? '\u00a0' : t.requestsNote}</span>
        </div>
      </div>

      {loading ? (
        <div className='nd-usagex-loading' role='status' aria-label={t.loading}>
          <div className='nd-usagex-skeleton-bars' aria-hidden='true'>
            {[34, 52, 28, 68, 46, 82, 58, 38, 72, 50, 30, 64, 44, 78, 54, 36, 62, 48].map((height, index) => (
              <span key={index} style={{ height: `${height}%`, animationDelay: `${index * 45}ms` }} />
            ))}
          </div>
          <span className='sr-only'>{t.loading}</span>
        </div>
      ) : failed ? (
        <div className='nd-usagex-state is-error' role='alert'>
          <span>{t.unavailable}</span>
          <button type='button' className='nd-usagex-retry' onClick={retry}><Icon name='refresh' />{t.retry}</button>
        </div>
      ) : grandTotal === 0 ? (
        <div className='nd-usagex-state'>{t.empty}</div>
      ) : (
        <>
          <div className='nd-usagex-chart-wrap'>
            <div className='nd-usagex-legend'>
              <span><i className='is-input' />{t.input}</span>
              <span><i className='is-output' />{t.output}</span>
              {asOf && <small>{t.periodNow.replace('{time}', new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit' }).format(new Date(asOf)))}</small>}
            </div>
            <div className={'nd-usagex-chart ' + (days === 1 ? 'is-hourly' : '')} role='img' aria-label={t.chart + ': ' + full.format(grandTotal) + ' tokens'}>
              {series.map((bucket) => (
                <div className='nd-usagex-column' key={bucket.key} title={bucket.full + ' · ' + full.format(bucket.total) + ' tokens'}>
                  <div className='nd-usagex-track'>
                    <div className='nd-usagex-bar' style={{ height: (bucket.total / max * 100) + '%' }}>
                      {bucket.total > 0 && <>
                        <span className='is-input' style={{ height: (bucket.input / bucket.total * 100) + '%' }} />
                        <span className='is-output' style={{ height: (bucket.output / bucket.total * 100) + '%' }} />
                      </>}
                    </div>
                  </div>
                  <small>{bucket.label}</small>
                </div>
              ))}
            </div>
          </div>

          <div className='nd-usagex-details'>
            <div className='nd-usagex-breakdown'>
              <div className='nd-usagex-subhead'><h3>{t.breakdown}</h3><span>{t.breakdownHint}</span></div>
              <div className='nd-usagex-models'>
                {breakdown.map((row) => (
                  <div className='nd-usagex-model' key={row.key}>
                    <div className='nd-usagex-model-line'>
                      <div className='nd-usagex-model-name'>
                        <strong>{row.model || t.noModel}</strong>
                        <small>{row.provider} · {t.count.replace('{n}', full.format(row.count))}{row.estimatedOnly ? ` · ${t.estimatedBadge}` : ''}</small>
                      </div>
                      <div className='nd-usagex-model-val'>
                        <strong>{compact.format(row.total)}</strong>
                        <small>{t.share.replace('{p}', String(Math.max(1, Math.round(row.total / grandTotal * 100))))}</small>
                      </div>
                    </div>
                    <div className='nd-usagex-model-track' aria-hidden='true'><span className={row.estimatedOnly ? 'is-estimated' : ''} style={{ width: Math.max(2, row.total / maxBreakdown * 100) + '%' }} /></div>
                  </div>
                ))}
              </div>
            </div>

            <div className='nd-usagex-source'>
              <div className='nd-usagex-subhead'><h3>{t.source}</h3><span>{t.sourceNote}</span></div>
              <div className='nd-usagex-source-bar' role='img' aria-label={`${t.providerData} ${reportedShare}% · ${t.estimatedData} ${estimatedShare}%`}>
                {totals.reported > 0 && <span className='is-reported' style={{ width: reportedShare + '%' }} />}
                {totals.estimated > 0 && <span className='is-estimated' style={{ width: estimatedShare + '%' }} />}
              </div>
              <div className='nd-usagex-source-rows'>
                <div><span><i className='is-reported' />{t.providerData}</span><strong>{full.format(totals.reported)} <small>{reportedShare}%</small></strong></div>
                <div><span><i className='is-estimated' />{t.estimatedData}</span><strong>{full.format(totals.estimated)} <small>{estimatedShare}%</small></strong></div>
              </div>
              <p className='nd-usagex-source-note'>{totals.estimated === 0 ? t.allProvider : totals.reported === 0 ? t.allEstimated : t.mixNote}</p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
