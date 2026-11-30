"use client";

import React, { useState, useMemo } from 'react';
import { downloadCSV, downloadXLS } from '@/utils/exportUtils';

export interface TechnicianRow {
  techNo: string;
  techName: string;
  location: string;
  classification: string | null;
  allocation: number;
  openWipHours: number;
  closeWipHours: number;
  change: number;
  closeWipDollars: number;
  unappHours: number;
  unappDollars: number;
}

export interface DealershipSummary {
  name: string;
  openWipHours: number;
  closeWipHours: number;
  change: number;
  closeWipDollars: number;
  unappHours: number;
  unappDollars: number;
}

export interface WipTableProps {
  technicians: TechnicianRow[];
  dealerships: DealershipSummary[];
  totals: DealershipSummary;
  isGroup?: boolean;
  dealerName?: string;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
}

const fmtDollar = (v: number) => {
  const n = Number(v || 0);
  const abs = Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `-$${abs}` : `$${abs}`;
};

export default function WipTable({
  technicians,
  dealerships,
  totals,
  isGroup = true,
  dealerName,
  searchTerm: controlledSearch,
  onSearchChange,
}: WipTableProps) {
  // Expansion state for dealerships in Group view (expanded by default)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'Cranbourne Hyundai & Chery': true,
    'Booran Cheltenham': true,
  });

  const [localSearch, setLocalSearch] = useState('');
  const searchTerm = controlledSearch !== undefined ? controlledSearch : localSearch;
  const setSearchTerm = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setLocalSearch(val);
  };
  const [sortField, setSortField] = useState<keyof TechnicianRow>('techNo');
  const [sortAsc, setSortAsc] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);

  const toggleGroup = (groupName: string) => {
    setExpanded((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const expandAll = () => {
    const allExp: Record<string, boolean> = {};
    Object.keys(groupedTechs).forEach((key) => {
      allExp[key] = true;
    });
    setExpanded(allExp);
  };

  const collapseAll = () => {
    const allCol: Record<string, boolean> = {};
    Object.keys(groupedTechs).forEach((key) => {
      allCol[key] = false;
    });
    setExpanded(allCol);
  };

  const handleSort = (field: keyof TechnicianRow) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Export to CSV or XLS
  const handleExport = (type: 'csv' | 'xls') => {
    const headers = [
      'Tech No', 'Tech Name', 'Location', 'Classification', 'Allocation',
      'Open WIP Hrs', 'Close WIP Hrs', 'Change', 'Close WIP $', 'Un App Hrs', 'Unapp $'
    ];
    const rows = technicians.map((t) => [
      t.techNo,
      t.techName,
      t.location,
      t.classification || '',
      `${t.allocation}%`,
      (t.openWipHours ?? 0).toFixed(2),
      (t.closeWipHours ?? 0).toFixed(2),
      (t.change ?? 0).toFixed(2),
      `$${(t.closeWipDollars ?? 0).toFixed(2)}`,
      (t.unappHours ?? 0).toFixed(2),
      `$${(t.unappDollars ?? 0).toFixed(2)}`,
    ]);

    const filename = `Tech_WIP_Report_${new Date().toISOString().split('T')[0]}`;
    if (type === 'csv') {
      downloadCSV(filename, headers, rows);
    } else {
      downloadXLS(filename, headers, rows, 'Tech WIP Hours');
    }
    setExportOpen(false);
  };

  const filteredTechs = useMemo(() => {
    let list = [...technicians];
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      list = list.filter(
        (t) =>
          t.techName.toLowerCase().includes(q) ||
          t.techNo.toLowerCase().includes(q) ||
          (t.classification && t.classification.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (sortField === 'techNo') {
        const cmp = (Number(valA) || 0) - (Number(valB) || 0);
        if (cmp !== 0) return sortAsc ? cmp : -cmp;
      }
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return sortAsc
        ? String(valA || '').localeCompare(String(valB || ''))
        : String(valB || '').localeCompare(String(valA || ''));
    });
    return list;
  }, [technicians, searchTerm, sortField, sortAsc]);

  // Group technicians by location
  const groupedTechs = useMemo(() => {
    const groups: Record<string, TechnicianRow[]> = {
      'Cranbourne Hyundai & Chery': [],
      'Booran Cheltenham': [],
    };
    filteredTechs.forEach((t) => {
      if (t.location && t.location.includes('Cranbourne')) {
        groups['Cranbourne Hyundai & Chery'].push(t);
      } else {
        groups['Booran Cheltenham'].push(t);
      }
    });
    return groups;
  }, [filteredTechs]);

  // Derive dealerships if empty or missing
  const effectiveDealerships = useMemo(() => {
    if (dealerships && dealerships.length > 0) return dealerships;
    
    return Object.entries(groupedTechs)
      .filter(([_, techs]) => techs.length > 0)
      .map(([name, techs]) => {
        const openWip = techs.reduce((acc, t) => acc + (t.openWipHours || 0), 0);
        const closeWip = techs.reduce((acc, t) => acc + (t.closeWipHours || 0), 0);
        const change = techs.reduce((acc, t) => acc + (t.change || 0), 0);
        const closeWipDollars = techs.reduce((acc, t) => acc + (t.closeWipDollars || 0), 0);
        const unappHours = techs.reduce((acc, t) => acc + (t.unappHours || 0), 0);
        const unappDollars = techs.reduce((acc, t) => acc + (t.unappDollars || 0), 0);
        return {
          name,
          openWipHours: openWip,
          closeWipHours: closeWip,
          change,
          closeWipDollars,
          unappHours,
          unappDollars,
        };
      });
  }, [dealerships, groupedTechs]);

  // Derive grand totals
  const effectiveTotals = useMemo(() => {
    if (totals && typeof totals.openWipHours === 'number') {
      return totals;
    }
    const openWip = effectiveDealerships.reduce((acc, d) => acc + (d.openWipHours || 0), 0);
    const closeWip = effectiveDealerships.reduce((acc, d) => acc + (d.closeWipHours || 0), 0);
    const change = effectiveDealerships.reduce((acc, d) => acc + (d.change || 0), 0);
    const closeWipDollars = effectiveDealerships.reduce((acc, d) => acc + (d.closeWipDollars || 0), 0);
    const unappHours = effectiveDealerships.reduce((acc, d) => acc + (d.unappHours || 0), 0);
    const unappDollars = effectiveDealerships.reduce((acc, d) => acc + (d.unappDollars || 0), 0);
    return {
      name: 'Total',
      openWipHours: openWip,
      closeWipHours: closeWip,
      change,
      closeWipDollars,
      unappHours,
      unappDollars,
    };
  }, [totals, effectiveDealerships]);

  return (
    <div style={{ marginTop: '24px' }}>
      {/* Table Toolbar Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <input
            type="text"
            className="filter-input"
            placeholder="Search technician, number, classification..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '280px', maxWidth: '100%' }}
          />
          {isGroup && (
            <>
              <button className="btn-secondary" onClick={expandAll}>Expand All [+ ]</button>
              <button className="btn-secondary" onClick={collapseAll}>Collapse All [-]</button>
            </>
          )}
        </div>


      </div>

      {/* Main Hierarchical / Flat Data Table */}
      <div className="table-wrapper">
        <table className="report-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('techNo')} style={{ cursor: 'pointer' }}>
                Tech No {sortField === 'techNo' && (sortAsc ? '▲' : '▼')}
              </th>
              <th onClick={() => handleSort('techName')} style={{ cursor: 'pointer' }}>
                Tech Name {sortField === 'techName' && (sortAsc ? '▲' : '▼')}
              </th>
              {isGroup && <th>Location</th>}
              <th>Classification</th>
              <th className="text-right">Allocation</th>
              <th className="text-right" onClick={() => handleSort('openWipHours')} style={{ cursor: 'pointer' }}>
                Open WIP Hrs {sortField === 'openWipHours' && (sortAsc ? '▲' : '▼')}
              </th>
              <th className="text-right" onClick={() => handleSort('closeWipHours')} style={{ cursor: 'pointer' }}>
                Close WIP Hrs {sortField === 'closeWipHours' && (sortAsc ? '▲' : '▼')}
              </th>
              <th className="text-right" onClick={() => handleSort('change')} style={{ cursor: 'pointer' }}>
                Change {sortField === 'change' && (sortAsc ? '▲' : '▼')}
              </th>
              <th className="text-right" onClick={() => handleSort('closeWipDollars')} style={{ cursor: 'pointer' }}>
                Close WIP $ {sortField === 'closeWipDollars' && (sortAsc ? '▲' : '▼')}
              </th>
              <th className="text-right" onClick={() => handleSort('unappHours')} style={{ cursor: 'pointer' }}>
                Un App Hrs {sortField === 'unappHours' && (sortAsc ? '▲' : '▼')}
              </th>
              <th className="text-right" onClick={() => handleSort('unappDollars')} style={{ cursor: 'pointer' }}>
                Unapp $ {sortField === 'unappDollars' && (sortAsc ? '▲' : '▼')}
              </th>
            </tr>
          </thead>
          <tbody>
            {!isGroup ? (
              filteredTechs.map((t) => (
                <tr key={`${t.techNo}-${t.techName}`}>
                  <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{t.techNo}</td>
                  <td style={{ fontWeight: 500 }}>{t.techName}</td>
                  <td style={{ color: '#4a5568' }}>{t.classification || '—'}</td>
                  <td className="text-right">{t.allocation ?? 100}%</td>
                  <td className="text-right">{(t.openWipHours ?? 0).toFixed(2)}</td>
                  <td className="text-right">{(t.closeWipHours ?? 0).toFixed(2)}</td>
                  <td
                    className="text-right"
                    style={{
                      fontWeight: 600,
                      color: (t.change ?? 0) < 0 ? '#e74c3c' : (t.change ?? 0) > 0 ? '#27ae60' : '#4a5568',
                    }}
                  >
                    {(t.change ?? 0) > 0 ? `+${(t.change ?? 0).toFixed(2)}` : (t.change ?? 0).toFixed(2)}
                  </td>
                  <td className="text-right" style={{ fontWeight: 600 }}>
                    {fmtDollar(t.closeWipDollars)}
                  </td>
                  <td className="text-right">{(t.unappHours ?? 0).toFixed(2)}</td>
                  <td
                    className="text-right"
                    style={{
                      color: (t.unappDollars ?? 0) < 0 ? '#e74c3c' : (t.unappDollars ?? 0) > 0 ? '#27ae60' : '#4a5568',
                    }}
                  >
                    {fmtDollar(t.unappDollars)}
                  </td>
                </tr>
              ))
            ) : (
              effectiveDealerships.map((dealer) => {
                const isExp = expanded[dealer.name] ?? true;
                const rows = groupedTechs[dealer.name] || [];

                return (
                  <React.Fragment key={dealer.name}>
                    {/* Location Summary Header Row */}
                    <tr className="group-row" onClick={() => toggleGroup(dealer.name)} style={{ cursor: 'pointer', userSelect: 'none' }}>
                      <td colSpan={5} style={{ paddingLeft: '14px' }}>
                        <span className="expand-btn">{isExp ? '−' : '+'}</span>
                        <strong>{dealer.name}</strong> ({rows.length} technicians)
                      </td>
                      <td className="text-right">{(dealer.openWipHours ?? 0).toFixed(2)}</td>
                      <td className="text-right">{(dealer.closeWipHours ?? 0).toFixed(2)}</td>
                      <td className="text-right" style={{ color: (dealer.change ?? 0) < 0 ? '#e74c3c' : '#27ae60' }}>
                        {(dealer.change ?? 0) > 0 ? `+${(dealer.change ?? 0).toFixed(2)}` : (dealer.change ?? 0).toFixed(2)}
                      </td>
                      <td className="text-right">{fmtDollar(dealer.closeWipDollars)}</td>
                      <td className="text-right">{(dealer.unappHours ?? 0).toFixed(2)}</td>
                      <td className="text-right" style={{ color: (dealer.unappDollars ?? 0) < 0 ? '#e74c3c' : (dealer.unappDollars ?? 0) > 0 ? '#27ae60' : '#4a5568' }}>
                        {fmtDollar(dealer.unappDollars)}
                      </td>
                    </tr>

                    {/* Individual Technicians Under This Dealership */}
                    {isExp &&
                      rows.map((t) => (
                        <tr key={`${t.techNo}-${t.techName}`}>
                          <td style={{ paddingLeft: '32px', fontFamily: 'monospace', fontWeight: 600 }}>{t.techNo}</td>
                          <td style={{ fontWeight: 500 }}>{t.techName}</td>
                          <td style={{ color: '#4a5568' }}>{t.location}</td>
                          <td style={{ color: '#4a5568' }}>{t.classification || '—'}</td>
                          <td className="text-right">{t.allocation ?? 100}%</td>
                          <td className="text-right">{(t.openWipHours ?? 0).toFixed(2)}</td>
                          <td className="text-right">{(t.closeWipHours ?? 0).toFixed(2)}</td>
                          <td
                            className="text-right"
                            style={{
                              fontWeight: 600,
                              color: (t.change ?? 0) < 0 ? '#e74c3c' : (t.change ?? 0) > 0 ? '#27ae60' : '#4a5568',
                            }}
                          >
                            {(t.change ?? 0) > 0 ? `+${(t.change ?? 0).toFixed(2)}` : (t.change ?? 0).toFixed(2)}
                          </td>
                          <td className="text-right" style={{ fontWeight: 600 }}>
                            {fmtDollar(t.closeWipDollars)}
                          </td>
                          <td className="text-right">{(t.unappHours ?? 0).toFixed(2)}</td>
                          <td
                            className="text-right"
                            style={{
                              color: (t.unappDollars ?? 0) < 0 ? '#e74c3c' : (t.unappDollars ?? 0) > 0 ? '#27ae60' : '#4a5568',
                            }}
                          >
                            {fmtDollar(t.unappDollars)}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })
            )}

            {/* Grand Total Row */}
            {effectiveTotals && (
              <tr className="total-row">
                {!isGroup ? (
                  <td colSpan={4} style={{ textAlign: 'center', fontSize: '13px' }}>
                    <strong>Total</strong>
                  </td>
                ) : (
                  <td colSpan={5} style={{ paddingLeft: '20px', fontSize: '13px' }}>
                    <strong>TOTAL ({dealerName || effectiveTotals.name || 'Booran Cheltenham Group'})</strong>
                  </td>
                )}
                <td className="text-right" style={{ fontSize: '13px' }}>{(effectiveTotals.openWipHours ?? 0).toFixed(2)}</td>
                <td className="text-right" style={{ fontSize: '13px' }}>{(effectiveTotals.closeWipHours ?? 0).toFixed(2)}</td>
                <td className="text-right" style={{ fontSize: '13px', color: (effectiveTotals.change ?? 0) < 0 ? '#e74c3c' : '#27ae60' }}>
                  {(effectiveTotals.change ?? 0) > 0 ? `+${(effectiveTotals.change ?? 0).toFixed(2)}` : (effectiveTotals.change ?? 0).toFixed(2)}
                </td>
                <td className="text-right" style={{ fontSize: '13px' }}>
                  {fmtDollar(effectiveTotals.closeWipDollars)}
                </td>
                <td className="text-right" style={{ fontSize: '13px' }}>{(effectiveTotals.unappHours ?? 0).toFixed(2)}</td>
                <td
                  className="text-right"
                  style={{
                    fontSize: '13px',
                    color: (effectiveTotals.unappDollars ?? 0) < 0 ? '#e74c3c' : (effectiveTotals.unappDollars ?? 0) > 0 ? '#27ae60' : '#4a5568',
                  }}
                >
                  {fmtDollar(effectiveTotals.unappDollars)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Action Download Button matching screenshot */}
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
    </div>
  );
}
