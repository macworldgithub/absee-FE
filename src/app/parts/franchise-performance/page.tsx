"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function PartsFranchisePerformancePage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('Oct 01, 2026 - Oct 31, 2026');
  const [selectedFranchise, setSelectedFranchise] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    async function loadData() {
      try {
        const params = new URLSearchParams({ dealerId: String(dealerId) });
        if (selectedFranchise !== 'All') params.set('franchise', selectedFranchise);
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/parts-franchise-performance?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching franchise performance:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedFranchise, debouncedSearch]);

  const rawSales = data?.rawSales || [];
  const filteredSales = useMemo(() => {
    return rawSales.filter((s: any) => {
      if (selectedFranchise !== 'All' && !s.make.includes(selectedFranchise)) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          s.invoiceNo?.toLowerCase().includes(q) ||
          s.make?.toLowerCase().includes(q) ||
          s.source?.toLowerCase().includes(q) ||
          s.counterman?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [rawSales, selectedFranchise, searchQuery]);

  const totalPages = Math.ceil(filteredSales.length / pageSize) || 1;
  const pagedSales = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredSales.slice(start, start + pageSize);
  }, [filteredSales, page, pageSize]);

  const handleExport = (type: 'csv' | 'xls') => {
    if (!filteredSales.length) return;
    const headers = ['Make', 'Source', 'Invoice#', 'Inv Date', 'Counterman', 'Sale Type', 'Sale Category', 'Sales ($)', 'Cost ($)', 'Tot GP ($)', 'Tot GP%'];
    const rows = filteredSales.map((s: any) => [
      s.make,
      s.source,
      s.invoiceNo,
      s.invDate,
      s.counterman,
      s.saleType,
      s.saleCategory,
      s.sales != null ? s.sales.toFixed(2) : '0.00',
      s.cost != null ? s.cost.toFixed(2) : '0.00',
      s.totGp != null ? s.totGp.toFixed(2) : '0.00',
      s.totGpPercent != null ? `${s.totGpPercent.toFixed(2)}%` : '0.00%',
    ]);

    const filename = `Franchise_Sales_${dateRange.replace(/\s+/g, '_')}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Franchise Sales');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Header */}
      <div className="report-header">
        <h1 className="report-title">
          Franchise Department Performance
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
            value={selectedFranchise}
            onChange={(e) => { setSelectedFranchise(e.target.value); setPage(1); }}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="All">All Makes / Franchises</option>
            <option value="CHERY">Chery (CY)</option>
            <option value="HYUNDAI">Hyundai (HY)</option>
            <option value="NON GENUINE">Non Genuine (NG)</option>
            <option value="TYRES">Tyres (TY)</option>
          </select>

          <button
            type="button"
            onClick={() => { setSelectedFranchise('All'); setSearchQuery(''); setPage(1); }}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </button>
        </div>
      </div>

      {/* Tab: Source Sales Analysis */}
      <div style={{ display: 'flex', borderBottom: '2px solid #2563eb', marginBottom: '16px' }}>
        <button
          type="button"
          style={{
            padding: '8px 18px',
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'default',
            border: 'none',
            background: '#2563eb',
            color: '#ffffff',
            borderRadius: '4px 4px 0 0',
          }}
        >
          Source Sales Analysis
        </button>
      </div>

      {/* Grid of 3 Summary Tables matching screenshot */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '26px' }}>
        {/* 1. Sales by Make */}
        <div className="report-card" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
            Sales by Make
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Franchise</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Sls Mix</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Credit%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg Sls/Inv</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg GP/Inv</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesByMake?.map((m: any) => (
                  <tr key={m.franchise}>
                    <td style={{ padding: '6px', fontWeight: 700, color: '#1e293b' }}>{m.franchise}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{m.slsMix}%</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${m.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${m.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>{m.gpPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{m.noInvs}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{m.creditPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${m.avgSls.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${m.avgGp.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f8fafc', fontWeight: 800, borderTop: '2px solid #cbd5e1' }}>
                  <td style={{ padding: '6px' }}>Total</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>100%</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>$ 136,601.65</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>$ 34,042.66</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>24.9%</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>686</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>0.4%</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ 199.13</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ 49.62</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* 2. Sales by Source */}
        <div className="report-card" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
            Sales by Source
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Franchise</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Sls Mix</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Credit%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg Sls/Inv</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg GP/Inv</th>
                </tr>
              </thead>
              <tbody>
                {data?.salesBySource?.map((s: any, idx: number) => (
                  <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{s.source}</td>
                    <td style={{ padding: '6px', fontWeight: 700, color: '#475569' }}>{s.franchise}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{s.slsMix}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${s.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${s.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>{s.gpPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{s.noInvs}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{s.creditPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${s.avgSls.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${s.avgGp.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Sources by Counterman */}
        <div className="report-card" style={{ padding: '16px' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
            Sources by Counterman (NICK SHEARN)
          </h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
              <thead>
                <tr style={{ background: '#f1f5f9' }}>
                  <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Sls Mix</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts Sales</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Parts GP</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>GP%</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>No Invs</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg Sls/Inv</th>
                  <th style={{ textAlign: 'right', padding: '6px' }}>Avg GP/Inv</th>
                </tr>
              </thead>
              <tbody>
                {data?.sourcesByCounterman?.map((sc: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ padding: '6px', fontWeight: 600 }}>{sc.source}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{sc.slsMix}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${sc.partsSales.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${sc.partsGp.toLocaleString()}</td>
                    <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>{sc.gpPercent}%</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>{sc.noInvs}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${sc.avgSls.toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '6px' }}>${sc.avgGp.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ background: '#f8fafc', fontWeight: 800, borderTop: '2px solid #cbd5e1' }}>
                  <td style={{ padding: '6px' }}>Total NICK SHEARN</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>100%</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>$ 136,601.65</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>$ 34,042.66</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#16a34a' }}>24.9%</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>967</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ 141.26</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ 35.20</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Raw Sales Records Table */}
      <div className="report-card" style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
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
                navigator.clipboard.writeText(JSON.stringify(filteredSales, null, 2));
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
              placeholder="Search invoice or source..."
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
                <th style={{ textAlign: 'left', padding: '6px' }}>Source</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Invoice#</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Inv Date</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Counterman</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Cat</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Cost</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Tot GP</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Tot GP%</th>
              </tr>
            </thead>
            <tbody>
              {pagedSales.map((s: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>{s.make}</td>
                  <td style={{ padding: '6px' }}>{s.source}</td>
                  <td style={{ padding: '6px', fontWeight: 600 }}>{s.invoiceNo}</td>
                  <td style={{ padding: '6px' }}>{s.invDate}</td>
                  <td style={{ padding: '6px' }}>{s.counterman}</td>
                  <td style={{ padding: '6px' }}>{s.saleType}</td>
                  <td style={{ padding: '6px' }}>{s.saleCategory}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${s.sales?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${s.cost?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: s.totGp >= 0 ? '#16a34a' : '#dc2626' }}>
                    ${s.totGp?.toFixed(2)}
                  </td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700 }}>{s.totGpPercent?.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '11px', color: '#64748b' }}>
          <div>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredSales.length)} of {filteredSales.length} entries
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
