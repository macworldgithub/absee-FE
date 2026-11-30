"use client";

import React, { useEffect, useState, useRef } from 'react';
import { useDealer } from '@/context/DealerContext';
import InvoiceDataTable from '@/components/InvoiceDataTable';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

function TrackerLineChart({
  records,
  valueType,
  color = '#3366cc',
  title,
  finalLabel,
  finalValue,
}: {
  records: any[];
  valueType: 'string' | 'number';
  color?: string;
  title: string;
  finalLabel: string;
  finalValue: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(560);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setWidth(Math.max(260, Math.floor(el.clientWidth)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const w = Math.floor(e.contentRect.width);
        if (w > 0) setWidth(Math.max(260, w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [records.length]);

  const parseVal = (v: any) => {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    const n = parseFloat(String(v ?? '').replace(/[$,\s]/g, ''));
    return Number.isFinite(n) ? n : 0;
  };

  const pts = records
    .filter((r) => !r.isHoliday && r.mtdActual !== '-' && r.mtdActual !== undefined && r.mtdActual !== '')
    .map((r) => ({
      date: String(r.date || ''),
      actual: valueType === 'number' ? Number(r.mtdActual || 0) : parseVal(r.mtdActual),
      target: valueType === 'number' ? Number(r.mtdTarget || 0) : parseVal(r.mtdTarget),
    }));

  const maxVal = Math.max(50000, ...pts.flatMap((p) => [p.actual, p.target]));
  const yMax = Math.max(50000, Math.ceil((maxVal * 1.1) / 50000) * 50000);
  const hasTarget = pts.some((p) => p.target > 0);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(yMax * f));

  const margin = { top: 24, right: 20, bottom: 56, left: 58 };
  const height = 340;
  const plotW = Math.max(200, width - margin.left - margin.right);
  const plotH = height - margin.top - margin.bottom;

  const getX = (i: number) => (pts.length <= 1 ? margin.left + plotW / 2 : margin.left + (i / (pts.length - 1)) * plotW);
  const getY = (val: number) => margin.top + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;
  const labelStride = Math.max(1, Math.ceil(pts.length / 7));

  return (
    <div ref={containerRef} className="report-card" style={{ padding: '16px', overflowX: 'auto' }}>
      <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#2c5e9e', marginBottom: '8px', textAlign: 'center' }}>
        {title}
      </h3>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', fontSize: '11.5px', fontWeight: 600, marginBottom: '6px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color }}>
          <span style={{ width: '16px', height: '3px', background: color, display: 'inline-block' }} />
          Sales GP
        </span>
        {hasTarget && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#dc3912' }}>
            <span style={{ width: '16px', borderTop: '2px dashed #dc3912', display: 'inline-block' }} />
            Target GP
          </span>
        )}
      </div>
      {pts.length === 0 ? (
        <div style={{ padding: '60px 0', textAlign: 'center', color: '#718096', fontSize: '12px' }}>No daily trend points</div>
      ) : (
        <svg width={width} height={height} style={{ display: 'block' }} onMouseLeave={() => setHoveredIdx(null)}>
          {yTicks.map((t, i) => {
            const y = getY(t);
            return (
              <g key={i}>
                <line x1={margin.left} y1={y} x2={margin.left + plotW} y2={y} stroke={t === 0 ? '#cbd5e0' : '#edf2f7'} strokeWidth="1" />
                <text x={margin.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#718096">
                  ${(t / 1000).toFixed(0)}k
                </text>
              </g>
            );
          })}
          {hasTarget && (
            <polyline
              fill="none"
              stroke="#dc3912"
              strokeWidth="2"
              strokeDasharray="5,4"
              points={pts.map((p, i) => `${getX(i)},${getY(p.target)}`).join(' ')}
            />
          )}
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            points={pts.map((p, i) => `${getX(i)},${getY(p.actual)}`).join(' ')}
          />
          {hoveredIdx !== null && pts[hoveredIdx] && (
            <line
              x1={getX(hoveredIdx)}
              y1={margin.top}
              x2={getX(hoveredIdx)}
              y2={margin.top + plotH}
              stroke="#718096"
              strokeDasharray="3,3"
            />
          )}
          {pts.map((p, i) => {
            const x = getX(i);
            const y = getY(p.actual);
            const isH = hoveredIdx === i;
            const colW = pts.length <= 1 ? plotW : plotW / Math.max(1, pts.length - 1);
            return (
              <g key={i} onMouseEnter={() => setHoveredIdx(i)} style={{ cursor: 'pointer' }}>
                <rect x={x - colW / 2} y={margin.top} width={Math.max(8, colW)} height={plotH} fill="transparent" />
                <circle cx={x} cy={y} r={isH ? 5.5 : 3.5} fill={color} stroke="#ffffff" strokeWidth="1.5" />
                {(i % labelStride === 0 || i === pts.length - 1) && (
                  <text
                    x={x}
                    y={margin.top + plotH + 14}
                    transform={`rotate(-32, ${x}, ${margin.top + plotH + 14})`}
                    textAnchor="end"
                    fontSize="9.5"
                    fill="#4a5568"
                  >
                    {p.date.split(' ').slice(0, 2).join(' ')}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
      {hoveredIdx !== null && pts[hoveredIdx] && (
        <div style={{ textAlign: 'center', fontSize: '11.5px', color: '#1a365d', fontWeight: 600, marginTop: '4px' }}>
          {pts[hoveredIdx].date}: Sales GP $ {pts[hoveredIdx].actual.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          {hasTarget && ` | Target GP $ ${pts[hoveredIdx].target.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        </div>
      )}
      <div style={{ textAlign: 'center', fontSize: '11px', color: '#718096', marginTop: '6px' }}>
        {finalLabel}: <strong>${finalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </div>
    </div>
  );
}

function OnTimeBarChart({ rows }: { rows: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setWidth(Math.max(480, Math.floor(el.clientWidth)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const w = Math.floor(e.contentRect.width);
        if (w > 0) setWidth(Math.max(480, w));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [rows.length]);

  if (!rows || rows.length === 0) return null;

  const items = rows.map((r) => ({
    advisor: String(r.c?.[0]?.v || ''),
    pct: Number((Number(r.c?.[5]?.v || 0) * 100).toFixed(1)),
  }));

  const margin = { top: 26, right: 24, bottom: 112, left: 50 };
  const totalW = Math.max(width, items.length * 46 + margin.left + margin.right);
  const height = 350;
  const plotW = Math.max(200, totalW - margin.left - margin.right);
  const plotH = height - margin.top - margin.bottom;
  const stepX = plotW / items.length;
  const barW = Math.max(16, Math.min(34, stepX * 0.56));

  return (
    <div ref={containerRef} className="report-card" style={{ padding: '16px', marginTop: '18px', overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 600, marginBottom: '6px' }}>
        <span style={{ width: '14px', height: '14px', background: '#3366cc', display: 'inline-block', borderRadius: '2px' }} />
        <span>On Time %</span>
      </div>
      <svg width={totalW} height={height} style={{ display: 'block' }} onMouseLeave={() => setHoveredIdx(null)}>
        {[0, 20, 40, 60, 80, 100].map((v) => {
          const y = margin.top + plotH - (v / 100) * plotH;
          return (
            <g key={v}>
              <line x1={margin.left} y1={y} x2={margin.left + plotW} y2={y} stroke={v === 0 ? '#a0aec0' : '#edf2f7'} strokeWidth="1" />
              <text x={margin.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#718096">
                {v}%
              </text>
            </g>
          );
        })}
        {items.map((item, i) => {
          const cx = margin.left + (i + 0.5) * stepX;
          const barH = (Math.min(100, Math.max(0, item.pct)) / 100) * plotH;
          const y = margin.top + plotH - barH;
          const isH = hoveredIdx === i;
          return (
            <g key={`${item.advisor}-${i}`} onMouseEnter={() => setHoveredIdx(i)} style={{ cursor: 'pointer' }}>
              <rect x={margin.left + i * stepX} y={margin.top} width={stepX} height={plotH} fill="transparent" />
              <rect x={cx - barW / 2} y={y} width={barW} height={Math.max(1, barH)} fill={isH ? '#25528c' : '#3366cc'} rx="1" />
              <text x={cx} y={y - 5} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1a365d">
                {item.pct.toFixed(1)}
              </text>
              <text
                x={cx}
                y={margin.top + plotH + 14}
                transform={`rotate(-48, ${cx}, ${margin.top + plotH + 14})`}
                textAnchor="end"
                fontSize={isH ? '11' : '10'}
                fontWeight={isH ? '700' : '500'}
                fill={isH ? '#1a365d' : '#4a5568'}
              >
                {item.advisor}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function AdvisorReportsPage() {
  const { dealerId, dealerName, isGroup } = useDealer();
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
  const [advSubTab, setAdvSubTab] = useState<'all' | 'overview' | 'dtl_a' | 'dtl_b' | 'csi'>('all');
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

  const renderDynamicFooter = (cols: any[], rows: any[], withLocationSubtotals = false, hideIndices: number[] = []) => {
    if (!cols.length || !rows.length) return null;
    const normLabel = (c: any) => String(c?.label || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const labels = cols.map(normLabel);

    const sumCols = (subset: any[]) => {
      const rawSums = cols.map((_, idx) => {
        let s = 0;
        let has = false;
        let isDlr = false;
        subset.forEach((r: any) => {
          const cell = r.c?.[idx];
          if (typeof cell?.v === 'number') {
            s += cell.v;
            has = true;
          }
          if (typeof cell?.f === 'string' && cell.f.includes('$')) isDlr = true;
        });
        return { sum: s, hasNum: has, isDollar: isDlr };
      });
      const findSum = (namePart: string) => {
        const i = labels.findIndex((l) => l.toLowerCase() === namePart.toLowerCase());
        return i >= 0 ? rawSums[i].sum : 0;
      };

      const invs = findSum('Invs') || findSum('Unique RO Count');
      const roSales = findSum('RO Sales');
      const roGp = findSum('RO GP');
      const svcSales = findSum('Svc Sales');
      const svcGp = findSum('Svc GP');
      const labSale = findSum('Lab Sale');
      const labGp = findSum('Lab GP');
      const partSale = findSum('Part Sale');
      const partGp = findSum('Part GP');
      const polSale = findSum('POL Sale');
      const polGp = findSum('POL GP');
      const subSale = findSum('Sub Sale');
      const subGp = findSum('Sub GP');
      const hrsSold = findSum('Tot Hrs Sold');
      const hrsClocked = findSum('Tot Hrs Clocked');
      const rosOnTime = findSum('ROs on Time');
      const rosLate = findSum('ROs Late');

      return cols.map((_, idx) => {
        if (idx === 0) return null;
        const lbl = labels[idx];
        const low = lbl.toLowerCase();
        if (idx === 1 && (lbl === 'Location' || lbl === 'Sale Cat' || lbl === 'Acct Description')) return '—';
        if (low === 'sales mix') return '100.0%';
        if (low === 'ro gp%' && roSales > 0) return `${((roGp / roSales) * 100).toFixed(1)}%`;
        if (low === 'svc gp%' && svcSales > 0) return `${((svcGp / svcSales) * 100).toFixed(1)}%`;
        if (low === 'lab gp%' && labSale > 0) return `${((labGp / labSale) * 100).toFixed(2)} %`;
        if (low === 'part gp%' && partSale > 0) return `${((partGp / partSale) * 100).toFixed(2)} %`;
        if (low === 'pol gp%' && polSale > 0) return `${((polGp / polSale) * 100).toFixed(2)} %`;
        if (low === 'sub gp%' && subSale > 0) return `${((subGp / subSale) * 100).toFixed(2)} %`;
        if (low === 'ro sls/inv' && invs > 0) return `$ ${(roSales / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'ro gp/inv' && invs > 0) return `$ ${(roGp / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if ((low === 'svc sls/inv' || low === 'svc gp/inv') && invs > 0) {
          const val = low.includes('sls') ? svcSales / invs : svcGp / invs;
          return `$ ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
        if (low === 'lab sale/inv' && invs > 0) return `$ ${(labSale / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'lab gp/inv' && invs > 0) return `$ ${(labGp / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'part sale/inv' && invs > 0) return `$ ${(partSale / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'part gp/inv' && invs > 0) return `$ ${(partGp / invs).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'part $ /lab $' && labSale > 0) return `$ ${(partSale / labSale).toFixed(2)}`;
        if (low === 'hrs sold /inv' && invs > 0) return (hrsSold / invs).toFixed(2);
        if (low === 'hrs clock /inv' && invs > 0) return (hrsClocked / invs).toFixed(2);
        if (low === 'eff lab rate' && hrsSold > 0) return `$ ${(labSale / hrsSold).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'lab rcvy rate' && hrsClocked > 0) return `$ ${(labSale / hrsClocked).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (low === 'efficiency %' && hrsClocked > 0) return `${((hrsSold / hrsClocked) * 100).toFixed(2)} %`;
        if (low === 'on time %' && (rosOnTime + rosLate) > 0) return `${((rosOnTime / (rosOnTime + rosLate)) * 100).toFixed(1)} %`;
        if (low === 'late %' && (rosOnTime + rosLate) > 0) return `${((rosLate / (rosOnTime + rosLate)) * 100).toFixed(1)} %`;
        if (lbl.includes('%') || lbl.includes('Mix') || lbl.includes('/Inv') || lbl.includes('Rate') || lbl.includes('/Day') || lbl.includes('CSI') || lbl.includes('Lab $') || lbl.includes('Avg')) {
          return '—';
        }
        const { sum, hasNum, isDollar } = rawSums[idx];
        if (!hasNum) return '—';
        if (isDollar) return `$ ${sum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        return Number.isInteger(sum) ? sum.toLocaleString() : sum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      });
    };

    const locations = withLocationSubtotals
      ? Array.from(new Set(rows.map((r: any) => r.c?.[1]?.v).filter(Boolean)))
      : [];
    const totalVals = sumCols(rows);

    return (
      <tfoot>
        {locations.length > 1 &&
          locations.map((loc) => {
            const sub = rows.filter((r: any) => r.c?.[1]?.v === loc);
            const vals = sumCols(sub);
            return (
              <tr key={String(loc)} style={{ background: '#edf2f7', fontWeight: 600 }}>
                <td>Subtotal</td>
                {cols.map((c, idx) =>
                  idx === 0 || hideIndices.includes(idx) ? null : (
                    <td key={idx} className={c.type === 'number' ? 'text-right' : ''}>
                      {idx === 1 ? String(loc) : vals[idx]}
                    </td>
                  ),
                )}
              </tr>
            );
          })}
        <tr style={{ background: '#e2e8f0', fontWeight: 700, borderTop: '2px solid #cbd5e0' }}>
          <td>Total</td>
          {cols.map((c, idx) =>
            idx === 0 || hideIndices.includes(idx) ? null : (
              <td key={idx} className={c.type === 'number' ? 'text-right' : ''}>
                {totalVals[idx]}
              </td>
            ),
          )}
        </tr>
      </tfoot>
    );
  };

  return (
    <div className="page-container" style={{ maxWidth: '1600px', width: '100%' }}>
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
              <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
                {/* Left Column: Two side-by-side summary tables + Daily records table */}
                <div>
                  {/* Two side-by-side totals tables */}
                  <div className="responsive-grid-2-inner" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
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
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Other Income/Deductions</td>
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
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Svc Daily Gross Target</td>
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
                          const dailyVarNum = parseFloat(String(r.actVsDailyTarget || '0').replace(/,/g, '')) || 0;
                          const mthVarNum = parseFloat(String(r.actVsMthTarget || '0').replace(/,/g, '')) || 0;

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
                              <td className="text-right">$ {r.dailyActual}</td>
                              <td
                                className="text-right"
                                style={
                                  hasActVsDaily
                                    ? dailyVarNum < 0
                                      ? { backgroundColor: '#fde8e8', color: '#c53030', fontWeight: 600 }
                                      : { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }
                                    : {}
                                }
                              >
                                $ {r.actVsDailyTarget}
                              </td>
                              <td className="text-right">$ {r.mtdTarget || '0.00'}</td>
                              <td className="text-right" style={{ fontWeight: 700, color: '#1a365d' }}>
                                $ {r.mtdActual}
                              </td>
                              <td
                                className="text-right"
                                style={
                                  hasActVsMth
                                    ? mthVarNum < 0
                                      ? { backgroundColor: '#fde8e8', color: '#c53030', fontWeight: 600 }
                                      : { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }
                                    : {}
                                }
                              >
                                $ {r.actVsMthTarget}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Column: Trend Chart */}
                <TrackerLineChart
                  records={filteredDailyRecords}
                  valueType="string"
                  color="#3366cc"
                  title="Cumulative Gross Profit Trend (MTD)"
                  finalLabel="Final MTD Gross"
                  finalValue={mtdGpVal}
                />
              </div>
            </div>
          )}

          {/* TAB 2: Daily Labour Tracker (matching live ABSee layout) */}
          {activeTab === 'Daily Labour Tracker' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1a365d', margin: 0 }}>
                  Total Labour Gross Profit
                </h4>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual', 'Act v Mth Target'];
                      const rows = filteredDailyLabourRecords.map((r: any) => [
                        r.date,
                        r.dailyActual,
                        r.actVsDailyTarget,
                        r.mtdTarget,
                        r.mtdActual,
                        Number(r.mtdActual || 0) - Number(r.mtdTarget || 0),
                      ]);
                      handleExportSimple('csv', `Daily_Labour_Tracker_${periodSlug}`, headers, rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      const headers = ['Date', 'Daily Actual', 'Act v Daily Target', 'MTD Target', 'MTD Actual', 'Act v Mth Target'];
                      const rows = filteredDailyLabourRecords.map((r: any) => [
                        r.date,
                        r.dailyActual,
                        r.actVsDailyTarget,
                        r.mtdTarget,
                        r.mtdActual,
                        Number(r.mtdActual || 0) - Number(r.mtdTarget || 0),
                      ]);
                      handleExportSimple('xls', `Daily_Labour_Tracker_${periodSlug}`, headers, rows);
                    }}
                  >
                    📊 Download XLS
                  </button>
                </div>
              </div>

              <div className="responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', alignItems: 'start' }}>
                {/* Left Column: Side-by-side summary tables + 6-col daily table */}
                <div>
                  <div className="responsive-grid-2-inner" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', border: '1px solid #cbd5e0', backgroundColor: '#fff' }}>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD Labour GP Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 700 }}>
                            ${labMtdVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Target Labour GP Total</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                            ${labTgtVal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD % of Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span
                              style={{
                                backgroundColor: Number(labourSummary.mtdPercentOfTarget || 0) >= 100 ? '#38a169' : '#e53e3e',
                                color: '#fff',
                                padding: '2px 6px',
                                borderRadius: '3px',
                                fontWeight: 700,
                                fontSize: '11px',
                              }}
                            >
                              {Number(labourSummary.mtdPercentOfTarget ?? 0).toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Projected EOM Labour GP</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${effLabProj.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>MTD Daily Average Labour GP</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right' }}>
                            <span style={{ backgroundColor: '#38a169', color: '#fff', padding: '2px 6px', borderRadius: '3px', fontWeight: 700, fontSize: '11px' }}>
                              ${effLabAvg.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '5px 8px', color: '#4a5568' }}>Required Daily Labour GP to Target</td>
                          <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                            ${effLabReq.toLocaleString()}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    <div>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', border: '1px solid #cbd5e0', backgroundColor: '#fff' }}>
                        <tbody>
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
                            <td style={{ padding: '5px 8px', color: '#4a5568' }}>Labour Daily Gross Target</td>
                            <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>
                              ${Number(labourSummary.labourDailyGrossTarget ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <div style={{ marginTop: '6px', fontSize: '11px', color: '#4a5568', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="checkbox"
                          id="includeTodayLab"
                          checked={includeToday}
                          onChange={(e) => setIncludeToday(e.target.checked)}
                        />
                        <label htmlFor="includeTodayLab" style={{ cursor: 'pointer' }}>Include today in days traded</label>
                      </div>
                    </div>
                  </div>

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
                        {filteredDailyLabourRecords.map((r: any) => {
                          const dAct = Number(r.dailyActual || 0);
                          const dVar = Number(r.actVsDailyTarget || 0);
                          const mTgt = Number(r.mtdTarget || 0);
                          const mAct = Number(r.mtdActual || 0);
                          const mVar = r.actVsMthTarget !== undefined ? Number(r.actVsMthTarget || 0) : mAct - mTgt;
                          const fmt = (n: number) => `${n < 0 ? '-$' : '$ '}${Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                          return (
                            <tr key={r.date}>
                              <td style={{ fontWeight: 600 }}>{r.date}</td>
                              <td className="text-right">{fmt(dAct)}</td>
                              <td
                                className="text-right"
                                style={dVar < 0 ? { backgroundColor: '#fde8e8', color: '#c53030', fontWeight: 600 } : { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }}
                              >
                                {fmt(dVar)}
                              </td>
                              <td className="text-right">{fmt(mTgt)}</td>
                              <td className="text-right" style={{ fontWeight: 700, color: '#1a365d' }}>{fmt(mAct)}</td>
                              <td
                                className="text-right"
                                style={mVar < 0 ? { backgroundColor: '#fde8e8', color: '#c53030', fontWeight: 600 } : { backgroundColor: '#d4edda', color: '#155724', fontWeight: 600 }}
                              >
                                {fmt(mVar)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Right Column: Cumulative Labour Line Chart */}
                <TrackerLineChart
                  records={filteredDailyLabourRecords}
                  valueType="number"
                  color="#0d9488"
                  title="Cumulative Labour Gross Profit Trend (MTD)"
                  finalLabel="Final MTD Labour Gross"
                  finalValue={labMtdVal}
                />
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
                    { id: 'all', label: 'All Tables (ABSee)' },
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
                      if (advSubTab === 'dtl_a') handleExport('csv', 'Adv_Sales_Perf_Labour', adv2Cols, adv2Rows);
                      else if (advSubTab === 'dtl_b') handleExport('csv', 'Adv_Sales_Perf_Parts', adv3Cols, adv3Rows);
                      else if (advSubTab === 'csi') handleExport('csv', 'Adv_Sales_Perf_CSI', adv4Cols, adv4Rows);
                      else handleExport('csv', 'Adv_Sales_Perf_Overview', adv1Cols, adv1Rows);
                    }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      if (advSubTab === 'dtl_a') handleExport('xls', 'Adv_Sales_Perf_Labour', adv2Cols, adv2Rows);
                      else if (advSubTab === 'dtl_b') handleExport('xls', 'Adv_Sales_Perf_Parts', adv3Cols, adv3Rows);
                      else if (advSubTab === 'csi') handleExport('xls', 'Adv_Sales_Perf_CSI', adv4Cols, adv4Rows);
                      else handleExport('xls', 'Adv_Sales_Perf_Overview', adv1Cols, adv1Rows);
                    }}
                  >
                    📊 Download XLS
                  </button>
                </div>
              </div>

              {(() => {
                const hideLoc = !isGroup ? [1] : [];
                const renderAdvTable = (title: string, cols: any[], rows: any[]) => (
                  <div className="report-card" style={{ marginBottom: '18px' }}>
                    <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#2c5e9e', marginBottom: '10px' }}>{title}</h3>
                    <div className="table-wrapper">
                      <table className="report-table">
                        <thead>
                          <tr>
                            {cols.map((c: any, i: number) =>
                              hideLoc.includes(i) ? null : (
                                <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                              ),
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {rows
                            .filter((r: any) => (searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true))
                            .map((r: any, idx: number) => (
                              <tr key={idx}>
                                {r.c.map((cell: any, cIdx: number) =>
                                  hideLoc.includes(cIdx) ? null : (
                                    <td key={cIdx} className={cols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                      {cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')}
                                    </td>
                                  ),
                                )}
                              </tr>
                            ))}
                        </tbody>
                        {renderDynamicFooter(cols, rows, isGroup, hideLoc)}
                      </table>
                    </div>
                  </div>
                );

                return (
                  <>
                    {(advSubTab === 'all' || advSubTab === 'overview') &&
                      renderAdvTable('1. Overview (RO & Svc GP)', adv1Cols, adv1Rows)}
                    {(advSubTab === 'all' || advSubTab === 'dtl_a') &&
                      renderAdvTable('2. Labour Detail (Sold / Clocked / Eff)', adv2Cols, adv2Rows)}
                    {(advSubTab === 'all' || advSubTab === 'dtl_b') &&
                      renderAdvTable('3. Parts, POL, Sublet & Misc', adv3Cols, adv3Rows)}
                    {(advSubTab === 'all' || advSubTab === 'csi') &&
                      renderAdvTable('4. CSI & RO Volume', adv4Cols, adv4Rows)}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 5: On Time Perf */}
          {activeTab === 'On Time Perf' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d' }}>
                  Advisor On Time Performance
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

              {(() => {
                const hideLoc = !isGroup ? [1] : [];
                const visibleOnTime = onTimeRows.filter((r: any) =>
                  searchTerm ? (r.c[0]?.v || '').toLowerCase().includes(searchTerm.toLowerCase()) : true,
                );
                return (
                  <>
                    <div className="report-card">
                      <div className="table-wrapper">
                        <table className="report-table">
                          <thead>
                            <tr>
                              {onTimeCols.map((c: any, i: number) =>
                                hideLoc.includes(i) ? null : (
                                  <th key={i} className={c.type === 'number' ? 'text-right' : ''} dangerouslySetInnerHTML={{ __html: c.label }} />
                                ),
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {visibleOnTime.map((r: any, idx: number) => (
                              <tr key={idx}>
                                {r.c.map((cell: any, cIdx: number) =>
                                  hideLoc.includes(cIdx) ? null : (
                                    <td key={cIdx} className={onTimeCols[cIdx]?.type === 'number' ? 'text-right' : ''} style={{ fontWeight: cIdx <= 1 ? 600 : 400 }}>
                                      {cIdx === 5 ? (
                                        <span className={`badge ${parseFloat(cell?.f || '0') >= 70 ? 'badge-green' : parseFloat(cell?.f || '0') >= 50 ? 'badge-blue' : 'badge-red'}`}>
                                          {cell?.f || cell?.v}
                                        </span>
                                      ) : (
                                        cell?.f || (typeof cell?.v === 'number' ? cell.v.toLocaleString() : cell?.v ?? '')
                                      )}
                                    </td>
                                  ),
                                )}
                              </tr>
                            ))}
                          </tbody>
                          {renderDynamicFooter(onTimeCols, onTimeRows, isGroup, hideLoc)}
                        </table>
                      </div>
                    </div>
                    <OnTimeBarChart rows={visibleOnTime} />
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 6: Misc Sales Analysis */}
          {activeTab === 'Misc Sales Analysis' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h2 style={{ fontSize: '17px', fontWeight: 700, color: '#1a365d' }}>
                  Misc Sales Analysis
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
