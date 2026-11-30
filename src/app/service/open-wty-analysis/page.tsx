"use client";

import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useDealer } from '@/context/DealerContext';
import PieChart3D, { PieSliceData } from '@/components/PieChart3D';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

interface WtyDeptRow {
  status: string;
  yes: number;
  no: number;
  total: number;
}

function WtyDeptGroupedBarChart({ rows }: { rows: WtyDeptRow[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(480);
  const [hovered, setHovered] = useState<{ status: string; yes: number; no: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setWidth(Math.max(260, Math.floor(el.clientWidth)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const w = Math.floor(e.contentRect.width);
        if (w > 0) setWidth(Math.max(260, w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows.length]);

  if (!rows || rows.length === 0) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#718096' }}>No Wty Dept data</div>;
  }

  const maxVal = Math.max(10, ...rows.flatMap((r) => [r.yes || 0, r.no || 0]));
  const yMax = Math.ceil((maxVal * 1.15) / 20) * 20;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMax * f));

  const margin = { top: 24, right: 20, bottom: 52, left: 48 };
  const height = 270;
  const plotW = Math.max(180, width - margin.left - margin.right);
  const plotH = height - margin.top - margin.bottom;
  const groupW = plotW / rows.length;
  const barW = Math.max(14, Math.min(28, groupW * 0.26));

  return (
    <div ref={containerRef} style={{ width: '100%', overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '6px', fontSize: '12px', fontWeight: 600 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '12px', height: '12px', background: '#3366cc', display: 'inline-block', borderRadius: '2px' }} />
          YES
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '12px', height: '12px', background: '#dc3912', display: 'inline-block', borderRadius: '2px' }} />
          NO
        </span>
      </div>
      <svg width={width} height={height} style={{ display: 'block' }} onMouseLeave={() => setHovered(null)}>
        {ticks.map((t, i) => {
          const y = margin.top + plotH - (t / yMax) * plotH;
          return (
            <g key={i}>
              <line x1={margin.left} y1={y} x2={margin.left + plotW} y2={y} stroke={t === 0 ? '#a0aec0' : '#edf2f7'} strokeWidth="1" />
              <text x={margin.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#718096">
                {t}
              </text>
            </g>
          );
        })}
        <text
          x={14}
          y={margin.top + plotH / 2}
          transform={`rotate(-90, 14, ${margin.top + plotH / 2})`}
          textAnchor="middle"
          fontSize="10"
          fill="#718096"
        >
          count
        </text>
        {rows.map((r, i) => {
          const cx = margin.left + (i + 0.5) * groupW;
          const yesH = ((r.yes || 0) / yMax) * plotH;
          const noH = ((r.no || 0) / yMax) * plotH;
          return (
            <g
              key={r.status}
              onMouseEnter={() => setHovered(r)}
              style={{ cursor: 'pointer' }}
            >
              <rect x={margin.left + i * groupW} y={margin.top} width={groupW} height={plotH} fill="transparent" />
              <rect x={cx - barW - 2} y={margin.top + plotH - yesH} width={barW} height={Math.max(1, yesH)} fill="#3366cc" rx="1" />
              <rect x={cx + 2} y={margin.top + plotH - noH} width={barW} height={Math.max(1, noH)} fill="#dc3912" rx="1" />
              {r.yes > 0 && (
                <text x={cx - barW / 2 - 2} y={margin.top + plotH - yesH - 4} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#2b6cb0">
                  {r.yes}
                </text>
              )}
              {r.no > 0 && (
                <text x={cx + barW / 2 + 2} y={margin.top + plotH - noH - 4} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#c53030">
                  {r.no}
                </text>
              )}
              <text x={cx} y={margin.top + plotH + 16} textAnchor="middle" fontSize="10" fill="#4a5568" fontWeight="500">
                {r.status}
              </text>
            </g>
          );
        })}
        <text x={margin.left + plotW / 2} y={height - 6} textAnchor="middle" fontSize="11" fill="#4a5568" fontWeight="600">
          Status
        </text>
      </svg>
      {hovered && (
        <div style={{ textAlign: 'center', fontSize: '11px', color: '#1a365d', marginTop: '4px', fontWeight: 600 }}>
          {hovered.status}: YES {hovered.yes} | NO {hovered.no} (Total {hovered.yes + hovered.no})
        </div>
      )}
    </div>
  );
}

const fmtCurrency = (v: any) => {
  const n = Number(v || 0);
  const abs = Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `$ -${abs}` : `$ ${abs}`;
};

const statusBadgeStyle = (st: string): React.CSSProperties => {
  if (st === 'Sub Time Expired') return { backgroundColor: '#fde8e8', color: '#c53030', border: '1px solid #feb2b2' };
  if (st === 'No Tech Clocking') return { backgroundColor: '#edf2f7', color: '#4a5568', border: '1px solid #cbd5e0' };
  if (st === 'Sub Due NOW') return { backgroundColor: '#fef3c7', color: '#b45309', border: '1px solid #fcd34d' };
  return { backgroundColor: '#dcfce7', color: '#15803d', border: '1px solid #86efac' };
};

export default function OpenWtyPage() {
  const { dealerId, isGroup } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [selectedMake, setSelectedMake] = useState('Filter Makes');
  const [selectedCat, setSelectedCat] = useState('Filter Categories');
  const [exportOpen, setExportOpen] = useState(false);

  // Detail Table state
  const [searchTerm, setSearchTerm] = useState('');
  const [colStatusFilter, setColStatusFilter] = useState('');
  const [colDeptFilter, setColDeptFilter] = useState('');
  const [colAgeCatFilter, setColAgeCatFilter] = useState('');
  const [colWtyDeptFilter, setColWtyDeptFilter] = useState('');
  const [colAdvisorFilter, setColAdvisorFilter] = useState('');
  const [colMakeFilter, setColMakeFilter] = useState('');
  const [sortCol, setSortCol] = useState<string>('age');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [pageIdx, setPageIdx] = useState(0);
  const pageSize = 25;

  useEffect(() => {
    fetch(`${API_BASE_URL}/reports/periods`)
      .then((r) => r.json())
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPeriods(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const params = new URLSearchParams({ dealerId: String(dealerId) });
        if (selectedPeriod) params.set('period', selectedPeriod);
        if (selectedMake !== 'Filter Makes') params.set('make', selectedMake);
        if (selectedCat !== 'Filter Categories') params.set('category', selectedCat);
        const res = await fetch(`${API_BASE_URL}/reports/open-wty?${params.toString()}`);
        const json = await res.json();
        setData(json);
        setPageIdx(0);
      } catch (err) {
        console.error('Error fetching warranty data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedPeriod, selectedMake, selectedCat]);

  const roTotals = data?.roTotalsByClaimStatus || { rows: [], grandTotal: {}, percentages: {}, pieChart: [] };
  const wtyCosts = data?.wtyCostByClaimStatus || { rows: [], grandTotal: {}, pieChart: [] };
  const wtyDeptFlag = data?.roTotalsByWtyDeptFlag || { rows: [], grandTotal: {} };
  const detailRows: any[] = data?.dataTable || [];

  const darkColorMap: Record<string, string> = {
    '#3366cc': '#24478f',
    '#109618': '#0b6610',
    '#dc3912': '#9e290d',
    '#ff9900': '#b86e00',
  };

  const roTotalsPieData: PieSliceData[] = useMemo(() => {
    const list = roTotals.pieChart || [];
    return list.map((item: any) => ({
      name: item.name,
      value: item.count || item.pct,
      formatted: `${item.count} ROs`,
      percentage: `${item.pct}%`,
      color: item.color || '#3366cc',
      darkColor: darkColorMap[item.color] || '#24478f',
    }));
  }, [roTotals]);

  const wtyCostsPieData: PieSliceData[] = useMemo(() => {
    const list = wtyCosts.pieChart || [];
    return list.map((item: any) => ({
      name: item.name,
      value: item.amount || item.pct,
      formatted: fmtCurrency(item.amount),
      percentage: `${item.pct}%`,
      color: item.color || '#3366cc',
      darkColor: darkColorMap[item.color] || '#24478f',
    }));
  }, [wtyCosts]);

  const filterLists = useMemo(() => {
    const uniq = (fn: (r: any) => string) => Array.from(new Set(detailRows.map(fn).filter(Boolean))).sort();
    return {
      statuses: uniq((r) => r.wty_claim_status),
      depts: uniq((r) => r.department),
      ageCats: ['CURRENT', '31-60', '61-90', '91-120', '>120'].filter((c) => detailRows.some((r) => r.age_cat === c)),
      advisors: uniq((r) => r.advisor),
      makes: uniq((r) => r.make),
    };
  }, [detailRows]);

  const filteredDetails = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = detailRows.filter((r) => {
      if (colStatusFilter && r.wty_claim_status !== colStatusFilter) return false;
      if (colDeptFilter && r.department !== colDeptFilter) return false;
      if (colAgeCatFilter && r.age_cat !== colAgeCatFilter) return false;
      if (colWtyDeptFilter && r.wty_dept !== colWtyDeptFilter) return false;
      if (colAdvisorFilter && r.advisor !== colAdvisorFilter) return false;
      if (colMakeFilter && r.make !== colMakeFilter) return false;
      if (q) {
        const hay = `${r.ro_no} ${r.customer_name} ${r.advisor} ${r.rego} ${r.make} ${r.carline} ${r.department} ${r.wty_claim_status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const va = a[sortCol];
      const vb = b[sortCol];
      const na = Number(va);
      const nb = Number(vb);
      if (!Number.isNaN(na) && !Number.isNaN(nb) && va !== '' && vb !== '') {
        return sortAsc ? na - nb : nb - na;
      }
      return sortAsc
        ? String(va || '').localeCompare(String(vb || ''))
        : String(vb || '').localeCompare(String(va || ''));
    });
    return list;
  }, [detailRows, colStatusFilter, colDeptFilter, colAgeCatFilter, colWtyDeptFilter, colAdvisorFilter, colMakeFilter, searchTerm, sortCol, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredDetails.length / pageSize));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const pagedDetails = filteredDetails.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleSort = (col: string) => {
    if (sortCol === col) setSortAsc(!sortAsc);
    else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  const resetDetailFilters = () => {
    setSearchTerm('');
    setColStatusFilter('');
    setColDeptFilter('');
    setColAgeCatFilter('');
    setColWtyDeptFilter('');
    setColAdvisorFilter('');
    setColMakeFilter('');
    setPageIdx(0);
  };

  const handleSummaryExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = ['Section', 'Status', 'CURRENT', '31-60', '61-90', '91-120', '>120', 'Total'];
    const rows: (string | number)[][] = [];
    (roTotals.rows || []).forEach((r: any) => {
      rows.push(['RO Totals', r.status, r.current, r.age31_60, r.age61_90, r.age91_120, r.over120, r.total]);
    });
    (wtyCosts.rows || []).forEach((r: any) => {
      rows.push(['Wty Cost ($)', r.status, fmtCurrency(r.current), fmtCurrency(r.age31_60), fmtCurrency(r.age61_90), fmtCurrency(r.age91_120), fmtCurrency(r.over120), fmtCurrency(r.total)]);
    });
    const periodSlug = String(data?.period || selectedPeriod || 'Latest').replace(/\s+/g, '_');
    const filename = `Open_Warranty_Analysis_${periodSlug}`;
    if (type === 'csv') downloadCSV(filename, headers, rows);
    else downloadXLS(filename, headers, rows, 'Warranty Analysis');
    setExportOpen(false);
  };

  const handleDetailExport = (type: 'csv' | 'xls' | 'copy') => {
    const headers = [
      'Location', 'Wty Claim Status', 'Claim Sub Due Days', 'RO Number', 'Dept', 'Category',
      'Age', 'Age Cat', 'RO Last Updated', 'Expected Close Date', 'Cus Inv Status', 'Int Inv Status',
      'Wty Inv Status', 'Wty Dept', 'RO Advisor', 'Parts on Order', 'RO Date', 'Prom Date',
      'Last Tech Clock Date', 'Customer Name', 'Make', 'Carline', 'Rego', 'Stock#',
      'Cus Cost', 'Wty Cost', 'Int Cost',
    ];
    const rows = filteredDetails.map((r) => [
      r.location || '', r.wty_claim_status || '', r.claim_sub_due_days ?? '', r.ro_no || '',
      r.department || '', r.category || '', r.age ?? '', r.age_cat || '',
      r.last_update || '', r.expected_close_date || '', r.c_inv_status || '', r.i_inv_status || '',
      r.w_inv_status || '', r.wty_dept || '', r.advisor || '', r.part_bo || '',
      r.ro_date || '', r.promised_date || '', r.last_clock_date || '', r.customer_name || '',
      r.make || '', r.carline || '', r.rego || '', r.stock_no || '',
      r.open_c_cost || '0.00', r.open_w_cost || '0.00', r.open_i_cost || '0.00',
    ]);
    if (type === 'copy') {
      const tsv = [headers.join('\t'), ...rows.map((row) => row.join('\t'))].join('\n');
      navigator.clipboard?.writeText(tsv).catch(() => {});
      return;
    }
    const periodSlug = String(data?.period || selectedPeriod || 'Latest').replace(/\s+/g, '_');
    const filename = `Open_Warranty_RO_Details_${periodSlug}`;
    if (type === 'csv') downloadCSV(filename, headers, rows);
    else downloadXLS(filename, headers, rows, 'Open Warranty ROs');
  };

  const lastUpdatedLabel = data?.lastUpdated
    ? new Date(data.lastUpdated).toLocaleString('en-AU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="page-container" style={{ maxWidth: '1600px', width: '100%' }}>
      {/* Header matching live ABSee */}
      <div className="report-header" style={{ marginBottom: '16px' }}>
        <h1 className="report-title">Open Warranty Analysis</h1>
        {lastUpdatedLabel && (
          <div style={{ fontSize: '12px', color: '#4a5568', marginBottom: '8px' }}>
            <strong>Last Updated</strong>: {lastUpdatedLabel}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
          <select
            className="filter-select"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="">Current Report ({data?.period || 'Latest'})</option>
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            className="filter-select"
            value={selectedMake}
            onChange={(e) => setSelectedMake(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px' }}
          >
            <option>Filter Makes</option>
            {(data?.filterOptions?.makes || ['Hyundai', 'Chery']).map((m: string) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            className="filter-select"
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px' }}
          >
            <option>Filter Categories</option>
            {(data?.filterOptions?.categories || ['Warranty', 'In Progress', 'Internal']).map((c: string) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <span
            onClick={() => { setSelectedMake('Filter Makes'); setSelectedCat('Filter Categories'); }}
            style={{ color: '#2c5e9e', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </span>
        </div>
      </div>

      {loading && !data && (
        <div style={{ padding: '80px', textAlign: 'center', color: '#2c5e9e', fontSize: '15px' }}>
          ⏳ Loading Open Warranty Analysis Data...
        </div>
      )}

      {data && (
        <>
          {/* Section 1: RO Totals by Claim Status and Ageing */}
          <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'center', marginBottom: '28px' }}>
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
                RO Totals by Claim Status and Ageing
              </h3>
              <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <table className="report-table" style={{ fontSize: '11.5px' }}>
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th className="text-right">CURRENT</th>
                      <th className="text-right">31-60</th>
                      <th className="text-right">61-90</th>
                      <th className="text-right">91-120</th>
                      <th className="text-right">&gt;120</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(roTotals.rows || []).map((r: any) => (
                      <tr key={r.status}>
                        <td style={{ fontWeight: 600 }}>{r.status}</td>
                        <td className="text-right">{r.current}</td>
                        <td className="text-right">{r.age31_60}</td>
                        <td className="text-right">{r.age61_90}</td>
                        <td className="text-right">{r.age91_120}</td>
                        <td className="text-right">{r.over120}</td>
                        <td className="text-right" style={{ fontWeight: 700 }}>{r.total}</td>
                      </tr>
                    ))}
                    <tr className="total-row">
                      <td><strong>Grand Total</strong></td>
                      <td className="text-right">{roTotals.grandTotal?.current ?? 0}</td>
                      <td className="text-right">{roTotals.grandTotal?.age31_60 ?? 0}</td>
                      <td className="text-right">{roTotals.grandTotal?.age61_90 ?? 0}</td>
                      <td className="text-right">{roTotals.grandTotal?.age91_120 ?? 0}</td>
                      <td className="text-right">{roTotals.grandTotal?.over120 ?? 0}</td>
                      <td className="text-right"><strong>{roTotals.grandTotal?.total ?? 0}</strong></td>
                    </tr>
                    <tr style={{ background: '#f7fafc', fontWeight: 600, color: '#4a5568' }}>
                      <td className="text-right">%</td>
                      <td className="text-right">{roTotals.percentages?.current ?? '0.0%'}</td>
                      <td className="text-right">{roTotals.percentages?.age31_60 ?? '0.0%'}</td>
                      <td className="text-right">{roTotals.percentages?.age61_90 ?? '0.0%'}</td>
                      <td className="text-right">{roTotals.percentages?.age91_120 ?? '0.0%'}</td>
                      <td className="text-right">{roTotals.percentages?.over120 ?? '0.0%'}</td>
                      <td className="text-right">{roTotals.percentages?.total ?? '100.0%'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', marginBottom: 0 }}>
              <PieChart3D title="RO Totals by Claim Status" data={roTotalsPieData} width={440} height={270} />
            </div>
          </div>

          {/* Section 2: Wty Cost by Claim Status and Ageing */}
          <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'center', marginBottom: '28px' }}>
            <div>
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
                Wty Cost by Claim Status and Ageing
              </h3>
              <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                <table className="report-table" style={{ fontSize: '11.5px' }}>
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th className="text-right">CURRENT</th>
                      <th className="text-right">31-60</th>
                      <th className="text-right">61-90</th>
                      <th className="text-right">91-120</th>
                      <th className="text-right">&gt;120</th>
                      <th className="text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(wtyCosts.rows || []).map((r: any) => (
                      <tr key={r.status}>
                        <td style={{ fontWeight: 600 }}>{r.status}</td>
                        <td className="text-right">{fmtCurrency(r.current)}</td>
                        <td className="text-right">{fmtCurrency(r.age31_60)}</td>
                        <td className="text-right">{fmtCurrency(r.age61_90)}</td>
                        <td className="text-right">{fmtCurrency(r.age91_120)}</td>
                        <td className="text-right">{fmtCurrency(r.over120)}</td>
                        <td className="text-right" style={{ fontWeight: 700 }}>{fmtCurrency(r.total)}</td>
                      </tr>
                    ))}
                    <tr className="total-row">
                      <td><strong>Grand Total</strong></td>
                      <td className="text-right">{fmtCurrency(wtyCosts.grandTotal?.current)}</td>
                      <td className="text-right">{fmtCurrency(wtyCosts.grandTotal?.age31_60)}</td>
                      <td className="text-right">{fmtCurrency(wtyCosts.grandTotal?.age61_90)}</td>
                      <td className="text-right">{fmtCurrency(wtyCosts.grandTotal?.age91_120)}</td>
                      <td className="text-right">{fmtCurrency(wtyCosts.grandTotal?.over120)}</td>
                      <td className="text-right"><strong>{fmtCurrency(wtyCosts.grandTotal?.total)}</strong></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', marginBottom: 0 }}>
              <PieChart3D title="Warranty Cost by Claim Status" data={wtyCostsPieData} width={440} height={270} />
            </div>
          </div>

          {/* Section 3: RO Totals by Wty Dept Flag matching ABSee */}
          {(wtyDeptFlag.rows || []).length > 0 && (
            <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
                  RO Totals by Wty Dept Flag
                </h3>
                <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                  <table className="report-table" style={{ fontSize: '11.5px' }}>
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th className="text-right">YES</th>
                        <th className="text-right">NO</th>
                        <th className="text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {wtyDeptFlag.rows.map((r: WtyDeptRow) => (
                        <tr key={r.status}>
                          <td style={{ fontWeight: 600 }}>{r.status}</td>
                          <td className="text-right">{r.yes}</td>
                          <td className="text-right">{r.no}</td>
                          <td className="text-right" style={{ fontWeight: 700 }}>{r.total}</td>
                        </tr>
                      ))}
                      <tr className="total-row">
                        <td><strong>Grand Total</strong></td>
                        <td className="text-right">{wtyDeptFlag.grandTotal?.yes ?? 0}</td>
                        <td className="text-right">{wtyDeptFlag.grandTotal?.no ?? 0}</td>
                        <td className="text-right"><strong>{wtyDeptFlag.grandTotal?.total ?? 0}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="report-card" style={{ padding: '16px', marginBottom: 0 }}>
                <WtyDeptGroupedBarChart rows={wtyDeptFlag.rows} />
              </div>
            </div>
          )}

          {/* Summary Download Table button matching ABSee placement */}
          <div style={{ marginBottom: '22px', position: 'relative', display: 'inline-block' }}>
            <button
              className="btn-primary"
              onClick={() => setExportOpen(!exportOpen)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <span>DOWNLOAD TABLE |</span>
              <span style={{ fontSize: '10px' }}>▼</span>
            </button>
            {exportOpen && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                marginTop: '4px',
                background: '#ffffff',
                border: '1px solid #cbd5e0',
                borderRadius: '4px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 100,
                minWidth: '160px',
              }}>
                <button
                  onClick={() => handleSummaryExport('csv')}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', border: 'none', background: 'none', fontSize: '12px', cursor: 'pointer', color: '#2d3748' }}
                >
                  📥 Export to CSV
                </button>
                <button
                  onClick={() => handleSummaryExport('xls')}
                  style={{ width: '100%', textAlign: 'left', padding: '8px 14px', border: 'none', background: 'none', fontSize: '12px', cursor: 'pointer', color: '#2d3748', borderTop: '1px solid #edf2f7' }}
                >
                  📊 Export to XLS
                </button>
              </div>
            )}
          </div>

          {/* Section 4: Warranty RO Detail Table matching ABSee */}
          {detailRows.length > 0 && (
            <div className="report-card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button className="btn-secondary" onClick={() => handleDetailExport('copy')}>Copy Data</button>
                  <button className="btn-secondary" onClick={() => handleDetailExport('csv')}>Export CSV</button>
                  <button className="btn-secondary" onClick={() => handleDetailExport('xls')}>Export Excel</button>
                  <button className="btn-secondary" onClick={resetDetailFilters}>Remove Filters</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568' }}>Search:</span>
                  <input
                    type="search"
                    className="filter-input"
                    placeholder="RO, customer, advisor, rego..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setPageIdx(0); }}
                    style={{ padding: '5px 10px', fontSize: '12px', width: '220px' }}
                  />
                </div>
              </div>

              {/* Column Filter Strip */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <select className="filter-select" value={colStatusFilter} onChange={(e) => { setColStatusFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">All Claim Status</option>
                  {filterLists.statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select className="filter-select" value={colDeptFilter} onChange={(e) => { setColDeptFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">All Depts</option>
                  {filterLists.depts.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <select className="filter-select" value={colAgeCatFilter} onChange={(e) => { setColAgeCatFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">All Age Cats</option>
                  {filterLists.ageCats.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <select className="filter-select" value={colWtyDeptFilter} onChange={(e) => { setColWtyDeptFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">Wty Dept: All</option>
                  <option value="YES">YES</option>
                  <option value="NO">NO</option>
                </select>
                <select className="filter-select" value={colAdvisorFilter} onChange={(e) => { setColAdvisorFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">All Advisors</option>
                  {filterLists.advisors.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
                <select className="filter-select" value={colMakeFilter} onChange={(e) => { setColMakeFilter(e.target.value); setPageIdx(0); }} style={{ fontSize: '11.5px', padding: '4px 8px' }}>
                  <option value="">All Makes</option>
                  {filterLists.makes.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div className="table-wrapper" style={{ marginBottom: '10px' }}>
                <table className="report-table" style={{ fontSize: '11px', whiteSpace: 'nowrap' }}>
                  <thead>
                    <tr>
                      {isGroup && <th onClick={() => toggleSort('location')} style={{ cursor: 'pointer' }}>Location</th>}
                      <th onClick={() => toggleSort('wty_claim_status')} style={{ cursor: 'pointer' }}>Wty Claim Status</th>
                      <th className="text-right" onClick={() => toggleSort('claim_sub_due_days')} style={{ cursor: 'pointer' }}>Claim Sub Due Days</th>
                      <th onClick={() => toggleSort('ro_no')} style={{ cursor: 'pointer' }}>RO Number</th>
                      <th onClick={() => toggleSort('department')} style={{ cursor: 'pointer' }}>Dept</th>
                      <th onClick={() => toggleSort('category')} style={{ cursor: 'pointer' }}>Category</th>
                      <th className="text-right" onClick={() => toggleSort('age')} style={{ cursor: 'pointer' }}>Age</th>
                      <th onClick={() => toggleSort('age_cat')} style={{ cursor: 'pointer' }}>Age Cat</th>
                      <th>RO Last Updated</th>
                      <th>Expected Close Date</th>
                      <th>Cus Inv Status</th>
                      <th>Int Inv Status</th>
                      <th>Wty Inv Status</th>
                      <th>Wty Dept</th>
                      <th onClick={() => toggleSort('advisor')} style={{ cursor: 'pointer' }}>RO Advisor</th>
                      <th>Parts on Order</th>
                      <th>RO Date</th>
                      <th>Prom Date</th>
                      <th>Last Tech Clock Date</th>
                      <th onClick={() => toggleSort('customer_name')} style={{ cursor: 'pointer' }}>Customer Name</th>
                      <th>Make</th>
                      <th>Carline</th>
                      <th>Rego</th>
                      <th>Stock#</th>
                      <th className="text-right">Cus Cost</th>
                      <th className="text-right">Wty Cost</th>
                      <th className="text-right">Int Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedDetails.map((r, idx) => {
                      const due = Number(r.claim_sub_due_days ?? 0);
                      return (
                        <tr key={`${r.dealer_id || ''}-${r.ro_no}-${idx}`}>
                          {isGroup && <td>{r.location}</td>}
                          <td>
                            <span style={{ ...statusBadgeStyle(r.wty_claim_status), padding: '2px 7px', borderRadius: '3px', fontWeight: 600, fontSize: '10.5px' }}>
                              {r.wty_claim_status}
                            </span>
                          </td>
                          <td className="text-right" style={{ fontWeight: 700, color: due < 0 ? '#c53030' : due <= 3 ? '#d97706' : '#2d3748' }}>
                            {r.claim_sub_due_days}
                          </td>
                          <td style={{ fontWeight: 600, color: '#2b6cb0' }}>{r.ro_no}</td>
                          <td>{r.department}</td>
                          <td>{r.category}</td>
                          <td className="text-right">{r.age}</td>
                          <td>{r.age_cat}</td>
                          <td>{r.last_update || '—'}</td>
                          <td>{r.expected_close_date || '—'}</td>
                          <td>{r.c_inv_status || '—'}</td>
                          <td>{r.i_inv_status || '—'}</td>
                          <td>{r.w_inv_status || '—'}</td>
                          <td>{r.wty_dept}</td>
                          <td>{r.advisor}</td>
                          <td>{r.part_bo || 'NO'}</td>
                          <td>{r.ro_date}</td>
                          <td>{r.promised_date}</td>
                          <td>{r.last_clock_date || '—'}</td>
                          <td>{r.customer_name}</td>
                          <td>{r.make}</td>
                          <td>{r.carline}</td>
                          <td>{r.rego || '—'}</td>
                          <td>{r.stock_no || '—'}</td>
                          <td className="text-right">{r.open_c_cost || '0.00'}</td>
                          <td className="text-right" style={{ fontWeight: 600 }}>{r.open_w_cost || '0.00'}</td>
                          <td className="text-right">{r.open_i_cost || '0.00'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: '#4a5568' }}>
                <span>
                  Showing {filteredDetails.length === 0 ? 0 : safePage * pageSize + 1} to {Math.min(filteredDetails.length, (safePage + 1) * pageSize)} of {filteredDetails.length} entries
                </span>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <button className="btn-secondary" disabled={safePage === 0} onClick={() => setPageIdx(Math.max(0, safePage - 1))} style={{ padding: '4px 10px', fontSize: '11px' }}>
                    Previous
                  </button>
                  <span style={{ padding: '0 8px', fontWeight: 600 }}>
                    Page {safePage + 1} of {totalPages}
                  </span>
                  <button className="btn-secondary" disabled={safePage >= totalPages - 1} onClick={() => setPageIdx(Math.min(totalPages - 1, safePage + 1))} style={{ padding: '4px 10px', fontSize: '11px' }}>
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
