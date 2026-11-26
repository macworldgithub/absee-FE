"use client";

import React, { useEffect, useState } from 'react';
import { useDealer } from '@/context/DealerContext';
import OpenRoDataTable from '@/components/OpenRoDataTable';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function OpenRoPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [selectedMake, setSelectedMake] = useState('Filter Makes');
  const [selectedDept, setSelectedDept] = useState('Filter Departments');
  const [selectedCat, setSelectedCat] = useState('Filter Categories');
  const [colFilters, setColFilters] = useState({
    dealer: '',
    department: '',
    category: '',
    ageCat: '',
    advisor: '',
    partBo: '',
    make: '',
    search: '',
  });
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(colFilters.search.trim()), 250);
    return () => clearTimeout(t);
  }, [colFilters.search]);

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
        const effMake = colFilters.make || (selectedMake !== 'Filter Makes' ? selectedMake : '');
        const effDept = colFilters.department || (selectedDept !== 'Filter Departments' ? selectedDept : '');
        const effCat = colFilters.category || (selectedCat !== 'Filter Categories' ? selectedCat : '');
        if (effMake) params.set('make', effMake);
        if (effDept) params.set('department', effDept);
        if (effCat) params.set('category', effCat);
        if (colFilters.dealer) params.set('dealer', colFilters.dealer);
        if (colFilters.ageCat) params.set('ageCat', colFilters.ageCat);
        if (colFilters.advisor) params.set('advisor', colFilters.advisor);
        if (colFilters.partBo) params.set('partBo', colFilters.partBo);
        if (debouncedSearch) params.set('search', debouncedSearch);

        const res = await fetch(`${API_BASE_URL}/reports/open-ro?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching open ro data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [
    dealerId,
    selectedPeriod,
    selectedMake,
    selectedDept,
    selectedCat,
    colFilters.dealer,
    colFilters.department,
    colFilters.category,
    colFilters.ageCat,
    colFilters.advisor,
    colFilters.partBo,
    colFilters.make,
    debouncedSearch,
  ]);

  const roCount = data?.roCountByAge || { rows: [], totals: {}, percentages: {} };
  const roRevenue = data?.roRevenueByAge || { rows: [], totals: {} };
  const roWipHours = data?.roWipHoursByAge || { rows: [], totals: {} };
  const roCosts = data?.roCostsByAgeAndSalesCategory || { rows: [], totals: {}, grandTotals: {} };

  const handleExport = (type: 'csv' | 'xls') => {
    if (!data) return;
    const headers = ['Location / Advisor', 'Throughput Days', 'CURRENT', '31-60', '61-90', '91-120', '>120', 'Total'];
    const rows: (string | number)[][] = [];

    roCount.rows.forEach((r: any) => {
      rows.push([r.location, r.throughputDays.toString(), r.current.toString(), r.age31_60.toString(), r.age61_90.toString(), r.age91_120.toString(), r.over120.toString(), r.total.toString()]);
    });

    const filename = 'Open_RO_Report_Oct_2026';
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Open RO Report');
    }
    setExportOpen(false);
  };

  return (
    <div className="page-container" style={{ maxWidth: '1780px' }}>
      {/* Title matching screenshot */}
      <div className="report-header" style={{ marginBottom: '14px' }}>
        <h1 className="report-title">
          Open RO Report
        </h1>

        {/* Filter Bar matching screenshot */}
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
            value={selectedDept} 
            onChange={(e) => setSelectedDept(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px' }}
          >
            <option>Filter Departments</option>
            {(data?.filterOptions?.departments || ['SERVICE']).map((d: string) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>

          <select 
            className="filter-select" 
            value={selectedCat} 
            onChange={(e) => setSelectedCat(e.target.value)}
            style={{ padding: '4px 12px', fontSize: '12px' }}
          >
            <option>Filter Categories</option>
            {(data?.filterOptions?.categories || ['In Progress', 'Internal', 'Warranty']).map((c: string) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <span 
            onClick={() => {
              setSelectedMake('Filter Makes');
              setSelectedDept('Filter Departments');
              setSelectedCat('Filter Categories');
              setColFilters({ dealer: '', department: '', category: '', ageCat: '', advisor: '', partBo: '', make: '', search: '' });
            }}
            style={{ color: '#2c5e9e', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </span>
        </div>
      </div>

      {loading && !data && (
        <div style={{ padding: '80px', textAlign: 'center', color: '#2c5e9e', fontSize: '15px' }}>
          ⏳ Loading Open RO Report Data...
        </div>
      )}

      {data && (
        <>
          {/* Executive KPI Summary Cards */}
          {(() => {
            const totRos = roCount.totals?.total || 0;
            const curRos = roCount.totals?.current || 0;
            const curPct = totRos > 0 ? ((curRos / totRos) * 100).toFixed(1) : '0.0';
            const totRev = roRevenue.totals?.total || 0;
            const curRev = roRevenue.totals?.current || 0;
            const totHrs = roWipHours.totals?.total || 0;
            const curHrs = roWipHours.totals?.current || 0;
            const aged90Count = (roCount.totals?.age91_120 || 0) + (roCount.totals?.over120 || 0);
            const aged90Rev = (roRevenue.totals?.age91_120 || 0) + (roRevenue.totals?.over120 || 0);
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '22px' }}>
                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #2c5e9e' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total Open ROs</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#1a365d', marginTop: '4px' }}>
                    {totRos.toLocaleString()} ROs
                  </div>
                  <div style={{ fontSize: '11px', color: '#27ae60', marginTop: '2px', fontWeight: 600 }}>{curPct}% Current (&lt;30 days)</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #27ae60' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total RO WIP Revenue</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#27ae60', marginTop: '4px' }}>
                    ${totRev.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>${curRev.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Current Period</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #f39c12' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Total RO WIP Hours</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#f39c12', marginTop: '4px' }}>
                    {totHrs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} hrs
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>{curHrs.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Current Hours</div>
                </div>

                <div className="report-card" style={{ padding: '12px 18px', borderLeft: '4px solid #dc3912' }}>
                  <div style={{ fontSize: '11px', textTransform: 'uppercase', color: '#718096', fontWeight: 700 }}>Aged Over 90 Days</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#dc3912', marginTop: '4px' }}>
                    {aged90Count} ROs (${aged90Rev.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                  </div>
                  <div style={{ fontSize: '11px', color: '#718096', marginTop: '2px' }}>Requires Expediting</div>
                </div>
              </div>
            );
          })()}

          {/* Section 1: RO Count by Age */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
              RO Count by Age
            </h3>
            <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)', maxWidth: '960px' }}>
              <table className="report-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>RO Advisor Name/ Location</th>
                    <th className="text-right">Throughput Days</th>
                    <th className="text-right">CURRENT</th>
                    <th className="text-right">31-60</th>
                    <th className="text-right">61-90</th>
                    <th className="text-right">91-120</th>
                    <th className="text-right">&gt;120</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {roCount.rows.map((r: any) => (
                    <tr key={r.location} className="group-row">
                      <td style={{ fontWeight: 600 }}>
                        <span className="expand-btn">+</span>
                        {r.location}
                      </td>
                      <td className="text-right">{r.throughputDays.toFixed(1)}</td>
                      <td className="text-right">{r.current}</td>
                      <td className="text-right">{r.age31_60}</td>
                      <td className="text-right">{r.age61_90}</td>
                      <td className="text-right">{r.age91_120}</td>
                      <td className="text-right">{r.over120}</td>
                      <td className="text-right" style={{ fontWeight: 700 }}>{r.total}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td><strong>Total</strong></td>
                    <td className="text-right">—</td>
                    <td className="text-right">{roCount.totals.current}</td>
                    <td className="text-right">{roCount.totals.age31_60}</td>
                    <td className="text-right">{roCount.totals.age61_90}</td>
                    <td className="text-right">{roCount.totals.age91_120}</td>
                    <td className="text-right">{roCount.totals.over120}</td>
                    <td className="text-right"><strong>{roCount.totals.total}</strong></td>
                  </tr>
                  <tr style={{ background: '#f7fafc', fontWeight: 600, color: '#4a5568' }}>
                    <td colSpan={2} className="text-right">%</td>
                    <td className="text-right">{roCount.percentages.current}</td>
                    <td className="text-right">{roCount.percentages.age31_60}</td>
                    <td className="text-right">{roCount.percentages.age61_90}</td>
                    <td className="text-right">{roCount.percentages.age91_120}</td>
                    <td className="text-right">{roCount.percentages.over120}</td>
                    <td className="text-right">{roCount.percentages.total}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 2: RO Revenue by Age */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
              RO Revenue by Age
            </h3>
            <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)', maxWidth: '960px' }}>
              <table className="report-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Location</th>
                    <th className="text-right">CURRENT</th>
                    <th className="text-right">31-60</th>
                    <th className="text-right">61-90</th>
                    <th className="text-right">91-120</th>
                    <th className="text-right">&gt;120</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {roRevenue.rows.map((r: any) => (
                    <tr key={r.location} className="group-row">
                      <td style={{ fontWeight: 600 }}>
                        <span className="expand-btn">+</span>
                        {r.location}
                      </td>
                      <td className="text-right">$ {r.current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age31_60.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age61_90.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age91_120.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.over120.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ fontWeight: 700 }}>$ {r.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td><strong>Total</strong></td>
                    <td className="text-right">$ {roRevenue.totals.current?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roRevenue.totals.age31_60?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roRevenue.totals.age61_90?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roRevenue.totals.age91_120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roRevenue.totals.over120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right"><strong>$ {roRevenue.totals.total?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: RO WIP Hours by Age */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
              RO WIP Hours by Age
            </h3>
            <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)', maxWidth: '960px' }}>
              <table className="report-table" style={{ fontSize: '11.5px' }}>
                <thead>
                  <tr>
                    <th>Sales Category</th>
                    <th>Location</th>
                    <th className="text-right">CURRENT</th>
                    <th className="text-right">31-60</th>
                    <th className="text-right">61-90</th>
                    <th className="text-right">91-120</th>
                    <th className="text-right">&gt;120</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {roWipHours.rows.map((r: any) => (
                    <tr key={r.location} className="group-row">
                      <td>—</td>
                      <td style={{ fontWeight: 600 }}>
                        <span className="expand-btn">+</span>
                        {r.location}
                      </td>
                      <td className="text-right">{r.current.toFixed(2)}</td>
                      <td className="text-right">{r.age31_60.toFixed(2)}</td>
                      <td className="text-right">{r.age61_90.toFixed(2)}</td>
                      <td className="text-right">{r.age91_120.toFixed(2)}</td>
                      <td className="text-right">{r.over120.toFixed(2)}</td>
                      <td className="text-right" style={{ fontWeight: 700 }}>{r.total.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td colSpan={2}><strong>Total</strong></td>
                    <td className="text-right">{roWipHours.totals.current?.toFixed(2)}</td>
                    <td className="text-right">{roWipHours.totals.age31_60?.toFixed(2)}</td>
                    <td className="text-right">{roWipHours.totals.age61_90?.toFixed(2)}</td>
                    <td className="text-right">{roWipHours.totals.age91_120?.toFixed(2)}</td>
                    <td className="text-right">{roWipHours.totals.over120?.toFixed(2)}</td>
                    <td className="text-right"><strong>{roWipHours.totals.total?.toFixed(2)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: RO Costs by Age & Sales Category matching screenshot exactly */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
              RO Costs by Age &amp; Sales Category
            </h3>
            <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)', overflowX: 'auto' }}>
              <table className="report-table" style={{ fontSize: '11px' }}>
                <thead>
                  <tr style={{ background: '#e2e8f0', textAlign: 'center' }}>
                    <th rowSpan={2} style={{ width: '220px' }}>Location</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>CURRENT</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>31-60</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>61-90</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>91-120</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>&gt;120</th>
                    <th colSpan={4} style={{ textAlign: 'center' }}>Total</th>
                  </tr>
                  <tr>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right">I</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {roCosts.rows.map((r: any) => (
                    <tr key={r.location} className="group-row">
                      <td style={{ fontWeight: 600 }}>
                        <span className="expand-btn">+</span>
                        {r.location}
                      </td>
                      {/* CURRENT */}
                      <td className="text-right">$ {r.current.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.current.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.current.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      {/* 31-60 */}
                      <td className="text-right">$ {r.age31_60.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age31_60.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age31_60.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      {/* 61-90 */}
                      <td className="text-right">$ {r.age61_90.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age61_90.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age61_90.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      {/* 91-120 */}
                      <td className="text-right">$ {r.age91_120.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age91_120.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age91_120.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      {/* >120 */}
                      <td className="text-right">$ {r.over120.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.over120.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.over120.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      {/* Total */}
                      <td className="text-right">$ {r.total.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.total.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.total.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ fontWeight: 700 }}>$ {r.total.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                  {/* Totals Row */}
                  <tr className="total-row">
                    <td><strong>Total</strong></td>
                    <td className="text-right">$ {roCosts.totals.current?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.current?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.current?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age31_60?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age31_60?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age31_60?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age61_90?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age61_90?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age61_90?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age91_120?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age91_120?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age91_120?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.over120?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.over120?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.over120?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right"><strong>$ {roCosts.totals.total?.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                  </tr>
                  {/* Grand Total Row matching screenshot */}
                  <tr style={{ background: '#dbeafe', fontWeight: 700 }}>
                    <td>Grand Total</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.current?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age31_60?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age61_90?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age91_120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.over120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={4} className="text-right"><strong>$ {roCosts.totals.total?.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 5: RO Costs by Age & Sales Category & Line Item */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#1a365d', marginBottom: '8px' }}>
              RO Costs by Age &amp; Sales Category &amp; Line Item
            </h3>
            <div className="table-wrapper" style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.05)', overflowX: 'auto' }}>
              <table className="report-table" style={{ fontSize: '11px' }}>
                <thead>
                  <tr style={{ background: '#e2e8f0', textAlign: 'center' }}>
                    <th rowSpan={2} style={{ width: '220px' }}>Location</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>CURRENT</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>31-60</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>61-90</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>91-120</th>
                    <th colSpan={3} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>&gt;120</th>
                    <th colSpan={4} style={{ textAlign: 'center', borderRight: '1px solid #cbd5e0' }}>Total</th>
                    <th rowSpan={2} className="text-right">% of Closed</th>
                  </tr>
                  <tr>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>I</th>
                    <th className="text-right">C</th>
                    <th className="text-right">W</th>
                    <th className="text-right">I</th>
                    <th className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {roCosts.rows.map((r: any) => (
                    <tr key={r.location} className="group-row">
                      <td style={{ fontWeight: 600 }}>
                        <span className="expand-btn">+</span>
                        {r.location}
                      </td>
                      <td className="text-right">$ {r.current.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.current.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.current.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age31_60.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age31_60.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age31_60.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age61_90.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age61_90.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age61_90.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age91_120.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.age91_120.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.age91_120.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.over120.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.over120.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {r.over120.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.total.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.total.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">$ {r.total.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ fontWeight: 700, borderRight: '1px solid #cbd5e0' }}>$ {r.total.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                      <td className="text-right" style={{ fontWeight: 600 }}>{r.pctClosed}</td>
                    </tr>
                  ))}
                  <tr className="total-row">
                    <td><strong>Total</strong></td>
                    <td className="text-right">$ {roCosts.totals.current?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.current?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.current?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age31_60?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age31_60?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age31_60?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age61_90?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age61_90?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age61_90?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age91_120?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.age91_120?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.age91_120?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.over120?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.over120?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.totals.over120?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.c.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.w.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right">$ {roCosts.totals.total?.i.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}><strong>$ {roCosts.totals.total?.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                    <td className="text-right" style={{ fontWeight: 700, color: '#27ae60' }}>{roCosts.totals.pctClosed}</td>
                  </tr>
                  <tr style={{ background: '#dbeafe', fontWeight: 700 }}>
                    <td>Grand Total</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.current?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age31_60?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age61_90?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.age91_120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={3} className="text-center" style={{ borderRight: '1px solid #cbd5e0' }}>$ {roCosts.grandTotals.over120?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td colSpan={4} className="text-right" style={{ borderRight: '1px solid #cbd5e0' }}><strong>$ {roCosts.totals.total?.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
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

          {/* Granular Open RO Data Table */}
          <OpenRoDataTable
            data={data?.dataTable || []}
            filterOptions={data?.filterOptions}
            filters={colFilters}
            onFiltersChange={setColFilters}
          />
        </>
      )}
    </div>
  );
}
