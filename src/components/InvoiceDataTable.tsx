"use client";

import React, { useState, useMemo } from 'react';

export interface ColumnDef {
  title: string;
  className?: string;
  key?: string;
}

interface InvoiceDataTableProps {
  columns: ColumnDef[];
  rows: any[][];
}

export default function InvoiceDataTable({ columns, rows }: InvoiceDataTableProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [sortCol, setSortCol] = useState<number>(1); // default sort by Invoice#
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Column filters state (keyed by column index)
  const [columnFilters, setColumnFilters] = useState<Record<number, string>>({});

  // Column visibility
  const [visibleCols, setVisibleCols] = useState<Record<number, boolean>>(() => {
    const init: Record<number, boolean> = {};
    columns.forEach((_, idx) => {
      init[idx] = true;
    });
    return init;
  });
  const [colVisOpen, setColVisOpen] = useState(false);

  // Indices of searchable columns
  const searchableIndices = useMemo(() => {
    const set = new Set<number>();
    columns.forEach((col, idx) => {
      if (col.className && col.className.includes('searchable')) {
        set.add(idx);
      }
    });
    return set;
  }, [columns]);

  // Distinct values for searchable columns
  const filterOptions = useMemo(() => {
    const options: Record<number, string[]> = {};
    searchableIndices.forEach((colIdx) => {
      const vals = new Set<string>();
      rows.forEach((r) => {
        const val = r[colIdx];
        if (val !== null && val !== undefined && val !== '') {
          vals.add(String(val).trim());
        }
      });
      options[colIdx] = Array.from(vals).sort();
    });
    return options;
  }, [rows, searchableIndices]);

  // Clear filters
  const handleRemoveFilters = () => {
    setSearchTerm('');
    setColumnFilters({});
    setCurrentPage(1);
  };

  // Show all columns
  const handleShowAllCols = () => {
    const all: Record<number, boolean> = {};
    columns.forEach((_, idx) => {
      all[idx] = true;
    });
    setVisibleCols(all);
  };

  // Reset columns
  const handleResetCols = () => {
    const res: Record<number, boolean> = {};
    columns.forEach((_, idx) => {
      res[idx] = true;
    });
    setVisibleCols(res);
  };

  // Filtered & sorted rows
  const filteredRows = useMemo(() => {
    let result = rows;

    // Apply column dropdown filters
    const activeFilters = Object.entries(columnFilters).filter(([_, val]) => val && val !== 'All');
    if (activeFilters.length > 0) {
      result = result.filter((row) => {
        return activeFilters.every(([colIdxStr, filterVal]) => {
          const cIdx = Number(colIdxStr);
          const cellVal = row[cIdx];
          if (cellVal === null || cellVal === undefined) return false;
          return String(cellVal).trim() === filterVal;
        });
      });
    }

    // Apply global search
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      result = result.filter((row) => {
        return row.some((cell) => {
          if (cell === null || cell === undefined) return false;
          return String(cell).toLowerCase().includes(query);
        });
      });
    }

    // Sort
    if (sortCol !== -1) {
      result = [...result].sort((a, b) => {
        const valA = a[sortCol];
        const valB = b[sortCol];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;

        const numA = Number(valA);
        const numB = Number(valB);
        if (!isNaN(numA) && !isNaN(numB)) {
          return sortAsc ? numA - numB : numB - numA;
        }

        const comp = String(valA).localeCompare(String(valB));
        return sortAsc ? comp : -comp;
      });
    }

    return result;
  }, [rows, columnFilters, searchTerm, sortCol, sortAsc]);

  // Pagination
  const totalEntries = filteredRows.length;
  const totalPages = pageSize === -1 ? 1 : Math.ceil(totalEntries / pageSize);
  const pagedRows = useMemo(() => {
    if (pageSize === -1) return filteredRows;
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const handleSort = (idx: number) => {
    if (sortCol === idx) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(idx);
      setSortAsc(true);
    }
  };

  // CSV Export
  const handleExportCSV = () => {
    const visibleIndices = columns.map((_, i) => i).filter((i) => visibleCols[i]);
    const headerRow = visibleIndices.map((i) => `"${columns[i].title.replace(/"/g, '""')}"`).join(',');
    const dataLines = filteredRows.map((r) =>
      visibleIndices
        .map((i) => {
          const val = r[i] === null || r[i] === undefined ? '' : String(r[i]);
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headerRow, ...dataLines].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Invoice_Data_Oct_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ marginTop: '36px', marginBottom: '60px' }}>
      {/* Section Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#1a365d', margin: 0 }}>
          Invoice Data
        </h3>
      </div>

      {/* Action Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          background: '#f8fafc',
          padding: '10px 14px',
          border: '1px solid #cbd5e0',
          borderRadius: '4px 4px 0 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#2d3748',
            }}
          >
            {isOpen ? 'Close Data' : 'Open Data'}
          </button>
          <button
            onClick={handleExportCSV}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#2d3748',
            }}
          >
            Export CSV
          </button>
          <button
            onClick={handleExportCSV}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#2d3748',
            }}
          >
            Export Excel
          </button>

          {/* ColVis dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setColVisOpen(!colVisOpen)}
              style={{
                padding: '6px 12px',
                fontSize: '12px',
                fontWeight: 600,
                backgroundColor: '#fff',
                border: '1px solid #cbd5e0',
                borderRadius: '3px',
                cursor: 'pointer',
                color: '#2d3748',
              }}
            >
              ColVis: Visibility ▾
            </button>
            {colVisOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '4px',
                  background: '#fff',
                  border: '1px solid #cbd5e0',
                  borderRadius: '4px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  zIndex: 200,
                  maxHeight: '300px',
                  overflowY: 'auto',
                  width: '220px',
                  padding: '8px',
                }}
              >
                {columns.map((c, i) => (
                  <label
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11px',
                      padding: '3px 0',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={!!visibleCols[i]}
                      onChange={(e) => setVisibleCols({ ...visibleCols, [i]: e.target.checked })}
                    />
                    {c.title}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleShowAllCols}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#2d3748',
            }}
          >
            Show all
          </button>
          <button
            onClick={handleResetCols}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#2d3748',
            }}
          >
            Reset Cols
          </button>
          <button
            onClick={handleRemoveFilters}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: '#fff',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              cursor: 'pointer',
              color: '#c53030',
            }}
          >
            Remove Filters
          </button>
        </div>

        {/* Search Input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: '#4a5568', fontWeight: 600 }}>Search:</label>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder=""
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              border: '1px solid #cbd5e0',
              borderRadius: '3px',
              outline: 'none',
              width: '180px',
            }}
          />
        </div>
      </div>

      {isOpen && (
        <>
          {/* Scrollable Data Table Container */}
          <div
            style={{
              width: '100%',
              overflowX: 'auto',
              border: '1px solid #cbd5e0',
              borderTop: 'none',
              backgroundColor: '#fff',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '11px',
                whiteSpace: 'nowrap',
              }}
            >
              <thead>
                {/* Column Headers */}
                <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #cbd5e0' }}>
                  {columns.map((col, idx) => {
                    if (!visibleCols[idx]) return null;
                    return (
                      <th
                        key={idx}
                        onClick={() => handleSort(idx)}
                        style={{
                          padding: '8px 10px',
                          textAlign: col.className?.includes('numeric') ? 'right' : 'left',
                          fontWeight: 700,
                          color: '#2d3748',
                          cursor: 'pointer',
                          userSelect: 'none',
                          borderRight: '1px solid #e2e8f0',
                        }}
                      >
                        {col.title}
                        {sortCol === idx ? (sortAsc ? ' ▲' : ' ▼') : ''}
                      </th>
                    );
                  })}
                </tr>

                {/* Searchable Column Dropdown Filters Row */}
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '2px solid #cbd5e0' }}>
                  {columns.map((col, idx) => {
                    if (!visibleCols[idx]) return null;
                    const isSearchable = searchableIndices.has(idx);
                    const options = filterOptions[idx] || [];

                    return (
                      <th key={idx} style={{ padding: '4px 6px', borderRight: '1px solid #e2e8f0' }}>
                        {isSearchable ? (
                          <select
                            value={columnFilters[idx] || 'All'}
                            onChange={(e) => {
                              setColumnFilters({ ...columnFilters, [idx]: e.target.value });
                              setCurrentPage(1);
                            }}
                            style={{
                              width: '100%',
                              minWidth: '70px',
                              padding: '2px 4px',
                              fontSize: '10px',
                              border: '1px solid #cbd5e0',
                              borderRadius: '2px',
                              backgroundColor: columnFilters[idx] && columnFilters[idx] !== 'All' ? '#ebf8ff' : '#fff',
                            }}
                          >
                            <option value="All">All</option>
                            {options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : null}
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody>
                {pagedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={columns.filter((_, i) => visibleCols[i]).length}
                      style={{ textAlign: 'center', padding: '24px', color: '#718096' }}
                    >
                      No matching records found
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row, rIdx) => {
                    const isEven = rIdx % 2 === 0;
                    return (
                      <tr
                        key={rIdx}
                        style={{
                          backgroundColor: isEven ? '#ffffff' : '#f8fafc',
                          borderBottom: '1px solid #edf2f7',
                        }}
                      >
                        {columns.map((col, cIdx) => {
                          if (!visibleCols[cIdx]) return null;
                          const cellVal = row[cIdx];
                          const isNum = col.className?.includes('numeric');
                          const isDollar = col.className?.includes('dollar');
                          const isPercent = col.className?.includes('percent');

                          let displayVal = cellVal === null || cellVal === undefined ? '' : String(cellVal);

                          // Number formatting if clean number
                          if (isNum && displayVal !== '' && displayVal !== '-') {
                            const n = Number(displayVal);
                            if (!isNaN(n)) {
                              if (isDollar) {
                                displayVal = `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                              } else if (isPercent) {
                                displayVal = `${n.toFixed(1)}%`;
                              } else {
                                displayVal = n.toLocaleString();
                              }
                            }
                          }

                          return (
                            <td
                              key={cIdx}
                              style={{
                                padding: '6px 10px',
                                textAlign: isNum ? 'right' : 'left',
                                borderRight: '1px solid #edf2f7',
                                color: '#2d3748',
                              }}
                            >
                              {displayVal}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination & Status Footer */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              border: '1px solid #cbd5e0',
              borderTop: 'none',
              backgroundColor: '#f8fafc',
              borderRadius: '0 0 4px 4px',
              fontSize: '12px',
              color: '#4a5568',
            }}
          >
            <div>
              Showing {totalEntries === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{' '}
              {pageSize === -1 ? totalEntries : Math.min(currentPage * pageSize, totalEntries)} of {totalEntries} entries
              {filteredRows.length !== rows.length && ` (filtered from ${rows.length} total entries)`}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>Show:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  style={{
                    padding: '3px 6px',
                    fontSize: '11px',
                    border: '1px solid #cbd5e0',
                    borderRadius: '3px',
                  }}
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={-1}>All</option>
                </select>
              </div>

              {/* Page Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                  style={{
                    padding: '4px 8px',
                    fontSize: '11px',
                    border: '1px solid #cbd5e0',
                    borderRadius: '3px',
                    backgroundColor: currentPage <= 1 ? '#edf2f7' : '#fff',
                    cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                  }}
                >
                  Previous
                </button>

                <span style={{ padding: '0 6px', fontWeight: 600 }}>
                  Page {currentPage} of {totalPages || 1}
                </span>

                <button
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(currentPage + 1)}
                  style={{
                    padding: '4px 8px',
                    fontSize: '11px',
                    border: '1px solid #cbd5e0',
                    borderRadius: '3px',
                    backgroundColor: currentPage >= totalPages ? '#edf2f7' : '#fff',
                    cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
