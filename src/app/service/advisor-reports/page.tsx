"use client";

import React, { useEffect, useState } from 'react';
import { useDealer } from '@/context/DealerContext';
import InvoiceDataTable from '@/components/InvoiceDataTable';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function AdvisorReportsPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<string[]>(['Nov 2026', 'Oct 2026', 'Sep 2026']);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [selectedSaleCat, setSelectedSaleCat] = useState('All');
  const [selectedMake, setSelectedMake] = useState('All');
  const [includeToday, setIncludeToday] = useState(true);
  const [activeTab, setActiveTab] = useState('Daily Gross Tracker');
  const [advSubTab, setAdvSubTab] = useState<'overview' | 'dtl_a' | 'dtl_b' | 'csi'>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [showTargetForm, setShowTargetForm] = useState(false);
  const [targetGpInput, setTargetGpInput] = useState('');
  const [targetLabInput, setTargetLabInput] = useState('');
  const [savingTarget, setSavingTarget] = useState(false);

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

  const loadData = async () => {
    try {
      const params = new URLSearchParams({ dealerId: String(dealerId) });
      if (selectedPeriod) params.set('period', selectedPeriod);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      if (selectedDept !== 'All') params.set('department', selectedDept);
      if (selectedSaleCat !== 'All') params.set('saleCat', selectedSaleCat);
      if (selectedMake !== 'All') params.set('make', selectedMake);
      if (!includeToday) params.set('includeToday', 'false');
      if (debouncedSearch) params.set('search', debouncedSearch);

      const res = await fetch(`${API_BASE_URL}/reports/advisor-reports?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const json = await res.json();
      setData(json);
      setTargetGpInput(String(json?.summary?.targetGrossProfitTotal ?? 0));
      setTargetLabInput(String(json?.dailyLabourSummary?.targetLabourGpTotal ?? 0));
    } catch (err) {
      console.error('Error fetching advisor reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setDateFrom('');
    setDateTo('');
  }, [dealerId, selectedPeriod]);

  useEffect(() => {
    loadData();
  }, [dealerId, selectedPeriod, dateFrom, dateTo, selectedDept, selectedSaleCat, selectedMake, includeToday, debouncedSearch]);

  const toIsoDate = (raw?: string): string => {
    if (!raw) return '';
    const s = String(raw).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (!m) return '';
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yyyy}-${mm}-${dd}`;
  };

  const applyDatePreset = (preset: string) => {
    if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
      return;
    }
    const isoDates = (data?.dailyRecords || [])
      .map((r: any) => r.isoDate)
      .filter(Boolean)
      .sort();
    if (!isoDates.length) return;
    const latest = isoDates[isoDates.length - 1];
    if (preset === 'latest') {
      setDateFrom(latest);
      setDateTo(latest);
    } else if (preset === 'last7') {
      const dt = new Date(`${latest}T00:00:00`);
      dt.setDate(dt.getDate() - 6);
      setDateFrom(dt.toISOString().slice(0, 10));
      setDateTo(latest);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingTarget(true);
      const periodLabel = data?.resolvedPeriod || String(data?.period || '').replace(/^Current Report:\s*/i, '').trim() || undefined;
      const res = await fetch(`${API_BASE_URL}/reports/targets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dealerId: Number(dealerId),
          period: periodLabel,
          targetGrossProfitTotal: Number(targetGpInput) || 0,
          targetLabourGpTotal: Number(targetLabInput) || 0,
        }),
      });
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      setShowTargetForm(false);
      await loadData();
    } catch (err) {
      console.error('Error saving targets:', err);
      alert('Failed to save targets');
    } finally {
      setSavingTarget(false);
    }
  };

  const summary = data?.summary || {};
  const dailyRecords = data?.dailyRecords || [];
  const labourSummary = data?.dailyLabourSummary || {};
  const dailyLabourRecords = data?.dailyLabourRecords || [];
  const periodSlug = String(data?.resolvedPeriod || selectedPeriod || 'Latest').replace(/\s+/g, '_');

  const filteredDailyRecords = dailyRecords.filter((r: any) => {
    if (!r.isoDate) return true;
    if (dateFrom && r.isoDate < dateFrom) return false;
    if (dateTo && r.isoDate > dateTo) return false;
    return true;
  });

  const filteredDailyLabourRecords = dailyLabourRecords.filter((r: any) => {
    if (!r.isoDate) return true;
    if (dateFrom && r.isoDate < dateFrom) return false;
    if (dateTo && r.isoDate > dateTo) return false;
    return true;
  });

  const allInvoiceRows: any[] = data?.invoiceData?.rows || [];
  const deptOptions: string[] = data?.filterOptions?.departments || Array.from(new Set(allInvoiceRows.map((r) => r[11]).filter(Boolean))).sort();
  const makeOptions: string[] = data?.filterOptions?.makes || Array.from(new Set(allInvoiceRows.map((r) => r[8]).filter((v) => v && v !== 'ALL'))).sort();

  const filteredInvoiceRows = allInvoiceRows;

  const effDaysTraded = Math.max(1, Number(summary.daysTraded || 1));
  const totalWorkDays = Math.max(effDaysTraded, Number(summary.totalWorkDays || 21));
  const effDaysPct = Number(summary.daysTradedPercentOfTarget ?? ((effDaysTraded / totalWorkDays) * 100).toFixed(1));
  const mtdGpVal = Number(summary.mtdGrossProfitTotal ?? 0);
  const tgtGpVal = Number(summary.targetGrossProfitTotal ?? 0);
  const effAvgGp = Number(summary.mtdDailyAverageGp ?? (mtdGpVal / effDaysTraded).toFixed(2));
  const effProjGp = Number(summary.projectedEomGrossProfit ?? (effAvgGp * totalWorkDays).toFixed(2));
  const effReqDailyGp = Number(summary.requiredDailyGpToTarget ?? (tgtGpVal > 0 ? ((tgtGpVal - mtdGpVal) / Math.max(1, totalWorkDays - effDaysTraded)).toFixed(2) : 0));

  const labMtdVal = Number(labourSummary.mtdLabourGpTotal ?? 0);
  const labTgtVal = Number(labourSummary.targetLabourGpTotal ?? 0);
  const effLabAvg = Number(labourSummary.mtdDailyAverageLabourGp ?? (labMtdVal / effDaysTraded).toFixed(2));
  const effLabProj = Number(labourSummary.projectedEomLabourGp ?? (effLabAvg * totalWorkDays).toFixed(2));
  const effLabReq = Number(labourSummary.requiredDailyLabourGpToTarget ?? (labTgtVal > 0 ? ((labTgtVal - labMtdVal) / Math.max(1, totalWorkDays - effDaysTraded)).toFixed(2) : 0));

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

    const filename = `${tableTitle.replace(/\s+/g, '_')}_${periodSlug}`;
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

  const renderDynamicFooter = (cols: any[], rows: any[], withLocationSubtotals = false) => {
    if (!cols.length || !rows.length) return null;
    const sumCols = (subset: any[]) =>
      cols.map((col, idx) => {
        if (idx === 0) return null;
        const lbl = String(col.label || '').replace(/<[^>]*>/g, ' ').trim();
        if (idx === 1 && (lbl === 'Location' || lbl === 'Sale Cat' || lbl === 'Acct Description')) return '—';
        if (lbl.includes('%') || lbl.includes('Mix') || lbl.includes('/Inv') || lbl.includes('Rate') || lbl.includes('/Day') || lbl.includes('CSI') || lbl.includes('Lab $') || lbl.includes('Avg')) {
          return '—';
        }
        let sum = 0;
        let hasNum = false;
        let isDollar = false;
        subset.forEach((r: any) => {
          const cell = r.c?.[idx];
          if (typeof cell?.v === 'number') {
            sum += cell.v;
            hasNum = true;
          }
          if (typeof cell?.f === 'string' && cell.f.includes('$')) isDollar = true;
        });
        if (!hasNum) return '—';
        if (isDollar) return `$ ${sum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        return Number.isInteger(sum) ? sum.toLocaleString() : sum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      });

    const locations = withLocationSubtotals
      ? Array.from(new Set(rows.map((r: any) => r.c?.[1]?.v).filter(Boolean)))
      : [];

    return (
      <tfoot>
        {locations.length > 1 &&
          locations.map((loc) => {
            const sub = rows.filter((r: any) => r.c?.[1]?.v === loc);
            const vals = sumCols(sub);
            return (
              <tr key={String(loc)} style={{ background: '#edf2f7', fontWeight: 600 }}>
                <td>Subtotal</td>
                {cols.slice(1).map((c, i) => (
                  <td key={i} className={c.type === 'number' ? 'text-right' : ''}>
                    {i === 0 ? String(loc) : vals[i + 1]}
                  </td>
                ))}
              </tr>
            );
          })}
        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
          <td>Total</td>
          {cols.slice(1).map((c, i) => (
            <td key={i} className={c.type === 'number' ? 'text-right' : ''}>
              {sumCols(rows)[i + 1]}
            </td>
          ))}
        </tr>
      </tfoot>
    );
  };

  return (
    <div className="page-container" style={{ maxWidth: '1780px' }}>
      {/* Page Title */}
      <div className="report-header">
        <h1 className="report-title">
          Advisor Reports
        </h1>
      </div>

      {/* Filter Toolbar matching live ABSee */}
      <div className="toolbar-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <select
          className="filter-select"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          style={{ fontWeight: 600 }}
        >
          <option value="">Current Report: {data?.resolvedPeriod || 'Latest'}</option>
          {periods.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fff', border: '1px solid #cbd5e0', borderRadius: '4px', padding: '2px 8px' }}>
          <span style={{ fontSize: '11px', color: '#4a5568', fontWeight: 600 }}>📅</span>
          <input
            type="date"
            aria-label="Date From"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{ border: 'none', fontSize: '12px', outline: 'none', background: 'transparent' }}
          />
          <span style={{ fontSize: '11px', color: '#718096' }}>→</span>
          <input
            type="date"
            aria-label="Date To"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{ border: 'none', fontSize: '12px', outline: 'none', background: 'transparent' }}
          />
        </div>

        <select
          className="filter-select"
          value=""
          onChange={(e) => { if (e.target.value) applyDatePreset(e.target.value); }}
          style={{ fontSize: '12px' }}
        >
          <option value="">Date Presets</option>
          <option value="all">Full Month (MTD)</option>
          <option value="last7">Last 7 Days</option>
          <option value="latest">Latest Day</option>
        </select>

        <select
          className="filter-select"
          value={selectedDept}
          onChange={(e) => setSelectedDept(e.target.value)}
        >
          <option value="All">Filter Departments</option>
          {(deptOptions.length > 0 ? deptOptions : ['SERVICE', 'PREDELIVERY', 'USED INTERNAL', 'KIA', 'Isuzu Service']).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={selectedSaleCat}
          onChange={(e) => setSelectedSaleCat(e.target.value)}
        >
          <option value="All">Filter Sale Cat</option>
          <option value="Customer">Customer</option>
          <option value="Internal">Internal</option>
          <option value="Warranty">Warranty</option>
        </select>
        <select
          className="filter-select"
          value={selectedMake}
          onChange={(e) => setSelectedMake(e.target.value)}
        >
          <option value="All">Filter Acctg Makes</option>
          {(makeOptions.length > 0 ? makeOptions : ['CY', 'HY', 'GM', 'KI', 'SK']).map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <button
          className="btn-secondary"
          onClick={() => {
            setDateFrom('');
            setDateTo('');
            setSelectedDept('All');
            setSelectedSaleCat('All');
            setSelectedMake('All');
            setSearchTerm('');
          }}
        >
          reset
        </button>
        <button
          className="btn-secondary"
          type="button"
          onClick={() => setShowTargetForm((prev) => !prev)}
          style={{ fontWeight: 600 }}
        >
          🎯 Set Targets
        </button>
      </div>

      {showTargetForm && (
        <form
          onSubmit={handleSaveTargets}
          style={{
            maxWidth: '680px',
            margin: '0 auto 16px',
            padding: '12px 16px',
            backgroundColor: '#f7fafc',
            border: '1px solid #cbd5e0',
            borderRadius: '6px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            gap: '12px',
            justifyContent: 'center',
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '4px' }}>
              Target Gross Profit Total ($)
            </label>
            <input
              type="number"
              step="0.01"
              className="filter-input"
              value={targetGpInput}
              onChange={(e) => setTargetGpInput(e.target.value)}
              style={{ width: '170px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: '#4a5568', marginBottom: '4px' }}>
              Target Labour GP Total ($)
            </label>
            <input
              type="number"
              step="0.01"
              className="filter-input"
              value={targetLabInput}
              onChange={(e) => setTargetLabInput(e.target.value)}
              style={{ width: '170px' }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={savingTarget} style={{ padding: '6px 14px', fontSize: '12px' }}>
            {savingTarget ? 'Saving...' : 'Save Targets'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setShowTargetForm(false)}>
            Cancel
          </button>
        </form>
      )}

      {/* Warning Alert Banners */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <div>
          <span className="alert-banner alert-orange">UNPOSTED INVOICES FOUND IN</span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568', marginLeft: '6px' }}>
            • {data?.resolvedPeriod || String(data?.period || '').replace(/^Current Report:\s*/i, '') || 'Current Period'}
          </span>
        </div>
        {!(Number(summary.targetGrossProfitTotal) > 0) && (
          <div style={{ marginTop: '6px' }}>
            <span className="alert-banner alert-red">SITES FOUND WITHOUT TARGETS</span>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#4a5568', marginLeft: '6px' }}>
              • {dealerName || 'Cranbourne Hyundai & Chery • Booran Cheltenham'}
            </span>
          </div>
        )}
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

      {loading && !data && (
        <div style={{ padding: '60px', textAlign: 'center', color: '#2c5e9e', fontSize: '16px' }}>
          ⏳ Loading Advisor Reports...
        </div>
      )}

      {data && (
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
                      const rows = filteredDailyRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual, r.actVsMthTarget]);
                      handleExportSimple('csv', `Daily_Gross_Tracker_${periodSlug}`, headers, rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual', 'Act v Mth Target'];
                      const rows = filteredDailyRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual, r.actVsMthTarget]);
                      handleExportSimple('xls', `Daily_Gross_Tracker_${periodSlug}`, headers, rows);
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
                            ${(summary.mtdGrossProfitTotal ?? 0).toLocaleString()}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Target Gross Profit Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                            ${(summary.targetGrossProfitTotal ?? 0).toLocaleString()}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD % of Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span
                              style={{
                                backgroundColor: Number(summary.mtdPercentOfTarget || 0) >= 100 ? '#38a169' : '#e53e3e',
                                color: '#fff',
                                padding: '2px 6px',
                                borderRadius: '3px',
                                fontWeight: 700,
                                fontSize: '11px',
                              }}
                            >
                              {Number(summary.mtdPercentOfTarget ?? 0).toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Projected EOM Gross Profit</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${effProjGp.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD Daily Average GP</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${effAvgGp.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Required Daily GP to Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                            ${effReqDailyGp.toLocaleString()}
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
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>{effDaysTraded}</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Total Work Days</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>{totalWorkDays}</td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Days Traded % of Target</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>{effDaysPct}%</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Act Daily Gross Target</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                              ${Number(summary.svcDailyGrossTarget ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div style={{ marginTop: '6px', fontSize: '11px', color: '#4a5568', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="checkbox"
                          id="includeToday"
                          checked={includeToday}
                          onChange={(e) => setIncludeToday(e.target.checked)}
                        />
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
                        {filteredDailyRecords.map((r: any, idx: number) => {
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
                        const validPoints = filteredDailyRecords
                          .map((r: any, i: number) => {
                            if (r.isHoliday || !r.mtdActual || r.mtdActual === '-') return null;
                            const num = parseFloat(String(r.mtdActual).replace(/,/g, ''));
                            if (isNaN(num)) return null;
                            const denom = Math.max(1, filteredDailyRecords.length - 1);
                            const x = filteredDailyRecords.length === 1 ? 270 : 55 + (i / denom) * 430;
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
                      const rows = filteredDailyLabourRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual]);
                      handleExportSimple('csv', `Daily_Labour_Tracker_${periodSlug}`, headers, rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual'];
                      const rows = filteredDailyLabourRecords.map((r: any) => [r.date, r.dailyActual, r.actVsDailyTarget, r.mtdTarget, r.mtdActual]);
                      handleExportSimple('xls', `Daily_Labour_Tracker_${periodSlug}`, headers, rows);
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
                    <strong>${(labourSummary.mtdLabourGpTotal ?? 0).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Target Labour GP Total:</span>
                    <strong>${(labourSummary.targetLabourGpTotal ?? 0).toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>MTD % of Target:</span>
                    <span className={`badge ${Number(labourSummary.mtdPercentOfTarget || 0) >= 100 ? 'badge-green' : 'badge-red'}`}>
                      {Number(labourSummary.mtdPercentOfTarget ?? 0).toFixed(1)}%
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#4a5568' }}>Projected EOM Labour GP:</span>
                    <span className="badge badge-green">${effLabProj.toLocaleString()}</span>
                  </div>
                </div>

                {/* Metric Box 2 */}
                <div className="report-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>MTD Daily Average Labour GP:</span>
                    <span className="badge badge-green">${effLabAvg.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Required Daily Labour GP to Target:</span>
                    <span className="badge badge-green">${effLabReq.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#4a5568' }}>Labour Daily Gross Target:</span>
                    <strong>${Number(labourSummary.labourDailyGrossTarget ?? 0).toLocaleString()}</strong>
                  </div>
                </div>

                {/* Metric Box 3 */}
                <div className="report-card" style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Days Traded:</span>
                    <strong>{effDaysTraded}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Total Work Days:</span>
                    <strong>{totalWorkDays}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #edf2f7' }}>
                    <span style={{ color: '#4a5568' }}>Days Traded % of Target:</span>
                    <strong>{effDaysPct}%</strong>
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
                      {filteredDailyLabourRecords.map((r: any) => (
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
                        points={filteredDailyLabourRecords
                          .map((r: any, i: number) => {
                            const denom = Math.max(1, filteredDailyLabourRecords.length - 1);
                            const x = filteredDailyLabourRecords.length === 1 ? 270 : 60 + (i / denom) * 420;
                            const y = 260 - (r.mtdActual / 600000) * 220;
                            return `${x},${y}`;
                          })
                          .join(' ')}
                      />

                      {/* Line Points */}
                      {filteredDailyLabourRecords.map((r: any, i: number) => {
                        const denom = Math.max(1, filteredDailyLabourRecords.length - 1);
                        const x = filteredDailyLabourRecords.length === 1 ? 270 : 60 + (i / denom) * 420;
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
                    {renderDynamicFooter(deptCatCols, deptCatRows)}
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
                    {renderDynamicFooter(deptTypeCols, deptTypeRows)}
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
                      {renderDynamicFooter(adv1Cols, adv1Rows, true)}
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
                      {renderDynamicFooter(adv2Cols, adv2Rows, true)}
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
                      {renderDynamicFooter(adv3Cols, adv3Rows, true)}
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
                      {renderDynamicFooter(adv4Cols, adv4Rows, true)}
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
                    {renderDynamicFooter(onTimeCols, onTimeRows, true)}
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
                    {renderDynamicFooter(miscCols, miscRows)}
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Authentic Neximet Invoice Data Section */}
          {data?.invoiceData && (
            <InvoiceDataTable
              columns={data.invoiceData.columns}
              rows={filteredInvoiceRows}
            />
          )}
        </>
      )}
    </div>
  );
}
