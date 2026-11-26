"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import PieChart3D, { PieSliceData } from '@/components/PieChart3D';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';

export default function DeptLabourPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [searchTerm, setSearchTerm] = useState('');
  const [exportOpen, setExportOpen] = useState(false);

  useEffect(() => {
    fetch('http://localhost:3001/api/reports/periods')
      .then((r) => r.json())
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPeriods(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const pq = selectedPeriod ? `&period=${encodeURIComponent(selectedPeriod)}` : '';
        const res = await fetch(`http://localhost:3001/api/reports/dept-labour?dealerId=${dealerId}${pq}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching dept labour data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedPeriod]);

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

  const filteredDetailedTypes = detailedTypes.filter((row: any) =>
    searchTerm ? row.saleType.toLowerCase().includes(searchTerm.toLowerCase()) || row.category.toLowerCase().includes(searchTerm.toLowerCase()) : true
  );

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

      {loading && (
        <div style={{ padding: '80px', textAlign: 'center', color: '#2c5e9e', fontSize: '15px' }}>
          ⏳ Loading Dept Labour Performance Data for {dealerName}...
        </div>
      )}

      {data && !loading && (
        <>
          {/* Top 3 Visualizations Row matching screenshot */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.35fr 1fr', gap: '20px', marginBottom: '24px' }}>
            
            {/* Chart 1: Sales Mix % 3D Pie Chart */}
            <div className="report-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column' }}>
              <PieChart3D
                title="Sales Mix %"
                data={salesMixPieData}
                width={380}
                height={280}
              />
            </div>

            {/* Chart 2: Eff Lab Rate $ vs Sell Lab Rate $ Column Chart */}
            <div className="report-card" style={{ textAlign: 'center', padding: '16px' }}>
              {/* Legend matching screenshot */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginBottom: '10px', fontSize: '11px', fontWeight: 600 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '12px', height: '12px', background: '#3366cc', borderRadius: '2px' }} /> Eff Lab Rate $
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '12px', height: '12px', background: '#dc3912', borderRadius: '2px' }} /> Lab Rcvy Rate $
                </span>
              </div>

              {/* SVG Clustered Column Chart */}
              <div style={{ width: '100%', height: '230px' }}>
                {(() => {
                  const rates = (data?.ratesComparison || []).length > 0
                    ? data.ratesComparison
                    : [
                        { category: 'Customer', effRate: 170.37, sellRate: 170.68 },
                        { category: 'Internal', effRate: 124.26, sellRate: 125.00 },
                        { category: 'Warranty', effRate: 165.56, sellRate: 146.32 },
                        { category: 'Total', effRate: 170.58, sellRate: 151.95 },
                      ];
                  const maxVal = Math.max(180, ...rates.map((r: any) => Math.max(r.effRate || 0, r.sellRate || 0)));
                  const minVal = Math.min(100, ...rates.map((r: any) => Math.min(r.effRate || 100, r.sellRate || 100)));
                  const yMin = Math.floor(minVal / 20) * 20;
                  const yMax = Math.ceil(maxVal / 20) * 20;
                  const ticks = Array.from({ length: 6 }, (_, i) => Math.round(yMin + ((yMax - yMin) * i) / 5));
                  const xPositions = [90, 175, 260, 340];
                  return (
                    <svg width="100%" height="100%" viewBox="0 0 380 210" style={{ overflow: 'visible' }}>
                      {ticks.map((v) => {
                        const y = 20 + 150 - ((v - yMin) / Math.max(1, yMax - yMin)) * 150;
                        return (
                          <g key={v}>
                            <line x1="45" y1={y} x2="370" y2={y} stroke="#edf2f7" strokeWidth="1" />
                            <text x="38" y={y + 3} textAnchor="end" fontSize="9.5" fill="#718096" fontWeight="500">
                              ${v}
                            </text>
                          </g>
                        );
                      })}

                      {rates.slice(0, 4).map((item: any, idx: number) => {
                        const x = xPositions[idx] || 90 + idx * 80;
                        const eff = item.effRate || 0;
                        const sell = item.sellRate || 0;
                        const effH = Math.max(3, ((eff - yMin) / Math.max(1, yMax - yMin)) * 150);
                        const sellH = Math.max(3, ((sell - yMin) / Math.max(1, yMax - yMin)) * 150);
                        const effY = 20 + 150 - effH;
                        const sellY = 20 + 150 - sellH;
                        return (
                          <g key={item.category}>
                            <rect x={x - 17} y={effY} width="15" height={effH} fill="#3366cc" rx="1">
                              <title>{item.category} Eff Lab Rate: ${eff.toFixed(2)}</title>
                            </rect>
                            <rect x={x} y={sellY} width="15" height={sellH} fill="#dc3912" rx="1">
                              <title>{item.category} Lab Rcvy Rate: ${sell.toFixed(2)}</title>
                            </rect>
                            <text x={x} y="188" textAnchor="middle" fontSize="10" fill="#4a5568" fontWeight="600">
                              {item.category}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  );
                })()}
              </div>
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: '20px', alignItems: 'start' }}>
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
