"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import PieChart3D, { PieSliceData } from '@/components/PieChart3D';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function DeptLabourPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [hoveredRateCat, setHoveredRateCat] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 250);
    return () => clearTimeout(t);
  }, [searchTerm]);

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
        setLoading((prev) => (data ? prev : true));
        const params = new URLSearchParams({ dealerId: String(dealerId) });
        if (selectedPeriod) params.set('period', selectedPeriod);
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/dept-labour?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching dept labour data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedPeriod, debouncedSearch]);

  const kpis = data?.sidebarKPIs || {};
  const catTable = data?.categoryTable || [];
  const catTotals = data?.categoryTotals || {};
  const detailedTypes = data?.detailedTypes || [];

  // Dynamic 3D Pie Chart: Sales Mix %
  const salesMixPieData: PieSliceData[] = useMemo(() => {
    if (!data?.salesMix) return [];
    const palette: Record<string, { color: string; darkColor: string }> = {
      Customer: { color: '#3366cc', darkColor: '#24478f' },
      Internal: { color: '#dc3912', darkColor: '#9e290d' },
      Warranty: { color: '#109618', darkColor: '#0b6610' },
    };

    return (data.salesMix as any[]).map((mixItem: any, idx: number) => {
      const catName = mixItem?.category || ['Customer', 'Internal', 'Warranty'][idx] || `Category ${idx + 1}`;
      const catRow = catTable.find((c: any) => c.category === catName) || catTable[idx];
      const soldAmt = catRow?.invSoldAmt ?? 0;
      const pctVal = mixItem?.percent ?? 0;
      const colors = palette[catName] || { color: mixItem?.color || '#3366cc', darkColor: '#24478f' };
      return {
        name: catName,
        value: soldAmt > 0 ? soldAmt : pctVal,
        formatted: `$${soldAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        percentage: `${pctVal}%`,
        color: colors.color,
        darkColor: colors.darkColor,
      };
    });
  }, [data, catTable]);

  // Dynamic 3D Pie Chart: Lost Labour Gross
  const lostLabourGrossPieData: PieSliceData[] = useMemo(() => {
    if (!data?.lostLabourGross) return [];
    const totalLost = data.lostLabourGross.reduce((s: number, i: any) => s + (i.amount || 0), 0);
    return data.lostLabourGross.map((item: any) => {
      const pct = totalLost > 0 ? ((item.amount / totalLost) * 100).toFixed(1) + '%' : '0%';
      const isWarranty = item.category === 'Warranty';
      return {
        name: item.category,
        value: item.amount,
        formatted: `$${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
        percentage: pct,
        color: isWarranty ? '#109618' : '#3366cc',
        darkColor: isWarranty ? '#0b6610' : '#24478f',
      };
    });
  }, [data]);

  const filteredDetailedTypes = detailedTypes;

  const handleExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = [
      'Category',
      'Sale Type',
      'No Inv',
      'Sales Mix',
      'RO Cost Hours',
      'RO Sold Hours',
      'RO Sold Amt ($)',
      'Hrs Per Inv',
      'Lab $ Per Inv',
      'Eff Lab Rate ($)',
      'Std Rate ($)',
      'Rcvy Rate ($)',
      'Efficiency %',
      'Lost Gross ($)'
    ];

    const rows = detailedTypes.map((r: any) => [
      r.category,
      r.saleType,
      r.noInv,
      r.salesMix,
      r.roCost.toFixed(2),
      r.roSold.toFixed(2),
      r.roSoldAmt.toFixed(2),
      r.hrsPerInv.toFixed(2),
      r.labPerInv.toFixed(2),
      r.effRate.toFixed(2),
      r.stdRate.toFixed(2),
      r.rcvyRate.toFixed(2),
      r.effPct,
      r.lostGross.toFixed(2),
    ]);

    const filename = `Dept_Labour_Performance_${selectedPeriod.replace(/\s+/g, '_')}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Dept Labour Performance');
    }
    setExportOpen(false);
  };

  return (
    <div className="page-container" style={{ maxWidth: '1780px' }}>
      {/* Title matching screenshot */}
      <div className="report-header" style={{ marginBottom: '18px' }}>
        <h1 className="report-title">
          Dept Labour Performance
        </h1>
        <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <select 
            className="filter-select" 
            value={selectedPeriod} 
            onChange={(e) => setSelectedPeriod(e.target.value)}
            style={{ fontWeight: 600, padding: '5px 12px' }}
          >
            <option value="">Latest Synced Report</option>
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#2b6cb0', backgroundColor: '#ebf8ff', padding: '4px 10px', borderRadius: '4px', border: '1px solid #bee3f8' }}>
            📍 {dealerName}
          </span>
        </div>
      </div>

      {loading && !data && (
        <div style={{ padding: '80px', textAlign: 'center', color: '#2c5e9e', fontSize: '15px' }}>
          ⏳ Loading Dept Labour Performance Data for {dealerName}...
        </div>
      )}

      {data && (
        <>
          {/* Top 3 Visualizations Row matching screenshot */}
          <div className="responsive-grid-3" style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr 1fr', gap: '20px', marginBottom: '24px', alignItems: 'stretch' }}>
            
            {/* Chart 1: Sales Mix % 3D Pie Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column' }}>
              <PieChart3D
                title="Sales Mix %"
                data={salesMixPieData}
                width={380}
                height={280}
              />
            </div>

            {/* Chart 2: Eff Lab Rate $ vs Lab Rcvy Rate $ Column Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', userSelect: 'none' }}>
              <h3
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#1a365d',
                  marginBottom: '6px',
                  textAlign: 'center',
                  letterSpacing: '0.2px',
                }}
              >
                Labour Rates Comparison
              </h3>

              {(() => {
                const rates = (data?.ratesComparison || []).length > 0
                  ? data.ratesComparison
                  : [
                      { category: 'Customer', effRate: 170.37, sellRate: 170.68 },
                      { category: 'Internal', effRate: 124.26, sellRate: 125.00 },
                      { category: 'Warranty', effRate: 165.56, sellRate: 146.32 },
                      { category: 'Total', effRate: 170.58, sellRate: 151.95 },
                    ];
                const rateItems = rates.slice(0, 4);
                const rawMax = Math.max(180, ...rateItems.map((r: any) => Math.max(r.effRate || 0, r.sellRate || 0)));
                const rawMin = Math.min(100, ...rateItems.map((r: any) => Math.min(r.effRate || 100, r.sellRate || 100)));
                const yMin = Math.floor(rawMin / 20) * 20;
                let yMax = Math.ceil(rawMax / 20) * 20;
                if (yMax - rawMax < 15) yMax += 20;
                const ticks = Array.from({ length: 6 }, (_, i) => Math.round(yMin + ((yMax - yMin) * i) / 5));

                const left = 54;
                const right = 506;
                const top = 34;
                const bottom = 234;
                const plotH = bottom - top;
                const plotW = right - left;
                const barW = 30;
                const barGap = 8;

                return (
                  <div style={{ width: '100%', display: 'flex', flexDirection: 'column', flex: 1 }}>
                    {/* Full-width 280px SVG Canvas matching PieChart3D canvas height */}
                    <div style={{ position: 'relative', width: '100%', height: '280px', flexShrink: 0 }}>
                      <svg viewBox="0 0 520 280" style={{ width: '100%', height: '100%', display: 'block' }}>
                        {ticks.map((v, i) => {
                          const y = bottom - ((v - yMin) / Math.max(1, yMax - yMin)) * plotH;
                          return (
                            <g key={v}>
                              <line
                                x1={left}
                                y1={y}
                                x2={right}
                                y2={y}
                                stroke={i === 0 ? '#cbd5e1' : '#edf2f7'}
                                strokeWidth={i === 0 ? '1.2' : '1'}
                              />
                              <text x={left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b" fontWeight="500">
                                ${v}
                              </text>
                            </g>
                          );
                        })}

                        {rateItems.map((item: any, idx: number) => {
                          const cx = left + ((idx + 0.5) * plotW) / Math.max(1, rateItems.length);
                          const eff = item.effRate || 0;
                          const sell = item.sellRate || 0;
                          const effH = Math.max(4, ((eff - yMin) / Math.max(1, yMax - yMin)) * plotH);
                          const sellH = Math.max(4, ((sell - yMin) / Math.max(1, yMax - yMin)) * plotH);
                          const effY = bottom - effH;
                          const sellY = bottom - sellH;
                          const effX = cx - barW - barGap / 2;
                          const sellX = cx + barGap / 2;
                          const isHovered = hoveredRateCat === item.category;

                          return (
                            <g
                              key={item.category}
                              style={{ cursor: 'pointer' }}
                              onMouseEnter={() => setHoveredRateCat(item.category)}
                              onMouseLeave={() => setHoveredRateCat(null)}
                            >
                              {isHovered && (
                                <rect
                                  x={cx - 46}
                                  y={top - 6}
                                  width={92}
                                  height={plotH + 6}
                                  fill="#eff6ff"
                                  rx="6"
                                />
                              )}
                              <rect
                                x={effX}
                                y={effY}
                                width={barW}
                                height={effH}
                                fill={isHovered ? '#2554b8' : '#3366cc'}
                                rx="3"
                              >
                                <title>{item.category} Eff Lab Rate: ${eff.toFixed(2)}</title>
                              </rect>
                              <text
                                x={effX + barW / 2}
                                y={effY - 5}
                                textAnchor="middle"
                                fontSize="10.5"
                                fontWeight="700"
                                fill="#1e40af"
                              >
                                ${eff.toFixed(0)}
                              </text>

                              <rect
                                x={sellX}
                                y={sellY}
                                width={barW}
                                height={sellH}
                                fill={isHovered ? '#b92b0c' : '#dc3912'}
                                rx="3"
                              >
                                <title>{item.category} Lab Rcvy Rate: ${sell.toFixed(2)}</title>
                              </rect>
                              <text
                                x={sellX + barW / 2}
                                y={sellY - 5}
                                textAnchor="middle"
                                fontSize="10.5"
                                fontWeight="700"
                                fill="#b91c1c"
                              >
                                ${sell.toFixed(0)}
                              </text>

                              <text x={cx} y={bottom + 22} textAnchor="middle" fontSize="12" fill="#334155" fontWeight="600">
                                {item.category}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    {/* Legend strip matching PieChart3D box model */}
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 20,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        width: '98%',
                        margin: '4px auto 0 auto',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#2d3748',
                        padding: '8px 10px',
                        backgroundColor: '#ffffff',
                        borderRadius: '4px',
                        borderTop: '1px solid #e2e8f0',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            border: '1.5px solid transparent',
                          }}
                        >
                          <span style={{ width: '9px', height: '9px', backgroundColor: '#3366cc', borderRadius: '50%', display: 'inline-block' }} />
                          <span style={{ fontWeight: 600, color: '#334155' }}>Eff Lab Rate $</span>
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 8px',
                            borderRadius: '4px',
                            border: '1.5px solid transparent',
                          }}
                        >
                          <span style={{ width: '9px', height: '9px', backgroundColor: '#dc3912', borderRadius: '50%', display: 'inline-block' }} />
                          <span style={{ fontWeight: 600, color: '#334155' }}>Lab Rcvy Rate $</span>
                        </span>
                      </div>
                    </div>

                    {/* Breakdown summary box matching PieChart3D */}
                    <div
                      style={{
                        marginTop: '8px',
                        padding: '8px 12px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '6px',
                        fontSize: '11px',
                        color: '#475569',
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                        <span style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 800, color: '#64748b', letterSpacing: '0.4px' }}>
                          Rates Comparison ({rateItems.length})
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', width: '100%' }}>
                        {rateItems.map((item: any) => {
                          const isHovered = hoveredRateCat === item.category;
                          return (
                            <div
                              key={item.category}
                              onMouseEnter={() => setHoveredRateCat(item.category)}
                              onMouseLeave={() => setHoveredRateCat(null)}
                              style={{
                                cursor: 'pointer',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                backgroundColor: '#ffffff',
                                border: isHovered ? '1.5px solid #3366cc' : '1px solid #e2e8f0',
                                boxShadow: isHovered ? '0 2px 6px rgba(51, 102, 204, 0.2)' : '0 1px 2px rgba(0,0,0,0.04)',
                                fontSize: '11px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <strong style={{ color: isHovered ? '#0f172a' : '#334155', fontWeight: 700 }}>
                                {item.category}:
                              </strong>
                              <span style={{ color: '#1e40af', fontWeight: 600 }}>
                                Eff ${(item.effRate || 0).toFixed(2)}
                              </span>
                              <span style={{ color: '#cbd5e1' }}>|</span>
                              <span style={{ color: '#b91c1c', fontWeight: 600 }}>
                                Rcvy ${(item.sellRate || 0).toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Chart 3: Lost Lab Gross 3D Pie Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column' }}>
              <PieChart3D
                title="Lost Lab Gross"
                data={lostLabourGrossPieData}
                width={380}
                height={280}
              />
            </div>

          </div>

          {/* Tables and Sidebar KPI Grid matching screenshot */}
          <div className="responsive-grid-sidebar" style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: '20px', alignItems: 'start' }}>
            <div>
              {/* Table 1: Category Table matching screenshot */}
              <div className="table-wrapper" style={{ marginBottom: '22px', boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
                <table className="report-table" style={{ fontSize: '11px' }}>
                  <thead>
                    <tr>
                      <th>Sale Type Category</th>
                      <th className="text-right">No Inv</th>
                      <th className="text-right">Sales Mix</th>
                      <th className="text-right">Inv Cost Hours</th>
                      <th className="text-right">Inv Sold Hours</th>
                      <th className="text-right">Inv Sold Amt $</th>
                      <th className="text-right">Hrs Sold Per Inv</th>
                      <th className="text-right">Lab $ Per Inv</th>
                      <th className="text-right">Eff Lab Rate $</th>
                      <th className="text-right">Std Lab Rate $</th>
                      <th className="text-right">Lab Rcvy Rate $</th>
                      <th className="text-right">Efficiency %</th>
                      <th className="text-right">Lost Lab Gross</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catTable.map((row: any) => (
                      <tr key={row.category}>
                        <td style={{ fontWeight: 700 }}>{row.category}</td>
                        <td className="text-right">{row.noInv.toLocaleString()}</td>
                        <td className="text-right">{row.salesMix}</td>
                        <td className="text-right">{row.invCostHours.toFixed(2)}</td>
                        <td className="text-right">{row.invSoldHours.toFixed(2)}</td>
                        <td className="text-right">${row.invSoldAmt.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{row.hrsSoldPerInv.toFixed(2)}</td>
                        <td className="text-right">${row.labPerInv.toFixed(2)}</td>
                        <td className="text-right" style={{ fontWeight: 600 }}>${row.effLabRate.toFixed(2)}</td>
                        <td className="text-right">${row.stdLabRate.toFixed(2)}</td>
                        <td className="text-right">${row.labRcvyRate.toFixed(2)}</td>
                        <td className="text-right">
                          <span className={parseFloat(row.efficiency) >= 100 ? 'badge badge-green' : 'badge badge-orange'}>
                            {row.efficiency}
                          </span>
                        </td>
                        <td className="text-right" style={{ color: row.lostLabGross > 0 ? '#c53030' : 'inherit', fontWeight: row.lostLabGross > 0 ? 600 : 400 }}>
                          ${row.lostLabGross.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    {catTotals && (
                      <tr className="total-row">
                        <td><strong>Total</strong></td>
                        <td className="text-right">{catTotals.noInv?.toLocaleString()}</td>
                        <td className="text-right">{catTotals.salesMix}</td>
                        <td className="text-right">{catTotals.invCostHours?.toFixed(2)}</td>
                        <td className="text-right">{catTotals.invSoldHours?.toFixed(2)}</td>
                        <td className="text-right">${catTotals.invSoldAmt?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{catTotals.hrsSoldPerInv}</td>
                        <td className="text-right">${catTotals.labPerInv?.toFixed(2)}</td>
                        <td className="text-right" style={{ fontWeight: 700 }}>${catTotals.effLabRate?.toFixed(2)}</td>
                        <td className="text-right">—</td>
                        <td className="text-right">${catTotals.labRcvyRate?.toFixed(2)}</td>
                        <td className="text-right">{catTotals.efficiency}</td>
                        <td className="text-right" style={{ color: '#c53030', fontWeight: 700 }}>${catTotals.lostLabGross?.toFixed(2)}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table 2: Detailed Sale Types */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#1a365d' }}>Detailed Sale Type Analysis</span>
                <input
                  type="text"
                  placeholder="Filter sale types (e.g., 'KIA', 'FLEET')..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    padding: '4px 10px',
                    fontSize: '11px',
                    borderRadius: '4px',
                    border: '1px solid #cbd5e0',
                    width: '240px',
                  }}
                />
              </div>

              <div className="table-wrapper" style={{ boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
                <table className="report-table" style={{ fontSize: '11px' }}>
                  <thead>
                    <tr>
                      <th>Sale Type Category</th>
                      <th>Sale Type</th>
                      <th className="text-right">No Inv</th>
                      <th className="text-right">Sales Mix</th>
                      <th className="text-right">RO Cost Hours</th>
                      <th className="text-right">RO Sold Hours</th>
                      <th className="text-right">RO Sold Amt $</th>
                      <th className="text-right">Hrs Per Inv</th>
                      <th className="text-right">Lab $ Per Inv</th>
                      <th className="text-right">Eff Lab Rate $</th>
                      <th className="text-right">Std Hr Lab Rate $</th>
                      <th className="text-right">Lab Rcvy Rate $</th>
                      <th className="text-right">Efficiency %</th>
                      <th className="text-right">Lost Lab Gross</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDetailedTypes.map((row: any, i: number) => (
                      <tr key={i}>
                        <td style={{ color: '#718096' }}>{row.category}</td>
                        <td style={{ fontWeight: 600 }}>{row.saleType}</td>
                        <td className="text-right">{row.noInv}</td>
                        <td className="text-right">{row.salesMix}</td>
                        <td className="text-right">{row.roCost.toFixed(2)}</td>
                        <td className="text-right">{row.roSold.toFixed(2)}</td>
                        <td className="text-right">${row.roSoldAmt.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{row.hrsPerInv.toFixed(2)}</td>
                        <td className="text-right">${row.labPerInv.toFixed(2)}</td>
                        <td className="text-right" style={{ fontWeight: 600 }}>${row.effRate.toFixed(2)}</td>
                        <td className="text-right">${row.stdRate.toFixed(2)}</td>
                        <td className="text-right">${row.rcvyRate.toFixed(2)}</td>
                        <td className="text-right">{row.effPct}</td>
                        <td className="text-right" style={{ color: row.lostGross > 0 ? '#c53030' : 'inherit' }}>
                          ${row.lostGross.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    <tr className="total-row">
                      <td colSpan={2}><strong>Total</strong></td>
                      <td className="text-right">{catTotals.noInv?.toLocaleString() || '0'}</td>
                      <td className="text-right">{catTotals.salesMix || '100%'}</td>
                      <td className="text-right">{(catTotals.invCostHours ?? 0).toFixed(2)}</td>
                      <td className="text-right">{(catTotals.invSoldHours ?? 0).toFixed(2)}</td>
                      <td className="text-right">${(catTotals.invSoldAmt ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="text-right">{catTotals.hrsSoldPerInv ?? 0}</td>
                      <td className="text-right">${(catTotals.labPerInv ?? 0).toFixed(2)}</td>
                      <td className="text-right" style={{ fontWeight: 700 }}>${(catTotals.effLabRate ?? 0).toFixed(2)}</td>
                      <td className="text-right">—</td>
                      <td className="text-right">${(catTotals.labRcvyRate ?? 0).toFixed(2)}</td>
                      <td className="text-right">{catTotals.efficiency || '0.00%'}</td>
                      <td className="text-right" style={{ color: '#c53030', fontWeight: 700 }}>${(catTotals.lostLabGross ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right KPI Sidebar Cards matching screenshot exactly */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Card 1 */}
              <div style={{ 
                background: '#ebf2fa', 
                borderRadius: '4px', 
                overflow: 'hidden', 
                border: '1px solid #cbd5e0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #cbd5e0', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>WIP $</span>
                  <strong style={{ color: '#1a365d' }}>${kpis.wipDollars?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #cbd5e0', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>Dept Avail Hrs</span>
                  <strong>{kpis.deptAvailHrs?.toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #cbd5e0', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>Dept Charge Eff %</span>
                  <strong style={{ color: '#27ae60' }}>{kpis.deptChargeEffPercent?.toFixed(2)}%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>Dept Rec. Rate $</span>
                  <strong style={{ color: '#2c5e9e' }}>${kpis.deptRecRate?.toFixed(2)}</strong>
                </div>
              </div>

              {/* Card 2 */}
              <div style={{ 
                background: '#ebf2fa', 
                borderRadius: '4px', 
                overflow: 'hidden', 
                border: '1px solid #cbd5e0',
                boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #cbd5e0', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>Total ROs</span>
                  <strong style={{ color: '#1a365d' }}>{kpis.totalRos}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', borderBottom: '1px solid #cbd5e0', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>No ROs per Tech</span>
                  <strong>{kpis.noRosPerTech}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', fontSize: '11.5px' }}>
                  <span style={{ fontWeight: 600, color: '#2d3748' }}>No ROs per FTE</span>
                  <strong>{kpis.noRosPerFte}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Action Export Button matching screenshot */}
          <div style={{ marginTop: '16px', position: 'relative', display: 'inline-block' }}>
            <button 
              className="btn-primary" 
              onClick={() => setExportOpen(!exportOpen)}
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <span>DOWNLOAD TABLE</span>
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
                overflow: 'hidden',
              }}>
                <button
                  onClick={() => handleExport('csv')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 14px',
                    border: 'none',
                    background: 'none',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: '#2d3748',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#edf2f7')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <span>📥</span> Export to CSV
                </button>
                <button
                  onClick={() => handleExport('xls')}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '8px 14px',
                    border: 'none',
                    background: 'none',
                    fontSize: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    color: '#2d3748',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#edf2f7')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <span>📊</span> Export to XLS
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
