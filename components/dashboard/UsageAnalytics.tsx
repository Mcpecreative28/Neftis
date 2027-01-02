'use client';

import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { Icon } from '@/components/chat/icons';
import { SkeletonBlock } from '@/components/workspace/WorkspaceLoading';

type UsageEvent = { id: string; at: string; inTok: number; outTok: number; via: string; source?: 'provider' | 'estimated' };
type UsageResponse = { usage?: UsageEvent[]; now?: string };
type Bucket = { key: string; label: string; input: number; output: number; total: number };

const copy = {
  en: { title: 'Token usage', subtitle: 'Provider usage when available; otherwise clearly marked text estimates.', input: 'Input', output: 'Output', total: 'Total tokens', range: 'Period', loading: 'Loading usage…', empty: 'No completed usage in this period.', unavailable: 'Usage data is temporarily unavailable.', retry: 'Retry', day: '24 hours', week: '7 days', fortnight: '14 days', month: '30 days', year: '1 year', estimateNote: 'Includes estimates for providers without token metadata.' },
  id: { title: 'Penggunaan token', subtitle: 'Data provider jika tersedia; jika tidak, perkiraan teks ditandai dengan jelas.', input: 'Input', output: 'Output', total: 'Total token', range: 'Periode', loading: 'Memuat penggunaan…', empty: 'Belum ada penggunaan pada periode ini.', unavailable: 'Data penggunaan sementara tidak tersedia.', retry: 'Coba lagi', day: '24 jam', week: '7 hari', fortnight: '14 hari', month: '30 hari', year: '1 tahun', estimateNote: 'Termasuk perkiraan untuk provider tanpa metadata token.' },
} as const;

export default function UsageAnalytics() {
  const [days, setDays] = useState<1 | 7 | 14 | 30 | 365>(7);
  const [usage, setUsage] = useState<UsageEvent[]>([]);
  const [asOf, setAsOf] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const { locale } = useLocale();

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
        setUsage([]);
        setAsOf('');
        setFailed(true);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days, reload]);

  const t = copy[locale === 'id' ? 'id' : 'en'];
  const series = useMemo(() => {
    const now = Date.parse(asOf);
    if (!Number.isFinite(now)) return [];
    const hourly = days === 1;
    const yearly = days === 365;
    const count = hourly ? 24 : yearly ? 12 : days;
    const interval = hourly ? 60 * 60 * 1000 : yearly ? days * 24 * 60 * 60 * 1000 / count : 24 * 60 * 60 * 1000;
    const start = now - days * 24 * 60 * 60 * 1000;
    const buckets: Bucket[] = Array.from({ length: count }, (_, index) => {
      const date = new Date(start + index * interval);
      const label = hourly
        ? index % 4 === 0 ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { hour: 'numeric' }).format(date) : ''
        : days === 7 || (days === 14 ? index % 2 === 0 : days === 30 ? index % 5 === 0 : index % 1 === 0)
          ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' }).format(date)
          : '';
      return { key: String(index), label, input: 0, output: 0, total: 0 };
    });
    for (const event of usage) {
      const at = new Date(event.at).getTime();
      if (!Number.isFinite(at)) continue;
      const index = Math.floor((at - start) / interval);
      if (index < 0 || index >= buckets.length) continue;
      buckets[index].input += event.inTok;
      buckets[index].output += event.outTok;
      buckets[index].total += event.inTok + event.outTok;
    }
    return buckets;
  }, [days, usage, locale, asOf]);

  const totals = useMemo(() => usage.reduce((sum, item) => ({
    input: sum.input + item.inTok,
    output: sum.output + item.outTok,
  }), { input: 0, output: 0 }), [usage]);
  const hasEstimates = !loading && !failed && usage.some((event) => event.source === 'estimated');
  const max = Math.max(1, ...series.map((bucket) => bucket.total));
  const number = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 });

  const selectPeriod = (value: 1 | 7 | 14 | 30 | 365) => {
    if (days === value) return;
    setUsage([]);
    setAsOf('');
    setFailed(false);
    setLoading(true);
    setDays(value);
  };

  const retry = () => {
    setUsage([]);
    setAsOf('');
    setFailed(false);
    setLoading(true);
    setReload((value) => value + 1);
  };

  const totalDisplay = loading
    ? <SkeletonBlock className="nd-usage-value-skeleton" />
    : failed ? <span className="nd-usage-unavailable-value">—</span> : number.format(totals.input + totals.output);
  const partDisplay = (value: number) => loading
    ? <SkeletonBlock className="nd-usage-value-skeleton is-small" />
    : failed ? <span className="nd-usage-unavailable-value">—</span> : number.format(value);

  return <section className='nd-panel nd-usage-panel ws-bento-panel' aria-busy={loading}>
    <div className='nd-panel-head nd-usage-head'>
      <div><h2>{t.title}</h2><p>{t.subtitle}</p></div>
      <div className='nd-usage-period' role='group' aria-label={t.range}>
        {([1, 7, 14, 30, 365] as const).map((value) => <button type='button' key={value} disabled={loading && days === value} className={days === value ? 'active' : ''} aria-pressed={days === value} onClick={() => selectPeriod(value)}>{value === 1 ? t.day : value === 7 ? t.week : value === 14 ? t.fortnight : value === 30 ? t.month : t.year}</button>)}
      </div>
    </div>
    <div className='nd-usage-totals'>
      <div><small>{t.total}</small><strong>{totalDisplay}</strong></div>
      <div><span className='nd-usage-dot input' /><small>{t.input}</small><strong>{partDisplay(totals.input)}</strong></div>
      <div><span className='nd-usage-dot output' /><small>{t.output}</small><strong>{partDisplay(totals.output)}</strong></div>
    </div>
    {loading ? (
      <div className='nd-usage-loading' role='status' aria-label={t.loading}>
        <div className='nd-usage-skeleton-bars' aria-hidden='true'>
          {[34, 52, 28, 68, 46, 82, 58, 38, 72, 50, 30, 64, 44, 78, 54, 36, 62, 48].map((height, index) => (
            <span key={index} style={{ height: `${height}%`, animationDelay: `${index * 55}ms` }} />
          ))}
        </div>
        <span className='sr-only'>{t.loading}</span>
      </div>
    ) : failed ? (
      <div className='nd-usage-empty nd-usage-error' role='alert'>
        <span>{t.unavailable}</span>
        <button type='button' onClick={retry}><Icon name='refresh' className='size-3.5' />{t.retry}</button>
      </div>
    ) : totals.input + totals.output === 0 ? (
      <div className='nd-usage-empty'>{t.empty}</div>
    ) : (
      <div className={'nd-usage-chart ' + (days === 1 ? 'hourly' : '')} role='img' aria-label={t.title + ': ' + number.format(totals.input + totals.output) + ' tokens'}>
        {series.map((bucket) => <div className='nd-usage-column' key={bucket.key} title={bucket.label + ': ' + bucket.total.toLocaleString()}>
          <div className='nd-usage-track'><div className='nd-usage-bar' style={{ height: (bucket.total / max * 100) + '%' }}><span className='input' style={{ height: (bucket.total ? bucket.input / bucket.total * 100 : 0) + '%' }} /><span className='output' style={{ height: (bucket.total ? bucket.output / bucket.total * 100 : 0) + '%' }} /></div></div>
          <small>{bucket.label}</small>
        </div>)}
      </div>
    )}
    <div className='nd-usage-legend'><span><i className='input' />{t.input}</span><span><i className='output' />{t.output}</span>{hasEstimates && <small>{t.estimateNote}</small>}</div>
  </section>;
}
