"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function PartsPendingInvoicesPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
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
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/parts-pending?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching parts pending:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, debouncedSearch]);

  const pendingInvoices = data?.pendingInvoices || [];
  const filtered = useMemo(() => {
    return pendingInvoices.filter((inv: any) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          inv.invoiceNo?.toLowerCase().includes(q) ||
          inv.customerName?.toLowerCase().includes(q) ||
          inv.counterman?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [pendingInvoices, searchQuery]);

  const handleExport = (type: 'csv' | 'xls') => {
    if (!filtered.length) return;
    const headers = ['Invoice#', 'Inv Date', 'Posted', 'Age', 'Age Cat', 'Counterman', 'Sale Type', 'Sale Category', 'Expected Close', 'Inv Sales ($)', 'Inv Cost ($)', 'Inv GP ($)', 'Pay Method', 'Make', 'Customer Name', 'Notes'];
    const rows = filtered.map((inv: any) => [
      inv.invoiceNo,
      inv.invDate,
      inv.posted,
      inv.age,
      inv.ageCat,
      inv.counterman,
      inv.saleType,
      inv.saleCategory,
      inv.expectedClose,
      inv.invSales != null ? inv.invSales.toFixed(2) : '0.00',
      inv.invCost != null ? inv.invCost.toFixed(2) : '0.00',
      inv.invGp != null ? inv.invGp.toFixed(2) : '0.00',
      inv.payMethod,
      inv.acctgMake,
      inv.customerName,
      inv.notes,
    ]);

    const filename = `Parts_Pending_Invoices_Oct_2026`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Pending Invoices');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Header */}
      <div className="report-header">
        <h1 className="report-title">
          Parts Pending Analysis
        </h1>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
          Last Updated: {data?.updatedAt || '20-10-26 07:30PM'}
        </div>
      </div>

      {/* Tab: Pending Invoices */}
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
          Pending Invoices
        </button>
      </div>

      {/* Summary Table: Total of Pending Parts Invoices */}
      <div className="report-card" style={{ padding: '16px', marginBottom: '22px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '10px' }}>
          Total of Pending Parts Invoices
        </h3>
        <div style={{ overflowX: 'auto', maxWidth: '850px' }}>
          <table className="data-table" style={{ fontSize: '11px', width: '100%' }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Counterman</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Current</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>31-60</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>61-90</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>91-120</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>&gt;120</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.countermanSummary?.map((c: any) => (
                <tr key={c.counterman}>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e293b' }}>{c.counterman}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ {c.current.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ {c.age31_60.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ {c.age61_90.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ {c.age91_120.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>$ {c.over120.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 800, color: '#1e3a8a' }}>$ {c.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: '#f8fafc', fontWeight: 800, borderTop: '2px solid #cbd5e1' }}>
                <td style={{ padding: '6px' }}>Total</td>
                <td style={{ textAlign: 'right', padding: '6px' }}>$ 100.00</td>
                <td style={{ textAlign: 'right', padding: '6px' }}>$ 0.00</td>
                <td style={{ textAlign: 'right', padding: '6px' }}>$ 0.00</td>
                <td style={{ textAlign: 'right', padding: '6px' }}>$ 0.00</td>
                <td style={{ textAlign: 'right', padding: '6px' }}>$ 0.00</td>
                <td style={{ textAlign: 'right', padding: '6px', color: '#1e3a8a' }}>$ 100.00</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Detailed Pending Invoices Table */}
      <div className="report-card" style={{ padding: '16px', marginBottom: '22px' }}>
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
                navigator.clipboard.writeText(JSON.stringify(filtered, null, 2));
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
              style={{ padding: '5px 8px', fontSize: '11px', border: '1px solid #cbd5e1', borderRadius: '4px', width: '220px', maxWidth: '100%' }}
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
                <th style={{ textAlign: 'center', padding: '6px' }}>Age</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Age Cat</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Counterman</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Cat</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Expected Close</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv Cost</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Inv GP</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Pay Method</th>
                <th style={{ textAlign: 'center', padding: '6px' }}>Make</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Customer Name</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Notes</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv: any) => (
                <tr key={inv.invoiceNo}>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>
                    📝 {inv.invoiceNo}
                  </td>
                  <td style={{ padding: '6px' }}>{inv.invDate}</td>
                  <td style={{ padding: '6px', color: '#dc2626', fontWeight: 700 }}>{inv.posted}</td>
                  <td style={{ textAlign: 'center', padding: '6px', fontWeight: 700 }}>{inv.age}</td>
                  <td style={{ padding: '6px' }}>
                    <span style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 6px', borderRadius: '3px', fontWeight: 700 }}>
                      {inv.ageCat}
                    </span>
                  </td>
                  <td style={{ padding: '6px' }}>{inv.counterman}</td>
                  <td style={{ padding: '6px' }}>{inv.saleType}</td>
                  <td style={{ padding: '6px' }}>{inv.saleCategory}</td>
                  <td style={{ padding: '6px', color: '#64748b' }}>{inv.expectedClose || '—'}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${inv.invSales?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${inv.invCost?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#16a34a' }}>
                    ${inv.invGp?.toFixed(2)}
                  </td>
                  <td style={{ padding: '6px', fontWeight: 600 }}>{inv.payMethod}</td>
                  <td style={{ textAlign: 'center', padding: '6px', fontWeight: 700 }}>{inv.acctgMake}</td>
                  <td style={{ padding: '6px', color: '#334155' }}>{inv.customerName}</td>
                  <td style={{ padding: '6px', color: '#64748b', fontStyle: 'italic' }}>{inv.notes}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={16} style={{ textAlign: 'center', padding: '24px', color: '#94a3b8' }}>
                    No pending invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend Table matching screenshot */}
      <div className="report-card" style={{ padding: '12px 16px' }}>
        <h4 style={{ fontSize: '11px', fontWeight: 800, color: '#1e3a8a', marginBottom: '8px', textTransform: 'uppercase' }}>
          Aging Status Legend
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', fontSize: '11px' }}>
          <div style={{ padding: '6px 10px', backgroundColor: '#dcfce7', color: '#15803d', borderRadius: '4px', fontWeight: 600 }}>
            ● Updated within last 24 hours
          </div>
          <div style={{ padding: '6px 10px', backgroundColor: '#fef9c3', color: '#a16207', borderRadius: '4px', fontWeight: 600 }}>
            ● Updated within last 5 days
          </div>
          <div style={{ padding: '6px 10px', backgroundColor: '#e2e8f0', color: '#475569', borderRadius: '4px', fontWeight: 600 }}>
            ● Updated more than 5 days ago
          </div>
          <div style={{ padding: '6px 10px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '4px', fontWeight: 600 }}>
            ● Expected close date has expired
          </div>
        </div>
      </div>
    </div>
  );
}
