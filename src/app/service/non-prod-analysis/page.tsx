"use client";

import React, { useEffect, useState, useMemo } from 'react';
import PieChart3D, { PieSliceData } from '@/components/PieChart3D';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function NonProdPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [expandedHours, setExpandedHours] = useState<Record<string, boolean>>({
    'Booran Cheltenham': false,
    'Cranbourne Hyundai & Chery': false,
  });
  const [expandedDollars, setExpandedDollars] = useState<Record<string, boolean>>({
    'Booran Cheltenham': false,
    'Cranbourne Hyundai & Chery': false,
  });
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
        setLoading(true);
        const pq = selectedPeriod ? `&period=${encodeURIComponent(selectedPeriod)}` : '';
        const res = await fetch(`${API_BASE_URL}/reports/non-prod?dealerId=${dealerId}${pq}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching non-prod data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedPeriod]);

  const tableHours = data?.tableHours || [];
  const tableDollars = data?.tableDollars || [];
  const techDetails = data?.techDetails || [];

  const hoursPieData: PieSliceData[] = useMemo(() => {
    if (data?.hoursPie && data.hoursPie.length > 0) return data.hoursPie;
    return [
      { name: 'CLEANING', value: 52.31, formatted: '52.31', percentage: '63.2%', color: '#3366cc', darkColor: '#24478f' },
      { name: 'TRAINING', value: 17.69, formatted: '17.69', percentage: '21.4%', color: '#dc3912', darkColor: '#9e290d' },
      { name: 'ROAD TEST', value: 9.27, formatted: '9.27', percentage: '11.2%', color: '#ff9900', darkColor: '#b86e00' },
      { name: 'OFFICE', value: 2.27, formatted: '2.27', percentage: '2.7%', color: '#109618', darkColor: '#0b6610' },
      { name: 'SS (NO DESC)', value: 1.17, formatted: '1.17', percentage: '1.4%', color: '#990099', darkColor: '#660066' },
    ];
  }, [data]);

  const dollarsPieData: PieSliceData[] = useMemo(() => {
    if (data?.dollarsPie && data.dollarsPie.length > 0) return data.dollarsPie;
    return [
      { name: 'CLEANING', value: 2099.76, formatted: '$ 2,099.76', percentage: '61.3%', color: '#3366cc', darkColor: '#24478f' },
      { name: 'TRAINING', value: 572.10, formatted: '$ 572.10', percentage: '16.7%', color: '#dc3912', darkColor: '#9e290d' },
      { name: 'ROAD TEST', value: 428.95, formatted: '$ 428.95', percentage: '12.5%', color: '#ff9900', darkColor: '#b86e00' },
      { name: 'OFFICE', value: 171.07, formatted: '$ 171.07', percentage: '5.0%', color: '#109618', darkColor: '#0b6610' },
      { name: 'SS (NO DESC)', value: 153.47, formatted: '$ 153.47', percentage: '4.5%', color: '#990099', darkColor: '#660066' },
    ];
  }, [data]);

  // Dynamic KPI Metrics
  const totalHours = useMemo(() => {
    return hoursPieData.reduce((acc, item) => acc + item.value, 0);
  }, [hoursPieData]);

  const totalDollars = useMemo(() => {
    return dollarsPieData.reduce((acc, item) => acc + item.value, 0);
  }, [dollarsPieData]);

  const topCategory = useMemo(() => {
    if (!hoursPieData.length) return { name: 'None', percentage: '0%', formatted: '0.00' };
    const sorted = [...hoursPieData].sort((a, b) => b.value - a.value);
    return sorted[0];
  }, [hoursPieData]);

  const avgCostPerHr = useMemo(() => {
    return totalHours > 0 ? (totalDollars / totalHours).toFixed(2) : '0.00';
  }, [totalHours, totalDollars]);

  const toggleHoursGroup = (loc: string) => {
    setExpandedHours((prev) => ({ ...prev, [loc]: !prev[loc] }));
  };

  const toggleDollarsGroup = (loc: string) => {
    setExpandedDollars((prev) => ({ ...prev, [loc]: !prev[loc] }));
  };

  const handleExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = [
      'Location / Tech Name',
      'Classification',
      'Allocation',
      'CLEANING (Hrs)',
      'TRAINING (Hrs)',
      'ROAD TEST (Hrs)',
      'OFFICE (Hrs)',
      'SS (NO DESC) (Hrs)',
      'Total Hours',
      'Total Dollars ($)'
    ];

    const rows: (string | number)[][] = [];

    tableHours.forEach((row: any) => {
      const dRow = tableDollars.find((d: any) => d.location === row.location);
      rows.push([
        row.location,
        '—',
        '—',
        row.cleaning?.toFixed(2) ?? '0.00',
        row.training?.toFixed(2) ?? '0.00',
        row.roadTest?.toFixed(2) ?? '0.00',
        row.office?.toFixed(2) ?? '0.00',
        row.ss?.toFixed(2) ?? '0.00',
        row.total?.toFixed(2) ?? '0.00',
        dRow?.total ? dRow.total.toFixed(2) : '0.00',
      ]);

      const techsForLoc = techDetails.filter((t: any) => t.location === row.location);
      techsForLoc.forEach((tech: any) => {
        rows.push([
          `   ${tech.id} - ${tech.name}`,
          tech.classification || '—',
          tech.allocation || '—',
          tech.hours?.cleaning?.toFixed(2) || '0.00',
          tech.hours?.training?.toFixed(2) || '0.00',
          tech.hours?.roadTest?.toFixed(2) || '0.00',
          tech.hours?.office?.toFixed(2) || '0.00',
          tech.hours?.ss?.toFixed(2) || '0.00',
          tech.hours?.total?.toFixed(2) || '0.00',
          tech.dollars?.total?.toFixed(2) || '0.00',
        ]);
      });
    });

    const filename = `Non_Prod_Analysis_${dealerId}_${selectedPeriod.replace(/\s+/g, '_')}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Non-Productive Analysis');
    }
    setExportOpen(false);
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Title & Filter matching screenshot */}
      <div className="report-header" style={{ marginBottom: '18px' }}>
        <h1 className="report-title">
          Non-Productive Analysis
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
          ⏳ Loading Non-Productive Analysis Data for {dealerName}...
        </div>
      )}

      {data && !loading && (
        <>
          {/* Executive KPI Summary strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '22px' }}>
            <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #3366cc' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Non-Prod Hours</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#1a365d', marginTop: '4px' }}>
                {totalHours.toFixed(2)} hrs
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Department Cost Impact</div>
            </div>

            <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #dc3912' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Non-Prod Dollars</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#dc3912', marginTop: '4px' }}>
                ${totalDollars.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Gross Wage Burden</div>
            </div>

            <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #ff9900' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Top Non-Prod Category</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#ff9900', marginTop: '4px' }}>
                {topCategory.name} ({topCategory.percentage})
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>{topCategory.formatted} hrs</div>
            </div>

            <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #109618' }}>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Avg Cost / Non-Prod Hr</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#109618', marginTop: '4px' }}>
                ${avgCostPerHr} / hr
              </div>
              <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Effective Hourly Burden</div>
            </div>
          </div>

          {/* Two 3D Pie Charts side by side matching screenshot */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '26px' }}>
            <div className="report-card" style={{ padding: '20px' }}>
              <PieChart3D
                title="Non Prod Hours"
                data={hoursPieData}
                width={480}
                height={300}
              />
            </div>

            <div className="report-card" style={{ padding: '20px' }}>
              <PieChart3D
                title="Non Prod Dollars"
                data={dollarsPieData}
                width={480}
                height={300}
              />
            </div>
          </div>

          {/* Table 1: Hours Breakdown matching screenshot */}
          <div className="table-wrapper" style={{ marginBottom: '24px', boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
            <table className="report-table">
              <thead>
                <tr>
                  <th style={{ width: '260px' }}>Location</th>
                  <th>Classification</th>
                  <th>Allocation</th>
                  <th style={{ textAlign: 'right' }}>CLEANING</th>
                  <th style={{ textAlign: 'right' }}>TRAINING</th>
                  <th style={{ textAlign: 'right' }}>ROAD TEST</th>
                  <th style={{ textAlign: 'right' }}>OFFICE</th>
                  <th style={{ textAlign: 'right' }}>SS (NO DESC)</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {tableHours.map((row: any) => {
                  const isExpanded = expandedHours[row.location];
                  const techsForLoc = techDetails.filter((t: any) => t.location === row.location);

                  return (
                    <React.Fragment key={row.location}>
                      <tr
                        style={{
                          backgroundColor: row.isTotal ? '#f7fafc' : '#ffffff',
                          fontWeight: row.isTotal ? 700 : 500,
                          cursor: !row.isTotal ? 'pointer' : 'default',
                        }}
                        onClick={() => !row.isTotal && toggleHoursGroup(row.location)}
                      >
                        <td style={{ fontWeight: row.isTotal ? 800 : 600 }}>
                          {!row.isTotal && (
                            <span style={{ marginRight: '6px', color: '#4a5568' }}>
                              {isExpanded ? '▼' : '►'}
                            </span>
                          )}
                          {row.location}
                        </td>
                        <td>—</td>
                        <td>—</td>
                        <td style={{ textAlign: 'right' }}>{row.cleaning?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>{row.training?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>{row.roadTest?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>{row.office?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>{row.ss?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{row.total?.toFixed(2)}</td>
                      </tr>

                      {/* Expanded Technicians under location */}
                      {isExpanded &&
                        techsForLoc.map((tech: any) => (
                          <tr key={tech.id} style={{ backgroundColor: '#f8fafc', fontSize: '11px' }}>
                            <td style={{ paddingLeft: '28px', color: '#2d3748' }}>
                              <span style={{ color: '#718096', marginRight: '6px' }}>{tech.id}</span>
                              {tech.name}
                            </td>
                            <td>{tech.classification}</td>
                            <td>{tech.allocation}</td>
                            <td style={{ textAlign: 'right' }}>{tech.hours?.cleaning?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>{tech.hours?.training?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>{tech.hours?.roadTest?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>{tech.hours?.office?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>{tech.hours?.ss?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>{tech.hours?.total?.toFixed(2) || '0.00'}</td>
                          </tr>
                        ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table 2: Dollars Breakdown matching screenshot */}
          <div className="table-wrapper" style={{ marginBottom: '24px', boxShadow: '0 2px 5px rgba(0,0,0,0.06)' }}>
            <table className="report-table">
              <thead>
                <tr>
                  <th style={{ width: '260px' }}>Location</th>
                  <th>Classification</th>
                  <th>Allocation</th>
                  <th style={{ textAlign: 'right' }}>CLEANING</th>
                  <th style={{ textAlign: 'right' }}>TRAINING</th>
                  <th style={{ textAlign: 'right' }}>ROAD TEST</th>
                  <th style={{ textAlign: 'right' }}>OFFICE</th>
                  <th style={{ textAlign: 'right' }}>SS (NO DESC)</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {tableDollars.map((row: any) => {
                  const isExpanded = expandedDollars[row.location];
                  const techsForLoc = techDetails.filter((t: any) => t.location === row.location);

                  return (
                    <React.Fragment key={row.location}>
                      <tr
                        style={{
                          backgroundColor: row.isTotal ? '#f7fafc' : '#ffffff',
                          fontWeight: row.isTotal ? 700 : 500,
                          cursor: !row.isTotal ? 'pointer' : 'default',
                        }}
                        onClick={() => !row.isTotal && toggleDollarsGroup(row.location)}
                      >
                        <td style={{ fontWeight: row.isTotal ? 800 : 600 }}>
                          {!row.isTotal && (
                            <span style={{ marginRight: '6px', color: '#4a5568' }}>
                              {isExpanded ? '▼' : '►'}
                            </span>
                          )}
                          {row.location}
                        </td>
                        <td>—</td>
                        <td>—</td>
                        <td style={{ textAlign: 'right' }}>${row.cleaning?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>${row.training?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>${row.roadTest?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>${row.office?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right' }}>${row.ss?.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>${row.total?.toFixed(2)}</td>
                      </tr>

                      {/* Expanded Technicians under location */}
                      {isExpanded &&
                        techsForLoc.map((tech: any) => (
                          <tr key={tech.id} style={{ backgroundColor: '#f8fafc', fontSize: '11px' }}>
                            <td style={{ paddingLeft: '28px', color: '#2d3748' }}>
                              <span style={{ color: '#718096', marginRight: '6px' }}>{tech.id}</span>
                              {tech.name}
                            </td>
                            <td>{tech.classification}</td>
                            <td>{tech.allocation}</td>
                            <td style={{ textAlign: 'right' }}>${tech.dollars?.cleaning?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>${tech.dollars?.training?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>${tech.dollars?.roadTest?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>${tech.dollars?.office?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right' }}>${tech.dollars?.ss?.toFixed(2) || '0.00'}</td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>${tech.dollars?.total?.toFixed(2) || '0.00'}</td>
                          </tr>
                        ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Action Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px', position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <button
                className="btn-primary"
                style={{ padding: '6px 16px', fontSize: '12px' }}
                onClick={() => setExportOpen(!exportOpen)}
              >
                Export Report ▾
              </button>
              {exportOpen && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    right: 0,
                    marginBottom: '6px',
                    backgroundColor: '#ffffff',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    borderRadius: '4px',
                    border: '1px solid #cbd5e0',
                    zIndex: 50,
                    minWidth: '150px',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    onClick={() => handleExport('csv')}
                    style={{
                      width: '100%',
                      padding: '8px 14px',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#2d3748',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#edf2f7')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    📥 Export to CSV
                  </button>
                  <button
                    onClick={() => handleExport('xls')}
                    style={{
                      width: '100%',
                      padding: '8px 14px',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#2d3748',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#edf2f7')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    📊 Export to XLS
                  </button>
                  <button
                    onClick={() => { window.print(); setExportOpen(false); }}
                    style={{
                      width: '100%',
                      padding: '8px 14px',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: '#2d3748',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#edf2f7')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    🖨 Print / PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
