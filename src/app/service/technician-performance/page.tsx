"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

interface TechRow {
  c: Array<{ v?: any; f?: string; p?: any }>;
}

export default function TechnicianPerformancePage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [rangeMode, setRangeMode] = useState(false);
  const [toPeriod, setToPeriod] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'Booran Cheltenham': false,
    'Cranbourne Hyundai & Chery': false,
  });
  
  // Interactive Filters & Toggles
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showWeighted, setShowWeighted] = useState(false);
  const [showConsolidated, setShowConsolidated] = useState(false);
  const [splitUnapp, setSplitUnapp] = useState(false);
  const [excludeInactive, setExcludeInactive] = useState(false);
  const [selectedSaleType, setSelectedSaleType] = useState('All Sale Types');
  const [showLastDayTrading, setShowLastDayTrading] = useState(false);

  // Active hover technician for crosshair synchronization
  const [hoveredTechIndex, setHoveredTechIndex] = useState<number | null>(null);

  // Chart Series Visibility Toggles
  const [visibleSeries, setVisibleSeries] = useState({
    productivity: true,
    efficiency: true,
    chargeEff: true,
  });

  // Table Sorting
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Dropdown export state
  const [exportOpen, setExportOpen] = useState(false);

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
        const params = new URLSearchParams({ dealerId: String(dealerId) });
        if (selectedPeriod) params.set('period', selectedPeriod);
        if (rangeMode && toPeriod) params.set('toPeriod', toPeriod);
        if (showLastDayTrading && !rangeMode) params.set('lastDay', 'true');
        if (excludeInactive) params.set('excludeInactive', 'true');
        if (selectedSaleType !== 'All Sale Types') params.set('saleType', selectedSaleType);
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/technician-performance?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Failed to load technician performance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedPeriod, rangeMode, toPeriod, showLastDayTrading, excludeInactive, selectedSaleType, debouncedSearch]);

  const toggleGroup = (loc: string) => {
    setExpanded((prev) => ({ ...prev, [loc]: !prev[loc] }));
  };

  const activeSlice = data;
  const chartTable1: TechRow[] = activeSlice?.chartTable1?.rows || [];
  const chartTable2: TechRow[] = activeSlice?.chartTable2?.rows || [];
  const rawRows: TechRow[] = activeSlice?.dataTable?.rows || [];
  const summaries = activeSlice?.dealershipSummaries || [];
  const totals = activeSlice?.totals || {};
  const averages = activeSlice?.averages || {};

  // Unified Chart Dimensions & Responsive Centering
  const chartMargin = { top: 30, right: 40, bottom: 95, left: 60 };
  const numTechs = Math.max(chartTable1.length, chartTable2.length);
  const chartTotalWidth = Math.max(1200, numTechs * 32);
  const chartInnerWidth = chartTotalWidth - chartMargin.left - chartMargin.right;
  const stepX1 = chartTable1.length > 0 ? chartInnerWidth / chartTable1.length : 32;
  const stepX2 = chartTable2.length > 0 ? chartInnerWidth / chartTable2.length : 32;

  const getTechX1 = (i: number) => chartMargin.left + (i + 0.5) * stepX1;
  const getTechX2 = (i: number) => chartMargin.left + (i + 0.5) * stepX2;

  // Filtered Chart items based on search
  const filteredTechIndices = useMemo(() => {
    if (!searchTerm.trim()) return chartTable1.map((_, i) => i);
    const term = searchTerm.toLowerCase();
    return chartTable1
      .map((r, i) => {
        const name = (r.c?.[0]?.v || '').toLowerCase();
        return name.includes(term) ? i : -1;
      })
      .filter((i) => i !== -1);
  }, [chartTable1, searchTerm]);

  // Universal Export to CSV or XLS
  const handleExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = [
      'Location / Technician',
      'Classification',
      'Allocation',
      'Attend Hrs',
      'WIP Change',
      'Avail Hrs',
      'Sold Hrs',
      'Clock Hrs',
      'Non Prod Hrs',
      'Un App Hrs',
      'Labour Sales',
      'Labour GP',
      'Lab GP %',
      'Docs',
      'Productivity %',
      'Efficiency %',
      'Charge Eff %',
    ];

    const rows: (string | number)[][] = [];

    summaries.forEach((s: any) => {
      rows.push([
        s.location,
        'Dealership Total',
        '100%',
        s.attendHrs.toFixed(2),
        s.wipChange.toFixed(2),
        s.availHrs.toFixed(2),
        s.soldHrs.toFixed(2),
        s.clockHrs.toFixed(2),
        s.nonProdHrs.toFixed(2),
        s.unappHrs.toFixed(2),
        `$${s.labourSales.toFixed(2)}`,
        `$${s.labourGP.toFixed(2)}`,
        `${s.labGPPercent.toFixed(2)}%`,
        s.docs.toString(),
        `${s.productivity.toFixed(2)}%`,
        `${s.efficiency.toFixed(2)}%`,
        `${s.chargeEff.toFixed(2)}%`,
      ]);

      const childRows = rawRows.filter((r: any) =>
        (r.c?.[2]?.v || '').includes(s.location.includes('Cheltenham') ? 'Cheltenham' : 'Cranbourne')
      );

      childRows.forEach((r: any) => {
        rows.push([
          `  ${r.c?.[1]?.v || ''} (${r.c?.[0]?.f || r.c?.[0]?.v})`,
          r.c?.[3]?.v || '',
          r.c?.[4]?.f || '100%',
          r.c?.[5]?.v?.toFixed(2) || '0.00',
          r.c?.[6]?.v?.toFixed(2) || '0.00',
          r.c?.[7]?.v?.toFixed(2) || '0.00',
          r.c?.[8]?.v?.toFixed(2) || '0.00',
          r.c?.[9]?.v?.toFixed(2) || '0.00',
          r.c?.[10]?.v?.toFixed(2) || '0.00',
          r.c?.[11]?.v?.toFixed(2) || '0.00',
          r.c?.[12]?.f || '$0.00',
          r.c?.[13]?.f || '$0.00',
          r.c?.[14]?.f || '0.00%',
          (r.c?.[15]?.v || 0).toString(),
          r.c?.[16]?.f || '0.00%',
          r.c?.[17]?.f || '0.00%',
          r.c?.[18]?.f || '0.00%',
        ]);
      });
    });

    const periodSlug = String(data?.period || selectedPeriod || 'Latest').replace(/\s+/g, '_');
    const filename = `Technician_Performance_${periodSlug}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Tech Performance');
    }
    setExportOpen(false);
  };

  const activeTechDetails = hoveredTechIndex !== null ? {
    name: chartTable1[hoveredTechIndex]?.c?.[0]?.v || '',
    prod: chartTable1[hoveredTechIndex]?.c?.[1]?.f || `${((chartTable1[hoveredTechIndex]?.c?.[1]?.v || 0) * 100).toFixed(1)}%`,
    eff: chartTable1[hoveredTechIndex]?.c?.[2]?.f || `${((chartTable1[hoveredTechIndex]?.c?.[2]?.v || 0) * 100).toFixed(1)}%`,
    charge: chartTable1[hoveredTechIndex]?.c?.[3]?.f || `${((chartTable1[hoveredTechIndex]?.c?.[3]?.v || 0) * 100).toFixed(1)}%`,
    sales: chartTable2[hoveredTechIndex]?.c?.[1]?.f || `$${(chartTable2[hoveredTechIndex]?.c?.[1]?.v || 0).toLocaleString()}`,
    gp: chartTable2[hoveredTechIndex]?.c?.[2]?.f || `$${(chartTable2[hoveredTechIndex]?.c?.[2]?.v || 0).toLocaleString()}`,
  } : null;

  return (
    <div className="page-container" style={{ maxWidth: '1780px' }}>
      {/* Title & Help */}
      <div className="report-header" style={{ marginBottom: '14px', position: 'relative' }}>
        <h1 className="report-title">
          Technician Performance
        </h1>

        {/* Filter Controls matching live ABSee */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
          <select
            className="filter-select"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="">Current: {data?.period || 'Latest'}</option>
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const next = !rangeMode;
              setRangeMode(next);
              if (next) setShowLastDayTrading(false);
            }}
            style={{
              padding: '4px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: rangeMode ? '#2c5e9e' : undefined,
              color: rangeMode ? '#fff' : undefined,
            }}
          >
            {rangeMode ? '≡ Range ✕' : '≡ Range'}
          </button>
          {rangeMode && (
            <select
              className="filter-select"
              value={toPeriod}
              onChange={(e) => setToPeriod(e.target.value)}
              style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 600 }}
            >
              <option value="">→ To: {data?.period || 'Latest'}</option>
              {periods.map((p) => (
                <option key={p} value={p}>→ To: {p}</option>
              ))}
            </select>
          )}
          <select 
            className="filter-select" 
            value={selectedSaleType} 
            onChange={(e) => setSelectedSaleType(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 600 }}
          >
            <option>All Sale Types</option>
            <option>Customer</option>
            <option>Internal</option>
            <option>Warranty</option>
          </select>
          {!rangeMode && (
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 600, color: '#4a5568', marginLeft: '6px', cursor: 'pointer' }}>
              <input 
                type="checkbox" 
                checked={showLastDayTrading} 
                onChange={(e) => setShowLastDayTrading(e.target.checked)} 
              /> Show Last Day&apos;s Trading
              {showLastDayTrading && data?.lastDay?.date && (
                <span style={{ color: '#2b6cb0', fontWeight: 700 }}>({data.lastDay.date})</span>
              )}
            </label>
          )}
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#2b6cb0', backgroundColor: '#ebf8ff', padding: '4px 10px', borderRadius: '4px', border: '1px solid #bee3f8', marginLeft: '10px' }}>
            📍 {dealerName}
          </span>
        </div>

        {/* Red Alert Banner matching screenshot */}
        <div style={{ marginTop: '12px' }}>
          <span style={{ 
            background: 'linear-gradient(135deg, #e74c3c 0%, #c0392b 100%)', 
            color: '#fff', 
            fontWeight: 800, 
            padding: '7px 20px', 
            borderRadius: '4px', 
            fontSize: '12px', 
            letterSpacing: '0.6px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 2px 4px rgba(231, 76, 60, 0.3)'
          }}>
            <span>⚠️</span> {data?.alertMessage || 'INCOMPLETE DMS ATTENDANCE CLOCKING'}
          </span>
        </div>
      </div>

      {loading && !data && (
        <div style={{ padding: '80px', textAlign: 'center', color: '#2c5e9e', fontSize: '15px' }}>
          ⏳ Loading Technician Performance Data for {dealerName}...
        </div>
      )}

      {data && (
        <>
          {/* Executive KPI Summary Header Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '20px' }}>
            <div className="report-card" style={{ padding: '14px 18px', borderLeft: '4px solid #2c5e9e' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Labour Sales</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#1a365d', marginTop: '4px' }}>
                ${totals.labourSales?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: '11px', color: '#27ae60', marginTop: '2px', fontWeight: 600 }}>
                {totals.docs?.toLocaleString() || '0'} Invoiced Docs
              </div>
            </div>

            <div className="report-card" style={{ padding: '14px 18px', borderLeft: '4px solid #27ae60' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Labour GP</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#27ae60', marginTop: '4px' }}>
                ${totals.labourGP?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: '11px', color: '#4a5568', marginTop: '2px', fontWeight: 600 }}>
                {totals.labGPPercent?.toFixed(2)}% Gross Margin
              </div>
            </div>

            <div className="report-card" style={{ padding: '14px 18px', borderLeft: '4px solid #3366cc' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Overall Productivity</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: totals.productivity >= 97.64 ? '#27ae60' : '#e67e22', marginTop: '4px' }}>
                {totals.productivity?.toFixed(2)}%
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px', fontWeight: 600 }}>
                Target: 97.64% ({totals.productivity >= 97.64 ? 'On Track' : 'Below Target'})
              </div>
            </div>

            <div className="report-card" style={{ padding: '14px 18px', borderLeft: '4px solid #dc3912' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Overall Efficiency</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#dc3912', marginTop: '4px' }}>
                {totals.efficiency?.toFixed(2)}%
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px', fontWeight: 600 }}>
                Sold Hrs: {totals.soldHrs?.toLocaleString()} / Clock: {totals.clockHrs?.toLocaleString()}
              </div>
            </div>

            <div className="report-card" style={{ padding: '14px 18px', borderLeft: '4px solid #ff9900' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Overall Charge Eff</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#ff9900', marginTop: '4px' }}>
                {totals.chargeEff?.toFixed(2)}%
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px', fontWeight: 600 }}>
                Dept Performance Index
              </div>
            </div>
          </div>

          {/* Quick Search and Highlight bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ position: 'relative', width: '320px' }}>
              <input
                type="text"
                placeholder={`🔍 Search ${rawRows.length} technicians...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 12px 7px 32px',
                  borderRadius: '4px',
                  border: '1px solid #cbd5e0',
                  fontSize: '12px',
                  outline: 'none',
                }}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#a0aec0',
                    cursor: 'pointer',
                    fontWeight: 700,
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Hover Tooltip Indicator if active */}
            {activeTechDetails && (
              <div style={{
                background: '#1a365d',
                color: '#fff',
                padding: '6px 14px',
                borderRadius: '4px',
                fontSize: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}>
                <strong style={{ color: '#63b3ed' }}>{activeTechDetails.name}</strong>
                <span>Prod: <strong>{activeTechDetails.prod}</strong></span>
                <span>Eff: <strong>{activeTechDetails.eff}</strong></span>
                <span>Charge: <strong>{activeTechDetails.charge}</strong></span>
                <span>Sales: <strong>{activeTechDetails.sales}</strong></span>
                <span>GP: <strong>{activeTechDetails.gp}</strong></span>
              </div>
            )}
          </div>

          {/* Chart 1: Productivity, Efficiency, Charge Eff Line Graph */}
          <div className="report-card" style={{ marginBottom: '20px', padding: '16px' }}>
            {/* Interactive Legend with toggle filters */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', marginBottom: '12px', fontSize: '13px', fontWeight: 600 }}>
              <div 
                onClick={() => setVisibleSeries((prev) => ({ ...prev, productivity: !prev.productivity }))}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  cursor: 'pointer',
                  opacity: visibleSeries.productivity ? 1 : 0.4,
                  userSelect: 'none'
                }}
              >
                <span style={{ width: '16px', height: '3px', background: '#3366cc', display: 'inline-block', borderRadius: '1px' }} />
                <span style={{ color: '#2b6cb0' }}>Productivity</span>
              </div>
              <div 
                onClick={() => setVisibleSeries((prev) => ({ ...prev, efficiency: !prev.efficiency }))}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  cursor: 'pointer',
                  opacity: visibleSeries.efficiency ? 1 : 0.4,
                  userSelect: 'none'
                }}
              >
                <span style={{ width: '16px', height: '3px', background: '#dc3912', display: 'inline-block', borderRadius: '1px' }} />
                <span style={{ color: '#c53030' }}>Efficiency</span>
              </div>
              <div 
                onClick={() => setVisibleSeries((prev) => ({ ...prev, chargeEff: !prev.chargeEff }))}
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '6px', 
                  cursor: 'pointer',
                  opacity: visibleSeries.chargeEff ? 1 : 0.4,
                  userSelect: 'none'
                }}
              >
                <span style={{ width: '16px', height: '3px', background: '#ff9900', display: 'inline-block', borderRadius: '1px' }} />
                <span style={{ color: '#dd6b20' }}>Charge Eff</span>
              </div>
            </div>

            {/* SVG Chart 1 */}
            <div style={{ overflowX: 'auto', width: '100%', position: 'relative', display: 'flex', justifyContent: 'center' }}>
              <svg 
                width={chartTotalWidth} 
                height={390} 
                style={{ overflow: 'visible', margin: '0 auto', display: 'block', flexShrink: 0 }}
                onMouseLeave={() => setHoveredTechIndex(null)}
              >
                {/* Horizontal Grid lines 0% to 200% */}
                {[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200].map((pct) => {
                  const y = 30 + 260 - (pct / 200) * 260;
                  const isHundred = pct === 100;
                  return (
                    <g key={pct}>
                      <line 
                        x1={chartMargin.left} 
                        y1={y} 
                        x2={chartMargin.left + chartInnerWidth} 
                        y2={y} 
                        stroke={isHundred ? "#cbd5e0" : "#edf2f7"} 
                        strokeWidth={isHundred ? "1.5" : "1"} 
                        strokeDasharray={isHundred ? "4,4" : undefined}
                      />
                      <text x={chartMargin.left - 10} y={y + 4} textAnchor="end" fontSize="10" fill={isHundred ? "#2b6cb0" : "#718096"} fontWeight={isHundred ? "700" : "500"}>
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Crosshair Guide on Hover */}
                {hoveredTechIndex !== null && (
                  <line
                    x1={getTechX1(hoveredTechIndex)}
                    y1={30}
                    x2={getTechX1(hoveredTechIndex)}
                    y2={290}
                    stroke="#4a5568"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                    opacity="0.8"
                  />
                )}

                {/* Draw Lines */}
                {chartTable1.length > 0 && (
                  <>
                    {/* Productivity (Blue) */}
                    {visibleSeries.productivity && (
                      <polyline
                        fill="none"
                        stroke="#3366cc"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => {
                            const x = getTechX1(i);
                            const val = Math.min(2, Math.max(0, r.c?.[1]?.v || 0));
                            const y = 30 + 260 - (val / 2) * 260;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    )}

                    {/* Efficiency (Red) */}
                    {visibleSeries.efficiency && (
                      <polyline
                        fill="none"
                        stroke="#dc3912"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => {
                            const x = getTechX1(i);
                            const val = Math.min(2, Math.max(0, r.c?.[2]?.v || 0));
                            const y = 30 + 260 - (val / 2) * 260;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    )}

                    {/* Charge Eff (Orange) */}
                    {visibleSeries.chargeEff && (
                      <polyline
                        fill="none"
                        stroke="#ff9900"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => {
                            const x = getTechX1(i);
                            const val = Math.min(2, Math.max(0, r.c?.[3]?.v || 0));
                            const y = 30 + 260 - (val / 2) * 260;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />
                    )}

                    {/* Interactive Circles / Hover Points */}
                    {chartTable1.map((r: any, i: number) => {
                      const x = getTechX1(i);
                      const prodVal = Math.min(2, Math.max(0, r.c?.[1]?.v || 0));
                      const effVal = Math.min(2, Math.max(0, r.c?.[2]?.v || 0));
                      const chargeVal = Math.min(2, Math.max(0, r.c?.[3]?.v || 0));

                      const prodY = 30 + 260 - (prodVal / 2) * 260;
                      const effY = 30 + 260 - (effVal / 2) * 260;
                      const chargeY = 30 + 260 - (chargeVal / 2) * 260;
                      const isHovered = hoveredTechIndex === i;

                      return (
                        <g 
                          key={i} 
                          onMouseEnter={() => setHoveredTechIndex(i)} 
                          style={{ cursor: 'pointer' }}
                        >
                          {/* Invisible Full-Column Hover Area */}
                          <rect 
                            x={chartMargin.left + i * stepX1} 
                            y={30} 
                            width={stepX1} 
                            height={260} 
                            fill="transparent" 
                          />

                          {visibleSeries.productivity && (
                            <circle
                              cx={x}
                              cy={prodY}
                              r={isHovered ? "6" : "3.5"}
                              fill="#3366cc"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2.5" : "1.5"}
                            />
                          )}
                          {visibleSeries.efficiency && (
                            <circle
                              cx={x}
                              cy={effY}
                              r={isHovered ? "6" : "3.5"}
                              fill="#dc3912"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2.5" : "1.5"}
                            />
                          )}
                          {visibleSeries.chargeEff && (
                            <circle
                              cx={x}
                              cy={chargeY}
                              r={isHovered ? "6" : "3.5"}
                              fill="#ff9900"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2.5" : "1.5"}
                            />
                          )}
                        </g>
                      );
                    })}
                  </>
                )}

                {/* X-axis labels rotated matching screenshot */}
                {chartTable1.map((r: any, i: number) => {
                  const x = getTechX1(i);
                  const y = 305;
                  const name = r.c?.[0]?.v || '';
                  const isHovered = hoveredTechIndex === i;
                  const isMatched = searchTerm && name.toLowerCase().includes(searchTerm.toLowerCase());

                  return (
                    <text
                      key={i}
                      x={x}
                      y={y}
                      transform={`rotate(-55, ${x}, ${y})`}
                      textAnchor="end"
                      fontSize={isHovered || isMatched ? "11" : "9.5"}
                      fill={isHovered ? "#2b6cb0" : isMatched ? "#27ae60" : "#4a5568"}
                      fontWeight={isHovered || isMatched ? "800" : "500"}
                      style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                      onMouseEnter={() => setHoveredTechIndex(i)}
                    >
                      {name}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Chart 2: Labour Sales vs Labour GP Clustered Column Chart */}
          <div className="report-card" style={{ marginBottom: '20px', padding: '16px' }}>
            {/* Legend */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '30px', marginBottom: '12px', fontSize: '13px', fontWeight: 600 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '14px', height: '14px', background: '#3366cc', display: 'inline-block', borderRadius: '2px' }} />
                <span>Labour Sales</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '14px', height: '14px', background: '#dc3912', display: 'inline-block', borderRadius: '2px' }} />
                <span>Labour GP</span>
              </div>
            </div>

            {/* SVG Chart 2 */}
            <div style={{ overflowX: 'auto', width: '100%', display: 'flex', justifyContent: 'center' }}>
              <svg 
                width={chartTotalWidth} 
                height={390} 
                style={{ overflow: 'visible', margin: '0 auto', display: 'block', flexShrink: 0 }}
                onMouseLeave={() => setHoveredTechIndex(null)}
              >
                {/* Horizontal Grid lines -$5,000 to $35,000 */}
                {[-5000, 0, 5000, 10000, 15000, 20000, 25000, 30000, 35000].map((val) => {
                  const range = 40000;
                  const y = 30 + 260 - ((val + 5000) / range) * 260;
                  const isZero = val === 0;
                  return (
                    <g key={val}>
                      <line 
                        x1={chartMargin.left} 
                        y1={y} 
                        x2={chartMargin.left + chartInnerWidth} 
                        y2={y} 
                        stroke={isZero ? "#a0aec0" : "#edf2f7"} 
                        strokeWidth={isZero ? "1.5" : "1"} 
                      />
                      <text x={chartMargin.left - 10} y={y + 4} textAnchor="end" fontSize="10" fill={isZero ? "#1a202c" : "#718096"} fontWeight={isZero ? "700" : "500"}>
                        {val < 0 ? `-$${Math.abs(val).toLocaleString()}` : `$${val.toLocaleString()}`}
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Crosshair Guide */}
                {hoveredTechIndex !== null && (
                  <line
                    x1={getTechX2(hoveredTechIndex)}
                    y1={30}
                    x2={getTechX2(hoveredTechIndex)}
                    y2={290}
                    stroke="#4a5568"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                    opacity="0.8"
                  />
                )}

                {/* Bars */}
                {chartTable2.map((r: any, i: number) => {
                  const x = getTechX2(i);
                  const range = 40000;
                  const zeroY = 30 + 260 - (5000 / range) * 260;

                  const salesVal = r.c?.[1]?.v || 0;
                  const gpVal = r.c?.[2]?.v || 0;

                  const salesH = (salesVal / range) * 260;
                  const gpH = (gpVal / range) * 260;
                  const isHovered = hoveredTechIndex === i;
                  const barWidth = Math.max(7, Math.min(14, stepX2 * 0.35));

                  return (
                    <g 
                      key={i} 
                      onMouseEnter={() => setHoveredTechIndex(i)} 
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Transparent hit area covering full column */}
                      <rect 
                        x={chartMargin.left + i * stepX2} 
                        y={30} 
                        width={stepX2} 
                        height={260} 
                        fill="transparent" 
                      />

                      {/* Sales Bar (Blue) */}
                      <rect
                        x={x - barWidth - 1}
                        y={salesVal >= 0 ? zeroY - salesH : zeroY}
                        width={barWidth}
                        height={Math.max(1, Math.abs(salesH))}
                        fill={isHovered ? "#2b6cb0" : "#3366cc"}
                        rx="1"
                        style={{ transition: 'all 0.15s ease' }}
                      />
                      {/* GP Bar (Red) */}
                      <rect
                        x={x + 1}
                        y={gpVal >= 0 ? zeroY - gpH : zeroY}
                        width={barWidth}
                        height={Math.max(1, Math.abs(gpH))}
                        fill={isHovered ? "#c53030" : "#dc3912"}
                        rx="1"
                        style={{ transition: 'all 0.15s ease' }}
                      />
                    </g>
                  );
                })}

                {/* X-axis labels */}
                {chartTable2.map((r: any, i: number) => {
                  const x = getTechX2(i);
                  const y = 305;
                  const name = r.c?.[0]?.v || '';
                  const isHovered = hoveredTechIndex === i;
                  const isMatched = searchTerm && name.toLowerCase().includes(searchTerm.toLowerCase());

                  return (
                    <text
                      key={i}
                      x={x}
                      y={y}
                      transform={`rotate(-55, ${x}, ${y})`}
                      textAnchor="end"
                      fontSize={isHovered || isMatched ? "11" : "9.5"}
                      fill={isHovered ? "#2b6cb0" : isMatched ? "#27ae60" : "#4a5568"}
                      fontWeight={isHovered || isMatched ? "800" : "500"}
                      style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                      onMouseEnter={() => setHoveredTechIndex(i)}
                    >
                      {name}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Table Checkbox Toolbar matching screenshot */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', fontSize: '12px', fontWeight: 600, color: '#4a5568', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '24px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={showWeighted} 
                  onChange={(e) => setShowWeighted(e.target.checked)} 
                /> Show Weighted Tech Results
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={showConsolidated} 
                  onChange={(e) => setShowConsolidated(e.target.checked)} 
                /> Show Tech Consolidated data
              </label>
            </div>
            <div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={splitUnapp} 
                  onChange={(e) => setSplitUnapp(e.target.checked)} 
                /> Split Unapp
              </label>
            </div>
          </div>

          {/* Hierarchical Metrics Table */}
          <div className="table-wrapper" style={{ boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
            <table className="report-table" style={{ fontSize: '11.5px' }}>
              <thead>
                <tr>
                  <th style={{ width: '240px' }}>Location</th>
                  <th>Classification</th>
                  <th className="text-right">Allocation</th>
                  <th className="text-right">Attend Hrs</th>
                  <th className="text-right">WIP Change</th>
                  <th className="text-right">Avail Hrs</th>
                  <th className="text-right">Sold Hrs</th>
                  <th className="text-right">Clock Hrs</th>
                  <th className="text-right">Non Prod Hrs</th>
                  <th className="text-right">Un App Hrs</th>
                  <th className="text-right">Labour Sales</th>
                  <th className="text-right">Labour GP</th>
                  <th className="text-right">Lab GP%</th>
                  <th className="text-right">Docs</th>
                  <th className="text-right">Productivity</th>
                  <th className="text-right">Efficiency</th>
                  <th className="text-right">Charge Eff</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s: any) => {
                  const isExp = expanded[s.location] ?? false;
                  let childRows = rawRows.filter((r: any) => 
                    (r.c?.[2]?.v || '').includes(s.location.includes('Cheltenham') ? 'Cheltenham' : 'Cranbourne')
                  );

                  if (searchTerm.trim()) {
                    childRows = childRows.filter((r: any) => 
                      (r.c?.[1]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                      (r.c?.[3]?.v || '').toLowerCase().includes(searchTerm.toLowerCase())
                    );
                  }

                  return (
                    <React.Fragment key={s.location}>
                      {/* Dealership Subtotal Row matching screenshot */}
                      <tr 
                        className="group-row" 
                        onClick={() => toggleGroup(s.location)}
                        style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                      >
                        <td style={{ fontWeight: 700, display: 'flex', alignItems: 'center' }}>
                          <span className="expand-btn">{isExp ? '−' : '+'}</span>
                          {s.location}
                        </td>
                        <td>—</td>
                        <td className="text-right">—</td>
                        <td className="text-right">{s.attendHrs.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right" style={{ color: s.wipChange < 0 ? '#c53030' : 'inherit' }}>
                          {s.wipChange.toFixed(2)}
                        </td>
                        <td className="text-right">{s.availHrs.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{s.soldHrs.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{s.clockHrs.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">{s.nonProdHrs.toFixed(2)}</td>
                        <td className="text-right" style={{ color: s.unappHrs < 0 ? '#c53030' : 'inherit' }}>
                          {s.unappHrs.toFixed(2)}
                        </td>
                        <td className="text-right" style={{ fontWeight: 700 }}>
                          $ {s.labourSales.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right" style={{ fontWeight: 700 }}>
                          $ {s.labourGP.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right" style={{ fontWeight: 700 }}>{s.labGPPercent.toFixed(2)} %</td>
                        <td className="text-right">{s.docs.toLocaleString()}</td>
                        <td className="text-right" style={{ fontWeight: 700, color: s.productivity >= 97.64 ? '#27ae60' : 'inherit' }}>
                          {s.productivity.toFixed(2)} %
                        </td>
                        <td className="text-right" style={{ fontWeight: 700 }}>{s.efficiency.toFixed(2)} %</td>
                        <td className="text-right" style={{ fontWeight: 700 }}>{s.chargeEff.toFixed(2)} %</td>
                      </tr>

                      {/* Expandable Technicians with full breakdown */}
                      {isExp &&
                        childRows.map((r: any, idx: number) => {
                          const techName = r.c?.[1]?.v;
                          const techId = r.c?.[0]?.f || r.c?.[0]?.v;
                          const classification = r.c?.[3]?.v || '—';
                          const isHighlighted = searchTerm && techName.toLowerCase().includes(searchTerm.toLowerCase());

                          return (
                            <tr 
                              key={idx} 
                              style={{ 
                                backgroundColor: isHighlighted ? '#f0fff4' : idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                                transition: 'background-color 0.15s ease'
                              }}
                            >
                              <td style={{ paddingLeft: '32px' }}>
                                <strong>{techName}</strong> <span style={{ color: '#718096', fontSize: '11px' }}>({techId})</span>
                              </td>
                              <td style={{ color: '#4a5568' }}>{classification}</td>
                              <td className="text-right">{r.c?.[4]?.f || '100%'}</td>
                              <td className="text-right">{r.c?.[5]?.v?.toFixed(2) ?? '—'}</td>
                              <td className="text-right" style={{ color: (r.c?.[6]?.v || 0) < 0 ? '#c53030' : 'inherit' }}>
                                {r.c?.[6]?.v?.toFixed(2) ?? '—'}
                              </td>
                              <td className="text-right">{r.c?.[7]?.v?.toFixed(2) ?? '—'}</td>
                              <td className="text-right">{r.c?.[8]?.v?.toFixed(2) ?? '—'}</td>
                              <td className="text-right">{r.c?.[9]?.v?.toFixed(2) ?? '—'}</td>
                              <td className="text-right">{r.c?.[10]?.v?.toFixed(2) ?? '—'}</td>
                              <td className="text-right" style={{ color: (r.c?.[11]?.v || 0) < 0 ? '#c53030' : 'inherit' }}>
                                {r.c?.[11]?.v?.toFixed(2) ?? '—'}
                              </td>
                              <td className="text-right" style={{ fontWeight: 600 }}>{r.c?.[12]?.f ?? '—'}</td>
                              <td className="text-right" style={{ fontWeight: 600 }}>{r.c?.[13]?.f ?? '—'}</td>
                              <td className="text-right">{r.c?.[14]?.f ?? '—'}</td>
                              <td className="text-right">{r.c?.[15]?.v ?? '—'}</td>
                              <td className="text-right">{r.c?.[16]?.f ?? '—'}</td>
                              <td className="text-right">{r.c?.[17]?.f ?? '—'}</td>
                              <td className="text-right">{r.c?.[18]?.f ?? '—'}</td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })}

                {/* Total Row matching screenshot */}
                <tr className="total-row">
                  <td colSpan={3}><strong>Total</strong></td>
                  <td className="text-right">{totals.attendHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{totals.wipChange?.toFixed(2)}</td>
                  <td className="text-right">{totals.availHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{totals.soldHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{totals.clockHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{totals.nonProdHrs?.toFixed(2)}</td>
                  <td className="text-right">{totals.unappHrs?.toFixed(2)}</td>
                  <td className="text-right">$ {totals.labourSales?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">$ {totals.labourGP?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{totals.labGPPercent?.toFixed(2)} %</td>
                  <td className="text-right">{totals.docs?.toLocaleString()}</td>
                  <td className="text-right">{totals.productivity?.toFixed(2)} %</td>
                  <td className="text-right">{totals.efficiency?.toFixed(2)} %</td>
                  <td className="text-right">{totals.chargeEff?.toFixed(2)} %</td>
                </tr>

                {/* Average Row with working checkbox */}
                <tr style={{ background: '#f7fafc', fontWeight: 600 }}>
                  <td colSpan={3}>
                    Average &nbsp;&nbsp;
                    <label style={{ fontSize: '11px', fontWeight: 400, color: '#4a5568', cursor: 'pointer' }}>
                      <input 
                        type="checkbox" 
                        checked={excludeInactive} 
                        onChange={(e) => setExcludeInactive(e.target.checked)} 
                      /> Exclude inactive techs
                    </label>
                  </td>
                  <td className="text-right">{averages.attendHrs?.toFixed(2)}</td>
                  <td className="text-right">{averages.wipChange?.toFixed(2)}</td>
                  <td className="text-right">{averages.availHrs?.toFixed(2)}</td>
                  <td className="text-right">{averages.soldHrs?.toFixed(2)}</td>
                  <td className="text-right">{averages.clockHrs?.toFixed(2)}</td>
                  <td className="text-right">{averages.nonProdHrs?.toFixed(2)}</td>
                  <td className="text-right">{averages.unappHrs?.toFixed(2)}</td>
                  <td className="text-right">$ {averages.labourSales?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">$ {averages.labourGP?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="text-right">{averages.labGPPercent?.toFixed(1)}</td>
                  <td colSpan={4}></td>
                </tr>

                {/* Ideal Productivity Target Row matching screenshot */}
                <tr style={{ background: '#ffffff', fontWeight: 700 }}>
                  <td colSpan={14} className="text-right" style={{ color: '#1a365d', letterSpacing: '0.3px' }}>
                    Ideal Productivity Target
                  </td>
                  <td className="text-right" style={{ color: '#27ae60', fontSize: '12px' }}>
                    {data?.idealProductivityTarget || 97.64} %
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tbody>
            </table>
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
