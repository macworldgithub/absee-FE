"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function PartsInventoryAnalysisPage() {
  const { dealerId } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'make' | 'age' | 'source' | 'neverSold' | 'returns'>('make');
  const [ageCalc, setAgeCalc] = useState('Last Activity Date');
  const [selectedMake, setSelectedMake] = useState('All');
  const [selectedPeriod, setSelectedPeriod] = useState('All');
  const [incNegQoh, setIncNegQoh] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [downloadOpen, setDownloadOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    async function loadData() {
      try {
        const params = new URLSearchParams({ dealerId: String(dealerId), ageCalc });
        if (selectedMake !== 'All') params.set('make', selectedMake);
        if (selectedPeriod !== 'All') params.set('agePeriod', selectedPeriod);
        if (!incNegQoh) params.set('incNegQoh', 'false');
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/parts-inventory?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching inventory analysis:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedMake, selectedPeriod, incNegQoh, ageCalc, debouncedSearch]);

  // Dynamically extract available makes from backend filterOptions or loaded data
  const availableMakes = useMemo<string[]>(() => {
    if (data?.filterOptions?.makes?.length) return data.filterOptions.makes;
    const set = new Set<string>();
    (data?.summaryByMake || []).forEach((item: any) => { if (item.make) set.add(item.make); });
    (data?.summaryByAge || []).forEach((grp: any) => {
      (grp.makes || []).forEach((m: any) => { if (m.make) set.add(m.make); });
    });
    (data?.summaryBySource || []).forEach((s: any) => { if (s.make) set.add(s.make); });
    (data?.partsNeverSold || []).forEach((item: any) => { if (item.make) set.add(item.make); });
    (data?.rawInventory || []).forEach((r: any) => { if (r.make) set.add(r.make); });
    const list = Array.from(set);
    return list.length > 0 ? list.sort() : ['CHERY', 'HYUNDAI', 'NON GENUINE', 'TYRES'];
  }, [data]);

  // Dynamically extract available periods from backend filterOptions or loaded data
  const availablePeriods = useMemo<string[]>(() => {
    if (data?.filterOptions?.agePeriods?.length) return data.filterOptions.agePeriods;
    const set = new Set<string>();
    (data?.summaryByAge || []).forEach((grp: any) => { if (grp.period) set.add(grp.period); });
    (data?.summaryByMake || []).forEach((item: any) => {
      (item.periods || []).forEach((p: any) => { if (p.period) set.add(p.period); });
    });
    (data?.rawInventory || []).forEach((r: any) => { if (r.agePeriod) set.add(r.agePeriod); });
    const standardOrder = ['Current', '1-3 mths', '4-6 mths', '7-9 mths', '10-12 mths', '13-24 mths', '25+ mths'];
    const found = Array.from(set);
    if (found.length === 0) return standardOrder;
    return standardOrder.filter((s) => found.includes(s)).concat(found.filter((s) => !standardOrder.includes(s)));
  }, [data]);

  // Tab 1: Filtered Summary by Make
  const filteredSummaryByMake = useMemo(() => {
    const list = data?.summaryByMake || [];
    return list
      .filter((grp: any) => selectedMake === 'All' || grp.make === selectedMake)
      .map((grp: any) => {
        const periods = grp.periods.filter((row: any) => {
          if (selectedPeriod !== 'All' && row.period !== selectedPeriod) return false;
          if (!incNegQoh && (row.qoh < 0 || row.qohValue < 0)) return false;
          return true;
        });

        // Recalculate totals for this make group
        const totals = periods.reduce(
          (acc: any, r: any) => ({
            lines: acc.lines + r.lines,
            qoh: acc.qoh + r.qoh,
            qohValue: acc.qohValue + r.qohValue,
            qavl: acc.qavl + r.qavl,
            qavlValue: acc.qavlValue + r.qavlValue,
            qpr: acc.qpr + r.qpr,
            qprValue: acc.qprValue + r.qprValue,
            qps: acc.qps + r.qps,
            qpsValue: acc.qpsValue + r.qpsValue,
            qrobo: acc.qrobo + r.qrobo,
            qroboValue: acc.qroboValue + r.qroboValue,
            openRoQty: acc.openRoQty + r.openRoQty,
            openRoValue: acc.openRoValue + r.openRoValue,
          }),
          { lines: 0, qoh: 0, qohValue: 0, qavl: 0, qavlValue: 0, qpr: 0, qprValue: 0, qps: 0, qpsValue: 0, qrobo: 0, qroboValue: 0, openRoQty: 0, openRoValue: 0 }
        );

        return {
          ...grp,
          periods,
          totals: selectedPeriod === 'All' && incNegQoh ? grp.totals : totals,
        };
      })
      .filter((grp: any) => grp.periods.length > 0);
  }, [data?.summaryByMake, selectedMake, selectedPeriod, incNegQoh]);

  // Tab 2: Filtered Summary by Age Category
  const filteredSummaryByAge = useMemo(() => {
    const list = data?.summaryByAge || [];
    return list
      .filter((grp: any) => selectedPeriod === 'All' || grp.period === selectedPeriod)
      .map((grp: any) => {
        const makes = grp.makes.filter((m: any) => {
          if (selectedMake !== 'All' && m.make !== selectedMake) return false;
          if (!incNegQoh && (m.qoh < 0 || m.qohValue < 0)) return false;
          return true;
        });

        const totals = makes.reduce(
          (acc: any, r: any) => ({
            lines: acc.lines + r.lines,
            qoh: acc.qoh + r.qoh,
            qohValue: acc.qohValue + r.qohValue,
            qavl: acc.qavl + r.qavl,
            qavlValue: acc.qavlValue + r.qavlValue,
            qpr: acc.qpr + r.qpr,
            qprValue: acc.qprValue + r.qprValue,
            qps: acc.qps + r.qps,
            qpsValue: acc.qpsValue + r.qpsValue,
            qrobo: acc.qrobo + r.qrobo,
            qroboValue: acc.qroboValue + r.qroboValue,
            openRoQty: acc.openRoQty + r.openRoQty,
            openRoValue: acc.openRoValue + r.openRoValue,
          }),
          { lines: 0, qoh: 0, qohValue: 0, qavl: 0, qavlValue: 0, qpr: 0, qprValue: 0, qps: 0, qpsValue: 0, qrobo: 0, qroboValue: 0, openRoQty: 0, openRoValue: 0 }
        );

        return {
          ...grp,
          makes,
          totals: selectedMake === 'All' && incNegQoh ? grp.totals : totals,
        };
      })
      .filter((grp: any) => grp.makes.length > 0);
  }, [data?.summaryByAge, selectedMake, selectedPeriod, incNegQoh]);

  // Tab 3: Filtered Summary by Source
  const filteredSummaryBySource = useMemo(() => {
    const list = data?.summaryBySource || [];
    return list
      .filter((grp: any) => selectedMake === 'All' || grp.make === selectedMake)
      .map((grp: any) => {
        const sources = grp.sources.filter((row: any) => {
          if (!incNegQoh && (row.qoh < 0 || row.qohValue < 0)) return false;
          return true;
        });

        const totals = sources.reduce(
          (acc: any, r: any) => ({
            lines: acc.lines + r.lines,
            qoh: acc.qoh + r.qoh,
            qohValue: acc.qohValue + r.qohValue,
            qavl: acc.qavl + r.qavl,
            qavlValue: acc.qavlValue + r.qavlValue,
            qpr: acc.qpr + r.qpr,
            qprValue: acc.qprValue + r.qprValue,
            qps: acc.qps + r.qps,
            qpsValue: acc.qpsValue + r.qpsValue,
            qrobo: acc.qrobo + r.qrobo,
            qroboValue: acc.qroboValue + r.qroboValue,
            openRoQty: acc.openRoQty + r.openRoQty,
            openRoValue: acc.openRoValue + r.openRoValue,
          }),
          { lines: 0, qoh: 0, qohValue: 0, qavl: 0, qavlValue: 0, qpr: 0, qprValue: 0, qps: 0, qpsValue: 0, qrobo: 0, qroboValue: 0, openRoQty: 0, openRoValue: 0 }
        );

        return {
          ...grp,
          sources,
          totals: incNegQoh ? grp.totals : totals,
        };
      })
      .filter((grp: any) => grp.sources.length > 0);
  }, [data?.summaryBySource, selectedMake, incNegQoh]);

  // Tab 4: Filtered Parts Never Sold
  const filteredPartsNeverSold = useMemo(() => {
    const list = data?.partsNeverSold || [];
    return list
      .filter((grp: any) => selectedMake === 'All' || grp.make === selectedMake)
      .map((grp: any) => {
        const periods = grp.periods.filter((row: any) => {
          if (selectedPeriod !== 'All' && row.period !== selectedPeriod) return false;
          if (!incNegQoh && (row.qoh < 0 || row.qohValue < 0)) return false;
          return true;
        });

        const totals = periods.reduce(
          (acc: any, r: any) => ({
            lines: acc.lines + r.lines,
            qoh: acc.qoh + r.qoh,
            qohValue: acc.qohValue + r.qohValue,
            qavl: acc.qavl + r.qavl,
            qavlValue: acc.qavlValue + r.qavlValue,
            qpr: acc.qpr + r.qpr,
            qprValue: acc.qprValue + r.qprValue,
            qps: acc.qps + r.qps,
            qpsValue: acc.qpsValue + r.qpsValue,
            qrobo: acc.qrobo + r.qrobo,
            qroboValue: acc.qroboValue + r.qroboValue,
            openRoQty: acc.openRoQty + r.openRoQty,
            openRoValue: acc.openRoValue + r.openRoValue,
          }),
          { lines: 0, qoh: 0, qohValue: 0, qavl: 0, qavlValue: 0, qpr: 0, qprValue: 0, qps: 0, qpsValue: 0, qrobo: 0, qroboValue: 0, openRoQty: 0, openRoValue: 0 }
        );

        return {
          ...grp,
          periods,
          totals: selectedPeriod === 'All' && incNegQoh ? grp.totals : totals,
        };
      })
      .filter((grp: any) => grp.periods.length > 0);
  }, [data?.partsNeverSold, selectedMake, selectedPeriod, incNegQoh]);

  // Tab 5: Parts for Return
  const filteredPartsForReturn = useMemo(() => {
    const pfr = data?.partsForReturn || { rows: [], totals: { lines: 0, retPartsValue: 0, retPenaltyValue: 0 } };
    const filteredRows = (pfr.rows || []).filter((r: any) => {
      if (selectedMake !== 'All' && r.make !== selectedMake) return false;
      return true;
    });
    const totals = filteredRows.reduce(
      (acc: any, r: any) => ({
        lines: acc.lines + (r?.lines || 0),
        retPartsValue: acc.retPartsValue + (r?.retPartsValue || 0),
        retPenaltyValue: acc.retPenaltyValue + (r?.retPenaltyValue || 0),
      }),
      { lines: 0, retPartsValue: 0, retPenaltyValue: 0 }
    );
    return {
      rows: filteredRows,
      totals: selectedMake === 'All' ? pfr.totals : totals,
    };
  }, [data?.partsForReturn, selectedMake]);

  // Compute grand totals for active summary table
  const activeGrandTotal = useMemo(() => {
    let listToSum: any[] = [];
    if (activeTab === 'make') {
      listToSum = filteredSummaryByMake.map((g: any) => g.totals);
    } else if (activeTab === 'age') {
      listToSum = filteredSummaryByAge.map((g: any) => g.totals);
    } else if (activeTab === 'source') {
      listToSum = filteredSummaryBySource.map((g: any) => g.totals);
    } else if (activeTab === 'neverSold') {
      listToSum = filteredPartsNeverSold.map((g: any) => g.totals);
    }

    return listToSum.reduce(
      (acc: any, r: any) => ({
        lines: acc.lines + (r?.lines || 0),
        qoh: acc.qoh + (r?.qoh || 0),
        qohValue: acc.qohValue + (r?.qohValue || 0),
        qavl: acc.qavl + (r?.qavl || 0),
        qavlValue: acc.qavlValue + (r?.qavlValue || 0),
        qpr: acc.qpr + (r?.qpr || 0),
        qprValue: acc.qprValue + (r?.qprValue || 0),
        qps: acc.qps + (r?.qps || 0),
        qpsValue: acc.qpsValue + (r?.qpsValue || 0),
        qrobo: acc.qrobo + (r?.qrobo || 0),
        qroboValue: acc.qroboValue + (r?.qroboValue || 0),
        openRoQty: acc.openRoQty + (r?.openRoQty || 0),
        openRoValue: acc.openRoValue + (r?.openRoValue || 0),
      }),
      { lines: 0, qoh: 0, qohValue: 0, qavl: 0, qavlValue: 0, qpr: 0, qprValue: 0, qps: 0, qpsValue: 0, qrobo: 0, qroboValue: 0, openRoQty: 0, openRoValue: 0 }
    );
  }, [activeTab, filteredSummaryByMake, filteredSummaryByAge, filteredSummaryBySource, filteredPartsNeverSold]);

  // Detailed parts log filtering
  const rawInventory = data?.rawInventory || [];
  const filteredParts = useMemo(() => {
    return rawInventory.filter((p: any) => {
      if (selectedMake !== 'All' && p.make !== selectedMake) return false;
      if (selectedPeriod !== 'All' && p.agePeriod !== selectedPeriod) return false;
      if (!incNegQoh && p.qoh < 0) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          p.partNo?.toLowerCase().includes(q) ||
          p.partDesc?.toLowerCase().includes(q) ||
          p.bin1?.toLowerCase().includes(q) ||
          p.source?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [rawInventory, selectedMake, selectedPeriod, incNegQoh, searchQuery]);

  const totalPages = Math.ceil(filteredParts.length / pageSize) || 1;
  const pagedParts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredParts.slice(start, start + pageSize);
  }, [filteredParts, page, pageSize]);

  // Export CSV or XLS for active tab table
  const handleExportTable = (type: 'csv' | 'xls') => {
    let headers: string[] = [];
    let rowsData: (string | number)[][] = [];
    let title = 'Summary_by_Make';

    if (activeTab === 'make') {
      title = 'Summary_by_Make';
      headers = ['Period', 'Make', 'Lines', 'QOH', 'QOH Value ($)', 'QAVL', 'QAVL Value ($)', 'QPR', 'QPR Value ($)', 'QPS', 'QPS Value ($)', 'QROBO', 'QROBO Value ($)', 'Open RO Qty', 'Open RO Value ($)'];
      filteredSummaryByMake.forEach((grp: any) => {
        grp.periods.forEach((r: any) => {
          rowsData.push([r.period, grp.make, r.lines, r.qoh, r.qohValue.toFixed(2), r.qavl, r.qavlValue.toFixed(2), r.qpr, r.qprValue.toFixed(2), r.qps, r.qpsValue.toFixed(2), r.qrobo, r.qroboValue.toFixed(2), r.openRoQty, r.openRoValue.toFixed(2)]);
        });
        rowsData.push([`Total ${grp.make}`, '', grp.totals.lines, grp.totals.qoh, grp.totals.qohValue.toFixed(2), grp.totals.qavl, grp.totals.qavlValue.toFixed(2), grp.totals.qpr, grp.totals.qprValue.toFixed(2), grp.totals.qps, grp.totals.qpsValue.toFixed(2), grp.totals.qrobo, grp.totals.qroboValue.toFixed(2), grp.totals.openRoQty, grp.totals.openRoValue.toFixed(2)]);
      });
    } else if (activeTab === 'age') {
      title = 'Summary_by_Age';
      headers = ['Make', 'Period', 'Lines', 'QOH', 'QOH Value ($)', 'QAVL', 'QAVL Value ($)', 'QPR', 'QPR Value ($)', 'QPS', 'QPS Value ($)', 'QROBO', 'QROBO Value ($)', 'Open RO Qty', 'Open RO Value ($)'];
      filteredSummaryByAge.forEach((grp: any) => {
        grp.makes.forEach((r: any) => {
          rowsData.push([r.make, grp.period, r.lines, r.qoh, r.qohValue.toFixed(2), r.qavl, r.qavlValue.toFixed(2), r.qpr, r.qprValue.toFixed(2), r.qps, r.qpsValue.toFixed(2), r.qrobo, r.qroboValue.toFixed(2), r.openRoQty, r.openRoValue.toFixed(2)]);
        });
        rowsData.push([`Total ${grp.period}`, '', grp.totals.lines, grp.totals.qoh, grp.totals.qohValue.toFixed(2), grp.totals.qavl, grp.totals.qavlValue.toFixed(2), grp.totals.qpr, grp.totals.qprValue.toFixed(2), grp.totals.qps, grp.totals.qpsValue.toFixed(2), grp.totals.qrobo, grp.totals.qroboValue.toFixed(2), grp.totals.openRoQty, grp.totals.openRoValue.toFixed(2)]);
      });
    } else if (activeTab === 'source') {
      title = 'Summary_by_Source';
      headers = ['Source', 'Make', 'Lines', 'QOH', 'QOH Value ($)', 'QAVL', 'QAVL Value ($)', 'QPR', 'QPR Value ($)', 'QPS', 'QPS Value ($)', 'QROBO', 'QROBO Value ($)', 'Open RO Qty', 'Open RO Value ($)'];
      filteredSummaryBySource.forEach((grp: any) => {
        grp.sources.forEach((r: any) => {
          rowsData.push([r.source, grp.make, r.lines, r.qoh, r.qohValue.toFixed(2), r.qavl, r.qavlValue.toFixed(2), r.qpr, r.qprValue.toFixed(2), r.qps, r.qpsValue.toFixed(2), r.qrobo, r.qroboValue.toFixed(2), r.openRoQty, r.openRoValue.toFixed(2)]);
        });
        rowsData.push([`Total ${grp.make}`, '', grp.totals.lines, grp.totals.qoh, grp.totals.qohValue.toFixed(2), grp.totals.qavl, grp.totals.qavlValue.toFixed(2), grp.totals.qpr, grp.totals.qprValue.toFixed(2), grp.totals.qps, grp.totals.qpsValue.toFixed(2), grp.totals.qrobo, grp.totals.qroboValue.toFixed(2), grp.totals.openRoQty, grp.totals.openRoValue.toFixed(2)]);
      });
    } else if (activeTab === 'neverSold') {
      title = 'Parts_Never_Sold';
      headers = ['Period', 'Make', 'Lines', 'QOH', 'QOH Value ($)', 'QAVL', 'QAVL Value ($)', 'QPR', 'QPR Value ($)', 'QPS', 'QPS Value ($)', 'QROBO', 'QROBO Value ($)', 'Open RO Qty', 'Open RO Value ($)'];
      filteredPartsNeverSold.forEach((grp: any) => {
        grp.periods.forEach((r: any) => {
          rowsData.push([r.period, grp.make, r.lines, r.qoh, r.qohValue.toFixed(2), r.qavl, r.qavlValue.toFixed(2), r.qpr, r.qprValue.toFixed(2), r.qps, r.qpsValue.toFixed(2), r.qrobo, r.qroboValue.toFixed(2), r.openRoQty, r.openRoValue.toFixed(2)]);
        });
        rowsData.push([`Total ${grp.make}`, '', grp.totals.lines, grp.totals.qoh, grp.totals.qohValue.toFixed(2), grp.totals.qavl, grp.totals.qavlValue.toFixed(2), grp.totals.qpr, grp.totals.qprValue.toFixed(2), grp.totals.qps, grp.totals.qpsValue.toFixed(2), grp.totals.qrobo, grp.totals.qroboValue.toFixed(2), grp.totals.openRoQty, grp.totals.openRoValue.toFixed(2)]);
      });
    } else if (activeTab === 'returns') {
      title = 'Parts_for_Return';
      headers = ['Source', 'Make', 'Lines', 'Ret Parts Value ($)', 'Ret Penalty Value ($)'];
      rowsData.push(['Total', '', 0, '0.00', '0.00']);
    }

    if (activeTab !== 'returns') {
      rowsData.push(['Grand Total', '', activeGrandTotal.lines, activeGrandTotal.qoh, activeGrandTotal.qohValue.toFixed(2), activeGrandTotal.qavl, activeGrandTotal.qavlValue.toFixed(2), activeGrandTotal.qpr, activeGrandTotal.qprValue.toFixed(2), activeGrandTotal.qps, activeGrandTotal.qpsValue.toFixed(2), activeGrandTotal.qrobo, activeGrandTotal.qroboValue.toFixed(2), activeGrandTotal.openRoQty, activeGrandTotal.openRoValue.toFixed(2)]);
    }

    const filename = `${title}_Oct_2026`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rowsData);
    } else {
      downloadXLS(filename, headers, rowsData, title.replace(/_/g, ' '));
    }
    setDownloadOpen(false);
  };

  const handleExportDetailedParts = (type: 'csv' | 'xls') => {
    if (!filteredParts.length) return;
    const headers = ['Make', 'Part No', 'Part Description', 'Source', 'Age Period', 'Bin', 'QOH', 'QAVL', 'QPR', 'QPS', 'Cost ($)', 'Trade ($)', 'List ($)', 'QOH Value ($)'];
    const rows = filteredParts.map((p: any) => [
      p.make,
      p.partNo,
      p.partDesc,
      p.source,
      p.agePeriod,
      p.bin1 || '—',
      p.qoh,
      p.qavl,
      p.qpr,
      p.qps,
      p.lastCost != null ? p.lastCost.toFixed(2) : '0.00',
      p.tradePrice != null ? p.tradePrice.toFixed(2) : '0.00',
      p.listPrice != null ? p.listPrice.toFixed(2) : '0.00',
      p.qohValue != null ? p.qohValue.toFixed(2) : '0.00',
    ]);

    const filename = `Parts_Inventory_Detailed_Oct_2026`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Parts Inventory Detailed');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Header */}
      <div className="report-header">
        <h1 className="report-title">
          Inventory Analysis
        </h1>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
          Last Updated: {data?.updatedAt || '20-10-26 08:16PM'}
        </div>

        {/* Global Toolbar Filters */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap' }}>
          <select style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 600 }}>
            <option value="">Current Report</option>
            <option value="2026-09-30">Archive: Sep 2026</option>
            <option value="2026-08-31">Archive: Aug 2026</option>
          </select>

          <select
            value={ageCalc}
            onChange={(e) => setAgeCalc(e.target.value)}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="Last Activity Date">Last Activity Date</option>
            <option value="Entry Date">Entry Date</option>
            <option value="Last Sale Date">Last Sale Date</option>
            <option value="Last Purchase Date">Last Purchase Date</option>
          </select>

          <select
            value={selectedPeriod}
            onChange={(e) => { setSelectedPeriod(e.target.value); setPage(1); }}
            style={{
              padding: '6px 10px',
              fontSize: '12px',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              fontWeight: selectedPeriod !== 'All' ? 700 : 500,
              backgroundColor: selectedPeriod !== 'All' ? '#eff6ff' : '#ffffff',
            }}
          >
            <option value="All">All Periods</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={selectedMake}
            onChange={(e) => { setSelectedMake(e.target.value); setPage(1); }}
            style={{
              padding: '6px 10px',
              fontSize: '12px',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              fontWeight: selectedMake !== 'All' ? 700 : 500,
              backgroundColor: selectedMake !== 'All' ? '#eff6ff' : '#ffffff',
            }}
          >
            <option value="All">All Makes</option>
            {availableMakes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: '#475569', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={incNegQoh}
              onChange={(e) => setIncNegQoh(e.target.checked)}
            />
            Inc Neg QOH
          </label>

          <button
            type="button"
            onClick={() => { setSelectedMake('All'); setSelectedPeriod('All'); setIncNegQoh(true); setSearchQuery(''); setPage(1); }}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid #2563eb', marginBottom: '16px', flexWrap: 'wrap' }}>
        {[
          { key: 'make', label: 'Summary by Make' },
          { key: 'age', label: 'Summary by Age' },
          { key: 'source', label: 'Summary by Source' },
          { key: 'neverSold', label: 'Parts Never Sold' },
          { key: 'returns', label: 'Parts for Return' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => { setActiveTab(t.key as any); }}
            style={{
              padding: '8px 18px',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              background: activeTab === t.key ? '#3fa9f5' : '#f1f5f9',
              color: activeTab === t.key ? '#ffffff' : '#475569',
              borderRadius: '4px 4px 0 0',
              transition: 'background 0.15s ease',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active Tab Table Card */}
      <div className="report-card" style={{ padding: '16px', marginBottom: '18px' }}>
        {/* Title corresponding to active tab */}
        <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
          {activeTab === 'make' && 'Summary by Make'}
          {activeTab === 'age' && 'Summary by Age Category'}
          {activeTab === 'source' && 'Summary by Source'}
          {activeTab === 'neverSold' && 'Parts Never Sold'}
          {activeTab === 'returns' && 'Parts for Return'}
        </h3>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
            {/* Headers based on active tab */}
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                {activeTab === 'make' && (
                  <>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Period</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                  </>
                )}
                {activeTab === 'age' && (
                  <>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Period</th>
                  </>
                )}
                {activeTab === 'source' && (
                  <>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                  </>
                )}
                {activeTab === 'neverSold' && (
                  <>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Period</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                  </>
                )}
                {activeTab === 'returns' && (
                  <>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                    <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Lines</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Ret Parts Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Ret Penalty Value</th>
                  </>
                )}

                {activeTab !== 'returns' && (
                  <>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Lines</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QOH</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QOH Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QAVL</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QAVL Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QPR</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QPR Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QPS</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QPS Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QROBO</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>QROBO Value</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Open RO Qty</th>
                    <th style={{ textAlign: 'right', padding: '6px' }}>Open RO Value</th>
                  </>
                )}
              </tr>
            </thead>

            <tbody>
              {/* TAB 1: Summary by Make */}
              {activeTab === 'make' && (
                <>
                  {filteredSummaryByMake.map((group: any) => (
                    <React.Fragment key={group.make}>
                      {group.periods.map((row: any, idx: number) => (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                          <td style={{ padding: '5px 6px', fontWeight: 600 }}>{row.period}</td>
                          <td style={{ padding: '5px 6px', fontWeight: 700, color: '#1e293b' }}>{group.make}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.lines}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qoh.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px', fontWeight: 600 }}>${row.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qavl.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qpr}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qps}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qrobo}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qroboValue.toFixed(2)}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.openRoQty}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                      {/* Total for Make */}
                      <tr style={{ background: '#f1f5f9', fontWeight: 800, borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
                        <td style={{ padding: '6px' }}>Total</td>
                        <td style={{ padding: '6px' }}>{group.make}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.lines}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qoh.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>${group.totals.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qavl.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qpr}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qps}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qrobo}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qroboValue.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.openRoQty}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>${group.totals.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </>
              )}

              {/* TAB 2: Summary by Age */}
              {activeTab === 'age' && (
                <>
                  {filteredSummaryByAge.map((group: any) => (
                    <React.Fragment key={group.period}>
                      {group.makes.map((row: any, idx: number) => (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                          <td style={{ padding: '5px 6px', fontWeight: 700, color: '#1e293b' }}>{row.make}</td>
                          <td style={{ padding: '5px 6px', fontWeight: 600 }}>{group.period}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.lines}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qoh.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px', fontWeight: 600 }}>${row.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qavl.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qpr}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qps}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qrobo}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qroboValue.toFixed(2)}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.openRoQty}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                      {/* Total for Age Period */}
                      <tr style={{ background: '#f1f5f9', fontWeight: 800, borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
                        <td style={{ padding: '6px' }}>Total</td>
                        <td style={{ padding: '6px' }}>{group.period}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.lines}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qoh.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>${group.totals.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qavl.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qpr}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qps}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qrobo}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qroboValue.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.openRoQty}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>${group.totals.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </>
              )}

              {/* TAB 3: Summary by Source */}
              {activeTab === 'source' && (
                <>
                  {filteredSummaryBySource.map((group: any) => (
                    <React.Fragment key={group.make}>
                      {group.sources.map((row: any, idx: number) => (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                          <td style={{ padding: '5px 6px', fontWeight: 600 }}>{row.source}</td>
                          <td style={{ padding: '5px 6px', fontWeight: 700, color: '#1e293b' }}>{group.make}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.lines}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qoh.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px', fontWeight: 600 }}>${row.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qavl.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qpr}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qps}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qrobo}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qroboValue.toFixed(2)}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.openRoQty}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                      {/* Total for Source Group */}
                      <tr style={{ background: '#f1f5f9', fontWeight: 800, borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
                        <td style={{ padding: '6px' }}>Total</td>
                        <td style={{ padding: '6px' }}>{group.make}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.lines}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qoh.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>${group.totals.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qavl.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qpr}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qps}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qrobo}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qroboValue.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.openRoQty}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>${group.totals.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </>
              )}

              {/* TAB 4: Parts Never Sold */}
              {activeTab === 'neverSold' && (
                <>
                  {filteredPartsNeverSold.map((group: any) => (
                    <React.Fragment key={group.make}>
                      {group.periods.map((row: any, idx: number) => (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                          <td style={{ padding: '5px 6px', fontWeight: 600 }}>{row.period}</td>
                          <td style={{ padding: '5px 6px', fontWeight: 700, color: '#1e293b' }}>{group.make}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.lines}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qoh.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px', fontWeight: 600 }}>${row.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qavl.toLocaleString()}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qpr}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qps}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.qrobo}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.qroboValue.toFixed(2)}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.openRoQty}</td>
                          <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        </tr>
                      ))}
                      {/* Total for Never Sold Group */}
                      <tr style={{ background: '#f1f5f9', fontWeight: 800, borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
                        <td style={{ padding: '6px' }}>Total</td>
                        <td style={{ padding: '6px' }}>{group.make}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.lines}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qoh.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>${group.totals.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qavl.toLocaleString()}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qpr}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qps}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.qrobo}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>${group.totals.qroboValue.toFixed(2)}</td>
                        <td style={{ textAlign: 'right', padding: '6px' }}>{group.totals.openRoQty}</td>
                        <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>${group.totals.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      </tr>
                    </React.Fragment>
                  ))}
                </>
              )}

              {/* TAB 5: Parts for Return */}
              {activeTab === 'returns' && (
                <>
                  {filteredPartsForReturn.rows.map((row: any, idx: number) => (
                    <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                      <td style={{ padding: '5px 6px' }}>{row.source || '-'}</td>
                      <td style={{ padding: '5px 6px', fontWeight: 700, color: '#1e293b' }}>{row.make}</td>
                      <td style={{ textAlign: 'right', padding: '5px 6px' }}>{row.lines}</td>
                      <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.retPartsValue.toFixed(2)}</td>
                      <td style={{ textAlign: 'right', padding: '5px 6px' }}>${row.retPenaltyValue.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr style={{ background: '#f1f5f9', fontWeight: 800, borderTop: '1px solid #cbd5e1', borderBottom: '2px solid #94a3b8' }}>
                    <td style={{ padding: '6px' }}></td>
                    <td style={{ padding: '6px' }}>Total</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{filteredPartsForReturn.totals.lines}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${filteredPartsForReturn.totals.retPartsValue.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${filteredPartsForReturn.totals.retPenaltyValue.toFixed(2)}</td>
                  </tr>
                </>
              )}

              {/* Grand Total Row (for tabs 1, 2, 3, 4) */}
              {activeTab !== 'returns' && (
                <tr style={{ background: '#e2e8f0', fontWeight: 900, borderTop: '2px solid #64748b' }}>
                  <td style={{ padding: '7px 6px' }} colSpan={2}>Total</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.lines.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.qoh.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px', color: '#1e3a8a' }}>${activeGrandTotal.qohValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.qavl.toLocaleString()}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>${activeGrandTotal.qavlValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.qpr}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>${activeGrandTotal.qprValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.qps}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>${activeGrandTotal.qpsValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.qrobo}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>${activeGrandTotal.qroboValue.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px' }}>{activeGrandTotal.openRoQty}</td>
                  <td style={{ textAlign: 'right', padding: '7px 6px', color: '#16a34a' }}>${activeGrandTotal.openRoValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* DOWNLOAD TABLE Button matching screenshot */}
        <div style={{ marginTop: '16px', position: 'relative', display: 'inline-block' }}>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setDownloadOpen(!downloadOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              fontSize: '11px',
              fontWeight: 700,
              backgroundColor: '#3fa9f5',
              border: 'none',
              borderRadius: '4px',
              color: '#ffffff',
              cursor: 'pointer',
            }}
          >
            <span>DOWNLOAD TABLE</span>
            <span style={{ fontSize: '9px' }}>▼</span>
          </button>

          {downloadOpen && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                marginTop: '4px',
                background: '#ffffff',
                border: '1px solid #cbd5e0',
                borderRadius: '4px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 100,
                minWidth: '150px',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => handleExportTable('csv')}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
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
                type="button"
                onClick={() => handleExportTable('xls')}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 12px',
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
      </div>

      {/* Detailed Parts Inventory Log */}
      <div className="report-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => handleExportDetailedParts('csv')}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '5px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              📥 Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportDetailedParts('xls')}
              style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '5px 12px', borderRadius: '4px', fontSize: '11px', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              📊 Export XLS
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(filteredParts, null, 2));
                alert('Copied inventory table data to clipboard!');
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
              placeholder="Search part no, description, bin..."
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
                <th style={{ textAlign: 'left', padding: '6px' }}>Make</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Part No</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Part Description</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Age Period</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>Bin</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>QOH</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>QAVL</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>QPR</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>QPS</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Cost</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Trade</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>List</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>QOH Value</th>
              </tr>
            </thead>
            <tbody>
              {pagedParts.map((p: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>{p.make}</td>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#0f172a' }}>{p.partNo}</td>
                  <td style={{ padding: '6px', color: '#334155' }}>{p.partDesc}</td>
                  <td style={{ padding: '6px', color: '#64748b' }}>{p.source}</td>
                  <td style={{ padding: '6px' }}>
                    <span style={{ background: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: '3px', fontWeight: 600 }}>
                      {p.agePeriod}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', padding: '6px', fontWeight: 600 }}>{p.bin1 || '—'}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700 }}>{p.qoh}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>{p.qavl}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>{p.qpr}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>{p.qps}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${p.lastCost?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${p.tradePrice?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${p.listPrice?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>
                    ${p.qohValue?.toFixed(2)}
                  </td>
                </tr>
              ))}
              {pagedParts.length === 0 && (
                <tr>
                  <td colSpan={14} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                    No inventory records match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '11px', color: '#64748b' }}>
          <div>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredParts.length)} of {filteredParts.length} entries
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
            <button
              type="button"
              style={{ padding: '4px 8px', border: '1px solid #2563eb', borderRadius: '4px', background: '#2563eb', color: '#ffffff', fontWeight: 700 }}
            >
              {page}
            </button>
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
