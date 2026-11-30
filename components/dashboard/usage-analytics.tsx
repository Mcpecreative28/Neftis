"use client";

import { useEffect, useState } from "react";
import NeftisSelect from "@/components/ui/neftis-select";

type Range = "1d" | "7d" | "14d" | "30d" | "1y";
type Analytics = {
  series: { bucket: string; inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number }[];
  lifetime: { inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number };
  byConnection: { connectionId: string | null; connectionName: string; connectionHost: string | null; provider: string; inputTokens: number; outputTokens: number; requests: number; estimatedRequests: number }[];
};

export default function UsageAnalytics() {
  const [range, setRange] = useState<Range>("14d");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/ai/usage?range=${range}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Statistik belum tersedia.");
        setData(result as Analytics);
      })
      .catch((cause) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Statistik belum tersedia.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range]);

  const total = data ? data.lifetime.inputTokens + data.lifetime.outputTokens : 0;
  const points = data?.series.map((item, index) => {
    const value = item.inputTokens + item.outputTokens;
    const max = Math.max(1, ...(data?.series ?? []).map((entry) => entry.inputTokens + entry.outputTokens));
    const x = (data?.series.length ?? 0) <= 1 ? 372 : 24 + index * (696 / ((data?.series.length ?? 1) - 1));
    return `${x},${164 - (value / max) * 132}`;
  }).join(" ") ?? "";

  return (
    <section className="account-usage-panel" aria-labelledby="account-usage-title">
      <div className="account-usage-heading">
        <div><span className="account-eyebrow">AI ACTIVITY / LIFETIME</span><h2 id="account-usage-title">Pemakaian token</h2><p>Akumulasi sepanjang penggunaan akun. Tidak direset saat refresh.</p></div>
        <strong>{data ? total.toLocaleString("id-ID") : "—"} <small>token</small></strong>
      </div>
      <div className="account-usage-range">
        <span>PERIODE GRAFIK</span>
        <NeftisSelect ariaLabel="Periode grafik penggunaan" value={range} onChange={(value) => setRange(value as Range)} options={[
          {value:"1d",label:"24 jam"},{value:"7d",label:"7 hari"},{value:"14d",label:"14 hari"},{value:"30d",label:"30 hari"},{value:"1y",label:"1 tahun"},
        ]} />
      </div>
      <div className="account-usage-chart">
        {data?.series.length ? <svg viewBox="0 0 744 190" role="img" aria-label="Grafik penggunaan token pada periode terpilih">
          {[32,76,120,164].map((y) => <line key={y} x1="24" x2="720" y1={y} y2={y} stroke="currentColor" opacity=".12" strokeDasharray="3 7" />)}
          <polyline points={points} fill="none" stroke="#c4d0ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {data.series.map((item, index) => {
            const value = item.inputTokens + item.outputTokens;
            const max = Math.max(1, ...data.series.map((entry) => entry.inputTokens + entry.outputTokens));
            const x = data.series.length <= 1 ? 372 : 24 + index * (696 / (data.series.length - 1));
            const y = 164 - (value / max) * 132;
            return <circle key={item.bucket} cx={x} cy={y} r="3.5" fill="#e8edff" stroke="#8fa4ff" strokeWidth="2"><title>{new Date(item.bucket).toLocaleString("id-ID")}: {value.toLocaleString("id-ID")} token</title></circle>;
          })}
        </svg> : <p className="account-usage-empty">{loading ? "Memuat statistik…" : error || "Belum ada penggunaan pada periode ini."}</p>}
        <div className="account-usage-labels">{data?.series.filter((_, index) => index === 0 || index === data.series.length - 1 || index % Math.max(1, Math.ceil(data.series.length / 7)) === 0).map((item) => <span key={item.bucket}>{new Date(item.bucket).toLocaleDateString("id-ID", { day:"2-digit", month:"short" })}</span>)}</div>
      </div>
      <div className="account-usage-breakdown">
        <div><span>Token masuk</span><strong>{data ? data.lifetime.inputTokens.toLocaleString("id-ID") : "—"}</strong></div>
        <div><span>Token keluar</span><strong>{data ? data.lifetime.outputTokens.toLocaleString("id-ID") : "—"}</strong></div>
        <div><span>Permintaan tercatat</span><strong>{data ? data.lifetime.requests.toLocaleString("id-ID") : "—"}</strong></div>
      </div>
      {data?.lifetime.estimatedRequests ? <p className="account-usage-empty">{data.lifetime.estimatedRequests.toLocaleString("id-ID")} permintaan memakai estimasi token karena gateway tidak mengirim rincian penggunaan.</p> : null}
      <div className="account-connector-usage">
        <div className="account-connector-usage-heading"><strong>Penggunaan per konektor</strong><span>{data?.byConnection.length ?? 0} konektor</span></div>
        {data?.byConnection.length ? data.byConnection.map((item) => <div className="account-connector-usage-row" key={item.connectionId ?? `legacy-${item.provider}`}><div><strong>{item.connectionName}</strong><small>{item.connectionHost ? `${item.provider} · ${item.connectionHost}` : item.provider}</small></div><b>{(item.inputTokens + item.outputTokens).toLocaleString("id-ID")} <small>token</small></b></div>) : <p className="account-usage-empty">{loading ? "Memuat konektor…" : "Belum ada penggunaan per konektor."}</p>}
      </div>
    </section>
  );
}
