"use client";

import React, { useEffect, useState, useMemo, useRef } from 'react';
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
  const [availAdjustments, setAvailAdjustments] = useState<Record<string, number>>({});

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
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1160);

  useEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(Math.max(600, Math.floor(el.clientWidth)));
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        if (w > 0) setContainerWidth(Math.max(600, w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [Boolean(data)]);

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

  // Unified Chart Dimensions & Responsive Sizing
  const chartMargin = { top: 24, right: 24, bottom: 118, left: 58 };
  const plotHeight = 250;
  const svgHeight = chartMargin.top + plotHeight + chartMargin.bottom;
  const numTechs = Math.max(chartTable1.length, chartTable2.length);
  const minPerTech = numTechs <= 32 ? 36 : 30;
  const chartTotalWidth = Math.max(containerWidth, numTechs * minPerTech + chartMargin.left + chartMargin.right);
  const chartInnerWidth = Math.max(200, chartTotalWidth - chartMargin.left - chartMargin.right);
  const stepX1 = chartTable1.length > 0 ? chartInnerWidth / chartTable1.length : 36;
  const stepX2 = chartTable2.length > 0 ? chartInnerWidth / chartTable2.length : 36;

  const getTechX1 = (i: number) => chartMargin.left + (i + 0.5) * stepX1;
  const getTechX2 = (i: number) => chartMargin.left + (i + 0.5) * stepX2;

  const normalPctVals = chartTable1.flatMap((r: any) =>
    [r.c?.[1]?.v, r.c?.[2]?.v, r.c?.[3]?.v].filter((v: any) => typeof v === 'number' && v > 0 && v <= 3.0)
  );
  const rawMaxPct = Math.max(200, ...normalPctVals.map((v: number) => v * 100));
  const yMaxPct = Math.min(300, Math.ceil(rawMaxPct / 50) * 50);
  const pctStep = yMaxPct <= 200 ? 25 : 50;
  const pctTicks: number[] = [];
  for (let p = 0; p <= yMaxPct; p += pctStep) pctTicks.push(p);
  const getY1 = (ratioVal: number) => {
    const pct = Math.min(yMaxPct, Math.max(0, (ratioVal || 0) * 100));
    return chartMargin.top + plotHeight - (pct / yMaxPct) * plotHeight;
  };

  const barVals = chartTable2.flatMap((r: any) => [Number(r.c?.[1]?.v || 0), Number(r.c?.[2]?.v || 0)]);
  const minBarVal = barVals.length > 0 ? Math.min(0, ...barVals) : 0;
  const maxBarVal = barVals.length > 0 ? Math.max(0, ...barVals) : 10000;
  const salesMin = minBarVal < 0 ? Math.floor(minBarVal / 5000) * 5000 : 0;
  const salesMax = Math.max(10000, Math.ceil((Math.max(0, maxBarVal) * 1.08) / 5000) * 5000);
  const salesRange = Math.max(5000, salesMax - salesMin);
  const salesStep = salesRange > 45000 ? 10000 : 5000;
  const salesTicks: number[] = [];
  for (let v = salesMin; v <= salesMax; v += salesStep) salesTicks.push(v);
  const getY2 = (val: number) => chartMargin.top + plotHeight - ((val - salesMin) / salesRange) * plotHeight;
  const zeroY2 = getY2(0);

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
    <div className="page-container" style={{ maxWidth: '1600px', width: '100%' }}>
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
            <div className="responsive-search-box" style={{ position: 'relative' }}>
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
                flexWrap: 'wrap',
                maxWidth: '100%',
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
            <div ref={chartContainerRef} style={{ overflowX: 'auto', width: '100%', position: 'relative' }}>
              <svg 
                width={chartTotalWidth} 
                height={svgHeight} 
                style={{ display: 'block' }}
                onMouseLeave={() => setHoveredTechIndex(null)}
              >
                {/* Horizontal Grid lines 0% to yMaxPct% */}
                {pctTicks.map((pct) => {
                  const y = chartMargin.top + plotHeight - (pct / yMaxPct) * plotHeight;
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
                    y1={chartMargin.top}
                    x2={getTechX1(hoveredTechIndex)}
                    y2={chartMargin.top + plotHeight}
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
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => `${getTechX1(i)},${getY1(r.c?.[1]?.v || 0)}`)
                          .join(' ')}
                      />
                    )}

                    {/* Efficiency (Red) */}
                    {visibleSeries.efficiency && (
                      <polyline
                        fill="none"
                        stroke="#dc3912"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => `${getTechX1(i)},${getY1(r.c?.[2]?.v || 0)}`)
                          .join(' ')}
                      />
                    )}

                    {/* Charge Eff (Orange) */}
                    {visibleSeries.chargeEff && (
                      <polyline
                        fill="none"
                        stroke="#ff9900"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={chartTable1
                          .map((r: any, i: number) => `${getTechX1(i)},${getY1(r.c?.[3]?.v || 0)}`)
                          .join(' ')}
                      />
                    )}

                    {/* Interactive Circles / Hover Points */}
                    {chartTable1.map((r: any, i: number) => {
                      const x = getTechX1(i);
                      const prodY = getY1(r.c?.[1]?.v || 0);
                      const effY = getY1(r.c?.[2]?.v || 0);
                      const chargeY = getY1(r.c?.[3]?.v || 0);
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
                            y={chartMargin.top} 
                            width={stepX1} 
                            height={plotHeight} 
                            fill="transparent" 
                          />

                          {visibleSeries.productivity && (
                            <circle
                              cx={x}
                              cy={prodY}
                              r={isHovered ? "5.5" : "3"}
                              fill="#3366cc"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2" : "1.2"}
                            />
                          )}
                          {visibleSeries.efficiency && (
                            <circle
                              cx={x}
                              cy={effY}
                              r={isHovered ? "5.5" : "3"}
                              fill="#dc3912"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2" : "1.2"}
                            />
                          )}
                          {visibleSeries.chargeEff && (
                            <circle
                              cx={x}
                              cy={chargeY}
                              r={isHovered ? "5.5" : "3"}
                              fill="#ff9900"
                              stroke="#ffffff"
                              strokeWidth={isHovered ? "2" : "1.2"}
                            />
                          )}
                        </g>
                      );
                    })}
                  </>
                )}

                {/* X-axis labels rotated cleanly */}
                {chartTable1.map((r: any, i: number) => {
                  const x = getTechX1(i);
                  const y = chartMargin.top + plotHeight + 14;
                  const name = r.c?.[0]?.v || '';
                  const isHovered = hoveredTechIndex === i;
                  const isMatched = searchTerm && name.toLowerCase().includes(searchTerm.toLowerCase());

                  return (
                    <text
                      key={i}
                      x={x}
                      y={y}
                      transform={`rotate(-48, ${x}, ${y})`}
                      textAnchor="end"
                      fontSize={isHovered || isMatched ? "11" : "10"}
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
            <div style={{ overflowX: 'auto', width: '100%' }}>
              <svg 
                width={chartTotalWidth} 
                height={svgHeight} 
                style={{ display: 'block' }}
                onMouseLeave={() => setHoveredTechIndex(null)}
              >
                {/* Horizontal Grid lines salesMin to salesMax */}
                {salesTicks.map((val) => {
                  const y = getY2(val);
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
                    y1={chartMargin.top}
                    x2={getTechX2(hoveredTechIndex)}
                    y2={chartMargin.top + plotHeight}
                    stroke="#4a5568"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                    opacity="0.8"
                  />
                )}

                {/* Bars */}
                {chartTable2.map((r: any, i: number) => {
                  const x = getTechX2(i);
                  const salesVal = Number(r.c?.[1]?.v || 0);
                  const gpVal = Number(r.c?.[2]?.v || 0);
                  const salesY = getY2(salesVal);
                  const gpY = getY2(gpVal);
                  const salesH = Math.abs(salesY - zeroY2);
                  const gpH = Math.abs(gpY - zeroY2);
                  const isHovered = hoveredTechIndex === i;
                  const barWidth = Math.max(6, Math.min(18, stepX2 * 0.34));

                  return (
                    <g 
                      key={i} 
                      onMouseEnter={() => setHoveredTechIndex(i)} 
                      style={{ cursor: 'pointer' }}
                    >
                      {/* Transparent hit area covering full column */}
                      <rect 
                        x={chartMargin.left + i * stepX2} 
                        y={chartMargin.top} 
                        width={stepX2} 
                        height={plotHeight} 
                        fill="transparent" 
                      />

                      {/* Sales Bar (Blue) */}
                      <rect
                        x={x - barWidth - 1}
                        y={salesVal >= 0 ? salesY : zeroY2}
                        width={barWidth}
                        height={Math.max(1, salesH)}
                        fill={isHovered ? "#2b6cb0" : "#3366cc"}
                        rx="1"
                        style={{ transition: 'all 0.15s ease' }}
                      />
                      {/* GP Bar (Red) */}
                      <rect
                        x={x + 1}
                        y={gpVal >= 0 ? gpY : zeroY2}
                        width={barWidth}
                        height={Math.max(1, gpH)}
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
                  const y = chartMargin.top + plotHeight + 14;
                  const name = r.c?.[0]?.v || '';
                  const isHovered = hoveredTechIndex === i;
                  const isMatched = searchTerm && name.toLowerCase().includes(searchTerm.toLowerCase());

                  return (
                    <text
                      key={i}
                      x={x}
                      y={y}
                      transform={`rotate(-48, ${x}, ${y})`}
                      textAnchor="end"
                      fontSize={isHovered || isMatched ? "11" : "10"}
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

          {/* Technician Metrics Table (Flat individual view matching ABSee by default, or Consolidated by Dealership) */}
          {(() => {
            const visibleFlatRows = rawRows.filter((r: any) => {
              if (!searchTerm.trim()) return true;
              const q = searchTerm.toLowerCase();
              const name = String(r.c?.[1]?.v || '').toLowerCase();
              const cls = String(r.c?.[3]?.v || '').toLowerCase();
              const tno = String(r.c?.[0]?.f || r.c?.[0]?.v || '').toLowerCase();
              const loc = String(r.c?.[2]?.v || '').toLowerCase();
              return name.includes(q) || cls.includes(q) || tno.includes(q) || loc.includes(q);
            });

            const totalAvailAdj = visibleFlatRows.reduce((sum: number, r: any) => {
              const key = `${r.c?.[2]?.v || ''}::${r.c?.[0]?.f || r.c?.[0]?.v || ''}`;
              return sum + (availAdjustments[key] || 0);
            }, 0);

            const adjTotalAvail = (totals.availHrs || 0) + totalAvailAdj;
            const adjTotalUnapp = (totals.unappHrs || 0) + totalAvailAdj;
            const adjTotalProd = adjTotalAvail > 0 ? ((totals.clockHrs || 0) / adjTotalAvail) * 100 : 0;
            const adjTotalChgEff = adjTotalAvail > 0 ? ((totals.soldHrs || 0) / adjTotalAvail) * 100 : 0;
            const techDenominator = Math.max(1, visibleFlatRows.length);
            const adjAvgAvail = adjTotalAvail / techDenominator;
            const adjAvgUnapp = adjTotalUnapp / techDenominator;

            return (
              <div className="table-wrapper" style={{ boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
                <table className="report-table" style={{ fontSize: '11.5px' }}>
                  <thead>
                    <tr>
                      {!showConsolidated ? (
                        <>
                          <th>Tech No</th>
                          <th>Tech Name</th>
                          <th>Location</th>
                        </>
                      ) : (
                        <th style={{ width: '240px' }}>Location</th>
                      )}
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
                      {!showConsolidated && <th className="text-right">Avail Hrs Adjust</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {!showConsolidated ? (
                      visibleFlatRows.map((r: any, idx: number) => {
                        const techId = String(r.c?.[0]?.f || r.c?.[0]?.v || '');
                        const techName = String(r.c?.[1]?.v || '');
                        const loc = String(r.c?.[2]?.v || '');
                        const classification = String(r.c?.[3]?.v || 'Technician');
                        const rowKey = `${loc}::${techId}`;
                        const adj = availAdjustments[rowKey] || 0;
                        const attend = Number(r.c?.[5]?.v || 0);
                        const wipChg = Number(r.c?.[6]?.v || 0);
                        const avail = Number(r.c?.[7]?.v || 0) + adj;
                        const sold = Number(r.c?.[8]?.v || 0);
                        const clock = Number(r.c?.[9]?.v || 0);
                        const nonProd = Number(r.c?.[10]?.v || 0);
                        const unapp = Number(r.c?.[11]?.v || 0) + adj;
                        const prodPct = adj !== 0 ? (avail > 0 ? (clock / avail) * 100 : 0) : null;
                        const chgEffPct = adj !== 0 ? (avail > 0 ? (sold / avail) * 100 : 0) : null;
                        const isHighlighted = searchTerm && techName.toLowerCase().includes(searchTerm.toLowerCase());

                        return (
                          <tr
                            key={`${rowKey}-${idx}`}
                            style={{
                              backgroundColor: isHighlighted ? '#f0fff4' : idx % 2 === 0 ? '#ffffff' : '#f8fafc',
                              transition: 'background-color 0.15s ease',
                            }}
                          >
                            <td style={{ fontWeight: 600, color: '#4a5568' }}>{techId}</td>
                            <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{techName}</td>
                            <td style={{ color: '#4a5568', whiteSpace: 'nowrap' }}>{loc}</td>
                            <td style={{ color: '#4a5568', whiteSpace: 'nowrap' }}>{classification}</td>
                            <td className="text-right">{r.c?.[4]?.f || '100%'}</td>
                            <td className="text-right">{attend.toFixed(2)}</td>
                            <td className="text-right" style={{ color: wipChg < 0 ? '#c53030' : 'inherit' }}>
                              {wipChg.toFixed(2)}
                            </td>
                            <td className="text-right" style={{ fontWeight: adj !== 0 ? 700 : 400 }}>{avail.toFixed(2)}</td>
                            <td className="text-right">{sold.toFixed(2)}</td>
                            <td className="text-right">{clock.toFixed(2)}</td>
                            <td className="text-right">{nonProd.toFixed(2)}</td>
                            <td className="text-right" style={{ color: unapp < 0 ? '#c53030' : 'inherit' }}>
                              {unapp.toFixed(2)}
                            </td>
                            <td className="text-right" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.c?.[12]?.f ?? '—'}</td>
                            <td className="text-right" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.c?.[13]?.f ?? '—'}</td>
                            <td className="text-right">{r.c?.[14]?.f ?? '—'}</td>
                            <td className="text-right">{r.c?.[15]?.v ?? '—'}</td>
                            <td className="text-right">{prodPct !== null ? `${prodPct.toFixed(2)} %` : (r.c?.[16]?.f ?? '—')}</td>
                            <td className="text-right">{r.c?.[17]?.f ?? '—'}</td>
                            <td className="text-right">{chgEffPct !== null ? `${chgEffPct.toFixed(2)} %` : (r.c?.[18]?.f ?? '—')}</td>
                            <td className="text-right">
                              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                  type="number"
                                  step="0.25"
                                  value={adj}
                                  onChange={(e) => {
                                    const val = parseFloat(e.target.value);
                                    setAvailAdjustments((prev) => ({
                                      ...prev,
                                      [rowKey]: Number.isFinite(val) ? val : 0,
                                    }));
                                  }}
                                  style={{
                                    width: '54px',
                                    textAlign: 'right',
                                    padding: '2px 4px',
                                    fontSize: '11px',
                                    border: '1px solid #cbd5e0',
                                    borderRadius: '3px',
                                  }}
                                />
                                {adj !== 0 && (
                                  <button
                                    type="button"
                                    title="Reset adjustment"
                                    onClick={() =>
                                      setAvailAdjustments((prev) => {
                                        const next = { ...prev };
                                        delete next[rowKey];
                                        return next;
                                      })
                                    }
                                    style={{
                                      border: 'none',
                                      background: 'transparent',
                                      color: '#dc2626',
                                      fontWeight: 800,
                                      cursor: 'pointer',
                                      fontSize: '12px',
                                      lineHeight: 1,
                                    }}
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      summaries.map((s: any) => {
                        const isExp = expanded[s.location] ?? false;
                        const childRows = visibleFlatRows.filter((r: any) =>
                          (r.c?.[2]?.v || '').includes(s.location.includes('Cheltenham') ? 'Cheltenham' : 'Cranbourne'),
                        );

                        return (
                          <React.Fragment key={s.location}>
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
                                      transition: 'background-color 0.15s ease',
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
                      })
                    )}

                    {/* Total Row matching screenshot */}
                    <tr className="total-row">
                      <td colSpan={!showConsolidated ? 5 : 3}><strong>Total</strong></td>
                      <td className="text-right">{totals.attendHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{totals.wipChange?.toFixed(2)}</td>
                      <td className="text-right">{adjTotalAvail.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{totals.soldHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{totals.clockHrs?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{totals.nonProdHrs?.toFixed(2)}</td>
                      <td className="text-right" style={{ color: adjTotalUnapp < 0 ? '#c53030' : 'inherit' }}>{adjTotalUnapp.toFixed(2)}</td>
                      <td className="text-right">$ {totals.labourSales?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {totals.labourGP?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{totals.labGPPercent?.toFixed(2)} %</td>
                      <td className="text-right">{totals.docs?.toLocaleString()}</td>
                      <td className="text-right">{adjTotalProd.toFixed(2)} %</td>
                      <td className="text-right">{totals.efficiency?.toFixed(2)} %</td>
                      <td className="text-right">{adjTotalChgEff.toFixed(2)} %</td>
                      {!showConsolidated && <td className="text-right">{totalAvailAdj !== 0 ? totalAvailAdj.toFixed(2) : ''}</td>}
                    </tr>

                    {/* Average Row with working checkbox */}
                    <tr style={{ background: '#f7fafc', fontWeight: 600 }}>
                      <td colSpan={!showConsolidated ? 5 : 3}>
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
                      <td className="text-right">{adjAvgAvail.toFixed(2)}</td>
                      <td className="text-right">{averages.soldHrs?.toFixed(2)}</td>
                      <td className="text-right">{averages.clockHrs?.toFixed(2)}</td>
                      <td className="text-right">{averages.nonProdHrs?.toFixed(2)}</td>
                      <td className="text-right">{adjAvgUnapp.toFixed(2)}</td>
                      <td className="text-right">$ {averages.labourSales?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {averages.labourGP?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">{averages.labGPPercent?.toFixed(1)}</td>
                      <td colSpan={!showConsolidated ? 5 : 4}></td>
                    </tr>

                    {/* Ideal Productivity Target Row matching screenshot */}
                    <tr style={{ background: '#ffffff', fontWeight: 700 }}>
                      <td colSpan={!showConsolidated ? 16 : 14} className="text-right" style={{ color: '#1a365d', letterSpacing: '0.3px' }}>
                        Ideal Productivity Target
                      </td>
                      <td className="text-right" style={{ color: '#27ae60', fontSize: '12px' }}>
                        {data?.idealProductivityTarget || 97.64} %
                      </td>
                      <td colSpan={!showConsolidated ? 3 : 2}></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            );
          })()}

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
