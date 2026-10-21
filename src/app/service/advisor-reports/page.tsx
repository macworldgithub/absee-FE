"use client";

import React, { useEffect, useState } from 'react';
import { useDealer } from '@/context/DealerContext';
import InvoiceDataTable from '@/components/InvoiceDataTable';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';

export default function AdvisorReportsPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Daily Gross Tracker');
  const [advSubTab, setAdvSubTab] = useState<'overview' | 'dtl_a' | 'dtl_b' | 'csi'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await fetch(`http://localhost:3001/api/reports/advisor-reports?dealerId=${dealerId}`);
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching advisor reports:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId]);

  const summary = data?.summary || {};
  const dailyRecords = data?.dailyRecords || [];
  const labourSummary = data?.dailyLabourSummary || {};
  const dailyLabourRecords = data?.dailyLabourRecords || [];

  // Data tables
  const deptCatCols = data?.deptSalesPerfCat?.cols || [];
  const deptCatRows = data?.deptSalesPerfCat?.rows || [];

  const deptTypeCols = data?.deptSalesPerfType?.cols || [];
  const deptTypeRows = data?.deptSalesPerfType?.rows || [];

  const adv1Cols = data?.advSalesPerf1?.cols || [];
  const adv1Rows = data?.advSalesPerf1?.rows || [];

  const adv2Cols = data?.advSalesPerf2?.cols || [];
  const adv2Rows = data?.advSalesPerf2?.rows || [];

  const adv3Cols = data?.advSalesPerf3?.cols || [];
  const adv3Rows = data?.advSalesPerf3?.rows || [];

  const adv4Cols = data?.advSalesPerf4?.cols || [];
  const adv4Rows = data?.advSalesPerf4?.rows || [];

  const onTimeCols = data?.onTimePerf?.cols || [];
  const onTimeRows = data?.onTimePerf?.rows || [];

  const miscCols = data?.miscSales?.cols || [];
  const miscRows = data?.miscSales?.rows || [];

  // Universal Export utility
  const handleExport = (type: 'csv' | 'xls', tableTitle: string, cols: any[], rows: any[], totals?: string[]) => {
    const headers = cols.map((c) => String(c.label || '').replace(/<[^>]*>/g, ' ').trim());
    const exportRows: (string | number)[][] = [];

    rows.forEach((r: any) => {
      exportRows.push(r.c.map((cell: any) => (cell?.f !== undefined ? cell.f : cell?.v ?? '')));
    });

    if (totals && totals.length > 0) {
      exportRows.push(totals);
    }

    const filename = `${tableTitle.replace(/\s+/g, '_')}_Oct_2026`;
    if (type === 'csv') {
      downloadCSV(filename, headers, exportRows);
    } else {
      downloadXLS(filename, headers, exportRows, tableTitle.replace(/_/g, ' '));
    }
    setExportOpen(false);
  };

  const handleExportSimple = (type: 'csv' | 'xls', filename: string, headers: string[], rows: (string | number)[][]) => {
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, filename.replace(/_/g, ' '));
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1780px' }}>
      {/* Page Title */}
      <div className="report-header">
        <h1 className="report-title">
          Advisor Reports
        </h1>
      </div>

      {/* Filter Toolbar matching screenshot */}
      <div className="toolbar-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <input
          type="text"
          className="filter-input"
          defaultValue="Oct 01, 2026 - Oct 31, 2026 📅"
          style={{ width: '220px', fontWeight: 600 }}
          readOnly
        />
        <select className="filter-select">
          <option>Filter Departments</option>
          <option>SERVICE</option>
          <option>PREDELIVERY</option>
          <option>USED INTERNAL</option>
          <option>KIA</option>
          <option>Isuzu Service</option>
        </select>
        <select className="filter-select">
          <option>Filter Sale Cat</option>
          <option>Customer</option>
          <option>Internal</option>
          <option>Warranty</option>
        </select>
        <select className="filter-select">
          <option>Filter Acctg Makes</option>
          <option>CY</option>
          <option>HY</option>
          <option>GM</option>
          <option>KI</option>
          <option>SK</option>
        </select>
        <button className="btn-secondary" onClick={() => setSearchTerm('')}>reset</button>
      </div>

      {/* Warning Alert Banners */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div>
          <span className="alert-banner alert-orange">UNPOSTED INVOICES FOUND IN</span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568', marginLeft: '6px' }}>• Oct 2026</span>
        </div>
        <div style={{ marginTop: '6px' }}>
          <span className="alert-banner alert-red">SITES FOUND WITHOUT TARGETS</span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568', marginLeft: '6px' }}>
            • Cranbourne Hyundai &amp; Chery &nbsp;&nbsp; Booran Cheltenham
          </span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="tabs-container">
        {[
          'Daily Gross Tracker',
          'Daily Labour Tracker',
          'Dept Sales Perf',
          'Adv Sales Perf',
          'On Time Perf',
          'Misc Sales Analysis',
        ].map((tab) => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ padding: '60px', textAlign: 'center', color: '#2c5e9e', fontSize: '16px' }}>
          ⏳ Loading Advisor Reports...
        </div>
      )}

      {data && !loading && (
        <>
          {/* TAB 1: Daily Gross Tracker */}
          {activeTab === 'Daily Gross Tracker' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1a365d', margin: 0 }}>
                  Total Gross Profit
                </h4>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual', 'Act v Mth Target'];
                      const rows = dailyRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual, r.actVsMthTarget]);
                      handleExportSimple('csv', 'Daily_Gross_Tracker_Oct_2026', headers, rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual', 'Act v Mth Target'];
                      const rows = dailyRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual, r.actVsMthTarget]);
                      handleExportSimple('xls', 'Daily_Gross_Tracker_Oct_2026', headers, rows);
                    }}
                  >
                    📊 Download XLS
                  </button>
                </div>
              </div>

              {/* Two Column Layout: Left (Tables) & Right (Graph) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
                {/* Left Column: Two side-by-side summary tables + Daily records table */}
                <div>
                  {/* Two side-by-side totals tables */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    {/* Table 1: Totals */}
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '12px',
                        border: '1px solid #cbd5e0',
                        backgroundColor: '#fff',
                      }}
                    >
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Invoice MTD Gross Profit Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 700 }}>
                            ${(summary.invoiceMtdGrossProfitTotal || 458997).toLocaleString()}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Total Adjustments</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>$0.00</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD Gross Profit Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 700 }}>
                            ${(summary.mtdGrossProfitTotal || 458997).toLocaleString()}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Target Gross Profit Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>$0</td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD % of Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#e53e3e', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              0.0%
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Projected EOM Gross Profit</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${(summary.projectedEomGrossProfit || 776765).toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD Daily Average GP</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${(summary.mtdDailyAverageGp || 35307).toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Required Daily GP to Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                            ${(summary.requiredDailyGpToTarget || -51000).toLocaleString()}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Table 2: Summary / Adjustments / Days */}
                    <div>
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          fontSize: '12px',
                          border: '1px solid #cbd5e0',
                          backgroundColor: '#fff',
                        }}
                      >
                        <tbody>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Unapplied Time Charge</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right' }}>$ 0.00</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Parts Gross Transfer</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right' }}>$ 0.00</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Other Gross Adjustments</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right' }}>$ 0.00</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }} colSpan={2}>&nbsp;</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Days Traded</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>13</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Total Work Days</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>22</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Days Traded % of Target</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>59.1%</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Act Daily Gross Target</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right' }}>$ 0.00</td>
                          </tr>
                        </tbody>
                      </table>
                      <div style={{ marginTop: '6px', fontSize: '11px', color: '#4a5568', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input type="checkbox" id="includeToday" />
                        <label htmlFor="includeToday" style={{ cursor: 'pointer' }}>Include today in days traded</label>
                      </div>
                    </div>
                  </div>

                  {/* Daily Table */}
                  <div className="table-wrapper">
                    <table className="report-table" style={{ fontSize: '12px' }}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th className="text-right">Daily Actual</th>
                          <th className="text-right">Act v Daily Target</th>
                          <th className="text-right">MTD Target</th>
                          <th className="text-right">MTD Actual</th>
                          <th className="text-right">Act v Mth Target</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyRecords.map((r: any, idx: number) => {
                          const isHols = r.isHoliday || r.dailyActual === '-';
                          const hasActVsDaily = r.actVsDailyTarget && r.actVsDailyTarget !== '-' && r.actVsDailyTarget !== '';
                          const hasActVsMth = r.actVsMthTarget && r.actVsMthTarget !== '-' && r.actVsMthTarget !== '';

                          if (isHols) {
                            return (
                              <tr key={idx} style={{ backgroundColor: '#f8fafc', color: '#94a3b8' }}>
                                <td style={{ fontWeight: 500 }}>{r.date}</td>
                                <td style={{ textAlign: 'center' }}>-</td>
                                <td style={{ textAlign: 'center' }}>-</td>
                                <td style={{ textAlign: 'center' }}>-</td>
                                <td style={{ textAlign: 'center' }}>-</td>
                                <td style={{ textAlign: 'center' }}>-</td>
                              </tr>
                            );
                          }

                          return (
                            <tr key={idx}>
                              <td style={{ fontWeight: 600 }}>{r.date}</td>
                              <td className="text-right">{r.dailyActual}</td>
                              <td
                                className="text-right"
                                style={
                                  hasActVsDaily
                                    ? { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }
                                    : {}
                                }
                              >
                                {r.actVsDailyTarget}
                              </td>
                              <td className="text-right">{r.mtdTarget || '0.00'}</td>
                              <td className="text-right" style={{ fontWeight: 700, color: '#1a365d' }}>
                                {r.mtdActual}
                              </td>
                              <td
                                className="text-right"
                                style={
                                  hasActVsMth
                                    ? { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }
                                    : {}
                                }
                              >
                                {r.actVsMthTarget}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Column: Trend Chart */}
                <div className="report-card" style={{ padding: '16px' }}>
                  <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#2c5e9e', marginBottom: '12px', textAlign: 'center' }}>
                    Cumulative Gross Profit Trend (MTD)
                  </h3>
                  <div style={{ position: 'relative', width: '100%', height: '380px' }}>
                    <svg width="100%" height="100%" viewBox="0 0 500 320" preserveAspectRatio="none">
                      {[0, 100000, 200000, 300000, 400000, 500000, 600000].map((v) => {
                        const y = 280 - (v / 600000) * 240;
                        return (
                          <g key={v}>
                            <line x1="55" y1={y} x2="485" y2={y} stroke="#edf2f7" strokeWidth="1" />
                            <text x="48" y={y + 4} textAnchor="end" fontSize="10" fill="#718096">
                              ${(v / 1000).toFixed(0)}k
                            </text>
                          </g>
                        );
                      })}

                      {/* Cumulative Line */}
                      {(() => {
                        const validPoints = dailyRecords
                          .map((r: any, i: number) => {
                            if (r.isHoliday || !r.mtdActual || r.mtdActual === '-') return null;
                            const num = parseFloat(String(r.mtdActual).replace(/,/g, ''));
                            if (isNaN(num)) return null;
                            const x = 55 + (i / (dailyRecords.length - 1)) * 430;
                            const y = 280 - (num / 600000) * 240;
                            return { x, y, num };
                          })
                          .filter(Boolean) as { x: number; y: number; num: number }[];

                        if (validPoints.length === 0) return null;

                        return (
                          <>
                            <polyline
                              fill="none"
                              stroke="#3b82f6"
                              strokeWidth="2.5"
                              points={validPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                            />
                            {validPoints.map((p, i) => (
                              <circle
                                key={i}
                                cx={p.x}
                                cy={p.y}
                                r="3.5"
                                fill="#2563eb"
                                stroke="#ffffff"
                                strokeWidth="1.5"
                              />
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                  <div style={{ textAlign: 'center', fontSize: '11px', color: '#718096', marginTop: '6px' }}>
                    Final MTD Gross: <strong>${(summary.invoiceMtdGrossProfitTotal || 458997).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Daily Labour Tracker */}
          {activeTab === 'Daily Labour Tracker' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d', margin: 0 }}>
                  Total Labour Gross Profit
                </h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual'];
                      const rows = dailyLabourRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual]);
                      handleExportSimple('csv', 'Daily_Labour_Tracker_Oct_2026', headers, rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual'];
                      const rows = dailyLabourRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual]);
                      handleExportSimple('xls', 'Daily_Labour_Tracker_Oct_2026', headers, rows);
                    }}
                  >
                    📊 Download XLS
                  </button>
                </div>
              </div>

              {/* KPI Summary Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                {/* Metric Box 1 */}
                <div className="report-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>MTD Labour GP Total:</span>
                    <strong>${(labourSummary.mtdLabourGpTotal || 435452).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Target Labour GP Total:</span>
                    <strong>$0</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>MTD % of Target:</span>
                    <span className="badge badge-red">0.0%</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#4a5568' }}>Projected EOM Labour GP:</span>
                    <span className="badge badge-green">${(labourSummary.projectedEomLabourGp || 736918).toLocaleString()}</span>
                  </div>
                </div>

                {/* Metric Box 2 */}
                <div className="report-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>MTD Daily Average Labour GP:</span>
                    <span className="badge badge-green">${(labourSummary.mtdDailyAverageLabourGp || 33496).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Required Daily Labour GP to Target:</span>
                    <span className="badge badge-green">${(labourSummary.requiredDailyLabourGpToTarget || -48384).toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#4a5568' }}>Labour Daily Gross Target:</span>
                    <strong>$0</strong>
                  </div>
                </div>

                {/* Metric Box 3 */}
                <div className="report-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Days Traded:</span>
                    <strong>{labourSummary.daysTraded || 13}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Total Work Days:</span>
                    <strong>{labourSummary.totalWorkDays || 22}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Days Traded % of Target:</span>
                    <strong>{labourSummary.daysTradedPercentOfTarget || 59.1}%</strong>
                  </div>
                </div>
              </div>

              {/* Two Column Section: Labour Table & Trend Graph */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
                <div className="table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th className="text-right">Daily Actual</th>
                        <th className="text-right">Act v Daily Target</th>
                        <th className="text-right">MTD Target</th>
                        <th className="text-right">MTD Actual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyLabourRecords.map((r: any) => (
                        <tr key={r.date}>
                          <td style={{ fontWeight: 600 }}>{r.date}</td>
                          <td className="text-right">${r.dailyActual.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                          <td className="text-right" style={{ color: '#27ae60', fontWeight: 600 }}>
                            ${r.actVsDailyTarget.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-right">$0.00</td>
                          <td className="text-right" style={{ fontWeight: 700, color: '#1a365d' }}>
                            ${r.mtdActual.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Cumulative Labour Line Chart */}
                <div className="report-card">
                  <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#2c5e9e', marginBottom: '14px', textAlign: 'center' }}>
                    Cumulative Labour Gross Profit Trend (MTD)
                  </h3>
                  <div style={{ position: 'relative', width: '100%', height: '360px' }}>
                    <svg width="100%" height="100%" viewBox="0 0 500 300" preserveAspectRatio="none">
                      {[0, 100000, 200000, 300000, 400000, 500000, 600000].map((v) => {
                        const y = 260 - (v / 600000) * 220;
                        return (
                          <g key={v}>
                            <line x1="60" y1={y} x2="480" y2={y} stroke="#edf2f7" strokeWidth="1" />
                            <text x="50" y={y + 4} textAnchor="end" fontSize="10" fill="#718096">
                              ${(v / 1000).toFixed(0)}k
                            </text>
                          </g>
                        );
                      })}

                      {/* Cumulative Line */}
                      <polyline
                        fill="none"
                        stroke="#0d9488"
                        strokeWidth="3"
                        points={dailyLabourRecords
                          .map((r: any, i: number) => {
                            const x = 60 + (i / (dailyLabourRecords.length - 1)) * 420;
                            const y = 260 - (r.mtdActual / 600000) * 220;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />

                      {/* Line Points */}
                      {dailyLabourRecords.map((r: any, i: number) => {
                        const x = 60 + (i / (dailyLabourRecords.length - 1)) * 420;
                        const y = 260 - (r.mtdActual / 600000) * 220;
                        return (
                          <circle
                            key={r.date}
                            cx={x}
                            cy={y}
                            r="4"
                            fill="#0f766e"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        );
                      })}
                    </svg>
                  </div>
                  <div style={{ textAlign: 'center', fontSize: '11px', color: '#718096', marginTop: '8px' }}>
                    Final MTD Labour Gross: <strong>${(labourSummary.mtdLabourGpTotal || 435452).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Dept Sales Perf */}
          {activeTab === 'Dept Sales Perf' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d' }}>
                  Dept Sales Performance
                </h2>
                <div style={{ position: 'relative' }}>
                  <button className="btn-secondary" onClick={() => setExportOpen(!exportOpen)}>
                    Download Table | ▾
                  </button>
                  {exportOpen && (
                    <div style={{ position: 'absolute', right: 0, top: '34px', background: '#fff', border: '1px solid #cbd5e0', borderRadius: '4px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', zIndex: 50, minWidth: '170px' }}>
                      <button
                        style={{ display: 'block', width: '100%', padding: '8px 12px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px' }}
                        onClick={() => handleExport('csv', 'Dept_Sales_Perf_Category', deptCatCols, deptCatRows)}
                      >
                        📥 Export Category CSV
                      </button>
                      <button
                        style={{ display: 'block', width: '100%', padding: '8px 12px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', borderTop: '1px solid #edf2f7' }}
                        onClick={() => handleExport('xls', 'Dept_Sales_Perf_Category', deptCatCols, deptCatRows)}
                      >
                        📊 Export Category XLS
                      </button>
                      <button
                        style={{ display: 'block', width: '100%', padding: '8px 12px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', borderTop: '1px solid #edf2f7' }}
                        onClick={() => handleExport('csv', 'Dept_Sales_Perf_Type', deptTypeCols, deptTypeRows)}
                      >
                        📥 Export Type CSV
                      </button>
                      <button
                        style={{ display: 'block', width: '100%', padding: '8px 12px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: '12px', borderTop: '1px solid #edf2f7' }}
                        onClick={() => handleExport('xls', 'Dept_Sales_Perf_Type', deptTypeCols, deptTypeRows)}
                      >
                        📊 Export Type XLS
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Table 1: Summary by Sale Category */}
              <div className="report-card" style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#2c5e9e', marginBottom: '10px' }}>
                  Sales Summary by Sale Category
                </h3>
                <div className="table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        {deptCatCols.map((c: any, i: number) => (
                          <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {deptCatRows.map((r: any, idx: number) => (
                        <tr key={idx}>
                          {r.c.map((cell: any, cIdx: number) => (
                            <td key={cIdx} className={deptCatCols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx === 0 ? 600 : 400 }}>
                              {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f7fafc', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                        <td>Total</td>
                        <td className="text-right">2569</td>
                        <td className="text-right">—</td>
                        <td className="text-right">$ 1,291,598</td>
                        <td className="text-right">$ 588,522</td>
                        <td className="text-right">45.6%</td>
                        <td className="text-right">$ 793,376</td>
                        <td className="text-right">$ 491,064</td>
                        <td className="text-right">61.9%</td>
                        <td className="text-right">$ 308.83</td>
                        <td className="text-right">$ 191.15</td>
                        <td className="text-right">$ 602,439</td>
                        <td className="text-right">$ 465,948</td>
                        <td className="text-right">77.3%</td>
                        <td className="text-right">$ 234.50</td>
                        <td className="text-right">$ 151.79</td>
                        <td className="text-right">$ 496,763</td>
                        <td className="text-right">$ 96,003</td>
                        <td className="text-right">19.3%</td>
                        <td className="text-right">$ 193.37</td>
                        <td className="text-right">$ 0.82</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Table 2: Summary by Sale Type */}
              <div className="report-card">
                <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#2c5e9e', marginBottom: '10px' }}>
                  Sales Summary by Sale Type
                </h3>
                <div className="table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        {deptTypeCols.map((c: any, i: number) => (
                          <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {deptTypeRows.map((r: any, idx: number) => (
                        <tr key={idx}>
                          {r.c.map((cell: any, cIdx: number) => (
                            <td key={cIdx} className={deptTypeCols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                              {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f7fafc', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                        <td>Total</td>
                        <td>—</td>
                        <td className="text-right">2569</td>
                        <td className="text-right">—</td>
                        <td className="text-right">$ 1,291,598</td>
                        <td className="text-right">$ 588,522</td>
                        <td className="text-right">45.6%</td>
                        <td className="text-right">$ 793,376</td>
                        <td className="text-right">$ 491,064</td>
                        <td className="text-right">61.9%</td>
                        <td className="text-right">$ 308.83</td>
                        <td className="text-right">$ 191.15</td>
                        <td className="text-right">$ 602,439</td>
                        <td className="text-right">$ 465,948</td>
                        <td className="text-right">77.3%</td>
                        <td className="text-right">$ 234.50</td>
                        <td className="text-right">$ 151.79</td>
                        <td className="text-right">$ 496,763</td>
                        <td className="text-right">$ 96,003</td>
                        <td className="text-right">19.3%</td>
                        <td className="text-right">$ 193.37</td>
                        <td className="text-right">$ 0.82</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Adv Sales Perf */}
          {activeTab === 'Adv Sales Perf' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'overview', label: '1. Overview (RO & Svc GP)' },
                    { id: 'dtl_a', label: '2. Labour Detail (Sold/Clocked/Eff)' },
                    { id: 'dtl_b', label: '3. Parts, Sublet & Misc' },
                    { id: 'csi', label: '4. CSI & RO Volume' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      className="filter-toggle"
                      style={{
                        padding: '6px 12px',
                        background: advSubTab === sub.id ? '#2c5e9e' : '#edf2f7',
                        color: advSubTab === sub.id ? '#fff' : '#4a5568',
                        fontWeight: 600,
                        fontSize: '12px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        border: 'none',
                      }}
                      onClick={() => setAdvSubTab(sub.id as any)}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Search Advisor..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                  />
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      if (advSubTab === 'overview') handleExport('csv', 'Adv_Sales_Perf_Overview', adv1Cols, adv1Rows);
                      if (advSubTab === 'dtl_a') handleExport('csv', 'Adv_Sales_Perf_Labour', adv2Cols, adv2Rows);
                      if (advSubTab === 'dtl_b') handleExport('csv', 'Adv_Sales_Perf_Parts', adv3Cols, adv3Rows);
                      if (advSubTab === 'csi') handleExport('csv', 'Adv_Sales_Perf_CSI', adv4Cols, adv4Rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      if (advSubTab === 'overview') handleExport('xls', 'Adv_Sales_Perf_Overview', adv1Cols, adv1Rows);
                      if (advSubTab === 'dtl_a') handleExport('xls', 'Adv_Sales_Perf_Labour', adv2Cols, adv2Rows);
                      if (advSubTab === 'dtl_b') handleExport('xls', 'Adv_Sales_Perf_Parts', adv3Cols, adv3Rows);
                      if (advSubTab === 'csi') handleExport('xls', 'Adv_Sales_Perf_CSI', adv4Cols, adv4Rows);
                    }}
                  >
                    📊 Download XLS
                  </button>
                </div>
              </div>

              {/* Sub-Table 1: Overview */}
              {advSubTab === 'overview' && (
                <div className="report-card">
                  <div className="table-wrapper">
                    <table className="report-table">
                      <thead>
                        <tr>
                          {adv1Cols.map((c: any, i: number) => (
                            <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {adv1Rows
                          .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                          .map((r: any, idx: number) => (
                            <tr key={idx}>
                              {r.c.map((cell: any, cIdx: number) => (
                                <td key={cIdx} className={adv1Cols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                  {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Cranbourne Hyundai &amp; Chery</td>
                          <td className="text-right">1030</td>
                          <td className="text-right">$ 393,793.37</td>
                          <td className="text-right">$ 204,441.49</td>
                          <td className="text-right">51.9%</td>
                          <td className="text-right">$ 382.32</td>
                          <td className="text-right">$ 198.49</td>
                          <td className="text-right">$ 276,722.22</td>
                          <td className="text-right">$ 170,915.60</td>
                          <td className="text-right">61.8%</td>
                          <td className="text-right">$ 268.66</td>
                          <td className="text-right">$ 165.94</td>
                          <td className="text-right">$ 0</td>
                          <td className="text-right">0.0%</td>
                        </tr>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Booran Cheltenham</td>
                          <td className="text-right">1539</td>
                          <td className="text-right">$ 897,808.58</td>
                          <td className="text-right">$ 384,083.27</td>
                          <td className="text-right">42.8%</td>
                          <td className="text-right">$ 583.37</td>
                          <td className="text-right">$ 249.57</td>
                          <td className="text-right">$ 516,659.76</td>
                          <td className="text-right">$ 320,152.45</td>
                          <td className="text-right">62.0%</td>
                          <td className="text-right">$ 335.71</td>
                          <td className="text-right">$ 208.03</td>
                          <td className="text-right">$ 0</td>
                          <td className="text-right">0.0%</td>
                        </tr>
                        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                          <td>Total</td>
                          <td>—</td>
                          <td className="text-right">2569</td>
                          <td className="text-right">$ 1,291,601.95</td>
                          <td className="text-right">$ 588,524.76</td>
                          <td className="text-right">45.6%</td>
                          <td className="text-right">$ 502.76</td>
                          <td className="text-right">$ 229.09</td>
                          <td className="text-right">$ 793,381.98</td>
                          <td className="text-right">$ 491,068.05</td>
                          <td className="text-right">61.9%</td>
                          <td className="text-right">$ 308.83</td>
                          <td className="text-right">$ 191.15</td>
                          <td className="text-right">$ 0</td>
                          <td className="text-right">0.0%</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Sub-Table 2: Detail Table A */}
              {advSubTab === 'dtl_a' && (
                <div className="report-card">
                  <div className="table-wrapper">
                    <table className="report-table">
                      <thead>
                        <tr>
                          {adv2Cols.map((c: any, i: number) => (
                            <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {adv2Rows
                          .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                          .map((r: any, idx: number) => (
                            <tr key={idx}>
                              {r.c.map((cell: any, cIdx: number) => (
                                <td key={cIdx} className={adv2Cols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                  {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Cranbourne Hyundai &amp; Chery</td>
                          <td className="text-right">$ 192,646.80</td>
                          <td className="text-right">$ 152,968.47</td>
                          <td className="text-right">79.40 %</td>
                          <td className="text-right">$ 187.04</td>
                          <td className="text-right">$ 148.51</td>
                          <td className="text-right">1,213.53</td>
                          <td className="text-right">1,166.15</td>
                          <td className="text-right">1.18</td>
                          <td className="text-right">1.13</td>
                          <td className="text-right">$ 158.75</td>
                          <td className="text-right">$ 165.20</td>
                          <td className="text-right">104.06 %</td>
                        </tr>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Booran Cheltenham</td>
                          <td className="text-right">$ 409,796.54</td>
                          <td className="text-right">$ 312,978.25</td>
                          <td className="text-right">76.37 %</td>
                          <td className="text-right">$ 266.27</td>
                          <td className="text-right">$ 203.36</td>
                          <td className="text-right">2,760.17</td>
                          <td className="text-right">2,330.60</td>
                          <td className="text-right">1.79</td>
                          <td className="text-right">1.51</td>
                          <td className="text-right">$ 148.47</td>
                          <td className="text-right">$ 175.83</td>
                          <td className="text-right">118.43 %</td>
                        </tr>
                        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                          <td>Total</td>
                          <td>—</td>
                          <td className="text-right">$ 602,443.34</td>
                          <td className="text-right">$ 465,946.72</td>
                          <td className="text-right">77.34 %</td>
                          <td className="text-right">$ 234.50</td>
                          <td className="text-right">$ 181.37</td>
                          <td className="text-right">3,973.70</td>
                          <td className="text-right">3,496.75</td>
                          <td className="text-right">1.55</td>
                          <td className="text-right">1.36</td>
                          <td className="text-right">$ 151.61</td>
                          <td className="text-right">$ 172.29</td>
                          <td className="text-right">113.64 %</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Sub-Table 3: Detail Table B */}
              {advSubTab === 'dtl_b' && (
                <div className="report-card">
                  <div className="table-wrapper">
                    <table className="report-table">
                      <thead>
                        <tr>
                          {adv3Cols.map((c: any, i: number) => (
                            <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {adv3Rows
                          .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                          .map((r: any, idx: number) => (
                            <tr key={idx}>
                              {r.c.map((cell: any, cIdx: number) => (
                                <td key={cIdx} className={adv3Cols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                  {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Cranbourne Hyundai &amp; Chery</td>
                          <td className="text-right">$ 115,931.37</td>
                          <td className="text-right">$ 32,386.11</td>
                          <td className="text-right">27.94 %</td>
                          <td className="text-right">$ 112.55</td>
                          <td className="text-right">$ 31.44</td>
                          <td className="text-right">$ 52,282.62</td>
                          <td className="text-right">$ 14,537.16</td>
                          <td className="text-right">27.80 %</td>
                          <td className="text-right">$ 50.76</td>
                          <td className="text-right">$ 14.11</td>
                          <td className="text-right">$ 31,790.88</td>
                          <td className="text-right">$ 3,408.05</td>
                          <td className="text-right">10.72 %</td>
                          <td className="text-right">$ 30.86</td>
                          <td className="text-right">$ 3.31</td>
                          <td className="text-right">$ 1.92</td>
                          <td className="text-right">$ 0.00</td>
                          <td className="text-right">$ 1,139.78</td>
                        </tr>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Booran Cheltenham</td>
                          <td className="text-right">$ 380,836.34</td>
                          <td className="text-right">$ 63,618.34</td>
                          <td className="text-right">16.70 %</td>
                          <td className="text-right">$ 247.46</td>
                          <td className="text-right">$ 41.34</td>
                          <td className="text-right">$ 64,483.52</td>
                          <td className="text-right">$ 5,785.58</td>
                          <td className="text-right">8.97 %</td>
                          <td className="text-right">$ 41.90</td>
                          <td className="text-right">$ 3.76</td>
                          <td className="text-right">$ 45,443.84</td>
                          <td className="text-right">$ 4,452.76</td>
                          <td className="text-right">9.80 %</td>
                          <td className="text-right">$ 29.53</td>
                          <td className="text-right">$ 2.89</td>
                          <td className="text-right">$ -3,064.14</td>
                          <td className="text-right">$ -1.99</td>
                          <td className="text-right">$ 312.48</td>
                        </tr>
                        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                          <td>Total</td>
                          <td>—</td>
                          <td className="text-right">$ 496,767.71</td>
                          <td className="text-right">$ 96,004.45</td>
                          <td className="text-right">19.33 %</td>
                          <td className="text-right">$ 193.37</td>
                          <td className="text-right">$ 37.37</td>
                          <td className="text-right">$ 116,766.14</td>
                          <td className="text-right">$ 20,322.74</td>
                          <td className="text-right">17.40 %</td>
                          <td className="text-right">$ 45.45</td>
                          <td className="text-right">$ 7.91</td>
                          <td className="text-right">$ 77,234.72</td>
                          <td className="text-right">$ 7,860.81</td>
                          <td className="text-right">10.18 %</td>
                          <td className="text-right">$ 30.06</td>
                          <td className="text-right">$ 3.06</td>
                          <td className="text-right">$ -3,062.22</td>
                          <td className="text-right">$ -1.19</td>
                          <td className="text-right">$ 1,452.26</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* Sub-Table 4: CSI */}
              {advSubTab === 'csi' && (
                <div className="report-card">
                  <div className="table-wrapper">
                    <table className="report-table">
                      <thead>
                        <tr>
                          {adv4Cols.map((c: any, i: number) => (
                            <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {adv4Rows
                          .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                          .map((r: any, idx: number) => (
                            <tr key={idx}>
                              {r.c.map((cell: any, cIdx: number) => (
                                <td key={cIdx} className={adv4Cols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                  {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Cranbourne Hyundai &amp; Chery</td>
                          <td className="text-right">—</td>
                          <td className="text-right">55.0 %</td>
                          <td className="text-right">825</td>
                          <td className="text-right">63.5</td>
                          <td className="text-right">804</td>
                          <td className="text-right">61.8</td>
                          <td className="text-right">486</td>
                          <td className="text-right">58.9 %</td>
                          <td className="text-right">13</td>
                          <td className="text-right">2.7 %</td>
                          <td className="text-right">1.6 %</td>
                        </tr>
                        <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                          <td>Subtotal</td>
                          <td>Booran Cheltenham</td>
                          <td className="text-right">—</td>
                          <td className="text-right">43.9 %</td>
                          <td className="text-right">1,270</td>
                          <td className="text-right">97.7</td>
                          <td className="text-right">1,182</td>
                          <td className="text-right">90.9</td>
                          <td className="text-right">744</td>
                          <td className="text-right">58.6 %</td>
                          <td className="text-right">5</td>
                          <td className="text-right">0.7 %</td>
                          <td className="text-right">0.4 %</td>
                        </tr>
                        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                          <td>Total</td>
                          <td>—</td>
                          <td className="text-right">—</td>
                          <td className="text-right">48.3 %</td>
                          <td className="text-right">2,095</td>
                          <td className="text-right">161.2</td>
                          <td className="text-right">1,986</td>
                          <td className="text-right">152.8</td>
                          <td className="text-right">1,230</td>
                          <td className="text-right">58.7 %</td>
                          <td className="text-right">18</td>
                          <td className="text-right">1.5 %</td>
                          <td className="text-right">0.9 %</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: On Time Perf */}
          {activeTab === 'On Time Perf' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d' }}>
                  On Time Performance Analysis
                </h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Search Advisor..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                  />
                  <button className="btn-secondary" onClick={() => handleExport('csv', 'On_Time_Performance', onTimeCols, onTimeRows)}>
                    📥 Download CSV
                  </button>
                  <button className="btn-secondary" onClick={() => handleExport('xls', 'On_Time_Performance', onTimeCols, onTimeRows)}>
                    📊 Download XLS
                  </button>
                </div>
              </div>

              <div className="report-card">
                <div className="table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        {onTimeCols.map((c: any, i: number) => (
                          <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {onTimeRows
                        .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                        .map((r: any, idx: number) => (
                          <tr key={idx}>
                            {r.c.map((cell: any, cIdx: number) => (
                              <td key={cIdx} className={onTimeCols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                {cIdx === 5 ? (
                                  <span className={`badge ${parseFloat(cell?.f || '0') >= 70 ? 'badge-green' : parseFloat(cell?.f || '0') >= 50 ? 'badge-blue' : 'badge-red'}`}>
                                    {cell?.f || cell?.v}
                                  </span>
                                ) : (
                                  cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')
                                )}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                        <td>Subtotal</td>
                        <td>Cranbourne Hyundai &amp; Chery</td>
                        <td className="text-right">825</td>
                        <td className="text-right">454</td>
                        <td className="text-right">371</td>
                        <td className="text-right"><span className="badge badge-blue">55.0 %</span></td>
                        <td className="text-right">45.0 %</td>
                      </tr>
                      <tr style={{ background: '#edf2f7', fontWeight: 600 }}>
                        <td>Subtotal</td>
                        <td>Booran Cheltenham</td>
                        <td className="text-right">1,270</td>
                        <td className="text-right">558</td>
                        <td className="text-right">712</td>
                        <td className="text-right"><span className="badge badge-red">43.9 %</span></td>
                        <td className="text-right">56.1 %</td>
                      </tr>
                      <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                        <td>Total</td>
                        <td>—</td>
                        <td className="text-right">2,095</td>
                        <td className="text-right">1,012</td>
                        <td className="text-right">1,083</td>
                        <td className="text-right"><span className="badge badge-blue">48.3 %</span></td>
                        <td className="text-right">51.7 %</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Misc Sales Analysis */}
          {activeTab === 'Misc Sales Analysis' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d' }}>
                  Misc Sales Analysis by Account &amp; Sale Type
                </h2>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    className="filter-input"
                    placeholder="Search Account..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ padding: '4px 10px', fontSize: '12px' }}
                  />
                  <button className="btn-secondary" onClick={() => handleExport('csv', 'Misc_Sales_Analysis', miscCols, miscRows)}>
                    📥 Download CSV
                  </button>
                  <button className="btn-secondary" onClick={() => handleExport('xls', 'Misc_Sales_Analysis', miscCols, miscRows)}>
                    📊 Download XLS
                  </button>
                </div>
              </div>

              <div className="report-card">
                <div className="table-wrapper">
                  <table className="report-table">
                    <thead>
                      <tr>
                        {miscCols.map((c: any, i: number) => (
                          <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label.replace('<?= $targetLink ?>', '') }} />
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {miscRows
                        .filter((r: any) => (searchTerm ? (r.c[1]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) || (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                        .map((r: any, idx: number) => (
                          <tr key={idx}>
                            {r.c.map((cell: any, cIdx: number) => (
                              <td key={cIdx} className={miscCols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
                        <td>Total</td>
                        <td>—</td>
                        <td>—</td>
                        <td className="text-right">$ -2,308.97</td>
                        <td className="text-right">$ -242.80</td>
                        <td className="text-right">$ 0.36</td>
                        <td className="text-right">$ 1,276.51</td>
                        <td className="text-right">$ 0.02</td>
                        <td className="text-right">$ -55.41</td>
                        <td className="text-right">$ -280.01</td>
                        <td className="text-right">$ 0.29</td>
                        <td className="text-right">$ 0.02</td>
                        <td className="text-right">$ 0.03</td>
                        <td className="text-right">$ -1,609.96</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Authentic Neximet Invoice Data Section */}
          {data?.invoiceData && (
            <InvoiceDataTable
              columns={data.invoiceData.columns}
              rows={data.invoiceData.rows}
            />
          )}
        </>
      )}
    </div>
  );
}
