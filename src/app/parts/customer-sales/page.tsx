"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useDealer } from '@/context/DealerContext';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';
import { API_BASE_URL } from '@/lib/api';

export default function PartsCustomerSalesPage() {
  const { dealerId, dealerName } = useDealer();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState('Oct-26');
  const [selectedMake, setSelectedMake] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [modalCustomer, setModalCustomer] = useState<any>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    async function loadData() {
      try {
        const params = new URLSearchParams({ dealerId: String(dealerId), month: selectedMonth });
        if (selectedMake !== 'All') params.set('make', selectedMake);
        if (debouncedSearch) params.set('search', debouncedSearch);
        const res = await fetch(`${API_BASE_URL}/reports/parts-customer-sales?${params.toString()}`);
        const json = await res.json();
        setData(json);
      } catch (err) {
        console.error('Error fetching customer sales:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [dealerId, selectedMonth, selectedMake, debouncedSearch]);

  const customers = data?.customers || [];
  const filteredCustomers = useMemo(() => {
    return customers.filter((c: any) => {
      if (selectedMake === 'CY' && c.cy === 0) return false;
      if (selectedMake === 'HY' && c.hy === 0) return false;
      if (selectedMake === 'NG' && c.ng === 0) return false;
      if (selectedMake === 'TY' && c.ty === 0) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          c.custNo?.toLowerCase().includes(q) ||
          c.customerName?.toLowerCase().includes(q) ||
          c.saleType?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [customers, selectedMake, searchQuery]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize) || 1;
  const pagedCustomers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, page, pageSize]);

  const handleExport = (type: 'csv' | 'xls') => {
    if (!filteredCustomers.length) return;
    const headers = ['Cust No', 'Customer Name', 'Sale Type', 'Region', 'Last Act Date', 'FYTD Sales ($)', 'Prior FY Sales ($)', 'Total Sales ($)', 'CY ($)', 'HY ($)', 'NG ($)', 'TY ($)'];
    const rows = filteredCustomers.map((c: any) => [
      c.custNo,
      c.customerName,
      c.saleType,
      c.region,
      c.lastActDate,
      c.fytdSales != null ? c.fytdSales.toFixed(2) : '0.00',
      c.priorFySales != null ? c.priorFySales.toFixed(2) : '0.00',
      c.totalSales != null ? c.totalSales.toFixed(2) : '0.00',
      c.cy != null ? c.cy.toFixed(2) : '0.00',
      c.hy != null ? c.hy.toFixed(2) : '0.00',
      c.ng != null ? c.ng.toFixed(2) : '0.00',
      c.ty != null ? c.ty.toFixed(2) : '0.00',
    ]);

    const filename = `Parts_Customer_Sales_${selectedMonth}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Customer Sales');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: '1480px' }}>
      {/* Header */}
      <div className="report-header">
        <h1 className="report-title">
          Customer Sales Analysis
        </h1>
        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px', fontWeight: 600 }}>
          Last Updated: {data?.updatedAt || '20-10-26 06:05PM'}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '12px', flexWrap: 'wrap' }}>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ padding: '6px 12px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 600 }}
          >
            <option value="Oct-26">Oct-26</option>
            <option value="Sep-26">Sep-26</option>
            <option value="Aug-26">Aug-26</option>
            <option value="Jul-26">Jul-26</option>
            <option value="Jun-26">Jun-26</option>
            <option value="May-26">May-26</option>
          </select>

          <select
            value={selectedMake}
            onChange={(e) => { setSelectedMake(e.target.value); setPage(1); }}
            style={{ padding: '6px 10px', fontSize: '12px', border: '1px solid #cbd5e1', borderRadius: '4px', fontWeight: 500 }}
          >
            <option value="All">All Makes</option>
            <option value="CY">CY (Chery)</option>
            <option value="HY">HY (Hyundai)</option>
            <option value="NG">NG (Non Genuine)</option>
            <option value="TY">TY (Tyres)</option>
          </select>

          <button
            type="button"
            onClick={() => { setSelectedMake('All'); setSearchQuery(''); setPage(1); }}
            style={{ background: 'none', border: 'none', color: '#2563eb', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
          >
            reset
          </button>
        </div>
      </div>

      {/* Tab: Customer Analysis */}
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
          Customer Analysis
        </button>
      </div>

      {/* Sales by Customer Table */}
      <div className="report-card" style={{ padding: '16px' }}>
        <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#1e3a8a', marginBottom: '12px' }}>
          Sales by Customer
        </h3>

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
                navigator.clipboard.writeText(JSON.stringify(filteredCustomers, null, 2));
                alert('Copied customer data to clipboard!');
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
              placeholder="Search customer name or no..."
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
                <th style={{ width: '28px', textAlign: 'center', padding: '6px' }}>View</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Cust No</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Customer Name</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Sale Type</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Region</th>
                <th style={{ textAlign: 'left', padding: '6px' }}>Last Act Date</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>FYTD Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Prior FY Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>Total Sales</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>CY</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>HY</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>NG</th>
                <th style={{ textAlign: 'right', padding: '6px' }}>TY</th>
              </tr>
            </thead>
            <tbody>
              {pagedCustomers.map((c: any) => (
                <tr key={c.custNo}>
                  <td style={{ textAlign: 'center', padding: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setModalCustomer(c)}
                      title="Inspect customer account"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px' }}
                    >
                      👁️
                    </button>
                  </td>
                  <td style={{ padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>{c.custNo}</td>
                  <td style={{ padding: '6px', fontWeight: 600, color: '#1e293b' }}>{c.customerName}</td>
                  <td style={{ padding: '6px' }}>{c.saleType}</td>
                  <td style={{ padding: '6px', color: '#64748b' }}>{c.region}</td>
                  <td style={{ padding: '6px' }}>{c.lastActDate}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 600 }}>${c.fytdSales?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '6px', color: '#64748b' }}>${c.priorFySales?.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                  <td style={{ textAlign: 'right', padding: '6px', fontWeight: 700, color: '#1e3a8a' }}>
                    ${c.totalSales?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${c.cy?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${c.hy?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${c.ng?.toFixed(2)}</td>
                  <td style={{ textAlign: 'right', padding: '6px' }}>${c.ty?.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', fontSize: '11px', color: '#64748b' }}>
          <div>
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filteredCustomers.length)} of {filteredCustomers.length} entries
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
              1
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

      {/* Customer Detail Modal */}
      {modalCustomer && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', padding: '24px', width: '90%', maxWidth: '520px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: '#1e3a8a' }}>
                Customer Profile: {modalCustomer.customerName}
              </h3>
              <button
                type="button"
                onClick={() => setModalCustomer(null)}
                style={{ background: 'none', border: 'none', fontSize: '16px', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>
            <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div><strong>Account No:</strong> {modalCustomer.custNo}</div>
              <div><strong>Classification:</strong> {modalCustomer.saleType}</div>
              <div><strong>Region / Territory:</strong> {modalCustomer.region}</div>
              <div><strong>Last Activity Date:</strong> {modalCustomer.lastActDate}</div>
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
                <strong>FYTD Sales:</strong> ${modalCustomer.fytdSales?.toLocaleString()}
              </div>
              <div><strong>Prior FY Sales:</strong> ${modalCustomer.priorFySales?.toLocaleString()}</div>
              <div><strong>Current Month Sales:</strong> <span style={{ color: '#16a34a', fontWeight: 700 }}>${modalCustomer.totalSales?.toLocaleString()}</span></div>
              <div style={{ marginTop: '8px', padding: '8px', backgroundColor: '#f8fafc', borderRadius: '4px' }}>
                <div style={{ fontWeight: 700, marginBottom: '4px', fontSize: '11px', color: '#475569' }}>MAKE BREAKDOWN</div>
                <div className="responsive-modal-grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', textAlign: 'center' }}>
                  <div>CY: ${modalCustomer.cy}</div>
                  <div>HY: ${modalCustomer.hy}</div>
                  <div>NG: ${modalCustomer.ng}</div>
                  <div>TY: ${modalCustomer.ty}</div>
                </div>
              </div>
            </div>
            <div style={{ marginTop: '18px', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setModalCustomer(null)}
                style={{ backgroundColor: '#2563eb', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '4px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
