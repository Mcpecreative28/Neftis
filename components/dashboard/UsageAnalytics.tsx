'use client';

import { useEffect, useMemo, useState } from 'react';

type UsageEvent = { id: string; at: string; inTok: number; outTok: number; via: string };
type Bucket = { key: string; label: string; input: number; output: number; total: number };

const copy = {
  en: { title: 'Token usage', subtitle: 'Provider-reported tokens from completed AI runs.', input: 'Input', output: 'Output', total: 'Total tokens', range: 'Period', loading: 'Loading usage…', empty: 'No completed usage in this period.', unavailable: 'Usage data is temporarily unavailable.', day: '24 hours', week: '7 days', month: '30 days', quarter: '90 days' },
  id: { title: 'Penggunaan token', subtitle: 'Token yang dilaporkan provider dari proses AI yang selesai.', input: 'Input', output: 'Output', total: 'Total token', range: 'Periode', loading: 'Memuat penggunaan…', empty: 'Belum ada penggunaan pada periode ini.', unavailable: 'Data penggunaan sementara tidak tersedia.', day: '24 jam', week: '7 hari', month: '30 hari', quarter: '90 hari' },
} as const;

export default function UsageAnalytics() {
  const [days, setDays] = useState<1 | 7 | 30 | 90>(7);
  const [usage, setUsage] = useState<UsageEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [locale, setLocale] = useState<'id' | 'en'>('en');

  useEffect(() => {
    setLocale(navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en');
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    void fetch('/api/usage?days=' + days, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('usage unavailable');
        return response.json() as Promise<{ usage?: UsageEvent[] }>;
      })
      .then((data) => {
        if (active) setUsage(Array.isArray(data.usage) ? data.usage : []);
      })
      .catch(() => {
        if (active) { setUsage([]); setFailed(true); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days]);

  const t = copy[locale];
  const series = useMemo(() => {
    const now = new Date();
    const hourly = days === 1;
    const count = hourly ? 24 : days;
    const start = new Date(now);
    if (hourly) {
      start.setMinutes(0, 0, 0);
      start.setHours(start.getHours() - 23);
    } else {
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - (days - 1));
    }
    const buckets: Bucket[] = Array.from({ length: count }, (_, index) => {
      const date = new Date(start);
      if (hourly) date.setHours(date.getHours() + index);
      else date.setDate(date.getDate() + index);
      const key = hourly
        ? String(date.getTime())
        : [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
      const label = hourly
        ? index % 4 === 0 ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { hour: 'numeric' }).format(date) : ''
        : days === 7 || index % (days === 30 ? 5 : 15) === 0
          ? new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' }).format(date)
          : '';
      return { key, label, input: 0, output: 0, total: 0 };
    });
    const positions = new Map(buckets.map((bucket, index) => [bucket.key, index]));
    for (const event of usage) {
      const date = new Date(event.at);
      if (Number.isNaN(date.getTime())) continue;
      const key = hourly
        ? String(new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()).getTime())
        : [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
      const index = positions.get(key);
      if (index === undefined) continue;
      buckets[index].input += event.inTok;
      buckets[index].output += event.outTok;
      buckets[index].total += event.inTok + event.outTok;
    }
    return buckets;
  }, [days, usage, locale]);

  const totals = useMemo(() => usage.reduce((sum, item) => ({
    input: sum.input + item.inTok,
    output: sum.output + item.outTok,
  }), { input: 0, output: 0 }), [usage]);
  const max = Math.max(1, ...series.map((bucket) => bucket.total));
  const number = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 });

  return <section className='nd-panel nd-usage-panel' aria-busy={loading}>
    <div className='nd-panel-head nd-usage-head'>
      <div><h2>{t.title}</h2><p>{t.subtitle}</p></div>
      <div className='nd-usage-period' role='group' aria-label={t.range}>
        {([1, 7, 30, 90] as const).map((value) => <button type='button' key={value} className={days === value ? 'active' : ''} aria-pressed={days === value} onClick={() => setDays(value)}>{value === 1 ? t.day : value === 7 ? t.week : value === 30 ? t.month : t.quarter}</button>)}
      </div>
    </div>
    <div className='nd-usage-totals'>
      <div><small>{t.total}</small><strong>{number.format(totals.input + totals.output)}</strong></div>
      <div><span className='nd-usage-dot input' /><small>{t.input}</small><strong>{number.format(totals.input)}</strong></div>
      <div><span className='nd-usage-dot output' /><small>{t.output}</small><strong>{number.format(totals.output)}</strong></div>
    </div>
    {loading ? <div className='nd-usage-empty'>{t.loading}</div> : failed ? <div className='nd-usage-empty'>{t.unavailable}</div> : totals.input + totals.output === 0 ? <div className='nd-usage-empty'>{t.empty}</div> : <div className={'nd-usage-chart ' + (days === 1 ? 'hourly' : '')} role='img' aria-label={t.title + ': ' + number.format(totals.input + totals.output) + ' tokens'}>
      {series.map((bucket) => <div className='nd-usage-column' key={bucket.key} title={bucket.label + ': ' + bucket.total.toLocaleString()}>
        <div className='nd-usage-track'><div className='nd-usage-bar' style={{ height: (bucket.total / max * 100) + '%' }}><span className='input' style={{ height: (bucket.total ? bucket.input / bucket.total * 100 : 0) + '%' }} /><span className='output' style={{ height: (bucket.total ? bucket.output / bucket.total * 100 : 0) + '%' }} /></div></div>
        <small>{bucket.label}</small>
      </div>)}
    </div>}
    <div className='nd-usage-legend'><span><i className='input' />{t.input}</span><span><i className='output' />{t.output}</span></div>
  </section>;
}
