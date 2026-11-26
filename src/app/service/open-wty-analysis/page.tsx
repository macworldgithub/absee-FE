"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import PieChart3D, { PieSliceData } from '@/components/PieChart3D';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function OpenWtyPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [selectedMake, setSelectedMake] = useState('Filter Makes');
  const [selectedCat, setSelectedCat] = useState('Filter Categories');
  const [exportOpen, setExportOpen] = useState(false);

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
      formatted: `$ ${Number(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      percentage: `${item.pct}%`,
      color: item.color || '#3366cc',
      darkColor: darkColorMap[item.color] || '#24478f',
    }));
  }, [wtyCosts]);

  const handleExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = ['Status', 'CURRENT', '31-60', '61-90', '91-120', '>120', 'Total'];
    const rows: (string | number)[][] = [];

    roTotals.rows.forEach((r: any) => {
      rows.push([r.status, r.current.toString(), r.age31_60.toString(), r.age61_90.toString(), r.age91_120.toString(), r.over120.toString(), r.total.toString()]);
    });

    const filename = 'Open_Warranty_Analysis_Oct_2026';
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Warranty Analysis');
    }
    setExportOpen(false);
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Title matching screenshot */}
      <div className="report-header" style={{ marginBottom: '14px' }}>
        <h1 className="report-title">
          Open Warranty Analysis
        </h1>

        {/* Filter bar matching screenshot */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
          <select
            className="filter-select"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px', fontWeight: 600 }}
          >
            <option value="">Latest Synced Report</option>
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
          {/* Executive KPI Summary Cards */}
          {(() => {
            const totalClaims = roTotals.grandTotal?.total || 0;
            const curClaims = roTotals.grandTotal?.current || 0;
            const agedClaims = Math.max(0, totalClaims - curClaims);
            const totalExp = wtyCosts.grandTotal?.total || 0;
            const expRow = (wtyCosts.rows || []).find((r: any) => r.status === 'Sub Time Expired') || {};
            const expAmt = expRow.total || 0;
            const expPct = totalExp > 0 ? ((expAmt / totalExp) * 100).toFixed(1) : '0.0';
            const dueRow = (roTotals.rows || []).find((r: any) => r.status === 'Sub Due NOW') || {};
            const dueCostRow = (wtyCosts.rows || []).find((r: any) => r.status === 'Sub Due NOW') || {};
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '22px' }}>
                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #3366cc' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Open Warranty ROs</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#1a365d', marginTop: '4px' }}>
                    {totalClaims.toLocaleString()} Claims
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>{curClaims} Current / {agedClaims} Aged</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #dc3912' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Warranty Exposure</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#dc3912', marginTop: '4px' }}>
                    ${totalExp.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Unrecovered Warranty Dollars</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #3366cc' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Sub Time Expired Cost</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#2b6cb0', marginTop: '4px' }}>
                    ${expAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#c53030', marginTop: '2px', fontWeight: 600 }}>{expPct}% of Total Exposure</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #ff9900' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Sub Due NOW</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#ff9900', marginTop: '4px' }}>
                    {dueRow.total || 0} ROs (${(dueCostRow.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Urgent Submission Window</div>
                </div>
              </div>
            );
          })()}

          {/* Section 1: RO Totals by Claim Status and Ageing matching screenshot */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'center', marginBottom: '32px' }}>
            {/* Left Table */}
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
                    {roTotals.rows.map((r: any) => (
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
                      <td className="text-right">{roTotals.grandTotal.current}</td>
                      <td className="text-right">{roTotals.grandTotal.age31_60}</td>
                      <td className="text-right">{roTotals.grandTotal.age61_90}</td>
                      <td className="text-right">{roTotals.grandTotal.age91_120}</td>
                      <td className="text-right">{roTotals.grandTotal.over120}</td>
                      <td className="text-right"><strong>{roTotals.grandTotal.total}</strong></td>
                    </tr>
                    <tr style={{ background: '#f7fafc', fontWeight: 600, color: '#4a5568' }}>
                      <td className="text-right">%</td>
                      <td className="text-right">{roTotals.percentages.current}</td>
                      <td className="text-right">{roTotals.percentages.age31_60}</td>
                      <td className="text-right">{roTotals.percentages.age61_90}</td>
                      <td className="text-right">{roTotals.percentages.age91_120}</td>
                      <td className="text-right">{roTotals.percentages.over120}</td>
                      <td className="text-right">{roTotals.percentages.total}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Chart: RO Totals 3D Pie Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column' }}>
              <PieChart3D
                title="RO Totals by Claim Status"
                data={roTotalsPieData}
                width={440}
                height={280}
              />
            </div>
          </div>

          {/* Section 2: Wty Cost by Claim Status and Ageing matching screenshot */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'center', marginBottom: '26px' }}>
            {/* Left Table */}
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
                    {wtyCosts.rows.map((r: any) => (
                      <tr key={r.status}>
                        <td style={{ fontWeight: 600 }}>{r.status}</td>
                        <td className="text-right">$ {r.current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">$ {r.age31_60.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">$ {r.age61_90.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">$ {r.age91_120.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right">$ {r.over120.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                        <td className="text-right" style={{ fontWeight: 700 }}>$ {r.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    <tr className="total-row">
                      <td><strong>Grand Total</strong></td>
                      <td className="text-right">$ {wtyCosts.grandTotal.current?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {wtyCosts.grandTotal.age31_60?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {wtyCosts.grandTotal.age61_90?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {wtyCosts.grandTotal.age91_120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {wtyCosts.grandTotal.over120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right"><strong>$ {wtyCosts.grandTotal.total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Chart: Wty Cost 3D Pie Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column' }}>
              <PieChart3D
                title="Warranty Cost by Claim Status"
                data={wtyCostsPieData}
                width={440}
                height={280}
              />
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
