"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function PartsDeptPerformancePage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dailyTracker' | 'invoiceAnalysis' | 'countermanPerf'>('dailyTracker');
  const [dateRange, setDateRange] = useState('Oct 01, 2026 - Oct 31, 2026');
  const [selectedCat, setSelectedCat] = useState('All');
  const [selectedSaleType, setSelectedSaleType] = useState('All');
  const [selectedMake, setSelectedMake] = useState('All');
  const [includeToday, setIncludeToday] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [hoveredChartPoint, setHoveredChartPoint] = useState<any>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    async function loadData() {
      try {
        const params = new URLSearchParams({ dealerId: String(dealerId) });
        if (selectedCat !== 'All') params.set('saleCat', selectedCat);
        if (selectedSaleType !== 'All') params.set('saleType', selectedSaleType);
        if (selectedMake !== 'All') params.set('make', selectedMake);
        if (!includeToday) params.set('includeToday', 'false');
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/parts-dept-performance?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching parts dept performance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedCat, selectedSaleType, selectedMake, includeToday, debouncedSearch]);

  const invoices = data?.invoices || [];
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv: any) => {
      if (selectedCat !== 'All' && inv.saleCategory !== selectedCat) return false;
      if (selectedSaleType !== 'All' && !inv.saleType.includes(selectedSaleType)) return false;
      if (selectedMake !== 'All' && inv.acctgMake !== selectedMake) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          inv.invoiceNo?.toLowerCase().includes(q) ||
          inv.customerName?.toLowerCase().includes(q) ||
          inv.counterman?.toLowerCase().includes(q) ||
          inv.saleType?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [invoices, selectedCat, selectedSaleType, selectedMake, searchQuery]);

  const totalPages = Math.ceil(filteredInvoices.length / pageSize) || 1;
  const pagedInvoices = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredInvoices.slice(start, start + pageSize);
  }, [filteredInvoices, page, pageSize]);

  const handleExport = (type: 'csv' | 'xls') => {
    if (!filteredInvoices.length) return;
    const headers = ['Invoice#', 'Inv Date', 'Posted', 'Counterman', 'Sale Type', 'Sale Category', 'Inv Sales ($)', 'Inv Cost ($)', 'Inv GP ($)', 'Make', 'Customer Name'];
    const rows = filteredInvoices.map((inv: any) => [
      inv.invoiceNo,
      inv.invDate,
      inv.posted,
      inv.counterman,
      inv.saleType,
      inv.saleCategory,
      inv.invSales != null ? inv.invSales.toFixed(2) : '0.00',
      inv.invCost != null ? inv.invCost.toFixed(2) : '0.00',
      inv.invGp != null ? inv.invGp.toFixed(2) : '0.00',
      inv.acctgMake,
      inv.customerName,
    ]);

    const filename = `Parts_Invoices_${dateRange.replace(/\s+/g, '_')}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Parts Invoices');
    }
  };

  // SVG Line Chart calculations for Daily GP Tracker
  const dailyData = data?.dailyTracker || [];
  const chartWidth = 560;
  const chartHeight = 280;
  const paddingLeft = 65;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 45;

  const tradingDays = dailyData.filter((d: any) => d.dailyActual > 0 || d.day === 1);
  const maxActual = Math.max(...tradingDays.map((d: any) => d.mtdActual || 0), 1000);
  const maxGp = Math.ceil(maxActual / 5000) * 5000 || 35000;
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((pct) => Math.round(maxGp * pct));
  const graphW = chartWidth - paddingLeft - paddingRight;
  const graphH = chartHeight - paddingTop - paddingBottom;

  const points = tradingDays.map((d: any, idx: number) => {
    const x = paddingLeft + (idx / Math.max(tradingDays.length - 1, 1)) * graphW;
    const y = paddingTop + graphH - (d.mtdActual / maxGp) * graphH;
    return { ...d, x, y };
  });

  const linePath = points.length > 0
    ? `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} ` +
      points.slice(1).map((p: any) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : '';

  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(paddingTop + graphH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(paddingTop + graphH).toFixed(1)} Z`
    : '';

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Header */}
      <div className="report-header">
        <h1 className="report-title">
          Parts Department Performance
        </h1>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
          Last Updated: {data?.updatedAt || '20-10-26 07:30PM'}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              readOnly
              value={dateRange}
              style={{
                padding: '6px 28px 6px 12px',
                fontSize: '12px',
                border: '1px solid #cbd5e1',
                borderRadius: '4px',
                backgroundColor: '#ffffff',
                fontWeight: 600,
                color: '#1e293b',
                cursor: 'pointer',
              }}
            />
            <span style={{ position: 'absolute', right: '8px', top: '7px', fontSize: '12px', color: '#64748b' }}>📅</span>
          </div>

          <select
            value={selectedCat}
            onChange={(e) => { setSelectedCat(e.target.value); setPage(1); }}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="All">All Sale Categories</option>
            <option value="Workshop">Workshop</option>
            <option value="Warranty">Warranty</option>
            <option value="Trade">Trade</option>
            <option value="Retail">Retail</option>
            <option value="Wholesale">Wholesale</option>
          </select>

          <select
            value={selectedSaleType}
            onChange={(e) => { setSelectedSaleType(e.target.value); setPage(1); }}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="All">All Sale Types</option>
            <option value="ROC">Customer (ROC)</option>
            <option value="ROI">Internal (ROI)</option>
            <option value="ROW">Warranty (ROW)</option>
            <option value="TRADE">Trade Sales</option>
            <option value="RETAIL">Retail Sales</option>
            <option value="DEALER">Dealer Sales</option>
          </select>

          <select
            value={selectedMake}
            onChange={(e) => { setSelectedMake(e.target.value); setPage(1); }}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="All">All Acctg Makes</option>
            <option value="CY">CY (Chery)</option>
            <option value="HY">HY (Hyundai)</option>
            <option value="NG">NG (Non Genuine)</option>
            <option value="TY">TY (Tyres)</option>
          </select>

          <button
            type="button"
            onClick={() => { setSelectedCat('All'); setSelectedSaleType('All'); setSelectedMake('All'); setSearchQuery(''); setPage(1); }}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </button>
        </div>
      </div>

      {/* Alert Notices */}
      <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', backgroundColor: '#fff7ed', border: '1px solid #fdba74', borderRadius: '4px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#c2410c', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            PENDING INVOICES FOUND IN:
          </span>
          <Link href="/parts/pending-invs" style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700, textDecoration: 'underline' }}>
            Sep 2026
          </Link>
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', backgroundColor: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '4px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#b91c1c', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            SITES FOUND WITHOUT TARGETS:
          </span>
          <span style={{ fontSize: '11px', color: '#dc2626', fontWeight: 600 }}>
            Cranbourne Hyundai &amp; Chery, Booran Cheltenham
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid #2563eb', marginBottom: '16px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('dailyTracker')}
          style={{
            padding: '8px 18px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'dailyTracker' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'dailyTracker' ? '#ffffff' : '#475569',
            borderRadius: '4px 4px 0 0',
          }}
        >
          Dept Daily GP Tracker
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('invoiceAnalysis')}
          style={{
            padding: '8px 18px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'invoiceAnalysis' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'invoiceAnalysis' ? '#ffffff' : '#475569',
            borderRadius: '4px 4px 0 0',
          }}
        >
          Invoice Analysis
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('countermanPerf')}
          style={{
            padding: '8px 18px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            border: 'none',
            background: activeTab === 'countermanPerf' ? '#2563eb' : '#f1f5f9',
            color: activeTab === 'countermanPerf' ? '#ffffff' : '#475569',
            borderRadius: '4px 4px 0 0',
          }}
        >
          Counterman Performance
        </button>
      </div>

      {/* Tab 1: Dept Daily GP Tracker */}
      {activeTab === 'dailyTracker' && (
        <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.05fr 1fr', gap: '20px', marginBottom: '26px' }}>
          {/* Left Column: KPI Cards and Daily Table */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
              Dept Daily GP Tracker
            </h3>

            {/* Top KPI 2-column Grid */}
            <div className="responsive-grid-2-inner" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px', background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Invoice MTD Gross Profit Total:</span>
                  <strong>$ 32,587</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Total Adjustment:</span>
                  <span>$ 0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0', borderTop: '1px solid #cbd5e1' }}>
                  <span style={{ color: '#1e293b', fontWeight: 700 }}>MTD Gross Profit Total:</span>
                  <strong style={{ color: '#1e3a8a' }}>$ 32,587</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Target Gross Profit Total:</span>
                  <span>$ 0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '4px 0', alignItems: 'center' }}>
                  <span style={{ color: '#475569' }}>MTD % of Target:</span>
                  <span style={{ background: '#dc2626', color: '#fff', padding: '2px 8px', borderRadius: '3px', fontWeight: 800, fontSize: '10px' }}>
                    0.0%
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '4px 0', alignItems: 'center' }}>
                  <span style={{ color: '#475569' }}>Projected EOM Gross Profit:</span>
                  <span style={{ background: '#16a34a', color: '#fff', padding: '2px 8px', borderRadius: '3px', fontWeight: 800, fontSize: '11px' }}>
                    $ 55,147
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '4px 0', alignItems: 'center' }}>
                  <span style={{ color: '#475569' }}>MTD Daily Average GP:</span>
                  <span style={{ background: '#16a34a', color: '#fff', padding: '2px 8px', borderRadius: '3px', fontWeight: 800, fontSize: '11px' }}>
                    $ 2,507
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Required Daily GP to Target:</span>
                  <span style={{ color: '#dc2626', fontWeight: 600 }}>$-3,621</span>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Factory Rebates:</span>
                  <span>$ 0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Parts Gross Transfer:</span>
                  <span>$ 0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Other Income/Deductions:</span>
                  <span>$ 0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0', marginTop: '6px' }}>
                  <span style={{ color: '#475569' }}>Days Traded:</span>
                  <strong>13</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Total Work Days:</span>
                  <strong>22</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Days Traded % of Target:</span>
                  <strong>59.1%</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>Parts Daily Gross Target:</span>
                  <span>$ 0</span>
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', marginTop: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={includeToday}
                    onChange={(e) => setIncludeToday(e.target.checked)}
                  />
                  Include today in days traded
                </label>
              </div>
            </div>

            {/* Daily Actual vs Target Table */}
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Date</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Daily Actual</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Act Vs Daily Target</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>MTD Target</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>MTD Actual</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Act Vs Mth Target</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyData.map((row: any) => {
                    const isTraded = row.dailyActual > 0;
                    return (
                      <tr key={row.day} style={{ background: row.day % 2 === 0 ? '#fafafa' : '#ffffff' }}>
                        <td style={{ padding: '4px 6px', fontWeight: 600 }}>{row.date}</td>
                        <td style={{ textAlign: 'right', padding: '4px 6px' }}>
                          {isTraded ? `$ ${row.dailyActual.toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                        </td>
                        <td style={{ textAlign: 'right', padding: '4px 6px' }}>
                          {isTraded ? (
                            <span style={{ background: '#16a34a', color: '#fff', padding: '1px 6px', borderRadius: '3px', fontWeight: 700 }}>
                              $ {row.actVsDailyTarget.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </span>
                          ) : '—'}
                        </td>
                        <td style={{ textAlign: 'right', padding: '4px 6px', color: '#64748b' }}>
                          $ {row.mtdTarget.toFixed(2)}
                        </td>
                        <td style={{ textAlign: 'right', padding: '4px 6px', fontWeight: 700, color: '#1e3a8a' }}>
                          $ {row.mtdActual.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </td>
                        <td style={{ textAlign: 'right', padding: '4px 6px' }}>
                          <span style={{ background: '#16a34a', color: '#fff', padding: '1px 6px', borderRadius: '3px', fontWeight: 700 }}>
                            $ {row.actVsMthTarget.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Google Charts Line Chart */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '4px' }}>
              Daily GP Tracker Cumulative Trend
            </h3>
            <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '14px' }}>
              Sales GP climbing to $32,586.83 across 13 business trading days
            </div>

            <div style={{ position: 'relative', width: '100%', height: '320px' }}>
              <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                <defs>
                  <linearGradient id="partsGpAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Gridlines & Y-Axis Labels */}
                {yTicks.map((val) => {
                  const y = paddingTop + graphH - (val / maxGp) * graphH;
                  return (
                    <g key={val}>
                      <line x1={paddingLeft} y1={y} x2={chartWidth - paddingRight} y2={y} stroke="#e2e8f0" strokeDasharray={val === 0 ? 'none' : '3,3'} />
                      <text x={paddingLeft - 8} y={y + 3} fill="#64748b" fontSize="9" textAnchor="end" fontFamily="Roboto, sans-serif">
                        ${(val / 1000).toFixed(0)}k
                      </text>
                    </g>
                  );
                })}

                {/* Area fill */}
                <path d={areaPath} fill="url(#partsGpAreaGrad)" />

                {/* Target GP flat line */}
                <line
                  x1={paddingLeft}
                  y1={paddingTop + graphH}
                  x2={chartWidth - paddingRight}
                  y2={paddingTop + graphH}
                  stroke="#ea580c"
                  strokeWidth="2"
                  strokeDasharray="4,4"
                />

                {/* Sales GP Cumulative Line */}
                <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" />

                {/* Data Points */}
                {points.map((p: any) => (
                  <circle
                    key={p.day}
                    cx={p.x}
                    cy={p.y}
                    r="4"
                    fill="#ffffff"
                    stroke="#2563eb"
                    strokeWidth="2"
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredChartPoint(p)}
                    onMouseLeave={() => setHoveredChartPoint(null)}
                  />
                ))}

                {/* X-axis labels */}
                {points.map((p: any) => (
                  <text
                    key={p.day}
                    x={p.x}
                    y={paddingTop + graphH + 16}
                    fill="#64748b"
                    fontSize="9"
                    textAnchor="middle"
                    fontFamily="Roboto, sans-serif"
                  >
                    {p.day}th
                  </text>
                ))}

                {/* Hover Tooltip */}
                {hoveredChartPoint && (
                  <g transform={`translate(${Math.min(hoveredChartPoint.x - 50, chartWidth - 110)}, ${hoveredChartPoint.y - 45})`}>
                    <rect width="105" height="38" rx="4" fill="#1e293b" opacity="0.92" />
                    <text x="8" y="16" fill="#94a3b8" fontSize="9" fontWeight="600">
                      {hoveredChartPoint.date}
                    </text>
                    <text x="8" y="30" fill="#38bdf8" fontSize="11" fontWeight="800">
                      MTD: ${hoveredChartPoint.mtdActual.toLocaleString()}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', fontSize: '11px', marginTop: '12px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '14px', height: '3px', background: '#ea580c' }} />
                <span style={{ color: '#475569' }}>Target GP</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '14px', height: '3px', background: '#2563eb' }} />
                <strong style={{ color: '#1e3a8a' }}>Sales GP ($32,586.83)</strong>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Invoice Analysis */}
      {activeTab === 'invoiceAnalysis' && (
        <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '26px' }}>
          {/* Sales by Counterman */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
              Sales by Counterman
            </h4>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Counterman</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg Sls/Inv</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesByCounterman?.map((c: any) => (
                  <tr key={c.counterman}>
                    <td style={{ padding: '6px', fontWeight: 700 }}>{c.counterman}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${c.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${c.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>{c.gpPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{c.noInvs}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${c.avgSlsInv.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sales by Sale Category */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
              Sales by Sale Category
            </h4>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Category</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Sls Mix</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesByCategory?.map((cat: any) => (
                  <tr key={cat.category}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{cat.category}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{cat.slsMix}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${cat.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${cat.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: cat.gpPercent > 0 ? '#16a34a' : '#dc2626' }}>
                      {cat.gpPercent}%
                    </td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{cat.noInvs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sales by Sale Type */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
              Sales by Sale Type
            </h4>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesBySaleType?.map((st: any) => (
                  <tr key={st.saleType}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{st.saleType}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${st.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${st.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: st.gpPercent > 0 ? '#16a34a' : '#dc2626' }}>
                      {st.gpPercent}%
                    </td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{st.noInvs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Sales by Region */}
          <div className="report-card" style={{ padding: '16px' }}>
            <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
              Sales by Region
            </h4>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Region</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesByRegion?.map((r: any) => (
                  <tr key={r.region}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{r.region}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${r.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${r.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>{r.gpPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{r.noInvs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Counterman Performance */}
      {activeTab === 'countermanPerf' && (
        <div className="report-card" style={{ padding: '16px', marginBottom: '26px' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
            Counterman Performance Breakdown (NICK SHEARN)
          </h4>
          <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>No Invoices</th>
              </tr>
            </thead>
            <tbody>
              {data?.salesBySaleType?.map((st: any) => (
                <tr key={st.saleType}>
                  <td style={{ padding: '6px', fontWeight: 600 }}>{st.saleType}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${st.partsSales.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${st.partsGp.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: st.gpPercent > 0 ? '#16a34a' : '#dc2626' }}>
                    {st.gpPercent}%
                  </td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>{st.noInvs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detailed Invoices Data Table */}
      <div className="report-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '5px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              📥 Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('xls')}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '5px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              📊 Export XLS
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(filteredInvoices, null, 2));
                alert('Copied table data to clipboard!');
              }}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '5px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
            >
              📋 Copy Data
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Search:</span>
            <input
              type="text"
              placeholder="Search invoice or customer..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              style={{ padding: '5px 8px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '4px', width: '220px' }}
            />
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Invoice#</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Inv Date</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Posted</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Counterman</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Cat</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv Cost</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv GP</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>Make</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Customer Name</th>
              </tr>
            </thead>
            <tbody>
              {pagedInvoices.map((inv: any) => (
                <tr key={inv.invoiceNo}>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>{inv.invoiceNo}</td>
                  <td style={{ padding: '6px' }}>{inv.invDate}</td>
                  <td style={{ padding: '6px', color: '#16a34a', fontWeight: 700 }}>{inv.posted}</td>
                  <td style={{ padding: '6px' }}>{inv.counterman}</td>
                  <td style={{ padding: '6px' }}>{inv.saleType}</td>
                  <td style={{ padding: '6px' }}>{inv.saleCategory}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${inv.invSales?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${inv.invCost?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: inv.invGp >= 0 ? '#16a34a' : '#dc2626' }}>
                    ${inv.invGp?.toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'center', padding: '6px', fontWeight: 700 }}>{inv.acctgMake}</td>
                  <td style={{ padding: '6px', color: '#334155' }}>{inv.customerName}</td>
                </tr>
              ))}
              {pagedInvoices.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                    No invoice records match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '11px', color: '#64748b' }}>
          <div>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredInvoices.length)} of {filteredInvoices.length} entries
          </div>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: '4px', background: page <= 1 ? '#f8fafc' : '#ffffff', cursor: page <= 1 ? 'not-allowed' : 'pointer' }}
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                style={{
                  padding: '4px 8px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '4px',
                  background: page === p ? '#2563eb' : '#ffffff',
                  color: page === p ? '#ffffff' : '#334155',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: '4px', background: page >= totalPages ? '#f8fafc' : '#ffffff', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
