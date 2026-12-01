import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Download, Sparkles, RefreshCw } from 'lucide-react';
import { fetchOverview } from '../services/api';

const inr = (n) => `₹${Math.round(n || 0).toLocaleString('en-IN')}`;
const crore = (n) => `₹${((n || 0) / 10000000).toFixed(2)} Cr`;
const pct = (part, total) => (total ? ((part / total) * 100).toFixed(1) : '0.0');

/* ---------------------------------------------------------------------- */
/* Demand chart: actuals vs forecast with real axes and hover readout      */
/* ---------------------------------------------------------------------- */
function niceMax(v) {
  if (v <= 0) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const steps = [1, 2, 2.5, 5, 10];
  for (const s of steps) if (s * mag >= v) return s * mag;
  return 10 * mag;
}

function DemandChart({ points }) {
  const [hover, setHover] = useState(null);

  const W = 760, H = 240;
  const padL = 44, padR = 12, padT = 16, padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const vals = points.map((p) => p.actual_sales ?? p.forecasted_demand ?? 0);
  const yMax = niceMax(Math.max(...vals) * 1.08);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const x = (i) => padL + (i / Math.max(1, points.length - 1)) * plotW;
  const y = (v) => padT + plotH - (v / yMax) * plotH;

  const lastActual = points.reduce((acc, p, i) => (p.actual_sales != null ? i : acc), -1);
  const actualPts = points.map((p, i) => [i, p.actual_sales]).filter(([, v]) => v != null);
  const fcPts = points.map((p, i) => [i, p.forecasted_demand]).filter(([, v]) => v != null);
  if (lastActual >= 0 && fcPts.length) fcPts.unshift([lastActual, points[lastActual].actual_sales]);

  const path = (arr) => arr.map(([i, v], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = actualPts.length
    ? `${path(actualPts)} L${x(actualPts[actualPts.length - 1][0])},${y(0)} L${x(actualPts[0][0])},${y(0)} Z`
    : '';

  const labelEvery = Math.ceil(points.length / 7);
  const fmtTick = (v) => (v >= 1000 ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k` : `${v}`);

  const hp = hover != null ? points[hover] : null;
  const hv = hp ? hp.actual_sales ?? hp.forecasted_demand : null;
  const tipLeft = hover != null && x(hover) > W - 170;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" onMouseLeave={() => setHover(null)} role="img"
      aria-label="Daily units sold and forecast">
      <defs>
        <linearGradient id="actualFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </linearGradient>
      </defs>

      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#D4D4D8' : '#F0F0F2'} />
          <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="axis-label">{fmtTick(t)}</text>
        </g>
      ))}

      {points.map((p, i) => (i % labelEvery === 0 ? (
        <text key={p.date} x={x(i)} y={H - 8} textAnchor="middle" className="axis-label">{p.date}</text>
      ) : null))}

      {lastActual >= 0 && (
        <g>
          <rect x={x(lastActual)} y={padT} width={W - padR - x(lastActual)} height={plotH} fill="#FAFAFA" />
          <line x1={x(lastActual)} x2={x(lastActual)} y1={padT} y2={y(0)} stroke="#A1A1AA" strokeDasharray="2 3" />
          <text x={x(lastActual) + 6} y={padT + 10} className="axis-label">Forecast</text>
        </g>
      )}

      {area && <path d={area} fill="url(#actualFill)" />}
      <path d={path(actualPts)} fill="none" stroke="#2563EB" strokeWidth="1.75" strokeLinejoin="round" />
      <path d={path(fcPts)} fill="none" stroke="#2563EB" strokeOpacity="0.55" strokeWidth="1.75" strokeDasharray="4 3" strokeLinejoin="round" />

      {hp && (
        <g pointerEvents="none">
          <line x1={x(hover)} x2={x(hover)} y1={padT} y2={y(0)} stroke="#D4D4D8" />
          <circle cx={x(hover)} cy={y(hv)} r="3.5" fill="#fff" stroke="#2563EB" strokeWidth="1.75" />
          <g transform={`translate(${tipLeft ? x(hover) - 158 : x(hover) + 10}, ${padT + 4})`}>
            <rect width="148" height="42" rx="6" fill="#18181B" />
            <text x="10" y="17" className="tip-label">{hp.date} · {hp.actual_sales != null ? 'Actual' : 'Forecast'}</text>
            <text x="10" y="33" className="tip-value">{Math.round(hv).toLocaleString('en-IN')} units</text>
          </g>
        </g>
      )}

      {points.map((p, i) => (
        <rect key={`hit-${i}`} x={x(i) - plotW / points.length / 2} y={padT} width={plotW / points.length}
          height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} />
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------------------- */

export default function OverviewView({ onOpenCopilot, onNavigateTab }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadedAt, setLoadedAt] = useState(null);

  const load = () => {
    setLoading(true);
    fetchOverview()
      .then((d) => { setData(d); setLoadedAt(new Date()); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const trend = useMemo(() => {
    const pts = data?.demand_trend || [];
    const actual = pts.filter((p) => p.actual_sales != null).map((p) => p.actual_sales);
    const fc = pts.filter((p) => p.forecasted_demand != null && p.actual_sales == null).map((p) => p.forecasted_demand);
    const last7 = actual.slice(-7);
    const prev7 = actual.slice(-14, -7);
    const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
    const change = prev7.length ? ((avg(last7) - avg(prev7)) / avg(prev7)) * 100 : null;
    return {
      avg7: avg(last7),
      change,
      fcTotal: fc.reduce((s, v) => s + v, 0),
      fcDays: fc.length
    };
  }, [data]);

  if (loading && !data) {
    return (
      <div className="view-loading-container">
        <div className="spinner"></div>
        <p>Loading overview…</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="view-error">
        Couldn’t reach the ChainMind API. Check that the backend is running and try again.
        <button className="btn btn-secondary btn-sm" onClick={load} style={{ marginLeft: 12 }}>Retry</button>
      </div>
    );
  }

  const fillGap = (95 - data.average_fill_rate).toFixed(1);
  const kpis = [
    {
      id: 'kpi-inventory-val', title: 'Inventory value', value: crore(data.total_inventory_value_inr),
      note: 'Across 4 hubs', tab: 'inventory'
    },
    {
      id: 'kpi-fill-rate', title: 'Fill rate', value: `${data.average_fill_rate}%`,
      note: fillGap > 0 ? `${fillGap} pts below 95% target` : 'At or above 95% target',
      tone: fillGap > 0 ? 'warn' : 'good', tab: 'inventory'
    },
    {
      id: 'kpi-at-risk', title: 'SKUs at risk', value: data.at_risk_products_count,
      note: 'Under 7 days of cover', tone: data.at_risk_products_count ? 'bad' : null, tab: 'inventory'
    },
    {
      id: 'kpi-late-shipments', title: 'Late shipments', value: data.late_shipments_count,
      note: 'In transit now', tone: data.late_shipments_count ? 'warn' : null, tab: 'logistics'
    },
    {
      id: 'kpi-risk-suppliers', title: 'High-risk suppliers', value: data.high_risk_suppliers_count,
      note: 'On-time < 80% or erratic', tone: data.high_risk_suppliers_count ? 'warn' : null, tab: 'suppliers'
    },
    {
      id: 'kpi-open-pos', title: 'Open POs', value: data.open_pos_count,
      note: 'In production or transit', tab: 'suppliers'
    }
  ];

  const health = data.inventory_health_breakdown || { critical_stockout: 0, low_stock: 0, healthy: 0, excess_stock: 0 };
  const totalSKUs = health.critical_stockout + health.low_stock + health.healthy + health.excess_stock;
  const healthRows = [
    { key: 'critical_stockout', label: 'Under 7 days', cls: 'bg-rose' },
    { key: 'low_stock', label: '7–14 days', cls: 'bg-amber' },
    { key: 'healthy', label: '14–60 days', cls: 'bg-emerald' },
    { key: 'excess_stock', label: 'Over 60 days (excess)', cls: 'bg-slate' }
  ];

  const handleExportBrief = () => {
    const now = new Date();
    const lines = [
      `# ChainMind daily brief — ${now.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      '',
      data.ai_morning_briefing || '',
      '',
      '## Key numbers',
      `- Inventory value: ${crore(data.total_inventory_value_inr)}`,
      `- Fill rate: ${data.average_fill_rate}% (target 95%)`,
      `- SKUs under 7 days of cover: ${data.at_risk_products_count}`,
      `- Late shipments: ${data.late_shipments_count}`,
      `- High-risk suppliers: ${data.high_risk_suppliers_count}`,
      `- Open purchase orders: ${data.open_pos_count}`,
      '',
      '## Inventory health (days of cover)',
      ...healthRows.map((r) => `- ${r.label}: ${health[r.key]} SKUs (${pct(health[r.key], totalSKUs)}%)`),
      '',
      '## Needs attention',
      ...(data.critical_risks || []).flatMap((r) => [
        `### ${r.severity}: ${r.title}`,
        r.description,
        `Impact: ${inr(r.estimated_financial_impact)}. Next step: ${r.recommended_action}`,
        ''
      ])
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chainmind-brief-${now.toISOString().substring(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="view-page" id="overview-dashboard-view">
      <div className="view-header">
        <div>
          <h1 className="view-title">Overview</h1>
          <p className="view-description">
            Mumbai, Delhi NCR, Bengaluru and Chennai
            {loadedAt && <> · Updated {loadedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</>}
          </p>
        </div>
        <div className="view-header-actions">
          <button className="btn btn-secondary" onClick={load} disabled={loading} title="Refresh">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-secondary" onClick={handleExportBrief} id="btn-export-triage-brief">
            <Download size={14} />
            <span>Export brief</span>
          </button>
        </div>
      </div>

      {data.ai_morning_briefing && (
        <section className="briefing-card">
          <div className="briefing-head">
            <span className="briefing-label"><Sparkles size={13} /> Today’s summary</span>
            <span className="briefing-meta">Generated by Copilot from live data</span>
          </div>
          <p className="briefing-text">{data.ai_morning_briefing}</p>
          <div className="briefing-actions">
            <button className="btn btn-primary btn-sm" onClick={() => onNavigateTab('optimization')}>
              Review transfer plan
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onOpenCopilot}>Ask a follow-up</button>
          </div>
        </section>
      )}

      <div className="kpi-grid">
        {kpis.map((kpi) => (
          <button key={kpi.id} id={kpi.id} className="clean-card kpi-card" onClick={() => onNavigateTab(kpi.tab)}>
            <span className="kpi-title">{kpi.title}</span>
            <span className="kpi-value mono">{kpi.value}</span>
            <span className={`kpi-subtitle ${kpi.tone ? `tone-${kpi.tone}` : ''}`}>{kpi.note}</span>
          </button>
        ))}
      </div>

      <div className="dashboard-charts-grid">
        <div className="clean-card chart-panel">
          <div className="card-head">
            <div>
              <h3 className="chart-title">Units sold per day</h3>
              <p className="panel-desc">All hubs, last 3 weeks and next {trend.fcDays} days</p>
            </div>
            <div className="chart-legend-row">
              <span className="legend-chip"><span className="legend-line solid" /> Actual</span>
              <span className="legend-chip"><span className="legend-line dashed" /> Forecast</span>
            </div>
          </div>

          {data.demand_trend?.length ? <DemandChart points={data.demand_trend} /> : <p className="panel-desc">No sales history yet.</p>}

          <div className="chart-metrics-bar">
            <div className="c-metric">
              <span className="c-label">7-day average</span>
              <span className="c-val mono">
                {Math.round(trend.avg7).toLocaleString('en-IN')} units
                {trend.change != null && (
                  <span className={`delta ${trend.change >= 0 ? 'up' : 'down'}`}>
                    {trend.change >= 0 ? '+' : ''}{trend.change.toFixed(1)}%
                  </span>
                )}
              </span>
            </div>
            <div className="c-metric">
              <span className="c-label">Forecast, next {trend.fcDays} days</span>
              <span className="c-val mono">{Math.round(trend.fcTotal).toLocaleString('en-IN')} units</span>
            </div>
            <div className="c-metric">
              <span className="c-label">Model</span>
              <span className="c-val">Gradient boosting</span>
            </div>
          </div>
        </div>

        <div className="clean-card health-breakdown-panel">
          <div className="card-head">
            <div>
              <h3 className="chart-title">Inventory health</h3>
              <p className="panel-desc">{totalSKUs} SKU–hub positions by days of cover</p>
            </div>
          </div>

          <div className="segmented-bar-container">
            {healthRows.map((r) => (
              <div key={r.key} className={`segment ${r.cls}`} style={{ width: `${pct(health[r.key], totalSKUs)}%` }}
                title={`${r.label}: ${health[r.key]}`} />
            ))}
          </div>

          <div className="health-metrics-list">
            {healthRows.map((r) => (
              <div key={r.key} className="health-row">
                <div className="h-left">
                  <span className={`h-dot ${r.cls}`}></span>
                  <span>{r.label}</span>
                </div>
                <div className="h-right mono">
                  <strong>{health[r.key]}</strong>
                  <span className="text-muted">{pct(health[r.key], totalSKUs)}%</span>
                </div>
              </div>
            ))}
          </div>

          <div className="panel-footer-btn">
            <button className="btn btn-secondary btn-full btn-sm" onClick={() => onNavigateTab('inventory')}>
              <span>Open inventory</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="dashboard-lower-grid">
        <div className="clean-card queue-card">
          <div className="card-head">
            <div>
              <h3 className="chart-title">Needs attention</h3>
              <p className="panel-desc">{data.critical_risks.length} open issues, highest impact first</p>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('actions')}>Approvals</button>
          </div>

          <div className="queue-items-list">
            {[...data.critical_risks]
              .sort((a, b) => b.estimated_financial_impact - a.estimated_financial_impact)
              .map((risk) => (
                <div key={risk.id} className="queue-item">
                  <div className="queue-item-header">
                    <div className="q-title-group">
                      <span className={`sev-dot ${risk.severity === 'Critical' ? 'sev-critical' : 'sev-high'}`} title={risk.severity} />
                      <h4 className="q-title">{risk.title}</h4>
                    </div>
                    <span className="q-cost mono">{inr(risk.estimated_financial_impact)}</span>
                  </div>
                  <p className="q-desc">{risk.description}</p>
                  <div className="q-footer">
                    <span className="q-rec">{risk.recommended_action}</span>
                    <button className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('optimization')}>
                      Plan response
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="clean-card logistics-capacity-card">
          <div className="card-head">
            <div>
              <h3 className="chart-title">Carriers</h3>
              <p className="panel-desc">On-time rate and shipments delayed now</p>
            </div>
          </div>

          <div className="carrier-mini-table">
            {(data.carrier_performance || []).map((c) => (
              <div key={c.carrier} className="mini-table-row">
                <span className="carrier-label">{c.carrier}</span>
                <div className="carrier-bar-cell">
                  <div className="mini-bar-bg">
                    <div className={`mini-bar-fill ${c.on_time_rate >= 90 ? 'fill-emerald' : 'fill-amber'}`}
                      style={{ width: `${c.on_time_rate}%` }} />
                  </div>
                  <span className="mono">{c.on_time_rate}%</span>
                </div>
                <span className={`mono delayed-cell ${c.delayed_count > 0 ? 'text-rose' : 'text-muted'}`}>
                  {c.delayed_count > 0 ? `${c.delayed_count} late` : 'On time'}
                </span>
              </div>
            ))}
          </div>

          <div className="warehouse-mini-section">
            <div className="mini-section-head">
              <h4 className="mini-section-title">Hub storage used</h4>
              <span className="legend-chip"><span className="limit-tick-legend" /> 85% policy limit</span>
            </div>
            <div className="wh-bars-list">
              {data.warehouse_utilization.map((wh) => {
                const u = wh.utilization_pct;
                const tone = u >= 85 ? 'fill-danger' : u >= 80 ? 'fill-warning' : 'fill-primary';
                return (
                  <div key={wh.warehouse_id} className="wh-mini-row"
                    title={`${Math.round(wh.used_m3).toLocaleString('en-IN')} of ${Math.round(wh.capacity_m3).toLocaleString('en-IN')} m³ used · tracked SKUs ${wh.tracked_pct ?? 0}%`}>
                    <div className="wh-mini-info">
                      <span>{wh.name.replace(/ (Distribution|Logistics|Gateway|Coastal Logistics)? ?(Hub|Center|Facility)$/, '')}</span>
                      <span className={`mono ${u >= 80 ? 'tone-warn' : 'text-muted'}`}>{u}%</span>
                    </div>
                    <div className="wh-mini-bar-bg">
                      <div className={`wh-mini-bar-fill ${tone}`} style={{ width: `${Math.min(u, 100)}%` }} />
                      <span className="limit-tick" style={{ left: '85%' }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="panel-footnote">
              Bars include everything stored in each building. The SKUs tracked in ChainMind use under{' '}
              {Math.max(0.1, ...data.warehouse_utilization.map((w) => w.tracked_pct ?? 0)).toFixed(1)}% of the space.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
